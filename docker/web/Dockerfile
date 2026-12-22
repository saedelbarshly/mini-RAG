# Build context: web/
FROM node:26-alpine AS base
WORKDIR /repo
RUN npm install --global pnpm@12.30.1

# Keep only what the web app needs, so unrelated changes do not reinstall packages.
FROM base AS prune
COPY . .
RUN pnpm dlx turbo@2.11.17 prune @minirag/web --docker

FROM base AS build
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=prune /repo/out/json/ ./
RUN pnpm install --frozen-lockfile
COPY --from=prune /repo/out/full/ ./
COPY tsconfig.base.json ./
RUN pnpm exec turbo run build --filter=@minirag/web

FROM node:26-alpine
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
