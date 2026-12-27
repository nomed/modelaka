FROM node:22.23.2-bookworm-slim

ARG SOURCE_REVISION
LABEL org.opencontainers.image.title="Modelaka Knowledge Runtime" \
      org.opencontainers.image.source="https://github.com/nomed/modelaka" \
      org.opencontainers.image.revision="${SOURCE_REVISION}"

ENV NODE_ENV=production \
    MODELAKA_STATE_DIR=/var/lib/modelaka/state \
    MODELAKA_BACKUP_HOUR_UTC=03

WORKDIR /opt/modelaka
COPY . .

RUN set -eu; \
    printf '%s\n' "$SOURCE_REVISION" | grep -Eq '^[0-9a-f]{40}$'; \
    printf '%s\n' "$SOURCE_REVISION" > BUILD_REVISION; \
    chmod 0444 BUILD_REVISION; \
    groupadd --gid 10001 modelaka; \
    useradd --uid 10001 --gid 10001 --no-create-home --shell /usr/sbin/nologin modelaka; \
    mkdir -p /var/lib/modelaka/state; \
    chown 10001:10001 /var/lib/modelaka/state; \
    chmod 0700 /var/lib/modelaka/state; \
    chown -R root:root /opt/modelaka; \
    chmod -R a-w /opt/modelaka; \
    command -v flock; \
    node --version; \
    node --input-type=module -e "import {DatabaseSync} from 'node:sqlite'; const db=new DatabaseSync(':memory:'); db.close();"

USER 10001:10001
ENTRYPOINT ["/bin/sh", "scripts/run-knowledge-container.sh"]
