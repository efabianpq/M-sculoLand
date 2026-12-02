// Datos de SleepScene (ESPECIFICACION.md §7.3; PLAN_CONSTRUCCION.md,
// tarea P12). Todo dirigido por datos (CLAUDE.md): ninguna posición vive en
// la escena.
import { LIENZO_MAX } from './maxAnimaciones.js';

// La cama es un PNG ilustrado (`obj_cama`, 980 × 520) y no un rectángulo
// marrón dibujado. Es el hallazgo 9 del encargo: «en el sueño la cama sale
// muy en la parte inferior, rediseñar el espacio porque se ve muy plano».
//
// Dónde va: el cuarto del fondo (`bg_bedroom`) tiene el zócalo en y = 690 y
// la alfombra centrada en y = 986. La cama se apoya sobre la alfombra, con
// su borde inferior en y = 1036, no pegada al borde de la pantalla: entre
// la cama y el borde queda suelo, que es lo que daba la sensación de
// profundidad que faltaba.
const CAMA = { x: 300, y: 548, ancho: 920, alto: 488 };

// Dónde cae el colchón dentro del dibujo de la cama, en FRACCIONES de su
// caja. Medido sobre el propio SVG (scripts/arte/objetos.mjs): el colchón
// es el paralelogramo que va de (176, 254) a (900, 376) sobre un lienzo de
// 980 × 520, y su centro cae en (538, 315).
//
// Son fracciones y no píxeles para que mover o redimensionar la cama
// arrastre a Max con ella sin tener que recalcular nada a mano.
const COLCHON = { fraccionX: 0.549, fraccionY: 0.606 };

const CENTRO_COLCHON = {
  x: CAMA.x + COLCHON.fraccionX * CAMA.ancho,
  y: CAMA.y + COLCHON.fraccionY * CAMA.alto
};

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
    // De pie sobre el suelo del cuarto, a la derecha de la cama y delante
    // de la mesa de noche. Los pies en y = 1012, igual que en las demás
    // etapas: así no "flota" distinto si se compara una escena con otra.
    origen: { x: 1480, y: 1012 },
    alto: ALTO_MAX,
    // Dónde se coloca Max al acostarse: el centro de su cuerpo dormido cae
    // en el centro del COLCHÓN, no en el centro de la caja de la cama (que
    // incluye cabecera, patas y piecera). Derivado, no medido a ojo, para
    // que mover la cama arrastre a Max con ella.
    origenAcostado: {
      x: CENTRO_COLCHON.x - CENTRO_CUERPO_DORMIDO.x * ESCALA_MAX,
      y: CENTRO_COLCHON.y - CENTRO_CUERPO_DORMIDO.y * ESCALA_MAX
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
  // El resplandor de la luna NO es una luna dibujada: la luna ya está en el
  // fondo, dentro de la ventana (`bg_bedroom`, ventana en x 1310-1730 con
  // la luna en su local (300, 92)). Lo que la escena enciende al dormirse
  // Max es el halo sobre ella, que es lo que hace que el cuarto cambie de
  // luz sin que aparezca una segunda luna de la nada.
  luna: { x: 1610, y: 222, radio: 56 },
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
