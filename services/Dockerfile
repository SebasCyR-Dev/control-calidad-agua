# Dockerfile compartido por los microservicios NestJS (build multi-etapa).
# Uso: docker build -f services/Dockerfile --build-arg SERVICE=field-service .
#
# Etapa 1: instala con el lockfile (mismas versiones que se probaron), compila y
#          extrae solo las dependencias de producción con `pnpm deploy`.
# Etapa 2: imagen final pequeña, sin código fuente ni devDependencies, sin root.

FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /app
ARG SERVICE

# Solo los package.json primero: la capa de dependencias se cachea mientras no cambien.
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml tsconfig.base.json ./
COPY services/auth-service/package.json ./services/auth-service/
COPY services/geo-service/package.json ./services/geo-service/
COPY services/field-service/package.json ./services/field-service/
COPY services/gateway/package.json ./services/gateway/
COPY frontend/package.json ./frontend/
# El caché de BuildKit conserva los paquetes descargados entre builds (y entre servicios).
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter ./services/${SERVICE}...

COPY services/${SERVICE} ./services/${SERVICE}
RUN pnpm --filter ./services/${SERVICE} build \
 && pnpm --filter ./services/${SERVICE} deploy --legacy --prod /out

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out ./
# Carpeta de archivos subidos: se crea con el dueño correcto para que el volumen sea escribible.
RUN mkdir -p /data/uploads && chown node:node /data/uploads
USER node
CMD ["node", "dist/main.js"]
