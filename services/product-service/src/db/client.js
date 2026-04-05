const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => console.error('[product-service] DB pool error:', err.message));

const query   = (text, params) => pool.query(text, params);
const checkDb = () => pool.query('SELECT 1');

module.exports = { query, checkDb, pool };
