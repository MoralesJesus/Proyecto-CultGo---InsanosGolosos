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

// Si PostgreSQL se reinicia (por ejemplo, al actualizarse el servidor) corta las conexiones y pg
// avisa con un evento 'error'. Sin nadie que lo escuche, Node se cierra y la API se cae.
// Basta con anotarlo: el pool descarta esa conexion y abre otra en la siguiente consulta.
const avisar = (error) => console.error('Se corto una conexion con PostgreSQL:', error.message);
pool.on('error', avisar); // conexiones libres
pool.on('connect', (cliente) => cliente.on('error', avisar)); // conexiones en uso (transacciones)

module.exports = pool;
