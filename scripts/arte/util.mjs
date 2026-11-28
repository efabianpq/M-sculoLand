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

// --- Recorte de la base delgada a la silueta musculosa -------------------

// Dilata una máscara binaria (Uint8Array de 0/255) `pasos` píxeles con
// vecindad de 8. A mano y no con sharp: aquí hace falta una dilatación
// exacta sobre una máscara, no un desenfoque, y son cuatro pasadas sobre un
// millón de píxeles — instantáneo y sin convertir a imagen y volver.
function dilatar(mascara, ancho, alto, pasos) {
  let actual = mascara;
  for (let paso = 0; paso < pasos; paso += 1) {
    const siguiente = new Uint8Array(actual);
    for (let y = 0; y < alto; y += 1) {
      for (let x = 0; x < ancho; x += 1) {
        const i = y * ancho + x;
        if (actual[i]) continue;
        for (let dy = -1; dy <= 1 && !siguiente[i]; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const ny = y + dy;
            const nx = x + dx;
            if (ny < 0 || nx < 0 || ny >= alto || nx >= ancho) continue;
            if (actual[ny * ancho + nx]) {
              siguiente[i] = 255;
              break;
            }
          }
        }
      }
    }
    actual = siguiente;
  }
  return actual;
}

// Recorta el cuerpo DELGADO a la silueta del MUSCULOSO de cuello para abajo
// y le repinta el contorno por donde se cortó.
//
// Por qué hace falta (hallazgo 3 del encargo: «queda como si tuviera dos
// brazos, o dobles partes del cuerpo»): los overlays musculares se dibujan
// encima del cuerpo delgado, y el musculoso es más ancho por fuera pero
// tiene el tronco más grueso, así que el hueco entre brazo y tronco es MÁS
// ESTRECHO. El contorno interior del brazo delgado cae en ese hueco, que en
// el musculoso es transparente, y por tanto ningún overlay lo tapa: se ve
// un segundo brazo dibujado dentro del primero. Lo mismo entre las piernas.
//
// Medido sobre las bases frontales: son unos 10 000 píxeles, todos en los
// bordes interiores de brazos y piernas.
//
// La cabeza y el pelo quedan intactos (de ahí `cuelloY`): ahí las dos
// siluetas difieren por el peinado, no por músculo, y recortarlas dejaría a
// Max trasquilado.
export async function recortarDelgadoASiluetaMusculosa(
  bufferDelgado,
  bufferMusculoso,
  { cuelloY, margenPx = 0, grosorContornoPx = 5, colorContorno = [22, 32, 46] } = {}
) {
  const A = await sharp(bufferDelgado).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const B = await sharp(bufferMusculoso).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: ancho, height: alto } = A.info;
  if (B.info.width !== ancho || B.info.height !== alto) {
    throw new Error('recortarDelgado: las dos bases tienen que medir lo mismo');
  }

  // Lo que se permite conservar: todo por encima del cuello, y la silueta
  // musculosa (con un margen) por debajo.
  const siluetaMusculosa = new Uint8Array(ancho * alto);
  for (let i = 0; i < ancho * alto; i += 1) siluetaMusculosa[i] = B.data[i * 4 + 3] > 24 ? 255 : 0;
  const permitido = dilatar(siluetaMusculosa, ancho, alto, margenPx);

  const datos = Buffer.from(A.data);
  const cortado = new Uint8Array(ancho * alto);
  let recortados = 0;
  for (let y = Math.max(0, Math.round(cuelloY)); y < alto; y += 1) {
    for (let x = 0; x < ancho; x += 1) {
      const i = y * ancho + x;
      if (permitido[i]) continue;
      if (datos[i * 4 + 3] > 128) {
        cortado[i] = 255;
        recortados += 1;
      }
      datos[i * 4 + 3] = 0;
    }
  }

  // Contorno nuevo solo donde se cortó: una banda de `grosorContornoPx` por
  // dentro del borde recién creado. Sin ella, el brazo delgado se queda
  // abierto por el lado de adentro y se nota más que el problema original.
  if (recortados > 0) {
    const cerca = dilatar(cortado, ancho, alto, grosorContornoPx);
    for (let i = 0; i < ancho * alto; i += 1) {
      if (!cerca[i] || datos[i * 4 + 3] <= 128) continue;
      datos[i * 4] = colorContorno[0];
      datos[i * 4 + 1] = colorContorno[1];
      datos[i * 4 + 2] = colorContorno[2];
    }
  }

  const buffer = await sharp(datos, { raw: { width: ancho, height: alto, channels: 4 } }).png().toBuffer();
  return { buffer, recortados };
}

// Fila del cuello: la más estrecha de la franja que va de la cabeza al
// pecho. Es el mismo criterio que usa scripts/arte/overlays-por-mascara.mjs
// para cortar las zonas; vive aquí porque `recortarDelgadoASiluetaMusculosa`
// lo necesita y preparar-arte.mjs no puede depender del generador de
// overlays (se ejecutan por separado y en cualquier orden).
export async function medirCuelloY(bufferOruta, { umbralAlfa = 24, anchoMinimoTramo = 36 } = {}) {
  const { data, info } = await sharp(bufferOruta).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: ancho, height: alto, channels } = info;

  const anchoDeFila = (y) => {
    let total = 0;
    let inicio = null;
    for (let x = 0; x < ancho; x += 1) {
      const opaco = data[(y * ancho + x) * channels + 3] > umbralAlfa;
      if (opaco && inicio === null) inicio = x;
      if (!opaco && inicio !== null) {
        if (x - inicio >= anchoMinimoTramo) total += x - inicio;
        inicio = null;
      }
    }
    if (inicio !== null && ancho - inicio >= anchoMinimoTramo) total += ancho - inicio;
    return total;
  };

  let arriba = null;
  let abajo = null;
  for (let y = 0; y < alto; y += 1) {
    if (anchoDeFila(y) > 0) {
      if (arriba === null) arriba = y;
      abajo = y;
    }
  }
  if (arriba === null) return Math.round(alto * 0.45);

  const altura = abajo - arriba + 1;
  let mejor = null;
  for (let y = arriba + Math.round(0.12 * altura); y < arriba + Math.round(0.45 * altura); y += 1) {
    const w = anchoDeFila(y);
    if (w > 0 && (!mejor || w < mejor.ancho)) mejor = { y, ancho: w };
  }
  return mejor ? mejor.y : Math.round(alto * 0.45);
}
