# AKS Shop — Microservices Monorepo

> Phase 1 of the end-to-end AKS DevOps project.
> Three Node.js microservices, Docker Compose local dev, conventional commits, GitFlow branching.

## Architecture

```
Internet
    │
    ▼
┌─────────────────────────────────────────┐
│            api-gateway :3000            │  ← Only service exposed to host
│  /api/users/**   → user-service:3001    │
│  /api/products/* → product-service:3002 │
└─────────────────────────────────────────┘
         │                    │
         ▼                    ▼
┌─────────────────┐  ┌──────────────────────┐
│  user-service   │  │   product-service    │
│  :3001          │  │   :3002              │
│  PostgreSQL     │  │   PostgreSQL + Redis │
└─────────────────┘  └──────────────────────┘
         │                    │
         └──────────┬─────────┘
                    ▼
          ┌──────────────────┐
          │  postgres:5432   │
          │  redis:6379      │
          └──────────────────┘
```

## Prerequisites

| Tool           | Version  | Install                              |
|----------------|----------|--------------------------------------|
| Node.js        | ≥ 20     | https://nodejs.org                   |
| Docker Desktop | ≥ 24     | https://docker.com/products/docker-desktop |
| Git            | ≥ 2.40   | https://git-scm.com                  |

---

## Quick Start

### 1. Clone and install root tooling

```bash
git clone https://github.com/YOUR_ORG/aks-shop.git
cd aks-shop

# Install commitlint + husky at the monorepo root
npm install

# Activate Git hooks (runs automatically via "prepare" script above)
# If it didn't run automatically:
npx husky install
```

### 2. Start the full stack locally

```bash
# Build images + start all services (uses docker-compose.override.yml automatically)
docker-compose up -d --build

# Watch logs from all services
docker-compose logs -f

# Or watch a single service
docker-compose logs -f api-gateway
```

### 3. Verify everything is running

```bash
docker-compose ps
# All services should show "healthy"
```

### 4. Test the API

```bash
# Root
curl http://localhost:3000/
# → {"service":"api-gateway","version":"1.0.0","endpoints":["/api/users","/api/products"]}

# Health check
curl http://localhost:3000/health
# → {"status":"ok","service":"api-gateway"}

# List products (seeded from init.sql)
curl http://localhost:3000/api/products
# → {"products":[...],"count":3}

# Create a user
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@example.com","password":"securepass123"}'
# → {"id":"...","name":"Alice","email":"alice@example.com","created_at":"..."}

# Create a product
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Kubernetes Book","price":49.99,"stock":10}'
# → {"id":"...","name":"Kubernetes Book","price":"49.99",...}

# Get a product by ID (notice X-Cache: MISS on first call, HIT on second)
PRODUCT_ID=$(curl -s http://localhost:3000/api/products | jq -r '.products[0].id')
curl -v http://localhost:3000/api/products/$PRODUCT_ID 2>&1 | grep -E "X-Cache|{.*}"
```

### 5. Dev tools (from override file)

| Tool              | URL                           | Credentials            |
|-------------------|-------------------------------|------------------------|
| pgAdmin           | http://localhost:5050         | dev@local.dev / devpass |
| Redis Commander   | http://localhost:8081         | —                      |

---

## Git Workflow (GitFlow)

```
main          ←── production releases only (tagged v1.0.0, v1.1.0 ...)
  └── develop ←── integration branch
        └── feature/add-auth      ← your feature branches
        └── feature/product-search
        └── hotfix/fix-crash      ← urgent production fixes branch from main
```

### Day-to-day workflow

```bash
# Always branch from develop (never from main)
git checkout develop
git pull origin develop
git checkout -b feature/your-feature-name

# Make changes, then commit using Conventional Commits
git add .
git commit -m "feat(user-service): add email verification endpoint"
# ↑ commitlint hook runs here — will reject if format is wrong

# Push and open a PR to develop (not main)
git push origin feature/your-feature-name
# Open PR on GitHub → target: develop
```

### Commit message format

```
<type>(<scope>): <subject>

[optional body]

[optional footer]
```

**Types:** `feat` `fix` `chore` `docs` `refactor` `perf` `test` `ci` `build` `revert`

**Scopes:** `api-gateway` `user-service` `product-service` `deps` `docker` `helm` `terraform` `ci`

```bash
# ✅ Valid
git commit -m "feat(product-service): add Redis cache-aside for product list"
git commit -m "fix(api-gateway): return 503 when user-service is unreachable"
git commit -m "chore(deps): bump express from 4.18.2 to 4.18.3"
git commit -m "ci: add Trivy vulnerability scan to GitHub Actions"
git commit -m "docs: add architecture diagram to README"

# ❌ Invalid (commitlint will reject these)
git commit -m "updated stuff"
git commit -m "WIP"
git commit -m "Fixed the bug"
```

---

## Project Structure

```
aks-shop/
├── .github/
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/              # ← Phase 5: GitHub Actions CI goes here
├── services/
│   ├── api-gateway/            # Port 3000 — routes traffic, no DB
│   │   ├── src/
│   │   │   ├── index.js        # Express app + health check
│   │   │   └── routes/index.js # Proxy rules to downstream services
│   │   ├── Dockerfile          # Multi-stage: builder → runner
│   │   └── package.json
│   ├── user-service/           # Port 3001 — users CRUD, PostgreSQL
│   │   ├── src/
│   │   │   ├── index.js
│   │   │   ├── routes/users.js # GET/POST/DELETE /users
│   │   │   └── db/client.js    # pg Pool with SSL support
│   │   ├── Dockerfile
│   │   └── package.json
│   └── product-service/        # Port 3002 — products CRUD, PostgreSQL + Redis
│       ├── src/
│       │   ├── index.js
│       │   ├── routes/products.js  # Cache-aside pattern with Redis
│       │   ├── db/client.js
│       │   └── db/cache.js     # ioredis client
│       ├── Dockerfile
│       └── package.json
├── docker-compose.yml          # Production-like stack
├── docker-compose.override.yml # Dev extras: hot-reload, pgAdmin, Redis Commander
├── init.sql                    # DB schema + seed data (runs on first postgres boot)
├── .gitignore
├── .commitlintrc.js            # Conventional Commits rules
├── .husky/commit-msg           # Git hook — runs commitlint on every commit
└── package.json                # Root: husky + commitlint devDeps
```

---

## Key Concepts Learned in Phase 1

### Multi-stage Docker builds
The `Dockerfile` in each service has two `FROM` stages. The `builder` installs all dependencies. The `runner` copies only what's needed for production. This keeps images small (Alpine base ~50MB vs full node ~300MB) and avoids shipping dev tools to production.

### Health checks
Every service exposes a `/health` (or `/health/live` + `/health/ready`) endpoint. Docker Compose uses these to determine when a service is ready to accept traffic (`depends_on: condition: service_healthy`). In Phase 6, Kubernetes liveness and readiness probes will use these same endpoints.

### Environment variable injection
No connection strings are hardcoded. `DATABASE_URL`, `REDIS_URL`, and service URLs are injected via `environment:` in docker-compose.yml. In Phase 3 (Kubernetes), these come from `ConfigMaps` and `Secrets` — the application code changes zero.

### Cache-aside pattern
`product-service` checks Redis before hitting PostgreSQL. The `X-Cache: HIT/MISS` response header lets you observe this working. This is the pattern used by production services on Azure Cache for Redis.

---

## Tear down

```bash
# Stop containers (data preserved in volumes)
docker-compose down

# Stop + delete volumes (wipes DB and Redis data)
docker-compose down -v

# Remove built images too
docker-compose down -v --rmi local
```

---

## Next: Phase 2 — Terraform (Azure Infrastructure)

Once you're comfortable with the local stack, move to Phase 2 where Terraform provisions:
- Azure Resource Group
- Azure Container Registry (ACR)
- Azure Kubernetes Service (AKS) cluster
- Virtual Network + subnets
- Azure Key Vault for secrets

```bash
cd terraform/
# (Phase 2 files land here)
```
