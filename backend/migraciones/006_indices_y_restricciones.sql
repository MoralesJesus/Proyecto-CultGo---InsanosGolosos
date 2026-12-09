-- Migracion 006: indices que faltaban y reglas para que la base rechace datos invalidos.
-- Se puede ejecutar varias veces. Si algun evento ya tiene datos invalidos, la migracion
-- se detiene SIN cambiar nada y dice cual es, para corregirlo a mano.

-- ---------- indices ----------
-- Las llaves primarias de favoritos, recordatorios y avisos empiezan por uid, asi que no
-- sirven para buscar por evento (al borrar un evento, al reiniciar sus recordatorios...).
CREATE INDEX IF NOT EXISTS favoritos_evento_idx       ON favoritos (evento_id);
CREATE INDEX IF NOT EXISTS recordatorios_evento_idx   ON recordatorios (evento_id);
CREATE INDEX IF NOT EXISTS avisos_seguidos_evento_idx ON avisos_seguidos (evento_id);
-- "Mi cuenta": las propuestas y reseñas de cada persona
CREATE INDEX IF NOT EXISTS propuestas_uid_idx ON propuestas (uid, creado_en);
CREATE INDEX IF NOT EXISTS resenas_uid_idx    ON resenas (uid, creado_en);

-- ---------- reglas en eventos_cultgo ----------
DO $$
DECLARE
    malo RECORD;
BEGIN
    -- la fecha es obligatoria (la API ya la pide siempre)
    SELECT id, nombre INTO malo FROM eventos_cultgo WHERE fecha IS NULL LIMIT 1;
    IF FOUND THEN
        RAISE EXCEPTION 'El evento % ("%") no tiene fecha. Ponle una antes de migrar.', malo.id, malo.nombre;
    END IF;
    ALTER TABLE eventos_cultgo ALTER COLUMN fecha SET NOT NULL;

    -- coordenadas dentro del rango real
    SELECT id, nombre INTO malo FROM eventos_cultgo
    WHERE latitud NOT BETWEEN -90 AND 90 OR longitud NOT BETWEEN -180 AND 180
    LIMIT 1;
    IF FOUND THEN
        RAISE EXCEPTION 'El evento % ("%") tiene coordenadas fuera de rango. Corrigelas antes de migrar.', malo.id, malo.nombre;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'eventos_cultgo_coordenadas_validas') THEN
        ALTER TABLE eventos_cultgo ADD CONSTRAINT eventos_cultgo_coordenadas_validas
            CHECK (latitud BETWEEN -90 AND 90 AND longitud BETWEEN -180 AND 180);
    END IF;

    -- nombre y artista no pueden quedar en blanco (solo espacios)
    SELECT id INTO malo FROM eventos_cultgo WHERE TRIM(nombre) = '' OR TRIM(artista) = '' LIMIT 1;
    IF FOUND THEN
        RAISE EXCEPTION 'El evento % tiene el nombre o el artista vacio. Corrigelo antes de migrar.', malo.id;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'eventos_cultgo_nombre_y_artista') THEN
        ALTER TABLE eventos_cultgo ADD CONSTRAINT eventos_cultgo_nombre_y_artista
            CHECK (TRIM(nombre) <> '' AND TRIM(artista) <> '');
    END IF;
END $$;

-- Los enlaces eran VARCHAR(500) o TEXT segun como se creo la base; ahora siempre TEXT
-- (igual que en propuestas). Pasar de VARCHAR a TEXT no reescribe la tabla.
ALTER TABLE eventos_cultgo ALTER COLUMN enlace_spotify TYPE TEXT;
ALTER TABLE eventos_cultgo ALTER COLUMN enlace_youtube TYPE TEXT;
