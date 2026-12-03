-- Migración 002: parámetros adicionales (pH, oxígeno disuelto, temperatura).
-- Solo hace falta en bases de datos creadas ANTES de esta versión (init.sql ya lo incluye para instalaciones nuevas).
-- Es idempotente: se puede ejecutar más de una vez.
--
--   docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/migrations/002-parametros.sql

BEGIN;

ALTER TABLE field.muestreos DROP CONSTRAINT IF EXISTS muestreos_tipo_check;
ALTER TABLE field.muestreos
  ADD CONSTRAINT muestreos_tipo_check
  CHECK (tipo IN ('TURBIDEZ', 'CAUDAL', 'PH', 'OXIGENO_DISUELTO', 'TEMPERATURA'));

CREATE TABLE IF NOT EXISTS field.analisis_parametro (
  muestreo_id   uuid PRIMARY KEY REFERENCES field.muestreos(id) ON DELETE CASCADE,
  valor         numeric(8,2) NOT NULL,
  clasificacion text
);

COMMIT;
