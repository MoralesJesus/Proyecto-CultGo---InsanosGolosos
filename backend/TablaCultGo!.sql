CREATE TABLE eventos_cultgo (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    artista VARCHAR(255) NOT NULL,
    genero VARCHAR(100),
    fecha DATE, -- la API la sigue mostrando como 'DD/MM/YYYY' (ver backend/fechas.js)
    hora TIME,  -- la API la sigue mostrando como '8:00 PM'
    lugar VARCHAR(255),
    direccion VARCHAR(255),
    latitud DECIMAL(10, 6),
    longitud DECIMAL(10, 6),
    descripcion TEXT,
    enlace_spotify VARCHAR(500),
    enlace_youtube VARCHAR(500),
    imagen TEXT
);
