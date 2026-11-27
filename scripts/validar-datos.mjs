// Validador de los datos de contenido (PLAN_CONSTRUCCION.md, tarea P6).
// Revisa src/data/muscles.js, movementChallenges.js, foodItems.js y
// guion.js. Sale con código distinto de cero si hay algún error.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const DATA_DIR = path.join(RAIZ, 'src', 'data');

const errores = [];
const avisos = [];

// Caracteres que caben en las dos líneas de la tarjeta del facilitador del
// circuito (560 px de ancho, texto de 40 px): ver `DISPOSICION.facilitador`
// en src/data/movementChallenges.js.
const LIMITE_TARJETA = 46;

function error(mensaje) {
  errores.push(mensaje);
}
function aviso(mensaje) {
  avisos.push(mensaje);
}

async function cargar(nombreArchivo) {
  const ruta = path.join(DATA_DIR, nombreArchivo);
  return import(`${pathToFileURL(ruta).href}?t=${Date.now()}`);
}

// Cuenta palabras como lo oiría un niño: cada grupo separado por espacios,
// incluidas las que llevan signos de puntuación pegados.
function contarPalabras(texto) {
  return texto.trim().split(/\s+/).filter(Boolean).length;
}

// Recorre cualquier estructura de GUION y recoge todos los {id, texto}
// encontrados, sin importar cuántos niveles de anidación tenga.
function recolectarFrases(nodo, frases = []) {
  if (Array.isArray(nodo)) {
    for (const elemento of nodo) {
      if (elemento && typeof elemento === 'object' && 'id' in elemento && 'texto' in elemento) {
        frases.push(elemento);
      } else {
        recolectarFrases(elemento, frases);
      }
    }
  } else if (nodo && typeof nodo === 'object') {
    for (const valor of Object.values(nodo)) {
      recolectarFrases(valor, frases);
    }
  }
  return frases;
}

async function main() {
  // --- 16 zonas únicas (src/data/muscles.js) ----------------------------
  const { ZONAS, TOTAL_ZONAS } = await cargar('muscles.js');
  if (TOTAL_ZONAS !== 16) {
    error(`muscles.js — se esperaban 16 zonas, hay ${TOTAL_ZONAS}`);
  }
  const numerosZona = new Set();
  const idsZona = new Set();
  for (const zona of ZONAS) {
    if (numerosZona.has(zona.numero)) error(`muscles.js — número de zona duplicado: ${zona.numero}`);
    numerosZona.add(zona.numero);
    if (idsZona.has(zona.id)) error(`muscles.js — id de zona duplicado: ${zona.id}`);
    idsZona.add(zona.id);
  }
  const numerosEsperados = new Set(Array.from({ length: 16 }, (_, i) => i + 1));
  for (const numero of numerosEsperados) {
    if (!numerosZona.has(numero)) error(`muscles.js — falta la zona número ${numero}`);
  }

  // --- Circuito de movimiento (movementChallenges.js) --------------------
  const {
    RETOS,
    TOTAL_RETOS,
    DURACION_TOTAL_SEG,
    DURACION_OBJETIVO_SEG,
    VISTA_CIRCUITO
  } = await cargar('movementChallenges.js');
  const { zonaEspejoDe, zonaPorId } = await cargar('muscles.js');
  const { ANIMACIONES } = await cargar('maxAnimaciones.js');
  const ACCIONES_MAX = ANIMACIONES.musculoso;

  if (TOTAL_RETOS !== 5) {
    error(`movementChallenges.js — se esperaban 5 retos, hay ${TOTAL_RETOS}`);
  }

  // La etapa tiene que caber en los 7-9 minutos de la especificación (§2).
  // Es el número que más fácil se descuadra al ajustar un tiempo, así que
  // falla la validación en vez de alargar la actividad en silencio.
  if (DURACION_TOTAL_SEG < DURACION_OBJETIVO_SEG.minimo || DURACION_TOTAL_SEG > DURACION_OBJETIVO_SEG.maximo) {
    error(
      `movementChallenges.js — el circuito dura ${DURACION_TOTAL_SEG} s y la especificación pide entre ${DURACION_OBJETIVO_SEG.minimo} y ${DURACION_OBJETIVO_SEG.maximo} s`
    );
  }

  for (const reto of RETOS) {
    if (!reto.alternativaBajoImpacto || typeof reto.alternativaBajoImpacto !== 'string' || reto.alternativaBajoImpacto.trim() === '') {
      error(`movementChallenges.js — el reto "${reto.id}" no tiene alternativaBajoImpacto`);
    }
    if (!reto.accionNinos || reto.accionNinos.trim() === '') {
      error(`movementChallenges.js — el reto "${reto.id}" no dice qué hacen los niños`);
    }

    // Los dos textos de la tarjeta del facilitador tienen dos líneas de
    // alto. Una tercera se saldría de la tarjeta y caería justo debajo de
    // la franja del subtítulo grande, que es donde el adulto no la lee.
    for (const [clave, limite] of [['accionNinos', LIMITE_TARJETA], ['alternativaBajoImpacto', LIMITE_TARJETA]]) {
      const texto = reto[clave] || '';
      if (texto.length > limite) {
        error(
          `movementChallenges.js — "${reto.id}.${clave}" tiene ${texto.length} caracteres (máximo ${limite}): no cabe en las dos líneas de la tarjeta del facilitador`
        );
      }
    }

    // Las cuatro fases con tiempo: sin una de ellas, el reto se queda sin
    // instrucción, sin tiempo para moverse, sin respuesta o sin pausa.
    for (const clave of ['presentacionSeg', 'movimientoSeg', 'respuestaSeg', 'respiracionSeg']) {
      if (!(reto.fases?.[clave] > 0)) {
        error(`movementChallenges.js — el reto "${reto.id}" no declara ${clave}`);
      }
    }

    // Respuesta visual de Max y obstáculo que supera.
    for (const nombre of [reto.demostracion?.animacion, reto.respuesta?.animacion]) {
      if (!nombre) {
        error(`movementChallenges.js — el reto "${reto.id}" no declara animación de demostración o de respuesta`);
      } else if (!ACCIONES_MAX[nombre]) {
        error(`movementChallenges.js — el reto "${reto.id}" usa la animación "${nombre}", que Max no sabe hacer de musculoso (maxAnimaciones.js)`);
      }
    }
    if (!reto.obstaculo?.forma) {
      error(`movementChallenges.js — el reto "${reto.id}" no declara obstáculo`);
    }

    // Lateralidad (ARQUITECTURA.md §4.2, decisión D10): los pasos del
    // circuito se expresan en lados de PANTALLA, nunca en lados de Max.
    for (const paso of reto.pasos || []) {
      if (!['derecha', 'izquierda'].includes(paso.ladoPantalla)) {
        error(`movementChallenges.js — el reto "${reto.id}" declara un ladoPantalla inválido: ${paso.ladoPantalla}`);
      }
      if (paso.lado) {
        error(`movementChallenges.js — el reto "${reto.id}" usa "lado" (anatómico) donde va "ladoPantalla" (§4.2)`);
      }
      if (!ACCIONES_MAX[paso.animacion]) {
        error(`movementChallenges.js — el paso de "${reto.id}" usa la animación "${paso.animacion}", que no existe`);
      }
    }

    if (!Array.isArray(reto.zonasIluminadas) || reto.zonasIluminadas.length === 0) {
      aviso(`movementChallenges.js — el reto "${reto.id}" no declara zonasIluminadas`);
      continue;
    }

    for (const idZona of reto.zonasIluminadas) {
      if (!idsZona.has(idZona)) {
        error(`movementChallenges.js — el reto "${reto.id}" ilumina una zona inexistente: ${idZona}`);
        continue;
      }
      const zona = zonaPorId(idZona);
      if (zona.vista === VISTA_CIRCUITO) continue;

      // El circuito es frontal. Una zona de la vista posterior solo se puede
      // iluminar aquí si su zona ESPEJO también se ilumina: el par es
      // simétrico respecto al eje, así que la unión de los dos overlays cae
      // sobre las dos extremidades correctas. Suelta, quedaría en el lado
      // equivocado del cuerpo (§4.2, la trampa de izquierda y derecha).
      const espejo = zonaEspejoDe(idZona);
      if (!espejo) {
        error(
          `movementChallenges.js — el reto "${reto.id}" ilumina "${idZona}", que es de la vista ${zona.vista} y no tiene zona espejo: de frente se dibujaría sobre el cuerpo equivocado (§4.2)`
        );
      } else if (!reto.zonasIluminadas.includes(espejo.id)) {
        error(
          `movementChallenges.js — el reto "${reto.id}" ilumina "${idZona}" sin su espejo "${espejo.id}": el par tiene que ir completo para que quede en el lado correcto (§4.2)`
        );
      }
    }
  }

  // --- foodItems.js: grupos bien formados ---------------------------------
  const { GRUPOS, TOTAL_GRUPOS } = await cargar('foodItems.js');
  if (TOTAL_GRUPOS !== 5) {
    aviso(`foodItems.js — se esperaban 5 grupos (frutas, verduras, proteína, lácteos, golosinas), hay ${TOTAL_GRUPOS}`);
  }
  for (const grupo of GRUPOS) {
    if (!Array.isArray(grupo.ejemplos) || grupo.ejemplos.length === 0) {
      error(`foodItems.js — el grupo "${grupo.id}" no tiene ejemplos`);
    }
  }

  // --- guion.js: ids de audio sin duplicados, máximo 12 palabras ---------
  const { GUION } = await cargar('guion.js');
  const frases = recolectarFrases(GUION);
  if (frases.length === 0) {
    error('guion.js — no se encontró ninguna frase con {id, texto}');
  }
  const idsAudioVistos = new Map();
  for (const frase of frases) {
    if (idsAudioVistos.has(frase.id)) {
      error(`guion.js — id de audio duplicado: ${frase.id}`);
    }
    idsAudioVistos.set(frase.id, (idsAudioVistos.get(frase.id) || 0) + 1);

    const numeroPalabras = contarPalabras(frase.texto);
    if (numeroPalabras > 12) {
      error(`guion.js — "${frase.id}" tiene ${numeroPalabras} palabras (máximo 12): "${frase.texto}"`);
    }
  }

  // Todo audio referenciado desde muscles.js y movementChallenges.js debe
  // existir en guion.js (evita un id "fantasma" que nunca suena).
  for (const zona of ZONAS) {
    for (const idAudio of zona.audio || []) {
      if (!idsAudioVistos.has(idAudio)) {
        aviso(`muscles.js — la zona "${zona.id}" referencia el audio "${idAudio}", que no existe todavía en guion.js`);
      }
    }
  }
  for (const reto of RETOS) {
    for (const idAudio of [
      ...(reto.audioInstruccion || []),
      ...(reto.audioMusculos || []),
      ...(reto.audioRespuesta || [])
    ]) {
      if (!idsAudioVistos.has(idAudio)) {
        aviso(`movementChallenges.js — el reto "${reto.id}" referencia el audio "${idAudio}", que no existe todavía en guion.js`);
      }
    }
  }
  for (const grupo of GRUPOS) {
    for (const idAudio of grupo.audioReaccion || []) {
      if (!idsAudioVistos.has(idAudio)) {
        aviso(`foodItems.js — el grupo "${grupo.id}" referencia el audio "${idAudio}", que no existe todavía en guion.js`);
      }
    }
  }

  // --- Reporte -----------------------------------------------------------
  console.log('\n=== datos:validar — reporte ===');
  console.log(`Zonas musculares: ${ZONAS.length}`);
  console.log(`Retos de movimiento: ${RETOS.length} (${DURACION_TOTAL_SEG} s = ${Math.floor(DURACION_TOTAL_SEG / 60)}:${String(DURACION_TOTAL_SEG % 60).padStart(2, '0')} a ritmo normal)`);
  console.log(`Grupos de alimentos: ${GRUPOS.length}`);
  console.log(`Frases de Max: ${frases.length}`);

  if (avisos.length > 0) {
    console.log(`\n--- Avisos (${avisos.length}) ---`);
    avisos.forEach((a) => console.log(`⚠ ${a}`));
  }

  if (errores.length > 0) {
    console.log(`\n--- Errores (${errores.length}) ---`);
    errores.forEach((e) => console.log(`✘ ${e}`));
    console.log('\ndatos:validar — FALLÓ');
    process.exitCode = 1;
    return;
  }

  console.log('\ndatos:validar — OK');
}

main().catch((error_) => {
  console.error('datos:validar — error inesperado:', error_);
  process.exitCode = 1;
});
