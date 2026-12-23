# Two images from one build: `--target api` and `--target web`.

FROM node:22-alpine AS source
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /repo
# Downloads again only when the lockfile changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
RUN pnpm install --offline --frozen-lockfile && pnpm build:contracts

FROM source AS build-api
RUN pnpm --filter @shop/api build \
  && pnpm --filter @shop/api deploy --prod --offline \
    --config.inject-workspace-packages=true /out

FROM source AS build-web
# Written into the pages that are rendered ahead of time.
ARG SITE_URL
ENV SITE_URL=$SITE_URL NEXT_OUTPUT=standalone
# Git keeps no empty folders, and the image needs this one to copy from.
RUN mkdir -p apps/web/public && pnpm --filter @shop/web build

FROM node:22-alpine AS api
ENV NODE_ENV=production PORT=4000 NPM_CONFIG_UPDATE_NOTIFIER=false
WORKDIR /app
COPY --from=build-api /out ./
# Tells the server and /health which commit this is.
ARG VERSION=development
ENV VERSION=$VERSION
LABEL org.opencontainers.image.revision=$VERSION \
  org.opencontainers.image.source=https://github.com/lequan170205/lach-cach
USER node
EXPOSE 4000
HEALTHCHECK --interval=10s --start-period=20s --start-interval=1s \
  CMD wget -qO- http://127.0.0.1:$PORT/health || exit 1
CMD ["node", "dist/main.js"]

FROM node:22-alpine AS web
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build-web --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build-web --chown=node:node /repo/apps/web/.next/static apps/web/.next/static
COPY --from=build-web --chown=node:node /repo/apps/web/public apps/web/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --start-period=20s --start-interval=1s \
  CMD wget -qO /dev/null http://127.0.0.1:$PORT/ || exit 1
CMD ["node", "apps/web/server.js"]
