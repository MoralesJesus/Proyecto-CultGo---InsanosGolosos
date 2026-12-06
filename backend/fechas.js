// Conversion entre el formato de la API y las columnas de PostgreSQL.
// La API (y el frontend) usan "20/10/2026" y "8:00 PM"; la base guarda DATE y TIME.
// db.js hace que pg regrese DATE como texto "2026-10-20" (sin zona horaria) y TIME como "20:00:00".

// "20/10/2026" -> true solo si la fecha existe (31/02/2026 -> false)
const fechaValida = (texto) => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(texto ?? '').trim());
  if (!m) return false;
  const fecha = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return fecha.getDate() === Number(m[1]) && fecha.getMonth() === Number(m[2]) - 1;
};

// "20:00", "8:00 PM" o "8:00pm" -> minutos desde medianoche; null si no es una hora real
const minutosDeHora = (texto) => {
  const m = /^(\d{1,2}):(\d{2})\s?(AM|PM)?$/i.exec(String(texto ?? '').trim());
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const sufijo = m[3]?.toUpperCase();
  if (min > 59) return null;
  if (sufijo) {
    if (h < 1 || h > 12) return null;
    if (sufijo === 'PM' && h < 12) h += 12;
    if (sufijo === 'AM' && h === 12) h = 0;
  } else if (h > 23) {
    return null;
  }
  return h * 60 + min;
};

const horaValida = (texto) => minutosDeHora(texto) !== null;

// API -> base
// "20/10/2026" -> "2026-10-20"; vacio -> null
const fechaABD = (texto) => {
  if (!String(texto ?? '').trim()) return null;
  const [dia, mes, anio] = String(texto).trim().split('/');
  return `${anio}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
};

// "8:00 PM" -> "20:00"; vacio -> null
const horaABD = (texto) => {
  const total = minutosDeHora(texto);
  if (total === null) return null;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

// base -> API
// "2026-10-20" -> "20/10/2026"; null -> ""
const fechaDeBD = (valor) => {
  if (!valor) return '';
  const [anio, mes, dia] = String(valor).slice(0, 10).split('-');
  return `${dia}/${mes}/${anio}`;
};

// "20:00:00" -> "8:00 PM" (el mismo formato que guarda el panel); null -> ""
const horaDeBD = (valor) => {
  if (!valor) return '';
  const [h, m] = String(valor).split(':').map(Number);
  const sufijo = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${sufijo}`;
};

// ---------- "hoy" en Oaxaca ----------
// El servidor y la base pueden estar en otra zona horaria (por ejemplo UTC): ahi, desde las
// 6 PM de Oaxaca ya es "mañana". Por eso "hoy" siempre se calcula con la hora de Oaxaca.
const ZONA_HORARIA = 'America/Mexico_City';

// para usar dentro de SQL en lugar de CURRENT_DATE
const HOY_SQL = `(NOW() AT TIME ZONE '${ZONA_HORARIA}')::date`;

// fecha de hoy en Oaxaca como "2026-10-20" (el mismo formato que regresa la base)
const hoyISO = (ahora = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_HORARIA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);

module.exports = { fechaValida, horaValida, fechaABD, horaABD, fechaDeBD, horaDeBD, ZONA_HORARIA, HOY_SQL, hoyISO };
