// Generador de assets placeholder (PLAN_CONSTRUCCION.md, tarea P3).
// Produce en public/assets PNG RGBA y audios WAV rotulados como
// PLACEHOLDER, y reescribe docs/asset-manifest.json con su descripción
// (ARQUITECTURA.md §4). Vuelve a ejecutarse con `npm run assets:placeholders`
// cuantas veces haga falta: cada archivo se sobrescribe.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const RAIZ = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const PUBLIC_ASSETS = path.join(RAIZ, 'public', 'assets');
const MANIFIESTO_RUTA = path.join(RAIZ, 'docs', 'asset-manifest.json');

const LIENZO = { ancho: 1536, alto: 2048, pivote: [0.5, 0.9668], ejeSimetria: 768, lineaSuelo: 1980, escalaBase: 0.45 };
const PANTALLA = { ancho: 1920, alto: 1080 };

// Las 16 zonas musculares (ARQUITECTURA.md §4.3, tabla de anclas 4.3).
const ZONAS = [
  { numero: 1, id: 'brazo_sup_izq', nombre: 'Brazo superior izq.', vista: 'frontal', lado: 'izq', caja: [1030, 520, 180, 300], color: '#E8552D' },
  { numero: 2, id: 'brazo_sup_der', nombre: 'Brazo superior der.', vista: 'frontal', lado: 'der', caja: [326, 520, 180, 300], color: '#3D8BF0' },
  { numero: 3, id: 'brazo_post_izq', nombre: 'Brazo posterior izq.', vista: 'posterior', lado: 'izq', caja: [326, 520, 180, 300], color: '#E8552D' },
  { numero: 4, id: 'brazo_post_der', nombre: 'Brazo posterior der.', vista: 'posterior', lado: 'der', caja: [1030, 520, 180, 300], color: '#3D8BF0' },
  { numero: 5, id: 'antebrazo_izq', nombre: 'Antebrazo izq.', vista: 'frontal', lado: 'izq', caja: [1090, 830, 180, 280], color: '#F0A33D' },
  { numero: 6, id: 'antebrazo_der', nombre: 'Antebrazo der.', vista: 'frontal', lado: 'der', caja: [266, 830, 180, 280], color: '#3DC7F0' },
  { numero: 7, id: 'pecho', nombre: 'Pecho', vista: 'frontal', lado: null, caja: [548, 520, 440, 290], color: '#C93DF0' },
  { numero: 8, id: 'abdomen', nombre: 'Abdomen', vista: 'frontal', lado: null, caja: [598, 810, 340, 250], color: '#F03D8B' },
  { numero: 9, id: 'espalda_sup', nombre: 'Espalda superior', vista: 'posterior', lado: null, caja: [538, 510, 460, 310], color: '#8B3DF0' },
  { numero: 10, id: 'espalda_inf', nombre: 'Espalda inferior', vista: 'posterior', lado: null, caja: [588, 820, 360, 260], color: '#F05C3D' },
  { numero: 11, id: 'muslo_izq', nombre: 'Muslo izq.', vista: 'frontal', lado: 'izq', caja: [790, 1170, 180, 390], color: '#3DF0A3' },
  { numero: 12, id: 'muslo_der', nombre: 'Muslo der.', vista: 'frontal', lado: 'der', caja: [566, 1170, 180, 390], color: '#3DF0E0' },
  { numero: 13, id: 'isquio_izq', nombre: 'Isquiotibial izq.', vista: 'posterior', lado: 'izq', caja: [566, 1170, 180, 390], color: '#3DF0A3' },
  { numero: 14, id: 'isquio_der', nombre: 'Isquiotibial der.', vista: 'posterior', lado: 'der', caja: [790, 1170, 180, 390], color: '#3DF0E0' },
  { numero: 15, id: 'pantorrilla_izq', nombre: 'Pantorrilla izq.', vista: 'posterior', lado: 'izq', caja: [586, 1610, 160, 260], color: '#D0F03D' },
  { numero: 16, id: 'pantorrilla_der', nombre: 'Pantorrilla der.', vista: 'posterior', lado: 'der', caja: [790, 1610, 160, 260], color: '#F0D03D' }
];

const FONDOS = [
  { id: 'bg_bedroom', carpeta: 'bedroom', etiqueta: 'Cuarto de Max' },
  { id: 'bg_finale', carpeta: 'finale', etiqueta: 'Celebración final' },
  { id: 'bg_movement_front', carpeta: 'movement-front', etiqueta: 'Circuito de movimiento' },
  { id: 'bg_muscle', carpeta: 'muscle', etiqueta: 'Zonas musculares' },
  { id: 'bg_nutrition', carpeta: 'nutrition', etiqueta: 'Alimentación' }
];

const ALIMENTOS = [
  { id: 'food_frutas', etiqueta: 'Frutas', color: '#F0573D' },
  { id: 'food_verduras', etiqueta: 'Verduras', color: '#4FBF4F' },
  { id: 'food_proteina', etiqueta: 'Proteína', color: '#C9793D' },
  { id: 'food_lacteos', etiqueta: 'Lácteos', color: '#E9E9E9' },
  { id: 'food_golosinas', etiqueta: 'Golosinas', color: '#C93DF0' },
  { id: 'food_granos', etiqueta: 'Granos', color: '#D9B36A' }
];

const UI = [
  { id: 'ui_boton_comenzar', ancho: 420, alto: 160, etiqueta: 'COMENZAR', color: '#2F6FED' },
  { id: 'ui_icono_zona', ancho: 160, alto: 160, etiqueta: 'ZONA', color: '#3ecf6e' },
  { id: 'ui_fondo_hud', ancho: 1920, alto: 140, etiqueta: 'HUD', color: '#10131A' }
];

// mus_<etapa> (ARQUITECTURA.md §3.7); boot no lleva música propia.
const ETAPAS_CON_MUSICA = ['intro', 'dialogo', 'muscle', 'movement', 'nutrition', 'hydration', 'sleep', 'finale'];
const SFX = ['sfx_overlay_aparece', 'sfx_celebracion'];

async function asegurarCarpeta(ruta) {
  await mkdir(path.dirname(ruta), { recursive: true });
}

function escaparXml(texto) {
  return String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function renderizarSvg(svg, rutaAbsoluta, { flatten } = {}) {
  await asegurarCarpeta(rutaAbsoluta);
  let imagen = sharp(Buffer.from(svg));
  if (flatten) imagen = imagen.flatten({ background: flatten });
  await imagen.png().toFile(rutaAbsoluta);
}

function marcaPlaceholder(x, y, tamano = 22, opacidad = 0.85) {
  return `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${tamano}" font-weight="bold" fill="#ffffff" fill-opacity="${opacidad}">PLACEHOLDER</text>`;
}

// --- Max (characters/max) ---------------------------------------------

function svgMax({ vista, estado, colorPiel, colorTraje, etiqueta }) {
  const esPosterior = vista === 'posterior';
  const esMuscular = estado === 'musculoso';
  const anchoBrazo = esMuscular ? 150 : 110;
  const anchoTorso = esMuscular ? 420 : 340;
  const xTorso = (LIENZO.ancho - anchoTorso) / 2;
  const marcas = Array.from({ length: 6 }, (_, fila) =>
    marcaPlaceholder(140, 260 + fila * 300, 30, 0.18)
  ).join('');

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${LIENZO.ancho}" height="${LIENZO.alto}">
  <!-- cabeza -->
  <circle cx="${LIENZO.ancho / 2}" cy="280" r="160" fill="${colorPiel}" />
  <!-- torso -->
  <rect x="${xTorso}" y="500" width="${anchoTorso}" height="580" rx="60" fill="${colorTraje}" />
  <!-- brazos -->
  <rect x="${xTorso - anchoBrazo - 20}" y="520" width="${anchoBrazo}" height="420" rx="40" fill="${colorPiel}" />
  <rect x="${xTorso + anchoTorso + 20}" y="520" width="${anchoBrazo}" height="420" rx="40" fill="${colorPiel}" />
  <!-- cadera -->
  <rect x="${LIENZO.ancho / 2 - 220}" y="1060" width="440" height="140" rx="40" fill="${colorTraje}" />
  <!-- piernas -->
  <rect x="${LIENZO.ancho / 2 - 220}" y="1180" width="190" height="660" rx="50" fill="${colorPiel}" />
  <rect x="${LIENZO.ancho / 2 + 30}" y="1180" width="190" height="660" rx="50" fill="${colorPiel}" />
  <!-- sombra -->
  <ellipse cx="${LIENZO.ancho / 2}" cy="${LIENZO.lineaSuelo}" rx="320" ry="40" fill="#000000" fill-opacity="0.25" />
  ${marcas}
  <text x="${LIENZO.ancho / 2}" y="1920" font-family="Arial, sans-serif" font-size="46" font-weight="bold"
        fill="#ffffff" text-anchor="middle">${escaparXml(etiqueta)}</text>
  <text x="${LIENZO.ancho / 2}" y="1975" font-family="Arial, sans-serif" font-size="34"
        fill="#ffffff" text-anchor="middle">${esPosterior ? 'VISTA POSTERIOR' : 'VISTA FRONTAL'} · PLACEHOLDER</text>
</svg>`;
}

async function generarMax() {
  const variantes = [
    { id: 'max_frontal_delgado', carpeta: 'skinny', vista: 'frontal', estado: 'delgado', colorPiel: '#F0C090', colorTraje: '#4F8BE8', etiqueta: 'MAX DELGADO' },
    { id: 'max_posterior_delgado', carpeta: 'skinny', vista: 'posterior', estado: 'delgado', colorPiel: '#F0C090', colorTraje: '#4F8BE8', etiqueta: 'MAX DELGADO' },
    { id: 'max_frontal_musculoso', carpeta: 'muscular', vista: 'frontal', estado: 'musculoso', colorPiel: '#E0A868', colorTraje: '#E85C3D', etiqueta: 'MAX MUSCULOSO' }
  ];

  const assets = [];
  for (const variante of variantes) {
    const archivo = `${variante.id}.png`;
    const rutaRelativa = `assets/characters/max/${variante.carpeta}/${archivo}`;
    const rutaAbsoluta = path.join(PUBLIC_ASSETS, 'characters', 'max', variante.carpeta, archivo);
    await renderizarSvg(svgMax(variante), rutaAbsoluta);
    assets.push({
      id: variante.id,
      tipo: 'personaje',
      ruta: rutaRelativa,
      ancho: LIENZO.ancho,
      alto: LIENZO.alto,
      lienzoComun: true,
      requiereAlfa: true,
      vista: variante.vista,
      estado: 'placeholder',
      usadoPor: ['muscle', 'movement', 'nutrition', 'hydration', 'sleep', 'finale']
    });
  }
  return assets;
}

// --- Overlays musculares (muscles/front|back) ---------------------------

// El placeholder debe ocupar EXACTAMENTE la caja declarada en muscles.js:
// la regla V7 del validador compara la caja alfa real del PNG contra la
// esperada, y es la comprobación que garantiza la alineación sobre el lienzo
// común. Por eso el contenido se recorta a la caja y las etiquetas se ajustan
// a su ancho en vez de desbordarse.
function tamanoQueCabe(texto, ancho, maximo) {
  if (!texto) return maximo;
  // Arial a 1 em ocupa ~0,55 em por carácter en mayúsculas.
  return Math.max(10, Math.min(maximo, Math.floor((ancho - 16) / (texto.length * 0.55))));
}

function svgOverlay(zona) {
  const [x, y, w, h] = zona.caja;
  const etiqueta = zona.nombre.toUpperCase();
  const tamanoNumero = Math.min(72, Math.floor(h * 0.3), Math.floor(w * 0.45));
  const tamanoEtiqueta = tamanoQueCabe(etiqueta, w, 22);
  const tamanoMarca = tamanoQueCabe('PLACEHOLDER', w, 18);
  const centroX = x + w / 2;
  const centroY = y + h / 2;

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${LIENZO.ancho}" height="${LIENZO.alto}">
  <defs>
    <clipPath id="caja">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="28" />
    </clipPath>
  </defs>
  <g clip-path="url(#caja)">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="28" fill="${zona.color}" fill-opacity="0.55"
          stroke="${zona.color}" stroke-width="16" />
    <text x="${centroX}" y="${centroY - 10}" font-family="Arial, sans-serif" font-size="${tamanoNumero}" font-weight="bold"
          fill="#ffffff" text-anchor="middle">${zona.numero}</text>
    <text x="${centroX}" y="${centroY + tamanoEtiqueta + 12}" font-family="Arial, sans-serif" font-size="${tamanoEtiqueta}" font-weight="bold"
          fill="#ffffff" text-anchor="middle">${escaparXml(etiqueta)}</text>
    <text x="${centroX}" y="${centroY + tamanoEtiqueta + tamanoMarca + 18}" font-family="Arial, sans-serif" font-size="${tamanoMarca}"
          fill="#ffffff" text-anchor="middle">PLACEHOLDER</text>
  </g>
</svg>`;
}


async function generarOverlays() {
  const assets = [];
  for (const zona of ZONAS) {
    const carpeta = zona.vista === 'frontal' ? 'front' : 'back';
    const numero = String(zona.numero).padStart(2, '0');
    const id = `overlay_${numero}_${zona.id}`;
    const archivo = `${id}.png`;
    const rutaRelativa = `assets/muscles/${carpeta}/${archivo}`;
    const rutaAbsoluta = path.join(PUBLIC_ASSETS, 'muscles', carpeta, archivo);
    await renderizarSvg(svgOverlay(zona), rutaAbsoluta);
    assets.push({
      id,
      tipo: 'overlay',
      ruta: rutaRelativa,
      ancho: LIENZO.ancho,
      alto: LIENZO.alto,
      lienzoComun: true,
      requiereAlfa: true,
      zona: zona.numero,
      vista: zona.vista,
      lado: zona.lado,
      estado: 'placeholder'
    });
  }
  return assets;
}

// --- Fondos ---------------------------------------------------------------

function svgFondo({ etiqueta, id }) {
  const lineas = [];
  for (let gx = 0; gx <= PANTALLA.ancho; gx += 120) {
    lineas.push(`<line x1="${gx}" y1="0" x2="${gx}" y2="${PANTALLA.alto}" stroke="#ffffff" stroke-opacity="0.08" />`);
  }
  for (let gy = 0; gy <= PANTALLA.alto; gy += 120) {
    lineas.push(`<line x1="0" y1="${gy}" x2="${PANTALLA.ancho}" y2="${gy}" stroke="#ffffff" stroke-opacity="0.08" />`);
  }
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${PANTALLA.ancho}" height="${PANTALLA.alto}">
  <rect width="${PANTALLA.ancho}" height="${PANTALLA.alto}" fill="#283142" />
  ${lineas.join('')}
  <text x="${PANTALLA.ancho / 2}" y="${PANTALLA.alto / 2 - 20}" font-family="Arial, sans-serif" font-size="64"
        font-weight="bold" fill="#ffffff" text-anchor="middle">${escaparXml(etiqueta.toUpperCase())}</text>
  <text x="${PANTALLA.ancho / 2}" y="${PANTALLA.alto / 2 + 40}" font-family="Arial, sans-serif" font-size="36"
        fill="#ffffff" text-anchor="middle">FONDO PLACEHOLDER · ${escaparXml(id)}</text>
</svg>`;
}

async function generarFondos() {
  const assets = [];
  for (const fondo of FONDOS) {
    const archivo = `${fondo.id}.png`;
    const rutaRelativa = `assets/backgrounds/${fondo.carpeta}/${archivo}`;
    const rutaAbsoluta = path.join(PUBLIC_ASSETS, 'backgrounds', fondo.carpeta, archivo);
    await renderizarSvg(svgFondo(fondo), rutaAbsoluta, { flatten: '#283142' });
    assets.push({
      id: fondo.id,
      tipo: 'fondo',
      ruta: rutaRelativa,
      ancho: PANTALLA.ancho,
      alto: PANTALLA.alto,
      lienzoComun: false,
      requiereAlfa: false,
      estado: 'placeholder'
    });
  }
  return assets;
}

// --- Alimentos --------------------------------------------------------------

function svgAlimento({ etiqueta, color }) {
  const tam = 400;
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${tam}" height="${tam}">
  <circle cx="${tam / 2}" cy="${tam / 2}" r="170" fill="${color}" fill-opacity="0.85" stroke="#ffffff" stroke-width="6" />
  <text x="${tam / 2}" y="${tam / 2 - 6}" font-family="Arial, sans-serif" font-size="34" font-weight="bold"
        fill="#ffffff" text-anchor="middle">${escaparXml(etiqueta.toUpperCase())}</text>
  <text x="${tam / 2}" y="${tam / 2 + 36}" font-family="Arial, sans-serif" font-size="20"
        fill="#ffffff" text-anchor="middle">PLACEHOLDER</text>
</svg>`;
}

async function generarAlimentos() {
  const assets = [];
  for (const alimento of ALIMENTOS) {
    const archivo = `${alimento.id}.png`;
    const rutaRelativa = `assets/food/${archivo}`;
    const rutaAbsoluta = path.join(PUBLIC_ASSETS, 'food', archivo);
    await renderizarSvg(svgAlimento(alimento), rutaAbsoluta);
    assets.push({
      id: alimento.id,
      tipo: 'alimento',
      ruta: rutaRelativa,
      ancho: 400,
      alto: 400,
      lienzoComun: false,
      requiereAlfa: true,
      estado: 'placeholder'
    });
  }
  return assets;
}

// --- UI ---------------------------------------------------------------------

function svgUi({ etiqueta, color, ancho, alto }) {
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}">
  <rect x="4" y="4" width="${ancho - 8}" height="${alto - 8}" rx="24" fill="${color}" fill-opacity="0.9"
        stroke="#ffffff" stroke-width="4" />
  <text x="${ancho / 2}" y="${alto / 2 + 8}" font-family="Arial, sans-serif" font-size="28" font-weight="bold"
        fill="#ffffff" text-anchor="middle">${escaparXml(etiqueta)}</text>
</svg>`;
}

async function generarUi() {
  const assets = [];
  for (const elemento of UI) {
    const archivo = `${elemento.id}.png`;
    const rutaRelativa = `assets/ui/${archivo}`;
    const rutaAbsoluta = path.join(PUBLIC_ASSETS, 'ui', archivo);
    await renderizarSvg(svgUi(elemento), rutaAbsoluta);
    assets.push({
      id: elemento.id,
      tipo: 'ui',
      ruta: rutaRelativa,
      ancho: elemento.ancho,
      alto: elemento.alto,
      lienzoComun: false,
      requiereAlfa: true,
      estado: 'placeholder'
    });
  }
  return assets;
}

// --- Audio (WAV PCM16, sin dependencias) ------------------------------------

function crearWav({ segundos, muestreo = 22050, tono = null }) {
  const totalMuestras = Math.round(segundos * muestreo);
  const datos = Buffer.alloc(totalMuestras * 2);
  for (let i = 0; i < totalMuestras; i += 1) {
    let valor = 0;
    if (tono) {
      const envolvente = Math.min(1, Math.min(i, totalMuestras - i) / (muestreo * 0.05));
      valor = Math.sin((2 * Math.PI * tono * i) / muestreo) * 0.2 * envolvente;
    }
    datos.writeInt16LE(Math.round(valor * 32767), i * 2);
  }

  const cabecera = Buffer.alloc(44);
  cabecera.write('RIFF', 0, 'ascii');
  cabecera.writeUInt32LE(36 + datos.length, 4);
  cabecera.write('WAVE', 8, 'ascii');
  cabecera.write('fmt ', 12, 'ascii');
  cabecera.writeUInt32LE(16, 16);
  cabecera.writeUInt16LE(1, 20); // PCM
  cabecera.writeUInt16LE(1, 22); // mono
  cabecera.writeUInt32LE(muestreo, 24);
  cabecera.writeUInt32LE(muestreo * 2, 28);
  cabecera.writeUInt16LE(2, 32);
  cabecera.writeUInt16LE(16, 34);
  cabecera.write('data', 36, 'ascii');
  cabecera.writeUInt32LE(datos.length, 40);

  return Buffer.concat([cabecera, datos]);
}

async function escribirAudio(rutaAbsoluta, buffer) {
  await asegurarCarpeta(rutaAbsoluta);
  await writeFile(rutaAbsoluta, buffer);
}

async function generarAudio() {
  const assets = [];

  // Voz: un ejemplo silencioso genérico; los ids reales llegan en P6 (guion.js)
  // y son opcionales mientras tanto (A3: se usa speechSynthesis si faltan).
  {
    const id = 'voz_generica_01';
    const rutaRelativa = `assets/audio/voice/${id}.wav`;
    await escribirAudio(path.join(PUBLIC_ASSETS, 'audio', 'voice', `${id}.wav`), crearWav({ segundos: 1.5 }));
    assets.push({ id, tipo: 'voz', ruta: rutaRelativa, estado: 'placeholder', opcional: true });
  }

  // Música: un tono distinto por etapa, para distinguirlas durante pruebas.
  for (const [indice, etapa] of ETAPAS_CON_MUSICA.entries()) {
    const id = `mus_${etapa}`;
    const rutaRelativa = `assets/audio/music/${id}.wav`;
    const frecuencia = 220 + indice * 40;
    await escribirAudio(path.join(PUBLIC_ASSETS, 'audio', 'music', `${id}.wav`), crearWav({ segundos: 2.5, tono: frecuencia }));
    assets.push({ id, tipo: 'musica', ruta: rutaRelativa, estado: 'placeholder', opcional: true });
  }

  // Efectos nombrados en ARQUITECTURA.md §3.7.
  for (const [indice, id] of SFX.entries()) {
    const rutaRelativa = `assets/audio/sfx/${id}.wav`;
    const frecuencia = 600 + indice * 220;
    await escribirAudio(path.join(PUBLIC_ASSETS, 'audio', 'sfx', `${id}.wav`), crearWav({ segundos: 0.35, tono: frecuencia }));
    assets.push({ id, tipo: 'sfx', ruta: rutaRelativa, estado: 'placeholder', opcional: true });
  }

  return assets;
}

// --- Orquestación ------------------------------------------------------------

async function main() {
  const assets = [
    ...(await generarMax()),
    ...(await generarOverlays()),
    ...(await generarFondos()),
    ...(await generarAlimentos()),
    ...(await generarUi()),
    ...(await generarAudio())
  ];

  const manifiesto = {
    esquema: 1,
    lienzo: LIENZO,
    assets
  };

  await writeFile(MANIFIESTO_RUTA, `${JSON.stringify(manifiesto, null, 2)}\n`, 'utf8');

  console.log(`assets:placeholders — ${assets.length} assets generados.`);
  console.log(`Manifiesto escrito en ${path.relative(RAIZ, MANIFIESTO_RUTA)}`);
}

main().catch((error) => {
  console.error('assets:placeholders — falló:', error);
  process.exitCode = 1;
});
