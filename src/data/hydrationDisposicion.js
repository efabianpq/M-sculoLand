// Datos de HydrationScene (ESPECIFICACION.md §7.2; PLAN_CONSTRUCCION.md,
// tarea P12). Todo dirigido por datos (CLAUDE.md): ni posiciones ni vasos
// viven en la escena.
//
// Los vasos son 2 o 3 variantes de UNA sola opción correcta (RF-10:
// "seleccionar agua"): todas son agua, solo cambia el tamaño. Elegir
// cualquiera produce la misma reacción de Max, así que no hay "vaso
// equivocado" (mismo criterio que las golosinas en foodItems.js: ninguna
// elección produce un mensaje de culpa).
// `asset` es el id del manifiesto con el vaso DIBUJADO (hallazgo 8 del
// encargo: «en la hidratación hay figuras geométricas y no figuras de vasos
// de agua»). Los tres dibujos comparten lienzo de 300 × 420 y están
// apoyados en el mismo borde inferior, así que colocarlos sobre la misma
// línea de mesa basta para que se vean a tres tamaños sin cuadrar nada.
export const VASOS = [
  { id: 'pequeno', nombre: 'Vaso pequeño', asset: 'vaso_pequeno', alturaRel: 0.62 },
  { id: 'mediano', nombre: 'Vaso mediano', asset: 'vaso_mediano', alturaRel: 0.8 },
  { id: 'grande', nombre: 'Vaso grande', asset: 'vaso_grande', alturaRel: 1 }
];

// Composición en el lienzo de 1920×1080: Max centrado un poco a la
// izquierda, los vasos en fila a su derecha. La fila entera queda sobre
// y < 790 para no competir con el subtítulo grande de AudioManager
// (comentario de DISPOSICION en foodItems.js explica la franja exacta).
export const DISPOSICION = {
  // `alto` es la altura del personaje en pantalla; el lienzo del Max
  // ilustrado mide 1000 x 1250 y la escala sale de dividir. El valor es
  // el que medía el Max anterior en esta escena, para que la composición
  // no se moviera al cambiar de arte.
  max: { origen: { x: 800, y: 1000 }, alto: 857 },
  // Tamaño del globo calculado, no a ojo: el texto va a 48 px y una línea
  // mide 65 px medidos en el propio juego. Con el ancho útil (menos 32 px
  // de relleno a cada lado) y unos 26 px por carácter salen las líneas que
  // necesita la frase más larga de esta etapa, y de ahí el alto.
  // scripts/validar-datos.mjs lo comprueba etapa por etapa.
  dialogo: { x: 40, y: 140, ancho: 500, alto: 312 },
  // La fila de vasos se apoya en la mesa del fondo ilustrado
  // (`bg_hydration`, cuyo tablero está en y = 742): `baseY` es esa línea.
  // `alto` es la altura en pantalla del dibujo completo de 300 × 420, y el
  // ancho sale de su proporción, no de un número aparte.
  vasos: {
    baseY: 752,
    // La fila termina en x ≈ 1733, justo antes de la jarra que el fondo
    // dibuja en el extremo derecho de la mesa (x 1736-1890).
    xInicio: 1150,
    separacion: 220,
    altoMaximo: 400,
    // El rótulo va DEBAJO de la mesa y pequeño: es para la docente, no para
    // los niños, que ya tienen el vaso dibujado (hallazgo 8). Antes flotaba
    // a media pared, en blanco sobre un fondo claro y sin nada que lo
    // sujetara.
    etiqueta: { y: 820, tamano: 26 }
  },
  reinicio: { x: 1856, y: 1012, lado: 72, sostenerMs: 2000 },
  volver: { x: 1760, y: 1012, lado: 72, sostenerMs: 600 },
  depuracion: { paso: 128, info: { x: 48, y: 430 } }
};
