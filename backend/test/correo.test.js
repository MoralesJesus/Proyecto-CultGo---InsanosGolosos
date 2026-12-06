// Pruebas de las utilidades del correo (sin mandar nada: SMTP_HOST vacio solo imprime en consola).
const { test } = require('node:test');
const assert = require('node:assert/strict');

process.env.SMTP_HOST = '';
process.env.SITIO_URL = 'https://cultgo.ejemplo/';
const { escapar, enlaceEvento } = require('../correo');

test('escapar evita que el texto del usuario rompa el HTML del correo', () => {
  assert.equal(escapar('<script>alert("hola")</script>'), '&lt;script&gt;alert(&quot;hola&quot;)&lt;/script&gt;');
  assert.equal(escapar("Rock & Son's"), 'Rock &amp; Son&#39;s');
  assert.equal(escapar(null), '');
  assert.equal(escapar(42), '42');
});

test('enlaceEvento arma la direccion completa del evento', () => {
  const enlace = enlaceEvento(7);
  assert.match(enlace, /^https:\/\/cultgo\.ejemplo\/evento\/7$/);
});
