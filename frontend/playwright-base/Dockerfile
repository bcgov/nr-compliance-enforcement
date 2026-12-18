# Base of playwright containing costly browser installs, overlaid with e2e test code
# node:22-bookworm-slim as of 2026-10-19
FROM ghcr.io/bcgov/nr-containers/node:22-bookworm-slim@sha256:aba844c8c79641162e943c7695eb8975c8cfc28e7b0caa8d6c931b73d314277c

# Must match @playwright/test in frontend/package.json
ENV PLAYWRIGHT_VERSION=1.62.1
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl dnsutils \
 && mkdir /tmp/pw \
 && npm install --prefix /tmp/pw --ignore-scripts --no-save --no-audit --no-fund "playwright@${PLAYWRIGHT_VERSION}" \
 && node /tmp/pw/node_modules/playwright/cli.js install --with-deps webkit \
 && rm -rf /tmp/pw /var/lib/apt/lists/* /root/.npm \
 && chown -R 1000:0 /ms-playwright \
 && chmod -R g+rwX /ms-playwright

# One-shot test runner, not a service: there is nothing to probe
HEALTHCHECK NONE

USER 1000
