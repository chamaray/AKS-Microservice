require('dotenv').config();
const express  = require('express');
const morgan   = require('morgan');
const helmet   = require('helmet');
const productsRouter = require('./routes/products');

const app  = express();
const PORT = process.env.PORT || 3002;

app.use(helmet());
app.use(morgan('combined'));
app.use(express.json());

app.get('/health/live',  (req, res) => res.json({ status: 'ok' }));
app.get('/health/ready', async (req, res) => {
  const { checkDb }    = require('./db/client');
  const { checkCache } = require('./db/cache');
  try {
    await Promise.all([checkDb(), checkCache()]);
    res.json({ status: 'ok', db: 'connected', cache: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', message: err.message });
  }
});

app.use('/products', productsRouter);

app.use((err, req, res, _next) => {
  console.error('[product-service] error:', err.message);
  res.status(err.status || 500).json({ error: err.message });
});

app.listen(PORT, () => console.log(`[product-service] listening on port ${PORT}`));
module.exports = app;
