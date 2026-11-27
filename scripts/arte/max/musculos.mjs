// Los 16 overlays musculares, redibujados para el Max nuevo.
//
// Tres decisiones que vale la pena dejar escritas:
//
// 1. El músculo crece DEBAJO del traje, no sobre la piel: por eso se pinta
//    en azul claro con luz y sombra, y no en color carne. Lo que el niño ve
//    es la tela abultándose, que es lo que pasa de verdad.
// 2. La forma se construye sobre el EJE de la extremidad (las mismas
//    articulaciones que dibujan el brazo), no sobre el centro de la caja:
//    así el bulto queda encima del brazo y no flotando al lado.
// 3. Cada pieza lleva un filo del color de su zona, el mismo del botón del
//    panel. El color nunca es el único portador de información: el número y
//    el ícono siguen mandando (CLAUDE.md, mejora M8).
//
// La caja de alfa resultante tiene que caber dentro de `cajaEsperada` de
// src/data/muscles.js (regla V7 del validador). El generador lo comprueba al
// exportar, así que un músculo mal puesto rompe la construcción, no el
// ensayo general.
import { PALETA, TRAZO } from './paleta.mjs';
import { husoD, luz, ovaloD, path, sombra, surco } from './trazos.mjs';
import { ALTURAS as A, EJE, articulacion, signo } from './esqueleto.mjs';

const MUSCULO = {
  base: PALETA.azulLuz,
  luzColor: PALETA.azulBrillo,
  sombraColor: PALETA.azulProfundo
};

// Punto a lo largo del eje de una extremidad.
function enEje([ax, ay], [bx, by], t) {
  return [ax + (bx - ax) * t, ay + (by - ay) * t];
}

// Volumen estándar: el huso relleno, su luz arriba-izquierda, su sombra
// abajo-derecha y el filo del color de la zona. Todas las piezas pasan por
// aquí, que es lo que hace que las 16 se sientan de la misma familia.
function volumen(d, color, { opacidadBase = 0.96 } = {}) {
  return [
    path(d, { fill: MUSCULO.base, fillOpacity: opacidadBase, stroke: PALETA.contornoSuave, strokeWidth: TRAZO.fino, strokeOpacity: 0.5 }),
    path(d, { fill: 'none', stroke: color, strokeWidth: TRAZO.fino, strokeOpacity: 0.55 })
  ].join('\n');
}

function brilloSobre(d, escala = 1) {
  return luz(d, { color: MUSCULO.luzColor, opacidad: 0.4 * escala });
}

function hundido(d, escala = 1) {
  return sombra(d, { color: MUSCULO.sombraColor, opacidad: 0.3 * escala });
}

// --- Formas por familia muscular ------------------------------------------

function husoDeExtremidad(ctx, nombreA, nombreB, { desde, hasta, panza, sesgo = 0.5 }) {
  const a = articulacion(nombreA, ctx);
  const b = articulacion(nombreB, ctx);
  const p1 = enEje(a, b, desde);
  const p2 = enEje(a, b, hasta);
  return husoD(p1[0], p1[1], p2[0], p2[1], { panza, sesgo });
}

// Bíceps: huso corto y alto, la panza arriba.
function biceps(ctx, color) {
  const d = husoDeExtremidad(ctx, 'hombro', 'codo', { desde: 0.17, hasta: 0.95, panza: 0.56, sesgo: 0.42 });
  const a = articulacion('hombro', ctx);
  const b = articulacion('codo', ctx);
  const alto = enEje(a, b, 0.38);
  const s = signo(ctx.lado, ctx.vista);
  return [
    volumen(d, color),
    brilloSobre(ovaloD(alto[0] - s * 22, alto[1] - 16, 34, 54, { inclinacion: s * 10 })),
    hundido(ovaloD(alto[0] + s * 26, alto[1] + 44, 26, 56, { inclinacion: s * 10 }), 0.8),
    surco(`M ${enEje(a, b, 0.52)[0]} ${enEje(a, b, 0.52)[1]} C ${enEje(a, b, 0.72)[0] + s * 10} ${enEje(a, b, 0.72)[1]}, ${enEje(a, b, 0.84)[0] + s * 8} ${enEje(a, b, 0.84)[1]}, ${enEje(a, b, 0.93)[0]} ${enEje(a, b, 0.93)[1]}`, {
      color: MUSCULO.sombraColor,
      opacidad: 0.4
    })
  ].join('\n');
}

// Tríceps: la panza abajo, con la herradura característica.
function triceps(ctx, color) {
  const d = husoDeExtremidad(ctx, 'hombro', 'codo', { desde: 0.2, hasta: 0.98, panza: 0.58, sesgo: 0.62 });
  const a = articulacion('hombro', ctx);
  const b = articulacion('codo', ctx);
  const bajo = enEje(a, b, 0.68);
  const s = signo(ctx.lado, ctx.vista);
  return [
    volumen(d, color),
    brilloSobre(ovaloD(bajo[0] - s * 20, bajo[1] - 30, 30, 48, { inclinacion: s * 8 })),
    surco(`M ${bajo[0] - 44} ${bajo[1] + 6} C ${bajo[0] - 12} ${bajo[1] + 48}, ${bajo[0] + 12} ${bajo[1] + 48}, ${bajo[0] + 44} ${bajo[1] + 6}`, {
      color: MUSCULO.sombraColor,
      opacidad: 0.45
    })
  ].join('\n');
}

function antebrazoMusculo(ctx, color) {
  const d = husoDeExtremidad(ctx, 'codo', 'muneca', { desde: 0.04, hasta: 0.74, panza: 0.52, sesgo: 0.36 });
  const a = articulacion('codo', ctx);
  const b = articulacion('muneca', ctx);
  const alto = enEje(a, b, 0.26);
  const s = signo(ctx.lado, ctx.vista);
  return [
    volumen(d, color),
    brilloSobre(ovaloD(alto[0] - s * 14, alto[1], 24, 42, { inclinacion: s * 6 }), 0.9),
    surco(`M ${enEje(a, b, 0.2)[0] + s * 14} ${enEje(a, b, 0.2)[1]} C ${enEje(a, b, 0.45)[0] + s * 10} ${enEje(a, b, 0.45)[1]}, ${enEje(a, b, 0.6)[0] + s * 6} ${enEje(a, b, 0.6)[1]}, ${enEje(a, b, 0.7)[0]} ${enEje(a, b, 0.7)[1]}`, {
      color: MUSCULO.sombraColor,
      opacidad: 0.35
    })
  ].join('\n');
}

// Pectorales: dos lóbulos anchos que nacen del esternón y se apoyan en una
// sombra de contacto. Crecen ALREDEDOR del emblema, que va por encima.
function pectorales(_ctx, color) {
  const cy = A.pechoY - 28;
  const sep = 126;
  const rx = 112;
  const ry = 110;
  const lobulo = (s) =>
    `M ${EJE + s * 14} ${cy - ry + 14}
     C ${EJE + s * (sep + rx)} ${cy - ry - 4}, ${EJE + s * (sep + rx + 6)} ${cy + ry * 0.5}, ${EJE + s * (sep + rx * 0.3)} ${cy + ry * 0.82}
     C ${EJE + s * (sep - rx * 0.4)} ${cy + ry}, ${EJE + s * 16} ${cy + ry * 0.74}, ${EJE + s * 12} ${cy + ry * 0.4} Z`;
  return [
    volumen(lobulo(-1), color),
    volumen(lobulo(1), color),
    brilloSobre(ovaloD(EJE - sep - 18, cy - 24, 56, 40, { inclinacion: -10 })),
    brilloSobre(ovaloD(EJE + sep - 30, cy - 26, 50, 36, { inclinacion: -10 }), 0.7),
    hundido(
      `M ${EJE - sep - rx * 0.9} ${cy + ry * 0.62} C ${EJE - sep} ${cy + ry * 1.04}, ${EJE - 24} ${cy + ry * 0.86}, ${EJE - 12} ${cy + ry * 0.4}
       L ${EJE - 12} ${cy + ry * 0.92} C ${EJE - 40} ${cy + ry * 1.22}, ${EJE - sep} ${cy + ry * 1.3}, ${EJE - sep - rx * 0.9} ${cy + ry * 0.86} Z`,
      0.9
    ),
    hundido(
      `M ${EJE + sep + rx * 0.9} ${cy + ry * 0.62} C ${EJE + sep} ${cy + ry * 1.04}, ${EJE + 24} ${cy + ry * 0.86}, ${EJE + 12} ${cy + ry * 0.4}
       L ${EJE + 12} ${cy + ry * 0.92} C ${EJE + 40} ${cy + ry * 1.22}, ${EJE + sep} ${cy + ry * 1.3}, ${EJE + sep + rx * 0.9} ${cy + ry * 0.86} Z`,
      0.9
    ),
    surco(`M ${EJE} ${cy - ry + 20} L ${EJE} ${cy + ry * 0.7}`, { color: MUSCULO.sombraColor, opacidad: 0.45 })
  ].join('\n');
}

// Abdominales: tres filas de dos bloques, redondeados y con brillo propio.
function abdominales(_ctx, color) {
  const x0 = EJE - 148;
  const ancho = 296;
  const y0 = 836;
  const alto = 200;
  const filas = 3;
  const separacion = 16;
  const altoBloque = (alto - separacion * (filas - 1)) / filas;
  const anchoBloque = (ancho - separacion) / 2;
  const piezas = [];

  for (let f = 0; f < filas; f += 1) {
    for (let c = 0; c < 2; c += 1) {
      const bx = x0 + c * (anchoBloque + separacion) + anchoBloque / 2;
      const by = y0 + f * (altoBloque + separacion) + altoBloque / 2;
      const estrecha = 1 - f * 0.07;
      const d = ovaloD(bx, by, (anchoBloque / 2) * estrecha, (altoBloque / 2) * 0.92);
      piezas.push(volumen(d, color));
      piezas.push(brilloSobre(ovaloD(bx - anchoBloque * 0.2, by - altoBloque * 0.2, anchoBloque * 0.22, altoBloque * 0.2), 0.9));
    }
  }
  piezas.push(surco(`M ${EJE} ${y0 + 6} L ${EJE} ${y0 + alto - 6}`, { color: MUSCULO.sombraColor, opacidad: 0.4 }));
  return piezas.join('\n');
}

// Espalda superior: trapecio y dorsales en una sola silueta de ala.
function espaldaSuperior(_ctx, color) {
  const cy = A.pechoY - 20;
  const ala = (s) =>
    `M ${EJE + s * 10} ${cy - 132}
     C ${EJE + s * 150} ${cy - 118}, ${EJE + s * 216} ${cy - 10}, ${EJE + s * 196} ${cy + 108}
     C ${EJE + s * 160} ${cy + 150}, ${EJE + s * 60} ${cy + 130}, ${EJE + s * 14} ${cy + 96} Z`;
  return [
    volumen(ala(-1), color),
    volumen(ala(1), color),
    brilloSobre(ovaloD(EJE - 112, cy - 40, 62, 48, { inclinacion: 16 })),
    brilloSobre(ovaloD(EJE + 104, cy - 44, 54, 42, { inclinacion: -16 }), 0.7),
    surco(`M ${EJE} ${cy - 128} L ${EJE} ${cy + 96}`, { color: MUSCULO.sombraColor, opacidad: 0.45 }),
    hundido(ovaloD(EJE - 150, cy + 76, 54, 34, { inclinacion: 18 }), 0.8),
    hundido(ovaloD(EJE + 150, cy + 76, 54, 34, { inclinacion: -18 }), 0.8)
  ].join('\n');
}

// Espalda inferior: dos columnas lumbares que se juntan al bajar.
function espaldaInferior(_ctx, color) {
  const y1 = 848;
  const y2 = 1046;
  const columna = (s) => husoD(EJE + s * 86, y1, EJE + s * 34, y2, { panza: 0.56, sesgo: 0.4 });
  return [
    volumen(columna(-1), color),
    volumen(columna(1), color),
    brilloSobre(ovaloD(EJE - 74, y1 + 56, 28, 48, { inclinacion: 8 })),
    brilloSobre(ovaloD(EJE + 74, y1 + 56, 26, 46, { inclinacion: -8 }), 0.7),
    surco(`M ${EJE} ${y1 + 10} L ${EJE} ${y2 - 10}`, { color: MUSCULO.sombraColor, opacidad: 0.4 })
  ].join('\n');
}

function cuadriceps(ctx, color) {
  const d = husoDeExtremidad(ctx, 'cadera', 'rodilla', { desde: 0.1, hasta: 0.96, panza: 0.42, sesgo: 0.44 });
  const a = articulacion('cadera', ctx);
  const b = articulacion('rodilla', ctx);
  const s = signo(ctx.lado, ctx.vista);
  const medio = enEje(a, b, 0.46);
  return [
    volumen(d, color),
    brilloSobre(ovaloD(medio[0] - s * 30, medio[1] - 30, 34, 108, { inclinacion: s * 3 })),
    hundido(ovaloD(medio[0] + s * 36, medio[1] + 30, 28, 110, { inclinacion: s * 3 }), 0.8),
    surco(`M ${enEje(a, b, 0.18)[0] + s * 6} ${enEje(a, b, 0.18)[1]} C ${enEje(a, b, 0.5)[0] + s * 18} ${enEje(a, b, 0.5)[1]}, ${enEje(a, b, 0.78)[0] + s * 12} ${enEje(a, b, 0.78)[1]}, ${enEje(a, b, 0.92)[0]} ${enEje(a, b, 0.92)[1]}`, {
      color: MUSCULO.sombraColor,
      opacidad: 0.38
    })
  ].join('\n');
}

function isquiotibiales(ctx, color) {
  const d = husoDeExtremidad(ctx, 'cadera', 'rodilla', { desde: 0.12, hasta: 0.94, panza: 0.4, sesgo: 0.5 });
  const a = articulacion('cadera', ctx);
  const b = articulacion('rodilla', ctx);
  const s = signo(ctx.lado, ctx.vista);
  const medio = enEje(a, b, 0.5);
  return [
    volumen(d, color),
    brilloSobre(ovaloD(medio[0] - s * 28, medio[1] - 20, 30, 100, { inclinacion: s * 3 })),
    surco(`M ${medio[0]} ${enEje(a, b, 0.16)[1]} L ${medio[0]} ${enEje(a, b, 0.9)[1]}`, {
      color: MUSCULO.sombraColor,
      opacidad: 0.4
    })
  ].join('\n');
}

// Pantorrilla: los dos gemelos en forma de corazón invertido, por encima de
// la caña de la bota.
function gemelos(ctx, color) {
  const rodilla = articulacion('rodilla', ctx);
  const tobillo = articulacion('tobillo', ctx);
  const arriba = enEje(rodilla, tobillo, 0.10);
  const abajo = enEje(rodilla, tobillo, 0.60);
  const s = signo(ctx.lado, ctx.vista);
  const vientre = (lado) => husoD(arriba[0] + lado * 16, arriba[1], abajo[0] + lado * 6, abajo[1], { panza: 0.46, sesgo: 0.34 });
  return [
    volumen(vientre(-1), color),
    volumen(vientre(1), color),
    brilloSobre(ovaloD(arriba[0] - s * 24, arriba[1] + 50, 24, 46)),
    surco(`M ${arriba[0]} ${arriba[1] + 10} L ${abajo[0]} ${abajo[1] - 10}`, { color: MUSCULO.sombraColor, opacidad: 0.4 })
  ].join('\n');
}

const FORMAS = {
  brazo_sup_izq: biceps,
  brazo_sup_der: biceps,
  brazo_post_izq: triceps,
  brazo_post_der: triceps,
  antebrazo_izq: antebrazoMusculo,
  antebrazo_der: antebrazoMusculo,
  pecho: pectorales,
  abdomen: abdominales,
  espalda_sup: espaldaSuperior,
  espalda_inf: espaldaInferior,
  muslo_izq: cuadriceps,
  muslo_der: cuadriceps,
  isquio_izq: isquiotibiales,
  isquio_der: isquiotibiales,
  pantorrilla_izq: gemelos,
  pantorrilla_der: gemelos
};

// El overlay se dibuja con el esqueleto del Max MUSCULOSO: es el bulto que
// aparece, no el músculo en reposo.
export function svgMusculo(zona) {
  const dibujar = FORMAS[zona.id];
  if (!dibujar) throw new Error(`musculos.mjs: falta la forma de la zona "${zona.id}"`);
  const ctx = { vista: zona.vista, lado: zona.lado || 'izq', estado: 'musculoso' };
  return dibujar(ctx, zona.color);
}
