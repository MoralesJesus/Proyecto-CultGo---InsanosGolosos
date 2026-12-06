// Funciones para personas con cuenta (todas piden el token de Firebase con el correo verificado):
//   favoritos, recordatorios por correo, seguir artistas/lugares, proponer eventos,
//   reseñas con foto e historial del asistente. Tambien la revision de propuestas (admins).
// Se registra desde server.js:  require('./cuenta')(app, pool, { ... });
const { requiereUsuario, requiereAdmin, usuarioOpcional, esAdmin } = require('./auth');
const { enviarCorreo, escapar, enlaceEvento, SITIO_URL } = require('./correo');
const { fechaDeBD, horaDeBD } = require('./fechas');

// "Los Alebrijes Eléctricos " -> "los alebrijes electricos" (para comparar nombres)
const normalizar = (texto) =>
  String(texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

const MAX_PROPUESTAS_PENDIENTES = 5;
// solo fotos subidas a este mismo backend
const FOTO_VALIDA = /^\/uploads\/[\w-]+\.(jpg|png|webp)$/;
const MAX_MENSAJES_HISTORIAL = 40;
const MAX_BYTES_HISTORIAL = 200 * 1024;

module.exports = (app, pool, { aEvento, validarEvento, valorBD }) => {
  // ---------- utilidades ----------

  // guarda (o actualiza) a la persona la primera vez que usa algo con cuenta
  const asegurarUsuario = async ({ uid, correo, nombre }) => {
    await pool.query(
      `INSERT INTO usuarios (uid, correo, nombre) VALUES ($1, $2, $3)
       ON CONFLICT (uid) DO UPDATE SET correo = EXCLUDED.correo, nombre = COALESCE(NULLIF(EXCLUDED.nombre, ''), usuarios.nombre);`,
      [uid, correo, nombre]
    );
  };

  // requiereUsuario + guardar la fila en "usuarios"
  const conCuenta = [
    requiereUsuario,
    async (req, res, next) => {
      try {
        await asegurarUsuario(req.usuario);
        next();
      } catch (error) {
        errorBD(res, 'guardando el usuario', error);
      }
    },
  ];

  const errorBD = (res, contexto, error) => {
    console.error(`Error ${contexto}:`, error);
    res.status(500).json({ error: 'Tuvimos un problema con la base de datos. Intenta de nuevo en un momento.' });
  };

  const leerNumero = (valor) => {
    const n = Number(valor);
    return Number.isInteger(n) && n > 0 ? n : null;
  };

  // regresa el evento o responde 404
  const buscarEvento = async (res, id) => {
    if (!id) {
      res.status(400).json({ error: 'Ese evento no existe' });
      return null;
    }
    const { rows } = await pool.query(
      `SELECT *, (fecha < CURRENT_DATE) AS ya_paso, (fecha <= CURRENT_DATE) AS ya_empezo FROM eventos_cultgo WHERE id = $1;`,
      [id]
    );
    if (!rows.length) {
      res.status(404).json({ error: 'No encontramos ese evento' });
      return null;
    }
    return rows[0];
  };

  // ======================================================================
  // datos de la cuenta
  // ======================================================================

  app.get('/api/cuenta', conCuenta, async (req, res) => {
    const { uid } = req.usuario;
    try {
      const [perfil, favoritos, recordatorios, seguidos] = await Promise.all([
        pool.query('SELECT foto, creado_en FROM usuarios WHERE uid = $1;', [uid]),
        pool.query('SELECT evento_id FROM favoritos WHERE uid = $1 ORDER BY creado_en DESC;', [uid]),
        pool.query('SELECT evento_id FROM recordatorios WHERE uid = $1 ORDER BY creado_en DESC;', [uid]),
        pool.query('SELECT tipo, nombre FROM seguidos WHERE uid = $1 ORDER BY creado_en DESC;', [uid]),
      ]);
      res.json({
        favoritos: favoritos.rows.map((f) => f.evento_id),
        recordatorios: recordatorios.rows.map((r) => r.evento_id),
        seguidos: seguidos.rows,
        esAdmin: esAdmin(req.usuario.correo),
        foto: perfil.rows[0]?.foto ?? null,
        miembroDesde: perfil.rows[0]?.creado_en ?? null,
      });
    } catch (error) {
      errorBD(res, 'leyendo la cuenta', error);
    }
  });

  // foto de perfil: la imagen ya se subio con POST /api/imagenes/usuario; aqui solo se guarda
  // su direccion. { foto: null } la quita (se vuelve a ver la inicial o la foto de Google)
  app.put('/api/cuenta/foto', conCuenta, async (req, res) => {
    const foto = req.body?.foto == null ? null : String(req.body.foto).trim();
    if (foto !== null && !FOTO_VALIDA.test(foto)) {
      return res.status(400).json({ error: 'La foto no es válida' });
    }
    try {
      await pool.query('UPDATE usuarios SET foto = $2 WHERE uid = $1;', [req.usuario.uid, foto]);
      res.json({ foto });
    } catch (error) {
      errorBD(res, 'guardando la foto de perfil', error);
    }
  });

  // ---------- 1) favoritos ----------

  app.put('/api/cuenta/favoritos/:eventoId', conCuenta, async (req, res) => {
    try {
      const evento = await buscarEvento(res, leerNumero(req.params.eventoId));
      if (!evento) return;
      await pool.query('INSERT INTO favoritos (uid, evento_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;', [req.usuario.uid, evento.id]);
      res.status(204).end();
    } catch (error) {
      errorBD(res, 'guardando el favorito', error);
    }
  });

  app.delete('/api/cuenta/favoritos/:eventoId', conCuenta, async (req, res) => {
    try {
      await pool.query('DELETE FROM favoritos WHERE uid = $1 AND evento_id = $2;', [req.usuario.uid, leerNumero(req.params.eventoId)]);
      res.status(204).end();
    } catch (error) {
      errorBD(res, 'quitando el favorito', error);
    }
  });

  // ---------- 3) recordatorios ----------

  app.put('/api/cuenta/recordatorios/:eventoId', conCuenta, async (req, res) => {
    try {
      const evento = await buscarEvento(res, leerNumero(req.params.eventoId));
      if (!evento) return;
      if (evento.ya_paso || evento.estado === 'finalizado') {
        return res.status(400).json({ error: 'Este evento ya pasó' });
      }
      if (evento.estado === 'cancelado') {
        return res.status(400).json({ error: 'Este evento se canceló' });
      }
      await pool.query('INSERT INTO recordatorios (uid, evento_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;', [req.usuario.uid, evento.id]);
      res.status(204).end();
      // si el evento es hoy o mañana, el recordatorio sale ya
      revisarRecordatorios().catch((e) => console.error('Error mandando recordatorios:', e));
    } catch (error) {
      errorBD(res, 'guardando el recordatorio', error);
    }
  });

  app.delete('/api/cuenta/recordatorios/:eventoId', conCuenta, async (req, res) => {
    try {
      await pool.query('DELETE FROM recordatorios WHERE uid = $1 AND evento_id = $2;', [req.usuario.uid, leerNumero(req.params.eventoId)]);
      res.status(204).end();
    } catch (error) {
      errorBD(res, 'quitando el recordatorio', error);
    }
  });

  // manda los recordatorios de eventos de hoy y mañana que falten
  const revisarRecordatorios = async () => {
    const { rows } = await pool.query(
      `SELECT r.uid, u.correo, u.nombre AS persona, e.*, (e.fecha = CURRENT_DATE) AS es_hoy
       FROM recordatorios r
       JOIN usuarios u ON u.uid = r.uid
       JOIN eventos_cultgo e ON e.id = r.evento_id
       WHERE r.enviado_en IS NULL
         AND e.estado IN ('activo', 'reprogramado')
         AND e.fecha BETWEEN CURRENT_DATE AND CURRENT_DATE + 1;`
    );
    for (const fila of rows) {
      const cuando = fila.es_hoy ? 'hoy' : 'mañana';
      const hora = horaDeBD(fila.hora);
      const enviado = await enviarCorreo({
        para: fila.correo,
        asunto: `Recordatorio: ${fila.nombre} es ${cuando}`,
        titulo: `${fila.nombre} es ${cuando}`,
        parrafos: [
          `Hola${fila.persona ? ` ${escapar(fila.persona)}` : ''}, te recordamos tu evento:`,
          `<b>${escapar(fila.artista)}</b> · ${fechaDeBD(fila.fecha)}${hora ? `, ${hora}` : ''}<br>${escapar(fila.lugar)}${fila.direccion ? ` · ${escapar(fila.direccion)}` : ''}`,
        ],
        boton: { texto: 'Ver el evento', url: enlaceEvento(fila.id) },
      });
      if (enviado) {
        await pool.query('UPDATE recordatorios SET enviado_en = NOW() WHERE uid = $1 AND evento_id = $2;', [fila.uid, fila.id]);
      }
    }
  };

  // se revisa al arrancar y cada 30 minutos
  const revisarSinRomper = () => revisarRecordatorios().catch((e) => console.error('Error mandando recordatorios:', e));
  setTimeout(revisarSinRomper, 5000);
  setInterval(revisarSinRomper, 30 * 60 * 1000);

  // ---------- 4) seguir artistas y lugares ----------

  const leerSeguido = (req, res) => {
    const tipo = req.body?.tipo;
    const nombre = String(req.body?.nombre ?? '').trim().slice(0, 255);
    if (!['artista', 'lugar'].includes(tipo) || !normalizar(nombre)) {
      res.status(400).json({ error: 'Indica si sigues un artista o un lugar, y su nombre' });
      return null;
    }
    return { tipo, nombre, clave: normalizar(nombre) };
  };

  app.post('/api/cuenta/seguidos', conCuenta, async (req, res) => {
    const seguido = leerSeguido(req, res);
    if (!seguido) return;
    try {
      await pool.query(
        'INSERT INTO seguidos (uid, tipo, nombre, clave) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING;',
        [req.usuario.uid, seguido.tipo, seguido.nombre, seguido.clave]
      );
      res.status(204).end();
    } catch (error) {
      errorBD(res, 'guardando el seguido', error);
    }
  });

  app.delete('/api/cuenta/seguidos', conCuenta, async (req, res) => {
    const seguido = leerSeguido(req, res);
    if (!seguido) return;
    try {
      await pool.query('DELETE FROM seguidos WHERE uid = $1 AND tipo = $2 AND clave = $3;', [req.usuario.uid, seguido.tipo, seguido.clave]);
      res.status(204).end();
    } catch (error) {
      errorBD(res, 'quitando el seguido', error);
    }
  });

  // cuando se publica un evento, avisa a quien sigue a ese artista o lugar (una sola vez por evento)
  const avisarSeguidores = async (eventoId) => {
    const { rows: [evento] } = await pool.query(
      `SELECT * FROM eventos_cultgo WHERE id = $1 AND fecha >= CURRENT_DATE AND estado IN ('activo', 'reprogramado');`,
      [eventoId]
    );
    if (!evento) return;

    const { rows } = await pool.query(
      `SELECT DISTINCT ON (s.uid) s.uid, s.tipo, s.nombre AS seguido, u.correo, u.nombre AS persona
       FROM seguidos s JOIN usuarios u ON u.uid = s.uid
       WHERE (s.tipo = 'artista' AND s.clave = $1) OR (s.tipo = 'lugar' AND s.clave = $2)
       ORDER BY s.uid, s.tipo;`,
      [normalizar(evento.artista), normalizar(evento.lugar)]
    );
    for (const fila of rows) {
      const { rowCount } = await pool.query(
        'INSERT INTO avisos_seguidos (uid, evento_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;',
        [fila.uid, evento.id]
      );
      if (!rowCount) continue; // ya se le aviso de este evento
      const hora = horaDeBD(evento.hora);
      await enviarCorreo({
        para: fila.correo,
        asunto: fila.tipo === 'artista' ? `${evento.artista} tiene un evento nuevo` : `Nuevo evento en ${evento.lugar}`,
        titulo: fila.tipo === 'artista' ? `${evento.artista} vuelve a tocar` : `Nuevo evento en ${evento.lugar}`,
        parrafos: [
          `Hola${fila.persona ? ` ${escapar(fila.persona)}` : ''}, como sigues a <b>${escapar(fila.seguido)}</b>, te avisamos de este evento:`,
          `<b>${escapar(evento.nombre)}</b><br>${escapar(evento.artista)} · ${fechaDeBD(evento.fecha)}${hora ? `, ${hora}` : ''}<br>${escapar(evento.lugar)}`,
        ],
        boton: { texto: 'Ver el evento', url: enlaceEvento(evento.id) },
      });
    }
  };

  const avisarSinRomper = (eventoId) =>
    avisarSeguidores(eventoId).catch((e) => console.error('Error avisando a seguidores:', e));

  // ======================================================================
  // 6) propuestas de eventos
  // ======================================================================

  const CAMPOS_PROPUESTA = {
    nombre: 'nombre',
    artista: 'artista',
    genero: 'genero',
    fecha: 'fecha',
    hora: 'hora',
    lugar: 'lugar',
    direccion: 'direccion',
    descripcion: 'descripcion',
    enlaceSpotify: 'enlace_spotify',
    enlaceYoutube: 'enlace_youtube',
    imagen: 'imagen',
  };

  const aPropuesta = (fila) => ({
    id: fila.id,
    nombre: fila.nombre,
    artista: fila.artista,
    genero: fila.genero ?? '',
    fecha: fechaDeBD(fila.fecha),
    hora: horaDeBD(fila.hora),
    lugar: fila.lugar ?? '',
    direccion: fila.direccion ?? '',
    descripcion: fila.descripcion ?? '',
    enlaceSpotify: fila.enlace_spotify ?? undefined,
    enlaceYoutube: fila.enlace_youtube ?? undefined,
    imagen: fila.imagen ?? undefined,
    estado: fila.estado,
    motivo: fila.motivo ?? undefined,
    eventoId: fila.evento_id ?? undefined,
    creadoEn: fila.creado_en,
    ...(fila.autor_correo ? { autor: { nombre: fila.autor_nombre ?? '', correo: fila.autor_correo } } : {}),
  });

  const enlaceValido = (texto) => !texto || /^https:\/\/\S+$/i.test(texto);

  app.post('/api/propuestas', conCuenta, async (req, res) => {
    const datos = {};
    for (const campo of Object.keys(CAMPOS_PROPUESTA)) {
      const valor = String(req.body?.[campo] ?? '').trim();
      if (valor) datos[campo] = valor.slice(0, campo === 'descripcion' ? 2000 : 500);
    }

    const errores = [];
    for (const campo of ['nombre', 'artista', 'fecha', 'lugar']) {
      if (!datos[campo]) errores.push(`Falta ${{ nombre: 'el nombre del evento', artista: 'el artista', fecha: 'la fecha', lugar: 'el lugar' }[campo]}`);
    }
    errores.push(...validarEvento(datos));
    if (datos.fecha && !errores.length) {
      const [dia, mes, anio] = datos.fecha.split('/').map(Number);
      const hoy = new Date();
      if (new Date(anio, mes - 1, dia) < new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) {
        errores.push('La fecha del evento ya pasó');
      }
    }
    if (!enlaceValido(datos.enlaceSpotify) || !enlaceValido(datos.enlaceYoutube)) {
      errores.push('Los enlaces deben empezar con https://');
    }
    if (datos.imagen && !datos.imagen.startsWith('/uploads/') && !/^https:\/\//i.test(datos.imagen)) {
      errores.push('La foto no es válida');
    }
    if (errores.length) return res.status(400).json({ error: errores.join('. ') });

    try {
      const { rows: [{ pendientes }] } = await pool.query(
        "SELECT COUNT(*)::int AS pendientes FROM propuestas WHERE uid = $1 AND estado = 'pendiente';",
        [req.usuario.uid]
      );
      if (pendientes >= MAX_PROPUESTAS_PENDIENTES) {
        return res.status(429).json({ error: `Ya tienes ${MAX_PROPUESTAS_PENDIENTES} propuestas esperando revisión. Espera a que las revisemos.` });
      }

      const campos = Object.keys(datos);
      const { rows: [fila] } = await pool.query(
        `INSERT INTO propuestas (uid, ${campos.map((c) => CAMPOS_PROPUESTA[c]).join(', ')})
         VALUES ($1, ${campos.map((_, i) => `$${i + 2}`).join(', ')})
         RETURNING *;`,
        [req.usuario.uid, ...campos.map((c) => valorBD(c, datos[c]))]
      );
      res.status(201).json(aPropuesta(fila));
    } catch (error) {
      errorBD(res, 'guardando la propuesta', error);
    }
  });

  // las propuestas de la persona (para "Mi cuenta")
  app.get('/api/cuenta/propuestas', conCuenta, async (req, res) => {
    try {
      const { rows } = await pool.query('SELECT * FROM propuestas WHERE uid = $1 ORDER BY creado_en DESC;', [req.usuario.uid]);
      res.json(rows.map(aPropuesta));
    } catch (error) {
      errorBD(res, 'leyendo tus propuestas', error);
    }
  });

  // admins: lista de propuestas (por defecto las pendientes)
  app.get('/api/propuestas', requiereAdmin, async (req, res) => {
    const estado = ['pendiente', 'aprobada', 'rechazada'].includes(req.query.estado) ? req.query.estado : 'pendiente';
    try {
      const { rows } = await pool.query(
        `SELECT p.*, u.correo AS autor_correo, u.nombre AS autor_nombre
         FROM propuestas p JOIN usuarios u ON u.uid = p.uid
         WHERE p.estado = $1 ORDER BY p.creado_en ${estado === 'pendiente' ? 'ASC' : 'DESC'} LIMIT 200;`,
        [estado]
      );
      res.json(rows.map(aPropuesta));
    } catch (error) {
      errorBD(res, 'leyendo las propuestas', error);
    }
  });

  // admins: aprobar (con el id del evento ya publicado) o rechazar (con un motivo)
  app.patch('/api/propuestas/:id', requiereAdmin, async (req, res) => {
    const id = leerNumero(req.params.id);
    const estado = req.body?.estado;
    const motivo = String(req.body?.motivo ?? '').trim().slice(0, 500);
    const eventoId = estado === 'aprobada' ? leerNumero(req.body?.eventoId) : null;
    if (!id) return res.status(400).json({ error: 'Esa propuesta no existe' });
    if (!['aprobada', 'rechazada'].includes(estado)) {
      return res.status(400).json({ error: 'El estado debe ser aprobada o rechazada' });
    }
    if (estado === 'aprobada' && !eventoId) {
      return res.status(400).json({ error: 'Falta el evento que se publicó con esta propuesta' });
    }

    try {
      const { rows: [fila] } = await pool.query(
        `UPDATE propuestas p SET estado = $2, motivo = $3, evento_id = $4, revisado_en = NOW()
         FROM usuarios u
         WHERE p.id = $1 AND u.uid = p.uid
         RETURNING p.*, u.correo AS autor_correo, u.nombre AS autor_nombre;`,
        [id, estado, motivo || null, eventoId]
      );
      if (!fila) return res.status(404).json({ error: 'Propuesta no encontrada' });
      res.json(aPropuesta(fila));

      // aviso a quien la mando
      enviarCorreo({
        para: fila.autor_correo,
        asunto: estado === 'aprobada' ? `¡Publicamos "${fila.nombre}"!` : `Revisamos tu propuesta "${fila.nombre}"`,
        titulo: estado === 'aprobada' ? '¡Tu evento ya está en CultGo!' : 'No pudimos publicar tu propuesta',
        parrafos: estado === 'aprobada'
          ? [`Gracias por compartir <b>${escapar(fila.nombre)}</b>. Ya cualquiera puede verlo en la página.`]
          : [
              `Revisamos <b>${escapar(fila.nombre)}</b> y por ahora no la publicamos.`,
              ...(motivo ? [`Motivo: ${escapar(motivo)}`] : []),
              'Puedes corregirla y mandarla otra vez cuando quieras.',
            ],
        boton: estado === 'aprobada'
          ? { texto: 'Ver el evento', url: enlaceEvento(eventoId) }
          : { texto: 'Ir a Mi cuenta', url: `${SITIO_URL}/mi-cuenta` },
      });
    } catch (error) {
      errorBD(res, 'revisando la propuesta', error);
    }
  });

  // ======================================================================
  // 7) reseñas
  // ======================================================================

  const aResena = (fila, usuario) => ({
    id: fila.id,
    eventoId: fila.evento_id,
    autor: fila.autor_nombre || 'Alguien de CultGo!',
    calificacion: fila.calificacion,
    texto: fila.texto ?? '',
    foto: fila.foto ?? undefined,
    autorFoto: fila.autor_foto ?? undefined,
    creadoEn: fila.creado_en,
    propia: !!usuario && usuario.uid === fila.uid,
  });

  // publico: cualquiera puede leer las reseñas
  app.get('/api/eventos/:id/resenas', usuarioOpcional, async (req, res) => {
    const id = leerNumero(req.params.id);
    if (!id) return res.status(400).json({ error: 'Ese evento no existe' });
    try {
      const { rows } = await pool.query(
        `SELECT r.*, u.nombre AS autor_nombre, u.foto AS autor_foto FROM resenas r JOIN usuarios u ON u.uid = r.uid
         WHERE r.evento_id = $1 ORDER BY r.creado_en DESC LIMIT 200;`,
        [id]
      );
      res.json(rows.map((f) => aResena(f, req.usuario)));
    } catch (error) {
      errorBD(res, 'leyendo las reseñas', error);
    }
  });

  // crear o cambiar mi reseña (una por evento), solo si el evento ya fue
  app.post('/api/eventos/:id/resenas', conCuenta, async (req, res) => {
    const calificacion = Number(req.body?.calificacion);
    const texto = String(req.body?.texto ?? '').trim();
    const foto = String(req.body?.foto ?? '').trim();
    if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) {
      return res.status(400).json({ error: 'Elige de 1 a 5 estrellas' });
    }
    if (texto.length > 1000) return res.status(400).json({ error: 'La reseña puede tener hasta 1000 caracteres' });
    if (foto && !/^\/uploads\/[\w-]+\.(jpg|png|webp)$/.test(foto)) {
      return res.status(400).json({ error: 'La foto no es válida' });
    }

    try {
      const evento = await buscarEvento(res, leerNumero(req.params.id));
      if (!evento) return;
      if (evento.estado === 'cancelado') return res.status(400).json({ error: 'Este evento se canceló' });
      if (!evento.ya_empezo && evento.estado !== 'finalizado') {
        return res.status(400).json({ error: 'Podrás dejar tu reseña cuando el evento haya pasado' });
      }
      const { rows: [fila] } = await pool.query(
        `INSERT INTO resenas (evento_id, uid, calificacion, texto, foto) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (evento_id, uid) DO UPDATE
           SET calificacion = EXCLUDED.calificacion, texto = EXCLUDED.texto, foto = EXCLUDED.foto, creado_en = NOW()
         RETURNING *;`,
        [evento.id, req.usuario.uid, calificacion, texto || null, foto || null]
      );
      res.status(201).json(aResena({ ...fila, autor_nombre: req.usuario.nombre }, req.usuario));
    } catch (error) {
      errorBD(res, 'guardando la reseña', error);
    }
  });

  // mis reseñas, con el nombre y la fecha del evento (para "Mi cuenta")
  app.get('/api/cuenta/resenas', conCuenta, async (req, res) => {
    try {
      const { rows } = await pool.query(
        `SELECT r.*, e.nombre AS evento_nombre, e.fecha AS evento_fecha, e.lugar AS evento_lugar
         FROM resenas r JOIN eventos_cultgo e ON e.id = r.evento_id
         WHERE r.uid = $1 ORDER BY r.creado_en DESC;`,
        [req.usuario.uid]
      );
      res.json(rows.map((f) => ({
        ...aResena({ ...f, autor_nombre: req.usuario.nombre }, req.usuario),
        evento: { nombre: f.evento_nombre, fecha: fechaDeBD(f.evento_fecha), lugar: f.evento_lugar },
      })));
    } catch (error) {
      errorBD(res, 'leyendo tus reseñas', error);
    }
  });

  // borrar: la persona que la escribio o un admin
  app.delete('/api/resenas/:id', conCuenta, async (req, res) => {
    const id = leerNumero(req.params.id);
    if (!id) return res.status(400).json({ error: 'Esa reseña no existe' });
    try {
      const { rowCount } = esAdmin(req.usuario.correo)
        ? await pool.query('DELETE FROM resenas WHERE id = $1;', [id])
        : await pool.query('DELETE FROM resenas WHERE id = $1 AND uid = $2;', [id, req.usuario.uid]);
      if (!rowCount) return res.status(404).json({ error: 'Reseña no encontrada' });
      res.status(204).end();
    } catch (error) {
      errorBD(res, 'borrando la reseña', error);
    }
  });

  // ======================================================================
  // 8) historial del asistente
  // ======================================================================

  app.get('/api/cuenta/historial', conCuenta, async (req, res) => {
    try {
      const { rows } = await pool.query('SELECT mensajes FROM historial_asistente WHERE uid = $1;', [req.usuario.uid]);
      res.json({ mensajes: rows[0]?.mensajes ?? [] });
    } catch (error) {
      errorBD(res, 'leyendo el historial', error);
    }
  });

  app.put('/api/cuenta/historial', conCuenta, async (req, res) => {
    const mensajes = req.body?.mensajes;
    if (!Array.isArray(mensajes) || mensajes.some((m) => typeof m !== 'object' || m === null || typeof m.texto !== 'string')) {
      return res.status(400).json({ error: 'No se pudo guardar el historial' });
    }
    const recortados = mensajes.slice(-MAX_MENSAJES_HISTORIAL);
    const json = JSON.stringify(recortados);
    if (Buffer.byteLength(json) > MAX_BYTES_HISTORIAL) {
      return res.status(413).json({ error: 'El historial es demasiado grande' });
    }
    try {
      await pool.query(
        `INSERT INTO historial_asistente (uid, mensajes) VALUES ($1, $2::jsonb)
         ON CONFLICT (uid) DO UPDATE SET mensajes = EXCLUDED.mensajes, actualizado_en = NOW();`,
        [req.usuario.uid, json]
      );
      res.status(204).end();
    } catch (error) {
      errorBD(res, 'guardando el historial', error);
    }
  });

  app.delete('/api/cuenta/historial', conCuenta, async (req, res) => {
    try {
      await pool.query('DELETE FROM historial_asistente WHERE uid = $1;', [req.usuario.uid]);
      res.status(204).end();
    } catch (error) {
      errorBD(res, 'borrando el historial', error);
    }
  });

  // server.js usa esto al crear/editar eventos
  return {
    avisarSeguidores: avisarSinRomper,
    // si cambia la fecha de un evento, los recordatorios se vuelven a mandar
    reiniciarRecordatorios: (eventoId) =>
      pool.query('UPDATE recordatorios SET enviado_en = NULL WHERE evento_id = $1;', [eventoId])
        .catch((e) => console.error('Error reiniciando recordatorios:', e)),
  };
};
