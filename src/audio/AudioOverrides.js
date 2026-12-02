// Reemplazos de audio puestos por la docente (hallazgo 1 del segundo
// encargo: «consola de administración de audios... y que yo pueda cargar mi
// propio mp3 para reemplazarlo»).
//
// Sin backend ni API remota (CLAUDE.md): el archivo que la docente elige
// nunca sale del navegador. Se guarda como Blob en IndexedDB —persiste entre
// sesiones, a diferencia de localStorage, que no admite binarios— y se sirve
// con un Object URL. `AudioManager` solo necesita una pregunta: "¿hay un
// reemplazo para este id?"; si no la hay, sigue con el asset del manifiesto
// exactamente como antes.
const BASE_DATOS = 'muscoland-audios';
const VERSION = 1;
const ALMACEN = 'reemplazos';

let promesaBD = null;
// id de audio -> Object URL ya creado, para no release/recrear en cada
// pregunta. Se llena una vez al arrancar (`cargar()`) y se mantiene al día
// en `establecer`/`quitar`.
const urlsEnMemoria = new Map();
const metaEnMemoria = new Map(); // id -> { nombre, tipo, tamanoBytes }

function abrirBD() {
  if (promesaBD) return promesaBD;
  promesaBD = new Promise((resolver, rechazar) => {
    const peticion = indexedDB.open(BASE_DATOS, VERSION);
    peticion.onupgradeneeded = () => {
      if (!peticion.result.objectStoreNames.contains(ALMACEN)) {
        peticion.result.createObjectStore(ALMACEN);
      }
    };
    peticion.onsuccess = () => resolver(peticion.result);
    peticion.onerror = () => rechazar(peticion.error);
  });
  return promesaBD;
}

function operacion(modo, fn) {
  return abrirBD().then(
    (bd) =>
      new Promise((resolver, rechazar) => {
        const tx = bd.transaction(ALMACEN, modo);
        const almacen = tx.objectStore(ALMACEN);
        const resultado = fn(almacen);
        tx.oncomplete = () => resolver(resultado?.result);
        tx.onerror = () => rechazar(tx.error);
      })
  );
}

// Se llama una sola vez, al arrancar la app (AppController): trae todos los
// reemplazos guardados en sesiones anteriores y les crea su Object URL, para
// que `obtenerRuta` pueda responder sin esperar a IndexedDB.
export async function cargar() {
  const bd = await abrirBD();
  const entradas = await new Promise((resolver, rechazar) => {
    const tx = bd.transaction(ALMACEN, 'readonly');
    const almacen = tx.objectStore(ALMACEN);
    const peticion = almacen.getAllKeys();
    const peticionValores = almacen.getAll();
    tx.oncomplete = () => resolver(peticion.result.map((clave, i) => [clave, peticionValores.result[i]]));
    tx.onerror = () => rechazar(tx.error);
  });

  for (const [id, registro] of entradas) {
    if (!registro?.blob) continue;
    urlsEnMemoria.set(id, URL.createObjectURL(registro.blob));
    metaEnMemoria.set(id, { nombre: registro.nombre, tipo: registro.tipo, tamanoBytes: registro.blob.size });
  }
  return [...metaEnMemoria.keys()];
}

// Ruta a usar en vez de `rutaDeAsset(id)`, o null si no hay reemplazo.
export function obtenerRuta(id) {
  return urlsEnMemoria.get(id) || null;
}

export function tieneReemplazo(id) {
  return urlsEnMemoria.has(id);
}

export function metaDe(id) {
  return metaEnMemoria.get(id) || null;
}

// Guarda el archivo que soltó o eligió la docente. Devuelve el Object URL
// nuevo para que quien llame pueda invalidar cachés de audio que ya tenían
// el anterior cargado.
export async function establecer(id, archivo) {
  await operacion('readwrite', (almacen) =>
    almacen.put({ blob: archivo, nombre: archivo.name, tipo: archivo.type }, id)
  );

  const anterior = urlsEnMemoria.get(id);
  if (anterior) URL.revokeObjectURL(anterior);

  const url = URL.createObjectURL(archivo);
  urlsEnMemoria.set(id, url);
  metaEnMemoria.set(id, { nombre: archivo.name, tipo: archivo.type, tamanoBytes: archivo.size });
  return url;
}

// Vuelve al audio original del manifiesto.
export async function quitar(id) {
  await operacion('readwrite', (almacen) => almacen.delete(id));
  const anterior = urlsEnMemoria.get(id);
  if (anterior) URL.revokeObjectURL(anterior);
  urlsEnMemoria.delete(id);
  metaEnMemoria.delete(id);
}
