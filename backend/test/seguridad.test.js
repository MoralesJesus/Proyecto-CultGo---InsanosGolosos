const test = require('node:test');
const assert = require('node:assert');
const { validarTextosYEnlaces, esHttps, imagenValida } = require('../validar');
const { origenesPermitidos, leerProxy, crearLimitador } = require('../seguridad');

test('enlaces: solo https normales', () => {
  assert.ok(esHttps('https://open.spotify.com/artist/123'));
  assert.ok(esHttps('https://www.youtube.com/watch?v=abc'));
  for (const malo of [
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'http://sitio.com',
    'https://usuario:clave@sitio.com',
    'https://sitio.com/"><script>',
    'https://sitio.com/a b',
    '//sitio.com',
    'https:/sitio.com\\x',
  ]) {
    assert.ok(!esHttps(malo), malo);
  }
});

test('foto del evento: subida, de ejemplo o https', () => {
  assert.ok(imagenValida('/uploads/3f2c-ab.jpg'));
  assert.ok(imagenValida('/eventos/rock.jpg'));
  assert.ok(imagenValida('https://upload.wikimedia.org/foto_(1).jpg'));
  assert.ok(!imagenValida('/uploads/../server.js'));
  assert.ok(!imagenValida('javascript:alert(1)'));
  assert.ok(!imagenValida('/api/eventos'));
});

test('textos: tipo, tamano y caracteres de control', () => {
  assert.deepStrictEqual(validarTextosYEnlaces({ nombre: 'Concierto', descripcion: 'linea 1\nlinea 2' }), []);
  assert.strictEqual(validarTextosYEnlaces({ nombre: { $ne: 1 } }).length, 1);
  assert.strictEqual(validarTextosYEnlaces({ nombre: ['a'] }).length, 1);
  assert.strictEqual(validarTextosYEnlaces({ lugar: 'x'.repeat(256) }).length, 1);
  assert.strictEqual(validarTextosYEnlaces({ nombre: 'a\u0000b' }).length, 1);
  assert.strictEqual(validarTextosYEnlaces({ enlaceSpotify: 'javascript:alert(1)' }).length, 1);
  assert.strictEqual(validarTextosYEnlaces({ imagen: 'javascript:alert(1)' }).length, 1);
  // vacios o null no se revisan (son opcionales)
  assert.deepStrictEqual(validarTextosYEnlaces({ enlaceSpotify: null, imagen: '' }), []);
});

test('CORS: solo la pagina configurada (y localhost fuera de produccion)', () => {
  const prod = origenesPermitidos({ NODE_ENV: 'production', SITIO_URL: 'https://cultgo.com/' });
  assert.deepStrictEqual(prod, ['https://cultgo.com']);
  const lista = origenesPermitidos({ NODE_ENV: 'production', CORS_ORIGENES: 'https://a.com, https://www.a.com' });
  assert.deepStrictEqual(lista, ['https://a.com', 'https://www.a.com']);
  assert.ok(origenesPermitidos({}).includes('http://localhost:5173'));
});

test('proxy: por defecto solo el de la misma maquina, nunca "cualquiera"', () => {
  assert.strictEqual(leerProxy(undefined), 'loopback');
  assert.strictEqual(leerProxy('1'), 1);
  assert.strictEqual(leerProxy('true'), 1);
  assert.strictEqual(leerProxy('false'), false);
});

test('limitador: bloquea al pasar el maximo y se reinicia con la ventana', () => {
  const excedio = crearLimitador({ maximo: 3, ventanaMs: 1000 });
  assert.ok(!excedio('ip', 0));
  assert.ok(!excedio('ip', 10));
  assert.ok(!excedio('ip', 20));
  assert.ok(excedio('ip', 30));
  assert.ok(!excedio('otra-ip', 30));
  assert.ok(!excedio('ip', 1001));
});
