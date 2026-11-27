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

export const DISPOSICION = {
  max: {
    origen: { x: 760, y: 640 },
    alto: ALTO_MAX,
    // Dónde se coloca Max al acostarse: el centro de su cuerpo dormido cae
    // en el centro de la cama. Derivado, no medido a ojo, para que mover la
    // cama arrastre a Max con ella.
    origenAcostado: {
      x: CAMA.x + CAMA.ancho / 2 - CENTRO_CUERPO_DORMIDO.x * ESCALA_MAX,
      y: CAMA.y + CAMA.alto / 2 - CENTRO_CUERPO_DORMIDO.y * ESCALA_MAX
    }
  },
  dialogo: { x: 40, y: 140, ancho: 620, alto: 220 },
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
