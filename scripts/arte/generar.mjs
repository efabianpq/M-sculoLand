// Punto de entrada de `npm run assets:arte`.
//
// Dibuja a Max entero (scripts/arte/max/) y, después, arma la hoja de
// contacto docs/hoja-max.png: la lámina que la docente aprueba antes de que
// el arte entre en el juego (puerta de diseño de PLAN_CONSTRUCCION.md, P7).
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { ZONAS } from '../../src/data/muscles.js';
import { EXPRESIONES } from '../../src/data/maxRig.js';
import { LIENZO } from './constantes.mjs';
import { generarMax } from './max/generar-max.mjs';

const RAIZ = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..', '..');
const HOJA_RUTA = path.join(RAIZ, 'docs', 'hoja-max.png');

const FONDO_HOJA = { r: 248, g: 250, b: 253, alpha: 1 };
const FONDO_CELDA = { r: 230, g: 238, b: 247, alpha: 1 };
const MARGEN = 48;

function etiqueta(x, y, texto, { tamano = 24, ancla = 'middle', peso = 'normal', color = '#16233a' } = {}) {
  const limpio = String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<text x="${x}" y="${y}" font-family="Segoe UI, Arial, sans-serif" font-size="${tamano}" font-weight="${peso}" fill="${color}" text-anchor="${ancla}">${limpio}</text>`;
}

async function miniatura(buffer, ancho, alto, { fondo = null } = {}) {
  const encajada = await sharp(buffer)
    .resize(ancho, alto, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  if (!fondo) return encajada;
  const base = await sharp({ create: { width: ancho, height: alto, channels: 4, background: fondo } }).png().toBuffer();
  return sharp(base).composite([{ input: encajada, top: 0, left: 0 }]).png().toBuffer();
}

async function construirHoja({ cuerpos, overlays, rostros }) {
  const capas = [];
  const textos = [etiqueta(MARGEN, MARGEN + 10, 'MuscoLand — Max en acción · hoja de contacto del personaje', { tamano: 38, ancla: 'start', peso: 'bold' })];
  textos.push(
    etiqueta(MARGEN, MARGEN + 46, 'Rig 2D por capas (opción B) · paleta oficial · lienzo común 1536 × 2048', {
      tamano: 20,
      ancla: 'start',
      color: '#4a5a72'
    })
  );

  let y = MARGEN + 86;

  // --- Fila 1: turnaround y estados físicos ---
  textos.push(etiqueta(MARGEN, y, '1 · Vistas y estados físicos (mismo personaje, mismas articulaciones)', { tamano: 24, ancla: 'start', peso: 'bold' }));
  y += 26;

  const altoCuerpo = 420;
  const anchoCuerpo = Math.round(altoCuerpo * (LIENZO.ancho / LIENZO.alto));
  const huecoCuerpo = 24;
  const fila1 = [
    ['max_frontal_delgado', 'Delgado · frontal'],
    ['max_posterior_delgado', 'Delgado · posterior'],
    ['max_lateral_delgado', 'Delgado · lateral'],
    ['max_frontal_musculoso', 'Musculoso · frontal'],
    ['max_posterior_musculoso', 'Musculoso · posterior'],
    ['max_lateral_musculoso', 'Musculoso · lateral']
  ];

  for (const [indice, [id, titulo]] of fila1.entries()) {
    const x = MARGEN + indice * (anchoCuerpo + huecoCuerpo);
    capas.push({ input: await miniatura(cuerpos[id], anchoCuerpo, altoCuerpo, { fondo: FONDO_CELDA }), top: y, left: x });
    textos.push(etiqueta(x + anchoCuerpo / 2, y + altoCuerpo + 26, titulo, { tamano: 19 }));
  }
  y += altoCuerpo + 60;

  // --- Fila 2: expresiones ---
  textos.push(etiqueta(MARGEN, y, '2 · Ocho expresiones (ojos, cejas y boca son capas intercambiables)', { tamano: 24, ancla: 'start', peso: 'bold' }));
  y += 26;

  const celdaRostro = 150;
  const huecoRostro = 16;
  for (const [indice, expresion] of EXPRESIONES.entries()) {
    const x = MARGEN + indice * (celdaRostro + huecoRostro);
    capas.push({ input: await miniatura(rostros.get(expresion), celdaRostro, celdaRostro, { fondo: FONDO_CELDA }), top: y, left: x });
    textos.push(etiqueta(x + celdaRostro / 2, y + celdaRostro + 24, expresion, { tamano: 18 }));
  }
  y += celdaRostro + 58;

  // --- Fila 3: los 16 overlays sobre el cuerpo ---
  textos.push(
    etiqueta(MARGEN, y, '3 · 16 zonas musculares, cada una sobre el cuerpo de su vista (así se ven en pantalla)', {
      tamano: 24,
      ancla: 'start',
      peso: 'bold'
    })
  );
  y += 26;

  const columnas = 8;
  const celda = 170;
  const celdaAlto = Math.round(celda * 1.1);
  const hueco = 16;
  const altoEtiqueta = 30;
  const ordenados = [...overlays.entries()].sort((a, b) => a[0] - b[0]);

  for (const [numero, { buffer, zona }] of ordenados) {
    const indice = numero - 1;
    const columna = indice % columnas;
    const fila = Math.floor(indice / columnas);
    const x = MARGEN + columna * (celda + hueco);
    const yCelda = y + fila * (celdaAlto + hueco + altoEtiqueta);

    const fondo = zona.vista === 'frontal' ? cuerpos.max_frontal_delgado : cuerpos.max_posterior_delgado;
    const compuesto = await sharp(fondo).composite([{ input: buffer, top: 0, left: 0 }]).png().toBuffer();

    const [cx, cy, cw, ch] = zona.cajaEsperada;
    const lado = Math.max(cw, ch) * 1.45;
    const rx = Math.min(Math.max(0, cx + cw / 2 - lado / 2), LIENZO.ancho - lado);
    const ry = Math.min(Math.max(0, cy + ch / 2 - lado / 2), LIENZO.alto - lado);
    const recorte = await sharp(compuesto)
      .extract({ left: Math.round(rx), top: Math.round(ry), width: Math.round(lado), height: Math.round(lado) })
      .resize(celda, celdaAlto, { fit: 'cover' })
      .png()
      .toBuffer();

    capas.push({ input: await miniatura(recorte, celda, celdaAlto, { fondo: FONDO_CELDA }), top: yCelda, left: x });
    textos.push(etiqueta(x + celda / 2, yCelda + celdaAlto + 22, `${numero}. ${zona.palabraNueva}`, { tamano: 16 }));
  }

  y += Math.ceil(ordenados.length / columnas) * (celdaAlto + hueco + altoEtiqueta) + 20;

  const ancho = Math.max(
    MARGEN * 2 + fila1.length * anchoCuerpo + (fila1.length - 1) * huecoCuerpo,
    MARGEN * 2 + columnas * celda + (columnas - 1) * hueco,
    MARGEN * 2 + EXPRESIONES.length * celdaRostro + (EXPRESIONES.length - 1) * huecoRostro
  );
  const alto = Math.round(y + MARGEN);

  const textosPng = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}">${textos.join('\n')}</svg>`))
    .png()
    .toBuffer();
  const base = await sharp({ create: { width: ancho, height: alto, channels: 4, background: FONDO_HOJA } }).png().toBuffer();
  const hoja = await sharp(base).composite([...capas, { input: textosPng, top: 0, left: 0 }]).png().toBuffer();
  await writeFile(HOJA_RUTA, hoja);
  return { ancho, alto };
}

async function main() {
  console.log('arte:generar — dibujando a Max…');
  const resultado = await generarMax();
  const hoja = await construirHoja(resultado);

  console.log('\narte:generar — listo.');
  console.log(`- ${resultado.totalFotogramas} piezas en 3 atlas (public/assets/characters/max/rig/)`);
  console.log('- Cuerpos planos del lienzo común en public/assets/characters/max/{skinny,muscular}/');
  console.log(`- ${ZONAS.length} overlays musculares en public/assets/muscles/front|back/`);
  console.log(`- ${EXPRESIONES.length} retratos de expresión en public/assets/characters/max/rostros/`);
  console.log('- SVG fuente editable en scripts/arte/svg/');
  console.log(`- Hoja de contacto en docs/hoja-max.png (${hoja.ancho}×${hoja.alto})`);
  console.log('- docs/asset-manifest.json actualizado');
}

main().catch((error) => {
  console.error('arte:generar — falló:', error);
  process.exitCode = 1;
});
