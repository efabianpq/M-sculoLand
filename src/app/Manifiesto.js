import manifiesto from '../../docs/asset-manifest.json';

// Acceso de solo lectura al manifiesto de assets (ARQUITECTURA.md §4.5).
// Ninguna escena escribe rutas de archivo a mano: pide la ruta por el id del
// manifiesto, que es eterno (§4.4). Así, cuando el arte definitivo reemplace
// los placeholders, no hay que tocar código.
export const LIENZO = manifiesto.lienzo;

const porId = new Map(manifiesto.assets.map((asset) => [asset.id, asset]));

export function assetDe(id) {
  const asset = porId.get(id);
  if (!asset) {
    throw new Error(`Manifiesto: no existe el asset "${id}" (docs/asset-manifest.json)`);
  }
  return asset;
}

export function rutaDeAsset(id) {
  return assetDe(id).ruta;
}

export function existeAsset(id) {
  return porId.has(id);
}
