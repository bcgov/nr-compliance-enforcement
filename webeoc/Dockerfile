# Build
# node:22-bookwork-slim as of 2026-10-19
FROM ghcr.io/bcgov/nr-containers/node:22-bookworm-slim@sha256:aba844c8c79641162e943c7695eb8975c8cfc28e7b0caa8d6c931b73d314277c AS build
# Install packages, build and keep only prod packages
USER root
WORKDIR /app
COPY *.json ./
COPY ./src /app/src

RUN npm ci --omit=dev --ignore-scripts && \
    npm run build

# Deployment container
# node:22-bookworm-slim as of 2026-10-19
FROM ghcr.io/bcgov/nr-containers/node:22-bookworm-slim@sha256:aba844c8c79641162e943c7695eb8975c8cfc28e7b0caa8d6c931b73d314277c
# Set node to production
ENV NODE_EN=production
RUN apt-get --no-install-recommends update && apt-get --no-install-recommends install -y \
    curl vim \
    && rm -rf /var/lib/apt/lists/*
# Copy over app
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

# Port and health check
EXPOSE 3002
HEALTHCHECK --interval=30s --timeout=3s CMD curl -f http://localhost:3002/health

# Non-privileged user
USER app

# max old space the heap size, 80MB with 150MB limit in deployment.
CMD ["--max-old-space-size=80", "/app/dist/main"]
