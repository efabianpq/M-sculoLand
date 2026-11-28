// Datos de FinalScene (ESPECIFICACION.md §8; PLAN_CONSTRUCCION.md, tarea
// P13). Todo dirigido por datos (CLAUDE.md): ni posiciones ni el tamaño de
// la cuadrícula del mural viven en la escena.
export const DISPOSICION = {
  // `alto` es la altura del personaje en pantalla; el lienzo del Max
  // ilustrado mide 1000 x 1250 y la escala sale de dividir. El valor es
  // el que medía el Max anterior en esta escena, para que la composición
  // no se moviera al cambiar de arte.
  // A la derecha del globo y a la izquierda del mural. Los tres no caben a
  // la vez a tamaño completo (520 + 492 + 980 = 1992 px en una pantalla de
  // 1920), así que Max baja de 980 a 820 px de alto y el mural estrecha sus
  // tarjetas. Antes se le cortaba la cabeza por arriba.
  max: { origen: { x: 810, y: 1042 }, alto: 820 },
  // Tamaño del globo calculado, no a ojo: el texto va a 48 px y una línea
  // mide 65 px medidos en el propio juego. Con el ancho útil (menos 32 px
  // de relleno a cada lado) y unos 26 px por carácter salen las líneas que
  // necesita la frase más larga de esta etapa, y de ahí el alto.
  // scripts/validar-datos.mjs lo comprueba etapa por etapa.
  dialogo: { x: 40, y: 140, ancho: 520, alto: 377 },

  // Mural de exploradores: cuadrícula de 5 x 3 = 15 tarjetas, una por niño
  // (ARQUITECTURA.md D4, TOTAL_POR_DEFECTO). Sin arte propio todavía: cada
  // tarjeta es un rectángulo dibujado, igual criterio que la mesa de
  // NutritionScene y la cama de SleepScene.
  mural: {
    titulo: { x: 1466, y: 150, tamano: 40 },
    // 5 x 148 + 4 x 18 = 812 px: el mural arranca donde termina Max con su
    // separación y llega justo al margen derecho de la pantalla.
    xInicio: 1060,
    yInicio: 230,
    columnas: 5,
    filas: 3,
    celda: { ancho: 148, alto: 140, separacionX: 18, separacionY: 20 },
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
