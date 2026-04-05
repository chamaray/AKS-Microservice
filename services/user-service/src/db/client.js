const { Pool } = require('pg');

// ── PostgreSQL connection pool ────────────────────────────────────────────────
// In Docker Compose: DATABASE_URL = postgres://user:pass@postgres:5432/shopdb
// In Kubernetes:     DATABASE_URL is injected from a Kubernetes Secret
//                    (sourced from Azure Key Vault via CSI driver — see Phase 3)
//
// Pool (not single Client) is used because:
//   - Each HTTP request gets a connection from the pool, returns it when done
//   - pg.Pool handles reconnections, idle timeouts, max connections
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max:             10,   // max connections in pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }  // Azure Database for PostgreSQL requires SSL
    : false,
});

pool.on('error', (err) => {
  console.error('[user-service] unexpected DB pool error:', err.message);
});

// ── Exported helpers ──────────────────────────────────────────────────────────
const query = (text, params) => pool.query(text, params);

// Used by readiness probe — runs a cheap query to confirm DB is reachable
const checkDb = () => pool.query('SELECT 1');

module.exports = { query, checkDb, pool };
