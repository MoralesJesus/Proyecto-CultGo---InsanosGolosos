require('dotenv').config();

// Node calcula "hoy" con la hora de Oaxaca aunque el servidor este en otra zona (por ejemplo UTC)
process.env.TZ = require('./fechas').ZONA_HORARIA;

const express = require('express');
const pool = require('./db');
const seguridad = require('./seguridad');
const { requiereAdmin, requiereUsuario } = require('./auth');
const { fechaValida, horaValida, fechaABD, horaABD, fechaDeBD, horaDeBD } = require('./fechas');
const { validarTextosYEnlaces } = require('./validar');

const app = express();
// CORS, cabeceras de seguridad y limite de peticiones (ver seguridad.js)
seguridad.antes(app);

// fotos subidas desde el panel (va antes de express.json porque acepta archivos mas grandes)
require('./imagenes')(app, pool, { requiereAdmin, requiereUsuario });

// el historial del asistente lleva los eventos de cada respuesta y pesa mas que lo normal;
// cuenta.js lo recorta a 200 KB antes de guardarlo
app.use('/api/cuenta/historial', express.json({ limit: '1mb' }));

app.use(express.json({ limit: '100kb' }));

// Campos del evento: nombre en la API (frontend) -> columna en PostgreSQL
const CAMPOS = {
  nombre: 'nombre',
  artista: 'artista',
  genero: 'genero',
  fecha: 'fecha',
  hora: 'hora',
  lugar: 'lugar',
  direccion: 'direccion',
  latitud: 'latitud',
  longitud: 'longitud',
  descripcion: 'descripcion',
  estado: 'estado',
  enlaceSpotify: 'enlace_spotify',
  enlaceYoutube: 'enlace_youtube',
  imagen: 'imagen',
};
const OBLIGATORIOS = ['nombre', 'artista', 'fecha'];
// nombres de los campos como los ve la gente (para los mensajes de error)
const NOMBRES = {
  nombre: 'el nombre del evento', artista: 'el artista', fecha: 'la fecha', lugar: 'el lugar',
  latitud: 'La latitud', longitud: 'La longitud',
};
const ESTADOS_VALIDOS = ['activo', 'reprogramado', 'cancelado', 'finalizado'];

// Fila de PostgreSQL -> objeto que espera el frontend
const aEvento = (fila) => ({
  id: fila.id,
  nombre: fila.nombre,
  artista: fila.artista,
  genero: fila.genero ?? '',
  fecha: fechaDeBD(fila.fecha),
  hora: horaDeBD(fila.hora),
  lugar: fila.lugar ?? '',
  direccion: fila.direccion ?? '',
  latitud: fila.latitud === null ? null : Number(fila.latitud),
  longitud: fila.longitud === null ? null : Number(fila.longitud),
  descripcion: fila.descripcion ?? '',
  estado: fila.estado,
  enlaceSpotify: fila.enlace_spotify ?? undefined,
  enlaceYoutube: fila.enlace_youtube ?? undefined,
  imagen: fila.imagen ?? undefined,
  actualizadoEn: fila.actualizado_en,
});

// Revisa los datos de un evento. Ojo: NO se rechazan fechas pasadas,
// los administradores necesitan poder editar y reprogramar eventos expirados.
const validarEvento = (datos) => {
  const errores = [];
  for (const campo of OBLIGATORIOS) {
    if (campo in datos && !String(datos[campo] ?? '').trim()) errores.push(`Falta ${NOMBRES[campo] ?? campo}`);
  }
  if ('fecha' in datos && datos.fecha && !fechaValida(datos.fecha)) {
    errores.push('La fecha no es válida (usa el formato DD/MM/AAAA)');
  }
  // acepta "20:00" o "8:00 PM" (el panel guarda la hora en formato de 12 horas)
  if ('hora' in datos && datos.hora && !horaValida(datos.hora)) {
    errores.push('La hora no es válida (por ejemplo, "20:00" u "8:00 PM")');
  }
  if ('estado' in datos && !ESTADOS_VALIDOS.includes(datos.estado)) {
    errores.push(`El estado debe ser: ${ESTADOS_VALIDOS.join(', ')}`);
  }
  for (const [campo, limite] of [['latitud', 90], ['longitud', 180]]) {
    if (campo in datos && datos[campo] !== null) {
      const valor = Number(datos[campo]);
      if (datos[campo] === '' || typeof datos[campo] === 'boolean' || !Number.isFinite(valor) || Math.abs(valor) > limite) {
        errores.push(`${NOMBRES[campo]} no es válida`);
      }
    }
  }
  // que los textos sean texto (no listas ni objetos) y no pasen del tamano de la columna,
  // y que los enlaces y la foto no puedan ser "javascript:..." (ver validar.js)
  errores.push(...validarTextosYEnlaces(datos));
  return errores;
};

// valor que se guarda en la columna: la fecha y la hora se convierten a DATE/TIME
const valorBD = (campo, valor) => {
  if (campo === 'fecha') return fechaABD(valor);
  if (campo === 'hora') return horaABD(valor);
  return valor;
};

const errorBD = (res, contexto, error) => {
  console.error(`Error ${contexto}:`, error);
  res.status(500).json({ error: 'Tuvimos un problema con la base de datos. Intenta de nuevo en un momento.' });
};

const leerId = (req, res) => {
  const id = Number(req.params.id);
  // 2147483647 es el id mas grande que cabe en la columna (SERIAL)
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
    res.status(400).json({ error: 'Ese evento no existe' });
    return null;
  }
  return id;
};

// ---------- Eventos ----------

// Listar eventos (publico)
app.get('/api/eventos', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM eventos_cultgo ORDER BY fecha NULLS LAST, hora NULLS LAST, id;');
    res.json(rows.map(aEvento));
  } catch (error) {
    errorBD(res, 'consultando los eventos', error);
  }
});

// Revisa un evento nuevo y arma el INSERT. Regresa { errores } o { query, valores }.
// (tambien lo usa cuenta.js para publicar una propuesta dentro de una transaccion)
const prepararNuevoEvento = (datos = {}) => {
  const faltantes = OBLIGATORIOS.filter((c) => !(c in datos));
  const errores = [...faltantes.map((c) => `Falta ${NOMBRES[c]}`), ...validarEvento(datos)];
  if (errores.length) return { errores };

  const campos = Object.keys(CAMPOS).filter((c) => datos[c] !== undefined);
  const query = `
    INSERT INTO eventos_cultgo (${campos.map((c) => CAMPOS[c]).join(', ')})
    VALUES (${campos.map((_, i) => `$${i + 1}`).join(', ')})
    RETURNING *;
  `;
  return { query, valores: campos.map((c) => valorBD(c, datos[c])) };
};

// Crear un evento (solo administradores)
app.post('/api/eventos', requiereAdmin, async (req, res) => {
  const { errores, query, valores } = prepararNuevoEvento(req.body ?? {});
  if (errores) return res.status(400).json({ error: errores.join('. ') });
  try {
    const { rows } = await pool.query(query, valores);
    res.status(201).json(aEvento(rows[0]));
    cuenta.avisarSeguidores(rows[0].id);
  } catch (error) {
    errorBD(res, 'insertando el evento', error);
  }
});

// Editar un evento (solo administradores), incluso si su fecha ya paso.
// PUT reemplaza el evento completo (los campos opcionales que no vengan quedan vacios);
// PATCH solo cambia los campos que se envien.
const actualizarEvento = (reemplazar) => async (req, res) => {
  const id = leerId(req, res);
  if (id === null) return;

  const datos = { ...(req.body ?? {}) };
  if (reemplazar) {
    const faltantes = OBLIGATORIOS.filter((c) => !(c in datos));
    if (faltantes.length) return res.status(400).json({ error: `Falta ${faltantes.map((c) => NOMBRES[c]).join(', ')}` });
    for (const campo of Object.keys(CAMPOS)) {
      if (datos[campo] === undefined && campo !== 'estado') datos[campo] = null;
    }
  }

  const campos = Object.keys(CAMPOS).filter((c) => datos[c] !== undefined);
  if (!campos.length) return res.status(400).json({ error: 'No hay cambios que guardar' });

  const errores = validarEvento(datos);
  if (errores.length) return res.status(400).json({ error: errores.join('. ') });

  const query = `
    UPDATE eventos_cultgo
    SET ${campos.map((c, i) => `${CAMPOS[c]} = $${i + 1}`).join(', ')}, actualizado_en = NOW()
    WHERE id = $${campos.length + 1}
    RETURNING *;
  `;
  try {
    const antes = await pool.query('SELECT fecha::text AS fecha FROM eventos_cultgo WHERE id = $1;', [id]);
    const { rows } = await pool.query(query, [...campos.map((c) => valorBD(c, datos[c])), id]);
    if (!rows.length) return res.status(404).json({ error: 'No encontramos ese evento' });
    res.json(aEvento(rows[0]));
    // si cambio la fecha, los recordatorios se vuelven a mandar con la fecha nueva
    if (antes.rows[0] && antes.rows[0].fecha !== rows[0].fecha) cuenta.reiniciarRecordatorios(id);
  } catch (error) {
    errorBD(res, 'actualizando el evento', error);
  }
};

// Eliminar un evento (solo administradores)
const eliminarEvento = async (req, res) => {
  const id = leerId(req, res);
  if (id === null) return;
  try {
    const { rowCount } = await pool.query('DELETE FROM eventos_cultgo WHERE id = $1;', [id]);
    if (!rowCount) return res.status(404).json({ error: 'No encontramos ese evento' });
    res.status(204).end();
  } catch (error) {
    errorBD(res, 'eliminando el evento', error);
  }
};

// /api/eventos es la ruta del proyecto; /api/events es un alias en ingles
for (const ruta of ['/api/eventos/:id', '/api/events/:id']) {
  app.put(ruta, requiereAdmin, actualizarEvento(true));
  app.patch(ruta, requiereAdmin, actualizarEvento(false));
  app.delete(ruta, requiereAdmin, eliminarEvento);
}

// ---------- Funciones con cuenta (ver cuenta.js) ----------
// (las rutas de eventos de arriba usan "cuenta" solo cuando ya corre el servidor)
const cuenta = require('./cuenta')(app, pool, { aEvento, validarEvento, valorBD, prepararNuevoEvento });

// ---------- Asistente con IA (ver asistente.js) ----------
require('./asistente')(app, pool, aEvento);

// rutas que no existen y errores: siempre en JSON y sin detalles internos
seguridad.despues(app);

// en el hosting conviene HOST=127.0.0.1 para que solo Nginx pueda llegar al backend
const PUERTO = process.env.PORT || 3000;
const HOST = process.env.HOST || undefined;
app.listen(PUERTO, HOST, () => console.log(`Servidor corriendo en el puerto ${PUERTO}`));
