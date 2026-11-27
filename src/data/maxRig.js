// El rig de Max: esqueleto, catálogo de piezas y árbol de capas.
//
// Es la ÚNICA fuente de verdad del personaje. La importan dos mundos:
//   · scripts/arte/max/*  — para dibujar cada pieza en su sitio y exportarla.
//   · src/components/MaxCharacter.js — para montar el mismo personaje vivo
//     en Phaser, articulado y animable.
// Por eso la pose de reposo del rig y el dibujo plano coinciden píxel a
// píxel: salen del mismo dato, no de dos medidas parecidas.
//
// Todo está en coordenadas del lienzo común de 1536 × 2048 con pivote en la
// línea de suelo (ARQUITECTURA.md §4.1, decisión D1). Lateralidad: `izq` es
// SIEMPRE el lado anatómico de Max (§4.2, decisión D10).
//
// Este archivo no importa nada del navegador ni JSON: lo lee Node sin
// transpilar, igual que src/data/muscles.js.

// Repetidos aquí a propósito (y no importados del manifiesto) para que este
// módulo se pueda leer desde Node sin plugins de JSON. Son los mismos
// valores de ARQUITECTURA.md §4.1 y de docs/asset-manifest.json.
export const EJE = 768;
export const SUELO = 1980;

export const espejo = (x) => EJE * 2 - x;

// --- Estados físicos -------------------------------------------------------
// Dos estados del MISMO niño: cambian los gruesos, nunca las articulaciones
// ni las proporciones de la cabeza. Es lo que hace que un niño de 4 años
// reconozca a Max antes y después (criterio §14 del encargo).
export const GROSORES = {
  delgado: {
    hombro: 92,
    codo: 64,
    muneca: 50,
    puno: 78,
    cadera: 100,
    rodilla: 72,
    tobillo: 56,
    torsoHombro: 214,
    torsoPecho: 206,
    torsoCintura: 170,
    torsoCadera: 192,
    cuello: 58,
    deltoide: 0
  },
  musculoso: {
    hombro: 114,
    codo: 76,
    muneca: 58,
    puno: 88,
    cadera: 116,
    rodilla: 84,
    tobillo: 62,
    torsoHombro: 248,
    torsoPecho: 240,
    torsoCintura: 182,
    torsoCadera: 202,
    cuello: 66,
    deltoide: 1
  }
};

export const ESTADOS = Object.keys(GROSORES);

// --- Alturas ---------------------------------------------------------------
// La cabeza ocupa casi una cuarta parte de la figura: la proporción de
// superhéroe infantil de la referencia maestra.
export const ALTURAS = {
  coronilla: 104,
  cabezaCy: 282,
  menton: 462,
  cuelloY: 486,
  hombroY: 566,
  pechoY: 666,
  cinturaY: 1010,
  cinturonY: 1092,
  caderaY: 1148,
  entrepierna: 1196,
  rodillaY: 1562,
  botaY: 1752,
  tobilloY: 1856,
  pieY: 1958
};

export const CABEZA = {
  cx: EJE,
  cy: ALTURAS.cabezaCy,
  rx: 198,
  ry: 204,
  cabelloRx: 230,
  cabelloCy: 230,
  orejaY: 312,
  orejaX: 196,
  mascaraY: 250,
  ojoY: 254,
  ojoSeparacion: 88,
  narizY: 336,
  bocaY: 402
};

// Profundidad del cuerpo en la vista lateral (Max mira a la derecha).
export const LATERAL = {
  frente: 118,
  espalda: -128,
  cabezaCx: EJE + 12
};

// --- Articulaciones --------------------------------------------------------
// Coordenadas del lado anatómico IZQUIERDO en vista frontal (x > 768), con
// el niño de pie y los brazos a lo largo del cuerpo. Son el punto de giro
// real de cada pieza, y por eso el rig articulado y el PNG plano caen
// exactamente en el mismo sitio.
//
// Cada articulación está dentro de la caja muscular que le corresponde en
// src/data/muscles.js; el generador de arte lo comprueba al exportar, así
// que la regla V7 del validador sigue siendo una red de seguridad real.
export const ARTICULACIONES = {
  hombro: [1000, ALTURAS.hombroY],
  codo: [1096, 852],
  muneca: [1146, 1062],
  puno: [1158, 1158],
  cadera: [872, ALTURAS.caderaY],
  rodilla: [872, ALTURAS.rodillaY],
  tobillo: [868, ALTURAS.tobilloY],
  pie: [868, ALTURAS.pieY]
};

// ¿Este lado anatómico cae a la derecha de la pantalla en esta vista?
export function enDerechaDePantalla(lado, vista = 'frontal') {
  if (vista === 'lateral') return true;
  return vista === 'frontal' ? lado === 'izq' : lado !== 'izq';
}

export function signo(lado, vista = 'frontal') {
  return enDerechaDePantalla(lado, vista) ? 1 : -1;
}

// La misma articulación vista por delante o por detrás: cambia el lado de
// pantalla, no la anatomía. Por eso la vista posterior NO es un volteo del
// frente: se dibuja con sus propias piezas sobre este mismo esqueleto.
export function articulacion(nombre, { lado = 'izq', vista = 'frontal' } = {}) {
  const [x, y] = ARTICULACIONES[nombre];
  if (vista === 'lateral') {
    // De perfil las dos extremidades se superponen; la lejana se separa un
    // poco para que se lea la profundidad.
    const desplazamiento = lado === 'izq' ? 0 : -34;
    const xLateral = {
      hombro: EJE - 6,
      codo: EJE + 26,
      muneca: EJE + 8,
      puno: EJE + 16,
      cadera: EJE - 2,
      rodilla: EJE + 8,
      tobillo: EJE - 14,
      pie: EJE - 14
    }[nombre];
    return [xLateral + desplazamiento, y];
  }
  return enDerechaDePantalla(lado, vista) ? [x, y] : [espejo(x), y];
}

export const LADOS = ['izq', 'der'];
export const VISTAS = ['frontal', 'posterior', 'lateral'];

export const EXPRESIONES = [
  'alegria',
  'sorpresa',
  'preocupado',
  'esfuerzo',
  'cansancio',
  'sueno',
  'risa',
  'celebracion'
];

// --- Catálogo de piezas ----------------------------------------------------
// `generador` es el nombre de la función de scripts/arte/max/piezas.mjs.
// `porEstado: false` marca las piezas que son idénticas en Max delgado y en
// Max musculoso (toda la cabeza): se dibujan una sola vez y se comparten,
// que es la razón técnica de que Max no cambie de cara al transformarse.
export const PIEZAS = [
  { id: 'sombra', generador: 'sombraSuelo', porEstado: true, vistas: VISTAS },
  { id: 'muslo_izq', generador: 'muslo', lado: 'izq', porEstado: true, vistas: VISTAS },
  { id: 'muslo_der', generador: 'muslo', lado: 'der', porEstado: true, vistas: VISTAS },
  { id: 'pantorrilla_izq', generador: 'pantorrilla', lado: 'izq', porEstado: true, vistas: VISTAS },
  { id: 'pantorrilla_der', generador: 'pantorrilla', lado: 'der', porEstado: true, vistas: VISTAS },
  { id: 'bota_izq', generador: 'bota', lado: 'izq', porEstado: true, vistas: VISTAS },
  { id: 'bota_der', generador: 'bota', lado: 'der', porEstado: true, vistas: VISTAS },
  { id: 'brazo_sup_izq', generador: 'brazoSuperior', lado: 'izq', porEstado: true, vistas: VISTAS },
  { id: 'brazo_sup_der', generador: 'brazoSuperior', lado: 'der', porEstado: true, vistas: VISTAS },
  { id: 'antebrazo_izq', generador: 'antebrazo', lado: 'izq', porEstado: true, vistas: VISTAS },
  { id: 'antebrazo_der', generador: 'antebrazo', lado: 'der', porEstado: true, vistas: VISTAS },
  { id: 'mano_izq', generador: 'mano', lado: 'izq', porEstado: true, vistas: VISTAS },
  { id: 'mano_der', generador: 'mano', lado: 'der', porEstado: true, vistas: VISTAS },
  { id: 'cuello', generador: 'cuelloPieza', porEstado: true, vistas: VISTAS },
  { id: 'torso', generador: 'torso', porEstado: true, vistas: VISTAS },
  { id: 'cinturon', generador: 'cinturon', porEstado: true, vistas: VISTAS },
  { id: 'emblema', generador: 'emblema', porEstado: true, vistas: ['frontal', 'lateral'] },
  { id: 'cabello_trasero', generador: 'cabelloTrasero', porEstado: false, vistas: VISTAS },
  { id: 'oreja_izq', generador: 'oreja', lado: 'izq', porEstado: false, vistas: ['frontal', 'lateral'] },
  { id: 'oreja_der', generador: 'oreja', lado: 'der', porEstado: false, vistas: ['frontal'] },
  { id: 'cara', generador: 'cara', porEstado: false, vistas: ['frontal', 'lateral'] },
  { id: 'nariz', generador: 'nariz', porEstado: false, vistas: ['frontal', 'lateral'] },
  { id: 'mascara', generador: 'mascara', porEstado: false, vistas: VISTAS },
  { id: 'cabello_frontal', generador: 'cabelloFrontal', porEstado: false, vistas: ['frontal', 'lateral'] }
];

export const PIEZAS_POR_ID = new Map(PIEZAS.map((pieza) => [pieza.id, pieza]));

// Nombre del fotograma dentro del atlas de su vista.
export function nombreFotograma(idPieza, estado) {
  const pieza = PIEZAS_POR_ID.get(idPieza);
  return pieza?.porEstado ? `${estado}__${idPieza}` : idPieza;
}

export function nombreFotogramaExpresion(parte, expresion) {
  return `expr__${expresion}__${parte}`;
}

// --- Árbol de capas --------------------------------------------------------
// El ORDEN de esta lista es el orden de dibujo: cada nodo se añade a su
// padre en el momento en que aparece aquí. Los brazos y las piernas van
// antes que el tronco a propósito, para que la articulación del hombro y la
// de la cadera queden tapadas por el torso y no se abra un hueco al girar
// (criterio §14: "sus piezas no presentan huecos al moverse").
//
// `pivote` es el punto sobre el que gira el nodo, en coordenadas de lienzo.
// `ranuras` son los huecos reservados para los overlays musculares, en el
// sitio exacto de la pila donde el músculo debe verse: encima de la tela,
// debajo del cinturón y del emblema.
export const NODOS = [
  { id: 'sombra', padre: null, pivote: [EJE, SUELO], piezas: ['sombra'] },
  { id: 'pelvis', padre: null, pivote: [EJE, ALTURAS.caderaY], piezas: [] },

  { id: 'pierna_der', padre: 'pelvis', articulacion: 'cadera', lado: 'der', piezas: ['muslo_der'], ranuras: ['muslo_der', 'isquio_der'] },
  { id: 'pantorrilla_der', padre: 'pierna_der', articulacion: 'rodilla', lado: 'der', piezas: ['pantorrilla_der'], ranuras: ['pantorrilla_der'] },
  { id: 'bota_der', padre: 'pantorrilla_der', articulacion: 'tobillo', lado: 'der', piezas: ['bota_der'] },

  { id: 'pierna_izq', padre: 'pelvis', articulacion: 'cadera', lado: 'izq', piezas: ['muslo_izq'], ranuras: ['muslo_izq', 'isquio_izq'] },
  { id: 'pantorrilla_izq', padre: 'pierna_izq', articulacion: 'rodilla', lado: 'izq', piezas: ['pantorrilla_izq'], ranuras: ['pantorrilla_izq'] },
  { id: 'bota_izq', padre: 'pantorrilla_izq', articulacion: 'tobillo', lado: 'izq', piezas: ['bota_izq'] },

  { id: 'torso', padre: 'pelvis', pivote: [EJE, ALTURAS.cinturonY], piezas: [] },

  { id: 'brazo_der', padre: 'torso', articulacion: 'hombro', lado: 'der', piezas: ['brazo_sup_der'], ranuras: ['brazo_sup_der', 'brazo_post_der'] },
  { id: 'antebrazo_der', padre: 'brazo_der', articulacion: 'codo', lado: 'der', piezas: ['antebrazo_der'], ranuras: ['antebrazo_der'] },
  { id: 'mano_der', padre: 'antebrazo_der', articulacion: 'muneca', lado: 'der', piezas: ['mano_der'] },

  // En la vista lateral el brazo cercano pasa POR DELANTE del tronco; en las
  // demás va detrás, para que el hombro no deje costura.
  { id: 'brazo_izq', padre: 'torso', articulacion: 'hombro', lado: 'izq', delante: ['lateral'], piezas: ['brazo_sup_izq'], ranuras: ['brazo_sup_izq', 'brazo_post_izq'] },
  { id: 'antebrazo_izq', padre: 'brazo_izq', articulacion: 'codo', lado: 'izq', piezas: ['antebrazo_izq'], ranuras: ['antebrazo_izq'] },
  { id: 'mano_izq', padre: 'antebrazo_izq', articulacion: 'muneca', lado: 'izq', piezas: ['mano_izq'] },

  { id: 'cuello', padre: 'torso', pivote: [EJE, ALTURAS.cuelloY], piezas: ['cuello'] },
  {
    id: 'tronco',
    padre: 'torso',
    pivote: [EJE, ALTURAS.cinturonY],
    piezas: ['torso'],
    ranuras: ['pecho', 'abdomen', 'espalda_sup', 'espalda_inf']
  },
  { id: 'cinturon', padre: 'torso', pivote: [EJE, ALTURAS.cinturonY], piezas: ['cinturon'] },
  { id: 'emblema', padre: 'torso', pivote: [EJE, ALTURAS.pechoY + 48], piezas: ['emblema'] },

  { id: 'cabeza', padre: 'torso', pivote: [EJE, ALTURAS.cuelloY + 24], piezas: [] },
  { id: 'cabello_trasero', padre: 'cabeza', pivote: [CABEZA.cx, CABEZA.cabelloCy], piezas: ['cabello_trasero'] },
  { id: 'oreja_der', padre: 'cabeza', pivote: [espejo(CABEZA.cx + CABEZA.orejaX), CABEZA.orejaY], piezas: ['oreja_der'] },
  { id: 'oreja_izq', padre: 'cabeza', pivote: [CABEZA.cx + CABEZA.orejaX, CABEZA.orejaY], piezas: ['oreja_izq'] },
  { id: 'cara', padre: 'cabeza', pivote: [CABEZA.cx, CABEZA.cy], piezas: ['cara', 'nariz'] },
  // Los ojos van DEBAJO de la máscara: el hueco del antifaz hace de párpado
  // y de contorno, igual que en la referencia.
  { id: 'ojos', padre: 'cabeza', pivote: [CABEZA.cx, CABEZA.ojoY], piezas: [], expresion: 'ojos' },
  { id: 'mascara', padre: 'cabeza', pivote: [CABEZA.cx, CABEZA.mascaraY], piezas: ['mascara'] },
  { id: 'cejas', padre: 'cabeza', pivote: [CABEZA.cx, CABEZA.ojoY - 66], piezas: [], expresion: 'cejas' },
  { id: 'boca', padre: 'cabeza', pivote: [CABEZA.cx, CABEZA.bocaY], piezas: [], expresion: 'boca' },
  { id: 'cabello_frontal', padre: 'cabeza', pivote: [CABEZA.cx, CABEZA.cy - 140], piezas: ['cabello_frontal'] }
];

export const NODOS_POR_ID = new Map(NODOS.map((nodo) => [nodo.id, nodo]));

// Árbol recorrido en profundidad y en orden de dibujo para una vista. Es la
// misma función que usan el generador de arte y el componente de Phaser: por
// eso el PNG plano y el personaje articulado apilan las capas igual.
export function arbolOrdenado(vista = 'frontal') {
  const hijosDe = new Map();
  for (const nodo of NODOS) {
    const clave = nodo.padre || '__raiz__';
    if (!hijosDe.has(clave)) hijosDe.set(clave, []);
    hijosDe.get(clave).push(nodo);
  }
  for (const lista of hijosDe.values()) {
    const adelante = lista.filter((nodo) => (nodo.delante || []).includes(vista));
    if (adelante.length === 0) continue;
    const resto = lista.filter((nodo) => !(nodo.delante || []).includes(vista));
    lista.splice(0, lista.length, ...resto, ...adelante);
  }
  const salida = [];
  const recorrer = (clave) => {
    for (const nodo of hijosDe.get(clave) || []) {
      salida.push(nodo);
      recorrer(nodo.id);
    }
  };
  recorrer('__raiz__');
  return salida;
}

// Hijos directos de un nodo, ya ordenados para la vista.
export function hijosDeNodo(idPadre, vista = 'frontal') {
  return arbolOrdenado(vista).filter((nodo) => (nodo.padre || null) === idPadre);
}

// Pivote de un nodo resuelto para una vista concreta.
export function pivoteDeNodo(nodo, vista) {
  if (nodo.articulacion) return articulacion(nodo.articulacion, { lado: nodo.lado, vista });
  if (vista === 'lateral' && nodo.pivote[0] === EJE) return [LATERAL.cabezaCx - 12, nodo.pivote[1]];
  return nodo.pivote;
}

// Zona muscular -> nodo del rig que la lleva puesta. Montar el overlay aquí
// (y no en una capa suelta del lienzo) es lo que hace que el músculo viaje
// con el brazo cuando Max flexiona (§9 del encargo).
export const NODO_DE_ZONA = new Map(
  NODOS.flatMap((nodo) => (nodo.ranuras || []).map((zona) => [zona, nodo.id]))
);

export function nodoDeZona(idZona) {
  return NODO_DE_ZONA.get(idZona) || 'tronco';
}
