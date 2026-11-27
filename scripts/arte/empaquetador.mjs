// Empaquetador de atlas tipo TexturePacker (formato "JSON array"), a mano:
// no se recorta ni se escala ninguna imagen (los lienzos conservan sus
// anclajes), así que cada "página" es solo una rejilla de estantes (shelf
// packing) con relleno fijo. Si un grupo no cabe en una página de
// `maxLado x maxLado`, se reparte en páginas adicionales del mismo grupo en
// vez de reducir resolución.
const RELLENO = 2;

export function empaquetarGrupo(nombreGrupo, items, { maxLado = 4096, relleno = RELLENO } = {}) {
  for (const item of items) {
    if (item.ancho + relleno * 2 > maxLado || item.alto + relleno * 2 > maxLado) {
      throw new Error(`empaquetador: "${item.id}" (${item.ancho}x${item.alto}) no entra en una página de ${maxLado}x${maxLado}`);
    }
  }

  // De mayor a menor alto: minimiza estantes a medio llenar.
  const ordenados = [...items].sort((a, b) => b.alto - a.alto);

  const paginas = [];
  let pagina = null;
  let cursorX = 0;
  let cursorY = 0;
  let altoEstante = 0;

  function nuevaPagina() {
    pagina = { nombre: `${nombreGrupo}__${paginas.length}`, ancho: 0, alto: 0, colocados: [] };
    paginas.push(pagina);
    cursorX = relleno;
    cursorY = relleno;
    altoEstante = 0;
  }

  nuevaPagina();

  for (const item of ordenados) {
    if (cursorX + item.ancho + relleno > maxLado) {
      cursorY += altoEstante + relleno;
      cursorX = relleno;
      altoEstante = 0;
    }
    if (cursorY + item.alto + relleno > maxLado) {
      nuevaPagina();
    }
    pagina.colocados.push({ ...item, x: cursorX, y: cursorY });
    cursorX += item.ancho + relleno;
    altoEstante = Math.max(altoEstante, item.alto);
    pagina.ancho = Math.max(pagina.ancho, cursorX + relleno - relleno, cursorX);
    pagina.alto = Math.max(pagina.alto, cursorY + item.alto + relleno);
  }

  // Ancho final de cada página: el máximo ocupado por cualquier estante.
  for (const p of paginas) {
    p.ancho = Math.max(...p.colocados.map((c) => c.x + c.ancho + relleno));
  }

  return paginas;
}

// Construye el JSON de atlas (formato que consume Phaser `load.atlas`) para
// una página ya empaquetada.
export function jsonDeAtlas(pagina, { archivoImagen }) {
  return {
    frames: pagina.colocados.map((c) => ({
      filename: c.id,
      frame: { x: c.x, y: c.y, w: c.ancho, h: c.alto },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: c.ancho, h: c.alto },
      sourceSize: { w: c.ancho, h: c.alto }
    })),
    meta: { image: archivoImagen, size: { w: pagina.ancho, h: pagina.alto }, scale: '1' }
  };
}
