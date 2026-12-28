# Docker image of the SongSetCentral server (ADR-0063 §2b), built from the server
# bundle by tool/server-dist/build-image.sh (make server-image). The build
# context holds the unpacked bundle of each architecture in songsetcentral-<arch>/
# and an empty pb_data/; a multi-platform build picks the bundle by
# TARGETARCH.
#
# Base: distroless "static" (no shell, no package manager), non-root user
# 65532, pinned by digest; tool/check-deps.sh reports a newer digest or a
# newer Debian series.
FROM gcr.io/distroless/static-debian13:nonroot@sha256:8ce6dd87e9823c5b48dcfb2c8604714ccb351ce59607327bcc4957448da279b5

ARG TARGETARCH
ARG VERSION=unknown
LABEL org.opencontainers.image.title="SongSetCentral server" \
      org.opencontainers.image.description="PocketBase backend and web client of SongSetCentral" \
      org.opencontainers.image.source="https://github.com/tvyzqx/songsetcentral-server" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.version="${VERSION}"

# The program belongs to root and is read-only for the server; only the data
# volume is writable (created with its owner, so named volumes inherit it).
COPY --chown=0:0 songsetcentral-${TARGETARCH}/ /songsetcentral/
COPY --chown=65532:65532 pb_data/ /songsetcentral/pb_data/
# The server's own key and the setup code, apart from the data and its backups.
COPY --chown=65532:65532 keys/ /songsetcentral/keys/

USER 65532:65532
WORKDIR /songsetcentral
VOLUME ["/songsetcentral/pb_data", "/songsetcentral/keys"]
EXPOSE 8090

# The binary checks itself (no curl in distroless); every 2 s while starting.
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --start-interval=2s --retries=3 \
  CMD ["/songsetcentral/pocketbase", "healthcheck", "--dev=false", "--encryptionEnv=SSC_SETTINGS_KEY"]

# Go tidies up only when this much is in use, or it takes more and more while
# many people come at once: 100 guests of a set need 420 instead of 660 MB. Not
# a limit; `environment:` in the compose file changes it.
ENV GOMEMLIMIT=384MiB

# --encryptionEnv: PocketBase's settings (the SMTP password among them) are
# encrypted when SSC_SETTINGS_KEY is set (issue #1621); every command
# needs the flag then, also the health check.
ENTRYPOINT ["/songsetcentral/pocketbase"]
CMD ["serve", "--dev=false", "--encryptionEnv=SSC_SETTINGS_KEY", "--http=0.0.0.0:8090", "--dir=/songsetcentral/pb_data", "--hooksDir=/songsetcentral/pb_hooks", "--hooksWatch=false", "--automigrate=false", "--migrationsDir=/songsetcentral/pb_migrations", "--publicDir=/songsetcentral/pb_public"]
