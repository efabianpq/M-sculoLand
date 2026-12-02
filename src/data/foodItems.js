// Los grupos de alimentos de la escena de nutrición (ESPECIFICACION.md §7.1).
// Todo dirigido por datos: la escena no contiene nombres de alimentos ni
// mensajes en línea.
//
// Regla de CLAUDE.md: nunca etiquetar un alimento como "bueno" o "malo", ni
// usar calorías, dietas o peso corporal. Las golosinas se presentan como
// "de vez en cuando", sin culpa y sin que Max deje de estar contento.
//
// Las frases de Max no viven aquí: están en src/data/guion.js. Aquí solo se
// referencian por id de audio estable (familia `nutrition_<grupo>_NN`,
// ARQUITECTURA.md §3.7). Los `asset` reutilizan el ícono del grupo completo
// (un alimento no tiene arte individual todavía); se reemplazan en la tarea
// de arte sin tocar este archivo.
export const GRUPOS = [
  {
    id: 'frutas',
    numero: 1,
    nombre: 'Frutas',
    color: '#F0573D',
    asset: 'food_frutas',
    esGolosina: false,
    mensaje: 'Las frutas ayudan a cuidar nuestro cuerpo.',
    audioReaccion: ['nutrition_frutas_01', 'nutrition_frutas_02', 'nutrition_frutas_03'],
    ejemplos: [
      { id: 'manzana', nombre: 'Manzana' },
      { id: 'banano', nombre: 'Banano' },
      { id: 'naranja', nombre: 'Naranja' },
      { id: 'mango', nombre: 'Mango' },
      { id: 'guayaba', nombre: 'Guayaba' }
    ]
  },
  {
    id: 'verduras',
    numero: 2,
    nombre: 'Verduras',
    color: '#4FBF4F',
    asset: 'food_verduras',
    esGolosina: false,
    mensaje: 'Las verduras también nos ayudan a crecer sanos.',
    audioReaccion: ['nutrition_verduras_01', 'nutrition_verduras_02', 'nutrition_verduras_03'],
    ejemplos: [
      { id: 'brocoli', nombre: 'Brócoli' },
      { id: 'zanahoria', nombre: 'Zanahoria' },
      { id: 'tomate', nombre: 'Tomate' },
      { id: 'ahuyama', nombre: 'Ahuyama' },
      { id: 'habichuela', nombre: 'Habichuela' }
    ]
  },
  {
    id: 'proteina',
    numero: 3,
    nombre: 'Proteínas',
    color: '#C9793D',
    asset: 'food_proteina',
    esGolosina: false,
    mensaje: 'Estos alimentos ayudan a nuestro cuerpo a crecer y repararse.',
    audioReaccion: ['nutrition_proteina_01', 'nutrition_proteina_02', 'nutrition_proteina_03'],
    ejemplos: [
      { id: 'huevo', nombre: 'Huevo' },
      { id: 'pescado', nombre: 'Pescado' },
      { id: 'pollo', nombre: 'Pollo' },
      { id: 'frijoles', nombre: 'Fríjoles' },
      { id: 'lentejas', nombre: 'Lentejas' }
    ]
  },
  {
    id: 'lacteos',
    numero: 4,
    nombre: 'Lácteos y alternativas',
    color: '#E9E9E9',
    asset: 'food_lacteos',
    esGolosina: false,
    mensaje: 'Algunos alimentos aportan calcio y proteínas.',
    audioReaccion: ['nutrition_lacteos_01', 'nutrition_lacteos_02', 'nutrition_lacteos_03'],
    ejemplos: [
      { id: 'leche', nombre: 'Leche' },
      { id: 'yogur', nombre: 'Yogur' },
      { id: 'queso_campesino', nombre: 'Queso campesino' },
      { id: 'leche_almendras', nombre: 'Leche de almendras' }
    ]
  },
  {
    id: 'golosinas',
    numero: 5,
    nombre: 'Golosinas',
    color: '#C93DF0',
    asset: 'food_golosinas',
    esGolosina: true,
    mensaje: 'Podemos disfrutarlos de vez en cuando; no reemplazan una alimentación variada.',
    audioReaccion: ['nutrition_golosinas_01', 'nutrition_golosinas_02', 'nutrition_golosinas_03'],
    ejemplos: [
      { id: 'caramelo', nombre: 'Caramelo' },
      { id: 'ponque', nombre: 'Ponqué' },
      { id: 'gaseosa', nombre: 'Gaseosa' },
      { id: 'chocolatina', nombre: 'Chocolatina' }
    ]
  }
];

export const TOTAL_GRUPOS = GRUPOS.length;
export const GRUPOS_PRINCIPALES = GRUPOS.filter((grupo) => !grupo.esGolosina);

export function grupoPorId(id) {
  return GRUPOS.find((grupo) => grupo.id === id) || null;
}

// Disposición de NutritionScene (tarea P11), al mismo estilo que
// src/data/muscles.js y movementChallenges.js: ninguna posición vive en la
// escena, todas salen de aquí.
//
// Composición en el lienzo de 1920×1080: Max a la izquierda, el plato justo
// a su derecha y la bandeja de alimentos en una columna vertical en el
// tercio derecho de la pantalla.
//
// La bandeja va en columna, no en fila, por una razón que no es estética:
// el subtítulo grande de AudioManager (src/styles/main.css, `.subtitulo-max`)
// es una capa DOM fija en `left: 30vw` con `max-width: 54vw`, y con el
// lienzo a 1920×1080 eso cubre aproximadamente el rectángulo x:[0,1150],
// y:[790,1080] — EXACTAMENTE donde viviría una bandeja horizontal abajo.
// Mientras la voz sea un tono de prueba ese subtítulo aparece siempre
// (AudioManager lo fuerza con `obligatorio: true`), así que no es un caso
// raro de accesibilidad: se ve en cualquier prueba con los textos de
// guion.js. Por eso la bandeja entera vive a la derecha de x ≈ 1150 (el
// mismo límite horizontal que respeta el panel de 16 zonas de
// MuscleScene), y puede extenderse hacia abajo sin miedo porque esa franja
// nunca tapa los controles de la derecha (comentario de `.subtitulo-max`).
export const DISPOSICION = {
  // `alto` es la altura del personaje en pantalla; el lienzo del Max
  // ilustrado mide 1000 x 1250 y la escala sale de dividir. El valor es
  // el que medía el Max anterior en esta escena, para que la composición
  // no se moviera al cambiar de arte.
  // Max queda a la izquierda y DEBAJO del globo: el plato y la bandeja de
  // alimentos ocupan la mitad derecha entera, así que no hay sitio para
  // ponerlo al otro lado del texto como en las demás etapas. A cambio
  // aparece algo más pequeño que en el resto, que es lo razonable en la
  // etapa donde el protagonista es el plato.
  max: { origen: { x: 330, y: 1010 }, alto: 560 },
  hud: {
    alto: 88,
    // El título arranca en x = 170 y no en el borde: la esquina superior
    // izquierda la ocupa el botón de inicio (src/components/BotonInicio.js).
    titulo: { x: 170, y: 44 },
    contador: { x: 1872, y: 44 }
  },
  // Globo de diálogo arriba a la izquierda, igual que en las demás etapas:
  // el rabito apunta a la altura del pecho de Max. Por completo encima de
  // la franja del subtítulo (y < 380), así los dos textos nunca compiten.
  // Tamaño del globo calculado, no a ojo: el texto va a 48 px y una línea
  // mide 65 px medidos en el propio juego. Con el ancho útil (menos 32 px
  // de relleno a cada lado) y unos 26 px por carácter salen las líneas que
  // necesita la frase más larga de esta etapa, y de ahí el alto.
  // scripts/validar-datos.mjs lo comprueba etapa por etapa.
  dialogo: { x: 40, y: 96, ancho: 620, alto: 312 },
  // El plato: un círculo dividido en tantos sectores como grupos, que se va
  // tiñendo del color de cada grupo a medida que recibe alimentos
  // (ARQUITECTURA.md §4.6 no aplica aquí: no es un asset, se dibuja).
  plato: { x: 880, y: 420, radio: 185, grosor: 16 },
  // Bandeja de alimentos: una columna de cinco filas, cada una con su ícono
  // (arrastrable), el nombre del grupo y el botón «Agregar al plato»
  // (alternativa sin arrastre, RF-09). `botonX` termina bastante antes de
  // los 1724 px donde empiezan los controles del facilitador.
  bandeja: {
    yInicio: 190,
    separacion: 185,
    iconoX: 1200,
    etiquetaX: 1405,
    etiquetaAncho: 220,
    botonX: 1610,
    // El dibujo del grupo es lo que identifica la fila, así que manda en
    // tamaño: 170 px frente a los 26 px del rótulo, que está ahí para la
    // docente y no para los niños (hallazgo 7).
    icono: { ancho: 170, alto: 170 },
    etiqueta: { tamano: 26 },
    boton: { ancho: 150, alto: 150 }
  },
  reinicio: { x: 1856, y: 1012, lado: 72, sostenerMs: 2000 },
  volver: { x: 1760, y: 1012, lado: 72, sostenerMs: 600 },
  depuracion: { paso: 128, info: { x: 48, y: 430 } }
};
