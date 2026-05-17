const request = require('supertest');
const { app, links } = require('../src/server');

beforeEach(() => links.clear());

describe('URL Shortener API', () => {
  test('GET / returns service metadata', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.body.service).toBe('url-shortener');
  });

  test('GET /health returns ok status', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('GET /metrics exposes Prometheus metrics', async () => {
    const res = await request(app).get('/metrics');
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('shortener_requests_total');
  });

  test('POST /api/shorten creates a short code for a valid url', async () => {
    const res = await request(app)
      .post('/api/shorten')
      .send({ url: 'https://example.com/some/long/path' });
    expect(res.statusCode).toBe(201);
    expect(res.body.code).toMatch(/^[A-Za-z0-9_-]{7}$/);
  });

  test('POST /api/shorten rejects invalid url', async () => {
    const res = await request(app)
      .post('/api/shorten')
      .send({ url: 'not-a-url' });
    expect(res.statusCode).toBe(400);
  });

  test('GET /:code redirects to the original url', async () => {
    const create = await request(app)
      .post('/api/shorten')
      .send({ url: 'https://nodejs.org' });
    const code = create.body.code;
    const res = await request(app).get('/' + code);
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('https://nodejs.org');
  });
});
