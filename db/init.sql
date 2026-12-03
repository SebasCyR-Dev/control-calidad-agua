-- Control de calidad de agua: esquema inicial (PostgreSQL 16 + PostGIS)
-- Un schema por microservicio. No hay FKs entre schemas: se referencian por UUID.

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS geo;
CREATE SCHEMA IF NOT EXISTS field;

-- ───────────────────────── auth ─────────────────────────
CREATE TABLE auth.usuarios (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre        text        NOT NULL,
  email         text        NOT NULL UNIQUE,
  password_hash text        NOT NULL,
  rol           text        NOT NULL CHECK (rol IN ('ADMIN', 'TECNICO')),
  activo        boolean     NOT NULL DEFAULT true,  -- false = dado de baja
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- ───────────────────────── geo ──────────────────────────
CREATE TABLE geo.departamentos (
  id     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL UNIQUE
);

CREATE TABLE geo.municipios (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  departamento_id uuid NOT NULL REFERENCES geo.departamentos(id),
  nombre          text NOT NULL,
  UNIQUE (departamento_id, nombre)
);

CREATE TABLE geo.comunidades (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  municipio_id uuid NOT NULL REFERENCES geo.municipios(id),
  nombre       text NOT NULL,
  UNIQUE (municipio_id, nombre)
);

CREATE TABLE geo.cuerpos_agua (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  comunidad_id uuid NOT NULL REFERENCES geo.comunidades(id),
  nombre       text NOT NULL,
  tipo         text NOT NULL CHECK (tipo IN ('RIO', 'ARROYO', 'LAGO', 'HUMEDAL')),
  descripcion  text,
  articulo     text,                                  -- artículo informativo (lo redacta el admin)
  ubicacion    geography(Point, 4326) NOT NULL,       -- lon/lat
  activo       boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cuerpos_agua_ubicacion_gix ON geo.cuerpos_agua USING gist (ubicacion);

CREATE TABLE geo.medios (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cuerpo_agua_id  uuid NOT NULL REFERENCES geo.cuerpos_agua(id) ON DELETE CASCADE,
  tipo            text NOT NULL CHECK (tipo IN ('IMAGEN', 'VIDEO')),
  url             text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ──────────────────────── field ─────────────────────────
CREATE TABLE field.salidas_campo (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  descripcion  text        NOT NULL,
  fecha_inicio date        NOT NULL,
  fecha_fin    date        NOT NULL,
  creado_por   uuid        NOT NULL,                  -- auth.usuarios.id (sin FK)
  created_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (fecha_fin >= fecha_inicio)
);

CREATE TABLE field.salida_tecnicos (
  salida_id  uuid NOT NULL REFERENCES field.salidas_campo(id) ON DELETE CASCADE,
  tecnico_id uuid NOT NULL,                           -- auth.usuarios.id (sin FK)
  PRIMARY KEY (salida_id, tecnico_id)
);

CREATE TABLE field.salida_cuerpos_agua (
  salida_id      uuid NOT NULL REFERENCES field.salidas_campo(id) ON DELETE CASCADE,
  cuerpo_agua_id uuid NOT NULL,                       -- geo.cuerpos_agua.id (sin FK)
  PRIMARY KEY (salida_id, cuerpo_agua_id)
);

CREATE TABLE field.muestreos (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salida_id      uuid NOT NULL REFERENCES field.salidas_campo(id),
  cuerpo_agua_id uuid NOT NULL,
  tecnico_id     uuid NOT NULL,
  tipo           text NOT NULL CHECK (tipo IN ('TURBIDEZ', 'CAUDAL', 'PH', 'OXIGENO_DISUELTO', 'TEMPERATURA')),
  fecha          timestamptz NOT NULL DEFAULT now(),
  estado         text NOT NULL DEFAULT 'BORRADOR' CHECK (estado IN ('BORRADOR', 'PUBLICADO')),
  publicado_por  uuid,
  publicado_en   timestamptz,
  observaciones  text
);
CREATE INDEX muestreos_cuerpo_fecha_idx ON field.muestreos (cuerpo_agua_id, fecha DESC);

CREATE TABLE field.analisis_turbidez (
  muestreo_id   uuid PRIMARY KEY REFERENCES field.muestreos(id) ON DELETE CASCADE,
  ntu           numeric(8,2) NOT NULL CHECK (ntu >= 0),
  clasificacion text NOT NULL CHECK (clasificacion IN
    ('MUY_CLARA', 'CLARA', 'LIGERAMENTE_TURBIA', 'TURBIA', 'MUY_TURBIA'))
);

CREATE TABLE field.analisis_caudal (
  muestreo_id       uuid PRIMARY KEY REFERENCES field.muestreos(id) ON DELETE CASCADE,
  ancho             numeric(8,2) NOT NULL CHECK (ancho > 0),             -- m
  profundidad_media numeric(8,2) NOT NULL CHECK (profundidad_media > 0), -- m
  velocidad         numeric(8,3) NOT NULL CHECK (velocidad >= 0),        -- m/s
  area              numeric(10,4) NOT NULL,                              -- m²
  caudal            numeric(12,4) NOT NULL                               -- m³/s
);

-- pH (adimensional), oxígeno disuelto (mg/L) y temperatura (°C): un valor y, si aplica, su clasificación
CREATE TABLE field.analisis_parametro (
  muestreo_id   uuid PRIMARY KEY REFERENCES field.muestreos(id) ON DELETE CASCADE,
  valor         numeric(8,2) NOT NULL,
  clasificacion text           -- NULL para la temperatura (solo se registra el valor)
);

CREATE TABLE field.muestreo_medios (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  muestreo_id uuid NOT NULL REFERENCES field.muestreos(id) ON DELETE CASCADE,
  tipo        text NOT NULL CHECK (tipo IN ('IMAGEN', 'VIDEO')),
  url         text NOT NULL
);
