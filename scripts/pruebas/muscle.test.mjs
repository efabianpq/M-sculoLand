// Pruebas automáticas de la escena muscular (tarea P8). Se ejecutan con
// `npm run pruebas` y corresponden a los casos O1–O4, P1–P5 y T1–T6 de
// docs/test-plan.md.
//
// Prueban el ESTADO, no el dibujo: `ProgresoMuscular`, `Turnos` y
// `Exploradores` no importan Phaser, así que corren en Node, sin navegador,
// en unos milisegundos y sin instalar nada (el proyecto no tiene Playwright
// y no se va a añadir: la regla de CLAUDE.md es que esto funcione offline en
// un equipo del colegio). Lo visual —el giro de Max, el pulso del overlay,
// que no haya parpadeos— se verifica en el navegador con el recorrido
// manual que acompaña a cada caso en el plan de pruebas.
import test from 'node:test';
import assert from 'node:assert/strict';

import ProgresoMuscular, { MOTIVOS } from '../../src/app/ProgresoMuscular.js';
import Turnos from '../../src/app/Turnos.js';
import {
  esMarcador,
  etiquetaDeTurno,
  exploradoresPorDefecto,
  nombresDesde,
  usaNombresReales
} from '../../src/app/Exploradores.js';
import { TOTAL_ZONAS, ZONAS, zonasDeVista } from '../../src/data/muscles.js';

const FRONTALES = zonasDeVista('frontal').map((zona) => zona.numero);
const POSTERIORES = zonasDeVista('posterior').map((zona) => zona.numero);

// Recorre las 16 zonas en el orden dado, girando a Max cuando hace falta,
// igual que hace `MuscleScene.activarZona`. Devuelve la bitácora para poder
// afirmar sobre ella.
function recorrer(progreso, orden) {
  const bitacora = [];
  for (const numero of orden) {
    const motivo = progreso.evaluar(numero);
    if (motivo === MOTIVOS.otraVista) progreso.girar();
    const resultado = progreso.activar(numero);
    bitacora.push({ numero, motivo, ok: resultado.ok, orden: resultado.orden, vista: progreso.vista });
  }
  return bitacora;
}

// Baraja de Fisher-Yates con generador propio: la misma semilla da siempre
// el mismo orden, así que si una prueba falla se puede repetir idéntica.
function barajar(lista, semilla) {
  const copia = [...lista];
  let estado = semilla * 2654435761 % 2147483647;
  const siguiente = () => (estado = (estado * 48271) % 2147483647) / 2147483647;
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(siguiente() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

// --- O · Overlays ---------------------------------------------------------

test('O1 — las 16 zonas están habilitadas y repartidas 8 y 8 entre las dos vistas', () => {
  assert.equal(TOTAL_ZONAS, 16);
  assert.equal(FRONTALES.length, 8);
  assert.equal(POSTERIORES.length, 8);
  assert.deepEqual(
    [...FRONTALES, ...POSTERIORES].sort((a, b) => a - b),
    ZONAS.map((zona) => zona.numero)
  );
});

test('O2 — las zonas posteriores solo aparecen de espaldas', () => {
  const progreso = new ProgresoMuscular();

  // De frente, las ocho visibles son las ocho frontales y ninguna más.
  assert.deepEqual(progreso.zonasVisibles().map((z) => z.numero), FRONTALES);
  for (const numero of POSTERIORES) {
    assert.equal(progreso.esDeVistaActual(numero), false, `zona ${numero} no debería verse de frente`);
    assert.equal(progreso.evaluar(numero), MOTIVOS.otraVista);
    assert.equal(progreso.activar(numero).ok, false, `la zona ${numero} se activó de frente`);
  }
  assert.equal(progreso.cuenta, 0);

  // De espaldas, exactamente al revés.
  progreso.girar();
  assert.equal(progreso.vista, 'posterior');
  assert.deepEqual(progreso.zonasVisibles().map((z) => z.numero), POSTERIORES);
  for (const numero of FRONTALES) {
    assert.equal(progreso.evaluar(numero), MOTIVOS.otraVista);
    assert.equal(progreso.activar(numero).ok, false, `la zona ${numero} se activó de espaldas`);
  }
  assert.equal(progreso.cuenta, 0);
});

test('O3 — girar a Max no activa, no desactiva y no reinicia nada', () => {
  const progreso = new ProgresoMuscular();
  progreso.activar(7);
  progreso.activar(8);

  for (let i = 0; i < 6; i += 1) progreso.girar();

  assert.equal(progreso.vista, 'frontal');
  assert.equal(progreso.cuenta, 2);
  assert.deepEqual(progreso.numeros, [7, 8]);
  assert.equal(progreso.turnos.indice, 2, 'girar no debe mover el turno');
});

test('O4 — una zona deshabilitada no se activa ni cuenta', () => {
  // Se simula el interruptor de `ZONAS_HABILITADAS` evaluando una zona que
  // no existe: el camino de código es el mismo (ni activa ni suma).
  const progreso = new ProgresoMuscular();
  assert.equal(progreso.evaluar(99), MOTIVOS.noExiste);
  assert.equal(progreso.activar(99).ok, false);
  assert.equal(progreso.cuenta, 0);
});

// --- P · Progreso ---------------------------------------------------------

test('P1 — ninguna zona se activa dos veces, en ningún orden', () => {
  // Doce órdenes distintas: las tres de cabecera, que son las que más
  // alternan entre vistas, y nueve barajas deterministas (misma semilla =
  // mismo orden, para que un fallo se pueda repetir tal cual).
  const ordenes = [
    ZONAS.map((z) => z.numero),
    [...ZONAS.map((z) => z.numero)].reverse(),
    [...POSTERIORES, ...FRONTALES],
    ...Array.from({ length: 9 }, (_, semilla) => barajar(ZONAS.map((z) => z.numero), semilla + 1))
  ];

  for (const orden of ordenes) {
    const progreso = new ProgresoMuscular();
    recorrer(progreso, orden);
    assert.equal(progreso.cuenta, 16);

    // Segunda vuelta completa: cada intento debe rebotar como 'repetida' y
    // el contador no puede moverse ni un punto.
    const vueltaDos = recorrer(progreso, orden);
    for (const paso of vueltaDos) {
      assert.equal(paso.ok, false, `la zona ${paso.numero} se activó dos veces`);
      assert.equal(paso.motivo, MOTIVOS.repetida);
    }
    assert.equal(progreso.cuenta, 16);
    assert.equal(progreso.texto, '16/16');

    // Y los órdenes de recuperación son 1…16 sin repetidos ni huecos.
    const ordenesAsignados = progreso.numeros.map((n) => progreso.ordenDe(n)).sort((a, b) => a - b);
    assert.deepEqual(ordenesAsignados, Array.from({ length: 16 }, (_, i) => i + 1));
  }
});

test('P2 — el contador cuenta zonas únicas y es global a las dos vistas', () => {
  const progreso = new ProgresoMuscular();

  progreso.activar(7);
  assert.equal(progreso.texto, '1/16');
  progreso.activar(7);
  progreso.activar(7);
  assert.equal(progreso.texto, '1/16', 'repetir la misma zona subió el contador');

  // Una zona de la espalda: el contador sigue siendo el mismo de la vista
  // frontal, no uno nuevo.
  progreso.girar();
  progreso.activar(9);
  assert.equal(progreso.texto, '2/16');
  progreso.girar();
  assert.equal(progreso.texto, '2/16', 'el contador cambió al girar');
  assert.equal(progreso.estaActivada(9), true, 'la zona posterior se perdió al volver de frente');
});

test('P3 — completa solo con las 16, y 16/16 sobrevive a ir y volver', () => {
  const progreso = new ProgresoMuscular();
  const orden = ZONAS.map((z) => z.numero);

  recorrer(progreso, orden.slice(0, 15));
  assert.equal(progreso.completa, false);
  assert.equal(progreso.restantes, 1);

  recorrer(progreso, orden.slice(15));
  assert.equal(progreso.completa, true);

  // Salir de la etapa y volver: el estado manda (ARQUITECTURA.md §1.5).
  const guardado = progreso.serializar();
  const alVolver = new ProgresoMuscular().restaurar(guardado);
  assert.equal(alVolver.completa, true);
  assert.equal(alVolver.texto, '16/16');
  assert.equal(alVolver.vista, guardado.vista);
});

test('P4 — reiniciar deja la etapa en 0/16, de frente y en el primer turno', () => {
  const progreso = new ProgresoMuscular();
  recorrer(progreso, ZONAS.map((z) => z.numero));
  progreso.reiniciar();

  assert.equal(progreso.cuenta, 0);
  assert.equal(progreso.texto, '0/16');
  assert.equal(progreso.completa, false);
  assert.equal(progreso.vista, 'frontal');
  assert.equal(progreso.turnos.indice, 0);
  assert.equal(progreso.turnos.esGrupal, false);
});

test('P5 — la instantánea conserva el orden de recuperación y el turno', () => {
  const progreso = new ProgresoMuscular();
  recorrer(progreso, [8, 9, 1, 13, 7]);
  progreso.turnos.retroceder();

  const guardado = progreso.serializar();
  assert.deepEqual(guardado.zonas, [8, 9, 1, 13, 7]);
  assert.equal(guardado.turno.indice, 4);

  const restaurado = new ProgresoMuscular().restaurar(guardado);
  assert.equal(restaurado.ordenDe(8), 1);
  assert.equal(restaurado.ordenDe(7), 5);
  assert.equal(restaurado.turnos.indice, 4);

  // Instantánea vieja, sin turno: se deduce del progreso, no se pierde.
  const sinTurno = new ProgresoMuscular().restaurar({ zonas: [1, 7, 8], vista: 'frontal' });
  assert.equal(sinTurno.turnos.indice, 3);

  // Instantánea con basura: se ignora lo que no es una zona.
  const sucia = new ProgresoMuscular().restaurar({ zonas: [1, 1, 99, 'siete', 8], vista: 'lateral' });
  assert.deepEqual(sucia.numeros, [1, 8]);
  assert.equal(sucia.vista, 'frontal');
});

// --- T · Turnos -----------------------------------------------------------

test('T1 — el turno rota un niño por zona y la 16.ª es del salón entero', () => {
  const progreso = new ProgresoMuscular({ totalExploradores: 15 });
  const orden = ZONAS.map((z) => z.numero);

  for (let i = 0; i < 15; i += 1) {
    assert.equal(progreso.turnos.esGrupal, false, `el turno ${i + 1} no debería ser grupal`);
    assert.equal(progreso.turnos.numero, i + 1);
    const motivo = progreso.evaluar(orden[i]);
    if (motivo === MOTIVOS.otraVista) progreso.girar();
    progreso.activar(orden[i]);
  }

  // Quince zonas recuperadas, quince exploradores: la que queda es de todos.
  assert.equal(progreso.cuenta, 15);
  assert.equal(progreso.restantes, 1);
  assert.equal(progreso.turnos.esGrupal, true);

  const ultima = ZONAS.map((z) => z.numero).find((n) => !progreso.estaActivada(n));
  assert.equal(progreso.esZonaGrupal(ultima), true, 'la última zona no quedó marcada como grupal');
  for (const numero of progreso.numeros) {
    assert.equal(progreso.esZonaGrupal(numero), false, `la zona ${numero} ya conseguida se marcó como grupal`);
  }
});

test('T2 — la ficha dice «Turno de [nombre]» y, en la última, «¡Todos juntos!»', () => {
  const nombres = exploradoresPorDefecto(15);

  const primero = etiquetaDeTurno({ indice: 0, total: 15, nombres });
  assert.equal(primero.rotulo, 'Turno de');
  assert.equal(primero.texto, 'Explorador 1');
  assert.equal(primero.modo, 'individual');

  const ultimo = etiquetaDeTurno({ indice: 14, total: 15, nombres });
  assert.equal(ultimo.texto, 'Explorador 15');

  const grupal = etiquetaDeTurno({ indice: 15, total: 15, nombres });
  assert.equal(grupal.texto, '¡Todos juntos!');
  assert.equal(grupal.modo, 'grupal');

  // Lista incompleta: cae a «Explorador N», nunca deja la ficha vacía.
  assert.equal(etiquetaDeTurno({ indice: 9, total: 15, nombres: [] }).texto, 'Explorador 10');
});

test('T3 — los marcadores de students.example.json se muestran como «Explorador N»', () => {
  const ejemplo = Array.from({ length: 15 }, (_, i) => ({
    id: `student-${i + 1}`,
    firstName: `NOMBRE_${i + 1}`
  }));

  assert.equal(usaNombresReales(ejemplo), false);
  assert.deepEqual(nombresDesde(ejemplo), exploradoresPorDefecto(15));

  // Variantes que también son marcadores, para que un archivo escrito a
  // mano no se cuele con «nombre 3» en pantalla.
  for (const crudo of ['NOMBRE_1', 'nombre_9', 'Nombre 4', 'NOMBRE-12', '', '   ', undefined]) {
    assert.equal(esMarcador(crudo), true, `"${crudo}" debería contar como marcador`);
  }

  // Un archivo real autorizado sí muestra los nombres, y uno mixto respeta
  // los que hay y rellena el resto.
  const reales = [{ firstName: 'Ana' }, { firstName: 'Luis' }];
  assert.equal(usaNombresReales(reales), true);
  assert.deepEqual(nombresDesde(reales), ['Ana', 'Luis']);
  assert.deepEqual(nombresDesde([{ firstName: 'Ana' }, { firstName: 'NOMBRE_2' }]), [
    'Ana',
    'Explorador 2'
  ]);
  // Formato mínimo: una lista de cadenas sueltas.
  assert.deepEqual(nombresDesde(['Ana', 'NOMBRE_2']), ['Ana', 'Explorador 2']);
});

test('T4 — T y Shift+T mueven el turno sin tocar el progreso', () => {
  const progreso = new ProgresoMuscular({ totalExploradores: 15 });
  progreso.activar(7);
  progreso.activar(8);
  const antes = progreso.serializar().zonas;

  progreso.turnos.avanzar();
  progreso.turnos.avanzar();
  assert.equal(progreso.turnos.numero, 5);
  progreso.turnos.retroceder();
  assert.equal(progreso.turnos.numero, 4);

  assert.deepEqual(progreso.serializar().zonas, antes, 'mover el turno cambió el progreso');
  assert.equal(progreso.cuenta, 2);
});

test('T5 — el turno no se sale de la lista por ninguno de los dos extremos', () => {
  const turnos = new Turnos({ total: 15 });

  for (let i = 0; i < 40; i += 1) turnos.retroceder();
  assert.equal(turnos.indice, 0);
  assert.equal(turnos.numero, 1);

  for (let i = 0; i < 40; i += 1) turnos.avanzar();
  assert.equal(turnos.indice, 15, 'el turno grupal es el último, no hay uno más');
  assert.equal(turnos.esGrupal, true);
  assert.equal(turnos.numero, 15, 'el turno grupal no debe mostrarse como «16 de 15»');
});

test('T6 — cambiar el número de exploradores conserva el turno en curso', () => {
  // La ficha arranca con 15 por defecto y students.json puede traer otra
  // cantidad: el turno en curso tiene que sobrevivir a esa corrección.
  const progreso = new ProgresoMuscular();
  assert.equal(progreso.turnos.total, 15);

  progreso.turnos.irA(6);
  progreso.turnos.setTotal(12);
  assert.equal(progreso.turnos.indice, 6);
  assert.equal(progreso.turnos.total, 12);

  // Con menos niños que zonas, el turno grupal llega antes y la marca de
  // «¡Todos juntos!» cubre todas las zonas que queden.
  progreso.turnos.irA(12);
  assert.equal(progreso.turnos.esGrupal, true);
  assert.equal(progreso.esZonaGrupal(1), true);

  // Y nunca queda apuntando fuera de la lista al encogerla.
  progreso.turnos.setTotal(3);
  assert.equal(progreso.turnos.indice, 3);
  assert.equal(progreso.turnos.esGrupal, true);
});
