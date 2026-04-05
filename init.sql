-- ── init.sql ──────────────────────────────────────────────────────────────────
-- Runs once automatically when the postgres container first starts.
-- (Docker mounts this into /docker-entrypoint-initdb.d/)
--
-- In production (AKS): use a proper migration tool like Flyway or golang-migrate.
-- This file is only for local Docker Compose bootstrapping.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── users table ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ── products table ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id            UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(200)   NOT NULL,
  description   TEXT,
  price         NUMERIC(10,2)  NOT NULL CHECK (price > 0),
  stock         INTEGER        NOT NULL DEFAULT 0 CHECK (stock >= 0),
  created_at    TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- ── Seed data (dev only) ───────────────────────────────────────────────────────
INSERT INTO products (name, description, price, stock) VALUES
  ('AKS T-Shirt',     'Cloud-native fashion',         29.99, 100),
  ('Helm Chart Mug',  'Perfect for DevOps mornings',   14.99, 50),
  ('Terraform Hoodie','Infrastructure as Clothing',    59.99, 25)
ON CONFLICT DO NOTHING;
