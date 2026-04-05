const { Router } = require('express');
const proxy      = require('express-http-proxy');

const router = Router();

// ── Service URLs come from env vars.
//    In Docker Compose  → service names (user-service, product-service)
//    In Kubernetes      → ClusterIP service DNS (user-service.default.svc.cluster.local)
//    Both are injected via environment variables so the code never changes.
const USER_SERVICE_URL    = process.env.USER_SERVICE_URL    || 'http://user-service:3001';
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:3002';

// ── Proxy rules ─────────────────────────────────────────────────────────────
// GET /api/users/**   → user-service
// GET /api/products/** → product-service
//
// express-http-proxy strips the matched prefix and forwards the remainder.
// e.g. GET /api/users/123 → GET /users/123 on user-service:3001

router.use(
  '/api/users',
  proxy(USER_SERVICE_URL, {
    proxyReqPathResolver: (req) => `/users${req.url}`,
    proxyErrorHandler: (err, res, next) => {
      console.error('[api-gateway] user-service unreachable:', err.message);
      res.status(503).json({ error: 'User service unavailable' });
    },
  })
);

router.use(
  '/api/products',
  proxy(PRODUCT_SERVICE_URL, {
    proxyReqPathResolver: (req) => `/products${req.url}`,
    proxyErrorHandler: (err, res, next) => {
      console.error('[api-gateway] product-service unreachable:', err.message);
      res.status(503).json({ error: 'Product service unavailable' });
    },
  })
);

// ── Root route ──────────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  res.json({
    service: 'api-gateway',
    version: '1.0.0',
    endpoints: ['/api/users', '/api/products'],
  });
});

module.exports = router;
