// Datos de HydrationScene (ESPECIFICACION.md §7.2; PLAN_CONSTRUCCION.md,
// tarea P12). Todo dirigido por datos (CLAUDE.md): ni posiciones ni vasos
// viven en la escena.
//
// Los vasos son 2 o 3 variantes de UNA sola opción correcta (RF-10:
// "seleccionar agua"): todas son agua, solo cambia el tamaño. Elegir
// cualquiera produce la misma reacción de Max, así que no hay "vaso
// equivocado" (mismo criterio que las golosinas en foodItems.js: ninguna
// elección produce un mensaje de culpa).
export const VASOS = [
  { id: 'pequeno', nombre: 'Vaso pequeño', color: '#4FBF8B', alturaRel: 0.62 },
  { id: 'mediano', nombre: 'Vaso mediano', color: '#3D8BF0', alturaRel: 0.8 },
  { id: 'grande', nombre: 'Vaso grande', color: '#2F6FED', alturaRel: 1 }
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
  max: { origen: { x: 620, y: 1000 }, alto: 857 },
  dialogo: { x: 40, y: 140, ancho: 620, alto: 220 },
  vasos: {
    y: 620,
    xInicio: 1220,
    separacion: 220,
    ancho: 150,
    altoMaximo: 220,
    etiqueta: { y: 150, tamano: 26 }
  },
  reinicio: { x: 1856, y: 1012, lado: 72, sostenerMs: 2000 },
  volver: { x: 1760, y: 1012, lado: 72, sostenerMs: 600 },
  depuracion: { paso: 128, info: { x: 48, y: 430 } }
};
