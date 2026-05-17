const express = require('express');
const { nanoid } = require('nanoid');
const validUrl = require('valid-url');
const client = require('prom-client');

const app = express();
app.use(express.json());

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const requestsCounter = new client.Counter({
  name: 'shortener_requests_total',
  help: 'Total HTTP requests handled by the shortener',
  labelNames: ['route', 'method', 'status_code'],
  registers: [register]
});

const latencyHistogram = new client.Histogram({
  name: 'shortener_request_duration_seconds',
  help: 'HTTP request latency in seconds',
  labelNames: ['route', 'method', 'status_code'],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
  registers: [register]
});

const redirectCounter = new client.Counter({
  name: 'shortener_redirects_total',
  help: 'Total successful short URL redirects',
  labelNames: ['code'],
  registers: [register]
});

const links = new Map();

app.use((req, res, next) => {
  const end = latencyHistogram.startTimer();
  res.on('finish', () => {
    const route = req.route ? req.route.path : req.path;
    const labels = { route, method: req.method, status_code: res.statusCode };
    requestsCounter.inc(labels);
    end(labels);
  });
  next();
});

app.get('/', (req, res) => {
  res.json({
    service: 'url-shortener',
    version: '1.0.0',
    endpoints: ['POST /api/shorten', 'GET /:code', 'GET /api/stats/:code', 'GET /api/links']
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), links_count: links.size });
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.post('/api/shorten', (req, res) => {
  const { url } = req.body || {};
  if (!url) return res.status(400).json({ error: 'url field is required' });
  if (!validUrl.isWebUri(url)) return res.status(400).json({ error: 'invalid url format' });
  const code = nanoid(7);
  links.set(code, { url, hits: 0, createdAt: new Date().toISOString() });
  res.status(201).json({ code, shortUrl: `/${code}`, originalUrl: url });
});

app.get('/api/links', (req, res) => {
  const list = Array.from(links.entries()).map(([code, data]) => ({ code, ...data }));
  res.json({ count: list.length, links: list });
});

app.get('/api/stats/:code', (req, res) => {
  const entry = links.get(req.params.code);
  if (!entry) return res.status(404).json({ error: 'code not found' });
  res.json({ code: req.params.code, ...entry });
});

app.delete('/api/links/:code', (req, res) => {
  if (!links.has(req.params.code)) return res.status(404).json({ error: 'code not found' });
  links.delete(req.params.code);
  res.status(204).end();
});

app.get('/:code', (req, res) => {
  const entry = links.get(req.params.code);
  if (!entry) return res.status(404).json({ error: 'short link not found' });
  entry.hits += 1;
  redirectCounter.inc({ code: req.params.code });
  res.redirect(302, entry.url);
});

const PORT = process.env.PORT || 4000;
let server;
if (require.main === module) {
  server = app.listen(PORT, () => console.log(`URL shortener listening on :${PORT}`));
}

module.exports = { app, links };
