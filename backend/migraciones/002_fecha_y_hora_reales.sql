-- Migracion 002: la fecha y la hora pasan de texto a tipos reales de PostgreSQL.
--   fecha: VARCHAR 'DD/MM/YYYY'          -> DATE
--   hora:  VARCHAR '8:00 PM' o '20:00'   -> TIME
-- Con esto la base puede ordenar y filtrar por fecha (ORDER BY fecha, WHERE fecha >= ...).
-- La API NO cambia: el backend sigue mandando y recibiendo "20/10/2026" y "8:00 PM".
--
-- Se puede ejecutar varias veces: si las columnas ya son DATE/TIME no hace nada.
-- Si algun evento tiene una fecha u hora que no se puede leer, la migracion se
-- detiene SIN cambiar nada y dice cual es, para corregirlo a mano.

DO $$
DECLARE
    malo RECORD;
BEGIN
    -- ---------- fecha ----------
    IF (SELECT data_type FROM information_schema.columns
        WHERE table_name = 'eventos_cultgo' AND column_name = 'fecha') <> 'date' THEN

        SELECT id, fecha INTO malo FROM eventos_cultgo
        WHERE NULLIF(TRIM(fecha), '') IS NOT NULL
          AND TRIM(fecha) !~ '^\d{1,2}/\d{1,2}/\d{4}$'
        LIMIT 1;
        IF FOUND THEN
            RAISE EXCEPTION 'El evento % tiene una fecha que no es DD/MM/YYYY: "%"', malo.id, malo.fecha;
        END IF;

        -- make_date falla si la fecha no existe (ej. 31/02/2026), asi no se guarda una fecha equivocada
        ALTER TABLE eventos_cultgo
            ALTER COLUMN fecha TYPE DATE USING (
                CASE WHEN NULLIF(TRIM(fecha), '') IS NULL THEN NULL
                ELSE make_date(
                    split_part(TRIM(fecha), '/', 3)::int,
                    split_part(TRIM(fecha), '/', 2)::int,
                    split_part(TRIM(fecha), '/', 1)::int)
                END);
    END IF;

    -- ---------- hora ----------
    IF (SELECT data_type FROM information_schema.columns
        WHERE table_name = 'eventos_cultgo' AND column_name = 'hora') NOT LIKE 'time%' THEN

        SELECT id, hora INTO malo FROM eventos_cultgo
        WHERE NULLIF(TRIM(hora), '') IS NOT NULL
          AND TRIM(hora) !~* '^\d{1,2}:\d{2}(\s?(AM|PM))?$'
        LIMIT 1;
        IF FOUND THEN
            RAISE EXCEPTION 'El evento % tiene una hora que no se entiende: "%"', malo.id, malo.hora;
        END IF;

        -- PostgreSQL entiende tanto "20:00" como "8:00 PM"
        ALTER TABLE eventos_cultgo
            ALTER COLUMN hora TYPE TIME USING (NULLIF(TRIM(hora), '')::time);
    END IF;
END $$;

-- para que ordenar y buscar por fecha sea rapido
CREATE INDEX IF NOT EXISTS eventos_cultgo_fecha_idx ON eventos_cultgo (fecha, hora);
