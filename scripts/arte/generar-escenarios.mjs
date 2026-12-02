// Genera el arte ilustrado de escenarios y objetos (`npm run arte:escenarios`).
//
// Qué resuelve: hasta ahora los ocho fondos eran placeholders (una cuadrícula
// gris con el nombre escrito encima) y las escenas dibujaban los vasos, los
// alimentos y la cama como rectángulos de color. Los hallazgos 1, 7, 8, 9 y
// 11 del encargo son exactamente eso: «los gráficos del juego son muy
// planos», «en la alimentación no debe ser con colores sino con figuras»,
// «en la hidratación hay figuras geométricas y no vasos de agua», «la cama
// sale muy en la parte inferior».
//
// El dibujo vive en escenarios.mjs y objetos.mjs como SVG; aquí solo se
// rasteriza con sharp y se actualiza docs/asset-manifest.json, que es la
// única fuente de rutas de la aplicación (ARQUITECTURA.md §4.5). Marcar un
// asset como `final` tiene efecto real: varias escenas tienen un plan B
// dibujado por código para cuando el asset es `placeholder`, y se apaga solo
// cuando el arte llega.
//
// Es idempotente: se puede volver a correr tantas veces como haga falta.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import {
  fondoCircuito,
  fondoCocina,
  fondoCuarto,
  fondoFinal,
  fondoHidratacion,
  fondoMusculos,
  fondoParque,
  fondoPortada
} from './escenarios.mjs';
import { ALIMENTOS, VASOS, botonCasa, botonJugar, cama, logo, nubeSuelta, vaso } from './objetos.mjs';
import { DISPOSICION as DISPOSICION_MOVIMIENTO } from '../../src/data/movementChallenges.js';

const RAIZ = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..', '..');
const PUBLICO = path.join(RAIZ, 'public');
const MANIFIESTO = path.join(RAIZ, 'docs', 'asset-manifest.json');

// id -> { ruta relativa a public/, svg, tipo }. El id es el del manifiesto y
// es eterno (§4.4): las escenas piden el asset por id, nunca por ruta.
function piezas() {
  const lista = [
    // Fondos de etapa
    { id: 'bg_portada', tipo: 'fondo', ruta: 'assets/backgrounds/portada/bg_portada.png', svg: fondoPortada() },
    { id: 'bg_parque', tipo: 'fondo', ruta: 'assets/backgrounds/parque/bg_parque.png', svg: fondoParque() },
    { id: 'bg_muscle', tipo: 'fondo', ruta: 'assets/backgrounds/muscle/bg_muscle.png', svg: fondoMusculos() },
    {
      id: 'bg_movement_front',
      tipo: 'fondo',
      ruta: 'assets/backgrounds/movement-front/bg_movement_front.png',
      // La pista se dibuja con las MISMAS constantes de perspectiva que usa
      // la escena para colocar los obstáculos: una sola verdad.
      svg: fondoCircuito(DISPOSICION_MOVIMIENTO.escenario)
    },
    { id: 'bg_nutrition', tipo: 'fondo', ruta: 'assets/backgrounds/nutrition/bg_nutrition.png', svg: fondoCocina() },
    { id: 'bg_hydration', tipo: 'fondo', ruta: 'assets/backgrounds/hydration/bg_hydration.png', svg: fondoHidratacion() },
    { id: 'bg_bedroom', tipo: 'fondo', ruta: 'assets/backgrounds/bedroom/bg_bedroom.png', svg: fondoCuarto() },
    { id: 'bg_finale', tipo: 'fondo', ruta: 'assets/backgrounds/finale/bg_finale.png', svg: fondoFinal() },

    // Objetos
    { id: 'obj_cama', tipo: 'objeto', ruta: 'assets/props/obj_cama.png', svg: cama() },
    { id: 'obj_nube', tipo: 'objeto', ruta: 'assets/props/obj_nube.png', svg: nubeSuelta() },
    { id: 'ui_logo', tipo: 'ui', ruta: 'assets/ui/ui_logo.png', svg: logo() },
    { id: 'ui_boton_jugar', tipo: 'ui', ruta: 'assets/ui/ui_boton_jugar.png', svg: botonJugar() },
    { id: 'ui_boton_casa', tipo: 'ui', ruta: 'assets/ui/ui_boton_casa.png', svg: botonCasa() }
  ];

  for (const [id, medidas] of Object.entries(VASOS)) {
    lista.push({ id, tipo: 'objeto', ruta: `assets/props/${id}.png`, svg: vaso(medidas) });
  }

  for (const [id, dibujar] of Object.entries(ALIMENTOS)) {
    lista.push({ id, tipo: 'alimento', ruta: `assets/food/${id}.png`, svg: dibujar() });
  }

  return lista;
}

async function escribirPieza(pieza) {
  const destino = path.join(PUBLICO, pieza.ruta);
  await mkdir(path.dirname(destino), { recursive: true });
  // librsvg rasteriza a 72 ppp: con eso, 1 unidad de SVG = 1 píxel, que es
  // lo que declara el manifiesto y lo que esperan las escenas.
  const imagen = sharp(Buffer.from(pieza.svg), { density: 72 });
  const info = await imagen.png({ compressionLevel: 9 }).toFile(destino);
  return { ...pieza, ancho: info.width, alto: info.height, bytes: info.size };
}

// Mete (o actualiza) la pieza en el manifiesto. Lo que no toca, no se mueve:
// el manifiesto tiene entradas de audio, de atlas y de overlays que este
// script no genera.
function fusionarManifiesto(manifiesto, generadas) {
  const porId = new Map(manifiesto.assets.map((asset) => [asset.id, asset]));

  for (const pieza of generadas) {
    const previo = porId.get(pieza.id) || {};
    porId.set(pieza.id, {
      ...previo,
      id: pieza.id,
      tipo: pieza.tipo,
      ruta: pieza.ruta,
      ancho: pieza.ancho,
      alto: pieza.alto,
      requiereAlfa: pieza.tipo !== 'fondo',
      estado: 'final'
    });
  }

  return { ...manifiesto, assets: [...porId.values()] };
}

async function principal() {
  const lista = piezas();
  const generadas = [];

  for (const pieza of lista) {
    const resultado = await escribirPieza(pieza);
    generadas.push(resultado);
    console.log(
      `  ✔ ${resultado.id.padEnd(20)} ${String(resultado.ancho).padStart(4)}×${String(resultado.alto).padEnd(4)}  ${(resultado.bytes / 1024).toFixed(0)} KiB  ${resultado.ruta}`
    );
  }

  const manifiesto = JSON.parse(await readFile(MANIFIESTO, 'utf8'));
  const actualizado = fusionarManifiesto(manifiesto, generadas);
  await writeFile(MANIFIESTO, `${JSON.stringify(actualizado, null, 2)}\n`, 'utf8');

  console.log(`\n${generadas.length} piezas generadas; docs/asset-manifest.json actualizado.`);
}

principal().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
