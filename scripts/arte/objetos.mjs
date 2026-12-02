// Objetos ilustrados que las escenas dibujaban como rectángulos de color:
// los vasos de agua, los seis grupos de alimentos, la cama y el logo
// (`npm run arte:escenarios`).
//
// El encargo pedía esto explícitamente (hallazgos 7, 8 y 9): los niños de
// cuatro años no leen, así que un cuadrado azul con la palabra "Vaso grande"
// debajo no comunica nada. Un vaso dibujado, sí.
//
// Todos salen con fondo transparente y con el mismo lenguaje gráfico que el
// dibujo de Max: contorno grueso, color plano y un brillo claro arriba.
import { COLOR, nube, svg, trazo, degradadoVertical, degradadoRadial, sombraContacto } from './paleta.mjs';

// --- Vasos de agua --------------------------------------------------------

// Un vaso cónico con agua dentro, brillo en el cristal y una gota sobre el
// borde. `llenado` es la fracción de alto que ocupa el agua.
//
// Los tres vasos comparten lienzo (300 × 420) y están apoyados en el mismo
// borde inferior: así la escena los coloca todos sobre la misma línea de
// mesa y la diferencia de tamaño se lee sola, sin un rótulo que leer.
export function vaso({ altura, anchoBoca, anchoBase, llenado = 0.72 }) {
  const ancho = 300;
  const alto = 420;
  const baseY = alto - 26;
  const topeY = baseY - altura;
  const cx = ancho / 2;
  const bocaIzq = cx - anchoBoca / 2;
  const bocaDer = cx + anchoBoca / 2;
  const baseIzq = cx - anchoBase / 2;
  const baseDer = cx + anchoBase / 2;

  // La superficie del agua va donde toque según el llenado, interpolando el
  // ancho del vaso a esa altura: el agua no puede ser más ancha que el vidrio.
  const yAgua = baseY - altura * llenado;
  const t = llenado;
  const anchoAgua = anchoBase + (anchoBoca - anchoBase) * t;
  const aguaIzq = cx - anchoAgua / 2;
  const aguaDer = cx + anchoAgua / 2;

  const defs = `
    ${degradadoVertical('gAgua', [[0, '#8EDCFA'], [1, COLOR.aguaOscura]])}
    ${degradadoVertical('gVidrio', [[0, '#FFFFFF'], [1, '#D8EEFA']])}`;

  const cuerpo = `
    ${sombraContacto(cx, baseY + 12, anchoBase * 0.72, 18, 0.3)}

    <!-- vidrio -->
    <path d="M${bocaIzq} ${topeY} L${baseIzq} ${baseY} Q${cx} ${baseY + 20} ${baseDer} ${baseY} L${bocaDer} ${topeY} Z"
          fill="url(#gVidrio)" opacity="0.9" ${trazo(9)}/>

    <!-- agua -->
    <path d="M${aguaIzq} ${yAgua} L${baseIzq + 6} ${baseY - 6} Q${cx} ${baseY + 10} ${baseDer - 6} ${baseY - 6} L${aguaDer} ${yAgua} Z"
          fill="url(#gAgua)"/>
    <ellipse cx="${cx}" cy="${yAgua}" rx="${anchoAgua / 2}" ry="${anchoAgua * 0.1}" fill="#A6E6FB"/>
    <ellipse cx="${cx}" cy="${yAgua}" rx="${anchoAgua / 2}" ry="${anchoAgua * 0.1}" fill="none" stroke="${COLOR.aguaOscura}" stroke-width="5"/>

    <!-- borde del vaso: elipse completa, que es lo que lo hace un vaso y no un trapecio -->
    <ellipse cx="${cx}" cy="${topeY}" rx="${anchoBoca / 2}" ry="${anchoBoca * 0.11}" fill="#EAF8FF" ${trazo(9)}/>

    <!-- brillo del cristal -->
    <path d="M${bocaIzq + 20} ${topeY + 26} L${baseIzq + 26} ${baseY - 26}" stroke="#FFFFFF" stroke-width="14"
          stroke-linecap="round" opacity="0.75" fill="none"/>
    <path d="M${bocaDer - 26} ${topeY + 34} L${baseDer - 32} ${baseY - 40}" stroke="#FFFFFF" stroke-width="7"
          stroke-linecap="round" opacity="0.45" fill="none"/>`;

  return svg(ancho, alto, defs, cuerpo);
}

export const VASOS = {
  vaso_pequeno: { altura: 150, anchoBoca: 118, anchoBase: 92, llenado: 0.7 },
  vaso_mediano: { altura: 212, anchoBoca: 142, anchoBase: 108, llenado: 0.74 },
  vaso_grande: { altura: 280, anchoBoca: 166, anchoBase: 124, llenado: 0.78 }
};

// --- Alimentos ------------------------------------------------------------

const LIENZO_ALIMENTO = 400;

// Sin sombra de contacto: los alimentos no se apoyan en un suelo, se
// muestran dentro de una ficha. Una sombra suelta debajo se leía como una
// mancha gris flotando.
function marcoAlimento(cuerpo, defs = '') {
  return svg(LIENZO_ALIMENTO, LIENZO_ALIMENTO, defs, cuerpo);
}

function manzana(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 -58 q14 -20 40 -22 q-4 26 -26 34" fill="${COLOR.verdeOscuro}" ${trazo(6)}/>
    <path d="M-4 -56 q-4 -22 -18 -30" fill="none" ${trazo(7, '#6B4420')}/>
    <path d="M0 -50 C-58 -74 -98 -30 -86 20 C-76 62 -42 92 0 92 C42 92 76 62 86 20 C98 -30 58 -74 0 -50 Z"
          fill="${COLOR.rojo}" ${trazo(8)}/>
    <path d="M-44 -24 q-18 20 -16 48" fill="none" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" opacity="0.6"/>
  </g>`;
}

function banano(x, y, s = 1, giro = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${s})">
    <path d="M-72 -46 C-84 10 -44 62 24 62 C66 62 84 40 84 24 C70 36 48 40 24 36 C-22 28 -48 -8 -44 -50 Z"
          fill="${COLOR.amarillo}" ${trazo(8)}/>
    <path d="M-72 -46 q-6 -16 6 -22 q14 -6 22 18" fill="${COLOR.verdeOscuro}" ${trazo(6)}/>
    <path d="M-36 -24 q-4 44 32 62" fill="none" stroke="#FFF0A8" stroke-width="10" stroke-linecap="round" opacity="0.8"/>
  </g>`;
}

function uvas(x, y, s = 1) {
  const bolas = [
    [0, -24], [-30, -2], [30, -2], [-58, 24], [0, 22], [58, 24],
    [-30, 46], [30, 46], [0, 68]
  ];
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 -36 q6 -26 30 -34" fill="none" ${trazo(7, '#6B4420')}/>
    ${bolas.map(([bx, by]) => `<circle cx="${bx}" cy="${by}" r="26" fill="${COLOR.morado}" ${trazo(6)}/>`).join('')}
    <circle cx="-8" cy="-32" r="8" fill="#D4BBFF" opacity="0.85"/>
  </g>`;
}

function zanahoria(x, y, s = 1, giro = -12) {
  return `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${s})">
    <path d="M-40 -46 L40 -46 L8 104 Q0 120 -8 104 Z" fill="${COLOR.naranja}" ${trazo(8)}/>
    ${[-18, 4, 26].map((dy) => `<path d="M-26 ${dy} L22 ${dy - 6}" stroke="#C96A12" stroke-width="6" stroke-linecap="round"/>`).join('')}
    <path d="M-30 -48 q-26 -44 -4 -62 q18 22 18 60" fill="${COLOR.verdeOscuro}" ${trazo(6)}/>
    <path d="M0 -48 q-6 -52 16 -66 q10 30 2 66" fill="${COLOR.verde}" ${trazo(6)}/>
    <path d="M28 -48 q22 -40 44 -42 q-6 28 -28 44" fill="${COLOR.verdeOscuro}" ${trazo(6)}/>
  </g>`;
}

function brocoli(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-20 10 L-14 86 q14 14 28 0 L20 10 Z" fill="${COLOR.pastoClaro}" ${trazo(7)}/>
    <circle cx="-44" cy="-6" r="36" fill="${COLOR.verdeOscuro}" ${trazo(7)}/>
    <circle cx="44" cy="-6" r="36" fill="${COLOR.verdeOscuro}" ${trazo(7)}/>
    <circle cx="0" cy="-40" r="44" fill="${COLOR.verde}" ${trazo(7)}/>
    <circle cx="-26" cy="-34" r="22" fill="${COLOR.verdeOscuro}" opacity="0.5"/>
    <circle cx="22" cy="-26" r="18" fill="${COLOR.pastoClaro}" opacity="0.7"/>
  </g>`;
}

function huevo(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 -70 C40 -70 64 -24 64 14 C64 54 36 82 0 82 C-36 82 -64 54 -64 14 C-64 -24 -40 -70 0 -70 Z"
          fill="${COLOR.crema}" ${trazo(8)}/>
    <ellipse cx="4" cy="18" rx="30" ry="26" fill="${COLOR.amarillo}" ${trazo(6)}/>
    <path d="M-34 -26 q-12 20 -10 42" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" opacity="0.8"/>
  </g>`;
}

function pescado(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-90 0 C-60 -48 20 -56 66 -18 L96 -44 L96 44 L66 18 C20 56 -60 48 -90 0 Z"
          fill="${COLOR.azulClaro}" ${trazo(8)}/>
    <circle cx="30" cy="-12" r="9" fill="${COLOR.contorno}"/>
    <path d="M-10 -30 q16 30 0 60" fill="none" stroke="${COLOR.azul}" stroke-width="7" stroke-linecap="round"/>
    <path d="M-42 -22 q14 24 0 46" fill="none" stroke="${COLOR.azul}" stroke-width="7" stroke-linecap="round"/>
  </g>`;
}

function vasoLeche(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-44 -74 L-32 76 q32 14 64 0 L44 -74 Z" fill="#F4FAFF" ${trazo(8)}/>
    <path d="M-38 -14 L-32 76 q32 14 64 0 L38 -14 Z" fill="${COLOR.blanco}"/>
    <ellipse cx="0" cy="-14" rx="38" ry="10" fill="#EDEDED" ${trazo(5)}/>
    <ellipse cx="0" cy="-74" rx="44" ry="12" fill="#F4FAFF" ${trazo(8)}/>
    <path d="M-28 -50 L-22 50" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" opacity="0.9"/>
  </g>`;
}

function queso(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-80 36 L-80 -14 L74 -42 L74 12 Z" fill="${COLOR.amarillo}" ${trazo(8)}/>
    <path d="M-80 -14 L74 -42 L74 12 L-80 36 Z" fill="none" ${trazo(8)}/>
    <path d="M-80 -14 L74 -42" fill="none" ${trazo(8)}/>
    <ellipse cx="-34" cy="12" rx="14" ry="11" fill="${COLOR.naranja}"/>
    <ellipse cx="18" cy="-4" rx="11" ry="9" fill="${COLOR.naranja}"/>
    <ellipse cx="50" cy="-16" rx="8" ry="7" fill="${COLOR.naranja}"/>
  </g>`;
}

function pan(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-92 36 q-14 -72 24 -94 q28 -16 68 0 q38 22 24 94 q-58 18 -116 0 Z"
          fill="${COLOR.maderaClara}" ${trazo(8)}/>
    <path d="M-60 -48 q22 -18 46 0" fill="none" stroke="#B98046" stroke-width="7" stroke-linecap="round"/>
    <path d="M-30 -62 q22 -16 46 2" fill="none" stroke="#B98046" stroke-width="7" stroke-linecap="round"/>
  </g>`;
}

function espiga(x, y, s = 1, giro = 14) {
  const granos = [0, 1, 2, 3, 4]
    .map((i) => {
      const dy = -40 + i * 26;
      return `<ellipse cx="-16" cy="${dy}" rx="13" ry="20" transform="rotate(-28 -16 ${dy})" fill="${COLOR.amarillo}" ${trazo(5)}/>
              <ellipse cx="16" cy="${dy}" rx="13" ry="20" transform="rotate(28 16 ${dy})" fill="${COLOR.amarillo}" ${trazo(5)}/>`;
    })
    .join('');
  return `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${s})">
    <path d="M0 -58 L0 92" stroke="#C98A4B" stroke-width="9" stroke-linecap="round"/>
    ${granos}
    <ellipse cx="0" cy="-62" rx="13" ry="22" fill="${COLOR.amarillo}" ${trazo(5)}/>
  </g>`;
}

function ponque(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-62 6 L-46 86 q46 16 92 0 L62 6 Z" fill="${COLOR.maderaClara}" ${trazo(8)}/>
    ${[-40, -14, 14, 40].map((dx) => `<path d="M${dx} 10 L${dx * 0.72} 84" stroke="#B98046" stroke-width="6"/>`).join('')}
    <path d="M-70 6 q-8 -46 30 -54 q10 -34 46 -22 q34 -14 48 24 q24 14 10 52 Z" fill="${COLOR.rosa}" ${trazo(8)}/>
    <circle cx="0" cy="-66" r="14" fill="${COLOR.rojo}" ${trazo(6)}/>
  </g>`;
}

function colombina(x, y, s = 1, giro = 16) {
  return `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${s})">
    <path d="M0 24 L0 104" stroke="${COLOR.crema}" stroke-width="12" stroke-linecap="round" ${''}/>
    <path d="M0 24 L0 104" fill="none" stroke="${COLOR.contorno}" stroke-width="4" opacity="0.4"/>
    <circle cx="0" cy="-16" r="50" fill="${COLOR.crema}" ${trazo(8)}/>
    <path d="M0 -16 m0 -44 a44 44 0 0 1 38 22 a30 30 0 0 0 -26 -14 a22 22 0 0 1 20 12 a16 16 0 0 0 -14 -8"
          fill="none" stroke="${COLOR.rosa}" stroke-width="13" stroke-linecap="round"/>
    <path d="M0 -16 m0 44 a44 44 0 0 1 -38 -22 a30 30 0 0 0 26 14 a22 22 0 0 1 -20 -12 a16 16 0 0 0 14 8"
          fill="none" stroke="${COLOR.azulClaro}" stroke-width="13" stroke-linecap="round"/>
  </g>`;
}

// Cada grupo lleva DOS o TRES alimentos distintos, no uno: lo que se está
// enseñando es un grupo, y un solo dibujo haría creer que "frutas" es
// "manzana". No hay ningún alimento marcado como bueno o malo (CLAUDE.md):
// las golosinas se dibujan igual de apetitosas que el resto.
export const ALIMENTOS = {
  food_frutas: () => marcoAlimento(`
    ${uvas(292, 196, 0.62)}
    ${banano(128, 250, 0.9, -8)}
    ${manzana(196, 170, 1.08)}`),

  food_verduras: () => marcoAlimento(`
    ${brocoli(272, 226, 0.95)}
    ${zanahoria(146, 186, 1.0)}`),

  food_proteina: () => marcoAlimento(`
    ${pescado(222, 258, 0.78)}
    ${huevo(150, 170, 1.0)}`),

  food_lacteos: () => marcoAlimento(`
    ${queso(258, 268, 0.86)}
    ${vasoLeche(150, 186, 1.0)}`),

  food_granos: () => marcoAlimento(`
    ${espiga(306, 196, 0.78)}
    ${pan(176, 214, 1.0)}`),

  food_golosinas: () => marcoAlimento(`
    ${colombina(294, 212, 0.78)}
    ${ponque(162, 206, 1.0)}`)
};

// --- Cama (etapa de descanso) --------------------------------------------

// Cama en tres cuartos, con cabecera al fondo-izquierda, colchón, cobija y
// almohada. Se dibuja aparte del fondo porque la escena la coloca, la
// ilumina y acuesta a Max encima: tiene que ser una pieza con su propio
// borde inferior y su sombra de contacto.
//
// El eje largo va de izquierda (cabecera) a derecha (pies), que es como está
// dibujado el clip de Max dormido.
export function cama() {
  const ancho = 980;
  const alto = 520;

  const defs = `
    ${degradadoVertical('gColchon', [[0, '#FFFFFF'], [1, '#D9E3F0']])}
    ${degradadoVertical('gCobija', [[0, '#5FA8F5'], [1, '#2F6FED']])}
    ${degradadoVertical('gMaderaCama', [[0, '#D79A58'], [1, '#9A6330']])}`;

  const cuerpo = `
    ${sombraContacto(500, 486, 400, 44, 0.42)}

    <!-- patas -->
    <rect x="128" y="372" width="40" height="96" rx="14" fill="#7E4F24" ${trazo(7)}/>
    <rect x="812" y="384" width="40" height="86" rx="14" fill="#7E4F24" ${trazo(7)}/>

    <!-- cabecera, al fondo a la izquierda -->
    <rect x="76" y="76" width="118" height="306" rx="30" fill="url(#gMaderaCama)" ${trazo(9)}/>
    <rect x="104" y="112" width="62" height="90" rx="22" fill="#B87B3F" ${trazo(6)}/>
    <rect x="104" y="226" width="62" height="90" rx="22" fill="#B87B3F" ${trazo(6)}/>

    <!-- piecera, a la derecha y más baja: lo que da la perspectiva -->
    <rect x="796" y="228" width="104" height="170" rx="26" fill="url(#gMaderaCama)" ${trazo(9)}/>

    <!-- colchón como paralelogramo: el fondo sube hacia la derecha -->
    <path d="M176 300 L812 254 L900 318 L176 376 Z" fill="url(#gColchon)" ${trazo(9)}/>
    <path d="M176 376 L900 318 L900 364 Q540 420 176 420 Z" fill="#C3D0E0" ${trazo(9)}/>

    <!-- cobija que cubre de los pies a media cama -->
    <path d="M430 288 L844 258 L900 318 L900 360 Q680 398 430 400 Z" fill="url(#gCobija)" ${trazo(9)}/>
    <path d="M430 288 L844 258 L852 286 L434 316 Z" fill="#9FD0FF" ${trazo(7)}/>
    ${[0, 1, 2, 3].map((i) => `<path d="M${520 + i * 96} ${294 - i * 6} L${520 + i * 96} ${388 - i * 10}" stroke="${COLOR.azulOscuro}" stroke-width="5" opacity="0.4"/>`).join('')}

    <!-- almohada, junto a la cabecera -->
    <path d="M208 254 q-14 -42 34 -50 l150 -14 q48 -4 50 38 q2 40 -44 46 l-150 16 q-34 4 -40 -36 Z"
          fill="#FFF8EC" ${trazo(9)}/>
    <path d="M236 240 q68 -18 150 -22" fill="none" stroke="#E3D6C2" stroke-width="7" stroke-linecap="round"/>`;

  return svg(ancho, alto, defs, cuerpo);
}

// --- Nube suelta ----------------------------------------------------------

// La misma nube que pinta el fondo (`paleta.mjs`), pero como PNG aparte: la
// capa de ambiente (src/components/Ambiente.js) la pasea muy despacio por el
// cielo para que el escenario no sea una lámina quieta (hallazgo 11).
//
// Tiene que ser un PNG y no tres círculos dibujados con Phaser: con tres
// círculos semitransparentes, las zonas donde se solapan suman opacidad y la
// nube sale con tres pompas dentro. Un solo dibujo se funde de una vez.
export function nubeSuelta() {
  const ancho = 320;
  const alto = 160;
  return svg(ancho, alto, '', `<g transform="translate(160 110)">${nube(0, 0, 1)}</g>`);
}

// --- Logo -----------------------------------------------------------------

// Rótulo de la portada. Va cocido en PNG y no escrito con Phaser porque el
// contorno doble y la sombra no se consiguen con un solo `Text` de Phaser.
export function logo() {
  const ancho = 1200;
  const alto = 360;
  const defs = `
    ${degradadoVertical('gLetras', [[0, '#FFE187'], [0.5, COLOR.amarillo], [1, '#F0920F']])}
    ${degradadoRadial('gBrilloLogo', [[0, '#FFFFFF'], [1, '#FFFFFF00']], { cx: 0.5, cy: 0.3, r: 0.55 })}`;

  // Tres capas: sombra, contorno grueso y relleno. `stroke-linejoin="round"`
  // no es cosmético: sin él, los vértices de las letras salen en punta y la
  // sombra se ve como bloques sueltos detrás del rótulo.
  const titulo = (dy, relleno, grosor, color) =>
    `<text x="600" y="${210 + dy}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif"
       font-size="150" font-weight="900" fill="${relleno}" stroke="${color}" stroke-width="${grosor}"
       stroke-linejoin="round" paint-order="stroke" letter-spacing="3">MuscoLand</text>`;

  const cuerpo = `
    ${titulo(14, '#0C2448', 26, '#0C2448')}
    ${titulo(0, 'url(#gLetras)', 26, COLOR.contorno)}
    <rect x="300" y="96" width="600" height="60" rx="30" fill="url(#gBrilloLogo)" opacity="0.35"/>
    <text x="600" y="296" text-anchor="middle" font-family="Trebuchet MS, Segoe UI, Arial" font-size="52"
      font-weight="bold" fill="#FFFFFF" stroke="${COLOR.contorno}" stroke-width="9"
      stroke-linejoin="round" paint-order="stroke">
      ¡A mover el cuerpo con Max!</text>`;

  return svg(ancho, alto, defs, cuerpo);
}

// --- Botón grande de la portada ------------------------------------------

export function botonJugar() {
  const ancho = 560;
  const alto = 200;
  const defs = `${degradadoVertical('gBoton', [[0, '#6FDB95'], [1, '#1F9C52']])}`;
  const cuerpo = `
    ${sombraContacto(280, 176, 210, 26, 0.35)}
    <rect x="30" y="34" width="500" height="132" rx="66" fill="#145F33"/>
    <rect x="30" y="20" width="500" height="132" rx="66" fill="url(#gBoton)" ${trazo(10)}/>
    <rect x="70" y="40" width="420" height="34" rx="17" fill="#FFFFFF" opacity="0.3"/>
    <text x="280" y="108" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="68"
      font-weight="900" fill="#FFFFFF" stroke="${COLOR.contorno}" stroke-width="11"
      stroke-linejoin="round" paint-order="stroke">JUGAR</text>`;
  return svg(ancho, alto, defs, cuerpo);
}

// --- Botón de volver al menú (hallazgo 2) --------------------------------

// Casita, no una flecha: a los cuatro años "la casita" se entiende y una
// flecha hacia atrás no. Va en todas las etapas.
export function botonCasa() {
  const lado = 160;
  const defs = `${degradadoVertical('gCasa', [[0, '#FFD979'], [1, '#F0920F']])}`;
  const cuerpo = `
    <circle cx="80" cy="84" r="68" fill="#B36A06"/>
    <circle cx="80" cy="76" r="68" fill="url(#gCasa)" ${trazo(9)}/>
    <path d="M80 34 L128 78 L118 78 L118 118 L42 118 L42 78 L32 78 Z" fill="${COLOR.crema}" ${trazo(8)}/>
    <rect x="66" y="90" width="28" height="28" rx="6" fill="${COLOR.azul}" ${trazo(6)}/>`;
  return svg(lado, lado, defs, cuerpo);
}
