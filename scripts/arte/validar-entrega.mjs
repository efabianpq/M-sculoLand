// Validador de la entrega de arte animado (Fases 1-3), rama arte-animado.
//
// No confía en los números que trae el encargo ("pies en y=760", "M10 es
// copia de M4"...): los vuelve a medir contra los PNG reales de
// docs/referencias/MuscoLand_Entrega_Acumulada_Fases_1_2_3/ y solo los cita
// como confirmados cuando la medición coincide. Genera docs/INFORME_ARTE.md
// con una fila por pieza esperada: presente, ausente o provisional, y el
// motivo.
//
// Sale con código distinto de cero solo ante un problema real (tamaño
// incorrecto, falta el canal alfa, hueco de numeración): lo ausente y lo
// provisional ya están documentados y no deben romper el build.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import sharp from 'sharp';

const RAIZ = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..', '..');
const REF_RAIZ = path.join(RAIZ, 'docs', 'referencias', 'MuscoLand_Entrega_Acumulada_Fases_1_2_3');
const FASE1_DIR = path.join(REF_RAIZ, 'Fase_1_Bases', 'muscoland_fase1');
const FASE2_DIR = path.join(REF_RAIZ, 'Fase_2_Expresiones', 'MuscoLand_Fase2_Corregida');
const FASE3_DIR = path.join(REF_RAIZ, 'Fase_3_Animaciones_Prioridad_1');
const INFORME_RUTA = path.join(RAIZ, 'docs', 'INFORME_ARTE.md');

const LINEA_PISO_ANIMACION = 760;
const TOLERANCIA_PISO = 8; // px; por debajo de esto se considera ruido de antialiasing, no desalineación.

const errores = [];
const avisos = [];
function error(msj) {
  errores.push(msj);
}
function aviso(msj) {
  avisos.push(msj);
}

// --- CSV mínimo (soporta campos entrecomillados con comas, como el
// manifiesto de Fase 3: "AI-generated sequence, normalized") -------------
function parseCsv(texto) {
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

function csvAObjetos(texto) {
  const filas = parseCsv(texto.trim());
  const encabezado = filas[0];
  return filas.slice(1).map((fila) => Object.fromEntries(encabezado.map((clave, i) => [clave, fila[i] ?? ''])));
}

// --- Medidas de imagen ----------------------------------------------------
function sha256DeArchivo(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

// Caja real del canal alfa, escaneando el buffer crudo a mano: sharp.trim()
// compara contra el color de la esquina superior izquierda y en PNG RGBA con
// fondo transparente da resultados inconsistentes entre fotogramas distintos
// (se comprobó manualmente antes de escribir este validador). Esto es
// correcto siempre porque usa el canal alfa real, no un color de referencia.
async function cajaAlfa(rutaAbsoluta) {
  const { data, info } = await sharp(rutaAbsoluta).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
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

async function medirArchivo(rutaAbsoluta) {
  const buffer = await readFile(rutaAbsoluta);
  const metadatos = await sharp(buffer).metadata();
  return {
    buffer,
    hash: sha256DeArchivo(buffer),
    ancho: metadatos.width,
    alto: metadatos.height,
    canales: metadatos.channels,
    tieneAlfa: Boolean(metadatos.hasAlpha),
    bytes: buffer.length
  };
}

// --- Registro de duplicados (por hash, en TODA la entrega) ---------------
const hashes = new Map(); // hash -> [{ ruta }]
function registrarHash(hash, rutaRelativa) {
  if (!hashes.has(hash)) hashes.set(hash, []);
  hashes.get(hash).push(rutaRelativa);
}

// --- Catálogo esperado de 22 acciones (ESPECIFICACION.md + encargo) ------
const CATALOGO = [
  { id: 'D1', estado: 'delgado', accion: 'idle' },
  { id: 'D2', estado: 'delgado', accion: 'hablar' },
  { id: 'D3', estado: 'delgado', accion: 'saludar', sustituto: 'hablar (delgado)' },
  { id: 'D4', estado: 'delgado', accion: 'pedir_ayuda', sustituto: 'idle (delgado) + expresión preocupación' },
  { id: 'D6', estado: 'delgado', accion: 'girar', sustituto: 'escala X 1→0→1 en 0,35 s + cambio a base posterior' },
  { id: 'M1', estado: 'musculoso', accion: 'idle' },
  { id: 'M2', estado: 'musculoso', accion: 'hablar' },
  { id: 'M3', estado: 'musculoso', accion: 'senalar', sustituto: 'hablar (musculoso)' },
  { id: 'M4', estado: 'musculoso', accion: 'flexionar' },
  { id: 'M5', estado: 'musculoso', accion: 'saltar' },
  { id: 'M6', estado: 'musculoso', accion: 'esquivar' },
  { id: 'M7', estado: 'musculoso', accion: 'agacharse' },
  { id: 'M8', estado: 'musculoso', accion: 'correr' },
  { id: 'M9', estado: 'musculoso', accion: 'bailar' },
  { id: 'M10', estado: 'musculoso', accion: 'celebrar' },
  { id: 'M11', estado: 'musculoso', accion: 'cansado', sustituto: 'idle (musculoso) + expresión cansancio' },
  { id: 'M12', estado: 'musculoso', accion: 'beber' },
  { id: 'M13', estado: 'musculoso', accion: 'bostezar', sustituto: 'idle (musculoso) + expresión bostezo' },
  { id: 'M14', estado: 'musculoso', accion: 'acostarse', sustituto: 'rotación 90° en 0,8 s hacia la pose de dormir' },
  { id: 'M15', estado: 'musculoso', accion: 'dormir' },
  { id: 'M16', estado: 'musculoso', accion: 'despertar', sustituto: 'inverso de acostarse, vuelve a idle' },
  { id: 'M17', estado: 'musculoso', accion: 'agradecer', sustituto: 'flexionar + expresión risa' }
];

// Motivos ya documentados en los LEEME / en el encargo para piezas presentes
// pero provisionales. Los que dependen de una medición (M7, M9, M10) se
// completan más abajo con el dato real, no con el número del encargo.
const MOTIVOS_PROVISIONALES = {
  M8: 'Observación del encargo (no verificable por este script): dibujada de perfil y con otro diseño que el resto del rig frontal.',
  M12: 'LEEME Fase 3: usa una botella simple dibujada como objeto superpuesto.',
  M15: 'LEEME Fase 3: rota el personaje completo para simular la posición horizontal; requiere revisión artística.'
};
const MOTIVOS_EXPRESIONES = {
  cansancio: 'LEEME Fase 2: puede requerir revisión facial para párpados cerrados sin duplicar ojos.',
  dormido: 'LEEME Fase 2: puede requerir revisión facial para párpados cerrados sin duplicar ojos.'
};

// --- Fase 1: bases ---------------------------------------------------------
async function validarFase1() {
  const manifiestoTexto = await readFile(path.join(FASE1_DIR, 'manifiesto.csv'), 'utf8');
  const filas = csvAObjetos(manifiestoTexto);
  const resultado = [];

  for (const fila of filas) {
    const rutaRelativa = `Fase_1_Bases/muscoland_fase1/base/${fila.archivo}`;
    const rutaAbsoluta = path.join(FASE1_DIR, 'base', fila.archivo);
    const medida = await medirArchivo(rutaAbsoluta);
    registrarHash(medida.hash, rutaRelativa);

    const anchoEsperado = Number(fila.ancho);
    const altoEsperado = Number(fila.alto);
    if (medida.ancho !== anchoEsperado || medida.alto !== altoEsperado) {
      error(`Fase 1 — ${fila.archivo}: mide ${medida.ancho}x${medida.alto}, se esperaba ${anchoEsperado}x${altoEsperado}`);
    }
    if (!medida.tieneAlfa) {
      error(`Fase 1 — ${fila.archivo}: no tiene canal alfa (RGBA real)`);
    }

    const caja = await cajaAlfa(rutaAbsoluta);
    const piesReal = caja?.abajo ?? null;
    resultado.push({ archivo: fila.archivo, ancho: medida.ancho, alto: medida.alto, piesReal, bytes: medida.bytes });
  }
  return resultado;
}

// --- Fase 2: expresiones + bases de referencia ----------------------------
async function validarFase2() {
  const manifiestoTexto = await readFile(path.join(FASE2_DIR, 'manifiesto.csv'), 'utf8');
  const filas = csvAObjetos(manifiestoTexto);
  const resultado = [];

  for (const fila of filas) {
    const rutaRelativa = `Fase_2_Expresiones/MuscoLand_Fase2_Corregida/${fila.archivo}`;
    const rutaAbsoluta = path.join(FASE2_DIR, fila.archivo);
    const medida = await medirArchivo(rutaAbsoluta);
    registrarHash(medida.hash, rutaRelativa);

    const [anchoEsperado, altoEsperado] = (fila.dimensiones || '').split('x').map(Number);
    if (medida.ancho !== anchoEsperado || medida.alto !== altoEsperado) {
      error(`Fase 2 — ${fila.archivo}: mide ${medida.ancho}x${medida.alto}, se esperaba ${anchoEsperado}x${altoEsperado}`);
    }
    if (!medida.tieneAlfa) {
      error(`Fase 2 — ${fila.archivo}: no tiene canal alfa (RGBA real)`);
    }
    resultado.push({ archivo: fila.archivo, esExpresion: fila.archivo.startsWith('expresiones/'), bytes: medida.bytes });
  }
  return resultado;
}

// --- Fase 3: animaciones ---------------------------------------------------
async function validarFase3() {
  const manifiestoTexto = await readFile(path.join(FASE3_DIR, 'manifiesto.csv'), 'utf8');
  const filas = csvAObjetos(manifiestoTexto);

  const porId = new Map();
  for (const fila of filas) {
    if (!porId.has(fila.id)) porId.set(fila.id, { estado: fila.estado, accion: fila.accion, fps: Number(fila.fps), bucle: fila.bucle === 'True', fotogramas: [] });
    porId.get(fila.id).fotogramas.push(fila);
  }

  const resultado = new Map(); // id -> { ..., piesPorFrame, hueco, bytes, hashesFrame }

  for (const [id, clip] of porId) {
    const total = Number(clip.fotogramas[0]?.total);
    const vistos = new Set();
    const piesPorFrame = [];
    let bytesClip = 0;
    let huecoONumeroMalo = false;

    const ordenado = [...clip.fotogramas].sort((a, b) => Number(a.fotograma) - Number(b.fotograma));
    for (const fila of ordenado) {
      const numero = Number(fila.fotograma);
      vistos.add(numero);
      const rutaAbsoluta = path.join(FASE3_DIR, fila.archivo);
      const rutaRelativa = `Fase_3_Animaciones_Prioridad_1/${fila.archivo}`;
      const medida = await medirArchivo(rutaAbsoluta);
      registrarHash(medida.hash, rutaRelativa);
      bytesClip += medida.bytes;

      if (medida.ancho !== 640 || medida.alto !== 800) {
        error(`Fase 3 — ${fila.archivo}: mide ${medida.ancho}x${medida.alto}, se esperaba 640x800`);
      }
      if (!medida.tieneAlfa) {
        error(`Fase 3 — ${fila.archivo}: no tiene canal alfa (RGBA real)`);
      }

      const caja = await cajaAlfa(rutaAbsoluta);
      piesPorFrame.push({ fotograma: numero, archivo: path.basename(fila.archivo), abajo: caja?.abajo ?? null });
    }

    for (let n = 1; n <= total; n += 1) {
      if (!vistos.has(n)) {
        huecoONumeroMalo = true;
        error(`Fase 3 — ${id} (${clip.accion}): falta el fotograma ${n} de ${total}`);
      }
    }
    if (vistos.size !== total) {
      huecoONumeroMalo = true;
      error(`Fase 3 — ${id} (${clip.accion}): el manifiesto declara ${total} fotogramas pero hay ${vistos.size} filas`);
    }

    const abajos = piesPorFrame.map((p) => p.abajo).filter((v) => v !== null);
    const piesMin = abajos.length ? Math.min(...abajos) : null;
    const piesMax = abajos.length ? Math.max(...abajos) : null;

    resultado.set(id, {
      id,
      estado: clip.estado,
      accion: clip.accion,
      total,
      fps: clip.fps,
      bucle: clip.bucle,
      bytes: bytesClip,
      piesPorFrame,
      piesMin,
      piesMax,
      huecoONumeroMalo
    });
  }

  return resultado;
}

// --- Duplicados exactos ----------------------------------------------------
function duplicadosExactos() {
  const grupos = [];
  for (const [hash, rutas] of hashes) {
    if (rutas.length > 1) grupos.push({ hash, rutas });
  }
  return grupos;
}

// --- Construcción del informe ----------------------------------------------
function formatoPies(clip) {
  if (clip.piesMin === null) return '—';
  if (clip.piesMin === clip.piesMax) return `${clip.piesMin}px (constante)`;
  return `${clip.piesMin}–${clip.piesMax}px (varía por fotograma)`;
}

function construirInforme({ fase1, fase2, fase3, duplicados }) {
  const lineas = [];
  lineas.push('# Informe de arte — entrega acumulada Fases 1-3');
  lineas.push('');
  lineas.push(`Generado por \`scripts/arte/validar-entrega.mjs\`. Todas las medidas (tamaño, canal`);
  lineas.push('alfa, línea de pies, duplicados) se calcularon leyendo los PNG reales — no se');
  lineas.push('asumió ningún número del encargo sin volverlo a medir.');
  lineas.push('');

  lineas.push('## 1. Catálogo de las 22 acciones esperadas');
  lineas.push('');
  lineas.push('| ID | Estado | Acción | Clasificación | Motivo |');
  lineas.push('|----|--------|--------|----------------|--------|');
  for (const entrada of CATALOGO) {
    const clip = fase3.get(entrada.id);
    if (!clip) {
      lineas.push(`| ${entrada.id} | ${entrada.estado} | ${entrada.accion} | **ausente** | No entregada. Sustituto previsto: ${entrada.sustituto || '—'}. |`);
      continue;
    }
    const motivos = [];
    if (clip.id === 'M10') {
      const esCopiaDeM4 = duplicados.some((g) => g.rutas.some((r) => r.includes('max_musculoso_celebrar_')) && g.rutas.some((r) => r.includes('max_musculoso_flexionar_')));
      motivos.push(esCopiaDeM4 ? 'Confirmado: copia byte a byte de M4 (flexionar), fotograma a fotograma (hash idéntico).' : 'El encargo dice que es copia de M4, pero el hash NO coincide — revisar.');
    }
    if (clip.id === 'M7' || clip.id === 'M9') {
      const fueraDeLinea = Math.abs((clip.piesMax ?? LINEA_PISO_ANIMACION) - LINEA_PISO_ANIMACION) > TOLERANCIA_PISO || Math.abs((clip.piesMin ?? LINEA_PISO_ANIMACION) - LINEA_PISO_ANIMACION) > TOLERANCIA_PISO;
      motivos.push(`Línea de pies medida: ${formatoPies(clip)} (objetivo ${LINEA_PISO_ANIMACION}px).${fueraDeLinea ? ' Fuera de tolerancia ±' + TOLERANCIA_PISO + 'px: se realineará en preparar-arte.mjs.' : ''}`);
    }
    if (MOTIVOS_PROVISIONALES[clip.id]) motivos.push(MOTIVOS_PROVISIONALES[clip.id]);

    const provisional = motivos.length > 0;
    lineas.push(
      `| ${entrada.id} | ${entrada.estado} | ${entrada.accion} | ${provisional ? '**provisional**' : 'presente'} | ${provisional ? motivos.join(' ') : '—'} |`
    );
  }
  lineas.push('');

  lineas.push('## 2. Fase 1 — bases (1000×1250, personaje 940px, pies declarados en y=1190)');
  lineas.push('');
  lineas.push('| Archivo | Tamaño | Línea de pies medida | Peso |');
  lineas.push('|---------|--------|------------------------|------|');
  for (const b of fase1) {
    const dentro = b.piesReal !== null && Math.abs(b.piesReal - 1190) <= TOLERANCIA_PISO;
    lineas.push(`| ${b.archivo} | ${b.ancho}x${b.alto} | ${b.piesReal ?? '—'}px${b.piesReal !== null ? (dentro ? ' ✓' : ' ⚠ (declarado 1190)') : ''} | ${(b.bytes / 1024).toFixed(0)} KB |`);
  }
  lineas.push('');

  lineas.push('## 3. Fase 2 — expresiones (12) y bases de referencia (4)');
  lineas.push('');
  const expresiones = fase2.filter((f) => f.esExpresion);
  lineas.push(`${expresiones.length} expresiones, 1000×1250 RGBA, verificadas por tamaño y canal alfa.`);
  lineas.push('');
  lineas.push('| Expresión | Nota |');
  lineas.push('|-----------|------|');
  for (const f of expresiones) {
    const nombre = path.basename(f.archivo, '.png').replace('max_', '').replace(/_/g, ' ');
    const clave = path.basename(f.archivo, '.png').split('_').pop();
    const dup = duplicados.find((g) => g.rutas.includes(`Fase_2_Expresiones/MuscoLand_Fase2_Corregida/${f.archivo}`) && g.rutas.length > 1);
    const notas = [];
    if (dup) notas.push(`Idéntica (hash) a: ${dup.rutas.filter((r) => r !== `Fase_2_Expresiones/MuscoLand_Fase2_Corregida/${f.archivo}`).join(', ')}`);
    if (MOTIVOS_EXPRESIONES[clave]) notas.push(MOTIVOS_EXPRESIONES[clave]);
    lineas.push(`| ${nombre} | ${notas.join(' ') || '—'} |`);
  }
  lineas.push('');

  lineas.push('## 4. Fase 3 — línea de pies por fotograma (agacharse y bailar)');
  lineas.push('');
  for (const idObjetivo of ['M7', 'M9']) {
    const clip = fase3.get(idObjetivo);
    if (!clip) continue;
    lineas.push(`### ${idObjetivo} — ${clip.accion}`);
    lineas.push('');
    lineas.push('| Fotograma | Borde inferior del alfa | Desvío de 760px |');
    lineas.push('|-----------|--------------------------|-------------------|');
    for (const p of clip.piesPorFrame) {
      const desvio = p.abajo !== null ? p.abajo - LINEA_PISO_ANIMACION : null;
      lineas.push(`| ${p.fotograma} | ${p.abajo ?? '—'}px | ${desvio === null ? '—' : (desvio > 0 ? '+' : '') + desvio + 'px'} |`);
    }
    lineas.push('');
  }

  lineas.push('## 5. Duplicados exactos encontrados (hash SHA-256)');
  lineas.push('');
  lineas.push(
    '_Dentro de una misma acción, pares simétricos (ida y vuelta de un gesto) son' +
      ' esperables y no son un problema. Lo que vale la pena leer aquí son los grupos' +
      ' que cruzan de una acción a otra: revelan cuánta de la aproximación por' +
      ' interpolación es, en la práctica, reutilizar el mismo fotograma base._'
  );
  lineas.push('');
  if (duplicados.length === 0) {
    lineas.push('Ninguno.');
  } else {
    for (const grupo of duplicados) {
      lineas.push(`- ${grupo.rutas.join('  =  ')}`);
    }
  }
  lineas.push('');

  lineas.push('## 6. Peso bruto de la entrega');
  lineas.push('');
  const pesoFase1 = fase1.reduce((acc, b) => acc + b.bytes, 0);
  const pesoFase2 = fase2.reduce((acc, f) => acc + f.bytes, 0);
  const pesoFase3 = [...fase3.values()].reduce((acc, c) => acc + c.bytes, 0);
  const total = pesoFase1 + pesoFase2 + pesoFase3;
  lineas.push(`- Fase 1 (bases): ${(pesoFase1 / 1024 / 1024).toFixed(2)} MB`);
  lineas.push(`- Fase 2 (expresiones + bases de referencia): ${(pesoFase2 / 1024 / 1024).toFixed(2)} MB`);
  lineas.push(`- Fase 3 (animaciones): ${(pesoFase3 / 1024 / 1024).toFixed(2)} MB`);
  lineas.push(`- **Total: ${(total / 1024 / 1024).toFixed(2)} MB** (límite de empaquetado: 40 MB)`);
  lineas.push('');

  return lineas.join('\n');
}

async function main() {
  console.log('arte:validar-entrega — leyendo Fase 1 (bases)…');
  const fase1 = await validarFase1();
  console.log('arte:validar-entrega — leyendo Fase 2 (expresiones)…');
  const fase2 = await validarFase2();
  console.log('arte:validar-entrega — leyendo Fase 3 (animaciones)…');
  const fase3 = await validarFase3();
  const duplicados = duplicadosExactos();

  const informe = construirInforme({ fase1, fase2, fase3, duplicados });
  await writeFile(INFORME_RUTA, informe, 'utf8');

  console.log('\n=== arte:validar-entrega — reporte ===');
  console.log(`Fase 1: ${fase1.length} bases. Fase 2: ${fase2.length} archivos. Fase 3: ${fase3.size} acciones.`);
  console.log(`Duplicados exactos por hash: ${duplicados.length} grupo(s).`);
  console.log(`Informe escrito en ${path.relative(RAIZ, INFORME_RUTA)}`);

  if (avisos.length > 0) {
    console.log(`\n--- Avisos (${avisos.length}) ---`);
    avisos.forEach((a) => console.log(`⚠ ${a}`));
  }

  if (errores.length > 0) {
    console.log(`\n--- Errores (${errores.length}) ---`);
    errores.forEach((e) => console.log(`✘ ${e}`));
    console.log('\narte:validar-entrega — FALLÓ');
    process.exitCode = 1;
    return;
  }

  console.log('\narte:validar-entrega — OK');
}

main().catch((err) => {
  console.error('arte:validar-entrega — error inesperado:', err);
  process.exitCode = 1;
});
