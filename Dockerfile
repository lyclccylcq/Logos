FROM node:24-bookworm-slim AS manifest
WORKDIR /app
COPY package.json package-lock.json ./

FROM manifest AS production
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund

FROM manifest AS build
RUN npm ci --no-audit --no-fund
COPY client ./client
COPY shared ./shared
COPY public ./public
COPY scripts/build.mjs ./scripts/build.mjs
RUN npm run build

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4173 LOGOS_DB_PATH=/data/logos.sqlite
RUN mkdir -p /data && chown node:node /data
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=production --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node server ./server
COPY --chown=node:node shared ./shared
COPY --chown=node:node content ./content
COPY --chown=node:node scripts/backup.mjs scripts/check-runtime.mjs scripts/bootstrap-user.mjs ./scripts/
COPY --chown=node:node package.json ./package.json
USER node
RUN node --check server/index.mjs && node scripts/check-runtime.mjs
EXPOSE 4173
CMD ["node", "server/index.mjs"]
