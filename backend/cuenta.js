// Funciones para personas con cuenta (todas piden el token de Firebase con el correo verificado):
//   favoritos, recordatorios por correo, seguir artistas/lugares, proponer eventos,
//   reseñas con foto e historial del asistente. Tambien la revision de propuestas (admins).
// Se registra desde server.js:  require('./cuenta')(app, pool, { ... });
const { requiereUsuario, requiereAdmin, usuarioOpcional, esAdmin } = require('./auth');
const { enviarCorreo, escapar, enlaceEvento, SITIO_URL } = require('./correo');
const { fechaDeBD, horaDeBD, fechaABD, hoyISO, HOY_SQL } = require('./fechas');
const { LIMITES } = require('./validar');

// "Los Alebrijes Eléctricos " -> "los alebrijes electricos" (para comparar nombres)
const normalizar = (texto) =>
  String(texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

const MAX_PROPUESTAS_PENDIENTES = 5;
const MAX_SEGUIDOS = 200;
// solo fotos subidas a este mismo backend
const FOTO_VALIDA = /^\/uploads\/[\w-]+\.(jpg|png|webp)$/;
const MAX_MENSAJES_HISTORIAL = 40;
const MAX_BYTES_HISTORIAL = 200 * 1024;

module.exports = (app, pool, { validarEvento, valorBD, prepararNuevoEvento }) => {
  // ---------- utilidades ----------

  // guarda (o actualiza) a la persona la primera vez que usa algo con cuenta
  const asegurarUsuario = async ({ uid, correo, nombre }) => {
    await pool.query(
      `INSERT INTO usuarios (uid, correo, nombre) VALUES ($1, $2, $3)
       ON CONFLICT (uid) DO UPDATE SET correo = EXCLUDED.correo, nombre = COALESCE(NULLIF(EXCLUDED.nombre, ''), usuarios.nombre);`,
      // el nombre viene de Firebase y la persona lo puede cambiar: se recorta al tamano de la columna
      [uid, correo.slice(0, 255), String(nombre ?? '').slice(0, 255)]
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
    return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
  };

  // la foto la subio esta misma persona (tabla "imagenes", ver imagenes.js); asi nadie puede
  // usar la foto que subio otra persona. "actual" es la foto que ya tenia guardada (fotos
  // subidas antes de que existiera la tabla), que se acepta aunque no este registrada.
  const fotoPropia = async (foto, uid, actual) => {
    if (!foto || foto === actual) return true;
    const { rowCount } = await pool.query('SELECT 1 FROM imagenes WHERE archivo = $1 AND uid = $2;', [foto, uid]);
    return rowCount > 0;
  };

  // regresa el evento o responde 404
  const buscarEvento = async (res, id) => {
    if (!id) {
      res.status(400).json({ error: 'Ese evento no existe' });
      return null;
    }
    const { rows } = await pool.query(
      `SELECT *, (fecha < ${HOY_SQL}) AS ya_paso, (fecha <= ${HOY_SQL}) AS ya_empezo FROM eventos_cultgo WHERE id = $1;`,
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
      const { rows: [actual] } = await pool.query('SELECT foto FROM usuarios WHERE uid = $1;', [req.usuario.uid]);
      if (!(await fotoPropia(foto, req.usuario.uid, actual?.foto))) {
        return res.status(400).json({ error: 'Sube la foto desde tu cuenta' });
      }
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

  // manda los recordatorios de eventos de hoy y mañana que falten.
  // Primero se "apartan" marcandolos como enviados en un solo UPDATE: si dos revisiones corren
  // al mismo tiempo, cada recordatorio lo aparta solo una (la otra ya no lo ve con enviado_en NULL).
  // Si el correo falla, se regresa a NULL para intentarlo en la siguiente revision.
  const revisarRecordatorios = async () => {
    const { rows } = await pool.query(
      `WITH apartados AS (
         UPDATE recordatorios r SET enviado_en = NOW()
         FROM eventos_cultgo e
         WHERE e.id = r.evento_id
           AND r.enviado_en IS NULL
           AND e.estado IN ('activo', 'reprogramado')
           AND e.fecha BETWEEN ${HOY_SQL} AND ${HOY_SQL} + 1
         RETURNING r.uid, r.evento_id
       )
       SELECT a.uid, u.correo, u.nombre AS persona, e.*, (e.fecha = ${HOY_SQL}) AS es_hoy
       FROM apartados a
       JOIN usuarios u ON u.uid = a.uid
       JOIN eventos_cultgo e ON e.id = a.evento_id;`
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
      if (!enviado) {
        await pool.query('UPDATE recordatorios SET enviado_en = NULL WHERE uid = $1 AND evento_id = $2;', [fila.uid, fila.id]);
      }
    }
  };

  // se revisa al arrancar y cada 30 minutos (recordatorios y avisos a seguidores que fallaron)
  const revisarSinRomper = () => {
    revisarRecordatorios().catch((e) => console.error('Error mandando recordatorios:', e));
    reintentarAvisos().catch((e) => console.error('Error reintentando avisos a seguidores:', e));
  };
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
      // tope por persona, para que nadie llene la base de datos con miles de nombres
      const { rows: [{ total }] } = await pool.query('SELECT COUNT(*)::int AS total FROM seguidos WHERE uid = $1;', [req.usuario.uid]);
      if (total >= MAX_SEGUIDOS) {
        return res.status(429).json({ error: `Puedes seguir hasta ${MAX_SEGUIDOS} artistas y lugares. Deja de seguir alguno para agregar otro.` });
      }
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
      `SELECT * FROM eventos_cultgo WHERE id = $1 AND fecha >= ${HOY_SQL} AND estado IN ('activo', 'reprogramado');`,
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
      // se aparta el aviso antes de mandarlo (para no mandarlo dos veces)...
      const { rowCount } = await pool.query(
        'INSERT INTO avisos_seguidos (uid, evento_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;',
        [fila.uid, evento.id]
      );
      if (!rowCount) continue; // ya se le aviso de este evento
      const hora = horaDeBD(evento.hora);
      const enviado = await enviarCorreo({
        para: fila.correo,
        asunto: fila.tipo === 'artista' ? `${evento.artista} tiene un evento nuevo` : `Nuevo evento en ${evento.lugar}`,
        titulo: fila.tipo === 'artista' ? `${evento.artista} vuelve a tocar` : `Nuevo evento en ${evento.lugar}`,
        parrafos: [
          `Hola${fila.persona ? ` ${escapar(fila.persona)}` : ''}, como sigues a <b>${escapar(fila.seguido)}</b>, te avisamos de este evento:`,
          `<b>${escapar(evento.nombre)}</b><br>${escapar(evento.artista)} · ${fechaDeBD(evento.fecha)}${hora ? `, ${hora}` : ''}<br>${escapar(evento.lugar)}`,
        ],
        boton: { texto: 'Ver el evento', url: enlaceEvento(evento.id) },
      });
      // ...y si el correo fallo se quita, para que la siguiente revision lo intente otra vez
      if (!enviado) {
        await pool.query('DELETE FROM avisos_seguidos WHERE uid = $1 AND evento_id = $2;', [fila.uid, evento.id]);
      }
    }
  };

  // los avisos que fallaron se reintentan en la revision de cada 30 minutos, solo para eventos
  // publicados en los ultimos 2 dias (asi quien empieza a seguir a un artista no recibe
  // avisos de eventos viejos)
  const reintentarAvisos = async () => {
    const { rows } = await pool.query(
      `SELECT id FROM eventos_cultgo
       WHERE creado_en > NOW() - INTERVAL '2 days' AND fecha >= ${HOY_SQL} AND estado IN ('activo', 'reprogramado');`
    );
    for (const { id } of rows) await avisarSeguidores(id);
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

  app.post('/api/propuestas', conCuenta, async (req, res) => {
    const datos = {};
    for (const campo of Object.keys(CAMPOS_PROPUESTA)) {
      const valor = String(req.body?.[campo] ?? '').trim();
      // se recorta al tamano de la columna (antes "lugar" pasaba de 255 y daba error 500);
      // los enlaces no se recortan, porque un enlace cortado ya no sirve
      const cortar = !campo.startsWith('enlace') && campo !== 'imagen';
      const limite = campo === 'descripcion' ? 2000 : LIMITES[campo] ?? 255;
      if (valor) datos[campo] = cortar ? valor.slice(0, limite) : valor;
    }

    const errores = [];
    for (const campo of ['nombre', 'artista', 'fecha', 'lugar']) {
      if (!datos[campo]) errores.push(`Falta ${{ nombre: 'el nombre del evento', artista: 'el artista', fecha: 'la fecha', lugar: 'el lugar' }[campo]}`);
    }
    errores.push(...validarEvento(datos));
    if (datos.fecha && !errores.length && fechaABD(datos.fecha) < hoyISO()) {
      errores.push('La fecha del evento ya pasó');
    }
    // los enlaces y la foto ya los revisa validarEvento (ver validar.js)
    if (errores.length) return res.status(400).json({ error: errores.join('. ') });

    try {
      if (datos.imagen?.startsWith('/uploads/') && !(await fotoPropia(datos.imagen, req.usuario.uid))) {
        return res.status(400).json({ error: 'Sube la foto desde tu cuenta' });
      }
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

  // correo a quien mando la propuesta cuando se publica o se rechaza
  const avisarRevision = (fila, estado, motivo) =>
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
        ? { texto: 'Ver el evento', url: enlaceEvento(fila.evento_id) }
        : { texto: 'Ir a Mi cuenta', url: `${SITIO_URL}/mi-cuenta` },
    });

  const YA_REVISADA = { aprobada: 'ya se publicó', rechazada: 'ya se rechazó' };

  // 404 si la propuesta no existe, 409 si alguien mas ya la reviso
  const responderNoPendiente = async (res, cliente, id) => {
    const { rows: [actual] } = await cliente.query('SELECT estado FROM propuestas WHERE id = $1;', [id]);
    if (!actual) return res.status(404).json({ error: 'Propuesta no encontrada' });
    return res.status(409).json({ error: `Esta propuesta ${YA_REVISADA[actual.estado] ?? 'ya fue revisada'}. Recarga la lista.` });
  };

  // admins: publicar una propuesta. El evento se crea y la propuesta se marca como aprobada en
  // una sola transaccion: si algo falla no queda nada a medias, y reintentar no duplica el evento.
  app.post('/api/propuestas/:id/publicar', requiereAdmin, async (req, res) => {
    const id = leerNumero(req.params.id);
    if (!id) return res.status(400).json({ error: 'Esa propuesta no existe' });
    const { errores, query, valores } = prepararNuevoEvento(req.body ?? {});
    if (errores) return res.status(400).json({ error: errores.join('. ') });

    const cliente = await pool.connect();
    try {
      await cliente.query('BEGIN');
      // FOR UPDATE: si dos admins la publican al mismo tiempo, el segundo espera y luego ve que ya no esta pendiente
      const { rows: [pendiente] } = await cliente.query(
        "SELECT id FROM propuestas WHERE id = $1 AND estado = 'pendiente' FOR UPDATE;",
        [id]
      );
      if (!pendiente) {
        await cliente.query('ROLLBACK');
        return await responderNoPendiente(res, cliente, id);
      }
      const { rows: [evento] } = await cliente.query(query, valores);
      const { rows: [fila] } = await cliente.query(
        `UPDATE propuestas p SET estado = 'aprobada', motivo = NULL, evento_id = $2, revisado_en = NOW()
         FROM usuarios u
         WHERE p.id = $1 AND u.uid = p.uid
         RETURNING p.*, u.correo AS autor_correo, u.nombre AS autor_nombre;`,
        [id, evento.id]
      );
      await cliente.query('COMMIT');

      res.status(201).json({ propuesta: aPropuesta(fila), eventoId: evento.id });
      avisarRevision(fila, 'aprobada');
      avisarSinRomper(evento.id);
    } catch (error) {
      await cliente.query('ROLLBACK').catch(() => {});
      errorBD(res, 'publicando la propuesta', error);
    } finally {
      cliente.release();
    }
  });

  // admins: rechazar una propuesta (con un motivo). Solo si sigue pendiente.
  app.patch('/api/propuestas/:id', requiereAdmin, async (req, res) => {
    const id = leerNumero(req.params.id);
    const motivo = String(req.body?.motivo ?? '').trim().slice(0, 500);
    if (!id) return res.status(400).json({ error: 'Esa propuesta no existe' });
    if (req.body?.estado !== 'rechazada') {
      return res.status(400).json({ error: 'Para publicar una propuesta usa "Revisar y publicar"' });
    }

    try {
      const { rows: [fila] } = await pool.query(
        `UPDATE propuestas p SET estado = 'rechazada', motivo = $2, revisado_en = NOW()
         FROM usuarios u
         WHERE p.id = $1 AND u.uid = p.uid AND p.estado = 'pendiente'
         RETURNING p.*, u.correo AS autor_correo, u.nombre AS autor_nombre;`,
        [id, motivo || null]
      );
      if (!fila) return await responderNoPendiente(res, pool, id);
      res.json(aPropuesta(fila));
      avisarRevision(fila, 'rechazada', motivo);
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
    if (foto && !FOTO_VALIDA.test(foto)) {
      return res.status(400).json({ error: 'La foto no es válida' });
    }

    try {
      const evento = await buscarEvento(res, leerNumero(req.params.id));
      if (!evento) return;
      if (evento.estado === 'cancelado') return res.status(400).json({ error: 'Este evento se canceló' });
      if (!evento.ya_empezo && evento.estado !== 'finalizado') {
        return res.status(400).json({ error: 'Podrás dejar tu reseña cuando el evento haya pasado' });
      }
      const { rows: [anterior] } = await pool.query(
        'SELECT foto FROM resenas WHERE evento_id = $1 AND uid = $2;',
        [evento.id, req.usuario.uid]
      );
      if (!(await fotoPropia(foto, req.usuario.uid, anterior?.foto))) {
        return res.status(400).json({ error: 'Sube la foto desde tu cuenta' });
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
    // se guardan los ultimos 40 mensajes; si aun pesan mas de 200 KB (cada respuesta lleva
    // sus eventos completos), se quitan los mas viejos hasta que quepan
    // (cada mensaje se mide una sola vez, para no convertir todo a texto en cada vuelta)
    const ultimos = mensajes.slice(-MAX_MENSAJES_HISTORIAL);
    const pesos = ultimos.map((m) => Buffer.byteLength(JSON.stringify(m)) + 1);
    let total = pesos.reduce((a, b) => a + b, 2);
    let desde = 0;
    while (desde < ultimos.length && total > MAX_BYTES_HISTORIAL) total -= pesos[desde++];
    const json = JSON.stringify(ultimos.slice(desde));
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
