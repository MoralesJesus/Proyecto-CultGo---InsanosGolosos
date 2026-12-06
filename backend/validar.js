// Revisiones de los textos y enlaces de un evento (o de una propuesta).
// Lo usan server.js (validarEvento) y cuenta.js (propuestas).

// tamano maximo de cada texto, igual que las columnas de PostgreSQL (TablaCultGo!.sql)
const LIMITES = {
  nombre: 255,
  artista: 255,
  genero: 100,
  lugar: 255,
  direccion: 255,
  descripcion: 5000,
  enlaceSpotify: 500,
  enlaceYoutube: 500,
  imagen: 1000,
};

const NOMBRES = {
  nombre: 'El nombre', artista: 'El artista', genero: 'El género', lugar: 'El lugar',
  direccion: 'La dirección', descripcion: 'La descripción', enlaceSpotify: 'El enlace de Spotify',
  enlaceYoutube: 'El enlace de YouTube', imagen: 'La foto',
};

// solo enlaces https normales (nada de "javascript:", "data:", espacios ni usuario:contrasena@)
const esHttps = (texto) => {
  if (typeof texto !== 'string' || /[\s<>"'`\\]/.test(texto)) return false;
  try {
    const url = new URL(texto);
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
};

// foto del evento: subida a este backend, de ejemplo del frontend o un enlace https
const FOTO_SUBIDA = /^\/uploads\/[\w-]+\.(jpg|png|webp)$/;
const FOTO_EJEMPLO = /^\/eventos\/[\w-]+\.(jpg|jpeg|png|webp|svg)$/;
const imagenValida = (texto) => FOTO_SUBIDA.test(texto) || FOTO_EJEMPLO.test(texto) || esHttps(texto);

// regresa la lista de errores (vacia si todo esta bien). Los campos que no vienen o vienen
// vacios (null o "") no se revisan: son opcionales o ya los revisa quien llama.
const validarTextosYEnlaces = (datos) => {
  const errores = [];
  for (const [campo, limite] of Object.entries(LIMITES)) {
    const valor = datos[campo];
    if (valor === undefined || valor === null || valor === '') continue;
    if (typeof valor !== 'string') {
      errores.push(`${NOMBRES[campo]} no es válido`);
      continue;
    }
    if (valor.length > limite) errores.push(`${NOMBRES[campo]} puede tener hasta ${limite} caracteres`);
    // caracteres de control invisibles (no se permiten; saltos de linea solo en la descripcion)
    const control = campo === 'descripcion' ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/ : /[\u0000-\u001F\u007F]/;
    if (control.test(valor)) errores.push(`${NOMBRES[campo]} tiene caracteres no válidos`);
  }
  for (const campo of ['enlaceSpotify', 'enlaceYoutube']) {
    const valor = datos[campo];
    if (typeof valor === 'string' && valor && !esHttps(valor)) errores.push(`${NOMBRES[campo]} debe empezar con https://`);
  }
  if (typeof datos.imagen === 'string' && datos.imagen && !imagenValida(datos.imagen)) {
    errores.push('La foto no es válida (súbela o usa un enlace https://)');
  }
  return errores;
};

module.exports = { validarTextosYEnlaces, esHttps, imagenValida, LIMITES };
