# flyway/flyway:9.10-alpine as of 2026-09-15
FROM ghcr.io/bcgov/nr-containers/flyway:9.10-alpine@sha256:6dabccba67e9d6732fa0871c6623092c2808e42a3b98875f3d664e3ed5da0fac

# Create directory for test and baseline scripts before we switch to app user
RUN mkdir -p /flyway/sql-test && mkdir -p /flyway/baseline && adduser -D app

# Non-root user
USER app

# Copy migrations
COPY ./migrations /flyway/sql
COPY ./test-only-migrations /flyway/sql-test
COPY ./baseline /flyway/baseline

# Startup
CMD ["info","migrate","info"]