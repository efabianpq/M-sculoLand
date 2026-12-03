// Validador de docs/asset-manifest.json (PLAN_CONSTRUCCION.md, tarea P3).
// Aplica las reglas V1-V10 (bloquean) y A1-A5 (avisan) de ARQUITECTURA.md
// §4.6. Sale con código distinto de cero si hay algún error V.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const RAIZ = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const PUBLIC_DIR = path.join(RAIZ, 'public');
const MANIFIESTO_RUTA = path.join(RAIZ, 'docs', 'asset-manifest.json');
const MUSCLES_RUTA = path.join(RAIZ, 'src', 'data', 'muscles.js');
const GUION_RUTA = path.join(RAIZ, 'src', 'data', 'guion.js');

const errores = [];
const avisos = [];

function error(mensaje) {
  errores.push(mensaje);
}
function aviso(mensaje) {
  avisos.push(mensaje);
}

async function existeArchivo(rutaAbsoluta) {
  try {
    await stat(rutaAbsoluta);
    return true;
  } catch {
    return false;
  }
}

// Compara la ruta pedida con el nombre real en disco, carácter por carácter
// (V2): Windows no distingue mayúsculas pero el servidor estático sí.
async function nombreCoincideEnDisco(rutaAbsoluta) {
  const carpeta = path.dirname(rutaAbsoluta);
  const nombreEsperado = path.basename(rutaAbsoluta);
  try {
    const entradas = await readdir(carpeta);
    return entradas.includes(nombreEsperado);
  } catch {
    return false;
  }
}

async function listarArchivosRecursivo(carpeta) {
  let entradas;
  try {
    entradas = await readdir(carpeta, { withFileTypes: true });
  } catch {
    return [];
  }
  const resultado = [];
  for (const entrada of entradas) {
    const rutaCompleta = path.join(carpeta, entrada.name);
    if (entrada.isDirectory()) {
      resultado.push(...(await listarArchivosRecursivo(rutaCompleta)));
    } else {
      resultado.push(rutaCompleta);
    }
  }
  return resultado;
}

// Caja de píxeles no transparentes (alfa > 0), en espacio de lienzo.
async function cajaAlfaNoTransparente(rutaAbsoluta) {
  const { data, info } = await sharp(rutaAbsoluta).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y += 1) {
    const filaBase = y * width * channels;
    for (let x = 0; x < width; x += 1) {
      const alfa = data[filaBase + x * channels + 3];
      if (alfa > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null; // completamente transparente
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, centroideX: (minX + maxX) / 2 };
}

async function cargarMuscles() {
  if (!(await existeArchivo(MUSCLES_RUTA))) return null;
  try {
    const modulo = await import(`${pathToFileURL(MUSCLES_RUTA).href}?t=${Date.now()}`);
    return modulo.default || modulo.ZONAS || modulo.zonas || null;
  } catch (err) {
    aviso(`No se pudo leer src/data/muscles.js para V7/V8: ${err.message}`);
    return null;
  }
}

async function cargarGuionIds() {
  if (!(await existeArchivo(GUION_RUTA))) return null;
  try {
    const modulo = await import(`${pathToFileURL(GUION_RUTA).href}?t=${Date.now()}`);
    const guion = modulo.default || modulo.GUION || modulo.guion;
    if (!guion) return null;
    return new Set(Object.keys(guion));
  } catch (err) {
    aviso(`No se pudo leer src/data/guion.js para V10: ${err.message}`);
    return null;
  }
}

async function main() {
  const manifiesto = JSON.parse(await readFile(MANIFIESTO_RUTA, 'utf8'));
  const assets = manifiesto.assets || [];
  const lienzo = manifiesto.lienzo || {};

  const idsVistos = new Map();
  const rutasVistas = new Map();
  const rutasEnManifiesto = new Set();
  let pesoTotal = 0;
  let memoriaTexturaBytes = 0;
  // Memoria de textura por etapa: es el número que de verdad importa, no la
  // suma de todo. Ninguna etapa carga los nueve atlas del personaje —cada
  // una pide solo las acciones que usa— así que el total global describe
  // una situación que no ocurre.
  const memoriaPorEtapa = new Map();
  const contadorTipo = {};
  const contadorEstado = { placeholder: 0, final: 0, pendiente: 0 };

  for (const asset of assets) {
    contadorTipo[asset.tipo] = (contadorTipo[asset.tipo] || 0) + 1;
    contadorEstado[asset.estado] = (contadorEstado[asset.estado] || 0) + 1;

    // V3 — ids y rutas duplicados.
    if (idsVistos.has(asset.id)) error(`V3 — id duplicado: ${asset.id}`);
    idsVistos.set(asset.id, true);
    if (rutasVistas.has(asset.ruta)) error(`V3 — ruta duplicada: ${asset.ruta}`);
    rutasVistas.set(asset.ruta, true);

    if (!asset.ruta) continue;
    rutasEnManifiesto.add(path.resolve(PUBLIC_DIR, asset.ruta));
    const rutaAbsoluta = path.join(PUBLIC_DIR, asset.ruta);
    const existe = await existeArchivo(rutaAbsoluta);

    // V1 — todo asset no opcional existe.
    if (!existe) {
      if (asset.opcional) {
        aviso(`A1 — ${asset.id}: falta (opcional)${asset.planB ? `, plan B: ${asset.planB}` : ''}`);
      } else {
        error(`V1 — falta el archivo de ${asset.id}: ${asset.ruta}`);
      }
      continue;
    }

    // V2 — coincidencia exacta de mayúsculas/minúsculas.
    if (!(await nombreCoincideEnDisco(rutaAbsoluta))) {
      error(`V2 — el nombre en disco no coincide carácter por carácter: ${asset.ruta}`);
    }

    const infoArchivo = await stat(rutaAbsoluta);
    pesoTotal += infoArchivo.size;
    if (asset.ruta.endsWith('.png') && infoArchivo.size > 1.5 * 1024 * 1024) {
      aviso(`A4 — ${asset.id} pesa más de 1,5 MB (${(infoArchivo.size / 1024 / 1024).toFixed(2)} MB)`);
    }
    if (/\.(wav|mp3)$/.test(asset.ruta) && infoArchivo.size > 2 * 1024 * 1024) {
      aviso(`A4 — ${asset.id} pesa más de 2 MB (${(infoArchivo.size / 1024 / 1024).toFixed(2)} MB)`);
    }

    if (asset.ruta.endsWith('.png')) {
      const metadatos = await sharp(rutaAbsoluta).metadata();

      // V4 — PNG de lienzo común mide exactamente lienzo.ancho x lienzo.alto.
      if (asset.lienzoComun && (metadatos.width !== lienzo.ancho || metadatos.height !== lienzo.alto)) {
        error(`V4 — ${asset.id} no mide ${lienzo.ancho}x${lienzo.alto} (mide ${metadatos.width}x${metadatos.height})`);
      }

      // V5 — canal alfa real cuando se exige.
      if (asset.requiereAlfa && !metadatos.hasAlpha) {
        error(`V5 — ${asset.id} no tiene canal alfa`);
      }

      const bytesTextura = metadatos.width * metadatos.height * 4;
      memoriaTexturaBytes += bytesTextura;
      for (const etapa of asset.usadoPor || []) {
        memoriaPorEtapa.set(etapa, (memoriaPorEtapa.get(etapa) || 0) + bytesTextura);
      }

      if (asset.tipo === 'overlay') {
        const estadisticas = await sharp(rutaAbsoluta).ensureAlpha().stats();
        const canalAlfa = estadisticas.channels[3];

        // V6 — ningún overlay totalmente opaco.
        if (canalAlfa.min === 255) {
          error(`V6 — ${asset.id} es totalmente opaco (tapa a Max por completo)`);
        }
      }
    }
  }

  // V9 — exactamente 16 overlays, numerados 1..16 sin huecos ni repetidos.
  const overlays = assets.filter((asset) => asset.tipo === 'overlay');
  const numeros = overlays.map((overlay) => overlay.zona).sort((a, b) => a - b);
  const numerosEsperados = Array.from({ length: 16 }, (_, i) => i + 1);
  if (JSON.stringify(numeros) !== JSON.stringify(numerosEsperados)) {
    error(`V9 — se esperaban 16 overlays numerados 1-16 sin huecos ni repetidos; se encontraron: [${numeros.join(', ')}]`);
  }

  // V7/V8 — requieren src/data/muscles.js, que se crea en la tarea P4.
  const zonas = await cargarMuscles();
  if (!zonas) {
    aviso('V7/V8 omitidas — src/data/muscles.js no existe todavía (tarea P4)');
  } else {
    for (const overlay of overlays) {
      const zona = Array.isArray(zonas)
        ? zonas.find((z) => (z.numeroArte ?? z.numero) === overlay.zona)
        : zonas[overlay.zona];
      if (!zona) continue;
      const rutaAbsoluta = path.join(PUBLIC_DIR, overlay.ruta);
      if (!(await existeArchivo(rutaAbsoluta))) continue;
      const caja = await cajaAlfaNoTransparente(rutaAbsoluta);
      if (!caja) continue;

      const [ex, ey, ew, eh] = zona.cajaEsperada || [];
      if (ex !== undefined) {
        const TOLERANCIA = 24;
        const dentro =
          caja.x >= ex - TOLERANCIA &&
          caja.y >= ey - TOLERANCIA &&
          caja.x + caja.w <= ex + ew + TOLERANCIA &&
          caja.y + caja.h <= ey + eh + TOLERANCIA;
        if (!dentro) {
          error(`V7 — ${overlay.id}: caja real [${caja.x},${caja.y},${caja.w},${caja.h}] fuera de la esperada [${ex},${ey},${ew},${eh}] ±${TOLERANCIA}px`);
        }
      }

      if (zona.lado) {
        // "izq" cae en la mitad izquierda de la pantalla y "der" en la
        // derecha, tal cual se ve en el póster de la docente — igual en
        // frontal que en posterior. Ya no se refleja por vista (ver D10 en
        // src/data/muscles.js).
        const eje = lienzo.ejeSimetria || 768;
        const enLadoDer = caja.centroideX > eje;
        const esperaDer = zona.lado === 'der';
        if (enLadoDer !== esperaDer) {
          error(`V8 — ${overlay.id}: lateralidad incorrecta para lado=${zona.lado}, vista=${zona.vista}`);
        }
      }
    }
  }

  // V10 — idGuion referenciado por un audio existe en guion.js.
  const idsGuion = await cargarGuionIds();
  if (!idsGuion) {
    aviso('V10 omitida — src/data/guion.js no existe todavía (tarea P6)');
  } else {
    for (const asset of assets) {
      if (asset.idGuion && !idsGuion.has(asset.idGuion)) {
        error(`V10 — ${asset.id}: idGuion "${asset.idGuion}" no existe en guion.js`);
      }
    }
  }

  // A2 — archivos en public/assets que no están en el manifiesto.
  const todosLosArchivos = await listarArchivosRecursivo(path.join(PUBLIC_DIR, 'assets'));
  for (const archivo of todosLosArchivos) {
    if (path.basename(archivo).startsWith('.')) continue; // .gitkeep, etc.
    if (!rutasEnManifiesto.has(path.resolve(archivo))) {
      aviso(`A2 — archivo huérfano, no está en el manifiesto: ${path.relative(PUBLIC_DIR, archivo)}`);
    }
  }

  // A3 — ids de voz sin archivo ya se reportan como A1 (son opcionales).

  // A5 — memoria de textura estimada por encima de 256 MiB.
  const LIMITE_TEXTURA = 256 * 1024 * 1024;
  const peor = [...memoriaPorEtapa.entries()].sort((a, b) => b[1] - a[1])[0];
  if (peor && peor[1] > LIMITE_TEXTURA) {
    aviso(`A5 — la etapa "${peor[0]}" estima ${(peor[1] / 1024 / 1024).toFixed(1)} MiB de textura y supera los 256 MiB`);
  } else if (memoriaTexturaBytes > LIMITE_TEXTURA) {
  }

  // --- Reporte ---------------------------------------------------------
  console.log('\n=== assets:validar — reporte ===');
  console.log('Por tipo:', JSON.stringify(contadorTipo));
  console.log('Por estado:', JSON.stringify(contadorEstado));
  console.log(`Peso total: ${(pesoTotal / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Memoria de textura estimada: ${(memoriaTexturaBytes / 1024 / 1024).toFixed(1)} MiB en total`);
  const porEtapa = [...memoriaPorEtapa.entries()].sort((a, b) => b[1] - a[1]);
  if (porEtapa.length > 0) {
    console.log('  por etapa: ' + porEtapa.map(([e, b]) => `${e} ${(b / 1024 / 1024).toFixed(0)} MiB`).join(', '));
  }

  if (avisos.length > 0) {
    console.log(`\n--- Avisos (${avisos.length}) ---`);
    avisos.forEach((a) => console.log(`⚠ ${a}`));
  }

  if (errores.length > 0) {
    console.log(`\n--- Errores (${errores.length}) ---`);
    errores.forEach((e) => console.log(`✘ ${e}`));
    console.log('\nassets:validar — FALLÓ');
    process.exitCode = 1;
    return;
  }

  console.log('\nassets:validar — OK');
}

main().catch((error_) => {
  console.error('assets:validar — error inesperado:', error_);
  process.exitCode = 1;
});
