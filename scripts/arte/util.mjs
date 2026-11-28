// Utilidades compartidas entre validar-entrega.mjs y preparar-arte.mjs.
// Nada aquí depende de Phaser ni del navegador: son solo lectura de PNG y
// texto, pensadas para ejecutarse una vez en Node al preparar el arte.
import { readFile } from 'node:fs/promises';
import crypto from 'node:crypto';
import sharp from 'sharp';

// --- CSV mínimo (soporta campos entrecomillados con comas) ---------------
export function parseCsv(texto) {
  const filas = [];
  let fila = [];
  let campo = '';
  let enComillas = false;
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto[i];
    if (enComillas) {
      if (c === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i += 1;
        } else {
          enComillas = false;
        }
      } else {
        campo += c;
      }
    } else if (c === '"') {
      enComillas = true;
    } else if (c === ',') {
      fila.push(campo);
      campo = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i += 1;
      fila.push(campo);
      campo = '';
      filas.push(fila);
      fila = [];
    } else {
      campo += c;
    }
  }
  if (campo !== '' || fila.length > 0) {
    fila.push(campo);
    filas.push(fila);
  }
  return filas.filter((f) => !(f.length === 1 && f[0] === ''));
}

export function csvAObjetos(texto) {
  const filas = parseCsv(texto.trim());
  const encabezado = filas[0];
  return filas.slice(1).map((fila) => Object.fromEntries(encabezado.map((clave, i) => [clave, fila[i] ?? ''])));
}

// --- Hash e imagen ----------------------------------------------------------
export function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

// Caja real del canal alfa, escaneando el buffer crudo a mano: sharp.trim()
// compara contra el color de la esquina superior izquierda y en PNG RGBA con
// fondo transparente da resultados inconsistentes entre fotogramas distintos
// de la misma acción (se comprobó a mano antes de escribir esto). Escanear el
// canal alfa real es siempre correcto.
export async function cajaAlfa(bufferOruta) {
  const { data, info } = await sharp(bufferOruta).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    const filaBase = y * width * channels;
    for (let x = 0; x < width; x += 1) {
      const alfa = data[filaBase + x * channels + 3];
      if (alfa > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, abajo: maxY };
}

export async function medirArchivo(rutaAbsoluta) {
  const buffer = await readFile(rutaAbsoluta);
  const metadatos = await sharp(buffer).metadata();
  return {
    buffer,
    hash: sha256(buffer),
    ancho: metadatos.width,
    alto: metadatos.height,
    tieneAlfa: Boolean(metadatos.hasAlpha),
    bytes: buffer.length
  };
}

// Desplaza verticalmente el contenido de un PNG dentro del MISMO lienzo
// (nunca lo recorta ni lo escala): recorta el borde que "sale" por el
// desplazamiento y rellena el borde opuesto con transparencia. Así los
// anclajes del lienzo (pies en y=760, por ejemplo) se pueden corregir sin
// tocar el tamaño ni el pivote del lienzo.
export async function desplazarVertical(buffer, ancho, alto, offsetPx) {
  if (!offsetPx) return sharp(buffer).png().toBuffer();
  const transparente = { r: 0, g: 0, b: 0, alpha: 0 };
  if (offsetPx > 0) {
    const recorte = await sharp(buffer)
      .extract({ left: 0, top: 0, width: ancho, height: alto - offsetPx })
      .toBuffer();
    return sharp(recorte).extend({ top: offsetPx, bottom: 0, left: 0, right: 0, background: transparente }).png().toBuffer();
  }
  const magnitud = -offsetPx;
  const recorte = await sharp(buffer)
    .extract({ left: 0, top: magnitud, width: ancho, height: alto - magnitud })
    .toBuffer();
  return sharp(recorte).extend({ top: 0, bottom: magnitud, left: 0, right: 0, background: transparente }).png().toBuffer();
}

// Borra (deja transparente) una banda horizontal del PNG, conservando el
// tamaño del lienzo. Se usa para quitar restos de dibujo que quedaron fuera
// del personaje y que en pantalla se leen como manchas flotantes.
//
// Se hace sobre los píxeles en crudo y no con un `composite`: los modos de
// mezcla de sharp se aplican al lienzo entero, no solo al rectángulo que se
// les pasa, y borrarían la imagen completa.
export async function borrarBanda(bufferOruta, desdeY, hastaY) {
  const { data, info } = await sharp(bufferOruta).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const desde = Math.max(0, Math.floor(desdeY));
  const hasta = Math.min(info.height, Math.ceil(hastaY));
  for (let y = desde; y < hasta; y += 1) {
    const base = y * info.width * info.channels;
    for (let x = 0; x < info.width; x += 1) data[base + x * info.channels + 3] = 0;
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } }).png().toBuffer();
}
