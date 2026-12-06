// Protecciones generales del servidor: quien puede llamar a la API (CORS), cabeceras de
// seguridad, limite de peticiones por IP y errores en JSON (sin mostrar detalles internos).
// Se registra desde server.js:  seguridad.antes(app) al inicio y seguridad.despues(app) al final.
const cors = require('cors');

// ---------- utilidades (tambien las usan las pruebas) ----------

// "https://a.com/, http://b.com" -> ['https://a.com', 'http://b.com']
const leerLista = (texto) =>
  String(texto || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

// paginas que pueden usar la API desde el navegador
const origenesPermitidos = (env = process.env) => {
  const lista = leerLista(env.CORS_ORIGENES);
  if (!lista.length) lista.push(...leerLista(env.SITIO_URL || 'http://localhost:5173'));
  // en la laptop tambien se permite el frontend de Vite (dev y preview)
  if (env.NODE_ENV !== 'production') {
    lista.push('http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173');
  }
  return [...new Set(lista)];
};

// cuantos proxies hay delante (Nginx, Railway...). Sin esto req.ip seria la IP del proxy y el
// limite por IP castigaria a todos juntos. Por defecto solo se confia en un proxy de la misma maquina.
const leerProxy = (valor) => {
  if (valor === undefined || valor === '') return 'loopback';
  if (/^\d+$/.test(valor)) return Number(valor);
  if (valor === 'true') return 1; // "true" confiaria en cualquier IP falsa; se toma como 1 proxy
  if (valor === 'false') return false;
  return valor; // por ejemplo "loopback, 10.0.0.0/8"
};

// cuenta peticiones por clave (IP) en una ventana de tiempo; regresa true si ya se paso
const crearLimitador = ({ maximo, ventanaMs }) => {
  const visitas = new Map(); // clave -> { inicio, cuenta }
  const limpiar = setInterval(() => {
    const ahora = Date.now();
    for (const [clave, v] of visitas) if (ahora - v.inicio >= ventanaMs) visitas.delete(clave);
  }, ventanaMs);
  limpiar.unref(); // que no impida cerrar el proceso (pruebas)

  return (clave, ahora = Date.now()) => {
    let v = visitas.get(clave);
    if (!v || ahora - v.inicio >= ventanaMs) {
      v = { inicio: ahora, cuenta: 0 };
      visitas.set(clave, v);
    }
    v.cuenta += 1;
    return v.cuenta > maximo;
  };
};

// ---------- middlewares ----------

const cabeceras = (req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    // la API solo regresa JSON e imagenes: nada se ejecuta ni se mete en un iframe
    'Content-Security-Policy': "default-src 'none'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    // las fotos de /uploads se muestran desde la pagina (otro dominio)
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  });
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
};

const antes = (app, env = process.env) => {
  app.disable('x-powered-by');
  app.set('trust proxy', leerProxy(env.CONFIAR_PROXY));
  app.use(cabeceras);

  const permitidos = origenesPermitidos(env);
  app.use(cors({
    // sin "Origin" (curl, el propio servidor) se deja pasar: CORS solo protege a los navegadores
    origin: (origen, listo) => listo(null, !origen || permitidos.includes(origen)),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  }));

  // limite general: 300 peticiones por minuto por IP (una persona normal no llega ni a 60)
  const excedio = crearLimitador({ maximo: Number(env.LIMITE_API_POR_MINUTO) || 300, ventanaMs: 60000 });
  app.use('/api', (req, res, next) => {
    if (excedio(req.ip)) {
      res.set('Retry-After', '60');
      return res.status(429).json({ error: 'Demasiadas peticiones. Espera un minuto y vuelve a intentar.' });
    }
    next();
  });
};

const despues = (app) => {
  // rutas que no existen (en JSON, sin la pagina de error de Express)
  app.use((req, res) => res.status(404).json({ error: 'Esa ruta no existe' }));

  // cualquier error que llegue aqui se responde en JSON, sin la pila ni rutas del servidor
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Lo que enviaste pesa demasiado' });
    }
    if (error.type === 'entity.parse.failed' || error instanceof SyntaxError) {
      return res.status(400).json({ error: 'Los datos enviados no son válidos' });
    }
    const estado = Number(error.status || error.statusCode);
    if (estado >= 400 && estado < 500) {
      return res.status(estado).json({ error: 'La petición no es válida' });
    }
    console.error('Error no controlado:', error);
    res.status(500).json({ error: 'Algo salió mal. Intenta de nuevo en un momento.' });
  });
};

module.exports = { antes, despues, origenesPermitidos, leerProxy, crearLimitador };
