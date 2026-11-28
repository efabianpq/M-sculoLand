// Paleta y primitivas SVG compartidas por el arte generado
// (`npm run arte:escenarios`).
//
// Por qué SVG y no PNG pintados a mano: el arte de Max que entregó la
// ilustradora es cartoon de contorno grueso y color plano, y eso se escribe
// con formas vectoriales. Teniéndolo en código, cualquier ajuste de
// composición (subir el horizonte, mover la cama) es una línea y no un
// encargo nuevo. Sharp rasteriza el SVG con librsvg, así que degradados,
// desenfoques y texto con contorno salen igual que en el navegador.
//
// Los colores salen del propio dibujo de Max: su traje es azul #2F6FED con
// cinturón y antifaz amarillos, y el contorno no es negro puro sino un azul
// muy oscuro. Todo lo demás se construye alrededor de esos tres.

export const COLOR = {
  contorno: '#16202E',
  contornoSuave: '#24344a',

  cieloAlto: '#3FA7F0',
  cieloMedio: '#7FCBF7',
  cieloBajo: '#CDEEFF',
  cieloNocheAlto: '#101a36',
  cieloNocheBajo: '#2c3f73',

  sol: '#FFD84D',
  solHalo: '#FFF3B0',
  luna: '#FFF6D6',

  nube: '#FFFFFF',
  nubeSombra: '#DCEEFB',

  montanaLejos: '#A8D7E8',
  montanaCerca: '#7FBBD6',

  pastoOscuro: '#2E9E57',
  pasto: '#4FC177',
  pastoClaro: '#86DCA4',

  tierra: '#C98A4B',
  tierraOscura: '#A66B36',
  tronco: '#8B5A2B',
  troncoOscuro: '#6B4420',

  madera: '#C98A4B',
  maderaOscura: '#9A6330',
  maderaClara: '#E3B278',

  paredCalida: '#F6DFC0',
  paredCalidaBaja: '#E8C79C',
  paredFria: '#CFE4F5',
  paredNoche: '#3C4C77',

  azul: '#2F6FED',
  azulOscuro: '#1B3A6B',
  azulClaro: '#6FB7FF',
  amarillo: '#FFC43D',
  naranja: '#F58A1F',
  rojo: '#E8552D',
  verde: '#3ECF6E',
  verdeOscuro: '#1F7A46',
  morado: '#8B5CF0',
  rosa: '#F06FA8',
  crema: '#FFF3D6',
  blanco: '#FFFFFF',

  agua: '#5CC8F2',
  aguaOscura: '#2F9ED4',
  cristal: '#E8F7FF'
};

// Contorno estándar del estilo: grueso, redondeado y del mismo azul oscuro
// que usa el dibujo de Max. Se pasa como atributos sueltos para poder
// aplicarlo a cualquier forma.
export function trazo(grosor = 6, color = COLOR.contorno) {
  return `stroke="${color}" stroke-width="${grosor}" stroke-linejoin="round" stroke-linecap="round"`;
}

export function defsComunes() {
  return `
    <filter id="desenfoqueSuave" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="18"/>
    </filter>
    <filter id="desenfoqueFuerte" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="48"/>
    </filter>
    <filter id="desenfoqueCorto" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="6"/>
    </filter>`;
}

export function degradadoVertical(id, paradas) {
  const stops = paradas
    .map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`)
    .join('');
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>`;
}

export function degradadoRadial(id, paradas, { cx = 0.5, cy = 0.5, r = 0.6 } = {}) {
  const stops = paradas
    .map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`)
    .join('');
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops}</radialGradient>`;
}

// --- Primitivas de paisaje ------------------------------------------------

// Nube de tres lóbulos con panza más oscura: el truco más barato para que
// un cielo plano deje de parecer un fondo de color.
export function nube(x, y, escala = 1, opacidad = 1) {
  const s = escala;
  return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${opacidad}">
    <path d="M-120 20 Q-150 20 -150 -6 Q-150 -34 -116 -34 Q-104 -72 -62 -72 Q-24 -72 -12 -44
             Q4 -66 36 -58 Q70 -50 72 -16 Q108 -14 108 14 Q108 20 100 20 Z"
          fill="${COLOR.nube}"/>
    <path d="M-120 20 Q-150 20 -150 -6 Q-128 2 -96 0 Q-50 -2 -6 -10 Q46 -20 100 -4 Q108 0 108 14
             Q108 20 100 20 Z"
          fill="${COLOR.nubeSombra}" opacity="0.65"/>
  </g>`;
}

// Colina redondeada. Se dibuja como un arco ancho cortado por la base, de
// modo que varias superpuestas construyen profundidad sin una sola línea.
export function colina(cx, base, ancho, alto, color) {
  const mitad = ancho / 2;
  return `<path d="M${cx - mitad} ${base} Q${cx - mitad * 0.5} ${base - alto} ${cx} ${base - alto}
                   Q${cx + mitad * 0.5} ${base - alto} ${cx + mitad} ${base} Z" fill="${color}"/>`;
}

// Árbol de copa redonda, con contorno y una luz en la parte de arriba.
export function arbol(x, base, altura = 220, { copa = COLOR.pastoOscuro, luz = COLOR.pasto } = {}) {
  const anchoTronco = altura * 0.13;
  const radioCopa = altura * 0.36;
  const yCopa = base - altura + radioCopa * 0.7;
  return `<g>
    <rect x="${x - anchoTronco / 2}" y="${base - altura * 0.52}" width="${anchoTronco}" height="${altura * 0.52}"
          rx="${anchoTronco * 0.35}" fill="${COLOR.tronco}" ${trazo(5)}/>
    <circle cx="${x}" cy="${yCopa}" r="${radioCopa}" fill="${copa}" ${trazo(6)}/>
    <circle cx="${x - radioCopa * 0.55}" cy="${yCopa + radioCopa * 0.42}" r="${radioCopa * 0.6}" fill="${copa}" ${trazo(6)}/>
    <circle cx="${x + radioCopa * 0.55}" cy="${yCopa + radioCopa * 0.42}" r="${radioCopa * 0.6}" fill="${copa}" ${trazo(6)}/>
    <circle cx="${x - radioCopa * 0.3}" cy="${yCopa - radioCopa * 0.3}" r="${radioCopa * 0.42}" fill="${luz}"/>
  </g>`;
}

export function arbusto(x, base, ancho = 160, color = COLOR.pastoOscuro) {
  const r = ancho * 0.3;
  return `<g>
    <circle cx="${x - r * 0.8}" cy="${base - r * 0.6}" r="${r * 0.85}" fill="${color}" ${trazo(5)}/>
    <circle cx="${x + r * 0.8}" cy="${base - r * 0.55}" r="${r * 0.8}" fill="${color}" ${trazo(5)}/>
    <circle cx="${x}" cy="${base - r}" r="${r}" fill="${color}" ${trazo(5)}/>
  </g>`;
}

export function flor(x, y, color = COLOR.amarillo, escala = 1) {
  const petalos = [0, 72, 144, 216, 288]
    .map((grados) => {
      const rad = (grados * Math.PI) / 180;
      return `<ellipse cx="${Math.cos(rad) * 11}" cy="${Math.sin(rad) * 11}" rx="8" ry="10"
               transform="rotate(${grados})" fill="${color}"/>`;
    })
    .join('');
  return `<g transform="translate(${x} ${y}) scale(${escala})">${petalos}
    <circle cx="0" cy="0" r="6" fill="${COLOR.crema}"/></g>`;
}

// Sol con halo. El halo es un círculo desenfocado, no un destello animado:
// CLAUDE.md prohíbe más de 3 destellos por segundo y aquí no parpadea nada.
export function sol(x, y, radio = 90) {
  return `<g>
    <circle cx="${x}" cy="${y}" r="${radio * 2.1}" fill="${COLOR.solHalo}" opacity="0.45" filter="url(#desenfoqueFuerte)"/>
    <circle cx="${x}" cy="${y}" r="${radio}" fill="${COLOR.sol}"/>
    <circle cx="${x - radio * 0.28}" cy="${y - radio * 0.28}" r="${radio * 0.55}" fill="${COLOR.solHalo}" opacity="0.7"/>
  </g>`;
}

export function luna(x, y, radio = 80) {
  return `<g>
    <circle cx="${x}" cy="${y}" r="${radio * 2.2}" fill="${COLOR.luna}" opacity="0.22" filter="url(#desenfoqueFuerte)"/>
    <circle cx="${x}" cy="${y}" r="${radio}" fill="${COLOR.luna}"/>
    <circle cx="${x + radio * 0.3}" cy="${y - radio * 0.22}" r="${radio * 0.16}" fill="#E7DCBC" opacity="0.8"/>
    <circle cx="${x - radio * 0.28}" cy="${y + radio * 0.3}" r="${radio * 0.12}" fill="#E7DCBC" opacity="0.7"/>
  </g>`;
}

// Estrellas repartidas con un generador determinista: la misma semilla da
// siempre el mismo cielo, así que regenerar el arte no cambia la imagen.
export function estrellas(cantidad, { ancho, alto, semilla = 7 }) {
  let s = semilla;
  const aleatorio = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  const piezas = [];
  for (let i = 0; i < cantidad; i += 1) {
    const x = aleatorio() * ancho;
    const y = aleatorio() * alto;
    const r = 2 + aleatorio() * 3.5;
    piezas.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#FFFFFF" opacity="${(0.4 + aleatorio() * 0.6).toFixed(2)}"/>`);
  }
  return piezas.join('');
}

// Sombra de contacto: lo que hace que un objeto se lea apoyado en el suelo
// y no pegado sobre el fondo. Es la diferencia entre "plano" y "con cuerpo".
export function sombraContacto(x, y, rx, ry = rx * 0.26, opacidad = 0.28) {
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#0B0E14" opacity="${opacidad}" filter="url(#desenfoqueSuave)"/>`;
}

// Viñeta: oscurece las esquinas para que la mirada caiga en el centro, que
// es donde está Max. Va siempre en la última capa del fondo.
export function vineta(ancho, alto, fuerza = 0.3) {
  return `<rect width="${ancho}" height="${alto}" fill="url(#vineta)" opacity="${fuerza}"/>`;
}

export function defsVineta() {
  return `<radialGradient id="vineta" cx="0.5" cy="0.48" r="0.78">
    <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000000" stop-opacity="1"/>
  </radialGradient>`;
}

export function svg(ancho, alto, defs, cuerpo) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}">
  <defs>${defsComunes()}${defsVineta()}${defs}</defs>
  ${cuerpo}
</svg>`;
}
