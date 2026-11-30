# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS deps

WORKDIR /app

# Production node_modules are installed on the host (scripts/host-build.sh) so the
# registry is not hit from inside Docker’s network stack.
COPY .cache/host-build/docker-prod/ ./

FROM node:24-bookworm-slim

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages ./packages
COPY .cache/host-build/docker-prod/package.json .cache/host-build/docker-prod/package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/graphql/package.json ./packages/graphql/
COPY packages/shared/dist ./packages/shared/dist
COPY packages/graphql/dist ./packages/graphql/dist

CMD ["npm", "run", "start", "-w", "@lissner/graphql"]