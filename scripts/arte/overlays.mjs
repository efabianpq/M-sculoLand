// Los 16 overlays musculares (ARQUITECTURA.md §4.3): cada uno es una capa
// SVG independiente, alineada al mismo lienzo que el cuerpo. La forma de
// cada bulto vive DENTRO de la `cajaEsperada` de la zona (con un margen de
// seguridad) para que la regla V7 del validador —la que de verdad protege la
// alineación— pase por construcción y no por ajuste a ojo.
import { LIENZO, PALETA, envolverSvg } from './constantes.mjs';
import { circulo, elipse, linea, rectRedondeado } from './figuras.mjs';

const MARGEN_SEGURIDAD = 16;

function cajaSegura([x, y, w, h]) {
  return [x + MARGEN_SEGURIDAD, y + MARGEN_SEGURIDAD, w - MARGEN_SEGURIDAD * 2, h - MARGEN_SEGURIDAD * 2];
}

// Bulto base con luz arriba-izquierda y sombra abajo-derecha: el mismo
// truco en todas las formas para que las 16 se sientan de la misma familia
// visual aunque cambien de tamaño y orientación.
function bulto(cx, cy, rx, ry, colorBorde) {
  return [
    elipse(cx, cy, rx, ry, PALETA.musculo),
    elipse(cx - rx * 0.28, cy - ry * 0.3, rx * 0.55, ry * 0.45, PALETA.musculoLuz, { opacidad: 0.8 }),
    elipse(cx + rx * 0.3, cy + ry * 0.35, rx * 0.5, ry * 0.35, PALETA.musculoSombra, { opacidad: 0.55 }),
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${colorBorde}" stroke-width="7" stroke-opacity="0.65" />`
  ].join('\n');
}

function clipDe(id, [x, y, w, h], radio) {
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radio}" ry="${radio}" /></clipPath>`;
}

// --- Formas por familia de músculo ---------------------------------------

function biceps([x, y, w, h], color) {
  const cx = x + w / 2;
  const cy = y + h * 0.42;
  return [bulto(cx, cy, w * 0.46, h * 0.4, color), linea(cx - w * 0.1, y + h * 0.15, cx - w * 0.1, y + h * 0.65, PALETA.musculoLuz, 6, { opacidad: 0.6 })].join('\n');
}

function triceps([x, y, w, h], color) {
  const cx = x + w / 2;
  const cy = y + h * 0.58;
  return [
    bulto(cx, cy, w * 0.46, h * 0.4, color),
    `<path d="M ${cx - w * 0.3} ${y + h * 0.3} Q ${cx} ${y + h * 0.55} ${cx + w * 0.3} ${y + h * 0.3}" stroke="${PALETA.musculoSombra}" stroke-width="7" fill="none" stroke-opacity="0.6" stroke-linecap="round" />`
  ].join('\n');
}

function antebrazo([x, y, w, h], color) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return [
    bulto(cx, cy, w * 0.44, h * 0.46, color),
    linea(cx - w * 0.15, y + h * 0.2, cx - w * 0.05, y + h * 0.8, PALETA.musculoSombra, 5, { opacidad: 0.55 }),
    linea(cx + w * 0.15, y + h * 0.2, cx + w * 0.05, y + h * 0.8, PALETA.musculoSombra, 5, { opacidad: 0.55 })
  ].join('\n');
}

function pechoOEspaldaSup([x, y, w, h], color) {
  const cxIzq = x + w * 0.3;
  const cxDer = x + w * 0.7;
  const cy = y + h * 0.5;
  return [
    bulto(cxIzq, cy, w * 0.27, h * 0.42, color),
    bulto(cxDer, cy, w * 0.27, h * 0.42, color),
    linea(x + w / 2, y + h * 0.12, x + w / 2, y + h * 0.88, PALETA.musculoSombra, 8, { opacidad: 0.5 })
  ].join('\n');
}

function abdomenOEspaldaInf([x, y, w, h], color) {
  const columnas = 2;
  const filas = 3;
  const espacio = 14;
  const anchoBloque = (w - espacio * (columnas - 1)) / columnas;
  const altoBloque = (h - espacio * (filas - 1)) / filas;
  const bloques = [];
  for (let f = 0; f < filas; f += 1) {
    for (let c = 0; c < columnas; c += 1) {
      const bx = x + c * (anchoBloque + espacio);
      const by = y + f * (altoBloque + espacio);
      bloques.push(rectRedondeado(bx, by, anchoBloque, altoBloque, Math.min(anchoBloque, altoBloque) * 0.3, PALETA.musculo));
      bloques.push(rectRedondeado(bx + 4, by + 4, anchoBloque * 0.5, altoBloque * 0.35, 8, PALETA.musculoLuz, { opacidad: 0.7 }));
      bloques.push(`<rect x="${bx}" y="${by}" width="${anchoBloque}" height="${altoBloque}" rx="${Math.min(anchoBloque, altoBloque) * 0.3}" fill="none" stroke="${color}" stroke-width="5" stroke-opacity="0.6" />`);
    }
  }
  return bloques.join('\n');
}

function cuadriceps([x, y, w, h], color) {
  const cx = x + w / 2;
  const cy = y + h * 0.48;
  return [
    bulto(cx, cy, w * 0.47, h * 0.46, color),
    linea(cx - w * 0.18, y + h * 0.15, cx - w * 0.14, y + h * 0.82, PALETA.musculoLuz, 6, { opacidad: 0.55 }),
    linea(cx, y + h * 0.12, cx, y + h * 0.85, PALETA.musculoLuz, 6, { opacidad: 0.4 }),
    linea(cx + w * 0.18, y + h * 0.15, cx + w * 0.14, y + h * 0.82, PALETA.musculoSombra, 6, { opacidad: 0.5 })
  ].join('\n');
}

function isquiotibial([x, y, w, h], color) {
  const cx = x + w / 2;
  const cy = y + h * 0.52;
  return [
    bulto(cx, cy, w * 0.47, h * 0.46, color),
    `<path d="M ${x + w * 0.2} ${y + h * 0.75} Q ${cx} ${y + h * 0.95} ${x + w * 0.8} ${y + h * 0.75}" stroke="${PALETA.musculoSombra}" stroke-width="7" fill="none" stroke-opacity="0.55" stroke-linecap="round" />`
  ].join('\n');
}

function pantorrilla([x, y, w, h], color) {
  // Forma de diamante, la silueta clásica del gemelo.
  const cx = x + w / 2;
  const cy = y + h * 0.42;
  return [
    bulto(cx, cy, w * 0.45, h * 0.42, color),
    circulo(cx, y + h * 0.78, w * 0.16, PALETA.musculoSombra, { opacidad: 0.4 })
  ].join('\n');
}

const FORMAS = [
  { prefijo: 'brazo_sup', dibujar: biceps },
  { prefijo: 'brazo_post', dibujar: triceps },
  { prefijo: 'antebrazo', dibujar: antebrazo },
  { prefijo: 'pecho', dibujar: pechoOEspaldaSup },
  { prefijo: 'espalda_sup', dibujar: pechoOEspaldaSup },
  { prefijo: 'abdomen', dibujar: abdomenOEspaldaInf },
  { prefijo: 'espalda_inf', dibujar: abdomenOEspaldaInf },
  { prefijo: 'muslo', dibujar: cuadriceps },
  { prefijo: 'isquio', dibujar: isquiotibial },
  { prefijo: 'pantorrilla', dibujar: pantorrilla }
];

function formaDe(id) {
  const encontrada = FORMAS.find((f) => id.startsWith(f.prefijo));
  if (!encontrada) throw new Error(`overlays.mjs: sin forma definida para la zona "${id}"`);
  return encontrada.dibujar;
}

export function svgOverlay(zona) {
  const caja = cajaSegura(zona.cajaEsperada);
  const clipId = `clip_${zona.overlay}`;
  const dibujar = formaDe(zona.id);
  const radio = Math.min(caja[2], caja[3]) * 0.22;
  const contenido = `
<defs>${clipDe(clipId, caja, radio)}</defs>
<g clip-path="url(#${clipId})">
${dibujar(caja, zona.color)}
</g>`;
  return envolverSvg(contenido);
}
