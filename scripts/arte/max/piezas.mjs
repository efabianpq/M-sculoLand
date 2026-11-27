// Las piezas del personaje, dibujadas SIEMPRE en coordenadas del lienzo
// común (1536 × 2048). Cada función devuelve el SVG de una pieza suelta; el
// generador la recorta a su caja de alfa y anota el pivote, así que la pose
// de reposo del rig articulado es, píxel a píxel, la misma que el dibujo
// completo. Nadie tiene que cuadrar nada a ojo.
//
// Cada pieza lleva contorno grueso, color base, sombra y luz, con la luz
// SIEMPRE arriba-izquierda: es lo que hace que medio centenar de piezas
// sueltas parezcan un único dibujo (criterio §14 del encargo).
import { PALETA, TRAZO } from './paleta.mjs';
import { capsulaD, grupo, husoD, luz, ovaloD, path, sombra, surco } from './trazos.mjs';
import { ALTURAS as A, CABEZA, EJE, GROSORES, LATERAL as LAT, SUELO, articulacion, signo } from './esqueleto.mjs';

const J = (nombre, ctx) => articulacion(nombre, ctx);

// Las piezas "lejanas" de la vista lateral (el brazo y la pierna del otro
// lado) se oscurecen un punto: profundidad sin dibujar nada nuevo.
function oscurecer(contenido) {
  return grupo(contenido, { opacity: 0.86 });
}

// --- CABEZA ---------------------------------------------------------------

// Cabello trasero: la masa que define la silueta. En frontal asoma por
// detrás de la cara; en posterior es casi toda la cabeza.
export function cabelloTrasero({ vista }) {
  const { cx, cy, cabelloCy, cabelloRx } = CABEZA;

  if (vista === 'posterior') {
    const d = `M ${cx - cabelloRx} ${cabelloCy + 22}
      C ${cx - cabelloRx - 4} ${cabelloCy - 190}, ${cx + cabelloRx + 4} ${cabelloCy - 190}, ${cx + cabelloRx} ${cabelloCy + 22}
      C ${cx + cabelloRx - 6} ${cabelloCy + 152}, ${cx + 158} ${cabelloCy + 216}, ${cx + 82} ${cabelloCy + 224}
      C ${cx + 56} ${cabelloCy + 252}, ${cx - 56} ${cabelloCy + 252}, ${cx - 82} ${cabelloCy + 224}
      C ${cx - 158} ${cabelloCy + 216}, ${cx - cabelloRx + 6} ${cabelloCy + 152}, ${cx - cabelloRx} ${cabelloCy + 22} Z`;
    return [
      path(d, { fill: PALETA.cabello, strokeWidth: TRAZO.silueta }),
      luz(
        `M ${cx - 118} ${cabelloCy - 96} C ${cx - 40} ${cabelloCy - 150}, ${cx + 70} ${cabelloCy - 140}, ${cx + 120} ${cabelloCy - 70}
         C ${cx + 50} ${cabelloCy - 104}, ${cx - 46} ${cabelloCy - 100}, ${cx - 118} ${cabelloCy - 96} Z`,
        { color: PALETA.cabelloLuz, opacidad: 0.7 }
      ),
      // Mechones marcados con surcos, no con bordes: la referencia tiene pelo
      // con veta, no un casco liso.
      surco(`M ${cx - 130} ${cabelloCy - 40} C ${cx - 90} ${cabelloCy + 60}, ${cx - 80} ${cabelloCy + 140}, ${cx - 96} ${cabelloCy + 192}`, { opacidad: 0.4 }),
      surco(`M ${cx + 130} ${cabelloCy - 40} C ${cx + 90} ${cabelloCy + 60}, ${cx + 80} ${cabelloCy + 140}, ${cx + 96} ${cabelloCy + 192}`, { opacidad: 0.4 }),
      surco(`M ${cx} ${cabelloCy - 118} C ${cx + 10} ${cabelloCy - 20}, ${cx + 6} ${cabelloCy + 110}, ${cx} ${cabelloCy + 204}`, { opacidad: 0.3 })
    ].join('\n');
  }

  if (vista === 'lateral') {
    const hx = LAT.cabezaCx;
    const d = `M ${hx + 172} ${cy - 128}
      C ${hx + 130} ${cy - 248}, ${hx - 120} ${cy - 266}, ${hx - 196} ${cy - 110}
      C ${hx - 236} ${cy + 30}, ${hx - 184} ${cy + 140}, ${hx - 112} ${cy + 180}
      C ${hx - 150} ${cy + 60}, ${hx - 152} ${cy - 56}, ${hx - 74} ${cy - 124}
      C ${hx + 10} ${cy - 196}, ${hx + 128} ${cy - 158}, ${hx + 172} ${cy - 128} Z`;
    return [
      path(d, { fill: PALETA.cabello, strokeWidth: TRAZO.silueta }),
      luz(
        `M ${hx - 150} ${cy - 150} C ${hx - 60} ${cy - 228}, ${hx + 70} ${cy - 208}, ${hx + 140} ${cy - 150}
         C ${hx + 40} ${cy - 184}, ${hx - 76} ${cy - 186}, ${hx - 150} ${cy - 150} Z`,
        { color: PALETA.cabelloLuz, opacidad: 0.65 }
      )
    ].join('\n');
  }

  // Frontal: masa de pelo que rodea la cara por arriba y por los lados.
  const d = `M ${cx - cabelloRx} ${cabelloCy + 70}
    C ${cx - cabelloRx - 10} ${cabelloCy - 140}, ${cx + cabelloRx + 10} ${cabelloCy - 140}, ${cx + cabelloRx} ${cabelloCy + 70}
    C ${cx + cabelloRx - 10} ${cabelloCy + 150}, ${cx + 120} ${cabelloCy + 172}, ${cx} ${cabelloCy + 166}
    C ${cx - 120} ${cabelloCy + 172}, ${cx - cabelloRx + 10} ${cabelloCy + 150}, ${cx - cabelloRx} ${cabelloCy + 70} Z`;
  return [
    path(d, { fill: PALETA.cabello, strokeWidth: TRAZO.silueta }),
    luz(
      `M ${cx - 150} ${cabelloCy - 60} C ${cx - 70} ${cabelloCy - 140}, ${cx + 60} ${cabelloCy - 134}, ${cx + 140} ${cabelloCy - 56}
       C ${cx + 50} ${cabelloCy - 96}, ${cx - 60} ${cabelloCy - 100}, ${cx - 150} ${cabelloCy - 60} Z`,
      { color: PALETA.cabelloLuz, opacidad: 0.65 }
    )
  ].join('\n');
}

// Flequillo con mechones en punta: la firma del peinado de Max. Va POR
// ENCIMA de la máscara, como en la referencia.
export function cabelloFrontal({ vista }) {
  if (vista === 'posterior') return '';
  const cx = vista === 'lateral' ? LAT.cabezaCx : CABEZA.cx;
  const cy = CABEZA.cy;

  if (vista === 'lateral') {
    const d = `M ${cx - 150} ${cy - 150}
      C ${cx - 90} ${cy - 236}, ${cx + 80} ${cy - 230}, ${cx + 148} ${cy - 142}
      C ${cx + 176} ${cy - 164}, ${cx + 198} ${cy - 122}, ${cx + 168} ${cy - 94}
      C ${cx + 120} ${cy - 150}, ${cx + 40} ${cy - 160}, ${cx - 20} ${cy - 128}
      C ${cx - 60} ${cy - 180}, ${cx - 120} ${cy - 120}, ${cx - 150} ${cy - 150} Z`;
    return [
      path(d, { fill: PALETA.cabello, strokeWidth: TRAZO.pieza }),
      luz(
        `M ${cx - 90} ${cy - 176} C ${cx - 20} ${cy - 210}, ${cx + 70} ${cy - 196}, ${cx + 120} ${cy - 150}
         C ${cx + 50} ${cy - 170}, ${cx - 30} ${cy - 180}, ${cx - 90} ${cy - 176} Z`,
        { color: PALETA.cabelloLuz, opacidad: 0.55 }
      )
    ].join('\n');
  }

  // Flequillo barrido con cuatro puntas: el peinado es la mitad de la
  // silueta de Max, así que las puntas son grandes y se leen en miniatura.
  const d = `M ${cx - 218} ${cy - 66}
    C ${cx - 240} ${cy - 160}, ${cx - 184} ${cy - 232}, ${cx - 92} ${cy - 246}
    L ${cx - 140} ${cy - 188}
    C ${cx - 76} ${cy - 258}, ${cx + 12} ${cy - 268}, ${cx + 82} ${cy - 234}
    L ${cx + 28} ${cy - 256}
    C ${cx + 128} ${cy - 258}, ${cx + 194} ${cy - 208}, ${cx + 212} ${cy - 128}
    L ${cx + 164} ${cy - 174}
    C ${cx + 224} ${cy - 132}, ${cx + 236} ${cy - 100}, ${cx + 226} ${cy - 48}
    C ${cx + 194} ${cy - 126}, ${cx + 118} ${cy - 166}, ${cx + 36} ${cy - 156}
    C ${cx - 44} ${cy - 146}, ${cx - 118} ${cy - 114}, ${cx - 168} ${cy - 72}
    C ${cx - 188} ${cy - 56}, ${cx - 204} ${cy - 52}, ${cx - 218} ${cy - 66} Z`;

  return [
    path(d, { fill: PALETA.cabello, strokeWidth: TRAZO.pieza }),
    luz(
      `M ${cx - 150} ${cy - 168} C ${cx - 70} ${cy - 222}, ${cx + 50} ${cy - 226}, ${cx + 128} ${cy - 182}
       C ${cx + 44} ${cy - 198}, ${cx - 70} ${cy - 196}, ${cx - 150} ${cy - 168} Z`,
      { color: PALETA.cabelloLuz, opacidad: 0.6 }
    ),
    surco(`M ${cx - 96} ${cy - 234} C ${cx - 118} ${cy - 190}, ${cx - 140} ${cy - 148}, ${cx - 176} ${cy - 102}`, { opacidad: 0.3 }),
    surco(`M ${cx + 74} ${cy - 232} C ${cx + 118} ${cy - 198}, ${cx + 166} ${cy - 158}, ${cx + 196} ${cy - 108}`, { opacidad: 0.3 }),
    surco(`M ${cx - 10} ${cy - 252} C ${cx + 10} ${cy - 214}, ${cx + 14} ${cy - 184}, ${cx + 8} ${cy - 160}`, { opacidad: 0.24 })
  ].join('\n');
}

export function oreja({ vista, lado }) {
  if (vista === 'posterior') return '';
  const s = signo(lado, vista);

  if (vista === 'lateral') {
    if (lado === 'der') return '';
    const x = LAT.cabezaCx - 26;
    const y = CABEZA.orejaY;
    return [
      path(ovaloD(x, y, 42, 54), { fill: PALETA.piel, strokeWidth: TRAZO.detalle }),
      surco(`M ${x + 10} ${y - 24} C ${x - 14} ${y - 10}, ${x - 14} ${y + 16}, ${x + 8} ${y + 26}`, { opacidad: 0.5 })
    ].join('\n');
  }

  const x = CABEZA.cx + s * CABEZA.orejaX;
  const y = CABEZA.orejaY;
  return [
    path(ovaloD(x, y, 34, 46, { inclinacion: s * 8 }), { fill: PALETA.piel, strokeWidth: TRAZO.detalle }),
    surco(`M ${x + s * 6} ${y - 20} C ${x - s * 8} ${y - 8}, ${x - s * 8} ${y + 12}, ${x + s * 4} ${y + 22}`, { opacidad: 0.45 })
  ].join('\n');
}

// Cara: óvalo de niño, mentón redondo, mejillas marcadas. No es un círculo.
export function cara({ vista }) {
  if (vista === 'posterior') return '';
  const { cy, rx, ry } = CABEZA;
  const cx = vista === 'lateral' ? LAT.cabezaCx : CABEZA.cx;

  if (vista === 'lateral') {
    const d = `M ${cx - 160} ${cy - 160}
      C ${cx + 20} ${cy - 226}, ${cx + 162} ${cy - 142}, ${cx + 172} ${cy - 10}
      C ${cx + 176} ${cy + 22}, ${cx + 198} ${cy + 46}, ${cx + 186} ${cy + 64}
      C ${cx + 178} ${cy + 78}, ${cx + 158} ${cy + 74}, ${cx + 154} ${cy + 92}
      C ${cx + 148} ${cy + 164}, ${cx + 70} ${cy + 198}, ${cx - 14} ${cy + 182}
      C ${cx - 118} ${cy + 162}, ${cx - 172} ${cy + 44}, ${cx - 160} ${cy - 160} Z`;
    return [
      path(d, { fill: PALETA.piel, strokeWidth: TRAZO.silueta }),
      sombra(
        `M ${cx - 160} ${cy - 130} C ${cx - 128} ${cy + 40}, ${cx - 104} ${cy + 140}, ${cx - 24} ${cy + 180}
         C ${cx - 124} ${cy + 162}, ${cx - 172} ${cy + 44}, ${cx - 160} ${cy - 130} Z`,
        { opacidad: 0.14 }
      ),
      luz(ovaloD(cx + 84, cy + 112, 48, 30, { inclinacion: -8 }), { color: PALETA.mejilla, opacidad: 0.38 })
    ].join('\n');
  }

  const d = `M ${cx - rx} ${cy - 50}
    C ${cx - rx} ${cy - 160}, ${cx - 96} ${cy - 206}, ${cx} ${cy - 206}
    C ${cx + 96} ${cy - 206}, ${cx + rx} ${cy - 160}, ${cx + rx} ${cy - 50}
    C ${cx + rx} ${cy + 60}, ${cx + 128} ${cy + ry - 22}, ${cx} ${cy + ry - 6}
    C ${cx - 128} ${cy + ry - 22}, ${cx - rx} ${cy + 60}, ${cx - rx} ${cy - 50} Z`;

  return [
    path(d, { fill: PALETA.piel, strokeWidth: TRAZO.silueta }),
    sombra(
      `M ${cx - 150} ${cy + 70} C ${cx - 120} ${cy + 160}, ${cx + 120} ${cy + 160}, ${cx + 150} ${cy + 70}
       C ${cx + 120} ${cy + 130}, ${cx - 120} ${cy + 130}, ${cx - 150} ${cy + 70} Z`,
      { opacidad: 0.09 }
    ),
    luz(
      `M ${cx - 140} ${cy - 110} C ${cx - 90} ${cy - 170}, ${cx + 30} ${cy - 178}, ${cx + 90} ${cy - 150}
       C ${cx + 10} ${cy - 150}, ${cx - 80} ${cy - 140}, ${cx - 140} ${cy - 110} Z`,
      { opacidad: 0.35 }
    )
  ].join('\n');
}

export function nariz({ vista }) {
  if (vista === 'posterior') return '';
  if (vista === 'lateral') {
    const cx = LAT.cabezaCx;
    const cy = CABEZA.narizY;
    return surco(`M ${cx + 152} ${cy - 34} C ${cx + 180} ${cy - 10}, ${cx + 174} ${cy + 16}, ${cx + 146} ${cy + 22}`, {
      ancho: TRAZO.detalle,
      opacidad: 0.4
    });
  }
  const cx = CABEZA.cx;
  const cy = CABEZA.narizY;
  return [
    path(ovaloD(cx, cy, 26, 20), { fill: PALETA.pielSombra, stroke: null }),
    luz(ovaloD(cx - 7, cy - 6, 12, 8), { opacidad: 0.45 })
  ].join('\n');
}

// Máscara amarilla: antifaz con pico central, como en la referencia. En la
// vista posterior solo se ve la cinta que rodea la cabeza.
export function mascara({ vista }) {
  if (vista === 'posterior') {
    const { cx, cy } = CABEZA;
    const d = `M ${cx - 212} ${cy - 28} C ${cx - 120} ${cy - 58}, ${cx + 120} ${cy - 58}, ${cx + 212} ${cy - 28}
      L ${cx + 212} ${cy + 34} C ${cx + 120} ${cy + 4}, ${cx - 120} ${cy + 4}, ${cx - 212} ${cy + 34} Z`;
    return [
      path(d, { fill: PALETA.amarillo, strokeWidth: TRAZO.pieza }),
      luz(
        `M ${cx - 200} ${cy - 24} C ${cx - 110} ${cy - 50}, ${cx + 110} ${cy - 50}, ${cx + 200} ${cy - 24}
         L ${cx + 200} ${cy - 8} C ${cx + 110} ${cy - 34}, ${cx - 110} ${cy - 34}, ${cx - 200} ${cy - 8} Z`,
        { opacidad: 0.4 }
      )
    ].join('\n');
  }

  if (vista === 'lateral') {
    const cx = LAT.cabezaCx;
    const cy = CABEZA.mascaraY;
    const d = `M ${cx + 180} ${cy + 6}
      C ${cx + 168} ${cy - 56}, ${cx + 60} ${cy - 72}, ${cx - 166} ${cy - 58}
      L ${cx - 172} ${cy + 44}
      C ${cx + 40} ${cy + 58}, ${cx + 154} ${cy + 48}, ${cx + 180} ${cy + 6} Z`;
    const hueco = ovaloD(cx + 92, cy + 4, 62, 50);
    return [
      `<path d="${d} ${hueco}" fill="${PALETA.amarillo}" fill-rule="evenodd" stroke="${PALETA.contorno}" stroke-width="${TRAZO.pieza}" stroke-linejoin="round" />`,
      luz(
        `M ${cx - 154} ${cy - 50} C ${cx + 10} ${cy - 62}, ${cx + 96} ${cy - 58}, ${cx + 156} ${cy - 24}
         C ${cx + 96} ${cy - 40}, ${cx + 10} ${cy - 44}, ${cx - 154} ${cy - 32} Z`,
        { opacidad: 0.4 }
      )
    ].join('\n');
  }

  const cx = CABEZA.cx;
  const cy = CABEZA.mascaraY;
  const sep = CABEZA.ojoSeparacion;
  // Antifaz ancho con pico central hacia abajo, como en la referencia.
  // Es una sola figura con regla "evenodd": los dos huecos son transparentes
  // de verdad, así que los ojos (pieza aparte, por debajo) se ven a través y
  // el borde del hueco hace de contorno del ojo.
  const exterior = `M ${cx - 206} ${cy - 4}
    C ${cx - 214} ${cy - 76}, ${cx - 160} ${cy - 110}, ${cx - 86} ${cy - 104}
    C ${cx - 48} ${cy - 100}, ${cx - 22} ${cy - 84}, ${cx} ${cy - 58}
    C ${cx + 22} ${cy - 84}, ${cx + 48} ${cy - 100}, ${cx + 86} ${cy - 104}
    C ${cx + 160} ${cy - 110}, ${cx + 214} ${cy - 76}, ${cx + 206} ${cy - 4}
    C ${cx + 200} ${cy + 62}, ${cx + 146} ${cy + 92}, ${cx + 84} ${cy + 86}
    C ${cx + 32} ${cy + 80}, ${cx + 12} ${cy + 54}, ${cx} ${cy + 24}
    C ${cx - 12} ${cy + 54}, ${cx - 32} ${cy + 80}, ${cx - 84} ${cy + 86}
    C ${cx - 146} ${cy + 92}, ${cx - 200} ${cy + 62}, ${cx - 206} ${cy - 4} Z`;
  const hueco = (s) => ovaloD(cx + s * sep, cy + 4, 74, 58, { inclinacion: s * -4 });

  return [
    `<path d="${exterior} ${hueco(-1)} ${hueco(1)}" fill="${PALETA.amarillo}" fill-rule="evenodd" stroke="${PALETA.contorno}" stroke-width="${TRAZO.pieza}" stroke-linejoin="round" />`,
    luz(
      `M ${cx - 188} ${cy - 44} C ${cx - 174} ${cy - 88}, ${cx - 112} ${cy - 100}, ${cx - 70} ${cy - 84}
       C ${cx - 116} ${cy - 72}, ${cx - 160} ${cy - 58}, ${cx - 188} ${cy - 44} Z`,
      { opacidad: 0.55 }
    ),
    sombra(
      `M ${cx + 196} ${cy + 18} C ${cx + 190} ${cy + 66}, ${cx + 142} ${cy + 88}, ${cx + 92} ${cy + 84}
       C ${cx + 150} ${cy + 74}, ${cx + 186} ${cy + 52}, ${cx + 196} ${cy + 18} Z`,
      { opacidad: 0.2 }
    )
  ].join('\n');
}

export function cuelloPieza({ vista, estado }) {
  const g = GROSORES[estado];
  const cx = vista === 'lateral' ? LAT.cabezaCx - 24 : EJE;
  return [
    path(capsulaD(cx, A.cuelloY - 46, g.cuello, cx, A.cuelloY + 54, g.cuello - 4), {
      fill: PALETA.piel,
      strokeWidth: TRAZO.detalle
    }),
    sombra(capsulaD(cx, A.cuelloY - 40, g.cuello - 8, cx, A.cuelloY + 22, g.cuello - 14), { opacidad: 0.2 })
  ].join('\n');
}

// --- TORSO ----------------------------------------------------------------

function siluetaTorso({ vista, estado }) {
  const g = GROSORES[estado];
  const collarX = 80;

  if (vista === 'lateral') {
    const f = LAT.frente;
    const b = LAT.espalda;
    return `M ${EJE + f - 20} ${A.cuelloY + 10}
      C ${EJE + f + 32} ${A.hombroY + 10}, ${EJE + f + 36} ${A.pechoY + 90}, ${EJE + f - 6} ${A.cinturaY}
      C ${EJE + f - 28} ${A.caderaY}, ${EJE + f - 10} ${A.entrepierna + 60}, ${EJE + 46} ${A.entrepierna + 104}
      L ${EJE - 74} ${A.entrepierna + 104}
      C ${EJE + b + 30} ${A.entrepierna + 50}, ${EJE + b - 6} ${A.caderaY}, ${EJE + b - 4} ${A.cinturaY}
      C ${EJE + b - 22} ${A.pechoY + 60}, ${EJE + b - 10} ${A.hombroY + 20}, ${EJE + b + 40} ${A.cuelloY + 16}
      Z`;
  }

  const hH = g.torsoHombro;
  const hP = g.torsoPecho;
  const hC = g.torsoCintura;
  const hCa = g.torsoCadera;

  const collarCaida = vista === 'posterior' ? 26 : 64;

  return `M ${EJE - collarX} ${A.cuelloY + 8}
    C ${EJE - collarX - 54} ${A.cuelloY + 22}, ${EJE - hH + 24} ${A.hombroY - 46}, ${EJE - hH} ${A.hombroY + 36}
    C ${EJE - hP - 6} ${A.pechoY + 70}, ${EJE - hP + 10} ${A.cinturaY - 150}, ${EJE - hC} ${A.cinturaY}
    C ${EJE - hC - 16} ${A.cinturonY + 20}, ${EJE - hCa} ${A.caderaY - 10}, ${EJE - hCa} ${A.caderaY + 40}
    C ${EJE - hCa} ${A.entrepierna + 60}, ${EJE - hCa + 30} ${A.entrepierna + 112}, ${EJE - 112} ${A.entrepierna + 120}
    C ${EJE - 60} ${A.entrepierna + 102}, ${EJE - 30} ${A.entrepierna + 12}, ${EJE} ${A.entrepierna + 6}
    C ${EJE + 30} ${A.entrepierna + 12}, ${EJE + 60} ${A.entrepierna + 102}, ${EJE + 112} ${A.entrepierna + 120}
    C ${EJE + hCa - 30} ${A.entrepierna + 112}, ${EJE + hCa} ${A.entrepierna + 60}, ${EJE + hCa} ${A.caderaY + 40}
    C ${EJE + hCa} ${A.caderaY - 10}, ${EJE + hC + 16} ${A.cinturonY + 20}, ${EJE + hC} ${A.cinturaY}
    C ${EJE + hP - 10} ${A.cinturaY - 150}, ${EJE + hP + 6} ${A.pechoY + 70}, ${EJE + hH} ${A.hombroY + 36}
    C ${EJE + hH - 24} ${A.hombroY - 46}, ${EJE + collarX + 54} ${A.cuelloY + 22}, ${EJE + collarX} ${A.cuelloY + 8}
    C ${EJE + 42} ${A.cuelloY + collarCaida}, ${EJE - 42} ${A.cuelloY + collarCaida}, ${EJE - collarX} ${A.cuelloY + 8} Z`;
}

export function torso(ctx) {
  const { vista, estado } = ctx;
  const g = GROSORES[estado];
  const d = siluetaTorso(ctx);
  const idClip = `clip_torso_${vista}_${estado}`;
  const partes = [
    `<defs><clipPath id="${idClip}"><path d="${d}" /></clipPath></defs>`,
    path(d, { fill: PALETA.azul, strokeWidth: TRAZO.silueta })
  ];

  if (vista === 'lateral') {
    partes.push(
      sombra(
        `M ${EJE + LAT.espalda - 10} ${A.hombroY} L ${EJE - 40} ${A.hombroY} L ${EJE - 20} ${A.entrepierna + 96} L ${EJE + LAT.espalda + 10} ${A.entrepierna + 60} Z`,
        { opacidad: 0.2, clip: idClip }
      ),
      luz(
        `M ${EJE + LAT.frente - 30} ${A.hombroY + 20} C ${EJE + LAT.frente + 22} ${A.pechoY}, ${EJE + LAT.frente + 12} ${A.cinturaY - 60}, ${EJE + LAT.frente - 30} ${A.cinturaY}
         L ${EJE + LAT.frente - 78} ${A.cinturaY} C ${EJE + LAT.frente - 40} ${A.pechoY + 40}, ${EJE + LAT.frente - 40} ${A.pechoY - 40}, ${EJE + LAT.frente - 82} ${A.hombroY + 30} Z`,
        { color: PALETA.azulBrillo, opacidad: 0.24, clip: idClip }
      )
    );
    return partes.join('\n');
  }

  const esMusculoso = estado === 'musculoso';
  const hP = g.torsoPecho;

  // Volumen del tronco: luz por la izquierda de pantalla, sombra por la
  // derecha, siempre la misma dirección de luz.
  partes.push(
    luz(
      `M ${EJE - hP + 6} ${A.hombroY + 30} C ${EJE - hP - 10} ${A.pechoY + 120}, ${EJE - hP + 30} ${A.cinturaY - 60}, ${EJE - g.torsoCintura + 10} ${A.cinturaY + 30}
       L ${EJE - g.torsoCintura + 72} ${A.cinturaY + 30} C ${EJE - hP + 80} ${A.cinturaY - 80}, ${EJE - hP + 56} ${A.pechoY}, ${EJE - hP + 64} ${A.hombroY + 26} Z`,
      { color: PALETA.azulBrillo, opacidad: 0.22, clip: idClip }
    ),
    sombra(
      `M ${EJE + hP - 6} ${A.hombroY + 20} C ${EJE + hP + 14} ${A.pechoY + 140}, ${EJE + hP - 20} ${A.cinturaY - 40}, ${EJE + g.torsoCintura - 4} ${A.cinturaY + 40}
       L ${EJE + g.torsoCintura - 78} ${A.cinturaY + 40} C ${EJE + hP - 88} ${A.cinturaY - 80}, ${EJE + hP - 60} ${A.pechoY}, ${EJE + hP - 70} ${A.hombroY + 20} Z`,
      { opacidad: 0.18, clip: idClip }
    )
  );

  if (vista === 'posterior') {
    // Espalda: trapecios y dorsales insinuados con surcos, nunca con bordes.
    partes.push(
      surco(`M ${EJE} ${A.hombroY + 10} C ${EJE + 4} ${A.pechoY + 160}, ${EJE + 2} ${A.cinturaY - 40}, ${EJE} ${A.cinturaY + 30}`, { opacidad: 0.34 }),
      surco(`M ${EJE - 150} ${A.hombroY + 26} C ${EJE - 80} ${A.hombroY + 86}, ${EJE - 40} ${A.hombroY + 98}, ${EJE} ${A.hombroY + 94}`, { opacidad: 0.3 }),
      surco(`M ${EJE + 150} ${A.hombroY + 26} C ${EJE + 80} ${A.hombroY + 86}, ${EJE + 40} ${A.hombroY + 98}, ${EJE} ${A.hombroY + 94}`, { opacidad: 0.3 })
    );
    if (esMusculoso) {
      partes.push(
        sombra(husoD(EJE - 40, A.pechoY + 40, EJE - 172, A.cinturaY - 40, { panza: 0.42 }), { opacidad: 0.15, clip: idClip }),
        sombra(husoD(EJE + 40, A.pechoY + 40, EJE + 172, A.cinturaY - 40, { panza: 0.42 }), { opacidad: 0.15, clip: idClip })
      );
    }
    return partes.join('\n');
  }

  // Frontal: costuras del traje que siguen el cuerpo. No son músculos: los
  // músculos son overlays independientes (§9 del encargo).
  partes.push(
    surco(`M ${EJE - 120} ${A.cuelloY + 54} C ${EJE - 80} ${A.hombroY + 58}, ${EJE - 40} ${A.hombroY + 70}, ${EJE} ${A.hombroY + 66}`, { opacidad: 0.28 }),
    surco(`M ${EJE + 120} ${A.cuelloY + 54} C ${EJE + 80} ${A.hombroY + 58}, ${EJE + 40} ${A.hombroY + 70}, ${EJE} ${A.hombroY + 66}`, { opacidad: 0.28 })
  );

  if (esMusculoso) {
    partes.push(
      surco(`M ${EJE} ${A.pechoY + 120} C ${EJE + 3} ${A.cinturaY - 150}, ${EJE + 3} ${A.cinturaY - 60}, ${EJE} ${A.cinturaY + 10}`, { opacidad: 0.26 })
    );
  }

  return partes.join('\n');
}

// Emblema: la M del pecho. Pieza propia para poder animarla (un latido en la
// celebración) y para que la vista posterior simplemente no la incluya.
export function emblema({ vista, estado }) {
  if (vista === 'posterior') return '';
  const escala = estado === 'musculoso' ? 1 : 0.9;
  const cx = vista === 'lateral' ? EJE + 64 : EJE;
  const cy = A.pechoY + 26;
  const w = 100 * escala * (vista === 'lateral' ? 0.42 : 1);
  const h = 92 * escala;
  const grosor = 33 * escala * (vista === 'lateral' ? 0.5 : 1);

  const d = `M ${cx - w} ${cy + h}
    L ${cx - w} ${cy - h}
    L ${cx - w + grosor * 1.15} ${cy - h}
    L ${cx} ${cy - h + 78 * escala}
    L ${cx + w - grosor * 1.15} ${cy - h}
    L ${cx + w} ${cy - h}
    L ${cx + w} ${cy + h}
    L ${cx + w - grosor} ${cy + h}
    L ${cx + w - grosor} ${cy - h + 50 * escala}
    L ${cx} ${cy - h + 134 * escala}
    L ${cx - w + grosor} ${cy - h + 50 * escala}
    L ${cx - w + grosor} ${cy + h}
    Z`;

  return [
    path(d, { fill: PALETA.amarillo, strokeWidth: TRAZO.pieza }),
    luz(`M ${cx - w + 10} ${cy - h + 12} L ${cx - w + grosor - 8} ${cy - h + 12} L ${cx - w + grosor - 8} ${cy + h - 14} L ${cx - w + 10} ${cy + h - 14} Z`, {
      opacidad: 0.4
    }),
    sombra(
      `M ${cx + w - grosor + 6} ${cy - h + 60 * escala} L ${cx + w - 10} ${cy - h + 14} L ${cx + w - 10} ${cy + h - 14} L ${cx + w - grosor + 8} ${cy + h - 14} Z`,
      { opacidad: 0.16 }
    )
  ].join('\n');
}

export function cinturon({ vista, estado }) {
  const g = GROSORES[estado];
  const y = A.cinturonY;
  const alto = 76;

  if (vista === 'lateral') {
    const d = `M ${EJE + LAT.espalda + 4} ${y - alto / 2} L ${EJE + LAT.frente + 6} ${y - alto / 2 - 10}
      L ${EJE + LAT.frente + 2} ${y + alto / 2 - 4} L ${EJE + LAT.espalda} ${y + alto / 2} Z`;
    return [
      path(d, { fill: PALETA.amarillo, strokeWidth: TRAZO.pieza }),
      path(
        `M ${EJE + LAT.espalda + 2} ${y + 12} L ${EJE + LAT.frente + 4} ${y + 4} L ${EJE + LAT.frente + 3} ${y + 24} L ${EJE + LAT.espalda + 1} ${y + 32} Z`,
        { fill: PALETA.naranja, stroke: null }
      ),
      luz(
        `M ${EJE + LAT.espalda + 10} ${y - alto / 2 + 8} L ${EJE + LAT.frente} ${y - alto / 2 + 2} L ${EJE + LAT.frente} ${y - alto / 2 + 22} L ${EJE + LAT.espalda + 10} ${y - alto / 2 + 28} Z`,
        { opacidad: 0.45 }
      )
    ].join('\n');
  }

  const medio = g.torsoCintura + 20;
  const d = `M ${EJE - medio} ${y - alto / 2}
    C ${EJE - medio + 10} ${y - alto / 2 - 20}, ${EJE + medio - 10} ${y - alto / 2 - 20}, ${EJE + medio} ${y - alto / 2}
    L ${EJE + medio - 4} ${y + alto / 2}
    C ${EJE + medio - 14} ${y + alto / 2 + 18}, ${EJE - medio + 14} ${y + alto / 2 + 18}, ${EJE - medio + 4} ${y + alto / 2} Z`;

  return [
    path(d, { fill: PALETA.amarillo, strokeWidth: TRAZO.pieza }),
    // Franja coral del cinturón, como en la referencia maestra.
    path(
      `M ${EJE - medio + 6} ${y + 12} C ${EJE - 100} ${y + 24}, ${EJE + 100} ${y + 24}, ${EJE + medio - 6} ${y + 12}
       L ${EJE + medio - 6} ${y + 30} C ${EJE + 100} ${y + 42}, ${EJE - 100} ${y + 42}, ${EJE - medio + 6} ${y + 30} Z`,
      { fill: PALETA.naranja, stroke: null }
    ),
    luz(
      `M ${EJE - medio + 10} ${y - alto / 2 + 8} C ${EJE - 100} ${y - alto / 2 - 8}, ${EJE + 100} ${y - alto / 2 - 8}, ${EJE + medio - 10} ${y - alto / 2 + 8}
       L ${EJE + medio - 10} ${y - alto / 2 + 24} C ${EJE + 100} ${y - alto / 2 + 8}, ${EJE - 100} ${y - alto / 2 + 8}, ${EJE - medio + 10} ${y - alto / 2 + 24} Z`,
      { opacidad: 0.5 }
    )
  ].join('\n');
}

// --- BRAZOS ---------------------------------------------------------------

export function brazoSuperior(ctx) {
  const { estado, lado, vista } = ctx;
  const g = GROSORES[estado];
  const [hx, hy] = J('hombro', ctx);
  const [cx, cy] = J('codo', ctx);
  const s = signo(lado, vista);
  const lejano = vista === 'lateral' && lado === 'der';

  const partes = [
    path(capsulaD(hx, hy, g.hombro, cx, cy, g.codo), { fill: PALETA.azul, strokeWidth: TRAZO.pieza }),
    // Deltoide: una cúpula de luz sobre el hombro, más marcada en musculoso.
    luz(ovaloD(hx - s * 14, hy - 18, g.hombro * 0.62, g.hombro * 0.52, { inclinacion: s * 20 }), {
      color: PALETA.azulBrillo,
      opacidad: 0.24 + g.deltoide * 0.14
    }),
    sombra(capsulaD(hx + s * g.hombro * 0.5, hy + 30, g.hombro * 0.38, cx + s * g.codo * 0.45, cy - 20, g.codo * 0.42), {
      opacidad: 0.16
    })
  ];

  if (vista === 'posterior') {
    partes.push(
      surco(`M ${hx + s * 10} ${hy + 64} C ${(hx + cx) / 2 + s * 6} ${(hy + cy) / 2}, ${cx} ${cy - 90}, ${cx} ${cy - 30}`, { opacidad: 0.24 })
    );
  }

  return lejano ? oscurecer(partes.join('\n')) : partes.join('\n');
}

export function antebrazo(ctx) {
  const { estado, lado, vista } = ctx;
  const g = GROSORES[estado];
  const [cx, cy] = J('codo', ctx);
  const [mx, my] = J('muneca', ctx);
  const s = signo(lado, vista);
  const lejano = vista === 'lateral' && lado === 'der';

  const finMangaX = mx - (mx - cx) * 0.12;
  const partes = [
    path(capsulaD(cx, cy, g.codo, mx, my, g.muneca), { fill: PALETA.azul, strokeWidth: TRAZO.pieza }),
    luz(capsulaD(cx - s * 16, cy + 20, g.codo * 0.4, finMangaX - s * 12, my - 56, g.muneca * 0.4), {
      color: PALETA.azulBrillo,
      opacidad: 0.22
    }),
    // Puño amarillo del guante (la referencia lo lleva en los dos brazos).
    path(capsulaD(mx - (mx - cx) * 0.22, my - 76, g.muneca + 13, mx, my + 6, g.muneca + 11), {
      fill: PALETA.amarillo,
      strokeWidth: TRAZO.pieza
    }),
    luz(capsulaD(mx - (mx - cx) * 0.22 - s * 10, my - 66, g.muneca * 0.38, mx - s * 10, my - 6, g.muneca * 0.38), { opacidad: 0.4 })
  ];

  return lejano ? oscurecer(partes.join('\n')) : partes.join('\n');
}

// Mano: guante naranja cerrado en puño, con los nudillos insinuados.
export function mano(ctx) {
  const { estado, lado, vista } = ctx;
  const g = GROSORES[estado];
  const [mx, my] = J('muneca', ctx);
  const [px, py] = J('puno', ctx);
  const s = signo(lado, vista);
  const lejano = vista === 'lateral' && lado === 'der';
  const r = g.puno;

  const d = `M ${mx - r * 0.84} ${my + 10}
    C ${mx - r * 1.04} ${my + 52}, ${px - r * 1.02} ${py - 10}, ${px - r * 0.92} ${py + 26}
    C ${px - r * 0.8} ${py + 66}, ${px + r * 0.8} ${py + 72}, ${px + r * 0.96} ${py + 22}
    C ${px + r * 1.06} ${py - 18}, ${mx + r * 1.02} ${my + 48}, ${mx + r * 0.84} ${my + 10} Z`;

  const partes = [
    path(d, { fill: PALETA.naranja, strokeWidth: TRAZO.pieza }),
    luz(ovaloD(px - s * r * 0.34, py - 2, r * 0.44, r * 0.3, { inclinacion: -10 }), { opacidad: 0.38 }),
    sombra(ovaloD(px + s * r * 0.4, py + 32, r * 0.46, r * 0.3), { opacidad: 0.18 }),
    surco(`M ${px - r * 0.62} ${py + 8} C ${px - r * 0.2} ${py - 10}, ${px + r * 0.2} ${py - 10}, ${px + r * 0.62} ${py + 8}`, { opacidad: 0.4 }),
    surco(`M ${px - r * 0.3} ${py + 14} L ${px - r * 0.26} ${py + 44}`, { opacidad: 0.3 }),
    surco(`M ${px + r * 0.12} ${py + 16} L ${px + r * 0.14} ${py + 46}`, { opacidad: 0.3 })
  ];

  return lejano ? oscurecer(partes.join('\n')) : partes.join('\n');
}

// --- PIERNAS --------------------------------------------------------------

export function muslo(ctx) {
  const { estado, lado, vista } = ctx;
  const g = GROSORES[estado];
  const [cax, cay] = J('cadera', ctx);
  const [rx, ry] = J('rodilla', ctx);
  const s = signo(lado, vista);
  const lejano = vista === 'lateral' && lado === 'der';

  const partes = [
    path(capsulaD(cax, cay, g.cadera, rx, ry, g.rodilla), { fill: PALETA.azul, strokeWidth: TRAZO.pieza }),
    luz(capsulaD(cax - s * 26, cay + 40, g.cadera * 0.4, rx - s * 16, ry - 60, g.rodilla * 0.4), {
      color: PALETA.azulBrillo,
      opacidad: 0.22
    }),
    sombra(capsulaD(cax + s * 36, cay + 60, g.cadera * 0.32, rx + s * 22, ry - 40, g.rodilla * 0.32), { opacidad: 0.16 })
  ];

  if (vista === 'posterior') {
    partes.push(
      surco(`M ${(cax + rx) / 2} ${cay + 130} C ${(cax + rx) / 2 + s * 6} ${(cay + ry) / 2}, ${rx} ${ry - 160}, ${rx} ${ry - 70}`, { opacidad: 0.22 })
    );
  }

  return lejano ? oscurecer(partes.join('\n')) : partes.join('\n');
}

export function pantorrilla(ctx) {
  const { estado, lado, vista } = ctx;
  const g = GROSORES[estado];
  const [rx, ry] = J('rodilla', ctx);
  const [tx, ty] = J('tobillo', ctx);
  const s = signo(lado, vista);
  const lejano = vista === 'lateral' && lado === 'der';

  const partes = [
    path(capsulaD(rx, ry, g.rodilla, tx, ty, g.tobillo), { fill: PALETA.azul, strokeWidth: TRAZO.pieza }),
    luz(capsulaD(rx - s * 18, ry + 40, g.rodilla * 0.38, tx - s * 10, ty - 90, g.tobillo * 0.38), {
      color: PALETA.azulBrillo,
      opacidad: 0.22
    }),
    // Rodilla: un pliegue, no un círculo pegado encima.
    surco(`M ${rx - g.rodilla * 0.66} ${ry + 8} C ${rx - g.rodilla * 0.3} ${ry + 36}, ${rx + g.rodilla * 0.3} ${ry + 36}, ${rx + g.rodilla * 0.66} ${ry + 8}`, {
      opacidad: 0.28
    })
  ];

  return lejano ? oscurecer(partes.join('\n')) : partes.join('\n');
}

// Bota amarilla con puntera coral. Arranca en el tobillo para NO tapar la
// zona muscular de la pantorrilla (caja 1610–1870 de muscles.js): la
// referencia la lleva más alta, pero ahí taparía un músculo que los niños
// tienen que poder tocar.
export function bota(ctx) {
  const { estado, lado, vista } = ctx;
  const g = GROSORES[estado];
  const [tx, ty] = J('tobillo', ctx);
  const s = signo(lado, vista);
  const lejano = vista === 'lateral' && lado === 'der';
  const yCana = A.botaY;
  const yPlanta = SUELO - 6;
  const dir = vista === 'lateral' ? 1 : s;
  const r = g.tobillo + 28;
  const punta = vista === 'lateral' ? 178 : 128;
  // El talón no puede cruzar el eje: si se pasa, las dos botas se montan.
  const talon = vista === 'lateral' ? -94 : -72;

  // Caña + pie en una sola silueta: sube recta desde el tobillo y se abre
  // hacia la punta, con el talón redondo. Un solo contorno, sin costuras.
  const d = `M ${tx - r} ${yCana}
    C ${tx - r - 6} ${yCana + 90}, ${tx + dir * talon * 0.9} ${yPlanta - 86}, ${tx + dir * talon} ${yPlanta - 44}
    C ${tx + dir * (talon - 4)} ${yPlanta - 10}, ${tx + dir * (talon + 14)} ${yPlanta + 2}, ${tx + dir * (talon + 40)} ${yPlanta + 2}
    L ${tx + dir * (punta - 46)} ${yPlanta + 2}
    C ${tx + dir * (punta + 2)} ${yPlanta + 2}, ${tx + dir * (punta + 10)} ${yPlanta - 36}, ${tx + dir * (punta - 36)} ${yPlanta - 72}
    C ${tx + dir * (r + 26)} ${yPlanta - 118}, ${tx + dir * (r + 10)} ${yCana + 80}, ${tx + r} ${yCana}
    Z`;

  const partes = [
    path(d, { fill: PALETA.amarillo, strokeWidth: TRAZO.silueta }),
    // Suela y puntera coral: el apoyo que ancla a Max en el suelo.
    path(
      `M ${tx + dir * (talon + 4)} ${yPlanta - 28}
       C ${tx + dir * (talon + 2)} ${yPlanta - 4}, ${tx + dir * (talon + 26)} ${yPlanta + 2}, ${tx + dir * (talon + 44)} ${yPlanta + 2}
       L ${tx + dir * (punta - 46)} ${yPlanta + 2}
       C ${tx + dir * (punta + 2)} ${yPlanta + 2}, ${tx + dir * (punta + 8)} ${yPlanta - 40}, ${tx + dir * (punta - 38)} ${yPlanta - 70}
       C ${tx + dir * (punta - 56)} ${yPlanta - 44}, ${tx + dir * (talon + 40)} ${yPlanta - 20}, ${tx + dir * (talon + 4)} ${yPlanta - 28} Z`,
      { fill: PALETA.naranja, strokeWidth: TRAZO.detalle }
    ),
    // Vuelta de la caña: la banda coral del borde superior.
    path(
      `M ${tx - r - 2} ${yCana + 2} C ${tx - 24} ${yCana - 28}, ${tx + 24} ${yCana - 28}, ${tx + r + 2} ${yCana + 2}
       L ${tx + r - 1} ${yCana + 34} C ${tx + 24} ${yCana + 6}, ${tx - 24} ${yCana + 6}, ${tx - r + 1} ${yCana + 34} Z`,
      { fill: PALETA.naranja, strokeWidth: TRAZO.detalle }
    ),
    luz(
      `M ${tx - r + 6} ${yCana + 64} C ${tx - r + 2} ${yPlanta - 110}, ${tx - 52} ${yPlanta - 78}, ${tx - 44} ${yPlanta - 44}
       L ${tx - 78} ${yPlanta - 46} C ${tx - r - 10} ${yPlanta - 86}, ${tx - r - 10} ${yCana + 70}, ${tx - r + 6} ${yCana + 64} Z`,
      { opacidad: 0.38 }
    )
  ];

  return lejano ? oscurecer(partes.join('\n')) : partes.join('\n');
}

// Sombra de contacto: elipse blanda sobre la línea de suelo.
export function sombraSuelo({ estado, vista }) {
  const ancho = vista === 'lateral' ? 250 : estado === 'musculoso' ? 332 : 302;
  return [
    path(ovaloD(EJE, SUELO + 10, ancho, 46), { fill: PALETA.sombraSuelo, fillOpacity: 0.2, stroke: null }),
    path(ovaloD(EJE, SUELO + 10, ancho * 0.64, 30), { fill: PALETA.sombraSuelo, fillOpacity: 0.16, stroke: null })
  ].join('\n');
}
