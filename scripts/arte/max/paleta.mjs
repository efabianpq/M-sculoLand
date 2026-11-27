// Paleta oficial de Max (docs/referencias/05_paquete_maestro_max.png, panel 7).
// Es la única fuente de color del personaje: piezas, expresiones y overlays
// musculares importan de aquí para que las 200 piezas se sientan del mismo
// dibujo. Los tonos "luz" y "sombra" se derivan del color base y existen para
// dar volumen, nunca para cambiar la identidad.
export const PALETA = {
  // Traje
  azul: '#1769AA',
  azulLuz: '#2E8AD0',
  azulBrillo: '#5FB3E8',
  azulSombra: '#0E4A7C',
  azulProfundo: '#0A3659',

  // Acentos
  amarillo: '#FFD43B',
  amarilloLuz: '#FFE988',
  amarilloSombra: '#E0A81F',

  naranja: '#F47745',
  naranjaLuz: '#FF9D73',
  naranjaSombra: '#C9522A',

  // Piel
  piel: '#F8D6B3',
  pielLuz: '#FFEDD8',
  pielSombra: '#E2B089',
  mejilla: '#F2967F',

  // Cabello castaño oscuro
  cabello: '#6B3E2E',
  cabelloLuz: '#8E5840',
  cabelloSombra: '#48281C',

  // Rostro
  ojoIris: '#5A3222',
  ojoPupila: '#2B1A12',
  blanco: '#FFFFFF',
  bocaInterior: '#7E2B33',
  lengua: '#E2726F',
  diente: '#FFFFFF',

  // Contornos: el grueso (#2B1A12) define la silueta; el suave (#4A2B1A)
  // separa piezas dentro de un mismo bloque sin ensuciar el dibujo.
  contorno: '#2B1A12',
  contornoSuave: '#4A2B1A',

  // Sombra de contacto en el suelo
  sombraSuelo: '#12304A'
};

// Grosores de contorno en píxeles de lienzo (1536 × 2048). Al dibujarse a
// escala 0,45 en pantalla, 14 px de lienzo ≈ 6 px reales: el trazo grueso y
// oscuro que pide la referencia y que un niño de 4 años lee de lejos.
export const TRAZO = {
  silueta: 16,
  pieza: 13,
  detalle: 9,
  fino: 6
};
