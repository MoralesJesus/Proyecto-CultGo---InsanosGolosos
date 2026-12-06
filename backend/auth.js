// Autenticacion de administradores usando el mismo login de Firebase que el frontend.
// El frontend manda "Authorization: Bearer <ID token de Firebase>" y aqui se verifica
// la firma del token y que el correo este en la lista de administradores.
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const projectId = process.env.FIREBASE_PROJECT_ID || 'cultgo';

// Para verificar ID tokens solo se necesita el id del proyecto (no hace falta cuenta de servicio)
initializeApp({ projectId });

// Lista de correos admin separada por comas, igual que frontend/src/config/admins.ts
const correosAdmin = (process.env.ADMIN_CORREOS || '')
  .split(',')
  .map((c) => c.trim().toLowerCase())
  .filter(Boolean);

if (!correosAdmin.length) {
  console.warn('Aviso: ADMIN_CORREOS esta vacio en backend/.env; nadie podra modificar eventos.');
}

const esAdmin = (correo) => correosAdmin.includes(String(correo || '').toLowerCase());

// lee "Authorization: Bearer <token>" y regresa los datos del token, o null si no hay o no sirve
const leerToken = async (req) => {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) return { error: 'sin-token' };
  try {
    return { datos: await getAuth().verifyIdToken(token) };
  } catch {
    return { error: 'token-invalido' };
  }
};

const aUsuario = (datos) => ({
  uid: datos.uid,
  correo: (datos.email || '').toLowerCase(),
  nombre: datos.name || '',
  verificado: Boolean(datos.email_verified),
});

// cualquier persona con cuenta y el correo verificado (favoritos, reseñas, propuestas...)
const requiereUsuario = async (req, res, next) => {
  const { datos, error } = await leerToken(req);
  if (error === 'sin-token') return res.status(401).json({ error: 'Inicia sesión o regístrate para usar esta función' });
  if (error) return res.status(401).json({ error: 'Tu sesión expiró. Vuelve a iniciar sesión.' });

  const usuario = aUsuario(datos);
  if (!usuario.correo) return res.status(403).json({ error: 'Tu cuenta no tiene un correo asociado' });
  if (!usuario.verificado) return res.status(403).json({ error: 'Verifica tu correo para usar esta función' });

  req.usuario = usuario;
  next();
};

// si viene un token valido se guarda en req.usuario; si no, se sigue sin usuario (rutas publicas)
const usuarioOpcional = async (req, res, next) => {
  const { datos } = await leerToken(req);
  if (datos) req.usuario = aUsuario(datos);
  next();
};

const requiereAdmin = async (req, res, next) => {
  const { datos, error } = await leerToken(req);
  if (error === 'sin-token') return res.status(401).json({ error: 'Inicia sesión para continuar' });
  if (error) return res.status(401).json({ error: 'Tu sesión expiró. Vuelve a iniciar sesión.' });

  const usuario = aUsuario(datos);
  if (!esAdmin(usuario.correo)) {
    return res.status(403).json({ error: 'No tienes permisos de administrador' });
  }
  // las cuentas de correo y contrasena deben haber verificado su correo
  if (!usuario.verificado) {
    return res.status(403).json({ error: 'Verifica tu correo antes de administrar eventos' });
  }

  req.admin = { uid: usuario.uid, correo: usuario.correo };
  req.usuario = usuario;
  next();
};

module.exports = { requiereAdmin, requiereUsuario, usuarioOpcional, esAdmin };
