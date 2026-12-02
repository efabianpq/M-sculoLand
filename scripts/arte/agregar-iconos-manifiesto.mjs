// Script de una sola vez: añade al manifiesto de assets los 16 íconos de
// músculo recortados del material imprimible (hallazgo 2 del segundo
// encargo: «adapta el juego a estos diseños»). No toca el resto del
// manifiesto (mismo criterio que scripts/generar-placeholders.mjs).
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MANIFIESTO_RUTA = path.join(RAIZ, 'docs', 'asset-manifest.json');

const ICONOS = [
  { id: 'icono_brazo_sup_izq', zona: 1, ancho: 161, alto: 190 },
  { id: 'icono_brazo_sup_der', zona: 2, ancho: 159, alto: 190 },
  { id: 'icono_brazo_post_izq', zona: 3, ancho: 194, alto: 188 },
  { id: 'icono_brazo_post_der', zona: 4, ancho: 192, alto: 188 },
  { id: 'icono_antebrazo_izq', zona: 5, ancho: 135, alto: 190 },
  { id: 'icono_antebrazo_der', zona: 6, ancho: 136, alto: 190 },
  { id: 'icono_pecho', zona: 7, ancho: 210, alto: 116 },
  { id: 'icono_abdomen', zona: 8, ancho: 170, alto: 190 },
  { id: 'icono_espalda_sup', zona: 9, ancho: 200, alto: 190 },
  { id: 'icono_espalda_inf', zona: 10, ancho: 202, alto: 189 },
  { id: 'icono_muslo_izq', zona: 11, ancho: 104, alto: 190 },
  { id: 'icono_muslo_der', zona: 12, ancho: 102, alto: 190 },
  { id: 'icono_isquio_izq', zona: 13, ancho: 98, alto: 190 },
  { id: 'icono_isquio_der', zona: 14, ancho: 98, alto: 190 },
  { id: 'icono_pantorrilla_izq', zona: 15, ancho: 99, alto: 190 },
  { id: 'icono_pantorrilla_der', zona: 16, ancho: 99, alto: 190 }
];

const manifiesto = JSON.parse(await readFile(MANIFIESTO_RUTA, 'utf8'));
const existentes = new Set(manifiesto.assets.map((a) => a.id));

for (const icono of ICONOS) {
  if (existentes.has(icono.id)) continue;
  manifiesto.assets.push({
    id: icono.id,
    tipo: 'icono',
    ruta: `assets/muscles/iconos/${icono.id}.png`,
    ancho: icono.ancho,
    alto: icono.alto,
    lienzoComun: false,
    requiereAlfa: true,
    zona: icono.zona,
    estado: 'final'
  });
}

await writeFile(MANIFIESTO_RUTA, `${JSON.stringify(manifiesto, null, 2)}\n`);
console.log(`Manifiesto actualizado con ${ICONOS.length} íconos de músculo.`);
