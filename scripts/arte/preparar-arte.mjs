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

import {
  borrarBanda,
  cajaAlfa,
  csvAObjetos,
  desplazarVertical,
  medirCuelloY,
  quitarBocaEnLaFrente,
  recortarDelgadoASiluetaMusculosa
} from './util.mjs';

// Clips cuyos fotogramas traen una boca dibujada en la FRENTE y hay que
// reparar (hallazgo 4 del encargo). Es una lista corta y explícita, no una
// heurística que corra sobre los 130 fotogramas: el detector de
// `quitarBocaEnLaFrente` busca granate sobre la frente, y el pelo castaño
// deja manchitas que se le parecen. Medido sobre la entrega, el defecto
// está en seis de los ocho fotogramas de musculoso/hablar, con unos 500 px
// cada uno; ningún otro clip pasa de un grupo conexo de 120 px.
const CLIPS_CON_BOCA_EN_LA_FRENTE = new Set(['musculoso__hablar']);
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

// El lienzo común del Max ilustrado (ARQUITECTURA.md §4.1, decisión D1:
// cuerpo y overlays comparten lienzo, escala y pivote).
//
// Son los números DECLARADOS por la entrega (Fase 1, manifiesto.csv y
// validacion.json), no los medidos sobre el alfa. La diferencia es pequeña y
// sistemática —el dibujo queda 7px por encima de la línea de pies y 11px más
// bajo que los 940 nominales— y conviene quedarse con los declarados porque
// son los que cuadran con el lienzo de animación: 1190 x 0,64 = 761,6 ≈ 760,
// y 940 x 0,64 = 601,6, que es la altura real de los fotogramas de clip
// (600px medidos). Mezclar medidos con declarados haría que Max cambiara de
// tamaño al pasar de una pose fija a un clip.
const LIENZO_BASE = {
  ancho: 1000,
  alto: 1250,
  lineaSuelo: 1190,
  // Centro medido de las cuatro bases: 497,5 a 500 px. Se usa 500 (el centro
  // geométrico del lienzo), dentro de ±2,5px en las cuatro.
  ejeSimetria: 500,
  alturaPersonaje: 940
};

const LIENZO_ANIMACION = { ancho: 640, alto: 800, lineaSuelo: LINEA_PISO_ANIMACION };

// Bandas del lienzo que se borran antes de empaquetar, por acción.
//
// dormir (M15): los fotogramas 2 a 5 traen una marca de 13px de alto en
// y = 208-220, a 262px por encima del cuerpo, que quedó donde estaba la cara
// ANTES de que el ilustrador girara el personaje a horizontal. En pantalla
// se lee como dos pestañas flotando solas en medio del cuarto. El cuerpo
// dormido vive en y = 482-657 en los seis fotogramas, así que borrar todo
// por encima de y = 400 quita la marca sin tocar un píxel del personaje.
// Los zZz del sueño los dibuja el juego (SleepScene), no el arte.
const BANDAS_A_BORRAR = {
  dormir: { desde: 0, hasta: 400 }
};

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
  const bocasBorradas = [];
  for (const id of ids) {
    const clip = porIdFase3.get(id);
    if (!clip) throw new Error(`preparar-arte: no se encontró el clip ${id} en el manifiesto de Fase 3`);
    const desplazamientos = await calcularDesplazamientos(clip);
    const idsFotograma = [];

    for (const [indice, fotograma] of clip.fotogramas.entries()) {
      const bufferOriginal = await readFile(fotograma.ruta);
      const banda = BANDAS_A_BORRAR[clip.accion];
      let bufferLimpio = banda ? await borrarBanda(bufferOriginal, banda.desde, banda.hasta) : bufferOriginal;

      if (CLIPS_CON_BOCA_EN_LA_FRENTE.has(`${clip.estado}__${clip.accion}`)) {
        const reparado = await quitarBocaEnLaFrente(bufferLimpio);
        if (reparado.borrados > 0) {
          bufferLimpio = reparado.buffer;
          bocasBorradas.push(`${clip.estado}/${clip.accion}/${fotograma.numero} (${reparado.borrados} px)`);
        }
      }

      const buffer = await desplazarVertical(bufferLimpio, 640, 800, desplazamientos[indice]);
      const idFotograma = nombreFotogramaAnimacion(clip.estado, clip.accion, fotograma.numero);
      items.push({ id: idFotograma, ancho: 640, alto: 800, buffer });
      idsFotograma.push(idFotograma);
    }

    clips.push({ id: clip.id, estado: clip.estado, accion: clip.accion, fps: clip.fps, bucle: clip.bucle, idsFotograma });
  }

  if (bocasBorradas.length > 0) {
    console.log(`  boca en la frente reparada en ${bocasBorradas.length} fotogramas: ${bocasBorradas.join(', ')}`);
  }

  return { items, clips };
}

async function construirItemsBase() {
  const items = [];
  // Borde inferior real del dibujo en las cuatro bases: es lo que permite
  // apoyar a Max en el suelo de cada escena sin que flote ni se hunda.
  const bordesInferiores = [];
  // Y su ancho máximo, que es lo que ocupa Max de verdad en pantalla. Con
  // él, las comprobaciones de composición pueden saber si un globo de
  // diálogo se le monta encima sin tener que medirlo a ojo.
  const anchos = [];
  // Bases y expresiones son poses fijas, no clips: no hay metadatos de fps
  // ni de bucle que generar para ellas.

  const basesFase1 = await csvAObjetos(await readFile(path.join(FASE1_DIR, 'manifiesto.csv'), 'utf8'));

  // Las cuatro bases en crudo, indexadas por estado y vista: el recorte de
  // la base delgada necesita su musculosa del MISMO punto de vista.
  const crudas = new Map();
  for (const fila of basesFase1) {
    const partes = fila.archivo.replace('.png', '').split('_');
    crudas.set(`${partes[1]}__${partes[2]}`, await readFile(path.join(FASE1_DIR, 'base', fila.archivo)));
  }

  for (const fila of basesFase1) {
    // max_<estado>_frontal_alegria.png | max_<estado>_posterior.png
    const partes = fila.archivo.replace('.png', '').split('_');
    const estado = partes[1];
    const vista = partes[2];
    let buffer = crudas.get(`${estado}__${vista}`);

    // Hallazgo 3 del encargo: la base DELGADA se recorta a la silueta de la
    // musculosa de cuello para abajo. Los overlays salen del cuerpo
    // musculoso, que tiene el tronco más grueso y por tanto deja un hueco
    // más estrecho entre brazo y tronco; sin recortar, el contorno interior
    // del brazo delgado se queda a la vista dentro de ese hueco y parece que
    // Max tuviera dos brazos. Es la única manera de que al poner un overlay
    // el músculo se lea como que SE INFLA y no como una calcomanía encima.
    if (estado === 'delgado') {
      const musculosa = crudas.get(`musculoso__${vista}`);
      if (musculosa) {
        const cuelloY = await medirCuelloY(musculosa);
        const recorte = await recortarDelgadoASiluetaMusculosa(buffer, musculosa, { cuelloY });
        buffer = recorte.buffer;
        console.log(`  base delgada ${vista}: ${recorte.recortados} px recortados por fuera de la silueta musculosa (cuello y=${cuelloY})`);
      }
    }

    const caja = await cajaAlfa(buffer);
    if (caja) {
      bordesInferiores.push(caja.abajo);
      anchos.push(caja.w);
    }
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

  // El píxel dibujado más bajo de las cuatro bases. La entrega declara los
  // pies en y = 1190, pero el dibujo termina unos píxeles antes; esa
  // diferencia es la que MaxActor compensa para que la suela de Max caiga
  // exactamente sobre la línea de suelo de la escena.
  return {
    items,
    clips: [],
    bordeInferiorBase: Math.max(...bordesInferiores),
    anchoPersonajeBase: Math.max(...anchos)
  };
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
  const bordeInferiorBase = porGrupo['max-base'].bordeInferiorBase;
  const anchoPersonajeBase = porGrupo['max-base'].anchoPersonajeBase;
  for (const [grupo, ids] of Object.entries(GRUPOS_ANIMACION)) {
    porGrupo[grupo] = await construirItemsAnimacion(ids, porIdFase3);
  }

  const manifiestoSalida = {
    generadoEn: new Date().toISOString(),
    lineaPisoAnimacion: LINEA_PISO_ANIMACION,
    factorEscalaAnimacionSobreBase: 0.64, // animación 640x800 = base 1000x1250 x 0.64 (altura 940 -> ~601px)
    lienzo: { ...LIENZO_BASE, bordeInferior: bordeInferiorBase, anchoPersonaje: anchoPersonajeBase },
    lienzoAnimacion: LIENZO_ANIMACION,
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
