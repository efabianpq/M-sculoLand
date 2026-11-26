// Formas reutilizables, gruesas y planas, pensadas para niños de 4 años:
// sin detalle fino, contornos marcados y contraste claro entre luz y sombra.
import { PALETA } from './constantes.mjs';

export function capsula(cx, y1, y2, ancho, fill, { stroke = null, strokeWidth = 0 } = {}) {
  const x = cx - ancho / 2;
  const alto = y2 - y1;
  const r = ancho / 2;
  const trazo = stroke ? ` stroke="${stroke}" stroke-width="${strokeWidth}"` : '';
  return `<rect x="${x}" y="${y1}" width="${ancho}" height="${alto}" rx="${r}" ry="${r}" fill="${fill}"${trazo} />`;
}

export function elipse(cx, cy, rx, ry, fill, { opacidad = 1, stroke = null, strokeWidth = 0 } = {}) {
  const trazo = stroke ? ` stroke="${stroke}" stroke-width="${strokeWidth}"` : '';
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" fill-opacity="${opacidad}"${trazo} />`;
}

export function rectRedondeado(x, y, ancho, alto, radio, fill, { opacidad = 1 } = {}) {
  return `<rect x="${x}" y="${y}" width="${ancho}" height="${alto}" rx="${radio}" ry="${radio}" fill="${fill}" fill-opacity="${opacidad}" />`;
}

export function circulo(cx, cy, r, fill, { opacidad = 1 } = {}) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" fill-opacity="${opacidad}" />`;
}

export function linea(x1, y1, x2, y2, stroke, ancho, { opacidad = 1, cap = 'round' } = {}) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${ancho}" stroke-linecap="${cap}" stroke-opacity="${opacidad}" />`;
}

// Estrella de 5 puntas, para el emblema del pecho y las chispas de
// celebración. Formas simples pero reconocibles para la edad del público.
export function estrella(cx, cy, rExterno, fill, { rotacion = -90, opacidad = 1 } = {}) {
  const puntos = [];
  const rInterno = rExterno * 0.45;
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? rExterno : rInterno;
    const anguloGrados = rotacion + i * 36;
    const anguloRad = (anguloGrados * Math.PI) / 180;
    puntos.push(`${cx + r * Math.cos(anguloRad)},${cy + r * Math.sin(anguloRad)}`);
  }
  return `<polygon points="${puntos.join(' ')}" fill="${fill}" fill-opacity="${opacidad}" />`;
}

// Pulsera de lateralidad (M8): una banda de color alrededor de la muñeca,
// siempre en el mismo brazo anatómico sin importar la vista.
export function pulsera(cx, y, anchoBrazo, color) {
  return [
    `<rect x="${cx - anchoBrazo / 2 - 6}" y="${y}" width="${anchoBrazo + 12}" height="34" rx="16" fill="${color}" />`,
    `<rect x="${cx - anchoBrazo / 2 - 6}" y="${y}" width="${anchoBrazo + 12}" height="10" rx="5" fill="#ffffff" fill-opacity="0.45" />`
  ].join('\n');
}

// Mantilla corta en los hombros (no una capa larga): da identidad de
// superhéroe sin tapar nunca el pecho, el abdomen ni la espalda, que son
// zonas musculares que los niños deben poder ver completas.
export function mantilla(centroX, yHombro, anchoHombros) {
  const vuelo = anchoHombros * 0.62;
  return `
<path d="M ${centroX - anchoHombros / 2 - 10} ${yHombro + 10}
         C ${centroX - vuelo} ${yHombro + 140}, ${centroX - vuelo * 0.7} ${yHombro + 260}, ${centroX - anchoHombros / 2 + 30} ${yHombro + 200}
         L ${centroX - anchoHombros / 2 + 30} ${yHombro - 10}
         Z"
      fill="${PALETA.capaSombra}" />
<path d="M ${centroX + anchoHombros / 2 + 10} ${yHombro + 10}
         C ${centroX + vuelo} ${yHombro + 140}, ${centroX + vuelo * 0.7} ${yHombro + 260}, ${centroX + anchoHombros / 2 - 30} ${yHombro + 200}
         L ${centroX + anchoHombros / 2 - 30} ${yHombro - 10}
         Z"
      fill="${PALETA.capa}" />`;
}

// Mechón de cabello frontal (flequillo corto), para que Max se vea igual de
// frente y de espaldas: sin esto, la cabeza quedaba calva solo en la vista
// frontal, que es un error de continuidad del personaje.
export function flequillo(cx, cy, r, color) {
  const mitadAncho = r * 1.02;
  const yBorde = cy - r * 0.45;
  const yCima = cy - r * 1.08;
  return `<path d="M ${cx - mitadAncho} ${yBorde}
    C ${cx - mitadAncho} ${yCima + 40}, ${cx - mitadAncho * 0.45} ${yCima}, ${cx} ${yCima}
    C ${cx + mitadAncho * 0.45} ${yCima}, ${cx + mitadAncho} ${yCima + 40}, ${cx + mitadAncho} ${yBorde}
    C ${cx + mitadAncho * 0.6} ${yBorde + 30}, ${cx - mitadAncho * 0.6} ${yBorde + 30}, ${cx - mitadAncho} ${yBorde}
    Z" fill="${color}" />`;
}
