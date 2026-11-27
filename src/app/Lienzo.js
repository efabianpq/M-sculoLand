import { LIENZO } from './Manifiesto.js';

// Lienzo común con el pivote en la línea de suelo (ARQUITECTURA.md §4.1,
// decisión D1). Cuerpo y overlays son imágenes del mismo tamaño con el mismo
// pivote, dibujadas en la misma posición: la alineación queda garantizada por
// construcción, no por medir con cuidado.
//
// Esta es la única función que convierte coordenadas (decisión D8). Toda
// posición de las escenas sale de src/data/*.js y pasa por aquí, de modo que
// no existen posiciones mágicas repartidas por el código.
//
// Todas las funciones aceptan el lienzo como último argumento porque hay dos
// en juego: el del manifiesto (1536 × 2048, el del Max procedural) y el del
// Max ilustrado (1000 × 1250, `LIENZO_MAX` de src/data/maxAnimaciones.js).
// Quien dibuja sobre el personaje pasa el suyo; el resto usa el de siempre.
export { LIENZO };

// El pivote es el eje de simetría sobre la línea de suelo. Se admite también
// la forma antigua del manifiesto (`pivote` en fracciones del lienzo), que da
// exactamente el mismo punto: 0,5 × 1536 = 768 y 0,9668 × 2048 = 1980.
export function pivoteDe(lienzo = LIENZO) {
  if (lienzo.ejeSimetria !== undefined && lienzo.lineaSuelo !== undefined) {
    return { x: lienzo.ejeSimetria, y: lienzo.lineaSuelo };
  }
  return { x: lienzo.pivote[0] * lienzo.ancho, y: lienzo.pivote[1] * lienzo.alto };
}

export const PIVOTE_PX = pivoteDe(LIENZO);

// Lienzo -> coordenadas locales del contenedor que representa el lienzo.
// El contenedor se coloca en el pivote, así que ese punto es su origen
// local (0, 0).
export function aLocal([x, y], lienzo = LIENZO) {
  const pivote = pivoteDe(lienzo);
  return [x - pivote.x, y - pivote.y];
}

// Lienzo -> píxeles de pantalla (espacio de diseño 1920 × 1080).
export function aPantalla([x, y], { escala, origen, lienzo = LIENZO }) {
  const pivote = pivoteDe(lienzo);
  return [origen.x + (x - pivote.x) * escala, origen.y + (y - pivote.y) * escala];
}

// Inversa de aPantalla; sirve para depurar clics (§4.1).
export function aLienzo([x, y], { escala, origen, lienzo = LIENZO }) {
  const pivote = pivoteDe(lienzo);
  return [(x - origen.x) / escala + pivote.x, (y - origen.y) / escala + pivote.y];
}

// Una zona `der` es la `izq` reflejada respecto al eje de simetría (§4.1).
export function espejo([x, y], lienzo = LIENZO) {
  return [lienzo.ejeSimetria * 2 - x, y];
}

export function tamanoEnPantalla(escala, lienzo = LIENZO) {
  return { ancho: lienzo.ancho * escala, alto: lienzo.alto * escala };
}

// Caja [x, y, ancho, alto] del lienzo -> caja en píxeles de pantalla.
export function cajaAPantalla([x, y, ancho, alto], opciones) {
  const [px, py] = aPantalla([x, y], opciones);
  return [px, py, ancho * opciones.escala, alto * opciones.escala];
}
