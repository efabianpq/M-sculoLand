// Los 5 retos del circuito frontal (ESPECIFICACION.md §6, esquema de
// ARQUITECTURA.md §4.2-4.3, mejoras M6 y M9 del plan de construcción).
// Todo dirigido por datos: la escena no contiene instrucciones, tiempos,
// zonas ni posiciones en línea.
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

// La escena entera se juega de frente: Max mira a los niños y los obstáculos
// vienen hacia él (ESPECIFICACION.md §6, «no se construirá un juego de
// plataformas lateral»).
export const VISTA_CIRCUITO = 'frontal';

// Las fases por las que pasa cada reto, en este orden. Un reto se compone de
// una presentación, `rondas` vueltas de (moverse → responder) y una pausa
// para respirar; `cierre` es la celebración del circuito, una sola vez.
//
// Las dos rondas no son relleno: un niño de 4 años necesita ver el
// movimiento, hacerlo, ver que funcionó y volver a hacerlo.
//
// Lo que sí era relleno eran los tiempos (hallazgo 5, y hallazgo 6 del
// segundo encargo: «el tiempo de espera no debe ser 12 o 10 segundos, debe
// ser de 5 segundos»). Ahora cada tanda de movimiento y la respuesta de Max
// duran 5 segundos, que es lo que de verdad tardan en hacer cinco saltos.
export const FASES = {
  presentacion: 'presentacion',
  movimiento: 'movimiento',
  respuesta: 'respuesta',
  respiracion: 'respiracion',
  cierre: 'cierre'
};

// Celebración final del circuito (una vez, al terminar los 5 retos).
export const CIERRE_SEG = 8;

// Cuánto suma el facilitador cada vez que pulsa «extender» (mejora M9: puede
// extender un reto si el salón está enganchado). Es la válvula de escape
// del ritmo corto: si los niños piden más, el adulto alarga; lo que no
// puede pasar es que esperen sin pedirlo.
export const EXTENSION_SEG = 10;

// Colores de las huellas de los pasos laterales (mejora M9). Son guías del
// lado de la PANTALLA, y coinciden con la pulsera de la mejora M8 tal como
// el niño la ve de frente: roja a la derecha de la pantalla (que es la
// izquierda anatómica de Max), azul a la izquierda.
const HUELLA = { derecha: '#E8552D', izquierda: '#3D8BF0' };

const RETOS_BASE = [
  {
    id: 'jump',
    numero: 1,
    nombre: 'Saltar',
    accionNinos: 'Cinco saltos suaves en el sitio.',
    alternativaBajoImpacto: 'Brazos arriba y abajo, sin saltar.',
    rondas: 2,
    fases: { presentacionSeg: 6, movimientoSeg: 5, respuestaSeg: 5, respiracionSeg: 5 },
    // Mejora M6: las zonas que de verdad trabajan al saltar. Se iluminan con
    // suavidad sobre el cuerpo de Max y él lo dice en una frase corta.
    zonasIluminadas: ['muslo_izq', 'muslo_der', 'pantorrilla_izq', 'pantorrilla_der'],
    // Lo que hace Max mientras los niños se mueven (demostración, en bucle)
    // y lo que hace al final para superar el obstáculo (respuesta).
    demostracion: { animacion: 'saltar', repetirCadaMs: 1600 },
    respuesta: { animacion: 'saltar' },
    // Valla a la altura de la rodilla de Max (680 px de alto en esta
    // etapa): lo bastante alta para que saltar signifique algo y lo
    // bastante baja para que el salto de 230 px la libre con holgura.
    obstaculo: { forma: 'valla', color: '#F0A33D', colorSecundario: '#ffffff', anchoPx: 360, altoPx: 150, elevacionPx: 0 },
    audioInstruccion: ['movement_jump_01', 'movement_jump_02', 'movement_jump_03'],
    audioMusculos: ['movement_jump_mus_01', 'movement_jump_mus_02'],
    audioRespuesta: ['movement_jump_resp_01', 'movement_jump_resp_02']
  },
  {
    id: 'dodge',
    numero: 2,
    nombre: 'Derecha e izquierda',
    accionNinos: 'Un paso pequeño a cada lado.',
    alternativaBajoImpacto: 'Inclinarse a cada lado, sin mover los pies.',
    rondas: 2,
    fases: { presentacionSeg: 6, movimientoSeg: 5, respuestaSeg: 5, respiracionSeg: 5 },
    zonasIluminadas: ['muslo_izq', 'muslo_der', 'abdomen'],
    demostracion: { animacion: 'esquivar' },
    // Una ronda por paso: Max se mueve al MISMO lado de la pantalla que los
    // niños (efecto espejo, mejora M9), nunca al contrario.
    pasos: [
      { ladoPantalla: 'derecha', animacion: 'esquivar', colorHuella: HUELLA.derecha },
      { ladoPantalla: 'izquierda', animacion: 'esquivar', colorHuella: HUELLA.izquierda }
    ],
    respuesta: { animacion: 'esquivar' },
    // Los conos van en un grupo CENTRADO y estrecho (±137 px alrededor del
    // eje, ver `dibujarConos`). Max mide 335 px de ancho, así que un paso
    // de 340 px lo saca del grupo entero: esquivar deja de ser un gesto
    // decorativo y pasa a ser lo que de verdad le libra (hallazgo 6).
    obstaculo: { forma: 'conos', color: '#F03D8B', colorSecundario: '#ffffff', anchoPx: 160, altoPx: 200, elevacionPx: 0 },
    audioInstruccion: ['movement_dodge_01', 'movement_dodge_02', 'movement_dodge_03'],
    audioMusculos: ['movement_dodge_mus_01', 'movement_dodge_mus_02'],
    audioRespuesta: ['movement_dodge_resp_01', 'movement_dodge_resp_02']
  },
  {
    id: 'run',
    numero: 3,
    nombre: 'Correr en el sitio',
    accionNinos: 'Marcha o trote suave en el sitio.',
    alternativaBajoImpacto: 'Mover los brazos, sentados o de pie.',
    rondas: 2,
    fases: { presentacionSeg: 6, movimientoSeg: 5, respuestaSeg: 5, respiracionSeg: 5 },
    zonasIluminadas: ['muslo_izq', 'muslo_der', 'pantorrilla_izq', 'pantorrilla_der'],
    demostracion: { animacion: 'correr' },
    respuesta: { animacion: 'correr' },
    obstaculo: { forma: 'meta', color: '#3DF0A3', colorSecundario: '#10131a', anchoPx: 620, altoPx: 320, elevacionPx: 0 },
    audioInstruccion: ['movement_run_01', 'movement_run_02', 'movement_run_03'],
    audioMusculos: ['movement_run_mus_01', 'movement_run_mus_02'],
    audioRespuesta: ['movement_run_resp_01', 'movement_run_resp_02']
  },
  {
    id: 'squat',
    numero: 4,
    nombre: 'Agacharse',
    accionNinos: 'Doblar las rodillas despacio y subir.',
    alternativaBajoImpacto: 'Inclinar el torso, sin doblar rodillas.',
    rondas: 2,
    fases: { presentacionSeg: 6, movimientoSeg: 5, respuestaSeg: 5, respiracionSeg: 5 },
    // La espalda de abajo también trabaja al agacharse, pero es una zona de
    // la vista posterior: iluminarla de frente pondría un músculo de la
    // espalda sobre la barriga de Max (ARQUITECTURA.md §4.2). Se ilumina
    // solo lo que de verdad se ve de frente, y Max nombra lo que ilumina.
    zonasIluminadas: ['muslo_izq', 'muslo_der', 'abdomen'],
    demostracion: { animacion: 'agacharse', repetirCadaMs: 1700 },
    respuesta: { animacion: 'agacharse' },
    // La barrera pasa por debajo de la cabeza de Max de pie y por encima de
    // la de Max agachado. Con 680 px de alto, su coronilla está en y = 362
    // de pie y en y = 648 agachado al 42 % (`EVASION.agacharse`), así que
    // el borde inferior de la barrera tiene que caer entre esos dos: con
    // elevación 562 queda en y = 480. Con cualquier otra altura, o no hace
    // falta agacharse o no se libra.
    obstaculo: { forma: 'barrera', color: '#8B3DF0', colorSecundario: '#ffd166', anchoPx: 520, altoPx: 90, elevacionPx: 562 },
    audioInstruccion: ['movement_squat_01', 'movement_squat_02', 'movement_squat_03'],
    audioMusculos: ['movement_squat_mus_01', 'movement_squat_mus_02'],
    audioRespuesta: ['movement_squat_resp_01', 'movement_squat_resp_02']
  },
  {
    id: 'dance',
    numero: 5,
    nombre: 'Bailar',
    accionNinos: 'Movimiento libre de brazos y piernas.',
    alternativaBajoImpacto: 'Mover solo los brazos al ritmo.',
    rondas: 2,
    fases: { presentacionSeg: 6, movimientoSeg: 5, respuestaSeg: 5, respiracionSeg: 5 },
    zonasIluminadas: ['brazo_sup_izq', 'brazo_sup_der', 'abdomen', 'pantorrilla_izq', 'pantorrilla_der'],
    demostracion: { animacion: 'bailar' },
    respuesta: { animacion: 'bailar' },
    // El último reto no trae nada que superar: vienen notas de música. Nadie
    // esquiva nada, se baila (ESPECIFICACION.md §6: «Max baila y celebra»).
    obstaculo: { forma: 'notas', color: '#ffd166', colorSecundario: '#C93DF0', anchoPx: 300, altoPx: 300, elevacionPx: 440 },
    audioInstruccion: ['movement_dance_01', 'movement_dance_02', 'movement_dance_03'],
    audioMusculos: ['movement_dance_mus_01', 'movement_dance_mus_02'],
    audioRespuesta: ['movement_dance_resp_01', 'movement_dance_resp_02']
  }
];

// Duración de un reto a ritmo normal, sin que el facilitador extienda ni
// salte nada. Es un dato derivado: nadie escribe el total a mano y, por
// tanto, nadie lo puede dejar desactualizado.
export function duracionDeReto(reto) {
  const { presentacionSeg = 0, movimientoSeg = 0, respuestaSeg = 0, respiracionSeg = 0 } = reto.fases || {};
  const rondas = Math.max(1, reto.rondas || 1);
  return presentacionSeg + rondas * (movimientoSeg + respuestaSeg) + respiracionSeg;
}

export const RETOS = RETOS_BASE.map((reto) => ({
  ...reto,
  duracionSeg: duracionDeReto(reto)
}));

export const TOTAL_RETOS = RETOS.length;

// Duración del circuito completo, celebración incluida.
export const DURACION_TOTAL_SEG =
  RETOS.reduce((suma, reto) => suma + reto.duracionSeg, 0) + CIERRE_SEG;

// Ventana de duración admisible para la etapa, comprobada por
// `npm run datos:validar` y `npm run pruebas`: bajar o subir un tiempo de
// esta tabla fuera de la ventana falla la verificación en vez de cambiar la
// actividad en silencio.
//
// La especificación pedía 7-9 minutos (420-540 s). El primer encargo lo bajó
// a 3-5 minutos (hallazgo 5) y el segundo encargo volvió a pedir menos
// espera (hallazgo 6: «no debe ser 12 o 10 segundos, debe ser de 5
// segundos»), así que la ventana baja otra vez, a 2,5-5 minutos. El
// movimiento real de los niños no se recorta: lo que se recorta es la
// espera entre que terminan de moverse y Max supera el obstáculo. Si la
// docente quiere más, el botón «extender» suma 10 s por pulsación tantas
// veces como haga falta.
export const DURACION_OBJETIVO_SEG = { minimo: 150, maximo: 300 };

// Cuántas respuestas de Max tiene el circuito completo. La barra de energía
// solo sube y se reparte entre todas: es cooperativa, sin puntajes
// individuales ni penalizaciones (mejora M9, ESPECIFICACION.md §6.1).
export const PASOS_DE_ENERGIA = RETOS.reduce(
  (suma, reto) => suma + Math.max(1, reto.rondas || 1),
  0
);

// Disposición de la escena en píxeles de diseño (1920 × 1080).
//
// Max se queda en la misma línea de suelo que en las demás etapas
// (`muscles.js` e `introDisposicion.js`: origen y = 1042). Lo que cambia es
// su tamaño y lo que hay alrededor.
//
// `alto` es la altura del personaje en pantalla. Aquí mide 680 px y no los
// 918 de las etapas quietas, y no es una decisión estética: con 918 px su
// coronilla está en y = 124 y un salto de 230 px lo saca de la pantalla
// (hallazgo 6: Max tiene que SALTAR POR ENCIMA del obstáculo, y eso solo se
// ve si cabe el salto). Con 680 px la coronilla queda en y = 362 y el salto
// entero se ve, con la pista por delante.
const MAX = { origen: { x: 960, y: 1042 }, alto: 680, alturaSaltoPx: 230 };

// Perspectiva frontal: los obstáculos salen del punto de fuga y crecen hasta
// llegar a los pies de Max (src/app/Perspectiva.js).
//
// El punto de fuga está a la DERECHA de Max y no detrás de él, y esa es la
// decisión que hace que la escena se entienda: con el punto de fuga sobre su
// pecho, todo lo que viene de lejos nace tapado por su propio cuerpo y los
// niños no ven venir nada. Desplazado, el obstáculo aparece junto a él,
// crece en diagonal y le llega a los pies.
const ESCENARIO = {
  fugaX: 1400,
  horizonteY: 620,
  sueloY: MAX.origen.y,
  // Las líneas de la pista se prolongan hasta el borde de la pantalla, no
  // hasta los pies de Max: si pararan ahí se vería dónde acaba el mundo.
  limiteY: 1080,
  // Tamaño aparente de un obstáculo en el punto de fuga.
  escalaLejos: 0.08,
  carrilLejosPx: 0,
  // El carril termina justo donde está Max, derivado de su posición: nadie
  // tiene que mantener dos números a mano que signifiquen lo mismo.
  carrilCercaPx: MAX.origen.x - 1400,
  colorCielo: 0x1b2a4a,
  colorSuelo: 0x24415c,
  colorLineas: 0xffffff,
  lineas: 9,
  anchoPistaPx: 1500,
  // Avance al que el obstáculo se queda esperando mientras los niños se
  // mueven (0,82 = cerca y ya bien visible, todavía sin llegar), avance al
  // que Max lo supera y avance al que acaba de pasar de largo.
  avanceEspera: 0.82,
  avanceLlegada: 1,
  avanceSalida: 1.45,
  salidaMs: 520
};

// Disposición de la escena en píxeles de diseño (1920 × 1080).
export const DISPOSICION = {
  max: MAX,
  escenario: ESCENARIO,

  // Pasos laterales: cuánto se mueve Max en pantalla y cómo son las huellas
  // de colores (mejora M9).
  pasoLateral: {
    // 340 px: la mitad del ancho de Max (167) más la mitad del grupo de
    // conos (137), con margen. Por debajo de eso el paso lateral no libra
    // nada y vuelve a parecer que el obstáculo le atraviesa.
    desplazamientoPx: 340,
    duracionMs: 520,
    esperaMs: 320,
    huellaAnchoPx: 150,
    // Las huellas van justo delante de los pies de Max, pero por encima de
    // la línea de suelo: apoyadas en ella se salían por el borde inferior
    // de la pantalla de 1080.
    huellaDesplazamientoY: -36
  },

  hud: {
    alto: 88,
    // El título arranca en x = 170 y no en el borde: la esquina superior
    // izquierda la ocupa el botón de inicio (src/components/BotonInicio.js).
    // El contador de reto termina en x = 1760 y no en el borde: la esquina
    // superior derecha la ocupa el botón «siguiente juego»
    // (src/components/BotonSiguiente.js, hallazgo 7 del segundo encargo).
    titulo: { x: 170, y: 44 },
    reto: { x: 1760, y: 44 }
  },

  // Barra de energía del equipo: arriba, ancha y por encima de la cabeza de
  // Max (que empieza en y ≈ 198 con esta escala), para que se vea desde el
  // fondo del salón.
  energia: {
    x: 430,
    y: 110,
    ancho: 1130,
    alto: 48,
    radio: 24,
    rotulo: { x: 48, y: 134 }
  },

  // Anillo «tiempo para moverse» a la derecha, lejos de Max y del globo.
  anillo: { x: 1650, y: 330, radio: 130, grosor: 26 },

  // Globo de diálogo a la izquierda: el rabito apunta a Max, que está en el
  // centro (DialogueBox dibuja la punta en su borde derecho).
  // Tamaño del globo calculado, no a ojo: el texto va a 48 px y una línea
  // mide 65 px medidos en el propio juego; de ahí salen las líneas que
  // necesita la frase más larga de esta etapa (67 caracteres) y su alto.
  dialogo: { x: 40, y: 180, ancho: 520, alto: 377 },

  // Tarjeta del facilitador: lo que hacen los niños y la alternativa de bajo
  // impacto, siempre a la vista (ESPECIFICACION.md §6.1).
  //
  // Va en la mitad izquierda, entre el globo de Max y el borde superior de
  // la franja del subtítulo grande (que es DOM, vive abajo a la izquierda y
  // puede ocupar dos líneas de 56 px: de y ≈ 790 para abajo). Ese hueco es
  // el que fija su altura, y por eso sus textos están acotados a dos líneas
  // en `datos:validar`: una tercera línea se metería debajo del subtítulo,
  // que es justo donde el adulto no la puede leer.
  facilitador: {
    x: 40,
    // y = 600 y no 488: el globo de Max declara 377 px de alto desde y = 180
    // pero CRECE si la frase necesita una línea más (DialogueBox nunca deja
    // una palabra colgando fuera del recuadro), y con 488 la tarjeta se le
    // metía debajo. Desde 600 caben las cuatro líneas del globo más largo y
    // la tarjeta sigue muy por encima de los controles de y = 1012.
    y: 600,
    ancho: 560,
    alto: 298,
    relleno: 22,
    // Texto para el adulto, no para los niños: la misma familia de tamaños
    // que el chequeo previo y el panel técnico (ARQUITECTURA.md §5.2 fija
    // los 48 px para lo que leen los niños desde el fondo del salón).
    tamanoRotulo: 30,
    tamanoTexto: 40,
    // Dos líneas de 40 px más su rótulo: el bloque de «Los niños» empieza
    // arriba y el de la alternativa, 144 px más abajo.
    saltoBloque: 144
  },

  // Controles del facilitador: discretos, al 25 % de opacidad y con
  // pulsación sostenida, igual que en MuscleScene (ARQUITECTURA.md §1.5 y
  // §5.4), para que un niño que toque la esquina no los dispare.
  controles: {
    y: 1012,
    lado: 72,
    separacion: 96,
    xDerecha: 1856,
    ayuda: { x: 1892, y: 944 }
  },

  // El panel del modo técnico va sobre la columna izquierda (globo y
  // tarjeta) y no sobre Max: lo que se está mirando mientras se verifica la
  // etapa es él y el obstáculo que le llega.
  depuracion: { paso: 128, info: { x: 48, y: 150 } }
};

export function retoPorId(id) {
  return RETOS.find((reto) => reto.id === id) || null;
}

export function retoPorNumero(numero) {
  return RETOS.find((reto) => reto.numero === numero) || null;
}

// El paso lateral que le toca a una ronda (solo el reto de esquivar los
// declara). Devuelve null cuando el reto no mueve a Max de lado.
export function pasoDeRonda(reto, ronda) {
  if (!Array.isArray(reto?.pasos) || reto.pasos.length === 0) return null;
  return reto.pasos[(Math.max(1, ronda) - 1) % reto.pasos.length];
}
