// Datos de DialogueScene (ESPECIFICACION.md §2, fila 1: «Max cuenta que
// perdió sus músculos»; ARQUITECTURA.md §1.1, fila 2). Todo dirigido por
// datos (CLAUDE.md): ni posiciones ni expresiones viven en la escena.
//
// Los TEXTOS no están aquí: viven en src/data/guion.js (GUION.dialogo),
// como todos los de Max. Aquí solo se dice con qué cara dice cada uno.

// Qué expresión del Max delgado acompaña a cada parlamento, en orden. Son
// las cuatro que la Fase 2 entregó para el estado delgado, y cada una va
// donde el texto la pide:
//
//   1. «estoy muy flaquito y débil»            -> preocupación
//   2. «¡Qué pena, pero me da risa!»           -> risa (se ríe de sí mismo,
//                                                 nunca de los niños)
//   3. «¡Son 16 y están escondidos!»           -> sorpresa
//   4. «Empecemos esta aventura»               -> esfuerzo (vamos con todo)
export const EXPRESIONES_POR_PARLAMENTO = ['preocupacion', 'risa', 'sorpresa', 'esfuerzo'];

// Composición en el lienzo de 1920 × 1080: Max a la derecha y el globo a la
// izquierda, para que ninguno se le monte al otro. `alto` es la altura del
// personaje en píxeles de pantalla; 918 px es la misma con la que aparece
// en la intro y en la etapa muscular, así que Max no cambia de tamaño al
// pasar de una a otra.
export const DISPOSICION = {
  max: { origen: { x: 1300, y: 1010 }, alto: 918 },
  // x = 170 y no 60: la esquina superior izquierda la ocupa el botón de
  // inicio (src/components/BotonInicio.js).
  titulo: { x: 170, y: 60, tamano: 56 },
  // Tamaño del globo calculado, no a ojo: el texto va a 48 px y una línea
  // mide 65 px medidos en el propio juego. Con el ancho útil (menos 32 px
  // de relleno a cada lado) y unos 26 px por carácter salen las líneas que
  // necesita la frase más larga de esta etapa, y de ahí el alto.
  // scripts/validar-datos.mjs lo comprueba etapa por etapa.
  dialogo: { x: 60, y: 300, ancho: 620, alto: 312 },
  // Pista para el adulto: con la barra espaciadora pasa al siguiente
  // parlamento sin esperar a que termine la voz.
  pista: { x: 60, y: 1000, tamano: 26 },
  reinicio: { x: 1856, y: 1012, lado: 72, sostenerMs: 2000 },
  volver: { x: 1760, y: 1012, lado: 72, sostenerMs: 600 },
  depuracion: { paso: 128, info: { x: 60, y: 640 } }
};
