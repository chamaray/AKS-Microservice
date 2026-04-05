const Redis = require('ioredis');

// ── Redis client (ioredis) ────────────────────────────────────────────────────
// In Docker Compose: REDIS_URL = redis://redis:6379
// In Kubernetes:     REDIS_URL injected from Secret → Azure Cache for Redis
//
// ioredis auto-reconnects with exponential backoff — important for AKS pod
// restarts where Redis may briefly be unavailable.
const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379', {
  maxRetriesPerRequest: 3,
  enableReadyCheck:     true,
  lazyConnect:          false,
  retryStrategy: (times) => Math.min(times * 100, 3000), // wait up to 3s between retries
});

redis.on('connect',   () => console.log('[product-service] Redis connected'));
redis.on('error',     (err) => console.error('[product-service] Redis error:', err.message));
redis.on('reconnecting', () => console.log('[product-service] Redis reconnecting...'));

// Used by readiness probe
const checkCache = () => redis.ping();

module.exports = redis;
module.exports.checkCache = checkCache;
