import { LIENZO } from './Manifiesto.js';

// Lienzo común 1536 × 2048 con pivote en la línea de suelo (ARQUITECTURA.md
// §4.1, decisión D1). Cuerpo y overlays son imágenes del mismo tamaño con el
// mismo pivote, dibujadas en la misma posición: la alineación queda
// garantizada por construcción, no por medir con cuidado.
//
// Esta es la única función que convierte coordenadas (decisión D8). Toda
// posición de las escenas sale de src/data/*.js y pasa por aquí, de modo que
// no existen posiciones mágicas repartidas por el código.
export { LIENZO };

export const PIVOTE_PX = {
  x: LIENZO.pivote[0] * LIENZO.ancho,
  y: LIENZO.pivote[1] * LIENZO.alto
};

// Lienzo -> coordenadas locales del contenedor que representa el lienzo.
// El contenedor se coloca en el pivote, así que el punto (768, 1980) es su
// origen local (0, 0).
export function aLocal([x, y]) {
  return [x - PIVOTE_PX.x, y - PIVOTE_PX.y];
}

// Lienzo -> píxeles de pantalla (espacio de diseño 1920 × 1080).
export function aPantalla([x, y], { escala, origen }) {
  return [origen.x + (x - PIVOTE_PX.x) * escala, origen.y + (y - PIVOTE_PX.y) * escala];
}

// Inversa de aPantalla; sirve para depurar clics (§4.1).
export function aLienzo([x, y], { escala, origen }) {
  return [(x - origen.x) / escala + PIVOTE_PX.x, (y - origen.y) / escala + PIVOTE_PX.y];
}

// Una zona `der` es la `izq` reflejada respecto al eje de simetría (§4.1).
export function espejo([x, y]) {
  return [LIENZO.ejeSimetria * 2 - x, y];
}

export function tamanoEnPantalla(escala) {
  return { ancho: LIENZO.ancho * escala, alto: LIENZO.alto * escala };
}

// Caja [x, y, ancho, alto] del lienzo -> caja en píxeles de pantalla.
export function cajaAPantalla([x, y, ancho, alto], opciones) {
  const [px, py] = aPantalla([x, y], opciones);
  return [px, py, ancho * opciones.escala, alto * opciones.escala];
}
