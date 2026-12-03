// Las 16 zonas didácticas de la escena de músculos (ESPECIFICACION.md §5.1,
// esquema de ARQUITECTURA.md §4.3). Todo dirigido por datos: la escena no
// contiene ni un número de posición.
//
// Lateralidad (§4.2, decisión D10 revisada): `lado` es el lado de la
// PANTALLA, igual que en el póster A1 de la docente — `izq` cae siempre a
// la izquierda del eje del lienzo y `der` a la derecha, tanto de frente
// como de espaldas. Antes `lado` era el lado anatómico de Max y se
// reflejaba en vista frontal (su izquierda caía a la derecha de la
// pantalla); eso confundía a los niños, que leen el póster señalando con el
// dedo "este lado", no razonando sobre la anatomía de Max.
//
// Las frases de Max no viven aquí: están en src/data/guion.js (regla de
// CLAUDE.md). Aquí solo se referencian por id de audio estable.
//
// Las anclas y las cajas tampoco se escriben aquí: las MIDE
// scripts/arte/overlays-por-mascara.mjs sobre los PNG que genera, y este
// archivo las lee del manifiesto. Son medidas del dibujo, no decisiones:
// escribirlas a mano era garantizar que se quedaran desfasadas la próxima
// vez que cambiara el arte.
import manifiestoOverlays from '../../public/assets/muscles/overlays-manifiesto.json' with { type: 'json' };

function geometriaDe(id) {
  const zona = manifiestoOverlays.zonas[id];
  if (!zona) throw new Error(`muscles.js: el overlay "${id}" no está en overlays-manifiesto.json (¿falta npm run arte:overlays?)`);
  return zona;
}

// Margen que convierte la caja del dibujo en zona clicable sobre el cuerpo
// (§4.3), en píxeles del lienzo común de 1000 x 1250. A la escala a la que
// se dibuja a Max en la etapa muscular son unos 29 x 20 px de pantalla.
const MARGEN_TACTIL = { x: 30, y: 20 };

function zonaTactilDe([x, y, ancho, alto]) {
  return [
    x - MARGEN_TACTIL.x,
    y - MARGEN_TACTIL.y,
    ancho + MARGEN_TACTIL.x * 2,
    alto + MARGEN_TACTIL.y * 2
  ];
}

// Lo que de verdad se decide aquí: cómo se llama cada zona para la docente
// y para los niños, de qué color es su botón y qué frases le tocan. La
// posición sale del arte.
const DEFINICIONES = [
  { numero: 1, id: 'brazo_sup_izq', nombreInterno: 'Brazo superior izquierdo', etiquetaInfantil: 'Brazo de arriba', palabraNueva: 'bíceps', vista: 'frontal', lado: 'izq', color: '#E8552D' },
  { numero: 2, id: 'brazo_sup_der', nombreInterno: 'Brazo superior derecho', etiquetaInfantil: 'Brazo de arriba', palabraNueva: 'bíceps', vista: 'frontal', lado: 'der', color: '#3D8BF0' },
  { numero: 3, id: 'brazo_post_izq', nombreInterno: 'Brazo posterior izquierdo', etiquetaInfantil: 'Detrás del brazo', palabraNueva: 'tríceps', vista: 'posterior', lado: 'izq', color: '#E8552D' },
  { numero: 4, id: 'brazo_post_der', nombreInterno: 'Brazo posterior derecho', etiquetaInfantil: 'Detrás del brazo', palabraNueva: 'tríceps', vista: 'posterior', lado: 'der', color: '#3D8BF0' },
  { numero: 5, id: 'antebrazo_izq', nombreInterno: 'Antebrazo izquierdo', etiquetaInfantil: 'Brazo de abajo', palabraNueva: 'antebrazo', vista: 'frontal', lado: 'izq', color: '#F0A33D' },
  { numero: 6, id: 'antebrazo_der', nombreInterno: 'Antebrazo derecho', etiquetaInfantil: 'Brazo de abajo', palabraNueva: 'antebrazo', vista: 'frontal', lado: 'der', color: '#3DC7F0' },
  { numero: 7, id: 'pecho', nombreInterno: 'Pecho', etiquetaInfantil: 'Pecho', palabraNueva: 'pectorales', vista: 'frontal', lado: null, color: '#C93DF0' },
  { numero: 8, id: 'abdomen', nombreInterno: 'Abdomen', etiquetaInfantil: 'Barriguita', palabraNueva: 'abdominales', vista: 'frontal', lado: null, color: '#F03D8B' },
  { numero: 9, id: 'espalda_sup', nombreInterno: 'Espalda superior', etiquetaInfantil: 'Espalda de arriba', palabraNueva: 'espalda', vista: 'posterior', lado: null, color: '#8B3DF0' },
  { numero: 10, id: 'espalda_inf', nombreInterno: 'Espalda inferior', etiquetaInfantil: 'Espalda de abajo', palabraNueva: 'espalda', vista: 'posterior', lado: null, color: '#F05C3D' },
  { numero: 11, id: 'muslo_izq', nombreInterno: 'Muslo izquierdo', etiquetaInfantil: 'Pierna de adelante', palabraNueva: 'cuádriceps', vista: 'frontal', lado: 'izq', color: '#3DF0A3' },
  { numero: 12, id: 'muslo_der', nombreInterno: 'Muslo derecho', etiquetaInfantil: 'Pierna de adelante', palabraNueva: 'cuádriceps', vista: 'frontal', lado: 'der', color: '#3DF0E0' },
  { numero: 13, id: 'isquio_izq', nombreInterno: 'Parte posterior muslo izquierdo', etiquetaInfantil: 'Pierna de atrás', palabraNueva: 'isquiotibiales', vista: 'posterior', lado: 'izq', color: '#3DF0A3' },
  { numero: 14, id: 'isquio_der', nombreInterno: 'Parte posterior muslo derecho', etiquetaInfantil: 'Pierna de atrás', palabraNueva: 'isquiotibiales', vista: 'posterior', lado: 'der', color: '#3DF0E0' },
  { numero: 15, id: 'pantorrilla_izq', nombreInterno: 'Pantorrilla izquierda', etiquetaInfantil: 'Pantorrilla', palabraNueva: 'gemelos', vista: 'posterior', lado: 'izq', color: '#D0F03D' },
  { numero: 16, id: 'pantorrilla_der', nombreInterno: 'Pantorrilla derecha', etiquetaInfantil: 'Pantorrilla', palabraNueva: 'gemelos', vista: 'posterior', lado: 'der', color: '#F0D03D' }
];

export const ZONAS = DEFINICIONES.map((zona) => ({
  ...zona,
  // Medidas por el generador de overlays sobre el PNG de esa zona: el ancla
  // es su centro de masa y la caja, lo que ocupa en el lienzo común.
  ancla: geometriaDe(zona.id).ancla,
  cajaEsperada: geometriaDe(zona.id).caja,
  // El id del overlay en el manifiesto se deriva del número y del id de zona
  // (regla de nombres de §4.4): overlay_07_pecho.
  overlay: `overlay_${String(zona.numero).padStart(2, '0')}_${zona.id}`,
  icono: 'ui_icono_zona',
  zonaTactil: zonaTactilDe(geometriaDe(zona.id).caja),
  // Ids de audio estables (§3.7); los textos están en src/data/guion.js.
  audio: [`muscle_${zona.id}_01`, `muscle_${zona.id}_02`, `muscle_${zona.id}_03`]
}));

// Las 16 zonas están habilitadas desde la tarea P8 (hito 2). La lista sigue
// existiendo porque es el interruptor con el que el facilitador puede dejar
// fuera una zona si el arte de alguna falla el día del evento: la escena ya
// sabe dibujar un botón deshabilitado y responder «ese músculo llega pronto»
// sin que nada más se rompa.
export const ZONAS_HABILITADAS = ZONAS.map((zona) => zona.numero);

// Disposición de la escena en píxeles de diseño (1920 × 1080). El panel de 4
// columnas × 4 filas de 176 px con 24 px de separación es la disposición
// aprobada en ARQUITECTURA.md §5.2: 176 px de diseño garantizan los 120 px
// reales exigidos incluso en un portátil de 1366 × 768.
//
// Cuentas verticales de la mitad derecha, que es la que va justa: la rejilla
// mide 4 × 176 + 3 × 24 = 776 px y el botón de vista otros 176, con 24 px de
// separación. 88 (HUD) + 8 + 776 + 24 + 176 + 8 (margen inferior) = 1080
// exactos. Por eso la banda del HUD baja de 120 a 88 px en esta tarea: es lo
// que deja caber el botón de cambio de vista DEBAJO de la rejilla, donde lo
// pide §5.2, sin bajar de los 176 px de diseño en ningún control táctil.
export const DISPOSICION = {
  // `alto` es la altura del personaje en píxeles de pantalla, no una escala
  // abstracta: el lienzo del Max ilustrado mide 1000 × 1250 y la escala sale
  // de dividir. 918 px es exactamente lo que medía el Max anterior aquí
  // (2017 px de dibujo sobre su lienzo de 2048, a escala 0,45), así que la
  // composición de la etapa no se movió al cambiar de arte.
  max: { origen: { x: 820, y: 1042 }, alto: 918 },
  hud: {
    alto: 88,
    // El título arranca en x = 170 y no en el borde: la esquina superior
    // izquierda la ocupa el botón de inicio (src/components/BotonInicio.js).
    titulo: { x: 170, y: 44 },
    contador: { x: 1760, y: 44 },
    // La etiqueta de zona vive en la banda del HUD, entre el título y el
    // contador: dice qué músculo acaba de volver y, si no hay ninguno
    // reciente, de qué lado estamos mirando a Max.
    zona: { x: 780, y: 44 }
  },
  // Ficha «Turno de [nombre]» (decisión D4): arriba a la izquierda, encima
  // del globo de diálogo y lejos de los botones, para que el niño al que le
  // toca se reconozca sin buscar.
  // La ficha termina en y = 272 y el globo empieza en y = 300: antes
  // acababa justo en 304 y su recuadro redondeado se montaba sobre el borde
  // superior del globo. El globo no se puede bajar porque su frase más
  // larga necesita los 442 px que declara (lo comprueba datos:validar).
  fichaTurno: { x: 48, y: 104, ancho: 430, alto: 168 },
  panel: { x: 1120, y: 96, columnas: 4, filas: 4, lado: 176, separacion: 24 },
  // Botón de cambio de vista, debajo de la rejilla (§5.2). Es de los niños,
  // no del facilitador: girar a Max forma parte del juego.
  vista: { x: 1120, y: 896, ancho: 560, alto: 176, radio: 28 },
  // El globo sube a la franja libre entre la ficha de turno y el borde
  // inferior: así el subtítulo grande (que es DOM y vive abajo a la
  // izquierda) no se le acuesta encima, y el rabito sigue apuntando al
  // pecho de Max.
  // Tamaño del globo calculado, no a ojo: el texto va a 48 px y una línea
  // mide 65 px medidos en el propio juego. Con el ancho útil (menos 32 px
  // de relleno a cada lado) y unos 26 px por carácter salen las líneas que
  // necesita la frase más larga de esta etapa, y de ahí el alto.
  // scripts/validar-datos.mjs lo comprueba etapa por etapa.
  dialogo: { x: 32, y: 300, ancho: 500, alto: 442 },
  // Controles del facilitador: discretos, al 25 % de opacidad y con
  // pulsación sostenida, para que un niño que toque la esquina por
  // curiosidad no los dispare (ARQUITECTURA.md §1.5 y §5.4).
  reinicio: { x: 1856, y: 1012, lado: 72, sostenerMs: 2000 },
  volver: { x: 1760, y: 1012, lado: 72, sostenerMs: 600 },
  depuracion: { paso: 128, info: { x: 48, y: 330 } }
};

export const TOTAL_ZONAS = ZONAS.length;

export function zonaPorNumero(numero) {
  return ZONAS.find((zona) => zona.numero === numero) || null;
}

export function zonasDeVista(vista) {
  return ZONAS.filter((zona) => zona.vista === vista);
}

export function zonaPorId(id) {
  return ZONAS.find((zona) => zona.id === id) || null;
}

// La zona espejo: el MISMO músculo del otro lado del cuerpo. Devuelve null
// para las zonas centrales (pecho, abdomen, espalda), que no tienen pareja.
//
// Sirve para una sola cosa, y conviene decir cuál: el arte de un overlay
// está dibujado en el sitio que le toca en SU vista, así que una zona
// posterior dibujada sobre el rig frontal cae en el lado contrario de la
// pantalla (§4.2, la trampa de izquierda y derecha). Colgándola de la pieza
// de su zona espejo —que en la otra vista es justo la que ocupa ese sitio—
// el overlay queda donde el arte lo puso y además viaja con la extremidad
// correcta. Solo es legítimo cuando el PAR entero se dibuja a la vez: la
// unión de las dos piezas es simétrica respecto al eje del lienzo, y
// entonces ninguna queda en el lado equivocado.
export function zonaEspejoDe(id) {
  const zona = zonaPorId(id);
  if (!zona || !zona.lado) return null;
  const contrario = zona.lado === 'izq' ? 'der' : 'izq';
  const idEspejo = `${zona.id.slice(0, -zona.lado.length)}${contrario}`;
  return zonaPorId(idEspejo);
}

export function estaHabilitada(numero) {
  return ZONAS_HABILITADAS.includes(numero);
}

// Las ocho zonas que le corresponden a cada vista. Es la única fuente de
// verdad de «las zonas posteriores solo aparecen de espaldas»: la escena
// monta overlays con esta lista y nunca con una condición escrita a mano.
export const VISTAS = ['frontal', 'posterior'];

export function vistaOpuesta(vista) {
  return vista === 'posterior' ? 'frontal' : 'posterior';
}
