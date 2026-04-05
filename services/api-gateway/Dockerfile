# ─────────────────────────────────────────────────────────────────────────────
# Stage 1: builder
#   Install ALL dependencies (including devDeps needed to run tests/lint).
#   Nothing from this stage reaches the final image.
# ─────────────────────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copy manifests first — Docker caches this layer if package.json hasn't changed.
# This means `npm ci` only re-runs when dependencies actually change, not on every code edit.
COPY package*.json ./
RUN npm ci

# Copy source after deps — keeps the dep cache layer intact on code-only changes
COPY src/ ./src/

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2: runner (the actual production image)
#   Only production dependencies + compiled source.
#   Result is ~3× smaller than a single-stage build.
# ─────────────────────────────────────────────────────────────────────────────
FROM node:20-alpine AS runner

# Security: run as non-root user
#   AKS Security baseline requires non-root containers.
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Only production deps
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy only the compiled source from builder
COPY --from=builder /app/src ./src

# Switch to non-root
USER appuser

# Document the port (actual binding is via PORT env var)
EXPOSE 3000

# Kubernetes health checks hit /health — Express serves this in src/index.js
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/index.js"]
