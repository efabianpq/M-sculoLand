// Datos de SleepScene (ESPECIFICACION.md §7.3; PLAN_CONSTRUCCION.md,
// tarea P12). Todo dirigido por datos (CLAUDE.md): la cama y la luna se
// dibujan con Phaser (no hay asset propio todavía), pero ninguna posición
// vive en la escena.
import { LIENZO_MAX } from './maxAnimaciones.js';

// Zona táctil y dibujo de la cama: un rectángulo bien por encima del mínimo
// de 120 px (CLAUDE.md).
const CAMA = { x: 660, y: 760, ancho: 460, alto: 230 };

// Altura de Max en pantalla, en píxeles (el lienzo del arte ilustrado mide
// 1000 × 1250). 653 px es lo que medía el Max anterior en esta escena.
const ALTO_MAX = 653;
const ESCALA_MAX = ALTO_MAX / LIENZO_MAX.alturaPersonaje;

// Dónde cae el cuerpo dormido respecto al pivote de Max, en píxeles de
// lienzo. No es un número a ojo: el clip M15 viene dibujado YA en horizontal
// (LEEME de la Fase 3, y se confirma midiendo el alfa del primer fotograma:
// 334 × 176 px, más ancho que alto), y su cuerpo ocupa x ∈ [−209, 311],
// y ∈ [−434, −161] alrededor del pivote. El centro de esa caja es este
// punto, y es lo que permite dejar a Max sobre la cama en vez de flotando
// por encima de ella.
const CENTRO_CUERPO_DORMIDO = { x: 51, y: -297 };

// Y dónde queda su cabeza, en los mismos píxeles de lienzo: en el extremo
// izquierdo de esa caja (el personaje está tumbado con la cabeza hacia la
// izquierda). De ahí salen los zZz, un poco por encima de la almohada.
const CABEZA_DORMIDA = { x: -180, y: -350 };

export const DISPOSICION = {
  max: {
    // De pie, justo por encima de la cama y a la derecha del globo. El
    // origen anterior (y = 640) venía de la animación de dormir del rig
    // viejo, que desplazaba a Max hacia abajo; con el arte nuevo lo dejaba
    // con la cabeza fuera de la pantalla.
    origen: { x: 780, y: 730 },
    alto: ALTO_MAX,
    // Dónde se coloca Max al acostarse: el centro de su cuerpo dormido cae
    // en el centro de la cama. Derivado, no medido a ojo, para que mover la
    // cama arrastre a Max con ella.
    origenAcostado: {
      x: CAMA.x + CAMA.ancho / 2 - CENTRO_CUERPO_DORMIDO.x * ESCALA_MAX,
      y: CAMA.y + CAMA.alto / 2 - CENTRO_CUERPO_DORMIDO.y * ESCALA_MAX
    }
  },
  // Los zZz del sueño: no vienen en el arte, los dibuja SleepScene. Salen
  // de la cabeza de Max dormido, que en el clip M15 queda a la izquierda
  // del centro de su cuerpo (el personaje está tumbado con la cabeza hacia
  // la izquierda), y suben hacia la derecha.
  zetas: {
    cantidad: 3,
    // Desplazamiento en píxeles de PANTALLA respecto a donde se coloca Max
    // dormido, derivado de dónde cae su cabeza en el clip.
    desde: { x: CABEZA_DORMIDA.x * ESCALA_MAX, y: CABEZA_DORMIDA.y * ESCALA_MAX },
    subidaPx: 190,
    derivaPx: 80,
    duracionMs: 2800,
    tamanoBase: 58,
    crecimiento: 18,
    color: '#ffffff'
  },
  // Tamaño del globo calculado, no a ojo: el texto va a 48 px y una línea
  // mide 65 px medidos en el propio juego. Con el ancho útil (menos 32 px
  // de relleno a cada lado) y unos 26 px por carácter salen las líneas que
  // necesita la frase más larga de esta etapa, y de ahí el alto.
  // scripts/validar-datos.mjs lo comprueba etapa por etapa.
  dialogo: { x: 40, y: 140, ancho: 520, alto: 312 },
  cama: CAMA,
  luna: { x: 1700, y: 170, radio: 70 },
  reinicio: { x: 1856, y: 1012, lado: 72, sostenerMs: 2000 },
  volver: { x: 1760, y: 1012, lado: 72, sostenerMs: 600 },
  depuracion: { paso: 128, info: { x: 48, y: 430 } }
};

// Duraciones del gesto (ms): atenuar la luz, el tiempo dormido y despertar.
// Nada usa setTimeout: todo pasa por this.time (regla 3 del contrato).
export const TIEMPOS = {
  atenuarMs: 1200,
  dormidoMs: 2600,
  despertarMs: 900
};
