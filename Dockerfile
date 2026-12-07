FROM node:22-alpine AS base

WORKDIR /app
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
# corepack install reads the pinned version from "packageManager" and caches
# both the launcher and the native pnpm binary in this layer, so later stages
# reuse them instead of downloading pnpm again.
RUN corepack enable
COPY package.json ./
RUN corepack install && pnpm --version

FROM base AS dependencies

COPY pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM base AS builder

# Vite embeds VITE_* values in the bundle at build time, and .env files are not
# copied into the image, so hosts must pass them as build arguments. The
# defaults match src/shared/lib/env/schema.ts.
ARG VITE_APP_NAME="DistriLux Portal de Pedidos"
ARG VITE_APP_URL=http://localhost:5173
ARG VITE_API_URL=http://localhost:3001
ARG VITE_DEMO_MODE=false

COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN pnpm rebuild && pnpm build

FROM nginxinc/nginx-unprivileged:1.29-alpine AS runner

# The entrypoint renders the template into conf.d with these values; hosts
# override them (on Railway: the back end's private URL and resolver [fd12::10]).
ENV API_UPSTREAM=http://127.0.0.1:3001 NGINX_RESOLVER=127.0.0.11
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
