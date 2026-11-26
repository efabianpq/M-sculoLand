// Validador de los datos de contenido (PLAN_CONSTRUCCION.md, tarea P6).
// Revisa src/data/muscles.js, movementChallenges.js, foodItems.js y
// guion.js. Sale con código distinto de cero si hay algún error.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const DATA_DIR = path.join(RAIZ, 'src', 'data');

const errores = [];
const avisos = [];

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

  // --- Alternativa de bajo impacto en cada reto (movementChallenges.js) --
  const { RETOS, TOTAL_RETOS } = await cargar('movementChallenges.js');
  if (TOTAL_RETOS !== 5) {
    error(`movementChallenges.js — se esperaban 5 retos, hay ${TOTAL_RETOS}`);
  }
  for (const reto of RETOS) {
    if (!reto.alternativaBajoImpacto || typeof reto.alternativaBajoImpacto !== 'string' || reto.alternativaBajoImpacto.trim() === '') {
      error(`movementChallenges.js — el reto "${reto.id}" no tiene alternativaBajoImpacto`);
    }
    if (!Array.isArray(reto.zonasIluminadas) || reto.zonasIluminadas.length === 0) {
      aviso(`movementChallenges.js — el reto "${reto.id}" no declara zonasIluminadas`);
    } else {
      for (const idZona of reto.zonasIluminadas) {
        if (!idsZona.has(idZona)) {
          error(`movementChallenges.js — el reto "${reto.id}" ilumina una zona inexistente: ${idZona}`);
        }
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
    for (const idAudio of [...(reto.audioInstruccion || []), ...(reto.audioRespuesta || [])]) {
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
  console.log(`Retos de movimiento: ${RETOS.length}`);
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
