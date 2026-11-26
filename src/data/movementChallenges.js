// Los 5 retos del circuito frontal (ESPECIFICACION.md §6, esquema de
// ARQUITECTURA.md §4.2-4.3). Todo dirigido por datos: la escena no contiene
// instrucciones, tiempos ni zonas en línea.
//
// Lateralidad (ARQUITECTURA.md §4.2, decisión D10): el campo `lado` de
// src/data/muscles.js es SIEMPRE el lado anatómico de Max. Aquí, en cambio,
// `ladoPantalla` es el lado de la PANTALLA al que se mueven los niños y Max
// en el reto de esquivar (efecto espejo, mejora M9). Son dos conceptos
// distintos a propósito y nunca se mezclan.
//
// Las frases de Max no viven aquí: están en src/data/guion.js (regla de
// CLAUDE.md). Aquí solo se referencian por id de audio estable
// (familia `movement_<reto>_NN`, ARQUITECTURA.md §3.7).
export const RETOS = [
  {
    id: 'jump',
    numero: 1,
    nombre: 'Saltar',
    accionNinos: 'Cinco saltos suaves en el sitio o elevarse sobre las puntas de los pies.',
    alternativaBajoImpacto: 'Levantar los brazos arriba y abajo cinco veces, sin despegar los pies del piso.',
    duracionSeg: 20,
    pausaPrevioSeg: 10,
    zonasIluminadas: ['muslo_izq', 'muslo_der', 'pantorrilla_izq', 'pantorrilla_der'],
    audioInstruccion: ['movement_jump_01', 'movement_jump_02', 'movement_jump_03'],
    audioRespuesta: ['movement_jump_resp_01', 'movement_jump_resp_02']
  },
  {
    id: 'dodge',
    numero: 2,
    nombre: 'Derecha e izquierda',
    accionNinos: 'Pasos laterales pequeños: uno a la derecha de la pantalla y uno a la izquierda.',
    alternativaBajoImpacto: 'Inclinar el cuerpo apenas hacia cada lado, sin mover los pies.',
    duracionSeg: 25,
    pausaPrevioSeg: 10,
    pasos: [
      { ladoPantalla: 'derecha' },
      { ladoPantalla: 'izquierda' }
    ],
    zonasIluminadas: ['muslo_izq', 'muslo_der', 'abdomen'],
    audioInstruccion: ['movement_dodge_01', 'movement_dodge_02', 'movement_dodge_03'],
    audioRespuesta: ['movement_dodge_resp_01', 'movement_dodge_resp_02']
  },
  {
    id: 'run',
    numero: 3,
    nombre: 'Correr en el sitio',
    accionNinos: 'Marcha o trote suave en el sitio, levantando las rodillas con calma.',
    alternativaBajoImpacto: 'Mover los brazos como si corrieran, sin mover los pies.',
    duracionSeg: 25,
    pausaPrevioSeg: 10,
    zonasIluminadas: ['muslo_izq', 'muslo_der', 'pantorrilla_izq', 'pantorrilla_der'],
    audioInstruccion: ['movement_run_01', 'movement_run_02', 'movement_run_03'],
    audioRespuesta: ['movement_run_resp_01', 'movement_run_resp_02']
  },
  {
    id: 'squat',
    numero: 4,
    nombre: 'Agacharse',
    accionNinos: 'Flexionar suavemente las rodillas hacia abajo y volver a subir.',
    alternativaBajoImpacto: 'Inclinar apenas el torso hacia adelante, sin doblar las rodillas.',
    duracionSeg: 20,
    pausaPrevioSeg: 10,
    zonasIluminadas: ['muslo_izq', 'muslo_der', 'espalda_inf', 'abdomen'],
    audioInstruccion: ['movement_squat_01', 'movement_squat_02', 'movement_squat_03'],
    audioRespuesta: ['movement_squat_resp_01', 'movement_squat_resp_02']
  },
  {
    id: 'dance',
    numero: 5,
    nombre: 'Bailar',
    accionNinos: 'Movimiento libre de brazos, cadera y piernas durante 15 a 20 segundos.',
    alternativaBajoImpacto: 'Mover solo los brazos al ritmo de la música, sentado o de pie.',
    duracionSeg: 18,
    pausaPrevioSeg: 5,
    zonasIluminadas: ['brazo_sup_izq', 'brazo_sup_der', 'abdomen', 'pantorrilla_izq', 'pantorrilla_der'],
    audioInstruccion: ['movement_dance_01', 'movement_dance_02', 'movement_dance_03'],
    audioRespuesta: ['movement_dance_resp_01', 'movement_dance_resp_02']
  }
];

export const TOTAL_RETOS = RETOS.length;

export function retoPorId(id) {
  return RETOS.find((reto) => reto.id === id) || null;
}

export function retoPorNumero(numero) {
  return RETOS.find((reto) => reto.numero === numero) || null;
}
