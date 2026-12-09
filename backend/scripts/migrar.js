// Aplica en orden los archivos .sql de la carpeta migraciones/ que todavia no se han aplicado.
// Uso: npm run migrar
//
// Cada migracion aplicada se anota en la tabla "migraciones_aplicadas", asi la siguiente vez
// solo corren las nuevas. Cada una va en una transaccion: si falla, no queda a medias y las
// siguientes no se aplican.
//
// En una base que ya tenia migraciones de antes de esta tabla, la primera vez se vuelven a
// correr todas (se pueden repetir sin romper nada) y quedan anotadas.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('fs');
const path = require('path');
const pool = require('../db');

const carpeta = path.join(__dirname, '..', 'migraciones');

(async () => {
  const archivos = fs.readdirSync(carpeta).filter((f) => f.endsWith('.sql')).sort();
  const cliente = await pool.connect();
  try {
    await cliente.query(`
      CREATE TABLE IF NOT EXISTS migraciones_aplicadas (
        archivo     TEXT PRIMARY KEY,
        aplicada_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );`);
    const { rows } = await cliente.query('SELECT archivo FROM migraciones_aplicadas;');
    const aplicadas = new Set(rows.map((r) => r.archivo));

    const pendientes = archivos.filter((a) => !aplicadas.has(a));
    if (!pendientes.length) {
      console.log(`No hay migraciones nuevas (${archivos.length} ya aplicadas).`);
      return;
    }

    for (const archivo of pendientes) {
      const sql = fs.readFileSync(path.join(carpeta, archivo), 'utf8');
      try {
        await cliente.query('BEGIN');
        await cliente.query(sql);
        await cliente.query('INSERT INTO migraciones_aplicadas (archivo) VALUES ($1);', [archivo]);
        await cliente.query('COMMIT');
        console.log(`Migracion aplicada: ${archivo}`);
      } catch (error) {
        await cliente.query('ROLLBACK').catch(() => {});
        throw new Error(`${archivo}: ${error.message}`);
      }
    }
  } catch (error) {
    console.error('Error aplicando migraciones:', error.message);
    console.error('No se aplico esa migracion ni las siguientes. Las anteriores si quedaron guardadas.');
    process.exitCode = 1;
  } finally {
    cliente.release();
    await pool.end();
  }
})();
