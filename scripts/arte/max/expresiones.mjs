// Las ocho expresiones de Max (panel 3 de la referencia maestra), cada una
// partida en TRES piezas intercambiables: ojos, cejas y boca.
//
// Que sean tres y no una sola cara es lo que permite hablar sin dejar de
// mirar, o cerrar los ojos de sueño mientras la boca bosteza, sin
// reconstruir la cabeza (requisito §7 del encargo). La cara, la máscara y el
// pelo nunca se tocan: por eso Max sigue siendo Max en las ocho.
import { PALETA, TRAZO } from './paleta.mjs';
import { luz, ovaloD, path, surco } from './trazos.mjs';
import { CABEZA, EJE, LATERAL } from './esqueleto.mjs';

export const LISTA_EXPRESIONES = [
  'alegria',
  'sorpresa',
  'preocupado',
  'esfuerzo',
  'cansancio',
  'sueno',
  'risa',
  'celebracion'
];

// Punto de la cara en cada vista. La lateral solo muestra un ojo y media
// boca: es la misma expresión, girada, no otra cara.
function geometria(vista) {
  if (vista === 'lateral') {
    const cx = LATERAL.cabezaCx;
    return {
      cx,
      ojos: [[cx + 92, CABEZA.ojoY]],
      rxOjo: 50,
      ryOjo: 44,
      bocaX: cx + 86,
      bocaY: CABEZA.bocaY + 8,
      escala: 0.62
    };
  }
  const cx = CABEZA.cx;
  const sep = CABEZA.ojoSeparacion;
  return {
    cx,
    ojos: [
      [cx - sep, CABEZA.ojoY],
      [cx + sep, CABEZA.ojoY]
    ],
    rxOjo: 74,
    ryOjo: 60,
    bocaX: cx,
    bocaY: CABEZA.bocaY,
    escala: 1
  };
}

// --- OJOS ------------------------------------------------------------------

function ojoAbierto(x, y, rx, ry, { mirada = 0, apertura = 1, iris = 36 } = {}) {
  const ryReal = ry * apertura;
  return [
    path(ovaloD(x, y, rx, ryReal), { fill: PALETA.blanco, strokeWidth: TRAZO.detalle }),
    path(ovaloD(x + mirada, y + ryReal * 0.08, iris, Math.min(iris, ryReal * 0.82)), {
      fill: PALETA.ojoIris,
      stroke: null
    }),
    path(ovaloD(x + mirada, y + ryReal * 0.1, iris * 0.56, Math.min(iris * 0.56, ryReal * 0.6)), {
      fill: PALETA.ojoPupila,
      stroke: null
    }),
    luz(ovaloD(x + mirada - iris * 0.4, y - ryReal * 0.3, iris * 0.3, iris * 0.26), { opacidad: 0.95 })
  ].join('\n');
}

function ojoCerradoFeliz(x, y, rx) {
  return path(`M ${x - rx} ${y + 12} C ${x - rx * 0.5} ${y - 32}, ${x + rx * 0.5} ${y - 32}, ${x + rx} ${y + 12}`, {
    stroke: PALETA.ojoPupila,
    strokeWidth: TRAZO.pieza,
    fill: 'none',
    cap: 'round'
  });
}

function ojoCerradoDormido(x, y, rx) {
  return path(`M ${x - rx} ${y - 8} C ${x - rx * 0.5} ${y + 28}, ${x + rx * 0.5} ${y + 28}, ${x + rx} ${y - 8}`, {
    stroke: PALETA.ojoPupila,
    strokeWidth: TRAZO.pieza,
    fill: 'none',
    cap: 'round'
  });
}

function ojoApretado(x, y, rx) {
  return [
    path(`M ${x - rx} ${y - 14} L ${x} ${y + 6} L ${x + rx} ${y - 14}`, {
      stroke: PALETA.ojoPupila,
      strokeWidth: TRAZO.pieza,
      fill: 'none',
      cap: 'round'
    })
  ].join('\n');
}

export function ojos(expresion, vista) {
  if (vista === 'posterior') return '';
  const g = geometria(vista);
  const dibujar = (fn) => g.ojos.map(([x, y]) => fn(x, y)).join('\n');

  switch (expresion) {
    case 'sorpresa':
      return dibujar((x, y) => ojoAbierto(x, y, g.rxOjo, g.ryOjo * 1.1, { iris: 32 }));
    case 'preocupado':
      return dibujar((x, y) => ojoAbierto(x, y, g.rxOjo, g.ryOjo * 0.86, { iris: 33, mirada: -5 }));
    case 'esfuerzo':
      return dibujar((x, y) => ojoApretado(x, y, g.rxOjo * 0.86));
    case 'cansancio':
      return dibujar((x, y) => ojoAbierto(x, y, g.rxOjo, g.ryOjo, { apertura: 0.5, iris: 33 }));
    case 'sueno':
      return dibujar((x, y) => ojoCerradoDormido(x, y, g.rxOjo * 0.86));
    case 'risa':
      return dibujar((x, y) => ojoCerradoFeliz(x, y, g.rxOjo * 0.86));
    case 'celebracion':
      // Un ojo guiñando, como en la referencia.
      return g.ojos
        .map(([x, y], indice) =>
          indice === 0 && g.ojos.length > 1
            ? ojoAbierto(x, y, g.rxOjo, g.ryOjo, { iris: 36 })
            : ojoCerradoFeliz(x, y, g.rxOjo * 0.86)
        )
        .join('\n');
    case 'alegria':
    default:
      return dibujar((x, y) => ojoAbierto(x, y, g.rxOjo, g.ryOjo, { iris: 36 }));
  }
}

// --- CEJAS -----------------------------------------------------------------
// Las cejas van sobre la máscara (como en la referencia): son el músculo de
// la expresión, y sin ellas las ocho caras se parecerían demasiado.

function ceja(x, y, ancho, { inclinacion = 0, curva = -14 } = {}) {
  const dx = (ancho / 2) * Math.cos((inclinacion * Math.PI) / 180);
  const dy = (ancho / 2) * Math.sin((inclinacion * Math.PI) / 180);
  return path(`M ${x - dx} ${y - dy} Q ${x} ${y + curva} ${x + dx} ${y + dy}`, {
    stroke: PALETA.cabelloSombra,
    strokeWidth: TRAZO.pieza + 3,
    fill: 'none',
    cap: 'round'
  });
}

function gota(x, y) {
  return [
    path(`M ${x} ${y - 34} C ${x + 22} ${y - 4}, ${x + 20} ${y + 24}, ${x} ${y + 26} C ${x - 20} ${y + 24}, ${x - 22} ${y - 4}, ${x} ${y - 34} Z`, {
      fill: '#8FD3F4',
      strokeWidth: TRAZO.fino
    }),
    luz(ovaloD(x - 6, y + 6, 6, 9), { opacidad: 0.8 })
  ].join('\n');
}

export function cejas(expresion, vista) {
  if (vista === 'posterior') return '';
  const g = geometria(vista);
  const yCeja = CABEZA.ojoY - 66;
  const ancho = 104 * g.escala;
  const piezas = [];

  const porLado = (inclinacionIzq, curva = -14) => {
    g.ojos.forEach(([x], indice) => {
      const esIzquierdaPantalla = indice === 0 && g.ojos.length > 1;
      const inclinacion = esIzquierdaPantalla ? inclinacionIzq : -inclinacionIzq;
      piezas.push(ceja(x, yCeja, ancho, { inclinacion, curva }));
    });
  };

  switch (expresion) {
    case 'sorpresa':
      porLado(6, -26);
      break;
    case 'preocupado':
      porLado(-16, -4);
      break;
    case 'esfuerzo':
      porLado(20, 2);
      break;
    case 'cansancio':
      porLado(-10, -2);
      piezas.push(gota(g.cx + 188 * g.escala, CABEZA.mascaraY - 64));
      break;
    case 'sueno':
      porLado(-6, -8);
      break;
    case 'risa':
      porLado(2, -22);
      break;
    case 'celebracion':
      porLado(4, -24);
      break;
    case 'alegria':
    default:
      porLado(0, -18);
      break;
  }

  if (expresion === 'esfuerzo') piezas.push(gota(g.cx + 188 * g.escala, CABEZA.mascaraY - 70));

  return piezas.join('\n');
}

// --- BOCA ------------------------------------------------------------------

function bocaAbierta(x, y, ancho, alto, { lengua = true, dientes = true } = {}) {
  const d = `M ${x - ancho} ${y - alto * 0.3}
    C ${x - ancho * 0.6} ${y - alto * 0.55}, ${x + ancho * 0.6} ${y - alto * 0.55}, ${x + ancho} ${y - alto * 0.3}
    C ${x + ancho * 0.9} ${y + alto}, ${x - ancho * 0.9} ${y + alto}, ${x - ancho} ${y - alto * 0.3} Z`;
  const partes = [path(d, { fill: PALETA.bocaInterior, strokeWidth: TRAZO.pieza })];
  if (dientes) {
    partes.push(
      path(
        `M ${x - ancho * 0.88} ${y - alto * 0.3} C ${x - ancho * 0.55} ${y - alto * 0.5}, ${x + ancho * 0.55} ${y - alto * 0.5}, ${x + ancho * 0.88} ${y - alto * 0.3}
         C ${x + ancho * 0.7} ${y - alto * 0.02}, ${x - ancho * 0.7} ${y - alto * 0.02}, ${x - ancho * 0.88} ${y - alto * 0.3} Z`,
        { fill: PALETA.diente, stroke: null }
      )
    );
  }
  if (lengua) {
    partes.push(path(ovaloD(x, y + alto * 0.55, ancho * 0.44, alto * 0.34), { fill: PALETA.lengua, stroke: null }));
  }
  return partes.join('\n');
}

export function boca(expresion, vista) {
  if (vista === 'posterior') return '';
  const g = geometria(vista);
  const x = g.bocaX;
  const y = g.bocaY;
  const k = g.escala;

  switch (expresion) {
    case 'sorpresa':
      return path(ovaloD(x, y + 10, 42 * k, 52 * k), { fill: PALETA.bocaInterior, strokeWidth: TRAZO.pieza });
    case 'preocupado':
      return path(`M ${x - 62 * k} ${y + 26} C ${x - 24 * k} ${y - 16}, ${x + 24 * k} ${y - 16}, ${x + 62 * k} ${y + 26}`, {
        stroke: PALETA.ojoPupila,
        strokeWidth: TRAZO.pieza,
        fill: 'none',
        cap: 'round'
      });
    case 'esfuerzo':
      // Dientes apretados: la boca del que está haciendo fuerza.
      return [
        path(`M ${x - 78 * k} ${y - 6} L ${x + 78 * k} ${y - 6} L ${x + 64 * k} ${y + 40} L ${x - 64 * k} ${y + 40} Z`, {
          fill: PALETA.bocaInterior,
          strokeWidth: TRAZO.pieza
        }),
        path(`M ${x - 70 * k} ${y + 2} L ${x + 70 * k} ${y + 2} L ${x + 62 * k} ${y + 20} L ${x - 62 * k} ${y + 20} Z`, {
          fill: PALETA.diente,
          stroke: null
        }),
        surco(`M ${x - 36 * k} ${y + 2} L ${x - 36 * k} ${y + 20}`, { ancho: TRAZO.fino, opacidad: 0.5 }),
        surco(`M ${x + 36 * k} ${y + 2} L ${x + 36 * k} ${y + 20}`, { ancho: TRAZO.fino, opacidad: 0.5 })
      ].join('\n');
    case 'cansancio':
      return path(`M ${x - 54 * k} ${y + 18} C ${x - 20 * k} ${y - 10}, ${x + 20 * k} ${y - 10}, ${x + 54 * k} ${y + 18}`, {
        stroke: PALETA.ojoPupila,
        strokeWidth: TRAZO.pieza,
        fill: 'none',
        cap: 'round'
      });
    case 'sueno':
      // Bostezo: óvalo alto, sin dientes.
      return [
        path(ovaloD(x, y + 16, 46 * k, 56 * k), { fill: PALETA.bocaInterior, strokeWidth: TRAZO.pieza }),
        path(ovaloD(x, y + 42, 26 * k, 18 * k), { fill: PALETA.lengua, stroke: null })
      ].join('\n');
    case 'risa':
      return bocaAbierta(x, y + 8, 92 * k, 64 * k, { lengua: true, dientes: true });
    case 'celebracion':
      return bocaAbierta(x, y + 6, 86 * k, 58 * k, { lengua: true, dientes: true });
    case 'alegria':
    default:
      return bocaAbierta(x, y, 76 * k, 46 * k, { lengua: true, dientes: true });
  }
}

// Boca de "hablando": dos fonemas que la animación alterna para que Max
// mueva la boca cuando habla (§8 del encargo, animación `hablar`).
export function bocaHabla(fase, vista) {
  if (vista === 'posterior') return '';
  const g = geometria(vista);
  const k = g.escala;
  if (fase === 'cerrada') {
    return path(`M ${g.bocaX - 56 * k} ${g.bocaY + 4} C ${g.bocaX - 20 * k} ${g.bocaY + 30}, ${g.bocaX + 20 * k} ${g.bocaY + 30}, ${g.bocaX + 56 * k} ${g.bocaY + 4}`, {
      stroke: PALETA.ojoPupila,
      strokeWidth: TRAZO.pieza,
      fill: 'none',
      cap: 'round'
    });
  }
  return bocaAbierta(g.bocaX, g.bocaY + 4, 58 * k, 44 * k, { lengua: true, dientes: false });
}
