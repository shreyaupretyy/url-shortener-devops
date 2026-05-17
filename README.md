# URL Shortener — DevOps Pipeline

A lightweight Node.js URL shortener service packaged with a complete DevOps
toolchain: containerization, Jenkins CI/CD, Ansible-driven release, and a
Prometheus + Grafana observability stack.

## Stack

- **Service**: Node.js (Express), in-memory store, Prometheus metrics
- **Tests**: Jest + Supertest
- **Container**: Docker (multi-service via Docker Compose)
- **CI/CD**: Jenkins declarative pipeline
- **Release**: Ansible playbook (`community.docker`)
- **Monitoring**: Prometheus scrape + Grafana dashboards (auto-provisioned)

## Project Layout

```
.
├── Dockerfile              # Container image for the service
├── Jenkinsfile             # Declarative CI/CD pipeline
├── compose.yaml            # Local stack: service + Prometheus + Grafana
├── package.json            # Node dependencies and Jest config
├── src/
│   └── server.js           # Express app + metrics middleware
├── spec/
│   └── api.spec.js         # Jest API specs
├── deploy/
│   ├── hosts.ini           # Ansible inventory
│   └── release.yml         # Ansible release playbook
└── monitoring/
    ├── prometheus/         # Prometheus scrape config
    └── grafana/            # Grafana datasource + dashboard provisioning
```

## Quick Start

```bash
# Install dependencies
npm install

# Run tests
npm test

# Run locally
npm start              # http://localhost:4000

# Bring up the full stack (service + Prometheus + Grafana)
docker compose up --build
```

Service endpoints:

| Method | Path                 | Purpose                       |
|--------|----------------------|-------------------------------|
| GET    | `/`                  | Service metadata              |
| GET    | `/health`            | Liveness probe                |
| GET    | `/metrics`           | Prometheus metrics            |
| POST   | `/api/shorten`       | Create a short code           |
| GET    | `/:code`             | Redirect to original URL      |
| GET    | `/api/stats/:code`   | Stats for a short code        |
| GET    | `/api/links`         | List all short links          |
| DELETE | `/api/links/:code`   | Remove a short code           |

## CI/CD

The `Jenkinsfile` defines a five-stage pipeline:

1. **Source Fetch** — checkout SCM
2. **Dependency Resolution** — `npm install`
3. **Quality Gate** — `jest --ci`
4. **Container Image Assembly** — `docker build`
5. **Release Validation** — `ansible-playbook --syntax-check`

## Deployment

```bash
ansible-playbook -i deploy/hosts.ini deploy/release.yml \
    --extra-vars 'image=url-shortener:latest'
```

## Observability

- **Prometheus**: http://localhost:9091
- **Grafana**:    http://localhost:4001  (admin / admin)

Grafana provisioning loads the bundled dashboard automatically on first start.
