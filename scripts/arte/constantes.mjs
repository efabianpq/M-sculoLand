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

// Paleta de Max: una sola identidad visual en los dos estados (delgado y
// musculoso). Los músculos añaden volumen, no cambian de disfraz ni de color,
// para que los niños reconozcan al mismo personaje todo el tiempo.
export const PALETA = {
  piel: '#F6C9A0',
  pielSombra: '#E3A978',
  pielLuz: '#FCE0C0',
  traje: '#2F6FE0',
  trajeSombra: '#2456B8',
  trajeLuz: '#5C93F2',
  acento: '#FF5A3D',
  acentoSombra: '#D8432A',
  capa: '#FF5A3D',
  capaSombra: '#D8432A',
  mejilla: '#FF9EAE',
  ojos: '#20283A',
  blanco: '#FFFFFF',
  cabello: '#4A3425',
  bota: '#20283A',
  // Pulsera de lateralidad (CLAUDE.md, mejora M8 de ESPECIFICACION.md):
  // roja en el lado izquierdo ANATÓMICO de Max, azul en el derecho. El lado
  // de pantalla donde se ve cada pulsera lo decide quien llama a cuerpo.mjs
  // según la vista (ARQUITECTURA.md §4.2, decisión D10).
  pulseraIzq: '#FF5A3D',
  pulseraDer: '#2F6FE0',
  // Tono "músculo" de los overlays: un bronceado cálido con brillo y sombra,
  // distinto de la piel para que el bulto se note al aparecer, con un borde
  // del color de la zona (el mismo que usa el panel de botones) para
  // mantener la asociación número-color-zona sin que el color sea el único
  // portador de información (nunca se tapa el número ni el ícono).
  musculo: '#D98A4E',
  musculoLuz: '#F3B27A',
  musculoSombra: '#A85F30'
};

export function escaparXml(texto) {
  return String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Envoltorio SVG estándar: mismo ancho/alto de lienzo para todo lo que deba
// alinearse por construcción (cuerpos y overlays).
export function envolverSvg(contenido, { ancho = LIENZO.ancho, alto = LIENZO.alto } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}">\n${contenido}\n</svg>`;
}
