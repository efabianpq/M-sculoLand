// Generador del personaje Max (rediseño por capas, opción B de la
// referencia maestra docs/referencias/05_paquete_maestro_max.png).
//
// Produce, desde UN solo dibujo vectorial:
//
//   1. Un atlas de piezas sueltas por vista (frontal, posterior, lateral),
//      con las dos complexiones y las ocho expresiones. Es lo que monta el
//      rig articulado de src/components/MaxCharacter.js.
//   2. Los PNG planos del lienzo común (Max delgado, Max musculoso), que
//      siguen alimentando el manifiesto y el validador sin que nadie tenga
//      que cambiar de contrato.
//   3. Los 16 overlays musculares, alineados al mismo lienzo.
//   4. Los retratos de expresión para los globos de diálogo.
//   5. La hoja de contacto docs/hoja-max.png para aprobar el diseño.
//
// La clave es que TODO sale del mismo árbol de nodos (src/data/maxRig.js):
// la pose de reposo del rig y el PNG plano son el mismo dibujo, así que no
// existe la posibilidad de que se desalineen.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { ZONAS } from '../../../src/data/muscles.js';
import { LIENZO, envolverSvg } from '../constantes.mjs';
import { ESTADOS, EXPRESIONES, NODOS, PIEZAS_POR_ID, arbolOrdenado, nombreFotograma, nombreFotogramaExpresion } from './esqueleto.mjs';
import * as piezasSvg from './piezas.mjs';
import * as expresionesSvg from './expresiones.mjs';
import { svgMusculo } from './musculos.mjs';

const RAIZ = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..', '..', '..');
const PUBLIC_ASSETS = path.join(RAIZ, 'public', 'assets');
const SVG_DIR = path.join(RAIZ, 'scripts', 'arte', 'svg');
const MANIFIESTO_RUTA = path.join(RAIZ, 'docs', 'asset-manifest.json');
const DOCS_PERSONAJE = path.join(RAIZ, 'docs', 'personaje');

// Resolución de las piezas del atlas respecto al lienzo. Max se dibuja a
// escala 0,45 en pantalla, así que a 0,5 del lienzo sobra un 11 % de
// muestreo: nítido, y menos de la cuarta parte de memoria de textura que
// guardar cada pieza a tamaño de lienzo completo.
export const ESCALA_PIEZA = 0.5;
const ANCHO_ATLAS = 2048;
const MARGEN_PIEZA = 2;

export const VISTAS_RIG = ['frontal', 'posterior', 'lateral'];
const VISTAS_CON_CARA = ['frontal', 'lateral'];

// Fases de boca para la animación de hablar (§8 del encargo).
const FASES_HABLA = ['habla_abierta', 'habla_cerrada'];

// --- Dibujo ----------------------------------------------------------------

function svgDePieza(idPieza, { vista, estado }) {
  const pieza = PIEZAS_POR_ID.get(idPieza);
  if (!pieza) throw new Error(`generar-max: pieza desconocida "${idPieza}"`);
  if (!pieza.vistas.includes(vista)) return '';
  const generador = piezasSvg[pieza.generador];
  if (!generador) throw new Error(`generar-max: falta el generador "${pieza.generador}"`);
  return generador({ vista, estado, lado: pieza.lado || 'izq' });
}

function svgDeExpresion(parte, expresion, vista) {
  if (expresion.startsWith('habla_')) {
    if (parte !== 'boca') return '';
    return expresionesSvg.bocaHabla(expresion === 'habla_cerrada' ? 'cerrada' : 'abierta', vista);
  }
  return expresionesSvg[parte](expresion, vista);
}

// Dibujo completo en pose de reposo: recorre el árbol en orden y concatena.
// Es, literalmente, el rig con todas las articulaciones a cero.
export function svgCuerpoCompleto({ vista, estado, expresion = 'alegria', conMusculos = false }) {
  const trozos = [];
  for (const nodo of arbolOrdenado(vista)) {
    for (const idPieza of nodo.piezas) {
      trozos.push(svgDePieza(idPieza, { vista, estado }));
    }
    if (nodo.expresion) {
      trozos.push(svgDeExpresion(nodo.expresion, expresion, vista));
    }
    if (conMusculos) {
      for (const idZona of nodo.ranuras || []) {
        const zona = ZONAS.find((z) => z.id === idZona);
        if (zona && zona.vista === vista) trozos.push(svgMusculo(zona));
      }
    }
  }
  return envolverSvg(trozos.filter(Boolean).join('\n'));
}

// --- Render y recorte ------------------------------------------------------

async function renderLienzo(svgTexto, escala = 1) {
  return sharp(Buffer.from(svgTexto), { density: 72 })
    .resize(Math.round(LIENZO.ancho * escala), Math.round(LIENZO.alto * escala))
    .png()
    .toBuffer();
}

// Caja de píxeles no transparentes, en coordenadas del lienzo.
async function cajaAlfa(buffer, escala) {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    const fila = y * width * channels;
    for (let x = 0; x < width; x += 1) {
      if (data[fila + x * channels + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const x = Math.max(0, minX - MARGEN_PIEZA);
  const y = Math.max(0, minY - MARGEN_PIEZA);
  const w = Math.min(width - x, maxX - minX + 1 + MARGEN_PIEZA * 2);
  const h = Math.min(height - y, maxY - minY + 1 + MARGEN_PIEZA * 2);
  return { px: { x, y, w, h }, lienzo: { x: x / escala, y: y / escala, w: w / escala, h: h / escala } };
}

async function piezaRecortada(svgTexto) {
  const contenido = envolverSvg(svgTexto);
  const buffer = await renderLienzo(contenido, ESCALA_PIEZA);
  const caja = await cajaAlfa(buffer, ESCALA_PIEZA);
  if (!caja) return null;
  const recorte = await sharp(buffer).extract({ left: caja.px.x, top: caja.px.y, width: caja.px.w, height: caja.px.h }).png().toBuffer();
  return { buffer: recorte, caja };
}

// --- Empaquetado en atlas --------------------------------------------------

// Empaquetado por estantes: ordena por altura y va llenando filas. Para 60
// piezas por vista es más que suficiente y deja un atlas compacto.
function empaquetar(entradas) {
  const ordenadas = [...entradas].sort((a, b) => b.caja.px.h - a.caja.px.h);
  const colocadas = [];
  let x = 0;
  let y = 0;
  let altoFila = 0;
  for (const entrada of ordenadas) {
    const { w, h } = entrada.caja.px;
    if (x + w > ANCHO_ATLAS) {
      x = 0;
      y += altoFila;
      altoFila = 0;
    }
    colocadas.push({ ...entrada, x, y });
    x += w;
    altoFila = Math.max(altoFila, h);
  }
  return { colocadas, ancho: ANCHO_ATLAS, alto: y + altoFila };
}

async function construirAtlas(nombre, entradas, destinoPng) {
  const { colocadas, ancho, alto } = empaquetar(entradas);
  const base = await sharp({
    create: { width: ancho, height: alto, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
  })
    .png()
    .toBuffer();
  const png = await sharp(base)
    .composite(colocadas.map((c) => ({ input: c.buffer, left: c.x, top: c.y })))
    .png({ compressionLevel: 9 })
    .toBuffer();
  await asegurarCarpeta(destinoPng);
  await writeFile(destinoPng, png);

  const frames = {};
  const geometria = {};
  for (const c of colocadas) {
    frames[c.nombre] = {
      frame: { x: c.x, y: c.y, w: c.caja.px.w, h: c.caja.px.h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: c.caja.px.w, h: c.caja.px.h },
      sourceSize: { w: c.caja.px.w, h: c.caja.px.h }
    };
    geometria[c.nombre] = {
      x: Math.round(c.caja.lienzo.x * 100) / 100,
      y: Math.round(c.caja.lienzo.y * 100) / 100,
      w: Math.round(c.caja.lienzo.w * 100) / 100,
      h: Math.round(c.caja.lienzo.h * 100) / 100
    };
  }
  const atlasJson = {
    frames,
    meta: { app: 'muscoland/scripts/arte/max', image: `${nombre}.png`, size: { w: ancho, h: alto }, scale: '1' }
  };
  return { atlasJson, geometria, ancho, alto };
}

async function asegurarCarpeta(rutaAbsoluta) {
  await mkdir(path.dirname(rutaAbsoluta), { recursive: true });
}

async function guardarSvgFuente(nombre, svgTexto) {
  await asegurarCarpeta(path.join(SVG_DIR, `${nombre}.svg`));
  await writeFile(path.join(SVG_DIR, `${nombre}.svg`), svgTexto, 'utf8');
}

// --- Piezas del rig --------------------------------------------------------

async function generarPiezasDeVista(vista) {
  const entradas = [];
  const vistos = new Set();

  for (const nodo of arbolOrdenado(vista)) {
    for (const idPieza of nodo.piezas) {
      const pieza = PIEZAS_POR_ID.get(idPieza);
      if (!pieza.vistas.includes(vista)) continue;
      const estadosDePieza = pieza.porEstado ? ESTADOS : ['delgado'];
      for (const estado of estadosDePieza) {
        const nombre = nombreFotograma(idPieza, estado);
        if (vistos.has(nombre)) continue;
        const svgTexto = svgDePieza(idPieza, { vista, estado });
        if (!svgTexto.trim()) continue;
        const recorte = await piezaRecortada(svgTexto);
        if (!recorte) continue;
        vistos.add(nombre);
        entradas.push({ nombre, ...recorte });
      }
    }
  }

  if (VISTAS_CON_CARA.includes(vista)) {
    for (const expresion of [...EXPRESIONES, ...FASES_HABLA]) {
      for (const parte of ['ojos', 'cejas', 'boca']) {
        const svgTexto = svgDeExpresion(parte, expresion, vista);
        if (!svgTexto || !svgTexto.trim()) continue;
        const recorte = await piezaRecortada(svgTexto);
        if (!recorte) continue;
        entradas.push({ nombre: nombreFotogramaExpresion(parte, expresion), ...recorte });
      }
    }
  }

  return entradas;
}

// --- Cuerpos planos --------------------------------------------------------

// Cuerpos planos del lienzo común. Los tres primeros conservan su id eterno
// del manifiesto (§4.4) y siguen disponibles para cualquier escena que
// quiera a Max de una sola pieza. Los tres marcados `soloDocumentacion` se
// escriben en docs/ y NO entran al manifiesto: solo alimentan la hoja de
// contacto, y meterlos en public/assets sumaría 38 MiB de textura estimada
// que ninguna escena va a cargar (aviso A5 del validador).
const CUERPOS_PLANOS = [
  { id: 'max_frontal_delgado', vista: 'frontal', estado: 'delgado', carpeta: 'skinny', musculos: false },
  { id: 'max_posterior_delgado', vista: 'posterior', estado: 'delgado', carpeta: 'skinny', musculos: false },
  { id: 'max_frontal_musculoso', vista: 'frontal', estado: 'musculoso', carpeta: 'muscular', musculos: true },
  { id: 'max_lateral_delgado', vista: 'lateral', estado: 'delgado', soloDocumentacion: true, musculos: false },
  { id: 'max_posterior_musculoso', vista: 'posterior', estado: 'musculoso', soloDocumentacion: true, musculos: true },
  { id: 'max_lateral_musculoso', vista: 'lateral', estado: 'musculoso', soloDocumentacion: true, musculos: false }
];

async function generarCuerposPlanos() {
  const buffers = {};
  for (const cuerpo of CUERPOS_PLANOS) {
    const svgTexto = svgCuerpoCompleto({ vista: cuerpo.vista, estado: cuerpo.estado, conMusculos: cuerpo.musculos });
    await guardarSvgFuente(cuerpo.id, svgTexto);
    const buffer = await renderLienzo(svgTexto, 1);
    const destino = cuerpo.soloDocumentacion
      ? path.join(DOCS_PERSONAJE, `${cuerpo.id}.png`)
      : path.join(PUBLIC_ASSETS, 'characters', 'max', cuerpo.carpeta, `${cuerpo.id}.png`);
    await asegurarCarpeta(destino);
    await writeFile(destino, buffer);
    buffers[cuerpo.id] = buffer;
  }
  return buffers;
}

// --- Overlays musculares ---------------------------------------------------

async function generarOverlays() {
  const porNumero = new Map();
  const fueraDeCaja = [];

  for (const zona of ZONAS) {
    const svgTexto = envolverSvg(svgMusculo(zona));
    await guardarSvgFuente(zona.overlay, svgTexto);
    const buffer = await renderLienzo(svgTexto, 1);
    const carpeta = zona.vista === 'frontal' ? 'front' : 'back';
    const destino = path.join(PUBLIC_ASSETS, 'muscles', carpeta, `${zona.overlay}.png`);
    await asegurarCarpeta(destino);
    await writeFile(destino, buffer);

    // Regla V7 comprobada en el momento de dibujar: un músculo mal colocado
    // rompe la generación, no el ensayo general.
    const caja = await cajaAlfa(buffer, 1);
    const [ex, ey, ew, eh] = zona.cajaEsperada;
    const T = 24;
    const dentro =
      caja &&
      caja.lienzo.x >= ex - T &&
      caja.lienzo.y >= ey - T &&
      caja.lienzo.x + caja.lienzo.w <= ex + ew + T &&
      caja.lienzo.y + caja.lienzo.h <= ey + eh + T;
    if (!dentro) {
      fueraDeCaja.push(
        `${zona.overlay}: real [${caja ? [caja.lienzo.x, caja.lienzo.y, caja.lienzo.w, caja.lienzo.h].map(Math.round).join(',') : 'vacío'}] vs esperada [${ex},${ey},${ew},${eh}]`
      );
    }

    porNumero.set(zona.numero, { buffer, zona, caja });
  }

  return { porNumero, fueraDeCaja };
}

// --- Retratos de expresión -------------------------------------------------

// Ventana del lienzo que encuadra la cabeza completa (pelo incluido).
export const VENTANA_ROSTRO = { x: 512, y: 0, lado: 512 };
export const LIENZO_ROSTRO = { ancho: 480, alto: 480 };

const NODOS_CABEZA = new Set(['cabello_trasero', 'oreja_der', 'oreja_izq', 'cara', 'ojos', 'mascara', 'cejas', 'boca', 'cabello_frontal']);

function svgRostro(expresion, vista = 'frontal') {
  const trozos = [];
  for (const nodo of arbolOrdenado(vista)) {
    if (!NODOS_CABEZA.has(nodo.id)) continue;
    for (const idPieza of nodo.piezas) trozos.push(svgDePieza(idPieza, { vista, estado: 'delgado' }));
    if (nodo.expresion) trozos.push(svgDeExpresion(nodo.expresion, expresion, vista));
  }
  const { x, y, lado } = VENTANA_ROSTRO;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${LIENZO_ROSTRO.ancho}" height="${LIENZO_ROSTRO.alto}" viewBox="${x} ${y} ${lado} ${lado}">\n${trozos.filter(Boolean).join('\n')}\n</svg>`;
}

async function generarRostros() {
  const buffers = new Map();
  for (const expresion of EXPRESIONES) {
    const svgTexto = svgRostro(expresion);
    await guardarSvgFuente(`rostro_${expresion}`, svgTexto);
    const buffer = await sharp(Buffer.from(svgTexto), { density: 72 })
      .resize(LIENZO_ROSTRO.ancho, LIENZO_ROSTRO.alto)
      .png()
      .toBuffer();
    const destino = path.join(PUBLIC_ASSETS, 'characters', 'max', 'rostros', `rostro_${expresion}.png`);
    await asegurarCarpeta(destino);
    await writeFile(destino, buffer);
    buffers.set(expresion, buffer);
  }
  return buffers;
}

// --- Manifiesto ------------------------------------------------------------

const USADO_POR_TODOS = ['muscle', 'movement', 'nutrition', 'hydration', 'sleep', 'finale'];

function assetCuerpo(cuerpo) {
  return {
    id: cuerpo.id,
    tipo: 'personaje',
    ruta: `assets/characters/max/${cuerpo.carpeta}/${cuerpo.id}.png`,
    ancho: LIENZO.ancho,
    alto: LIENZO.alto,
    lienzoComun: true,
    requiereAlfa: true,
    vista: cuerpo.vista,
    estado: 'final',
    usadoPor: USADO_POR_TODOS
  };
}

function assetsDelRig(tamanos) {
  const assets = [];
  for (const vista of VISTAS_RIG) {
    assets.push({
      id: `max_piezas_${vista}`,
      tipo: 'atlas',
      ruta: `assets/characters/max/rig/max_piezas_${vista}.png`,
      ancho: tamanos[vista].ancho,
      alto: tamanos[vista].alto,
      lienzoComun: false,
      requiereAlfa: true,
      vista,
      estado: 'final',
      usadoPor: USADO_POR_TODOS
    });
    assets.push({
      id: `max_piezas_${vista}_json`,
      tipo: 'atlas-datos',
      ruta: `assets/characters/max/rig/max_piezas_${vista}.json`,
      estado: 'final',
      usadoPor: USADO_POR_TODOS
    });
  }
  assets.push({
    id: 'max_geometria',
    tipo: 'atlas-datos',
    ruta: 'assets/characters/max/rig/max_geometria.json',
    estado: 'final',
    usadoPor: USADO_POR_TODOS
  });
  return assets;
}

function assetRostro(expresion) {
  return {
    id: `rostro_${expresion}`,
    tipo: 'rostro',
    ruta: `assets/characters/max/rostros/rostro_${expresion}.png`,
    ancho: LIENZO_ROSTRO.ancho,
    alto: LIENZO_ROSTRO.alto,
    lienzoComun: false,
    requiereAlfa: true,
    vista: 'frontal',
    expresion,
    // Ventana del lienzo común que encuadra este retrato: una escena puede
    // dibujarlo sobre el cuerpo sin medir nada.
    ventanaLienzo: [VENTANA_ROSTRO.x, VENTANA_ROSTRO.y, VENTANA_ROSTRO.lado, VENTANA_ROSTRO.lado],
    estado: 'final',
    usadoPor: []
  };
}

async function actualizarManifiesto(tamanosAtlas) {
  const manifiesto = JSON.parse(await readFile(MANIFIESTO_RUTA, 'utf8'));
  const porId = new Map(manifiesto.assets.map((asset) => [asset.id, asset]));

  const nuevos = [
    ...CUERPOS_PLANOS.filter((cuerpo) => !cuerpo.soloDocumentacion).map(assetCuerpo),
    ...assetsDelRig(tamanosAtlas),
    ...EXPRESIONES.map(assetRostro)
  ];

  for (const asset of nuevos) {
    const existente = porId.get(asset.id);
    porId.set(asset.id, existente ? { ...existente, ...asset } : asset);
  }

  // Los overlays conservan su id eterno (§4.4): solo cambia el estado.
  for (const zona of ZONAS) {
    const existente = porId.get(zona.overlay);
    if (existente) porId.set(zona.overlay, { ...existente, estado: 'final' });
  }

  manifiesto.assets = [...porId.values()];
  await writeFile(MANIFIESTO_RUTA, `${JSON.stringify(manifiesto, null, 2)}\n`, 'utf8');
}

// --- Orquestación ----------------------------------------------------------

export async function generarMax({ silencioso = false } = {}) {
  const registro = (texto) => {
    if (!silencioso) console.log(texto);
  };

  const geometriaTotal = { escala: ESCALA_PIEZA, lienzo: { ancho: LIENZO.ancho, alto: LIENZO.alto }, vistas: {} };
  const tamanosAtlas = {};
  let totalFotogramas = 0;

  for (const vista of VISTAS_RIG) {
    const entradas = await generarPiezasDeVista(vista);
    const nombre = `max_piezas_${vista}`;
    const destinoPng = path.join(PUBLIC_ASSETS, 'characters', 'max', 'rig', `${nombre}.png`);
    const { atlasJson, geometria, ancho, alto } = await construirAtlas(nombre, entradas, destinoPng);
    await writeFile(path.join(path.dirname(destinoPng), `${nombre}.json`), `${JSON.stringify(atlasJson)}\n`, 'utf8');
    geometriaTotal.vistas[vista] = geometria;
    tamanosAtlas[vista] = { ancho, alto };
    totalFotogramas += entradas.length;
    registro(`  · atlas ${vista}: ${entradas.length} piezas en ${ancho}×${alto}`);
  }

  await writeFile(
    path.join(PUBLIC_ASSETS, 'characters', 'max', 'rig', 'max_geometria.json'),
    `${JSON.stringify(geometriaTotal)}\n`,
    'utf8'
  );

  const cuerpos = await generarCuerposPlanos();
  registro(`  · ${CUERPOS_PLANOS.length} cuerpos planos sobre el lienzo común`);

  const { porNumero: overlays, fueraDeCaja } = await generarOverlays();
  registro(`  · ${overlays.size} overlays musculares`);
  if (fueraDeCaja.length > 0) {
    console.error('\narte:generar — overlays fuera de su caja esperada (regla V7):');
    fueraDeCaja.forEach((linea) => console.error(`  ✘ ${linea}`));
    throw new Error('Hay overlays fuera de su cajaEsperada; corrige scripts/arte/max/musculos.mjs');
  }

  const rostros = await generarRostros();
  registro(`  · ${rostros.size} retratos de expresión`);

  await actualizarManifiesto(tamanosAtlas);

  return { cuerpos, overlays, rostros, totalFotogramas, tamanosAtlas };
}
