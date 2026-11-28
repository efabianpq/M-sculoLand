// Genera los 16 overlays musculares recortando el cuerpo MUSCULOSO con una
// máscara suave por zona (`npm run arte:overlays`).
//
// Por qué por máscara y no dibujando 16 piezas nuevas: los overlays tienen
// que encajar sobre el cuerpo al píxel, y la única manera de garantizarlo es
// que salgan del mismo dibujo sobre el que se van a pegar. Cada overlay es
// literalmente un trozo del Max musculoso, así que al activarse las 16 zonas
// el resultado es el Max musculoso otra vez, no una aproximación.
//
// El musculoso es más ancho que el delgado, así que un overlay sobresale de
// la silueta delgada por los lados. Es lo correcto: el músculo "crece" por
// encima del contorno delgado, que es justo lo que cuenta la escena.
//
// De dónde sale la geometría (ESPECIFICACION.md §5.1 y §5.2):
//
//   1. Se mide la silueta del PNG fila a fila. Donde hay tres tramos opacos
//      son los dos brazos y el tronco; donde hay dos por debajo de la
//      entrepierna son las dos piernas. El cuello es la fila más estrecha
//      de la mitad superior. Nada de esto se asume: se mide.
//   2. Esas tres partes (brazos, tronco, piernas) se cortan en zonas con
//      las fracciones de CORTES, que son los ÚNICOS números puestos a mano
//      y la única decisión de dirección de arte del archivo.
//   3. La máscara se difumina y se multiplica por el alfa del musculoso, de
//      modo que ningún overlay se sale del cuerpo ni deja un borde duro.
//
// Salidas:
//   public/assets/muscles/front/overlay_NN_*.png   (8)
//   public/assets/muscles/back/overlay_NN_*.png    (8)
//   public/assets/muscles/overlays-manifiesto.json (anclas y cajas medidas)
//   docs/capturas-arte/overlays-hoja-de-contacto.png
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { recortarDelgadoASiluetaMusculosa } from './util.mjs';

const RAIZ = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..', '..');
const BASES_DIR = path.join(
  RAIZ,
  'docs',
  'referencias',
  'MuscoLand_Entrega_Acumulada_Fases_1_2_3',
  'Fase_1_Bases',
  'muscoland_fase1',
  'base'
);
const DEST_MUSCULOS = path.join(RAIZ, 'public', 'assets', 'muscles');
const DEST_CAPTURAS = path.join(RAIZ, 'docs', 'capturas-arte');

const BASES = {
  frontal: { delgado: 'max_delgado_frontal_alegria.png', musculoso: 'max_musculoso_frontal_alegria.png' },
  posterior: { delgado: 'max_delgado_posterior.png', musculoso: 'max_musculoso_posterior.png' }
};

// Opacidad a partir de la cual un píxel cuenta como "cuerpo" al medir la
// silueta. Por debajo son bordes antialiaseados, no dibujo.
const UMBRAL_ALFA = 24;

// Ancho mínimo (px) para que un tramo opaco de una fila cuente como parte
// del cuerpo. Sin él, los mechones de pelo de 17 a 22px de ancho se
// confunden con un brazo y el detector cree que los brazos empiezan a la
// altura del cuello. La parte más fina del cuerpo —el antebrazo— mide unos
// 55px de ancho en estas bases, así que 36 separa sin falsos negativos.
const ANCHO_MINIMO_TRAMO = 36;

// Difuminado del borde de cada máscara, en píxeles de lienzo. Suficiente
// para que no se vea el corte y bastante menos que el solape entre zonas
// vecinas, así que la suma de las máscaras sigue cubriendo el cuerpo.
const SUAVIZADO_PX = 10;

// --- Lo único decidido a mano -------------------------------------------
//
// Dónde se corta cada parte del cuerpo, en fracción de su propia altura
// medida. Se calibran mirando la hoja de contacto, no en el código de la
// escena.
const CORTES = {
  // Codo, en fracción del brazo ENTERO (del cuello a la mano, no del tramo
  // en que el brazo se despega del cuerpo). Medido contra la hoja de
  // contacto: con 0,5 sobre el tramo despegado el antebrazo salía siendo
  // solo el puño.
  codo: 0.6,
  // Tronco de frente: pecho arriba, barriga abajo. El corte cae en la
  // cintura del traje.
  pechoAbdomen: 0.52,
  // Tronco de espaldas: espalda de arriba y espalda de abajo.
  espaldaSupInf: 0.5,
  // Rodilla, en fracción de la pierna (de la entrepierna a la suela).
  // Medido contra la hoja de contacto: con 0,54 la pantorrilla salía siendo
  // casi toda bota.
  rodilla: 0.42
};

// Las 16 zonas, con de qué parte del cuerpo sale cada una. `lado` es el
// lado ANATÓMICO de Max (ARQUITECTURA.md §4.2, decisión D10): de frente,
// su izquierda se dibuja a la derecha de la pantalla; de espaldas, al revés.
//
// En la vista de frente las zonas de la pierna cubren la pierna entera
// ("Pierna de adelante"), porque de frente no hay zona de pantorrilla: las
// pantorrillas son zonas posteriores (§5.1).
const ZONAS = [
  { numero: 1, id: 'brazo_sup_izq', vista: 'frontal', parte: 'brazo', lado: 'izq', tramo: 'arriba' },
  { numero: 2, id: 'brazo_sup_der', vista: 'frontal', parte: 'brazo', lado: 'der', tramo: 'arriba' },
  { numero: 3, id: 'brazo_post_izq', vista: 'posterior', parte: 'brazo', lado: 'izq', tramo: 'todo' },
  { numero: 4, id: 'brazo_post_der', vista: 'posterior', parte: 'brazo', lado: 'der', tramo: 'todo' },
  { numero: 5, id: 'antebrazo_izq', vista: 'frontal', parte: 'brazo', lado: 'izq', tramo: 'abajo' },
  { numero: 6, id: 'antebrazo_der', vista: 'frontal', parte: 'brazo', lado: 'der', tramo: 'abajo' },
  { numero: 7, id: 'pecho', vista: 'frontal', parte: 'tronco', lado: null, tramo: 'arriba' },
  { numero: 8, id: 'abdomen', vista: 'frontal', parte: 'tronco', lado: null, tramo: 'abajo' },
  { numero: 9, id: 'espalda_sup', vista: 'posterior', parte: 'tronco', lado: null, tramo: 'arriba' },
  { numero: 10, id: 'espalda_inf', vista: 'posterior', parte: 'tronco', lado: null, tramo: 'abajo' },
  { numero: 11, id: 'muslo_izq', vista: 'frontal', parte: 'pierna', lado: 'izq', tramo: 'todo' },
  { numero: 12, id: 'muslo_der', vista: 'frontal', parte: 'pierna', lado: 'der', tramo: 'todo' },
  { numero: 13, id: 'isquio_izq', vista: 'posterior', parte: 'pierna', lado: 'izq', tramo: 'arriba' },
  { numero: 14, id: 'isquio_der', vista: 'posterior', parte: 'pierna', lado: 'der', tramo: 'arriba' },
  { numero: 15, id: 'pantorrilla_izq', vista: 'posterior', parte: 'pierna', lado: 'izq', tramo: 'abajo' },
  { numero: 16, id: 'pantorrilla_der', vista: 'posterior', parte: 'pierna', lado: 'der', tramo: 'abajo' }
];

function nombreArchivo(zona) {
  return `overlay_${String(zona.numero).padStart(2, '0')}_${zona.id}.png`;
}

// --- Medición de la silueta ---------------------------------------------

async function leerRaw(ruta) {
  const { data, info } = await sharp(ruta).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, ancho: info.width, alto: info.height, canales: info.channels };
}

// Tramos opacos de una fila, ignorando mechones de pelo y bordes sueltos.
function tramosDeFila(img, y, anchoMinimo = ANCHO_MINIMO_TRAMO) {
  const { data, ancho, canales } = img;
  const tramos = [];
  let inicio = null;
  for (let x = 0; x < ancho; x += 1) {
    const opaco = data[(y * ancho + x) * canales + 3] > UMBRAL_ALFA;
    if (opaco && inicio === null) inicio = x;
    if (!opaco && inicio !== null) {
      tramos.push([inicio, x - 1]);
      inicio = null;
    }
  }
  if (inicio !== null) tramos.push([inicio, ancho - 1]);
  return tramos.filter(([a, b]) => b - a + 1 >= anchoMinimo);
}

// Las cuatro referencias que hacen falta para cortar el cuerpo. Todas
// medidas sobre el PNG: cabeza, cuello, brazos y entrepierna.
function medirCuerpo(img) {
  const { alto } = img;

  let arriba = null;
  let abajo = null;
  for (let y = 0; y < alto; y += 1) {
    if (tramosDeFila(img, y).length > 0) {
      if (arriba === null) arriba = y;
      abajo = y;
    }
  }

  const altura = abajo - arriba + 1;
  const anchoDeFila = (y) => tramosDeFila(img, y).reduce((suma, [a, b]) => suma + b - a + 1, 0);

  // El cuello es la fila más estrecha de la franja donde puede estar: por
  // debajo de la cabeza y por encima del pecho.
  let cuello = null;
  for (let y = arriba + Math.round(0.12 * altura); y < arriba + Math.round(0.45 * altura); y += 1) {
    const w = anchoDeFila(y);
    if (!cuello || w < cuello.ancho) cuello = { y, ancho: w };
  }

  // La entrepierna: subiendo desde los pies, la primera fila que deja de
  // tener exactamente dos tramos (las dos piernas) es donde se unen.
  let entrepierna = abajo;
  for (let y = abajo; y > cuello.y; y -= 1) {
    if (tramosDeFila(img, y).length !== 2) {
      entrepierna = y + 1;
      break;
    }
  }

  // Los brazos: filas con tres tramos entre el cuello y la entrepierna.
  let brazoIni = null;
  let brazoFin = null;
  for (let y = cuello.y; y < entrepierna; y += 1) {
    if (tramosDeFila(img, y).length >= 3) {
      if (brazoIni === null) brazoIni = y;
      brazoFin = y;
    }
  }

  return { arriba, abajo, altura, cuello: cuello.y, entrepierna, brazoIni, brazoFin };
}

// Límites horizontales del tronco en una fila.
//
// Donde los brazos están separados del cuerpo, el tronco es el tramo del
// medio y se lee directamente. Por encima (los hombros, donde el brazo
// todavía sale del tronco y es un solo tramo), se interpola entre el ancho
// completo del cuello y el tronco de la primera fila en que sí se separan:
// así el hombro entra en la zona del brazo, que es donde lo pondría
// cualquiera que mire el dibujo.
function limitesTronco(img, y, medidas) {
  const tramos = tramosDeFila(img, y);
  if (tramos.length === 0) return null;
  if (tramos.length >= 3) return [tramos[1][0], tramos[1][1]];

  if (y >= medidas.brazoIni) return [tramos[0][0], tramos[0][1]];

  const enCuello = tramosDeFila(img, medidas.cuello)[0];
  const enBrazos = tramosDeFila(img, medidas.brazoIni);
  const troncoEnBrazos = enBrazos.length >= 3 ? enBrazos[1] : enBrazos[0];
  const t = (y - medidas.cuello) / Math.max(1, medidas.brazoIni - medidas.cuello);
  const izq = enCuello[0] + (troncoEnBrazos[0] - enCuello[0]) * t;
  const der = enCuello[1] + (troncoEnBrazos[1] - enCuello[1]) * t;
  // Nunca más ancho que el propio dibujo de esa fila.
  return [Math.max(tramos[0][0], izq), Math.min(tramos[0][1], der)];
}

// --- Construcción de las máscaras ---------------------------------------

// Devuelve una máscara 0..255 (Uint8Array) con la región de esa zona.
//
// `ladoPantalla` traduce el lado anatómico al lado de la pantalla: de
// frente Max mira a los niños, así que su izquierda cae a la derecha.
function mascaraDeZona(img, medidas, zona, vista) {
  const { ancho, alto } = img;
  const mascara = new Uint8Array(ancho * alto);
  const ladoPantalla = zona.lado === null ? null : (vista === 'frontal') === (zona.lado === 'izq') ? 'der' : 'izq';

  const marcarFila = (y, desde, hasta) => {
    const a = Math.max(0, Math.round(desde));
    const b = Math.min(ancho - 1, Math.round(hasta));
    for (let x = a; x <= b; x += 1) mascara[y * ancho + x] = 255;
  };

  if (zona.parte === 'tronco') {
    const corte =
      vista === 'frontal'
        ? medidas.cuello + (medidas.entrepierna - medidas.cuello) * CORTES.pechoAbdomen
        : medidas.cuello + (medidas.entrepierna - medidas.cuello) * CORTES.espaldaSupInf;
    const desdeY = zona.tramo === 'arriba' ? medidas.cuello : corte;
    const hastaY = zona.tramo === 'arriba' ? corte : medidas.entrepierna;
    for (let y = Math.round(desdeY); y <= Math.round(hastaY); y += 1) {
      const limites = limitesTronco(img, y, medidas);
      if (limites) marcarFila(y, limites[0], limites[1]);
    }
    return mascara;
  }

  if (zona.parte === 'brazo') {
    const corte = medidas.cuello + (medidas.brazoFin - medidas.cuello) * CORTES.codo;
    const desdeY = zona.tramo === 'abajo' ? corte : medidas.cuello;
    const hastaY = zona.tramo === 'arriba' ? corte : medidas.brazoFin;
    for (let y = Math.round(desdeY); y <= Math.round(hastaY); y += 1) {
      const tramos = tramosDeFila(img, y);
      if (tramos.length === 0) continue;
      if (tramos.length >= 3) {
        const tramo = ladoPantalla === 'izq' ? tramos[0] : tramos[tramos.length - 1];
        marcarFila(y, tramo[0], tramo[1]);
        continue;
      }
      // Hombros: el brazo es lo que queda del tramo único a cada lado del
      // tronco interpolado.
      const limites = limitesTronco(img, y, medidas);
      if (!limites) continue;
      if (ladoPantalla === 'izq') marcarFila(y, tramos[0][0], limites[0]);
      else marcarFila(y, limites[1], tramos[0][1]);
    }
    return mascara;
  }

  // Piernas.
  const corte = medidas.entrepierna + (medidas.abajo - medidas.entrepierna) * CORTES.rodilla;
  const desdeY = zona.tramo === 'abajo' ? corte : medidas.entrepierna;
  const hastaY = zona.tramo === 'arriba' ? corte : medidas.abajo;
  for (let y = Math.round(desdeY); y <= Math.round(hastaY); y += 1) {
    const tramos = tramosDeFila(img, y);
    if (tramos.length === 0) continue;
    const tramo = ladoPantalla === 'izq' ? tramos[0] : tramos[tramos.length - 1];
    marcarFila(y, tramo[0], tramo[1]);
  }
  return mascara;
}

// Difumina la máscara y la multiplica por el alfa del musculoso: el overlay
// nunca se sale del cuerpo y su borde se funde con el de al lado.
async function recortarCuerpo(musculoso, mascara) {
  const { ancho, alto } = musculoso;
  // `blur` devuelve la máscara en tres canales (sharp la pasa a sRGB), así
  // que se lee el número real de canales en vez de darlo por hecho: con uno
  // supuesto, el índice se desplaza y la máscara sale casi vacía.
  const { data: suave, info } = await sharp(Buffer.from(mascara), { raw: { width: ancho, height: alto, channels: 1 } })
    .blur(SUAVIZADO_PX)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const canalesMascara = info.channels;

  const salida = Buffer.alloc(ancho * alto * 4);
  for (let i = 0; i < ancho * alto; i += 1) {
    const alfaCuerpo = musculoso.data[i * musculoso.canales + 3];
    const alfa = Math.round((alfaCuerpo * suave[i * canalesMascara]) / 255);
    salida[i * 4] = musculoso.data[i * musculoso.canales];
    salida[i * 4 + 1] = musculoso.data[i * musculoso.canales + 1];
    salida[i * 4 + 2] = musculoso.data[i * musculoso.canales + 2];
    salida[i * 4 + 3] = alfa;
  }
  return { data: salida, ancho, alto, canales: 4 };
}

// Ancla (centro de masa del overlay) y caja que ocupa, en coordenadas del
// lienzo común. Son medidas, no estimaciones: es lo que src/data/muscles.js
// necesita para colocar el punto de depuración y la zona táctil.
//
// El ancla pesa por opacidad (el centro de masa del músculo, no el centro
// de su caja), pero la CAJA se mide con alfa > 0, el mismo criterio que usa
// la regla V7 de scripts/validar-assets.mjs. Si se midiera con el umbral
// del ancla, el borde difuminado quedaría fuera de la caja declarada y el
// validador avisaría de un desajuste que no existe.
function anclaYCaja(img) {
  const { data, ancho, alto, canales } = img;
  let suma = 0;
  let sx = 0;
  let sy = 0;
  let minX = ancho;
  let maxX = -1;
  let minY = alto;
  let maxY = -1;
  for (let y = 0; y < alto; y += 1) {
    for (let x = 0; x < ancho; x += 1) {
      const a = data[(y * ancho + x) * canales + 3];
      if (a === 0) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (a <= UMBRAL_ALFA) continue;
      suma += a;
      sx += x * a;
      sy += y * a;
    }
  }
  if (suma === 0) return null;
  return {
    ancla: [Math.round(sx / suma), Math.round(sy / suma)],
    caja: [minX, minY, maxX - minX + 1, maxY - minY + 1]
  };
}

// --- Comprobación: ¿los 8 overlays de una vista rehacen al musculoso? ----

// Compone el delgado + sus overlays y lo compara con el musculoso. Mide
// sobre la unión de las dos siluetas, que es donde la diferencia importa:
// comparar también el fondo transparente inflaría el resultado a base de
// píxeles vacíos idénticos.
function compararConMusculoso(delgado, musculoso, capas, cuelloY) {
  const { ancho, alto } = delgado;
  const compuesto = Buffer.alloc(ancho * alto * 4);
  for (let i = 0; i < ancho * alto; i += 1) {
    for (let c = 0; c < 4; c += 1) compuesto[i * 4 + c] = delgado.data[i * delgado.canales + c];
  }
  for (const capa of capas) {
    for (let i = 0; i < ancho * alto; i += 1) {
      const a = capa.data[i * 4 + 3] / 255;
      if (a === 0) continue;
      for (let c = 0; c < 3; c += 1) {
        compuesto[i * 4 + c] = Math.round(capa.data[i * 4 + c] * a + compuesto[i * 4 + c] * (1 - a));
      }
      compuesto[i * 4 + 3] = Math.round(255 * (a + (compuesto[i * 4 + 3] / 255) * (1 - a)));
    }
  }

  // Imagen de diferencia, amplificada x4 para que una costura de dos o
  // tres niveles se vea en la hoja de contacto en vez de pasar por negro.
  const diferencia = Buffer.alloc(ancho * alto * 4);

  let pixeles = 0;
  let sumaDiferencia = 0;
  let soloMusculoso = 0;
  let soloCompuesto = 0;
  // Del cuello para abajo: la cabeza no la cubre ninguna de las 16 zonas
  // (no es un músculo del mapa didáctico), así que incluirla mediría el
  // parecido de algo que estas piezas ni siquiera intentan reconstruir.
  let pixelesCuerpo = 0;
  let sumaDiferenciaCuerpo = 0;
  for (let i = 0; i < ancho * alto; i += 1) {
    const aM = musculoso.data[i * musculoso.canales + 3];
    const aC = compuesto[i * 4 + 3];
    if (aM <= UMBRAL_ALFA && aC <= UMBRAL_ALFA) continue;
    pixeles += 1;
    if (aM > UMBRAL_ALFA && aC <= UMBRAL_ALFA) soloMusculoso += 1;
    if (aC > UMBRAL_ALFA && aM <= UMBRAL_ALFA) soloCompuesto += 1;
    let d = 0;
    for (let c = 0; c < 3; c += 1) {
      const dc = Math.abs(musculoso.data[i * musculoso.canales + c] - compuesto[i * 4 + c]);
      diferencia[i * 4 + c] = Math.min(255, dc * 4);
      d += dc;
    }
    diferencia[i * 4 + 3] = 255;
    sumaDiferencia += d / 3;
    if (Math.floor(i / ancho) >= cuelloY) {
      pixelesCuerpo += 1;
      sumaDiferenciaCuerpo += d / 3;
    }
  }

  return {
    pixeles,
    pixelesCuerpo,
    diferenciaMedia: sumaDiferencia / Math.max(1, pixeles),
    diferenciaMediaCuerpo: sumaDiferenciaCuerpo / Math.max(1, pixelesCuerpo),
    soloMusculoso,
    soloCompuesto,
    compuesto: { data: compuesto, ancho, alto, canales: 4 },
    diferencia: { data: diferencia, ancho, alto, canales: 4 }
  };
}

// Los overlays solos, apilados sobre nada. Si entre dos zonas vecinas
// quedara un hueco, aquí se ve como una raya transparente; si una se
// saliera del cuerpo, se vería flotando.
function apilarOverlays(capas, ancho, alto) {
  const salida = Buffer.alloc(ancho * alto * 4);
  for (const capa of capas) {
    for (let i = 0; i < ancho * alto; i += 1) {
      const a = capa.data[i * 4 + 3] / 255;
      if (a === 0) continue;
      for (let c = 0; c < 3; c += 1) {
        salida[i * 4 + c] = Math.round(capa.data[i * 4 + c] * a + salida[i * 4 + c] * (1 - a));
      }
      salida[i * 4 + 3] = Math.round(255 * (a + (salida[i * 4 + 3] / 255) * (1 - a)));
    }
  }
  return { data: salida, ancho, alto, canales: 4 };
}

// --- Hoja de contacto ----------------------------------------------------

async function pngDe(img) {
  return sharp(Buffer.from(img.data), { raw: { width: img.ancho, height: img.alto, channels: img.canales } })
    .png()
    .toBuffer();
}

async function hojaDeContacto(celdas, { columnas = 6, anchoCelda = 300 } = {}) {
  const altoCelda = Math.round((anchoCelda * 1250) / 1000);
  const filas = Math.ceil(celdas.length / columnas);
  const capas = [];
  for (const [i, celda] of celdas.entries()) {
    const miniatura = await sharp(celda.png).resize(anchoCelda, altoCelda, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
    const etiqueta = Buffer.from(
      `<svg width="${anchoCelda}" height="34"><rect width="100%" height="100%" fill="#0b0e14cc"/>` +
        `<text x="8" y="23" font-family="Segoe UI, Arial" font-size="17" fill="#dfe6ff">${celda.titulo}</text></svg>`
    );
    const x = (i % columnas) * anchoCelda;
    const y = Math.floor(i / columnas) * (altoCelda + 34);
    capas.push({ input: miniatura, left: x, top: y });
    capas.push({ input: etiqueta, left: x, top: y + altoCelda });
  }
  return sharp({
    create: {
      width: columnas * anchoCelda,
      height: filas * (altoCelda + 34),
      channels: 4,
      background: { r: 24, g: 30, b: 46, alpha: 1 }
    }
  })
    .composite(capas)
    .png()
    .toBuffer();
}

// --- Programa ------------------------------------------------------------

async function main() {
  await mkdir(path.join(DEST_MUSCULOS, 'front'), { recursive: true });
  await mkdir(path.join(DEST_MUSCULOS, 'back'), { recursive: true });
  await mkdir(DEST_CAPTURAS, { recursive: true });

  const manifiesto = { generadoEn: new Date().toISOString(), suavizadoPx: SUAVIZADO_PX, cortes: CORTES, zonas: {}, comprobacion: {} };
  const celdas = [];

  console.log('arte:overlays — midiendo las bases…');

  for (const [vista, archivos] of Object.entries(BASES)) {
    const musculoso = await leerRaw(path.join(BASES_DIR, archivos.musculoso));
    const medidas = medirCuerpo(musculoso);

    // La comprobación se hace contra la base delgada YA RECORTADA, que es la
    // que de verdad va al atlas (scripts/arte/preparar-arte.mjs, hallazgo 3).
    // Con la cruda, los ~10 000 px del contorno interior de brazos y piernas
    // que sobran del delgado se contaban como «de más» y quedaba sin medir
    // justo lo que el recorte arregla.
    const recorte = await recortarDelgadoASiluetaMusculosa(
      await readFile(path.join(BASES_DIR, archivos.delgado)),
      await readFile(path.join(BASES_DIR, archivos.musculoso)),
      { cuelloY: medidas.cuello }
    );
    const delgado = await leerRaw(recorte.buffer);
    console.log(
      `  ${vista}: cuello y=${medidas.cuello}, brazos y=${medidas.brazoIni}-${medidas.brazoFin}, ` +
        `entrepierna y=${medidas.entrepierna}, pies y=${medidas.abajo}`
    );

    const capas = [];
    for (const zona of ZONAS.filter((z) => z.vista === vista)) {
      const mascara = mascaraDeZona(musculoso, medidas, zona, vista);
      const recorte = await recortarCuerpo(musculoso, mascara);
      const medida = anclaYCaja(recorte);
      if (!medida) throw new Error(`overlays: la zona ${zona.id} salió vacía; revisa CORTES`);

      const png = await pngDe(recorte);
      const carpeta = vista === 'frontal' ? 'front' : 'back';
      await writeFile(path.join(DEST_MUSCULOS, carpeta, nombreArchivo(zona)), png);

      manifiesto.zonas[zona.id] = { numero: zona.numero, vista, ancla: medida.ancla, caja: medida.caja };
      capas.push(recorte);
      celdas.push({ titulo: `${zona.numero} ${zona.id}`, png });
      console.log(`    ${String(zona.numero).padStart(2)} ${zona.id.padEnd(16)} ancla ${medida.ancla.join(',')}  caja ${medida.caja.join(',')}`);
    }

    const comprobacion = compararConMusculoso(delgado, musculoso, capas, medidas.cuello);
    manifiesto.comprobacion[vista] = {
      pixelesComparados: comprobacion.pixeles,
      diferenciaMedia: Number(comprobacion.diferenciaMedia.toFixed(2)),
      pixelesDelCuello0AbajoComparados: comprobacion.pixelesCuerpo,
      diferenciaMediaDelCuelloAbajo: Number(comprobacion.diferenciaMediaCuerpo.toFixed(2)),
      soloEnMusculoso: comprobacion.soloMusculoso,
      soloEnCompuesto: comprobacion.soloCompuesto
    };
    console.log(
      `  ${vista}: diferencia media ${comprobacion.diferenciaMedia.toFixed(2)}/255 sobre ${comprobacion.pixeles} px ` +
        `(${comprobacion.diferenciaMediaCuerpo.toFixed(2)}/255 del cuello abajo, ${comprobacion.pixelesCuerpo} px); ` +
        `sin cubrir ${comprobacion.soloMusculoso} px, de más ${comprobacion.soloCompuesto} px`
    );

    celdas.push({ titulo: `${vista}: delgado + 8 zonas`, png: await pngDe(comprobacion.compuesto) });
    celdas.push({ titulo: `${vista}: base musculosa`, png: await pngDe(musculoso) });
    celdas.push({ titulo: `${vista}: las 8 zonas solas`, png: await pngDe(apilarOverlays(capas, musculoso.ancho, musculoso.alto)) });
    celdas.push({ titulo: `${vista}: diferencia x4`, png: await pngDe(comprobacion.diferencia) });
  }

  await writeFile(path.join(DEST_MUSCULOS, 'overlays-manifiesto.json'), JSON.stringify(manifiesto, null, 2));
  await writeFile(path.join(DEST_CAPTURAS, 'overlays-hoja-de-contacto.png'), await hojaDeContacto(celdas));

  console.log('\narte:overlays — listo.');
  console.log(`- 16 overlays en ${path.relative(RAIZ, DEST_MUSCULOS)}`);
  console.log(`- Manifiesto de anclas: ${path.relative(RAIZ, path.join(DEST_MUSCULOS, 'overlays-manifiesto.json'))}`);
  console.log(`- Hoja de contacto: ${path.relative(RAIZ, path.join(DEST_CAPTURAS, 'overlays-hoja-de-contacto.png'))}`);
}

main().catch((error) => {
  console.error('arte:overlays — falló:', error);
  process.exitCode = 1;
});
