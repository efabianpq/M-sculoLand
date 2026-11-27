// Datos de FinalScene (ESPECIFICACION.md §8; PLAN_CONSTRUCCION.md, tarea
// P13). Todo dirigido por datos (CLAUDE.md): ni posiciones ni el tamaño de
// la cuadrícula del mural viven en la escena.
export const DISPOSICION = {
  // `alto` es la altura del personaje en pantalla; el lienzo del Max
  // ilustrado mide 1000 x 1250 y la escala sale de dividir. El valor es
  // el que medía el Max anterior en esta escena, para que la composición
  // no se moviera al cambiar de arte.
  max: { origen: { x: 480, y: 980 }, alto: 980 },
  dialogo: { x: 40, y: 120, ancho: 700, alto: 260 },

  // Mural de exploradores: cuadrícula de 5 x 3 = 15 tarjetas, una por niño
  // (ARQUITECTURA.md D4, TOTAL_POR_DEFECTO). Sin arte propio todavía: cada
  // tarjeta es un rectángulo dibujado, igual criterio que la mesa de
  // NutritionScene y la cama de SleepScene.
  mural: {
    titulo: { x: 1360, y: 150, tamano: 40 },
    xInicio: 940,
    yInicio: 230,
    columnas: 5,
    filas: 3,
    celda: { ancho: 180, alto: 140, separacionX: 20, separacionY: 20 },
    texto: { tamano: 30 }
  },

  // Botón visible (no oculto: ver el diploma propio es parte de la fiesta,
  // no una herramienta del facilitador). Zona táctil bien por encima del
  // mínimo de 120 px. x arranca después del 57vw donde puede llegar el
  // subtítulo grande (src/styles/main.css, .subtitulo-max) y y queda por
  // encima de los botones de reinicio/volver del borde inferior derecho.
  botonDiplomas: { x: 1480, y: 860, ancho: 420, alto: 120, tamanoTexto: 40 },

  estrellas: [
    { x: 120, y: 160 },
    { x: 760, y: 120 },
    { x: 220, y: 760 },
    { x: 1820, y: 850 },
    { x: 1700, y: 180 }
  ],

  reinicio: { x: 1856, y: 1012, lado: 72, sostenerMs: 2000 },
  volver: { x: 1760, y: 1012, lado: 72, sostenerMs: 600 },
  depuracion: { paso: 128, info: { x: 48, y: 430 } }
};
