// Las 16 zonas didácticas de la escena de músculos (ESPECIFICACION.md §5.1,
// esquema de ARQUITECTURA.md §4.3). Todo dirigido por datos: la escena no
// contiene ni un número de posición.
//
// Lateralidad (§4.2, decisión D10): `lado` es SIEMPRE el lado anatómico de
// Max, nunca el lado de la pantalla. En vista frontal Max mira a los niños,
// así que su lado `izq` se dibuja en x > 768; en vista posterior se invierte.
//
// Las frases de Max no viven aquí: están en src/data/guion.js (regla de
// CLAUDE.md). Aquí solo se referencian por id de audio estable.

// Margen que convierte la caja del dibujo en zona clicable sobre el cuerpo
// (§4.3): +30 px a cada lado en horizontal, +20 px en vertical.
const MARGEN_TACTIL = { x: 30, y: 20 };

function zonaTactilDe([x, y, ancho, alto]) {
  return [
    x - MARGEN_TACTIL.x,
    y - MARGEN_TACTIL.y,
    ancho + MARGEN_TACTIL.x * 2,
    alto + MARGEN_TACTIL.y * 2
  ];
}

// Anclas y cajas ajustadas contra el arte real del personaje (ARQUITECTURA.md
// §4.3: "indicativas, se ajustan en P7 contra el arte real"). Cada caja
// encierra la región del cuerpo donde vive ese músculo en el rig de
// src/data/maxRig.js, con margen; el generador de arte comprueba al exportar
// que el dibujo cabe dentro, así que la regla V7 del validador sigue siendo
// una red de seguridad de verdad y no una tautología.
const DEFINICIONES = [
  { numero: 1, id: 'brazo_sup_izq', nombreInterno: 'Brazo superior izquierdo', etiquetaInfantil: 'Brazo de arriba', palabraNueva: 'bíceps', vista: 'frontal', lado: 'izq', color: '#E8552D', ancla: [1054, 726], cajaEsperada: [950, 584, 208, 286] },
  { numero: 2, id: 'brazo_sup_der', nombreInterno: 'Brazo superior derecho', etiquetaInfantil: 'Brazo de arriba', palabraNueva: 'bíceps', vista: 'frontal', lado: 'der', color: '#3D8BF0', ancla: [482, 726], cajaEsperada: [378, 584, 208, 286] },
  { numero: 3, id: 'brazo_post_izq', nombreInterno: 'Brazo posterior izquierdo', etiquetaInfantil: 'Detrás del brazo', palabraNueva: 'tríceps', vista: 'posterior', lado: 'izq', color: '#E8552D', ancla: [482, 726], cajaEsperada: [378, 584, 208, 286] },
  { numero: 4, id: 'brazo_post_der', nombreInterno: 'Brazo posterior derecho', etiquetaInfantil: 'Detrás del brazo', palabraNueva: 'tríceps', vista: 'posterior', lado: 'der', color: '#3D8BF0', ancla: [1054, 726], cajaEsperada: [950, 584, 208, 286] },
  { numero: 5, id: 'antebrazo_izq', nombreInterno: 'Antebrazo izquierdo', etiquetaInfantil: 'Brazo de abajo', palabraNueva: 'antebrazo', vista: 'frontal', lado: 'izq', color: '#F0A33D', ancla: [1116, 936], cajaEsperada: [1046, 838, 142, 196] },
  { numero: 6, id: 'antebrazo_der', nombreInterno: 'Antebrazo derecho', etiquetaInfantil: 'Brazo de abajo', palabraNueva: 'antebrazo', vista: 'frontal', lado: 'der', color: '#3DC7F0', ancla: [420, 936], cajaEsperada: [348, 838, 142, 196] },
  { numero: 7, id: 'pecho', nombreInterno: 'Pecho', etiquetaInfantil: 'Pecho', palabraNueva: 'pectorales', vista: 'frontal', lado: null, color: '#C93DF0', ancla: [768, 650], cajaEsperada: [524, 526, 488, 250] },
  { numero: 8, id: 'abdomen', nombreInterno: 'Abdomen', etiquetaInfantil: 'Barriguita', palabraNueva: 'abdominales', vista: 'frontal', lado: null, color: '#F03D8B', ancla: [768, 936], cajaEsperada: [606, 822, 324, 230] },
  { numero: 9, id: 'espalda_sup', nombreInterno: 'Espalda superior', etiquetaInfantil: 'Espalda de arriba', palabraNueva: 'espalda', vista: 'posterior', lado: null, color: '#8B3DF0', ancla: [768, 636], cajaEsperada: [544, 496, 448, 280] },
  { numero: 10, id: 'espalda_inf', nombreInterno: 'Espalda inferior', etiquetaInfantil: 'Espalda de abajo', palabraNueva: 'espalda', vista: 'posterior', lado: null, color: '#F05C3D', ancla: [768, 946], cajaEsperada: [614, 834, 308, 226] },
  { numero: 11, id: 'muslo_izq', nombreInterno: 'Muslo izquierdo', etiquetaInfantil: 'Pierna de adelante', palabraNueva: 'cuádriceps', vista: 'frontal', lado: 'izq', color: '#3DF0A3', ancla: [872, 1366], cajaEsperada: [788, 1178, 168, 380] },
  { numero: 12, id: 'muslo_der', nombreInterno: 'Muslo derecho', etiquetaInfantil: 'Pierna de adelante', palabraNueva: 'cuádriceps', vista: 'frontal', lado: 'der', color: '#3DF0E0', ancla: [664, 1366], cajaEsperada: [580, 1178, 168, 380] },
  { numero: 13, id: 'isquio_izq', nombreInterno: 'Parte posterior muslo izquierdo', etiquetaInfantil: 'Pierna de atrás', palabraNueva: 'isquiotibiales', vista: 'posterior', lado: 'izq', color: '#3DF0A3', ancla: [664, 1366], cajaEsperada: [580, 1178, 168, 380] },
  { numero: 14, id: 'isquio_der', nombreInterno: 'Parte posterior muslo derecho', etiquetaInfantil: 'Pierna de atrás', palabraNueva: 'isquiotibiales', vista: 'posterior', lado: 'der', color: '#3DF0E0', ancla: [872, 1366], cajaEsperada: [788, 1178, 168, 380] },
  { numero: 15, id: 'pantorrilla_izq', nombreInterno: 'Pantorrilla izquierda', etiquetaInfantil: 'Pantorrilla', palabraNueva: 'gemelos', vista: 'posterior', lado: 'izq', color: '#D0F03D', ancla: [664, 1692], cajaEsperada: [592, 1588, 148, 208] },
  { numero: 16, id: 'pantorrilla_der', nombreInterno: 'Pantorrilla derecha', etiquetaInfantil: 'Pantorrilla', palabraNueva: 'gemelos', vista: 'posterior', lado: 'der', color: '#F0D03D', ancla: [872, 1692], cajaEsperada: [796, 1588, 148, 208] }
];

export const ZONAS = DEFINICIONES.map((zona) => ({
  ...zona,
  // El id del overlay en el manifiesto se deriva del número y del id de zona
  // (regla de nombres de §4.4): overlay_07_pecho.
  overlay: `overlay_${String(zona.numero).padStart(2, '0')}_${zona.id}`,
  icono: 'ui_icono_zona',
  zonaTactil: zonaTactilDe(zona.cajaEsperada),
  // Ids de audio estables (§3.7); los textos están en src/data/guion.js.
  audio: [`muscle_${zona.id}_01`, `muscle_${zona.id}_02`, `muscle_${zona.id}_03`]
}));

// PRUEBA PILOTO (ESPECIFICACION.md §19 y fase 7 del rediseño del personaje):
// mientras se valida el rig articulado solo se activan cuatro zonas, elegidas
// para probar los tres montajes distintos que existen:
//   1 bíceps izquierdo  -> colgado de un nodo que GIRA (el brazo)
//   8 abdominales       -> colgado del tronco, debajo del cinturón
//   7 pectorales        -> colgado del tronco, debajo del emblema
//   9 espalda superior  -> única de vista posterior, para probar el giro
// Las otras doce aparecen en el panel, deshabilitadas, con su disposición
// definitiva. Se habilitan las 16 cuando la prueba quede aprobada.
export const ZONAS_HABILITADAS = [1, 7, 8, 9];

// Disposición de la escena en píxeles de diseño (1920 × 1080). El panel de 4
// columnas × 4 filas de 176 px con 24 px de separación es la disposición
// aprobada en ARQUITECTURA.md §5.2: 176 px de diseño garantizan los 120 px
// reales exigidos incluso en un portátil de 1366 × 768.
export const DISPOSICION = {
  max: { origen: { x: 800, y: 1042 }, escala: 0.45 },
  hud: {
    alto: 120,
    titulo: { x: 48, y: 60 },
    contador: { x: 1872, y: 60 }
  },
  panel: { x: 1120, y: 160, columnas: 4, filas: 4, lado: 176, separacion: 24 },
  etiquetaZona: { x: 1120, y: 990 },
  dialogo: { x: 40, y: 636, ancho: 500, alto: 372 },
  // Controles del facilitador: discretos, al 25 % de opacidad y con
  // pulsación sostenida, para que un niño que toque la esquina por
  // curiosidad no los dispare (ARQUITECTURA.md §1.5 y §5.4).
  reinicio: { x: 1856, y: 1012, lado: 72, sostenerMs: 2000 },
  volver: { x: 1760, y: 1012, lado: 72, sostenerMs: 600 },
  girar: { x: 1664, y: 1012, lado: 72, sostenerMs: 400 },
  depuracion: { paso: 128, info: { x: 48, y: 148 } }
};

export const TOTAL_ZONAS = ZONAS.length;

export function zonaPorNumero(numero) {
  return ZONAS.find((zona) => zona.numero === numero) || null;
}

export function zonasDeVista(vista) {
  return ZONAS.filter((zona) => zona.vista === vista);
}

export function estaHabilitada(numero) {
  return ZONAS_HABILITADAS.includes(numero);
}
