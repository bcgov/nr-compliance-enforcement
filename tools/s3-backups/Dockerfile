# alpine:3.20 as of 2026-09-15
FROM ghcr.io/bcgov/nr-containers/alpine/base:3.20@sha256:8d0dc3fb198c570c6a6846d299db4cb230ec36f43be8c48402e57f875f49d1b8

RUN apk add --no-cache rclone curl

# OpenShift assigns a random UID; give rclone a writable config dir
ENV RCLONE_CONFIG=/tmp/rclone.conf HOME=/tmp
USER 1001

ENTRYPOINT ["/bin/sh"]
