// Pruebas del lector de palabras clave del asistente: es lo que responde cuando la IA
// no esta disponible y lo que corrige a la IA, asi que debe entender bien los mensajes.
// No se llama a ninguna IA: solo se prueban funciones puras con un "hoy" fijo.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const asistente = require('../asistente');

const {
  rangoDeFechas, filtrarEventos, distanciaKm, periodoMencionado, generoMencionado,
  cercaniaMencionada, posicionMencionada, tipoDePregunta, entender,
} = asistente;

// miercoles 14 de octubre de 2026
const HOY = new Date(2026, 9, 14);
const dma = (fecha) => fecha && fecha.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });

const EVENTOS = [
  { id: 1, nombre: 'Jazz en el Zócalo', artista: 'Trío Antequera', genero: 'Jazz', lugar: 'Zócalo', fecha: '17/10/2026', hora: '8:00 PM', estado: 'activo' },
  { id: 2, nombre: 'Noche de Sones Istmeños', artista: 'Banda Juchitán', genero: 'Son istmeño', lugar: 'Jardín Conzatti', fecha: '18/10/2026', hora: '7:00 PM', estado: 'activo' },
  { id: 3, nombre: 'Rock en Llano', artista: 'Los Tlayudos', genero: 'Rock', lugar: 'El Llano', fecha: '15/10/2026', hora: '9:00 PM', estado: 'activo' },
  { id: 4, nombre: 'Jazz de noviembre', artista: 'Cuarteto Mitla', genero: 'Jazz', lugar: 'Teatro Macedonio Alcalá', fecha: '06/11/2026', hora: '8:30 PM', estado: 'activo' },
  { id: 5, nombre: 'Jazz que ya pasó', artista: 'Quinteto Monte Albán', genero: 'Jazz', lugar: 'Zócalo', fecha: '10/10/2026', hora: '8:00 PM', estado: 'activo' },
];

test('rangoDeFechas: fin de semana, hoy y mañana', () => {
  assert.deepEqual(rangoDeFechas({ periodo: 'fin_de_semana' }, HOY).map(dma), ['17/10/2026', '18/10/2026']);
  assert.deepEqual(rangoDeFechas({ periodo: 'hoy' }, HOY).map(dma), ['14/10/2026', '14/10/2026']);
  assert.deepEqual(rangoDeFechas({ periodo: 'manana' }, HOY).map(dma), ['15/10/2026', '15/10/2026']);
});

test('rangoDeFechas: un domingo, "este fin de semana" es solo hoy', () => {
  const domingo = new Date(2026, 9, 18);
  assert.deepEqual(rangoDeFechas({ periodo: 'fin_de_semana' }, domingo).map(dma), ['18/10/2026', '18/10/2026']);
});

test('rangoDeFechas: un mes que ya paso se toma del año siguiente', () => {
  const [inicio, fin] = rangoDeFechas({ periodo: 'mes', mes: 3 }, HOY);
  assert.equal(dma(inicio), '01/03/2027');
  assert.equal(dma(fin), '31/03/2027');
});

test('periodoMencionado entiende fechas escritas como habla la gente', () => {
  assert.deepEqual(periodoMencionado('¿qué hay hoy?', HOY), { periodo: 'hoy' });
  assert.deepEqual(periodoMencionado('algo para mañana', HOY), { periodo: 'manana' });
  assert.deepEqual(periodoMencionado('¿qué hay el 5 de diciembre?', HOY), { periodo: 'fecha', fecha: '5/12' });
  assert.deepEqual(periodoMencionado('del 1 al 10 de diciembre', HOY), { periodo: 'rango', fecha: '1/12|10/12' });
});

test('generoMencionado reconoce plurales y acentos', () => {
  const generos = ['Rock', 'Son istmeño', 'Jazz', 'Electrónica'];
  assert.equal(generoMencionado('quiero escuchar sones istmeños', generos), 'Son istmeño');
  assert.equal(generoMencionado('algo de ELECTRONICA', generos), 'Electrónica');
  assert.equal(generoMencionado('hay jazz?', generos), 'Jazz');
  assert.equal(generoMencionado('hola, buenas', generos), null);
});

test('generoMencionado no confunde palabras que solo empiezan igual que un genero corto', () => {
  const generos = ['Rock', 'Son istmeño', 'Jazz', 'Banda de viento'];
  // "sonora" empieza con "son", pero no es el genero "Son istmeño"
  assert.equal(generoMencionado('el festival guelaguetza sonora', generos), null);
  assert.equal(generoMencionado('quiero algo sonoro', generos), null);
  // los plurales si cuentan
  assert.equal(generoMencionado('hay sones?', generos), 'Son istmeño');
  assert.equal(generoMencionado('musica rockera', generos), 'Rock');
});

test('tipoDePregunta distingue precio, lugar, hora y descripción', () => {
  assert.equal(tipoDePregunta('¿Cuánto cuesta la entrada?'), 'precio');
  assert.equal(tipoDePregunta('¿cómo llego?'), 'lugar');
  assert.equal(tipoDePregunta('¿a qué hora empieza?'), 'hora');
  assert.equal(tipoDePregunta('¿de qué trata?'), 'descripcion');
  assert.equal(tipoDePregunta('rock este sábado'), null);
});

test('posicionMencionada: "el segundo" sí, "el primer fin de semana" no', () => {
  assert.equal(posicionMencionada('¿y el segundo?'), 1);
  assert.equal(posicionMencionada('háblame del último'), -1);
  assert.equal(posicionMencionada('el primer fin de semana de diciembre'), null);
});

test('cercaniaMencionada: cerca de mí o cerca de un lugar', () => {
  assert.deepEqual(cercaniaMencionada('eventos cerca de mí'), { usuario: true });
  assert.deepEqual(cercaniaMencionada('algo cerca del zócalo'), { lugar: 'zocalo' });
  assert.equal(cercaniaMencionada('rock el sábado'), null);
});

test('filtrarEventos respeta genero y periodo, y ordena por fecha', () => {
  const finde = filtrarEventos(EVENTOS, { genero: 'jazz', periodo: 'fin_de_semana' }, HOY);
  assert.deepEqual(finde.map((e) => e.id), [1]);

  const todoJazz = filtrarEventos(EVENTOS, { genero: 'Jazz', periodo: 'cualquiera' }, HOY);
  assert.deepEqual(todoJazz.map((e) => e.id), [1, 4]); // el que ya paso no sale

  const proximos = filtrarEventos(EVENTOS, { periodo: 'cualquiera' }, HOY);
  assert.deepEqual(proximos.map((e) => e.id), [3, 1, 2, 4]);
});

test('distanciaKm usa la formula de Haversine', () => {
  assert.equal(distanciaKm(17.06, -96.72, 17.06, -96.72), 0);
  const unGrado = distanciaKm(17, -96.72, 18, -96.72);
  assert.ok(unGrado > 110 && unGrado < 112, `un grado de latitud ~111 km, salio ${unGrado}`);
});

test('entender responde un saludo sin llamar a la IA', async () => {
  const filtros = await entender('¡Hola!', ['Rock', 'Jazz'], HOY, null);
  assert.equal(filtros.intencion, 'otro');
  assert.equal(filtros.fuente, 'atajo');
});
