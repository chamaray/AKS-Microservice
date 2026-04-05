const { Router } = require('express');
const Joi        = require('joi');
const bcrypt     = require('bcryptjs');
const { query }  = require('../db/client');

const router = Router();

// ── Validation schemas (Joi) ────────────────────────────────────────────────
const createUserSchema = Joi.object({
  name:     Joi.string().min(2).max(100).required(),
  email:    Joi.string().email().required(),
  password: Joi.string().min(8).required(),
});

// ── GET /users ───────────────────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT id, name, email, created_at FROM users ORDER BY created_at DESC LIMIT 50');
    res.json({ users: rows, count: rows.length });
  } catch (err) {
    next(err);
  }
});

// ── GET /users/:id ───────────────────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT id, name, email, created_at FROM users WHERE id = $1',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// ── POST /users ──────────────────────────────────────────────────────────────
router.post('/', async (req, res, next) => {
  try {
    const { error, value } = createUserSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const hashed = await bcrypt.hash(value.password, 10);
    const { rows } = await query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, created_at',
      [value.name, value.email, hashed]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    next(err);
  }
});

// ── DELETE /users/:id ────────────────────────────────────────────────────────
router.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await query('DELETE FROM users WHERE id = $1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: 'User not found' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
