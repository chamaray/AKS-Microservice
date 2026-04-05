## What does this PR do?

<!-- One sentence summary -->

## Type of change

- [ ] `feat` — new feature
- [ ] `fix` — bug fix
- [ ] `chore` — dependency/config update
- [ ] `ci` — pipeline change
- [ ] `docs` — documentation only

## Services affected

- [ ] api-gateway
- [ ] user-service
- [ ] product-service
- [ ] infrastructure (Terraform / Helm)

## How to test locally

```bash
# Example:
docker-compose up -d
curl http://localhost:3000/api/products
```

## Checklist

- [ ] Tests pass (`npm test` in each affected service)
- [ ] Lint passes (`npm run lint`)
- [ ] Docker builds locally (`docker-compose build`)
- [ ] No secrets committed (run `git diff --staged | grep -i password`)
- [ ] Commit messages follow Conventional Commits
