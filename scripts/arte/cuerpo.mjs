// Max delgado (frontal y posterior) y las 6 caras de expresión, sobre el
// lienzo común de 1536 × 2048 (ARQUITECTURA.md §4.1). Nada de posiciones
// mágicas propias: los puntos de brazos y piernas salen de las anclas y
// cajas ya aprobadas en src/data/muscles.js, la misma fuente que usan los
// overlays y el validador. Así el cuerpo y los 16 overlays nunca se
// desalinean, aunque este archivo cambie.
import { ZONAS } from '../../src/data/muscles.js';
import { LIENZO, PALETA, envolverSvg } from './constantes.mjs';
import { capsula, circulo, elipse, estrella, flequillo, linea, mantilla, pulsera, rectRedondeado } from './figuras.mjs';

const zona = (id) => ZONAS.find((z) => z.id === id);

const BRAZO_SUP_IZQ = zona('brazo_sup_izq');
const BRAZO_SUP_DER = zona('brazo_sup_der');
const BRAZO_POST_IZQ = zona('brazo_post_izq');
const BRAZO_POST_DER = zona('brazo_post_der');
const ANTEBRAZO_IZQ = zona('antebrazo_izq');
const ANTEBRAZO_DER = zona('antebrazo_der');
const MUSLO_IZQ = zona('muslo_izq');
const MUSLO_DER = zona('muslo_der');
const ISQUIO_IZQ = zona('isquio_izq');
const ISQUIO_DER = zona('isquio_der');
const PANTORRILLA_IZQ = zona('pantorrilla_izq');
const PANTORRILLA_DER = zona('pantorrilla_der');

const CABEZA = { cx: LIENZO.ejeSimetria, cy: 270, r: 165 };
const Y_HOMBRO = 500;
const Y_CADERA = 1080;
const Y_RODILLA = 1560;
const Y_TOBILLO = Y_RODILLA + 300;

// Torso tapeado de hombro a cadera, como una sola silueta de piel: el pecho,
// el abdomen y la espalda quedan sin ropa a propósito, porque ahí es donde
// aparecen los bultos musculares (overlays) y deben verse sobre piel, no
// sobre tela.
function torso(anchoHombros, anchoCadera, fill) {
  const cx = LIENZO.ejeSimetria;
  const xA1 = cx - anchoHombros / 2;
  const xA2 = cx + anchoHombros / 2;
  const xB1 = cx - anchoCadera / 2;
  const xB2 = cx + anchoCadera / 2;
  const curvaY = Y_HOMBRO + (Y_CADERA - Y_HOMBRO) * 0.55;
  return `<path d="M ${xA1} ${Y_HOMBRO + 50}
    C ${xA1} ${Y_HOMBRO - 15}, ${xA1 + 50} ${Y_HOMBRO - 45}, ${cx} ${Y_HOMBRO - 45}
    C ${xA2 - 50} ${Y_HOMBRO - 45}, ${xA2} ${Y_HOMBRO - 15}, ${xA2} ${Y_HOMBRO + 50}
    C ${xA2} ${curvaY}, ${xB2} ${Y_CADERA - 40}, ${xB2} ${Y_CADERA}
    L ${xB1} ${Y_CADERA}
    C ${xB1} ${Y_CADERA - 40}, ${xA1} ${curvaY}, ${xA1} ${Y_HOMBRO + 50}
    Z" fill="${fill}" />`;
}

function brazo({ ancla, anchoHombro, anchoAntebrazo, anclaAntebrazo }) {
  const [cxSup, yCentroSup] = ancla;
  const ySup1 = yCentroSup - 150;
  const ySup2 = yCentroSup + 150;
  const [cxInf] = anclaAntebrazo;
  const yInf2 = ySup2 + 280;
  return [
    // hombro: une el torso con el brazo para que no quede un hueco.
    circulo((cxSup + LIENZO.ejeSimetria) / 2 + (cxSup - LIENZO.ejeSimetria) * 0.15, Y_HOMBRO + 55, 95, PALETA.piel),
    capsula(cxSup, ySup1, ySup2, anchoHombro, PALETA.piel),
    capsula(cxInf, ySup2 - 10, yInf2, anchoAntebrazo, PALETA.piel),
    circulo(cxInf, yInf2 + 55, 72, PALETA.piel)
  ].join('\n');
}

function pierna({ anclaMuslo, anchoMuslo, anclaPantorrilla, anchoPantorrilla }) {
  const [cxMuslo] = anclaMuslo;
  const cxPierna = anclaPantorrilla ? anclaPantorrilla[0] : cxMuslo;
  return [
    capsula(cxMuslo, Y_CADERA - 20, Y_RODILLA + 20, anchoMuslo, PALETA.piel),
    capsula(cxPierna, Y_RODILLA, Y_TOBILLO, anchoPantorrilla, PALETA.piel),
    // bota: cubre el pie, nunca una zona muscular (CLAUDE.md: formas gruesas,
    // zonas táctiles despejadas).
    rectRedondeado(cxPierna - 78, Y_TOBILLO - 20, 156, 120, 36, PALETA.bota)
  ].join('\n');
}

function calzon() {
  const cx = LIENZO.ejeSimetria;
  return [
    rectRedondeado(cx - 230, Y_CADERA - 40, 460, 180, 70, PALETA.traje),
    rectRedondeado(cx - 230, Y_CADERA - 40, 460, 30, 15, PALETA.trajeLuz, { opacidad: 0.5 }),
    estrella(cx, Y_CADERA + 55, 42, PALETA.acento)
  ].join('\n');
}

function collarYMantilla() {
  const cx = LIENZO.ejeSimetria;
  return [
    mantilla(cx, Y_HOMBRO - 20, 520),
    rectRedondeado(cx - 110, Y_HOMBRO - 55, 220, 70, 35, PALETA.traje)
  ].join('\n');
}

// --- Caras (expresiones) ----------------------------------------------
// Cada cara se dibuja dos veces: una recortada dentro del cuerpo delgado
// frontal (la expresión por defecto, "alegria", queda horneada en el PNG de
// cuerpo que usan las escenas ya construidas) y otra suelta, como lienzo
// pequeño independiente, para que las próximas escenas de diálogo puedan
// intercambiarla sin redibujar a Max entero (ESPECIFICACION.md ART-06).
function ojosBasicos({ cx, separacion = 95, radio = 34, mirada = 0 }) {
  return [
    circulo(cx - separacion, CABEZA.cy - 10, radio, PALETA.blanco),
    circulo(cx + separacion, CABEZA.cy - 10, radio, PALETA.blanco),
    circulo(cx - separacion + mirada, CABEZA.cy - 10, radio * 0.52, PALETA.ojos),
    circulo(cx + separacion + mirada, CABEZA.cy - 10, radio * 0.52, PALETA.ojos)
  ].join('\n');
}

function mejillas(cx) {
  return [elipse(cx - 150, CABEZA.cy + 55, 38, 26, PALETA.mejilla, { opacidad: 0.7 }), elipse(cx + 150, CABEZA.cy + 55, 38, 26, PALETA.mejilla, { opacidad: 0.7 })].join('\n');
}

const EXPRESIONES = {
  // Sonrisa amplia, cejas relajadas: el estado por defecto de Max.
  alegria: (cx) => [
    ojosBasicos({ cx }),
    mejillas(cx),
    `<path d="M ${cx - 95} ${CABEZA.cy + 70} Q ${cx} ${CABEZA.cy + 140} ${cx + 95} ${CABEZA.cy + 70}" stroke="${PALETA.ojos}" stroke-width="16" fill="none" stroke-linecap="round" />`
  ].join('\n'),
  // Ojos y boca muy abiertos, cejas arriba.
  sorpresa: (cx) => [
    ojosBasicos({ cx, radio: 42 }),
    circulo(cx, CABEZA.cy + 85, 36, PALETA.ojos),
    linea(cx - 120, CABEZA.cy - 70, cx - 70, CABEZA.cy - 90, PALETA.ojos, 14),
    linea(cx + 120, CABEZA.cy - 70, cx + 70, CABEZA.cy - 90, PALETA.ojos, 14)
  ].join('\n'),
  // Cejas apretadas, boca en línea tensa: Max haciendo fuerza.
  esfuerzo: (cx) => [
    ojosBasicos({ cx, radio: 26 }),
    linea(cx - 140, CABEZA.cy - 45, cx - 55, CABEZA.cy - 65, PALETA.ojos, 16),
    linea(cx + 140, CABEZA.cy - 45, cx + 55, CABEZA.cy - 65, PALETA.ojos, 16),
    rectRedondeado(cx - 70, CABEZA.cy + 70, 140, 26, 13, PALETA.ojos),
    elipse(cx + 150, CABEZA.cy - 60, 16, 24, '#8FD3F4', { opacidad: 0.85 })
  ].join('\n'),
  // Párpados caídos, boca ligeramente abierta: Max cansado.
  cansancio: (cx) => [
    linea(cx - 130, CABEZA.cy - 10, cx - 55, CABEZA.cy - 10, PALETA.ojos, 16),
    linea(cx + 55, CABEZA.cy - 10, cx + 130, CABEZA.cy - 10, PALETA.ojos, 16),
    `<path d="M ${cx - 70} ${CABEZA.cy + 75} Q ${cx} ${CABEZA.cy + 55} ${cx + 70} ${CABEZA.cy + 75}" stroke="${PALETA.ojos}" stroke-width="14" fill="none" stroke-linecap="round" />`,
    elipse(cx + 150, CABEZA.cy - 60, 16, 24, '#8FD3F4', { opacidad: 0.85 })
  ].join('\n'),
  // Ojos cerrados curvos y una "Z" de sueño.
  sueno: (cx) => [
    `<path d="M ${cx - 130} ${CABEZA.cy - 10} Q ${cx - 95} ${CABEZA.cy + 15} ${cx - 60} ${CABEZA.cy - 10}" stroke="${PALETA.ojos}" stroke-width="14" fill="none" stroke-linecap="round" />`,
    `<path d="M ${cx + 60} ${CABEZA.cy - 10} Q ${cx + 95} ${CABEZA.cy + 15} ${cx + 130} ${CABEZA.cy - 10}" stroke="${PALETA.ojos}" stroke-width="14" fill="none" stroke-linecap="round" />`,
    elipse(cx, CABEZA.cy + 80, 46, 30, PALETA.ojos, { opacidad: 0.9 }),
    `<text x="${cx + 150}" y="${CABEZA.cy - 120}" font-family="Arial, sans-serif" font-size="46" font-weight="bold" fill="${PALETA.ojos}">Z</text>`
  ].join('\n'),
  // Ojos felices muy cerrados (como "^ ^") y sonrisa enorme con chispas.
  celebracion: (cx) => [
    `<path d="M ${cx - 130} ${CABEZA.cy - 5} Q ${cx - 95} ${CABEZA.cy - 40} ${cx - 60} ${CABEZA.cy - 5}" stroke="${PALETA.ojos}" stroke-width="16" fill="none" stroke-linecap="round" />`,
    `<path d="M ${cx + 60} ${CABEZA.cy - 5} Q ${cx + 95} ${CABEZA.cy - 40} ${cx + 130} ${CABEZA.cy - 5}" stroke="${PALETA.ojos}" stroke-width="16" fill="none" stroke-linecap="round" />`,
    mejillas(cx),
    `<path d="M ${cx - 110} ${CABEZA.cy + 65} Q ${cx} ${CABEZA.cy + 160} ${cx + 110} ${CABEZA.cy + 65} L ${cx + 90} ${CABEZA.cy + 95} Q ${cx} ${CABEZA.cy + 140} ${cx - 90} ${CABEZA.cy + 95} Z" fill="${PALETA.ojos}" />`,
    estrella(cx - 220, CABEZA.cy - 120, 24, PALETA.acento, { opacidad: 0.9 }),
    estrella(cx + 230, CABEZA.cy - 90, 20, PALETA.traje, { opacidad: 0.9 })
  ].join('\n')
};

export const LISTA_EXPRESIONES = Object.keys(EXPRESIONES);

// --- Cuerpo delgado, frontal o posterior ---------------------------------

export function svgCuerpoDelgado({ vista }) {
  const esFrontal = vista === 'frontal';
  const cx = LIENZO.ejeSimetria;

  const sombra = elipse(cx, LIENZO.lineaSuelo, 330, 42, '#000000', { opacidad: 0.22 });

  const brazoIzq = brazo({
    ancla: esFrontal ? BRAZO_SUP_IZQ.ancla : BRAZO_POST_IZQ.ancla,
    anchoHombro: 120,
    anchoAntebrazo: esFrontal ? 105 : 105,
    anclaAntebrazo: esFrontal ? ANTEBRAZO_IZQ.ancla : BRAZO_POST_IZQ.ancla
  });
  const brazoDer = brazo({
    ancla: esFrontal ? BRAZO_SUP_DER.ancla : BRAZO_POST_DER.ancla,
    anchoHombro: 120,
    anchoAntebrazo: esFrontal ? 105 : 105,
    anclaAntebrazo: esFrontal ? ANTEBRAZO_DER.ancla : BRAZO_POST_DER.ancla
  });

  // El muslo cambia de lado de pantalla entre vistas (D10): de frente usa
  // la ancla de muslo_*, de espaldas la de isquio_* (anatómicamente la misma
  // pierna, girada). Si se usara siempre la misma ancla, la pantorrilla
  // quedaría desplazada y la pierna se vería quebrada a la altura de la
  // rodilla.
  const piernaIzq = pierna({
    anclaMuslo: esFrontal ? MUSLO_IZQ.ancla : ISQUIO_IZQ.ancla,
    anchoMuslo: 140,
    anclaPantorrilla: esFrontal ? MUSLO_IZQ.ancla : PANTORRILLA_IZQ.ancla,
    anchoPantorrilla: 92
  });
  const piernaDer = pierna({
    anclaMuslo: esFrontal ? MUSLO_DER.ancla : ISQUIO_DER.ancla,
    anchoMuslo: 140,
    anclaPantorrilla: esFrontal ? MUSLO_DER.ancla : PANTORRILLA_DER.ancla,
    anchoPantorrilla: 92
  });

  const cuerpoBase = [torso(440, 380, PALETA.piel), calzon()].join('\n');

  // Pulsera roja en el lado IZQUIERDO anatómico de Max, azul en el derecho
  // (CLAUDE.md, M8), sin importar la vista (ARQUITECTURA.md §4.2, D10): en
  // frontal el izq. cae en x>768; en posterior, en x<768.
  const anclaMunecaIzq = esFrontal ? ANTEBRAZO_IZQ.ancla : BRAZO_POST_IZQ.ancla;
  const anclaMunecaDer = esFrontal ? ANTEBRAZO_DER.ancla : BRAZO_POST_DER.ancla;
  const yMuneca = esFrontal ? anclaMunecaIzq[1] + 130 : anclaMunecaIzq[1] + 140;
  const pulseras = [pulsera(anclaMunecaIzq[0], yMuneca, 95, PALETA.pulseraIzq), pulsera(anclaMunecaDer[0], yMuneca, 95, PALETA.pulseraDer)].join('\n');

  const cabezaBase = circulo(CABEZA.cx, CABEZA.cy, CABEZA.r, PALETA.piel);

  let rostroONuca;
  if (esFrontal) {
    // Mismo cabello que de espaldas, en versión flequillo: Max es el mismo
    // personaje se lo mire de donde se lo mire.
    rostroONuca = [flequillo(CABEZA.cx, CABEZA.cy, CABEZA.r, PALETA.cabello), EXPRESIONES.alegria(CABEZA.cx)].join('\n');
  } else {
    // Vista posterior: nuca con un mechón de cabello, sin rostro (de espaldas
    // no se le ve la cara a Max).
    rostroONuca = [
      elipse(CABEZA.cx, CABEZA.cy - 120, 150, 70, PALETA.cabello, { opacidad: 0.9 }),
      elipse(CABEZA.cx, CABEZA.cy - 90, 130, 45, PALETA.cabello, { opacidad: 0.6 })
    ].join('\n');
  }

  const contenido = [
    sombra,
    // Mantilla y hombros detrás del torso para que nunca tape pecho/espalda.
    collarYMantilla(),
    brazoIzq,
    brazoDer,
    cuerpoBase,
    piernaIzq,
    piernaDer,
    pulseras,
    cabezaBase,
    rostroONuca
  ].join('\n');

  return envolverSvg(contenido);
}

// --- Caras sueltas (lienzo pequeño, para las escenas de diálogo) ---------

export const LIENZO_ROSTRO = { ancho: 480, alto: 480 };
// Punto donde este lienzo pequeño se ancla sobre el lienzo común de Max,
// centrado en la cabeza (CABEZA.cx, CABEZA.cy): una futura escena solo
// necesita dibujar este PNG en ese punto para que calce con el cuerpo.
export const ANCLA_ROSTRO_EN_LIENZO = [CABEZA.cx - LIENZO_ROSTRO.ancho / 2, CABEZA.cy - LIENZO_ROSTRO.alto / 2 + 40];

export function svgRostro(expresion) {
  const cx = LIENZO_ROSTRO.ancho / 2;
  // Las funciones de EXPRESIONES dibujan en coordenadas del lienzo grande
  // (alrededor de CABEZA.cy): se trasladan al lienzo pequeño con un <g> para
  // que la cara quede centrada en su propio PNG.
  const trasladoY = LIENZO_ROSTRO.alto / 2 - CABEZA.cy;
  const contenido = `<g transform="translate(0, ${trasladoY})">${EXPRESIONES[expresion](cx)}</g>`;
  return envolverSvg(contenido, LIENZO_ROSTRO);
}
