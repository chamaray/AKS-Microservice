require('dotenv').config();
const express = require('express');
const morgan  = require('morgan');
const helmet  = require('helmet');
const routes  = require('./routes');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Security & logging middleware ──────────────────────────────────────────
app.use(helmet());                     // Sets secure HTTP headers
app.use(morgan('combined'));           // Access logs — collected by Prometheus/Fluentd in AKS
app.use(express.json());

// ── Health check (required by Kubernetes liveness + readiness probes) ──────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'api-gateway', ts: new Date().toISOString() });
});

// ── Routes (proxy to downstream services) ─────────────────────────────────
app.use('/', routes);

// ── Global error handler ───────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('[api-gateway] unhandled error:', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`[api-gateway] listening on port ${PORT}`);
  console.log(`[api-gateway] USER_SERVICE_URL  = ${process.env.USER_SERVICE_URL}`);
  console.log(`[api-gateway] PRODUCT_SERVICE_URL = ${process.env.PRODUCT_SERVICE_URL}`);
});

module.exports = app; // exported for supertest in unit tests
