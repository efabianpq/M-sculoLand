// Constantes compartidas del generador de arte (PLAN_CONSTRUCCION.md, tarea
// P7, Ruta A). El lienzo es el mismo que ARQUITECTURA.md §4.1 y
// docs/asset-manifest.json: todo el arte de Max y los overlays se dibuja
// sobre este único sistema de coordenadas, así que si el SVG está bien
// posicionado, está bien en pantalla sin ajustes.
export const LIENZO = {
  ancho: 1536,
  alto: 2048,
  pivote: [0.5, 0.9668],
  ejeSimetria: 768,
  lineaSuelo: 1980,
  escalaBase: 0.45
};

export function escaparXml(texto) {
  return String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Envoltorio SVG estándar: mismo ancho/alto de lienzo para todo lo que deba
// alinearse por construcción (cuerpos y overlays).
export function envolverSvg(contenido, { ancho = LIENZO.ancho, alto = LIENZO.alto } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}">\n${contenido}\n</svg>`;
}
