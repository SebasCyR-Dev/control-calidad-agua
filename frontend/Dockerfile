# Build del frontend (React + Vite) y servido con nginx.
# El contexto es la raíz del monorepo para poder usar el pnpm-lock.yaml compartido.
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /app

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY services/auth-service/package.json ./services/auth-service/
COPY services/geo-service/package.json ./services/geo-service/
COPY services/field-service/package.json ./services/field-service/
COPY services/gateway/package.json ./services/gateway/
COPY frontend/package.json ./frontend/
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter ./frontend...

COPY frontend ./frontend
RUN pnpm --filter ./frontend build

FROM nginx:alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
