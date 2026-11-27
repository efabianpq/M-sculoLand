// Trazos: el vocabulario de dibujo del personaje. Nada de círculos y
// rectángulos sueltos (esa era la debilidad del Max anterior): aquí todo son
// paths con curvas Bézier, cápsulas cónicas con articulación redonda y
// volúmenes de luz y sombra recortados contra la propia silueta.
import { PALETA, TRAZO } from './paleta.mjs';

const n = (valor) => Number(valor.toFixed(2));

export function atributos(opciones = {}) {
  const partes = [];
  if (opciones.fill !== undefined) partes.push(`fill="${opciones.fill}"`);
  if (opciones.fillOpacity !== undefined) partes.push(`fill-opacity="${opciones.fillOpacity}"`);
  if (opciones.stroke) partes.push(`stroke="${opciones.stroke}"`);
  if (opciones.strokeWidth !== undefined) partes.push(`stroke-width="${opciones.strokeWidth}"`);
  if (opciones.strokeOpacity !== undefined) partes.push(`stroke-opacity="${opciones.strokeOpacity}"`);
  if (opciones.cap) partes.push(`stroke-linecap="${opciones.cap}"`);
  if (opciones.clip) partes.push(`clip-path="url(#${opciones.clip})"`);
  partes.push('stroke-linejoin="round"');
  return partes.join(' ');
}

// Un path con contorno grueso por defecto: es el aspecto "pegatina" de la
// referencia maestra.
export function path(d, opciones = {}) {
  const base = {
    fill: 'none',
    stroke: opciones.stroke === null ? undefined : opciones.stroke ?? PALETA.contorno,
    strokeWidth: opciones.stroke === null ? undefined : opciones.strokeWidth ?? TRAZO.pieza,
    ...opciones
  };
  if (opciones.stroke === null) {
    delete base.stroke;
    delete base.strokeWidth;
  }
  return `<path d="${d}" ${atributos(base)} />`;
}

export function grupo(contenido, { transform = null, opacity = null, clip = null } = {}) {
  const attrs = [];
  if (transform) attrs.push(`transform="${transform}"`);
  if (opacity !== null) attrs.push(`opacity="${opacity}"`);
  if (clip) attrs.push(`clip-path="url(#${clip})"`);
  return `<g ${attrs.join(' ')}>\n${contenido}\n</g>`;
}

export function clip(id, contenido) {
  return `<clipPath id="${id}">${contenido}</clipPath>`;
}

// --- Primitivas con forma -------------------------------------------------

// Óvalo como path Bézier (no <ellipse>): se puede deformar y encadenar con
// el resto de las curvas sin cambiar de primitiva.
export function ovaloD(cx, cy, rx, ry, { inclinacion = 0 } = {}) {
  const k = 0.5523;
  const puntos = [
    [0, -ry],
    [rx, 0],
    [0, ry],
    [-rx, 0]
  ];
  const controles = [
    [[rx * k, -ry], [rx, -ry * k]],
    [[rx, ry * k], [rx * k, ry]],
    [[-rx * k, ry], [-rx, ry * k]],
    [[-rx, -ry * k], [-rx * k, -ry]]
  ];
  const rad = (inclinacion * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const t = ([x, y]) => [n(cx + x * cos - y * sin), n(cy + x * sin + y * cos)];

  let d = `M ${t(puntos[0]).join(' ')}`;
  for (let i = 0; i < 4; i += 1) {
    const [c1, c2] = controles[i];
    const fin = puntos[(i + 1) % 4];
    d += ` C ${t(c1).join(' ')} ${t(c2).join(' ')} ${t(fin).join(' ')}`;
  }
  return `${d} Z`;
}

export function ovalo(cx, cy, rx, ry, opciones = {}) {
  return path(ovaloD(cx, cy, rx, ry, opciones), opciones);
}

// Cápsula cónica entre dos articulaciones: dos tangentes externas y dos
// casquetes de arco. Es la pieza base de brazos, piernas, cuello y dedos, y
// la razón por la que las articulaciones nunca dejan hueco al girar: el
// extremo de cada pieza es un círculo centrado exactamente en el pivote.
export function capsulaD(x1, y1, r1, x2, y2, r2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.hypot(dx, dy);
  if (d < 1e-3 || d <= Math.abs(r1 - r2)) {
    const [cx, cy, r] = r1 >= r2 ? [x1, y1, r1] : [x2, y2, r2];
    return ovaloD(cx, cy, r, r);
  }
  const alfa = Math.atan2(dy, dx);
  const beta = Math.acos((r1 - r2) / d);

  const punto = (cx, cy, r, ang) => [n(cx + r * Math.cos(ang)), n(cy + r * Math.sin(ang))];
  const t1 = punto(x1, y1, r1, alfa + beta);
  const t2 = punto(x2, y2, r2, alfa + beta);
  const t3 = punto(x2, y2, r2, alfa - beta);
  const t4 = punto(x1, y1, r1, alfa - beta);

  const arcoGrandeB = 2 * beta > Math.PI ? 1 : 0;
  const arcoGrandeA = 2 * Math.PI - 2 * beta > Math.PI ? 1 : 0;

  return [
    `M ${t1.join(' ')}`,
    `L ${t2.join(' ')}`,
    `A ${n(r2)} ${n(r2)} 0 ${arcoGrandeB} 0 ${t3.join(' ')}`,
    `L ${t4.join(' ')}`,
    `A ${n(r1)} ${n(r1)} 0 ${arcoGrandeA} 0 ${t1.join(' ')}`,
    'Z'
  ].join(' ');
}

export function capsula(x1, y1, r1, x2, y2, r2, opciones = {}) {
  return path(capsulaD(x1, y1, r1, x2, y2, r2), opciones);
}

// Músculo: un huso orgánico (dos curvas que se encuentran en punta) con
// panza controlable. Es la forma de bíceps, cuádriceps y gemelos.
export function husoD(x1, y1, x2, y2, { panza = 0.4, sesgo = 0.5, panza2 = null } = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const largo = Math.hypot(dx, dy) || 1;
  const nx = -dy / largo;
  const ny = dx / largo;
  const ancho1 = (largo * panza) / 2;
  const ancho2 = ((largo * (panza2 ?? panza)) / 2) * -1;

  const p = (t, desplazamiento) => [
    n(x1 + dx * t + nx * desplazamiento),
    n(y1 + dy * t + ny * desplazamiento)
  ];

  return [
    `M ${p(0, 0).join(' ')}`,
    `C ${p(sesgo * 0.5, ancho1).join(' ')} ${p(1 - (1 - sesgo) * 0.5, ancho1).join(' ')} ${p(1, 0).join(' ')}`,
    `C ${p(1 - (1 - sesgo) * 0.5, ancho2).join(' ')} ${p(sesgo * 0.5, ancho2).join(' ')} ${p(0, 0).join(' ')}`,
    'Z'
  ].join(' ');
}

export function huso(x1, y1, x2, y2, opciones = {}) {
  return path(husoD(x1, y1, x2, y2, opciones), opciones);
}

// --- Volumen ---------------------------------------------------------------

// Luz y sombra siempre con la misma dirección (luz arriba-izquierda), que es
// lo que hace que 200 piezas parezcan del mismo dibujo.
export function luz(d, { opacidad = 0.5, color = PALETA.blanco, clip: recorte = null } = {}) {
  return path(d, { fill: color, fillOpacity: opacidad, stroke: null, clip: recorte });
}

export function sombra(d, { opacidad = 0.26, color = PALETA.contorno, clip: recorte = null } = {}) {
  return path(d, { fill: color, fillOpacity: opacidad, stroke: null, clip: recorte });
}

// Pliegue o surco interno (separación de músculos, costura del traje): una
// línea curva de trazo suave, nunca un borde duro.
export function surco(d, { ancho = TRAZO.detalle, color = PALETA.contornoSuave, opacidad = 0.55 } = {}) {
  return path(d, { stroke: color, strokeWidth: ancho, strokeOpacity: opacidad, fill: 'none', cap: 'round' });
}

export const redondear = n;
