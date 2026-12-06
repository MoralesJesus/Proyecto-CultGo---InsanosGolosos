// Pruebas de la conversion de fechas y horas entre la API ("20/10/2026", "8:00 PM") y PostgreSQL.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { fechaValida, horaValida, fechaABD, horaABD, fechaDeBD, horaDeBD, hoyISO } = require('../fechas');

test('fechaValida acepta fechas reales y rechaza las que no existen', () => {
  assert.equal(fechaValida('20/10/2026'), true);
  assert.equal(fechaValida('1/2/2026'), true);
  assert.equal(fechaValida('29/02/2028'), true); // bisiesto
  assert.equal(fechaValida('29/02/2026'), false);
  assert.equal(fechaValida('31/04/2026'), false);
  assert.equal(fechaValida('2026-10-20'), false);
  assert.equal(fechaValida(''), false);
  assert.equal(fechaValida(null), false);
});

test('horaValida acepta 12 y 24 horas', () => {
  for (const hora of ['8:00 PM', '8:00pm', '12:00 AM', '20:00', '0:05', '23:59']) {
    assert.equal(horaValida(hora), true, hora);
  }
  for (const hora of ['13:00 PM', '0:00 AM', '24:00', '8:60', 'ocho', '']) {
    assert.equal(horaValida(hora), false, hora);
  }
});

test('fechaABD y fechaDeBD son inversas', () => {
  assert.equal(fechaABD('5/3/2026'), '2026-03-05');
  assert.equal(fechaABD(''), null);
  assert.equal(fechaDeBD('2026-03-05'), '05/03/2026');
  assert.equal(fechaDeBD(null), '');
  assert.equal(fechaDeBD(fechaABD('20/10/2026')), '20/10/2026');
});

test('horaABD pasa a 24 horas y horaDeBD regresa al formato del panel', () => {
  assert.equal(horaABD('8:00 PM'), '20:00');
  assert.equal(horaABD('12:30 AM'), '00:30');
  assert.equal(horaABD('12:15 PM'), '12:15');
  assert.equal(horaABD('no es hora'), null);
  assert.equal(horaDeBD('20:00:00'), '8:00 PM');
  assert.equal(horaDeBD('00:30:00'), '12:30 AM');
  assert.equal(horaDeBD('12:15:00'), '12:15 PM');
  assert.equal(horaDeBD(null), '');
});

test('hoyISO usa la hora de Oaxaca aunque el servidor este en UTC', () => {
  // 20 de octubre, 11:30 PM en Oaxaca = 21 de octubre 05:30 en UTC
  assert.equal(hoyISO(new Date('2026-10-21T05:30:00Z')), '2026-10-20');
  // 21 de octubre, 12:30 AM en Oaxaca
  assert.equal(hoyISO(new Date('2026-10-21T06:30:00Z')), '2026-10-21');
});
