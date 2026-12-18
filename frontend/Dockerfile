# node:22-bookworm-slim as of 2026-10-19
FROM ghcr.io/bcgov/nr-containers/node:22-bookworm-slim@sha256:aba844c8c79641162e943c7695eb8975c8cfc28e7b0caa8d6c931b73d314277c AS build
WORKDIR /app
COPY . .
RUN npm ci --omit=dev && \
    npm run build

# caddy:2.8.4-alpine as of 2026-09-15
FROM ghcr.io/bcgov/nr-containers/caddy:2.8.4-alpine@sha256:a08f7af676b0d5034f71cb2fafd795c0d95c192ac4ab0a196b59efab1bc628ec AS deploy
# Alpine keeps only the latest build, so bump this pin when the base image digest changes
RUN apk add --no-cache curl=8.14.1-r2 libcurl=8.14.1-r2
COPY --from=build /app/dist /app/dist
COPY Caddyfile /etc/caddy/Caddyfile
EXPOSE 3000 3001
USER 1001
HEALTHCHECK --interval=30s --timeout=3s CMD curl -f http://localhost:3001/health || exit 1
