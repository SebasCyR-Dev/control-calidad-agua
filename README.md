# AquaControl · Control de calidad de agua

Proyecto final — Taller de Ingeniería Web. Plataforma para gestionar y supervisar el muestreo y
análisis de agua en comunidades, con trazabilidad por técnico, ubicación geográfica precisa y una
página pública de concientización. Los requerimientos están en el PDF "Análisis de agua".

| Capa | Tecnología |
|---|---|
| Backend (lenguaje tipado) | **NestJS 11 + TypeScript**, arquitectura **limpia / hexagonal**, 4 microservicios |
| Frontend | **React 19 + Vite + TypeScript**, React Router, TanStack Query, Leaflet, Recharts, lucide-react |
| Base de datos | **PostgreSQL 16 + PostGIS** (un schema por microservicio) |
| Pruebas | Jest (backend) y Vitest + Testing Library (frontend) |
| Despliegue | Docker Compose · **Caddy** con dominio y SSL (HTTPS automático) |

## Qué hace

- **Público (sin iniciar sesión):** galería de cuerpos de agua con foto, tipo y estado, filtros, vista de
  mapa, detalle con artículo informativo, galería de imágenes/videos, historial técnico y gráficos.
- **Administrador:** usuarios, departamentos/municipios/comunidades, cuerpos de agua (con mapa, galería y
  artículo), salidas de campo, **revisión y publicación** de análisis y reportes por comunidad (con CSV).
- **Técnico:** ve solo sus salidas y registra análisis con vista previa en vivo: **turbidez**, **caudal**
  (Q = A × V), y los parámetros de la sección "Investigación": **pH**, **oxígeno disuelto** y **temperatura**.
  Adjunta fotos o videos como evidencia.

## Arranque rápido (Docker)

```bash
cp .env.example .env          # edita las claves; en Windows: copy .env.example .env
docker compose up -d --build
```

Abre **https://localhost** (acepta el certificado local de Caddy la primera vez).
Si en tu máquina el puerto 80 o 5432 ya está ocupado, cámbialos en `.env` (`HTTP_PORT`, `DB_HOST_PORT`).

El primer administrador se crea con `ADMIN_EMAIL` / `ADMIN_PASSWORD` del `.env`.

### Datos de demostración (opcional)

```bash
node scripts/seed-demo.mjs        # 6 cuerpos de agua con fotos, 3 técnicos, 4 salidas y ~25 análisis
```

Cuentas creadas: los técnicos `carlos.mamani@agua.local`, `lucia.rojas@agua.local` y
`marco.vargas@agua.local` (clave `Tecnico-2026`).

### Producción

Pon tu dominio real en `DOMAIN` dentro de `.env`: Caddy obtiene y renueva el certificado Let's Encrypt solo,
siempre que el DNS apunte al servidor y los puertos 80/443 estén abiertos.
Usa claves largas y aleatorias para `JWT_SECRET`, `INTERNAL_API_KEY` y `POSTGRES_PASSWORD`.

### Actualizar una base de datos existente

Las instalaciones nuevas ya traen todo (`db/init.sql`). Si tu volumen es anterior a una versión, aplica las
migraciones (son idempotentes):

```bash
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/migrations/002-parametros.sql
```

## Desarrollo

```bash
pnpm install
pnpm test                         # backend (Jest) + frontend (Vitest)
pnpm --filter frontend dev        # http://localhost:5173, usa la API de Docker (https://localhost)
```

## Estructura

```
services/
  gateway/         Único punto de entrada: JWT, rutas, límites, API pública agregada
  auth-service/    Usuarios y login (ADMIN / TECNICO)
  geo-service/     Departamentos, municipios, comunidades, cuerpos de agua (PostGIS) y galería
  field-service/   Salidas de campo, análisis, evidencias, publicación y reportes
frontend/          React + Vite (features/, shared/ui, shared/components)
db/init.sql        Esquema PostgreSQL + PostGIS      db/migrations/  Cambios para bases existentes
proxy/Caddyfile    Dominio y SSL automático
scripts/           seed-demo.mjs (datos de demostración)
docs/              ARQUITECTURA.md (diagramas, patrones, endpoints, permisos)
```

Más detalle de arquitectura, patrones de diseño, permisos y modelo de datos en
[docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Estado

- [x] Requerimientos funcionales del PDF (usuarios, localidades, cuerpos de agua, salidas de campo, análisis, página pública, reportes)
- [x] Sección "Investigación": pH, oxígeno disuelto y temperatura
- [x] Backend en TypeScript con arquitectura hexagonal, microservicios, base relacional y pruebas unitarias
- [x] Dominio y SSL (Caddy), Docker Compose
- [x] DNS local (`aquacontrol.test`) con certificado propio
- [x] CI/CD con GitHub Actions y runner propio

DNS, certificado y pipeline: [docs/DEFENSA.md](docs/DEFENSA.md).
