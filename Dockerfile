# syntax=docker/dockerfile:1

# =============================================================================
# HTTP/MQTT Load Tester
#
# Multi-stage: the frontend is built inside the image, so the host's glibc/Node
# version is irrelevant. (Building on the host is what produces the
# "@rollup/rollup-linux-x64-gnu ... GLIBC_2.32 not found" failure on older
# Ubuntu — Rollup's native binary needs a newer glibc than the host provides.)
# =============================================================================

ARG NODE_VERSION=22-bookworm-slim

# ---------- stage 1: build the dashboard ------------------------------------
FROM node:${NODE_VERSION} AS web-build
WORKDIR /app

# The build reads `version` from the root package.json (see web/vite.config.js),
# so it must be present before `vite build` runs.
COPY package.json ./
COPY web/package.json web/package-lock.json* ./web/

# `npm ci` when a lockfile exists (reproducible), otherwise fall back to install.
RUN --mount=type=cache,target=/root/.npm \
    cd web && \
    if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY web/ ./web/
RUN cd web && npm run build

# ---------- stage 2: production dependencies --------------------------------
FROM node:${NODE_VERSION} AS deps
WORKDIR /app

COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm \
    if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

# ---------- stage 3: runtime ------------------------------------------------
FROM node:${NODE_VERSION} AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    PORT=8787 \
    LT_DATA_DIR=/data

# tini reaps zombies and forwards signals, so `docker stop` terminates the run
# promptly instead of waiting out the 10s kill timeout.
RUN apt-get update \
    && apt-get install -y --no-install-recommends tini wget \
    && rm -rf /var/lib/apt/lists/*

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY server/ ./server/
COPY scripts/ ./scripts/
COPY devices.example.json ./
COPY --from=web-build /app/web/dist ./web/dist

# Data lives on a volume so devices and reports survive container replacement.
RUN mkdir -p /data/reports && chown -R node:node /data /app

USER node
VOLUME ["/data"]
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1 || exit 1

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "server/index.mjs"]
