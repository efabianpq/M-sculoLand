// Punto de entrada de `npm run arte` (rama arte-animado).
//
// Toma el arte ilustrado de docs/referencias/MuscoLand_Entrega_Acumulada_Fases_1_2_3/
// (solo lectura: nunca se modifica ni se borra nada ahí) y produce en
// public/assets/max/:
//   - atlas de Phaser por grupo (bases+expresiones, delgado, circuito,
//     hidratación, descanso, final), sin recortar ningún lienzo;
//   - public/assets/max/atlas-manifiesto.json, que describe cada página y
//     cada fotograma para que src/data/maxAnimaciones.js no tenga que
//     adivinar nombres de archivo.
//
// Realineación de pies (medida, no asumida — ver docs/INFORME_ARTE.md):
//   - agacharse (M7): cada fotograma se desplaza por separado para que sus
//     pies queden en la línea de piso de 760px en los 10 fotogramas (en una
//     sentadilla los pies deben quedarse clavados al piso).
//   - bailar (M9): UN solo desplazamiento para todo el clip, calculado desde
//     el fotograma más "de pie" (el de borde inferior más alto), para no
//     aplanar el rebote propio del baile.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { cajaAlfa, csvAObjetos, desplazarVertical } from './util.mjs';
import { empaquetarGrupo, jsonDeAtlas } from './empaquetador.mjs';

const RAIZ = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..', '..');
const REF_RAIZ = path.join(RAIZ, 'docs', 'referencias', 'MuscoLand_Entrega_Acumulada_Fases_1_2_3');
const FASE1_DIR = path.join(REF_RAIZ, 'Fase_1_Bases', 'muscoland_fase1');
const FASE2_DIR = path.join(REF_RAIZ, 'Fase_2_Expresiones', 'MuscoLand_Fase2_Corregida');
const FASE3_DIR = path.join(REF_RAIZ, 'Fase_3_Animaciones_Prioridad_1');
const DEST_DIR = path.join(RAIZ, 'public', 'assets', 'max');
const MANIFIESTO_RUTA = path.join(DEST_DIR, 'atlas-manifiesto.json');

const LINEA_PISO_ANIMACION = 760;
const LIMITE_PESO_BYTES = 40 * 1024 * 1024;

// Acción -> grupo de atlas. Lista exacta del circuito frontal según
// ESPECIFICACION.md §6.2 (idle, hablar, señalar→hablar, correr, saltar,
// esquivar, agacharse, bailar, celebrar); hidratación, descanso y el
// sustituto de "agradecer" (flexionar) van cada uno en su propio grupo.
const GRUPOS_ANIMACION = {
  'max-delgado': ['D1', 'D2'],
  'max-circuito': ['M1', 'M2', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10'],
  'max-hidratacion': ['M12'],
  'max-descanso': ['M15'],
  'max-final': ['M4']
};
const GRUPO_DE_ID = Object.fromEntries(Object.entries(GRUPOS_ANIMACION).flatMap(([grupo, ids]) => ids.map((id) => [id, grupo])));

function nombreFotogramaAnimacion(estado, accion, numero) {
  return `${estado}__${accion}__${String(numero).padStart(2, '0')}`;
}

async function leerManifiestoFase3() {
  const texto = await readFile(path.join(FASE3_DIR, 'manifiesto.csv'), 'utf8');
  const filas = csvAObjetos(texto);
  const porId = new Map();
  for (const fila of filas) {
    if (!porId.has(fila.id)) {
      porId.set(fila.id, { id: fila.id, estado: fila.estado, accion: fila.accion, fps: Number(fila.fps), bucle: fila.bucle === 'True', fotogramas: [] });
    }
    porId.get(fila.id).fotogramas.push({ numero: Number(fila.fotograma), ruta: path.join(FASE3_DIR, fila.archivo) });
  }
  for (const clip of porId.values()) clip.fotogramas.sort((a, b) => a.numero - b.numero);
  return porId;
}

// Desplazamiento vertical (en px de lienzo) por fotograma, para la acción
// dada. `null` en el array = no se corrige (el resto de acciones ya están
// dentro de tolerancia, confirmado por validar-entrega.mjs).
async function calcularDesplazamientos(clip) {
  const bordes = [];
  for (const fotograma of clip.fotogramas) {
    const caja = await cajaAlfa(fotograma.ruta);
    bordes.push(caja?.abajo ?? LINEA_PISO_ANIMACION);
  }

  if (clip.accion === 'agacharse') {
    // Por fotograma: los pies no deben flotar durante la sentadilla.
    return bordes.map((borde) => LINEA_PISO_ANIMACION - borde);
  }
  if (clip.accion === 'bailar') {
    // Único desplazamiento para todo el clip, anclado al fotograma más "de
    // pie" (borde inferior mínimo): el rebote del baile queda intacto.
    const offsetUnico = LINEA_PISO_ANIMACION - Math.min(...bordes);
    return bordes.map(() => offsetUnico);
  }
  return bordes.map(() => 0);
}

// Devuelve los items a empaquetar y, por separado, los metadatos de cada
// clip (fps, bucle, lista ordenada de ids de fotograma) para que
// src/data/maxAnimaciones.js no tenga que adivinarlos ni repetirlos a mano.
async function construirItemsAnimacion(ids, porIdFase3) {
  const items = [];
  const clips = [];
  for (const id of ids) {
    const clip = porIdFase3.get(id);
    if (!clip) throw new Error(`preparar-arte: no se encontró el clip ${id} en el manifiesto de Fase 3`);
    const desplazamientos = await calcularDesplazamientos(clip);
    const idsFotograma = [];

    for (const [indice, fotograma] of clip.fotogramas.entries()) {
      const bufferOriginal = await readFile(fotograma.ruta);
      const buffer = await desplazarVertical(bufferOriginal, 640, 800, desplazamientos[indice]);
      const idFotograma = nombreFotogramaAnimacion(clip.estado, clip.accion, fotograma.numero);
      items.push({ id: idFotograma, ancho: 640, alto: 800, buffer });
      idsFotograma.push(idFotograma);
    }

    clips.push({ id: clip.id, estado: clip.estado, accion: clip.accion, fps: clip.fps, bucle: clip.bucle, idsFotograma });
  }
  return { items, clips };
}

async function construirItemsBase() {
  const items = [];
  // Bases y expresiones son poses fijas, no clips: no hay metadatos de fps
  // ni de bucle que generar para ellas.

  const basesFase1 = await csvAObjetos(await readFile(path.join(FASE1_DIR, 'manifiesto.csv'), 'utf8'));
  for (const fila of basesFase1) {
    const buffer = await readFile(path.join(FASE1_DIR, 'base', fila.archivo));
    // max_<estado>_frontal_alegria.png | max_<estado>_posterior.png
    const partes = fila.archivo.replace('.png', '').split('_');
    const estado = partes[1];
    const vista = partes[2];
    items.push({ id: `base__${estado}__${vista}`, ancho: Number(fila.ancho), alto: Number(fila.alto), buffer });
  }

  const fase2 = await csvAObjetos(await readFile(path.join(FASE2_DIR, 'manifiesto.csv'), 'utf8'));
  for (const fila of fase2) {
    if (!fila.archivo.startsWith('expresiones/')) continue; // las bases de referencia ya vinieron de Fase 1.
    const buffer = await readFile(path.join(FASE2_DIR, fila.archivo));
    const nombreArchivo = path.basename(fila.archivo, '.png');
    // max_<estado>_frontal_<expresion>
    const partes = nombreArchivo.split('_');
    const estado = partes[1];
    const expresion = partes.slice(3).join('_');
    const [ancho, alto] = fila.dimensiones.split('x').map(Number);
    items.push({ id: `expresion__${estado}__${expresion}`, ancho, alto, buffer });
  }

  return { items, clips: [] };
}

async function escribirPagina(pagina, { ancho, alto, destDir }) {
  const capas = pagina.colocados.map((c) => ({ input: c.buffer, left: c.x, top: c.y }));
  const base = sharp({ create: { width: ancho, height: alto, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });
  const png = await base.composite(capas).png().toBuffer();
  const archivoImagen = `${pagina.nombre}.png`;
  await writeFile(path.join(destDir, archivoImagen), png);
  const json = jsonDeAtlas(pagina, { archivoImagen });
  await writeFile(path.join(destDir, `${pagina.nombre}.json`), JSON.stringify(json, null, 2));
  return { nombre: pagina.nombre, archivoImagen, bytes: png.length, frames: pagina.colocados.map((c) => c.id) };
}

async function optimizarConPaleta(destDir, paginasEscritas) {
  console.log('\narte:preparar — el peso supera 40 MB, re-codificando con paleta (conserva transparencia)…');
  let antes = 0;
  let despues = 0;
  for (const pagina of paginasEscritas) {
    const rutaPng = path.join(destDir, pagina.archivoImagen);
    const original = await readFile(rutaPng);
    antes += original.length;
    const optimizado = await sharp(original).png({ palette: true }).toBuffer();
    despues += optimizado.length;
    await writeFile(rutaPng, optimizado);
  }
  console.log(`arte:preparar — paleta aplicada: ${(antes / 1024 / 1024).toFixed(2)} MB -> ${(despues / 1024 / 1024).toFixed(2)} MB`);
}

async function main() {
  await mkdir(DEST_DIR, { recursive: true });

  console.log('arte:preparar — leyendo manifiesto de Fase 3…');
  const porIdFase3 = await leerManifiestoFase3();

  console.log('arte:preparar — construyendo grupos de atlas…');
  const porGrupo = { 'max-base': await construirItemsBase() };
  for (const [grupo, ids] of Object.entries(GRUPOS_ANIMACION)) {
    porGrupo[grupo] = await construirItemsAnimacion(ids, porIdFase3);
  }

  const manifiestoSalida = {
    generadoEn: new Date().toISOString(),
    lineaPisoAnimacion: LINEA_PISO_ANIMACION,
    factorEscalaAnimacionSobreBase: 0.64, // animación 640x800 = base 1000x1250 x 0.64 (altura 940 -> ~601px)
    grupos: {},
    clips: {}
  };

  const paginasEscritas = [];
  const clipsPendientes = []; // { id, estado, accion, fps, bucle, idsFotograma }
  let pesoTotal = 0;

  for (const [grupo, { items, clips }] of Object.entries(porGrupo)) {
    const paginas = empaquetarGrupo(grupo, items);
    manifiestoSalida.grupos[grupo] = [];
    clipsPendientes.push(...clips);
    for (const pagina of paginas) {
      const escrita = await escribirPagina(pagina, { ancho: pagina.ancho, alto: pagina.alto, destDir: DEST_DIR });
      pesoTotal += escrita.bytes;
      paginasEscritas.push(escrita);
      manifiestoSalida.grupos[grupo].push({
        pagina: escrita.nombre,
        imagen: `assets/max/${escrita.archivoImagen}`,
        json: `assets/max/${escrita.nombre}.json`,
        frames: escrita.frames
      });
      console.log(`  ${escrita.nombre}: ${pagina.ancho}x${pagina.alto}, ${escrita.frames.length} fotogramas, ${(escrita.bytes / 1024).toFixed(0)} KB`);
    }
  }

  if (pesoTotal > LIMITE_PESO_BYTES) {
    await optimizarConPaleta(DEST_DIR, paginasEscritas);
  }

  // Un mismo clip puede repartirse entre dos páginas si cae justo en el
  // borde de una (pasó con "esquivar"): por eso la ubicación se resuelve por
  // fotograma, no una sola vez por clip.
  const paginaDeFotograma = new Map();
  for (const pagina of paginasEscritas) {
    for (const id of pagina.frames) paginaDeFotograma.set(id, pagina.nombre);
  }
  for (const clip of clipsPendientes) {
    const nombreClip = `${clip.estado}__${clip.accion}`;
    manifiestoSalida.clips[nombreClip] = {
      id: clip.id,
      estado: clip.estado,
      accion: clip.accion,
      fps: clip.fps,
      bucle: clip.bucle,
      fotogramas: clip.idsFotograma.map((idFotograma) => ({ id: idFotograma, pagina: paginaDeFotograma.get(idFotograma) }))
    };
  }

  await writeFile(MANIFIESTO_RUTA, JSON.stringify(manifiestoSalida, null, 2));

  console.log('\narte:preparar — listo.');
  console.log(`- ${Object.keys(manifiestoSalida.grupos).length} grupos, ${paginasEscritas.length} páginas de atlas en public/assets/max/`);
  console.log(`- Peso total de los atlas: ${(pesoTotal / 1024 / 1024).toFixed(2)} MB (límite 40 MB)`);
  console.log(`- Manifiesto: ${path.relative(RAIZ, MANIFIESTO_RUTA)}`);
  console.log('- docs/referencias/ no se tocó (solo lectura).');
}

main().catch((err) => {
  console.error('arte:preparar — falló:', err);
  process.exitCode = 1;
});
