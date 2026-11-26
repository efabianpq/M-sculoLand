// Generador de arte de Max (PLAN_CONSTRUCCION.md, tarea P7, Ruta A).
//
// Dibuja a Max delgado (frontal y posterior), sus 6 caras de expresión y
// los 16 overlays musculares como capas SVG sobre el lienzo común de
// ARQUITECTURA.md §4.1, los exporta a PNG RGBA con los nombres del
// manifiesto (reemplazando los placeholders de P3) y compone a Max
// musculoso pegando los 8 overlays frontales sobre el cuerpo delgado: no es
// un dibujo aparte, es el mismo cuerpo más las capas ya generadas.
//
// Los SVG fuente quedan en scripts/arte/svg/, editables a mano si la
// docente pide un ajuste sin tener que volver a ejecutar este script.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { ZONAS } from '../../src/data/muscles.js';
import { LIENZO } from './constantes.mjs';
import { ANCLA_ROSTRO_EN_LIENZO, LIENZO_ROSTRO, LISTA_EXPRESIONES, svgCuerpoDelgado, svgRostro } from './cuerpo.mjs';
import { svgOverlay } from './overlays.mjs';

const RAIZ = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..', '..');
const PUBLIC_ASSETS = path.join(RAIZ, 'public', 'assets');
const MANIFIESTO_RUTA = path.join(RAIZ, 'docs', 'asset-manifest.json');
const SVG_DIR = path.join(RAIZ, 'scripts', 'arte', 'svg');
const HOJA_RUTA = path.join(RAIZ, 'docs', 'hoja-max.png');

async function asegurarCarpeta(rutaAbsoluta) {
  await mkdir(path.dirname(rutaAbsoluta), { recursive: true });
}

// Guarda el SVG fuente (editable) y devuelve el PNG ya renderizado como
// Buffer, para poder reutilizarlo en la composición de Max musculoso y en
// la hoja de contacto sin volver a leer disco.
async function svgAPng(nombreFuente, svgTexto, rutaPngRelativaPublic, { ancho, alto }) {
  await asegurarCarpeta(path.join(SVG_DIR, `${nombreFuente}.svg`));
  await writeFile(path.join(SVG_DIR, `${nombreFuente}.svg`), svgTexto, 'utf8');

  const rutaPngAbsoluta = path.join(PUBLIC_ASSETS, rutaPngRelativaPublic);
  await asegurarCarpeta(rutaPngAbsoluta);
  const buffer = await sharp(Buffer.from(svgTexto), { density: 72 })
    .resize(ancho, alto)
    .png()
    .toBuffer();
  await writeFile(rutaPngAbsoluta, buffer);
  return buffer;
}

async function generarCuerpos() {
  const buffers = {};
  for (const vista of ['frontal', 'posterior']) {
    const id = vista === 'frontal' ? 'max_frontal_delgado' : 'max_posterior_delgado';
    const carpeta = 'skinny';
    const rutaRelativaPublic = `characters/max/${carpeta}/${id}.png`;
    const svgTexto = svgCuerpoDelgado({ vista });
    buffers[id] = await svgAPng(id, svgTexto, rutaRelativaPublic, { ancho: LIENZO.ancho, alto: LIENZO.alto });
  }
  return buffers;
}

async function generarOverlays() {
  const buffers = new Map();
  for (const zona of ZONAS) {
    const carpeta = zona.vista === 'frontal' ? 'front' : 'back';
    const id = zona.overlay;
    const rutaRelativaPublic = `muscles/${carpeta}/${id}.png`;
    const svgTexto = svgOverlay(zona);
    const buffer = await svgAPng(id, svgTexto, rutaRelativaPublic, { ancho: LIENZO.ancho, alto: LIENZO.alto });
    buffers.set(zona.numero, { buffer, zona });
  }
  return buffers;
}

// Max musculoso = Max delgado (frontal) + los overlays que se ven de frente,
// compuestos en una sola imagen (ARQUITECTURA.md §4.1): no se ilustra aparte.
async function generarMusculoso(delgadoFrontalBuffer, overlaysPorNumero) {
  const zonasFrontales = ZONAS.filter((z) => z.vista === 'frontal').map((z) => z.numero);
  const capas = zonasFrontales.map((numero) => ({ input: overlaysPorNumero.get(numero).buffer, top: 0, left: 0 }));

  const id = 'max_frontal_musculoso';
  const rutaRelativaPublic = `characters/max/muscular/${id}.png`;
  const rutaPngAbsoluta = path.join(PUBLIC_ASSETS, rutaRelativaPublic);
  await asegurarCarpeta(rutaPngAbsoluta);

  const buffer = await sharp(delgadoFrontalBuffer).composite(capas).png().toBuffer();
  await writeFile(rutaPngAbsoluta, buffer);
  return buffer;
}

async function generarRostros() {
  const buffers = new Map();
  for (const expresion of LISTA_EXPRESIONES) {
    const id = `rostro_${expresion}`;
    const rutaRelativaPublic = `characters/max/rostros/${id}.png`;
    const svgTexto = svgRostro(expresion);
    const buffer = await svgAPng(id, svgTexto, rutaRelativaPublic, { ancho: LIENZO_ROSTRO.ancho, alto: LIENZO_ROSTRO.alto });
    buffers.set(expresion, buffer);
  }
  return buffers;
}

// --- Manifiesto -------------------------------------------------------------

async function actualizarManifiesto() {
  const manifiesto = JSON.parse(await readFile(MANIFIESTO_RUTA, 'utf8'));

  const idsArteFinal = new Set([
    'max_frontal_delgado',
    'max_posterior_delgado',
    'max_frontal_musculoso',
    ...ZONAS.map((z) => z.overlay)
  ]);

  manifiesto.assets = manifiesto.assets.map((asset) =>
    idsArteFinal.has(asset.id) ? { ...asset, estado: 'final' } : asset
  );

  const yaTieneRostros = manifiesto.assets.some((a) => a.tipo === 'rostro');
  if (!yaTieneRostros) {
    for (const expresion of LISTA_EXPRESIONES) {
      manifiesto.assets.push({
        id: `rostro_${expresion}`,
        tipo: 'rostro',
        ruta: `assets/characters/max/rostros/rostro_${expresion}.png`,
        ancho: LIENZO_ROSTRO.ancho,
        alto: LIENZO_ROSTRO.alto,
        lienzoComun: false,
        requiereAlfa: true,
        vista: 'frontal',
        expresion,
        // Punto del lienzo común (1536×2048) donde esta cara pequeña calza
        // sobre la cabeza de Max; lo usa una futura escena de diálogo para
        // intercambiar la expresión sin redibujar el cuerpo (ESPECIFICACION
        // ART-06). Hoy ninguna escena la consume todavía.
        anclaLienzo: ANCLA_ROSTRO_EN_LIENZO,
        usadoPor: [],
        estado: 'final'
      });
    }
  }

  await writeFile(MANIFIESTO_RUTA, `${JSON.stringify(manifiesto, null, 2)}\n`, 'utf8');
}

// --- Hoja de contacto (docs/hoja-max.png) -----------------------------------

async function miniatura(buffer, ancho, alto, { fondo = null } = {}) {
  let imagen = sharp(buffer).resize(ancho, alto, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
  if (fondo) {
    const base = await sharp({ create: { width: ancho, height: alto, channels: 4, background: fondo } })
      .png()
      .toBuffer();
    return sharp(base).composite([{ input: await imagen.png().toBuffer(), top: 0, left: 0 }]).png().toBuffer();
  }
  return imagen.png().toBuffer();
}

function svgEtiqueta(x, y, texto, { tamano = 26, ancla = 'middle', peso = 'normal' } = {}) {
  return `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${tamano}" font-weight="${peso}" fill="#1b2030" text-anchor="${ancla}">${texto}</text>`;
}

// Etiquetas cortas para la rejilla de overlays: nombreInterno se desborda en
// una celda de 170 px (p. ej. "Parte posterior muslo izquierdo"), y esta
// hoja es solo de revisión interna, no un asset del juego.
const ETIQUETA_CORTA = {
  brazo_sup_izq: 'Brazo sup. izq.',
  brazo_sup_der: 'Brazo sup. der.',
  brazo_post_izq: 'Tríceps izq.',
  brazo_post_der: 'Tríceps der.',
  antebrazo_izq: 'Antebrazo izq.',
  antebrazo_der: 'Antebrazo der.',
  pecho: 'Pecho',
  abdomen: 'Abdomen',
  espalda_sup: 'Espalda sup.',
  espalda_inf: 'Espalda inf.',
  muslo_izq: 'Muslo izq.',
  muslo_der: 'Muslo der.',
  isquio_izq: 'Isquio izq.',
  isquio_der: 'Isquio der.',
  pantorrilla_izq: 'Pantorr. izq.',
  pantorrilla_der: 'Pantorr. der.'
};

async function construirHojaDeContacto({ delgadoFrontal, delgadoPosterior, musculoso, overlaysPorNumero, rostros }) {
  const MARGEN = 48;
  const FONDO_ZONA = { r: 232, g: 236, b: 242, alpha: 1 };

  // --- fila 1: los tres cuerpos ---
  const altoCuerpo = 460;
  const anchoCuerpo = Math.round(altoCuerpo * (LIENZO.ancho / LIENZO.alto));
  const espacioCuerpo = 50;
  const cuerpos = [
    { etiqueta: 'Max delgado · frontal', buffer: delgadoFrontal },
    { etiqueta: 'Max delgado · posterior', buffer: delgadoPosterior },
    { etiqueta: 'Max musculoso · frontal', buffer: musculoso }
  ];

  let y = MARGEN + 40;
  const capasImagen = [];
  const etiquetasSvg = [svgEtiqueta(MARGEN, MARGEN, 'MuscoLand — hoja de contacto de Max (P7)', { tamano: 40, ancla: 'start', peso: 'bold' })];

  for (const [indice, cuerpo] of cuerpos.entries()) {
    const x = MARGEN + indice * (anchoCuerpo + espacioCuerpo);
    capasImagen.push({ input: await miniatura(cuerpo.buffer, anchoCuerpo, altoCuerpo), top: y, left: x });
    etiquetasSvg.push(svgEtiqueta(x + anchoCuerpo / 2, y + altoCuerpo + 36, cuerpo.etiqueta, { tamano: 24 }));
  }
  y += altoCuerpo + 70;

  // --- fila 2: las 16 zonas musculares, agrupadas por vista ---
  etiquetasSvg.push(svgEtiqueta(MARGEN, y, '16 overlays musculares (sobre el cuerpo delgado, para ver la alineación)', { tamano: 26, ancla: 'start', peso: 'bold' }));
  y += 30;

  const columnas = 8;
  const celda = 170;
  const celdaAlto = Math.round(celda * (LIENZO.alto / LIENZO.ancho));
  const espacioCelda = 20;
  const etiquetaAlto = 36;

  const ordenados = [...overlaysPorNumero.entries()].sort((a, b) => a[0] - b[0]);
  for (const [numero, { buffer, zona }] of ordenados) {
    const indice = numero - 1;
    const columna = indice % columnas;
    const fila = Math.floor(indice / columnas);
    const x = MARGEN + columna * (celda + espacioCelda);
    const yCelda = y + fila * (celdaAlto + espacioCelda + etiquetaAlto);

    // Compone el overlay sobre el cuerpo delgado de su vista, recortado a la
    // zona, para que la hoja muestre lo mismo que verá la docente en pantalla.
    const cuerpoDeFondo = zona.vista === 'frontal' ? delgadoFrontal : delgadoPosterior;
    const compuesto = await sharp(cuerpoDeFondo).composite([{ input: buffer, top: 0, left: 0 }]).png().toBuffer();
    const [cx, cy, cw, ch] = zona.cajaEsperada;
    const recorteLado = Math.max(cw, ch) * 1.35;
    const recorteX = Math.min(Math.max(0, cx + cw / 2 - recorteLado / 2), LIENZO.ancho - recorteLado);
    const recorteY = Math.min(Math.max(0, cy + ch / 2 - recorteLado / 2), LIENZO.alto - recorteLado);
    const recortado = await sharp(compuesto)
      .extract({ left: Math.round(recorteX), top: Math.round(recorteY), width: Math.round(recorteLado), height: Math.round(recorteLado) })
      .resize(celda, celdaAlto, { fit: 'cover' })
      .png()
      .toBuffer();

    capasImagen.push({ input: await miniatura(recortado, celda, celdaAlto, { fondo: FONDO_ZONA }), top: yCelda, left: x });
    etiquetasSvg.push(svgEtiqueta(x + celda / 2, yCelda + celdaAlto + 24, `${numero}. ${ETIQUETA_CORTA[zona.id] ?? zona.id}`, { tamano: 15 }));
  }

  const filasOverlay = Math.ceil(ordenados.length / columnas);
  y += filasOverlay * (celdaAlto + espacioCelda + etiquetaAlto) + 30;

  // --- fila 3: las 6 expresiones de rostro ---
  etiquetasSvg.push(svgEtiqueta(MARGEN, y, '6 expresiones de rostro (capa pequeña, solo vista frontal)', { tamano: 26, ancla: 'start', peso: 'bold' }));
  y += 30;

  const celdaRostro = 180;
  for (const [indice, [expresion, buffer]] of [...rostros.entries()].entries()) {
    const x = MARGEN + indice * (celdaRostro + espacioCelda);
    capasImagen.push({ input: await miniatura(buffer, celdaRostro, celdaRostro, { fondo: FONDO_ZONA }), top: y, left: x });
    etiquetasSvg.push(svgEtiqueta(x + celdaRostro / 2, y + celdaRostro + 30, expresion, { tamano: 20 }));
  }
  y += celdaRostro + 70;

  const anchoTotal = MARGEN * 2 + cuerpos.length * anchoCuerpo + (cuerpos.length - 1) * espacioCuerpo;
  const anchoOverlays = MARGEN * 2 + columnas * celda + (columnas - 1) * espacioCelda;
  const anchoFinal = Math.max(anchoTotal, anchoOverlays);

  const etiquetasPng = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${anchoFinal}" height="${y}">${etiquetasSvg.join('\n')}</svg>`))
    .png()
    .toBuffer();

  const base = await sharp({ create: { width: anchoFinal, height: Math.round(y), channels: 4, background: { r: 250, g: 250, b: 252, alpha: 1 } } })
    .png()
    .toBuffer();

  const hoja = await sharp(base)
    .composite([...capasImagen, { input: etiquetasPng, top: 0, left: 0 }])
    .png()
    .toBuffer();

  await writeFile(HOJA_RUTA, hoja);
}

// --- Orquestación ------------------------------------------------------------

async function main() {
  const cuerpos = await generarCuerpos();
  const overlaysPorNumero = await generarOverlays();
  const musculoso = await generarMusculoso(cuerpos.max_frontal_delgado, overlaysPorNumero);
  const rostros = await generarRostros();

  await actualizarManifiesto();

  await construirHojaDeContacto({
    delgadoFrontal: cuerpos.max_frontal_delgado,
    delgadoPosterior: cuerpos.max_posterior_delgado,
    musculoso,
    overlaysPorNumero,
    rostros
  });

  console.log('arte:generar — listo.');
  console.log('- Max delgado (frontal y posterior) y Max musculoso (frontal) en public/assets/characters/max/');
  console.log('- 16 overlays musculares en public/assets/muscles/front|back/');
  console.log(`- ${LISTA_EXPRESIONES.length} caras de expresión en public/assets/characters/max/rostros/`);
  console.log('- SVG fuente editable en scripts/arte/svg/');
  console.log('- Hoja de contacto en docs/hoja-max.png');
  console.log('- docs/asset-manifest.json actualizado (estado: final + 6 assets de rostro nuevos)');
}

main().catch((error) => {
  console.error('arte:generar — falló:', error);
  process.exitCode = 1;
});
