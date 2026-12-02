# syntax=docker/dockerfile:1

# ------------------------------------------------------------
# Dependencies, cached separately so code changes skip npm ci
# ------------------------------------------------------------
FROM node:24-alpine AS deps

WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci


# ------------------------------------------------------------
# Build. Environment variables aren't needed: lib/env.ts uses
# placeholders during next build and validates the real values
# when the server starts.
# ------------------------------------------------------------
FROM node:24-alpine AS builder

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build


# ------------------------------------------------------------
# Runtime: the standalone server and its static assets only
# ------------------------------------------------------------
FROM node:24-alpine

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node

EXPOSE 3000

# /sign-in is public, so it answers without a session.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://localhost:3000/sign-in').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"

CMD ["node", "server.js"]
