-- Migracion 005
-- Se puede ejecutar varias veces (IF NOT EXISTS).

-- Quien subio cada foto (backend/uploads). Sirve para:
--   * que una persona solo pueda usar en su perfil, reseñas y propuestas las fotos que ella subio
--   * el limite de fotos por dia (solo cuentan las que se guardaron bien)
-- Las fotos subidas antes de esta migracion no estan aqui; las que ya estaban guardadas se siguen aceptando.
CREATE TABLE IF NOT EXISTS imagenes (
    archivo    TEXT PRIMARY KEY,                  -- "/uploads/abc.jpg"
    uid        VARCHAR(128) NOT NULL,             -- id de Firebase de quien la subio
    creado_en  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS imagenes_uid_idx ON imagenes (uid, creado_en);

-- Cuando se publico cada evento. Los avisos a seguidores que fallaron se reintentan solo
-- para eventos publicados hace poco. Los eventos que ya existian quedan en NULL (no se reintentan).
ALTER TABLE eventos_cultgo ADD COLUMN IF NOT EXISTS creado_en TIMESTAMPTZ;
ALTER TABLE eventos_cultgo ALTER COLUMN creado_en SET DEFAULT NOW();
