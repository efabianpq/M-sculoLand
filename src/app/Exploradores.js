import { TOTAL_POR_DEFECTO } from './Turnos.js';

// Nombres de los exploradores para la ficha de turno (ARQUITECTURA.md D4 y
// §2.2; CLAUDE.md: «students.json solo con marcadores y fuera de git»).
//
// Reglas que este módulo hace cumplir, y que son de privacidad, no de
// estilo:
//
// 1. El archivo real `config/students.json` NO está en el repositorio. Si no
//    existe se usa `config/students.example.json`, que solo trae marcadores
//    NOMBRE_1…NOMBRE_15, y si tampoco existe se generan quince
//    «Explorador N».
// 2. Un marcador NUNCA se muestra tal cual: NOMBRE_7 se pinta como
//    «Explorador 7». La actividad funciona igual el día del ensayo, sin que
//    nadie tenga que inventar nombres.
// 3. Ningún nombre se escribe en consola, ni se guarda, ni se envía a ningún
//    sitio. De aquí solo sale texto para pintar en pantalla.

const RUTA_REAL = 'config/students.json';
const RUTA_EJEMPLO = 'config/students.example.json';

// Los marcadores del ejemplo (y cualquier variante razonable de ellos:
// mayúsculas, minúsculas, con espacios alrededor).
const MARCADOR = /^nombre[_\s-]?\d+$/i;

export function esMarcador(nombre) {
  return typeof nombre !== 'string' || nombre.trim() === '' || MARCADOR.test(nombre.trim());
}

export function etiquetaPorDefecto(indice) {
  return `Explorador ${indice + 1}`;
}

// Lista cruda de students.json -> lista de etiquetas listas para pintar.
// Acepta tanto `{ firstName }` como una cadena suelta, por si el colegio
// entrega el archivo en el formato más simple posible.
export function nombresDesde(lista) {
  if (!Array.isArray(lista) || lista.length === 0) return [];
  return lista.map((entrada, indice) => {
    const crudo = typeof entrada === 'string' ? entrada : entrada?.firstName ?? entrada?.nombre;
    return esMarcador(crudo) ? etiquetaPorDefecto(indice) : String(crudo).trim();
  });
}

export function exploradoresPorDefecto(total = TOTAL_POR_DEFECTO) {
  return Array.from({ length: total }, (_, indice) => etiquetaPorDefecto(indice));
}

// ¿La lista trae nombres de verdad o son todos marcadores? Lo usa el chequeo
// previo para avisarle al adulto, sin decir cuáles.
export function usaNombresReales(lista) {
  if (!Array.isArray(lista)) return false;
  return lista.some((entrada) => !esMarcador(typeof entrada === 'string' ? entrada : entrada?.firstName));
}

// Texto de la ficha de turno. `nombres` puede venir incompleta: si falta el
// del turno en curso, se cae a «Explorador N» en vez de dejar un hueco.
export function etiquetaDeTurno({ indice, total, nombres = [] }) {
  if (indice >= total) {
    return { texto: '¡Todos juntos!', rotulo: 'Esta zona la elegimos', modo: 'grupal' };
  }
  const nombre = nombres[indice] || etiquetaPorDefecto(indice);
  return { texto: nombre, rotulo: 'Turno de', modo: 'individual' };
}

let cache = null;

// Carga única por sesión. Solo rutas relativas al propio servidor local: no
// hay ni puede haber una petición a internet (CLAUDE.md).
export async function cargarExploradores() {
  if (cache) return cache;

  for (const [ruta, fuente] of [
    [RUTA_REAL, 'students.json'],
    [RUTA_EJEMPLO, 'students.example.json']
  ]) {
    try {
      const respuesta = await fetch(ruta);
      if (!respuesta.ok) continue;
      const lista = await respuesta.json();
      if (!Array.isArray(lista) || lista.length === 0) continue;
      cache = {
        nombres: nombresDesde(lista),
        total: lista.length,
        fuente,
        reales: usaNombresReales(lista)
      };
      return cache;
    } catch {
      // Archivo ausente o JSON inválido: se intenta el siguiente. La
      // actividad nunca se queda sin ficha de turno por esto.
    }
  }

  cache = {
    nombres: exploradoresPorDefecto(),
    total: TOTAL_POR_DEFECTO,
    fuente: 'por defecto',
    reales: false
  };
  return cache;
}

// Solo para las pruebas y para el chequeo previo, que puede recargar.
export function olvidarExploradores() {
  cache = null;
}
