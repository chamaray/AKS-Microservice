const { Router } = require('express');
const Joi        = require('joi');
const { query }  = require('../db/client');
const cache      = require('../db/cache');

const router = Router();
const CACHE_TTL = 60; // seconds — products list cached for 1 minute

const productSchema = Joi.object({
  name:        Joi.string().min(2).max(200).required(),
  description: Joi.string().max(1000),
  price:       Joi.number().positive().precision(2).required(),
  stock:       Joi.number().integer().min(0).default(0),
});

// ── GET /products ─────────────────────────────────────────────────────────────
// Cache-aside pattern:
//   1. Check Redis → cache hit: return immediately (fast path)
//   2. Cache miss: query PostgreSQL, store result in Redis, return
//
// This is exactly how AKS workloads use Azure Cache for Redis in production.
router.get('/', async (req, res, next) => {
  try {
    const CACHE_KEY = 'products:all';
    const cached    = await cache.get(CACHE_KEY);

    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json(JSON.parse(cached));
    }

    const { rows } = await query(
      'SELECT id, name, description, price, stock, created_at FROM products ORDER BY created_at DESC'
    );
    const payload = { products: rows, count: rows.length };

    await cache.set(CACHE_KEY, JSON.stringify(payload), 'EX', CACHE_TTL);
    res.set('X-Cache', 'MISS');
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

// ── GET /products/:id ─────────────────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const CACHE_KEY = `products:${req.params.id}`;
    const cached    = await cache.get(CACHE_KEY);

    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json(JSON.parse(cached));
    }

    const { rows } = await query(
      'SELECT id, name, description, price, stock, created_at FROM products WHERE id = $1',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });

    await cache.set(CACHE_KEY, JSON.stringify(rows[0]), 'EX', CACHE_TTL);
    res.set('X-Cache', 'MISS');
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// ── POST /products ────────────────────────────────────────────────────────────
router.post('/', async (req, res, next) => {
  try {
    const { error, value } = productSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { rows } = await query(
      'INSERT INTO products (name, description, price, stock) VALUES ($1, $2, $3, $4) RETURNING *',
      [value.name, value.description, value.price, value.stock]
    );

    // Invalidate list cache so next GET /products fetches fresh data
    await cache.del('products:all');

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
