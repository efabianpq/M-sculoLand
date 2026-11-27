// Receptor de capturas de pantalla para la verificación visual del juego
// (paso 7 del encargo de arte y comprobación de que un refactor no cambia
// nada en pantalla).
//
// Por qué un servidor y no un navegador headless: el proyecto es offline y
// sin dependencias de internet (CLAUDE.md), así que no se instala Playwright.
// En vez de eso, el juego se abre en el Chrome que ya está en la máquina y la
// propia página manda el PNG aquí con `fetch`. Las capturas salen del
// renderizador de Phaser (`game.renderer.snapshot`), así que son exactamente
// el lienzo de 1920×1080, sin barras del navegador ni reescalado.
//
// Solo escucha en 127.0.0.1 y solo escribe dentro de la carpeta de destino:
// es una herramienta de desarrollo, nunca parte de lo que se lleva al evento.
//
//   node scripts/capturas.mjs [--destino=docs/capturas-arte] [--puerto=5191]
//
// Y en la consola del juego (npm run dev):
//
//   await __capturar('muscle-00-inicio')
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const proyecto = path.resolve(__dirname, '..');

function argumento(nombre, pordefecto) {
  const prefijo = `--${nombre}=`;
  const encontrado = process.argv.find((arg) => arg.startsWith(prefijo));
  return encontrado ? encontrado.slice(prefijo.length) : pordefecto;
}

const destino = path.resolve(proyecto, argumento('destino', 'docs/capturas-arte'));
const puerto = Number(argumento('puerto', '5191'));
const HOST = '127.0.0.1';

fs.mkdirSync(destino, { recursive: true });

// El nombre llega en la URL y termina siendo un archivo: se limita a lo que
// puede ser un nombre de captura y se comprueba que el resultado no salga de
// la carpeta de destino.
function rutaSegura(nombreCrudo) {
  const nombre = decodeURIComponent(nombreCrudo).replace(/\.png$/i, '');
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(nombre)) return null;
  const ruta = path.resolve(destino, `${nombre}.png`);
  return ruta.startsWith(destino + path.sep) ? ruta : null;
}

function cabecerasCors(respuesta) {
  respuesta.setHeader('Access-Control-Allow-Origin', '*');
  respuesta.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  respuesta.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function leerCuerpo(peticion, limiteBytes = 40 * 1024 * 1024) {
  return new Promise((resolver, rechazar) => {
    const trozos = [];
    let total = 0;
    peticion.on('data', (trozo) => {
      total += trozo.length;
      if (total > limiteBytes) {
        rechazar(new Error('cuerpo demasiado grande'));
        peticion.destroy();
        return;
      }
      trozos.push(trozo);
    });
    peticion.on('end', () => resolver(Buffer.concat(trozos).toString('utf8')));
    peticion.on('error', rechazar);
  });
}

const PREFIJO_PNG = 'data:image/png;base64,';

const servidor = http.createServer(async (peticion, respuesta) => {
  cabecerasCors(respuesta);

  if (peticion.method === 'OPTIONS') {
    respuesta.writeHead(204).end();
    return;
  }

  const [, seccion, nombre] = (peticion.url || '').split('/');

  if (peticion.method === 'GET' && seccion === 'vivo') {
    respuesta.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end(destino);
    return;
  }

  if (peticion.method !== 'POST' || seccion !== 'captura' || !nombre) {
    respuesta.writeHead(404).end('no');
    return;
  }

  const ruta = rutaSegura(nombre);
  if (!ruta) {
    respuesta.writeHead(400).end('nombre no válido');
    return;
  }

  try {
    const cuerpo = await leerCuerpo(peticion);
    if (!cuerpo.startsWith(PREFIJO_PNG)) {
      respuesta.writeHead(400).end('se esperaba un data URL de PNG');
      return;
    }
    const datos = Buffer.from(cuerpo.slice(PREFIJO_PNG.length), 'base64');
    fs.writeFileSync(ruta, datos);
    const kb = Math.round(datos.length / 1024);
    console.log(`✔ ${path.relative(proyecto, ruta)} (${kb} KB)`);
    respuesta.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end('ok');
  } catch (error) {
    console.warn(`✗ ${nombre}: ${error.message}`);
    respuesta.writeHead(500).end(error.message);
  }
});

servidor.listen(puerto, HOST, () => {
  console.log(`Receptor de capturas en http://${HOST}:${puerto}`);
  console.log(`Destino: ${path.relative(proyecto, destino)}`);
  console.log('En la consola del juego: await __capturar(\'nombre\')');
});
