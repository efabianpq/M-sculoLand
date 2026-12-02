// Pruebas automáticas del circuito de movimiento (tarea P10). Se ejecutan
// con `npm run pruebas` y corresponden a los casos R1–R5, C1–C9 y G1–G2 de
// docs/test-plan.md.
//
// Prueban el ESTADO y los DATOS, no el dibujo: `ChallengeRunner`,
// `Perspectiva`, `movementChallenges.js` y `guion.js` no importan Phaser, así
// que corren en Node, sin navegador, en milisegundos y sin instalar nada (el
// proyecto no tiene Playwright y no se va a añadir: la regla de CLAUDE.md es
// que esto funcione offline en un equipo del colegio). Lo visual —que el
// obstáculo se acerque sin tirones, que las zonas se iluminen con suavidad,
// que no haya parpadeos— se verifica en Chrome con el recorrido manual que
// acompaña a cada caso en el plan de pruebas.
import test from 'node:test';
import assert from 'node:assert/strict';

import ChallengeRunner from '../../src/app/ChallengeRunner.js';
import { lineasDePista, proyectarAvance } from '../../src/app/Perspectiva.js';
import { ANIMACIONES } from '../../src/data/maxAnimaciones.js';
import { GUION, frasesDeReto } from '../../src/data/guion.js';
import {
  CIERRE_SEG,
  DISPOSICION,
  DURACION_OBJETIVO_SEG,
  DURACION_TOTAL_SEG,
  EXTENSION_SEG,
  FASES,
  PASOS_DE_ENERGIA,
  RETOS,
  TOTAL_RETOS,
  VISTA_CIRCUITO,
  duracionDeReto
} from '../../src/data/movementChallenges.js';
import { zonaEspejoDe, zonaPorId } from '../../src/data/muscles.js';

const PASO_MS = 100;

// Recorre el circuito completo a ritmo normal y devuelve la bitácora de
// fases, el tiempo total y la serie de valores de energía, para poder
// afirmar sobre ella.
function recorrer({ runner = new ChallengeRunner(), limiteSeg = 3600 } = {}) {
  const bitacora = [];
  const energias = [];
  runner.alCambiarFase = (info) => {
    bitacora.push({
      fase: info.fase,
      reto: info.reto?.id ?? null,
      ronda: info.ronda,
      energia: info.energia
    });
  };
  runner.iniciar();

  let transcurridoMs = 0;
  while (!runner.completa && transcurridoMs < limiteSeg * 1000) {
    runner.tic(PASO_MS);
    transcurridoMs += PASO_MS;
    energias.push(runner.energia);
  }

  return { runner, bitacora, energias, totalSeg: transcurridoMs / 1000 };
}

function esMonotona(serie) {
  return serie.every((valor, indice) => indice === 0 || valor >= serie[indice - 1] - 1e-9);
}

// --- R — Los datos de los cinco retos ------------------------------------

test('R1 — cada reto tiene instrucción, tiempo, respuesta y alternativa de bajo impacto', () => {
  assert.equal(TOTAL_RETOS, 5);

  for (const reto of RETOS) {
    // Voz: la instrucción que oyen los niños y la respuesta de Max.
    const instruccion = frasesDeReto(reto.id, 'instruccion');
    const respuesta = frasesDeReto(reto.id, 'respuesta');
    assert.ok(instruccion?.length >= 2, `${reto.id}: necesita 2 variantes de instrucción`);
    assert.ok(respuesta?.length >= 2, `${reto.id}: necesita 2 variantes de respuesta`);

    // Tiempo: las cuatro fases declaradas y mayores que cero.
    for (const clave of ['presentacionSeg', 'movimientoSeg', 'respuestaSeg', 'respiracionSeg']) {
      assert.ok(reto.fases[clave] > 0, `${reto.id}: falta ${clave}`);
    }
    assert.ok(reto.rondas >= 1, `${reto.id}: necesita al menos una ronda`);

    // Respuesta visual: la animación de Max y el obstáculo que supera.
    assert.ok(reto.respuesta?.animacion, `${reto.id}: falta la animación de respuesta`);
    assert.ok(reto.demostracion?.animacion, `${reto.id}: falta la animación de demostración`);
    assert.ok(reto.obstaculo?.forma, `${reto.id}: falta el obstáculo`);

    // Alternativa segura, visible para el facilitador (ESPECIFICACION.md §6.1).
    assert.ok(
      reto.alternativaBajoImpacto && reto.alternativaBajoImpacto.trim().length > 0,
      `${reto.id}: falta la alternativa de bajo impacto`
    );
    assert.ok(reto.accionNinos && reto.accionNinos.trim().length > 0);
  }
});

test('R2 — el circuito completo dura dentro de la ventana declarada (2,5 a 5 minutos)', () => {
  const suma = RETOS.reduce((total, reto) => total + duracionDeReto(reto), 0) + CIERRE_SEG;
  assert.equal(DURACION_TOTAL_SEG, suma);
  assert.ok(
    DURACION_TOTAL_SEG >= DURACION_OBJETIVO_SEG.minimo,
    `el circuito dura ${DURACION_TOTAL_SEG} s, menos de ${DURACION_OBJETIVO_SEG.minimo}`
  );
  assert.ok(
    DURACION_TOTAL_SEG <= DURACION_OBJETIVO_SEG.maximo,
    `el circuito dura ${DURACION_TOTAL_SEG} s, más de ${DURACION_OBJETIVO_SEG.maximo}`
  );
  // Y queda margen para que el facilitador extienda un par de retos sin
  // pasarse del máximo.
  assert.ok(DURACION_TOTAL_SEG + 2 * EXTENSION_SEG <= DURACION_OBJETIVO_SEG.maximo);
});

test('R3 — las zonas iluminadas se pueden dibujar de frente sin cambiar de lado', () => {
  for (const reto of RETOS) {
    assert.ok(reto.zonasIluminadas.length > 0, `${reto.id}: no ilumina ninguna zona`);

    for (const id of reto.zonasIluminadas) {
      const zona = zonaPorId(id);
      assert.ok(zona, `${reto.id}: la zona ${id} no existe`);
      if (zona.vista === VISTA_CIRCUITO) continue;

      // Una zona posterior solo es legítima de frente si viene con su
      // espejo: el par es simétrico respecto al eje, así que la unión cae
      // sobre las dos extremidades correctas (ARQUITECTURA.md §4.2).
      const espejo = zonaEspejoDe(id);
      assert.ok(espejo, `${reto.id}: ${id} es posterior y no tiene zona espejo`);
      assert.ok(
        reto.zonasIluminadas.includes(espejo.id),
        `${reto.id}: ${id} es posterior y su espejo ${espejo.id} no está en la lista`
      );
    }
  }
});

test('R4 — todos los ids de audio del circuito existen en guion.js y no se repiten', () => {
  const vistos = new Set();
  for (const reto of RETOS) {
    const declarados = [
      ...(reto.audioInstruccion || []),
      ...(reto.audioMusculos || []),
      ...(reto.audioRespuesta || [])
    ];
    const enGuion = [
      ...(frasesDeReto(reto.id, 'instruccion') || []),
      ...(frasesDeReto(reto.id, 'musculos') || []),
      ...(frasesDeReto(reto.id, 'respuesta') || [])
    ].map((frase) => frase.id);

    for (const id of declarados) {
      assert.ok(enGuion.includes(id), `${reto.id}: el audio ${id} no está en guion.js`);
      assert.ok(!vistos.has(id), `id de audio repetido: ${id}`);
      vistos.add(id);
    }
  }

  // La pausa para respirar y el cierre también tienen voz.
  assert.ok(GUION.movement.respiracion?.length >= 2);
  assert.ok(GUION.movement.cierre?.length >= 2);
});

test('R5 — toda animación declarada existe y los pasos solo usan lados de pantalla', () => {
  for (const reto of RETOS) {
    for (const nombre of [reto.demostracion.animacion, reto.respuesta.animacion]) {
      assert.ok(ANIMACIONES.musculoso[nombre], `${reto.id}: la animación ${nombre} no existe`);
    }
    for (const paso of reto.pasos || []) {
      assert.ok(
        ['derecha', 'izquierda'].includes(paso.ladoPantalla),
        `${reto.id}: ladoPantalla inválido (${paso.ladoPantalla})`
      );
      assert.ok(ANIMACIONES.musculoso[paso.animacion], `${reto.id}: la animación ${paso.animacion} no existe`);
      assert.match(paso.colorHuella, /^#[0-9A-Fa-f]{6}$/);
    }
    // El reto de pasos laterales tiene una ronda por paso: así Max se mueve
    // a los dos lados y ninguna ronda se queda sin huella.
    if (reto.pasos) assert.equal(reto.rondas, reto.pasos.length);
  }
});

// --- C — El motor del circuito -------------------------------------------

test('C1 — cada reto recorre presentación, movimiento, respuesta y respiración', () => {
  const { bitacora } = recorrer();

  for (const reto of RETOS) {
    const fases = bitacora.filter((paso) => paso.reto === reto.id && paso.fase !== FASES.cierre);
    const esperadas = [
      FASES.presentacion,
      ...Array.from({ length: reto.rondas }, () => [FASES.movimiento, FASES.respuesta]).flat(),
      FASES.respiracion
    ];
    assert.deepEqual(
      fases.map((paso) => paso.fase),
      esperadas,
      `${reto.id}: la secuencia de fases no es la esperada`
    );
  }

  // El circuito acaba en la celebración, una sola vez.
  assert.equal(bitacora.filter((paso) => paso.fase === FASES.cierre).length, 1);
  assert.equal(bitacora.at(-1).fase, FASES.cierre);
});

test('C2 — el recorrido real tarda lo que dicen los datos y acaba completo', () => {
  const { runner, totalSeg } = recorrer();

  assert.ok(runner.completa);
  assert.equal(runner.completados.length, TOTAL_RETOS);
  assert.equal(runner.energia, 1);
  // Se avanza en pasos de 100 ms, así que el total cae dentro de un paso.
  assert.ok(
    Math.abs(totalSeg - DURACION_TOTAL_SEG) <= PASO_MS / 1000,
    `tardó ${totalSeg} s y los datos dicen ${DURACION_TOTAL_SEG} s`
  );
});

test('C3 — la energía del equipo solo sube, nunca baja', () => {
  const { energias, bitacora } = recorrer();

  assert.ok(esMonotona(energias), 'la energía bajó en algún momento del circuito');
  assert.ok(esMonotona(bitacora.map((paso) => paso.energia)));
  assert.equal(energias.at(-1), 1);
  // Sube una vez por ronda: diez tramos en los cinco retos.
  assert.equal(PASOS_DE_ENERGIA, RETOS.reduce((suma, reto) => suma + reto.rondas, 0));
});

test('C4 — saltar un reto no penaliza: la energía no baja y el circuito acaba lleno', () => {
  const runner = new ChallengeRunner();
  runner.iniciar();

  const energias = [runner.energia];
  for (let i = 0; i < TOTAL_RETOS; i += 1) {
    runner.saltarReto();
    energias.push(runner.energia);
  }

  assert.ok(esMonotona(energias));
  assert.equal(runner.completados.length, TOTAL_RETOS);
  assert.equal(runner.energia, 1);
  assert.equal(runner.fase, FASES.cierre);

  // Saltar desde la celebración termina la etapa, no da la vuelta al circuito.
  runner.saltarReto();
  assert.ok(runner.completa);
  assert.equal(runner.energia, 1);
});

test('C5 — extender alarga el tiempo de moverse y de respirar, y nada más', () => {
  const runner = new ChallengeRunner();
  runner.iniciar();

  // En la presentación no hay nada que extender: el adulto no puede alargar
  // una instrucción que ya se está diciendo.
  assert.equal(runner.fase, FASES.presentacion);
  assert.equal(runner.extender(EXTENSION_SEG), false);

  runner.siguienteFase();
  assert.equal(runner.fase, FASES.movimiento);
  const antes = runner.duracionFaseMs;
  assert.equal(runner.extender(EXTENSION_SEG), true);
  assert.equal(runner.duracionFaseMs, antes + EXTENSION_SEG * 1000);
  // Extender nunca acorta, ni con un número negativo.
  runner.extender(-60);
  assert.equal(runner.duracionFaseMs, antes + EXTENSION_SEG * 1000);

  // Y el tiempo extra se consume de verdad antes de cambiar de fase.
  runner.tic(antes);
  assert.equal(runner.fase, FASES.movimiento);
  runner.tic(EXTENSION_SEG * 1000);
  assert.equal(runner.fase, FASES.respuesta);
});

test('C6 — entre dos retos siempre hay una pausa para respirar', () => {
  const { bitacora } = recorrer();
  const cambios = bitacora.filter((paso) =>
    [FASES.presentacion, FASES.respiracion, FASES.cierre].includes(paso.fase)
  );

  // El patrón es: presentación, respiración, presentación, respiración, …
  // y acaba en respiración + celebración. Ninguna presentación sigue a otra.
  for (let i = 0; i < cambios.length - 1; i += 1) {
    if (cambios[i].fase === FASES.presentacion) {
      assert.equal(cambios[i + 1].fase, FASES.respiracion, 'un reto empezó sin pausa previa');
    }
  }
  assert.equal(cambios.filter((paso) => paso.fase === FASES.respiracion).length, TOTAL_RETOS);
});

test('C7 — la instantánea conserva energía y retos, y vuelve al inicio del reto', () => {
  const runner = new ChallengeRunner();
  runner.iniciar();
  runner.saltarReto();
  runner.saltarReto();
  runner.siguienteFase();

  const instantanea = runner.serializar();
  assert.equal(instantanea.indice, 2);
  assert.equal(instantanea.completados.length, 2);

  const vuelta = new ChallengeRunner().restaurar(instantanea);
  assert.equal(vuelta.indice, 2);
  assert.deepEqual(vuelta.completados, instantanea.completados);
  assert.equal(vuelta.energia, instantanea.energia);
  // Vuelve al principio del reto: nadie se queda moviéndose sin haber oído
  // la instrucción.
  assert.equal(vuelta.fase, FASES.presentacion);
  assert.equal(vuelta.ronda, 1);

  // Datos a medias o inválidos no rompen nada ni bajan la energía.
  const tolerante = new ChallengeRunner().restaurar({
    indice: 99,
    completados: ['no_existe', RETOS[0].id],
    energia: -3
  });
  assert.equal(tolerante.indice, TOTAL_RETOS - 1);
  assert.deepEqual(tolerante.completados, [RETOS[0].id]);
  assert.equal(tolerante.energia, 1 / TOTAL_RETOS);
  assert.equal(new ChallengeRunner().restaurar({}).indice, 0);
});

test('C8 — reiniciar el circuito vuelve al primer reto y a cero de energía', () => {
  const runner = new ChallengeRunner();
  runner.iniciar();
  runner.saltarReto();
  runner.saltarReto();
  assert.ok(runner.energia > 0);

  runner.reiniciar();
  assert.equal(runner.indice, 0);
  assert.equal(runner.ronda, 1);
  assert.equal(runner.fase, FASES.presentacion);
  assert.equal(runner.energia, 0);
  assert.deepEqual(runner.completados, []);
  assert.equal(runner.completa, false);
});

test('C9 — un tic enorme cruza varias fases sin perderse ningún aviso', () => {
  const aviso = [];
  const runner = new ChallengeRunner({ alCambiarFase: (info) => aviso.push(info.fase) });
  runner.iniciar();

  // Un minuto de golpe (la pestaña volvió del fondo): la secuencia tiene que
  // seguir siendo la misma, sin saltarse fases.
  runner.tic(60_000);
  assert.ok(aviso.length > 1);
  assert.deepEqual(
    aviso.slice(0, 4),
    [FASES.presentacion, FASES.movimiento, FASES.respuesta, FASES.movimiento]
  );
  assert.ok(runner.energia > 0);
  assert.ok(esMonotona([0, runner.energia]));
});

// --- G — La perspectiva de la pista --------------------------------------

test('G1 — el obstáculo crece y baja sin saltos del punto de fuga a los pies de Max', () => {
  const escenario = DISPOSICION.escenario;
  const lejos = proyectarAvance(0, escenario);
  const cerca = proyectarAvance(1, escenario);

  assert.equal(lejos.x, escenario.fugaX);
  assert.equal(lejos.escala, escenario.escalaLejos);
  assert.ok(lejos.y > escenario.horizonteY, 'un objeto lejano se apoya bajo el horizonte');

  // Llega exactamente a donde está Max: su posición es la que define el
  // final del carril, no un número escrito a mano.
  assert.equal(Math.round(cerca.x), DISPOSICION.max.origen.x);
  assert.equal(cerca.y, DISPOSICION.max.origen.y);
  assert.equal(cerca.escala, 1);

  // Monótono en las tres magnitudes: ni un retroceso, ni un tirón.
  let anterior = lejos;
  for (let p = 0.05; p <= 1.0001; p += 0.05) {
    const punto = proyectarAvance(p, escenario);
    assert.ok(punto.escala > anterior.escala, `la escala no crece en ${p}`);
    assert.ok(punto.y > anterior.y, `la altura no baja en ${p}`);
    assert.ok(punto.x < anterior.x, `el carril no converge en ${p}`);
    anterior = punto;
  }

  // Pasar de largo sigue siendo válido: más grande y más abajo de la pantalla.
  const salida = proyectarAvance(escenario.avanceSalida, escenario);
  assert.ok(salida.escala > 1 && salida.y > escenario.limiteY);
});

test('G2 — las líneas de la pista salen del punto de fuga y llegan al borde', () => {
  const escenario = DISPOSICION.escenario;
  const lineas = lineasDePista(escenario);

  assert.equal(lineas.length, escenario.lineas);
  for (const linea of lineas) {
    assert.equal(linea.desde.x, escenario.fugaX);
    assert.equal(linea.desde.y, escenario.horizonteY);
    assert.equal(linea.hasta.y, escenario.limiteY);
  }
  // Van de izquierda a derecha, sin cruzarse.
  const xs = lineas.map((linea) => linea.hasta.x);
  assert.ok(xs.every((x, i) => i === 0 || x > xs[i - 1]));

  // Y la pista está centrada en Max a SU profundidad: la línea del medio le
  // pasa justo por los pies. (En el borde inferior de la pantalla el centro
  // ya no es su x, y eso es correcto: el carril sigue convergiendo hacia el
  // punto de fuga, que está a un lado.)
  const medio = proyectarAvance(1, escenario, { desvioPx: 0 });
  assert.equal(Math.round(medio.x), DISPOSICION.max.origen.x);
  const izquierda = proyectarAvance(1, escenario, { desvioPx: -escenario.anchoPistaPx / 2 });
  const derecha = proyectarAvance(1, escenario, { desvioPx: escenario.anchoPistaPx / 2 });
  assert.equal(Math.round((izquierda.x + derecha.x) / 2), DISPOSICION.max.origen.x);
});
