require('dotenv').config();
const express  = require('express');
const morgan   = require('morgan');
const helmet   = require('helmet');
const usersRouter = require('./routes/users');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(helmet());
app.use(morgan('combined'));
app.use(express.json());

// ── Kubernetes health probes ────────────────────────────────────────────────
// liveness:  is the process alive?
// readiness: is the DB connection ready to serve traffic?
app.get('/health/live',  (req, res) => res.json({ status: 'ok' }));
app.get('/health/ready', async (req, res) => {
  const { checkDb } = require('./db/client');
  try {
    await checkDb();
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', db: err.message });
  }
});

app.use('/users', usersRouter);

app.use((err, req, res, _next) => {
  console.error('[user-service] error:', err.message);
  res.status(err.status || 500).json({ error: err.message });
});

app.listen(PORT, () => console.log(`[user-service] listening on port ${PORT}`));
module.exports = app;
