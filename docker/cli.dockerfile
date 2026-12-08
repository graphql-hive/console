ARG NODE_VERSION_TAG
FROM node${NODE_VERSION_TAG}

# Changes daily (set by docker.hcl) so this layer is not reused from the build cache indefinitely.
ARG APT_UPGRADE_CACHE_BUST
RUN echo "apt upgrade: $APT_UPGRADE_CACHE_BUST" && apt-get update && apt-get upgrade -y && apt-get install -y --no-install-recommends ca-certificates git && rm -rf /var/lib/apt/lists/*

ARG CLI_VERSION

# `npm install --global` ignores `overrides`, so install the CLI as a local project and link its binary.
# The overrides patch vulnerable transitive dependencies (keep in sync with the root package.json `pnpm.overrides`).
WORKDIR /usr/local/lib/hive-cli
RUN printf '{"private":true,"dependencies":{"@graphql-hive/cli":"%s"},"overrides":{"powershell-utils@<0.2.1":"0.2.1"}}\n' "${CLI_VERSION}" > package.json \
  && npm install --omit=dev --no-audit --no-fund \
  && ln -s /usr/local/lib/hive-cli/node_modules/.bin/hive /usr/local/bin/hive \
  && rm -rf /usr/local/lib/node_modules/npm \
    /usr/local/lib/node_modules/corepack \
    /opt/yarn-v* \
    /usr/local/bin/npm \
    /usr/local/bin/npx \
    /usr/local/bin/corepack \
    /usr/local/bin/yarn \
    /usr/local/bin/yarnpkg \
    /root/.npm

WORKDIR /usr/src/app

LABEL org.opencontainers.image.licenses=MIT
LABEL org.opencontainers.image.title=$IMAGE_TITLE
LABEL org.opencontainers.image.version=$RELEASE
LABEL org.opencontainers.image.description=$IMAGE_DESCRIPTION
LABEL org.opencontainers.image.authors="The Guild"
LABEL org.opencontainers.image.vendor="Kamil Kisiela"
LABEL org.opencontainers.image.url="https://github.com/graphql-hive/platform"
LABEL org.opencontainers.image.source="https://github.com/graphql-hive/platform"

ENV ENVIRONMENT=production
ENV RELEASE=$RELEASE
RUN hive --version

ENTRYPOINT ["hive"]
