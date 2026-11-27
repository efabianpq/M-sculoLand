// Pruebas automáticas de la escena de alimentación (ESPECIFICACION.md §7.1).
//
// Igual que muscle.test.mjs y movement.test.mjs: prueban el ESTADO
// (`ProgresoNutricion`), no el dibujo. Lo visual —arrastrar, soltar, el
// plato que se llena de color— se verifica en el navegador.
import test from 'node:test';
import assert from 'node:assert/strict';

import ProgresoNutricion from '../../src/app/ProgresoNutricion.js';
import { GRUPOS, GRUPOS_PRINCIPALES, grupoPorId } from '../../src/data/foodItems.js';

test('N1 — el plato empieza vacío y no está completo', () => {
  const progreso = new ProgresoNutricion();
  assert.equal(progreso.listos, 0);
  assert.equal(progreso.completa, false);
  assert.equal(progreso.texto, `0/${GRUPOS_PRINCIPALES.length}`);
  for (const grupo of GRUPOS) assert.equal(progreso.tieneAlgo(grupo.id), false);
});

test('N2 — completa exige un alimento de cada grupo PRINCIPAL, nunca golosinas', () => {
  const progreso = new ProgresoNutricion();
  const principales = GRUPOS_PRINCIPALES.map((g) => g.id);

  for (const id of principales.slice(0, -1)) {
    progreso.agregar(id);
    assert.equal(progreso.completa, false);
  }
  // Repetir golosinas muchas veces no reemplaza a ningún grupo principal.
  for (let i = 0; i < 10; i += 1) progreso.agregar('golosinas');
  assert.equal(progreso.completa, false);

  progreso.agregar(principales.at(-1));
  assert.equal(progreso.completa, true);
  assert.equal(progreso.listos, principales.length);
});

test('N3 — un grupo se puede agregar muchas veces sin tope ni error', () => {
  const progreso = new ProgresoNutricion();
  for (let i = 0; i < 5; i += 1) {
    const resultado = progreso.agregar('frutas');
    assert.equal(resultado.ok, true);
    assert.equal(resultado.conteo, i + 1);
  }
  assert.equal(progreso.conteoDe('frutas'), 5);
  assert.equal(progreso.listos, 1, 'agregar frutas cinco veces no cuenta como cinco grupos');
});

test('N4 — un grupo inexistente no se agrega y no rompe el estado', () => {
  const progreso = new ProgresoNutricion();
  const resultado = progreso.agregar('postre_inventado');
  assert.equal(resultado.ok, false);
  assert.equal(resultado.grupo, null);
  assert.equal(progreso.listos, 0);
  assert.equal(grupoPorId('postre_inventado'), null);
});

test('N5 — reiniciar deja el plato en 0/4 sin importar cuánto se había agregado', () => {
  const progreso = new ProgresoNutricion();
  for (const grupo of GRUPOS) progreso.agregar(grupo.id);
  assert.equal(progreso.completa, true);

  progreso.reiniciar();
  assert.equal(progreso.listos, 0);
  assert.equal(progreso.completa, false);
  for (const grupo of GRUPOS) assert.equal(progreso.conteoDe(grupo.id), 0);
});

test('N6 — la instantánea conserva los conteos y sobrevive a ir y volver', () => {
  const progreso = new ProgresoNutricion();
  progreso.agregar('frutas');
  progreso.agregar('frutas');
  progreso.agregar('verduras');
  progreso.agregar('golosinas');

  const guardado = progreso.serializar();
  assert.deepEqual(guardado.conteos.frutas, 2);
  assert.deepEqual(guardado.conteos.verduras, 1);
  assert.deepEqual(guardado.conteos.golosinas, 1);
  assert.equal(guardado.conteos.proteina, 0);

  const restaurado = new ProgresoNutricion().restaurar(guardado);
  assert.equal(restaurado.conteoDe('frutas'), 2);
  assert.equal(restaurado.conteoDe('verduras'), 1);
  assert.equal(restaurado.completa, false);

  // Instantánea sucia: valores negativos, no numéricos o de grupos que no
  // existen se ignoran en vez de romper el estado.
  const sucio = new ProgresoNutricion().restaurar({
    conteos: { frutas: -3, verduras: 'dos', proteina: 2, fantasma: 9 }
  });
  assert.equal(sucio.conteoDe('frutas'), 0);
  assert.equal(sucio.conteoDe('verduras'), 0);
  assert.equal(sucio.conteoDe('proteina'), 2);

  // Sin instantánea: vuelve a 0/4, nunca se queda a medias.
  const vacio = new ProgresoNutricion().restaurar();
  assert.equal(vacio.listos, 0);
});
