// Conexion compartida a PostgreSQL (lee los datos de backend/.env)
const { Pool, types } = require('pg');

// DATE se recibe como texto "2026-10-20" en lugar de un Date de JavaScript:
// un Date se crea a medianoche de la zona horaria del servidor y puede
// "moverse" un dia al convertirlo. TIME ya llega como texto "20:00:00".
types.setTypeParser(types.builtins.DATE, (valor) => valor);

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

module.exports = pool;
