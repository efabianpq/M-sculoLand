// Las animaciones de Max, como datos.
//
// Cada clip es una lista de pistas; cada pista mueve UN nodo del rig
// (src/data/maxRig.js) interpolando entre fotogramas clave. El componente
// MaxCharacter las convierte en tweens de Phaser, así que no hay ni un
// `setTimeout` ni un bucle de animación propio: todo se limpia solo al
// cerrar la escena (regla 3 del contrato, ARQUITECTURA.md §1.2).
//
// Convención de signos: los grados son de Phaser (positivo = horario en
// pantalla). El brazo `izq` es el anatómico de Max y en vista frontal cae a
// la DERECHA de la pantalla, así que levantarlo son grados negativos; el
// `der` es su espejo. Por eso cada par de brazos lleva signos opuestos.
//
// Nada parpadea ni destella: las animaciones son movimiento suave y
// continuo, nunca cambios bruscos de luminancia (CLAUDE.md, máximo 3
// destellos por segundo).

const FACIL = 'Sine.easeInOut';

export const CLIPS = {
  // Respiración: lo que hace que Max parezca vivo aunque no pase nada.
  idle: {
    duracionMs: 2800,
    bucle: true,
    vaiven: true,
    ease: FACIL,
    pistas: [
      { nodo: 'torso', y: [0, -5], escalaY: [1, 1.015] },
      { nodo: 'cabeza', y: [0, -3], grados: [0, 1.2] },
      { nodo: 'brazo_izq', grados: [0, -2.6] },
      { nodo: 'brazo_der', grados: [0, 2.6] },
      { nodo: 'pelvis', y: [0, 2] }
    ]
  },

  // Caminar y correr se leen mejor de perfil, que es donde los usa el
  // circuito de movimiento; de frente quedan como un balanceo simpático.
  caminar: {
    duracionMs: 920,
    bucle: true,
    ease: 'Linear',
    pistas: [
      { nodo: 'pelvis', y: [0, -9, 0, -9, 0] },
      { nodo: 'torso', grados: [0, 1.5, 0, -1.5, 0] },
      { nodo: 'pierna_izq', grados: [18, 0, -18, 0, 18] },
      { nodo: 'pierna_der', grados: [-18, 0, 18, 0, -18] },
      { nodo: 'pantorrilla_izq', grados: [0, 16, 26, 8, 0] },
      { nodo: 'pantorrilla_der', grados: [26, 8, 0, 16, 26] },
      { nodo: 'brazo_izq', grados: [16, 0, -16, 0, 16] },
      { nodo: 'brazo_der', grados: [-16, 0, 16, 0, -16] },
      { nodo: 'antebrazo_izq', grados: [-10, -4, -16, -4, -10] },
      { nodo: 'antebrazo_der', grados: [-16, -4, -10, -4, -16] }
    ]
  },

  correr: {
    duracionMs: 540,
    bucle: true,
    ease: 'Linear',
    pistas: [
      { nodo: 'pelvis', y: [0, -22, -4, -22, 0] },
      { nodo: 'torso', grados: [6, 7, 6, 5, 6] },
      { nodo: 'cabeza', grados: [-4, -5, -4, -3, -4] },
      { nodo: 'pierna_izq', grados: [34, 0, -30, 0, 34] },
      { nodo: 'pierna_der', grados: [-30, 0, 34, 0, -30] },
      { nodo: 'pantorrilla_izq', grados: [-10, 40, 56, 14, -10] },
      { nodo: 'pantorrilla_der', grados: [56, 14, -10, 40, 56] },
      { nodo: 'brazo_izq', grados: [40, 0, -34, 0, 40] },
      { nodo: 'brazo_der', grados: [-34, 0, 40, 0, -34] },
      { nodo: 'antebrazo_izq', grados: [-60, -40, -70, -40, -60] },
      { nodo: 'antebrazo_der', grados: [-70, -40, -60, -40, -70] }
    ]
  },

  saltar: {
    duracionMs: 980,
    bucle: false,
    ease: 'Sine.easeOut',
    pistas: [
      { nodo: 'pelvis', y: [0, 46, -150, -120, 30, 0] },
      { nodo: 'pierna_izq', grados: [0, 14, -12, -6, 12, 0] },
      { nodo: 'pierna_der', grados: [0, -14, 12, 6, -12, 0] },
      { nodo: 'pantorrilla_izq', grados: [0, 34, 10, 6, 28, 0] },
      { nodo: 'pantorrilla_der', grados: [0, 34, 10, 6, 28, 0] },
      { nodo: 'brazo_izq', grados: [0, 26, -120, -110, 20, 0] },
      { nodo: 'brazo_der', grados: [0, -26, 120, 110, -20, 0] },
      { nodo: 'torso', y: [0, 10, -8, -6, 8, 0] }
    ]
  },

  agacharse: {
    duracionMs: 620,
    bucle: false,
    ease: 'Sine.easeOut',
    pistas: [
      { nodo: 'pelvis', y: [0, 150] },
      { nodo: 'pierna_izq', grados: [0, 24] },
      { nodo: 'pierna_der', grados: [0, -24] },
      { nodo: 'pantorrilla_izq', grados: [0, -26] },
      { nodo: 'pantorrilla_der', grados: [0, 26] },
      { nodo: 'torso', grados: [0, 7], y: [0, 10] },
      { nodo: 'cabeza', grados: [0, -5] },
      { nodo: 'brazo_izq', grados: [0, -22] },
      { nodo: 'brazo_der', grados: [0, 22] },
      { nodo: 'antebrazo_izq', grados: [0, -34] },
      { nodo: 'antebrazo_der', grados: [0, 34] }
    ]
  },

  // Agacharse y volver a subir, en un solo gesto: es el reto «¡Abajo! ¡Ahora
  // arriba!» del circuito (ESPECIFICACION.md §6). `agacharse` deja a Max
  // abajo a propósito (sirve para posar); este clip baja y sube.
  agacharseYSubir: {
    duracionMs: 620,
    bucle: false,
    vaiven: true,
    ease: 'Sine.easeInOut',
    pistas: [
      { nodo: 'pelvis', y: [0, 150] },
      { nodo: 'pierna_izq', grados: [0, 24] },
      { nodo: 'pierna_der', grados: [0, -24] },
      { nodo: 'pantorrilla_izq', grados: [0, -26] },
      { nodo: 'pantorrilla_der', grados: [0, 26] },
      { nodo: 'torso', grados: [0, 7], y: [0, 10] },
      { nodo: 'cabeza', grados: [0, -5] },
      { nodo: 'brazo_izq', grados: [0, -22] },
      { nodo: 'brazo_der', grados: [0, 22] },
      { nodo: 'antebrazo_izq', grados: [0, -34] },
      { nodo: 'antebrazo_der', grados: [0, 34] }
    ]
  },

  // Esquivar hacia un lado de la PANTALLA, no hacia un lado de Max: son los
  // dos clips del efecto espejo del circuito (mejora M9, ARQUITECTURA.md
  // §4.2). En este archivo los grados y las `x` son de pantalla —positivo
  // hacia la derecha—, y por eso hay dos clips y no uno con un signo: el
  // dato que manda es `ladoPantalla` de movementChallenges.js, que la escena
  // no puede confundir con el `lado` anatómico de muscles.js.
  //
  // El desplazamiento grande (el paso en sí) lo hace la escena moviendo a
  // Max por la pantalla; aquí vive la inclinación del cuerpo, que es lo que
  // convierte un deslizamiento en un paso.
  esquivarDerecha: {
    duracionMs: 560,
    bucle: false,
    vaiven: true,
    ease: 'Sine.easeOut',
    pistas: [
      { nodo: 'pelvis', x: [0, 90], y: [0, -14] },
      { nodo: 'torso', grados: [0, 7] },
      { nodo: 'cabeza', grados: [0, 5] },
      { nodo: 'brazo_izq', grados: [0, -34] },
      { nodo: 'brazo_der', grados: [0, 14] },
      { nodo: 'pierna_izq', grados: [0, -14] },
      { nodo: 'pierna_der', grados: [0, 20] }
    ]
  },

  esquivarIzquierda: {
    duracionMs: 560,
    bucle: false,
    vaiven: true,
    ease: 'Sine.easeOut',
    pistas: [
      { nodo: 'pelvis', x: [0, -90], y: [0, -14] },
      { nodo: 'torso', grados: [0, -7] },
      { nodo: 'cabeza', grados: [0, -5] },
      { nodo: 'brazo_izq', grados: [0, -14] },
      { nodo: 'brazo_der', grados: [0, 34] },
      { nodo: 'pierna_izq', grados: [0, -20] },
      { nodo: 'pierna_der', grados: [0, 14] }
    ]
  },

  // Vaivén de lado a lado, en bucle: es la demostración del reto de pasos
  // laterales, la que los niños imitan mientras dura el «tiempo para
  // moverse». Suave y lenta a propósito: nadie corre por el salón
  // (ESPECIFICACION.md §6.1).
  pasosLaterales: {
    duracionMs: 1800,
    bucle: true,
    ease: FACIL,
    pistas: [
      { nodo: 'pelvis', x: [0, 110, 0, -110, 0], y: [0, -10, 0, -10, 0] },
      { nodo: 'torso', grados: [0, 5, 0, -5, 0] },
      { nodo: 'cabeza', grados: [0, 4, 0, -4, 0] },
      { nodo: 'brazo_izq', grados: [0, -26, 0, -8, 0] },
      { nodo: 'brazo_der', grados: [0, 8, 0, 26, 0] },
      { nodo: 'pierna_izq', grados: [0, -10, 0, 12, 0] },
      { nodo: 'pierna_der', grados: [0, 12, 0, -10, 0] }
    ]
  },

  // Señalar: el brazo cercano pasa por delante del tronco para que el gesto
  // se lea entero.
  senalar: {
    duracionMs: 520,
    bucle: false,
    ease: 'Back.easeOut',
    adelante: ['brazo_izq'],
    pistas: [
      { nodo: 'brazo_izq', grados: [0, -62] },
      { nodo: 'antebrazo_izq', grados: [0, -22] },
      { nodo: 'mano_izq', grados: [0, -14] },
      { nodo: 'torso', grados: [0, -3] },
      { nodo: 'cabeza', grados: [0, -4] }
    ]
  },

  // Flexionar: la pose de "mira mis músculos" de la referencia maestra.
  flexionar: {
    duracionMs: 760,
    bucle: true,
    vaiven: true,
    ease: 'Back.easeOut',
    pistas: [
      { nodo: 'brazo_izq', grados: [0, -104] },
      { nodo: 'antebrazo_izq', grados: [0, -128] },
      { nodo: 'mano_izq', grados: [0, -30] },
      { nodo: 'brazo_der', grados: [0, 104] },
      { nodo: 'antebrazo_der', grados: [0, 128] },
      { nodo: 'mano_der', grados: [0, 30] },
      { nodo: 'torso', escalaY: [1, 1.03], y: [0, -8] },
      { nodo: 'cabeza', grados: [0, -2] }
    ]
  },

  bailar: {
    duracionMs: 1100,
    bucle: true,
    ease: FACIL,
    pistas: [
      { nodo: 'pelvis', x: [0, 26, 0, -26, 0], y: [0, -10, 0, -10, 0] },
      { nodo: 'torso', grados: [0, -6, 0, 6, 0] },
      { nodo: 'cabeza', grados: [0, 7, 0, -7, 0] },
      { nodo: 'brazo_izq', grados: [0, -118, -40, -16, 0] },
      { nodo: 'antebrazo_izq', grados: [0, -46, -20, -60, 0] },
      { nodo: 'brazo_der', grados: [0, 16, 40, 118, 0] },
      { nodo: 'antebrazo_der', grados: [0, 60, 20, 46, 0] },
      { nodo: 'pierna_izq', grados: [0, -8, 0, 10, 0] },
      { nodo: 'pierna_der', grados: [0, -10, 0, 8, 0] }
    ]
  },

  beberAgua: {
    duracionMs: 1500,
    bucle: false,
    ease: FACIL,
    pistas: [
      { nodo: 'brazo_der', grados: [0, 54, 54, 0] },
      { nodo: 'antebrazo_der', grados: [0, 118, 124, 0] },
      { nodo: 'mano_der', grados: [0, 24, 30, 0] },
      { nodo: 'cabeza', grados: [0, -6, -10, 0] },
      { nodo: 'torso', y: [0, -4, -4, 0] }
    ]
  },

  // Dormir: Max se acuesta. La pelvis gira y baja; la sombra del suelo es un
  // nodo aparte y por eso se queda donde está.
  dormir: {
    duracionMs: 1400,
    bucle: false,
    ease: 'Sine.easeInOut',
    expresion: 'sueno',
    pistas: [
      { nodo: 'pelvis', grados: [0, -82], y: [0, 640], x: [0, 150] },
      { nodo: 'pierna_izq', grados: [0, 16] },
      { nodo: 'pierna_der', grados: [0, 10] },
      { nodo: 'pantorrilla_izq', grados: [0, -30] },
      { nodo: 'pantorrilla_der', grados: [0, -22] },
      { nodo: 'brazo_izq', grados: [0, -40] },
      { nodo: 'antebrazo_izq', grados: [0, -60] },
      { nodo: 'brazo_der', grados: [0, 26] },
      { nodo: 'cabeza', grados: [0, 12] }
    ]
  },

  celebrar: {
    duracionMs: 620,
    bucle: true,
    vaiven: true,
    ease: 'Sine.easeOut',
    expresion: 'celebracion',
    pistas: [
      { nodo: 'pelvis', y: [0, -54] },
      { nodo: 'brazo_izq', grados: [0, -148] },
      { nodo: 'antebrazo_izq', grados: [0, -24] },
      { nodo: 'brazo_der', grados: [0, 148] },
      { nodo: 'antebrazo_der', grados: [0, 24] },
      { nodo: 'cabeza', grados: [0, -3], y: [0, -6] },
      { nodo: 'pierna_izq', grados: [0, -10] },
      { nodo: 'pierna_der', grados: [0, 10] }
    ]
  },

  // Hablar: cabeza viva y boca que se mueve. La boca es una capa aparte, así
  // que Max puede hablar con cualquier expresión puesta.
  hablar: {
    duracionMs: 1600,
    bucle: true,
    vaiven: true,
    ease: FACIL,
    boca: { intervaloMs: 170, fases: ['habla_abierta', 'habla_cerrada'] },
    pistas: [
      { nodo: 'cabeza', grados: [0, 2.2], y: [0, -4] },
      { nodo: 'torso', y: [0, -4] },
      { nodo: 'brazo_izq', grados: [0, -6] },
      { nodo: 'brazo_der', grados: [0, 5] }
    ]
  }
};

// Poses fijas: el mismo rig, pero quieto. Sirven para dejar a Max señalando
// el plato mientras la docente explica, o dormido toda la etapa de descanso,
// sin gastar un tween en bucle.
export const POSES = {
  reposo: { nodos: {} },
  senalando: {
    nodos: {
      brazo_izq: { grados: -62 },
      antebrazo_izq: { grados: -22 },
      mano_izq: { grados: -14 },
      cabeza: { grados: -4 }
    }
  },
  flexionando: {
    nodos: {
      brazo_izq: { grados: -104 },
      antebrazo_izq: { grados: -128 },
      brazo_der: { grados: 104 },
      antebrazo_der: { grados: 128 }
    }
  },
  agachado: {
    nodos: {
      pelvis: { y: 150 },
      pierna_izq: { grados: 24 },
      pierna_der: { grados: -24 },
      pantorrilla_izq: { grados: -26 },
      pantorrilla_der: { grados: 26 },
      torso: { grados: 7, y: 10 }
    }
  },
  dormido: {
    expresion: 'sueno',
    nodos: {
      pelvis: { grados: -82, y: 640, x: 150 },
      pierna_izq: { grados: 16 },
      pierna_der: { grados: 10 },
      pantorrilla_izq: { grados: -30 },
      brazo_izq: { grados: -40 },
      antebrazo_izq: { grados: -60 },
      cabeza: { grados: 12 }
    }
  }
};

export const NOMBRES_CLIPS = Object.keys(CLIPS);
export const NOMBRES_POSES = Object.keys(POSES);

export function clip(nombre) {
  return CLIPS[nombre] || null;
}
