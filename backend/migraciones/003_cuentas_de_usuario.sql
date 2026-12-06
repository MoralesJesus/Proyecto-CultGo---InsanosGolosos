-- Migracion 003: funciones para personas con cuenta
--   favoritos, recordatorios por correo, seguir artistas/lugares,
--   proponer eventos, reseñas con foto e historial del asistente.
-- Se puede ejecutar varias veces (IF NOT EXISTS). Requiere la migracion 002.

-- Personas que han usado alguna funcion con cuenta (el login lo maneja Firebase;
-- aqui solo se guarda lo necesario para mandar correos y mostrar su nombre).
CREATE TABLE IF NOT EXISTS usuarios (
    uid        VARCHAR(128) PRIMARY KEY,          -- id de Firebase
    correo     VARCHAR(255) NOT NULL,
    nombre     VARCHAR(255),
    creado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1) Favoritos
CREATE TABLE IF NOT EXISTS favoritos (
    uid        VARCHAR(128) NOT NULL REFERENCES usuarios (uid) ON DELETE CASCADE,
    evento_id  INTEGER      NOT NULL REFERENCES eventos_cultgo (id) ON DELETE CASCADE,
    creado_en  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    PRIMARY KEY (uid, evento_id)
);

-- 3) Recordatorios: se manda un correo el dia anterior (o el mismo dia si se pidio tarde)
CREATE TABLE IF NOT EXISTS recordatorios (
    uid        VARCHAR(128) NOT NULL REFERENCES usuarios (uid) ON DELETE CASCADE,
    evento_id  INTEGER      NOT NULL REFERENCES eventos_cultgo (id) ON DELETE CASCADE,
    enviado_en TIMESTAMPTZ,                       -- NULL = falta mandarlo
    creado_en  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    PRIMARY KEY (uid, evento_id)
);

-- 4) Artistas y lugares que sigue cada persona.
--    "clave" es el nombre en minusculas y sin acentos, para comparar con los eventos nuevos.
CREATE TABLE IF NOT EXISTS seguidos (
    uid        VARCHAR(128) NOT NULL REFERENCES usuarios (uid) ON DELETE CASCADE,
    tipo       VARCHAR(10)  NOT NULL CHECK (tipo IN ('artista', 'lugar')),
    nombre     VARCHAR(255) NOT NULL,
    clave      VARCHAR(255) NOT NULL,
    creado_en  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    PRIMARY KEY (uid, tipo, clave)
);
CREATE INDEX IF NOT EXISTS seguidos_clave_idx ON seguidos (tipo, clave);

-- avisos "tu artista tiene un evento nuevo" ya enviados (para no mandar el mismo dos veces)
CREATE TABLE IF NOT EXISTS avisos_seguidos (
    uid        VARCHAR(128) NOT NULL REFERENCES usuarios (uid) ON DELETE CASCADE,
    evento_id  INTEGER      NOT NULL REFERENCES eventos_cultgo (id) ON DELETE CASCADE,
    enviado_en TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    PRIMARY KEY (uid, evento_id)
);

-- 6) Eventos propuestos por la gente; un admin los revisa antes de publicarlos
CREATE TABLE IF NOT EXISTS propuestas (
    id             SERIAL PRIMARY KEY,
    uid            VARCHAR(128) NOT NULL REFERENCES usuarios (uid) ON DELETE CASCADE,
    nombre         VARCHAR(255) NOT NULL,
    artista        VARCHAR(255) NOT NULL,
    genero         VARCHAR(100),
    fecha          DATE NOT NULL,
    hora           TIME,
    lugar          VARCHAR(255),
    direccion      VARCHAR(255),
    descripcion    TEXT,
    enlace_spotify TEXT,
    enlace_youtube TEXT,
    imagen         TEXT,
    estado         VARCHAR(20) NOT NULL DEFAULT 'pendiente'
                   CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
    motivo         TEXT,                          -- por que se rechazo (lo ve quien la mando)
    evento_id      INTEGER REFERENCES eventos_cultgo (id) ON DELETE SET NULL,
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revisado_en    TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS propuestas_estado_idx ON propuestas (estado, creado_en);

-- 7) Reseñas de eventos que ya pasaron (una por persona y evento)
CREATE TABLE IF NOT EXISTS resenas (
    id           SERIAL PRIMARY KEY,
    evento_id    INTEGER      NOT NULL REFERENCES eventos_cultgo (id) ON DELETE CASCADE,
    uid          VARCHAR(128) NOT NULL REFERENCES usuarios (uid) ON DELETE CASCADE,
    calificacion SMALLINT     NOT NULL CHECK (calificacion BETWEEN 1 AND 5),
    texto        TEXT CHECK (char_length(texto) <= 1000),
    foto         TEXT,
    creado_en    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (evento_id, uid)
);

-- 8) Historial del asistente: la conversacion guardada en la cuenta
CREATE TABLE IF NOT EXISTS historial_asistente (
    uid            VARCHAR(128) PRIMARY KEY REFERENCES usuarios (uid) ON DELETE CASCADE,
    mensajes       JSONB       NOT NULL DEFAULT '[]',
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
