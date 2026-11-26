// Servidor estático sin dependencias para MuscoLand (ARQUITECTURA.md §6.2).
// Sirve dist/ por defecto; usa --raiz=. en desarrollo si se necesita.
// Solo escucha en 127.0.0.1: el juego nunca se expone a la red del colegio.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const proyecto = path.resolve(__dirname, '..');

const argRaiz = process.argv.find((arg) => arg.startsWith('--raiz='));
const raiz = path.resolve(proyecto, argRaiz ? argRaiz.slice('--raiz='.length) : 'dist');

const PUERTO_INICIAL = 5180;
const PUERTO_FINAL = 5190;
const HOST = '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
};

function resolverRuta(urlPath) {
  const limpio = decodeURIComponent(urlPath.split('?')[0]);
  const relativo = limpio === '/' ? 'index.html' : limpio.replace(/^\/+/, '');
  const absoluto = path.normalize(path.join(raiz, relativo));

  if (!absoluto.startsWith(raiz)) {
    return null; // bloquea ../
  }
  return absoluto;
}

function servirArchivo(req, res, rutaAbsoluta) {
  const extension = path.extname(rutaAbsoluta).toLowerCase();
  const tipo = MIME[extension] || 'application/octet-stream';

  fs.stat(rutaAbsoluta, (errorStat, info) => {
    if (errorStat || !info.isFile()) {
      enviar404(res);
      return;
    }

    const cabeceras = {
      'Content-Type': tipo,
      'Cache-Control': 'no-store',
      'Accept-Ranges': 'bytes'
    };

    const rango = req.headers.range;
    if (rango) {
      const [inicioStr, finStr] = rango.replace('bytes=', '').split('-');
      const inicio = Number(inicioStr) || 0;
      const fin = finStr ? Number(finStr) : info.size - 1;
      const largo = fin - inicio + 1;

      res.writeHead(206, {
        ...cabeceras,
        'Content-Range': `bytes ${inicio}-${fin}/${info.size}`,
        'Content-Length': largo
      });

      fs.createReadStream(rutaAbsoluta, { start: inicio, end: fin }).pipe(res);
      return;
    }

    res.writeHead(200, { ...cabeceras, 'Content-Length': info.size });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(rutaAbsoluta).pipe(res);
  });
}

function enviar404(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404 — no encontrado');
}

function crearServidor() {
  return http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405);
      res.end();
      return;
    }

    let rutaAbsoluta = resolverRuta(req.url);
    if (!rutaAbsoluta) {
      enviar404(res);
      return;
    }

    fs.stat(rutaAbsoluta, (error, info) => {
      if (!error && info.isFile()) {
        servirArchivo(req, res, rutaAbsoluta);
        return;
      }

      const tieneExtension = path.extname(rutaAbsoluta) !== '';
      if (!tieneExtension) {
        servirArchivo(req, res, path.join(raiz, 'index.html'));
      } else {
        enviar404(res);
      }
    });
  });
}

function intentarPuerto(servidor, puerto) {
  return new Promise((resolve, reject) => {
    servidor.once('error', (error) => {
      if (error.code === 'EADDRINUSE' && puerto < PUERTO_FINAL) {
        resolve(intentarPuerto(servidor, puerto + 1));
      } else {
        reject(error);
      }
    });
    servidor.listen(puerto, HOST, () => resolve(puerto));
  });
}

async function iniciar() {
  if (!fs.existsSync(raiz)) {
    console.error(`No existe la carpeta a servir: ${raiz}`);
    console.error('Ejecute "npm run build" primero (o use --raiz=. en desarrollo).');
    process.exit(1);
  }

  const servidor = crearServidor();
  const puerto = await intentarPuerto(servidor, PUERTO_INICIAL);
  const url = `http://${HOST}:${puerto}/`;
  const archivoEstado = path.join(proyecto, '.muscoland-servidor.txt');

  fs.writeFileSync(archivoEstado, `${url}\n${process.pid}\n`);
  console.log(`MuscoLand servido en ${url} (raíz: ${raiz})`);

  const limpiar = () => {
    try {
      fs.unlinkSync(archivoEstado);
    } catch {
      // ya no existe, no pasa nada
    }
    servidor.close(() => process.exit(0));
  };

  process.on('SIGINT', limpiar);
  process.on('SIGTERM', limpiar);
}

iniciar();
