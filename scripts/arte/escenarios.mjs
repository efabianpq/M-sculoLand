// Los ocho fondos ilustrados de MuscoLand, en SVG (`npm run arte:escenarios`).
//
// Cada fondo deja libre la zona donde se para Max y la zona donde la escena
// pone sus controles: están anotadas en el comentario de cada función, con
// los números que vienen de src/data/*.js. No son decoraciones sueltas, son
// escenarios compuestos para una composición concreta de 1920 × 1080.
//
// La profundidad no se consigue con degradados sino como en el dibujo de
// Max: capas que se tapan unas a otras, de más clara y pequeña al fondo a
// más oscura y grande delante, con sombra de contacto donde algo se apoya.
import {
  COLOR,
  arbol,
  arbusto,
  colina,
  degradadoRadial,
  degradadoVertical,
  estrellas,
  flor,
  luna,
  nube,
  sol,
  sombraContacto,
  svg,
  trazo,
  vineta
} from './paleta.mjs';

const ANCHO = 1920;
const ALTO = 1080;

// --- Piezas de interior ---------------------------------------------------

// Suelo de tablas en perspectiva: las juntas convergen en un punto de fuga
// alto, que es lo que convierte una banda de color en un piso.
function sueloTablas(yHorizonte, { fugaX = ANCHO / 2, color = COLOR.madera, oscuro = COLOR.maderaOscura, juntas = 13 } = {}) {
  const lineas = [];
  for (let i = 0; i <= juntas; i += 1) {
    const t = i / juntas;
    const xAbajo = -ANCHO * 0.6 + t * ANCHO * 2.2;
    lineas.push(`<line x1="${fugaX}" y1="${yHorizonte}" x2="${xAbajo}" y2="${ALTO}" stroke="${oscuro}" stroke-width="5" opacity="0.5"/>`);
  }
  // Tres listones horizontales, cada vez más separados al acercarse: la
  // misma progresión que usa la perspectiva del circuito.
  const transversales = [0.18, 0.42, 0.72]
    .map((t) => {
      const y = yHorizonte + (ALTO - yHorizonte) * t * t;
      return `<line x1="0" y1="${y}" x2="${ANCHO}" y2="${y}" stroke="${oscuro}" stroke-width="4" opacity="0.35"/>`;
    })
    .join('');
  return `<g>
    <rect x="0" y="${yHorizonte}" width="${ANCHO}" height="${ALTO - yHorizonte}" fill="url(#gSuelo)"/>
    ${lineas.join('')}
    ${transversales}
  </g>`;
}

// Ventana con marco grueso y vista al exterior. Se usa en las tres escenas
// de interior para que entre luz y el cuarto no sea una pared plana.
//
// `contenido` se dibuja en coordenadas LOCALES de la ventana (0,0 es su
// esquina superior izquierda) y se recorta a su hueco: así la vista se
// compone mirando el tamaño del hueco, no el de la pantalla entera.
//
// El recorte y el desplazamiento van en dos <g> anidados a propósito: en
// SVG el clip-path se evalúa en el espacio de usuario que YA incluye el
// transform del propio elemento, así que ponerlos juntos desplazaría
// también el recorte y la vista saldría corrida media ventana.
function ventana(x, y, ancho, alto, contenido, { marco = COLOR.blanco } = {}) {
  return `<g>
    <rect x="${x - 14}" y="${y - 14}" width="${ancho + 28}" height="${alto + 28}" rx="26" fill="${marco}" ${trazo(7)}/>
    <clipPath id="recorteVentana${Math.round(x)}">
      <rect x="${x}" y="${y}" width="${ancho}" height="${alto}" rx="14"/>
    </clipPath>
    <g clip-path="url(#recorteVentana${Math.round(x)})"><g transform="translate(${x} ${y})">${contenido}</g></g>
    <rect x="${x}" y="${y}" width="${ancho}" height="${alto}" rx="14" fill="none" ${trazo(7)}/>
    <line x1="${x + ancho / 2}" y1="${y}" x2="${x + ancho / 2}" y2="${y + alto}" stroke="${marco}" stroke-width="16"/>
    <line x1="${x}" y1="${y + alto / 2}" x2="${x + ancho}" y2="${y + alto / 2}" stroke="${marco}" stroke-width="16"/>
    <line x1="${x + ancho / 2}" y1="${y}" x2="${x + ancho / 2}" y2="${y + alto}" stroke="${COLOR.contorno}" stroke-width="4" opacity="0.5"/>
    <line x1="${x}" y1="${y + alto / 2}" x2="${x + ancho}" y2="${y + alto / 2}" stroke="${COLOR.contorno}" stroke-width="4" opacity="0.5"/>
  </g>`;
}

// --- 1. Portada -----------------------------------------------------------

// Pantalla de inicio. Deja libre la franja central alta (el logo, y < 360) y
// la mitad inferior central, donde se para Max con el botón de jugar debajo.
export function fondoPortada() {
  const defs = `
    ${degradadoVertical('gCielo', [[0, '#2E8CE0'], [0.45, COLOR.cieloMedio], [1, COLOR.cieloBajo]])}
    ${degradadoVertical('gPasto', [[0, COLOR.pastoClaro], [1, COLOR.pastoOscuro]])}
    ${degradadoRadial('gResplandor', [[0, '#FFF6CC'], [1, '#FFF6CC00']], { cx: 0.5, cy: 0.42, r: 0.5 })}`;

  const cuerpo = `
    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gCielo)"/>
    ${sol(240, 190, 104)}
    ${nube(430, 230, 1.15, 0.95)}
    ${nube(1180, 170, 0.95, 0.9)}
    ${nube(1680, 310, 1.3, 0.85)}
    ${nube(860, 350, 0.7, 0.6)}

    <!-- montañas lejanas: una sola capa clara, para que el cielo tenga fondo -->
    ${colina(260, 700, 900, 300, COLOR.montanaLejos)}
    ${colina(900, 700, 1100, 360, COLOR.montanaLejos)}
    ${colina(1660, 700, 950, 290, COLOR.montanaLejos)}
    ${colina(620, 720, 1000, 230, COLOR.montanaCerca)}
    ${colina(1480, 720, 1200, 265, COLOR.montanaCerca)}

    <!-- pasto: el suelo real de la escena -->
    <path d="M0 700 Q480 640 960 672 Q1440 704 1920 648 L1920 ${ALTO} L0 ${ALTO} Z" fill="url(#gPasto)"/>
    <path d="M0 700 Q480 640 960 672 Q1440 704 1920 648" fill="none" stroke="${COLOR.verdeOscuro}" stroke-width="8" opacity="0.5"/>

    <!-- camino que entra hacia el centro: lleva la mirada hasta Max -->
    <path d="M820 690 L1110 690 L1420 ${ALTO} L520 ${ALTO} Z" fill="${COLOR.tierra}" opacity="0.92"/>
    <path d="M820 690 L1110 690 L1420 ${ALTO} L520 ${ALTO} Z" fill="none" stroke="${COLOR.tierraOscura}" stroke-width="7"/>
    <ellipse cx="800" cy="900" rx="52" ry="18" fill="${COLOR.tierraOscura}" opacity="0.35"/>
    <ellipse cx="1140" cy="1010" rx="68" ry="22" fill="${COLOR.tierraOscura}" opacity="0.3"/>

    <!-- árboles a los lados: enmarcan sin tapar el centro -->
    ${arbol(150, 880, 420)}
    ${arbol(395, 800, 300)}
    ${arbol(1790, 900, 450)}
    ${arbol(1560, 795, 290)}
    ${arbusto(560, 790, 200)}
    ${arbusto(1340, 800, 230)}
    ${flor(660, 860, COLOR.amarillo, 1.3)}
    ${flor(735, 930, COLOR.rosa, 1.5)}
    ${flor(1255, 880, COLOR.blanco, 1.3)}
    ${flor(1330, 960, COLOR.amarillo, 1.6)}

    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gResplandor)" opacity="0.5"/>
    ${vineta(ANCHO, ALTO, 0.26)}`;

  return svg(ANCHO, ALTO, defs, cuerpo);
}

// --- 2. Parque (intro y diálogo) -----------------------------------------

// Max está a la derecha (x ≈ 1300) y el globo a la izquierda, así que el
// lado izquierdo se deja tranquilo y el detalle se reparte por el fondo.
export function fondoParque() {
  const defs = `
    ${degradadoVertical('gCielo', [[0, '#49A8EE'], [0.5, COLOR.cieloMedio], [1, '#DDF3FF']])}
    ${degradadoVertical('gPasto', [[0, COLOR.pastoClaro], [1, COLOR.pastoOscuro]])}`;

  const cuerpo = `
    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gCielo)"/>
    ${sol(1640, 170, 86)}
    ${nube(300, 190, 1.1, 0.95)}
    ${nube(980, 150, 0.85, 0.85)}
    ${nube(1420, 290, 1.05, 0.7)}

    ${colina(420, 760, 1200, 300, COLOR.montanaLejos)}
    ${colina(1380, 770, 1300, 340, COLOR.montanaLejos)}
    ${colina(960, 790, 1500, 210, COLOR.montanaCerca)}

    <path d="M0 770 Q640 730 1280 762 Q1600 778 1920 744 L1920 ${ALTO} L0 ${ALTO} Z" fill="url(#gPasto)"/>
    <path d="M0 770 Q640 730 1280 762 Q1600 778 1920 744" fill="none" stroke="${COLOR.verdeOscuro}" stroke-width="8" opacity="0.45"/>

    <!-- vallita de parque al fondo, a media altura: da escala al terreno -->
    <g opacity="0.9">
      ${[0, 1, 2, 3, 4, 5, 6]
        .map((i) => `<rect x="${120 + i * 96}" y="672" width="22" height="104" rx="11" fill="${COLOR.crema}" ${trazo(5)}/>`)
        .join('')}
      <rect x="110" y="700" width="690" height="18" rx="9" fill="${COLOR.crema}" ${trazo(5)}/>
    </g>

    ${arbol(230, 900, 430)}
    ${arbol(520, 830, 280)}
    ${arbusto(760, 820, 210)}
    ${arbusto(1780, 870, 260)}
    ${flor(900, 880, COLOR.amarillo, 1.4)}
    ${flor(1000, 960, COLOR.rosa, 1.6)}
    ${flor(1680, 930, COLOR.blanco, 1.4)}

    ${vineta(ANCHO, ALTO, 0.22)}`;

  return svg(ANCHO, ALTO, defs, cuerpo);
}

// --- 3. Sala de entrenamiento (etapa de músculos) -------------------------

// Max va en x ≈ 820 (alto 918, cabeza en y ≈ 124) y la rejilla de 16 botones
// ocupa x > 1100. El detalle se concentra por tanto a la izquierda y en la
// franja alta del centro, que es lo que queda a la vista.
export function fondoMusculos() {
  // En coordenadas locales de la ventana (360 × 300).
  const vistaVentana = `
    <rect x="0" y="0" width="360" height="300" fill="#9FD9F7"/>
    <circle cx="86" cy="76" r="40" fill="${COLOR.sol}"/>
    ${nube(250, 74, 0.5, 0.95)}
    ${colina(100, 300, 320, 130, COLOR.pastoClaro)}
    ${colina(280, 300, 300, 100, COLOR.pasto)}
    ${arbol(300, 300, 110)}`;

  const defs = `
    ${degradadoVertical('gPared', [[0, '#FFE9C9'], [0.62, COLOR.paredCalida], [1, COLOR.paredCalidaBaja]])}
    ${degradadoVertical('gSuelo', [[0, COLOR.maderaClara], [1, COLOR.maderaOscura]])}
    ${degradadoRadial('gLuzSala', [[0, '#FFFBEA'], [1, '#FFFBEA00']], { cx: 0.42, cy: 0.3, r: 0.55 })}`;

  const cuerpo = `
    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gPared)"/>
    ${sueloTablas(742, { fugaX: 860 })}
    <!-- zócalo: la línea que separa pared y piso, y que fija el horizonte -->
    <rect x="0" y="716" width="${ANCHO}" height="32" fill="${COLOR.crema}" ${trazo(6)}/>

    ${ventana(1290, 150, 360, 300, vistaVentana)}

    <!-- Guirnalda de banderines en lo alto de la pared.
         Aquí no va un cartel: toda la pared izquierda de esta etapa está
         tapada por la ficha de turno (y 104-272) y el globo de Max
         (y 300-742), y lo que se dibujara detrás asomaría a medias por los
         bordes. La guirnalda cruza por encima de los dos, a la altura en
         que solo compite con la cabeza de Max. -->
    <g opacity="0.95">
      <path d="M470 150 Q1090 236 1700 150" fill="none" stroke="${COLOR.maderaOscura}" stroke-width="5"/>
      ${Array.from({ length: 11 }, (_, i) => {
        const t = i / 10;
        const x = 470 + t * 1230;
        const y = 150 + Math.sin(t * Math.PI) * 76;
        const colores = [COLOR.rojo, COLOR.amarillo, COLOR.verde, COLOR.azul];
        return `<path d="M${x - 22} ${y} L${x + 22} ${y} L${x} ${y + 58} Z" fill="${colores[i % 4]}" ${trazo(5)}/>`;
      }).join('')}
    </g>

    <!-- espaldera de madera al fondo derecho: profundidad sin ruido -->
    <g opacity="0.85">
      <rect x="1724" y="200" width="150" height="516" rx="14" fill="${COLOR.maderaClara}" ${trazo(6)}/>
      ${[0, 1, 2, 3, 4, 5, 6]
        .map((i) => `<rect x="1712" y="${236 + i * 68}" width="174" height="20" rx="10" fill="${COLOR.madera}" ${trazo(5)}/>`)
        .join('')}
    </g>

    <!-- dos pesas de juguete apoyadas en el piso, a la izquierda de Max -->
    <g>
      ${sombraContacto(360, 848, 120, 26, 0.3)}
      <rect x="282" y="806" width="156" height="24" rx="12" fill="${COLOR.contornoSuave}" ${trazo(5)}/>
      <rect x="250" y="776" width="48" height="84" rx="16" fill="${COLOR.rojo}" ${trazo(6)}/>
      <rect x="422" y="776" width="48" height="84" rx="16" fill="${COLOR.rojo}" ${trazo(6)}/>
    </g>
    <g>
      ${sombraContacto(1640, 892, 128, 28, 0.3)}
      <rect x="1556" y="846" width="168" height="26" rx="13" fill="${COLOR.contornoSuave}" ${trazo(5)}/>
      <rect x="1520" y="812" width="52" height="92" rx="18" fill="${COLOR.azul}" ${trazo(6)}/>
      <rect x="1708" y="812" width="52" height="92" rx="18" fill="${COLOR.azul}" ${trazo(6)}/>
    </g>

    <!-- tapete: Max se para encima, así que no flota sobre la madera -->
    <g>
      <ellipse cx="840" cy="1012" rx="430" ry="96" fill="${COLOR.verde}" opacity="0.5"/>
      <ellipse cx="840" cy="1012" rx="430" ry="96" fill="none" stroke="${COLOR.verdeOscuro}" stroke-width="7" opacity="0.6"/>
      <ellipse cx="840" cy="1012" rx="320" ry="68" fill="none" stroke="${COLOR.crema}" stroke-width="6" opacity="0.5"/>
    </g>

    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gLuzSala)" opacity="0.6"/>
    ${vineta(ANCHO, ALTO, 0.3)}`;

  return svg(ANCHO, ALTO, defs, cuerpo);
}

// --- 4. Pista del circuito ------------------------------------------------

// Se dibuja a partir de las MISMAS constantes de perspectiva que usa
// src/app/Perspectiva.js para colocar los obstáculos (punto de fuga, línea
// de horizonte y línea de suelo). Si alguien mueve el punto de fuga en los
// datos, el fondo se regenera y sigue cuadrando: no hay dos verdades.
export function fondoCircuito({ fugaX, horizonteY, sueloY, anchoPistaPx, carrilCercaPx }) {
  const bordeIzquierdo = fugaX + (carrilCercaPx - anchoPistaPx / 2);
  const bordeDerecho = fugaX + (carrilCercaPx + anchoPistaPx / 2);
  // Prolongación de los bordes hasta el borde inferior de la pantalla: la
  // pista no puede "acabarse" a los pies de Max.
  const prolongacion = (ALTO - horizonteY) / (sueloY - horizonteY);
  const izqAbajo = fugaX + (bordeIzquierdo - fugaX) * prolongacion;
  const derAbajo = fugaX + (bordeDerecho - fugaX) * prolongacion;

  const carriles = [-0.3, -0.1, 0.1, 0.3]
    .map((t) => {
      const cerca = fugaX + (carrilCercaPx + t * anchoPistaPx);
      const abajo = fugaX + (cerca - fugaX) * prolongacion;
      return `<line x1="${fugaX}" y1="${horizonteY}" x2="${abajo}" y2="${ALTO}" stroke="${COLOR.crema}" stroke-width="6" opacity="0.4"/>`;
    })
    .join('');

  // Líneas transversales cada vez más juntas hacia el fondo: es lo que hace
  // que la velocidad se lea cuando algo se acerca.
  const transversales = [0.12, 0.26, 0.44, 0.66, 0.92]
    .map((p) => {
      const escala = 0.08 + 0.92 * p;
      const y = horizonteY + (sueloY - horizonteY) * escala;
      const mitad = (anchoPistaPx / 2) * escala;
      const centro = fugaX + (carrilCercaPx * p) * escala;
      return `<rect x="${centro - mitad}" y="${y - 4 * escala - 2}" width="${mitad * 2}" height="${Math.max(3, 10 * escala)}" fill="${COLOR.crema}" opacity="0.22"/>`;
    })
    .join('');

  const defs = `
    ${degradadoVertical('gCielo', [[0, '#2C7FD6'], [0.62, '#79C4F2'], [1, '#C9E9FA']])}
    ${degradadoVertical('gPista', [[0, '#D9774A'], [1, '#B4512C']])}
    ${degradadoVertical('gCesped', [[0, COLOR.pasto], [1, COLOR.verdeOscuro]])}`;

  const cuerpo = `
    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gCielo)"/>
    ${sol(330, 180, 88)}
    ${nube(620, 210, 1.0, 0.9)}
    ${nube(1180, 150, 0.8, 0.8)}
    ${nube(1760, 260, 1.1, 0.7)}

    ${colina(300, horizonteY + 6, 1100, 230, COLOR.montanaLejos)}
    ${colina(1150, horizonteY + 6, 1300, 270, COLOR.montanaLejos)}
    ${colina(1800, horizonteY + 6, 900, 200, COLOR.montanaCerca)}

    <!-- césped: todo el terreno, y encima va la pista -->
    <rect x="0" y="${horizonteY}" width="${ANCHO}" height="${ALTO - horizonteY}" fill="url(#gCesped)"/>
    <line x1="0" y1="${horizonteY}" x2="${ANCHO}" y2="${horizonteY}" stroke="${COLOR.verdeOscuro}" stroke-width="7" opacity="0.6"/>

    <!-- la pista, con los mismos bordes que calcula Perspectiva.js -->
    <path d="M${fugaX} ${horizonteY} L${derAbajo} ${ALTO} L${izqAbajo} ${ALTO} Z" fill="url(#gPista)"/>
    <path d="M${fugaX} ${horizonteY} L${derAbajo} ${ALTO} L${izqAbajo} ${ALTO} Z" fill="none" stroke="${COLOR.crema}" stroke-width="8" opacity="0.55"/>
    ${transversales}
    ${carriles}

    <!-- fila de árboles detrás del horizonte: profundidad al fondo -->
    ${arbol(140, horizonteY + 18, 210)}
    ${arbol(330, horizonteY + 14, 160)}
    ${arbol(520, horizonteY + 10, 130)}
    ${arbol(1700, horizonteY + 20, 220)}
    ${arbol(1860, horizonteY + 16, 170)}
    ${arbusto(760, horizonteY + 12, 120)}
    ${arbusto(1540, horizonteY + 14, 140)}

    <!-- banderines sobre el horizonte: fiesta sin parpadeos -->
    <g opacity="0.95">
      <path d="M60 ${horizonteY - 150} Q480 ${horizonteY - 96} 900 ${horizonteY - 150}" fill="none" stroke="${COLOR.crema}" stroke-width="5"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7]
        .map((i) => {
          const t = i / 7;
          const x = 60 + t * 840;
          const y = horizonteY - 150 + Math.sin(t * Math.PI) * 54;
          const colores = [COLOR.rojo, COLOR.amarillo, COLOR.verde, COLOR.azulClaro];
          return `<path d="M${x - 17} ${y} L${x + 17} ${y} L${x} ${y + 44} Z" fill="${colores[i % 4]}" ${trazo(4)}/>`;
        })
        .join('')}
    </g>

    ${vineta(ANCHO, ALTO, 0.26)}`;

  return svg(ANCHO, ALTO, defs, cuerpo);
}

// --- 5. Cocina (alimentación) --------------------------------------------

// Max va a la izquierda (x ≈ 330, alto 653) y el panel de alimentos ocupa
// x > 1100, así que el detalle se reparte por el centro y la franja alta.
export function fondoCocina() {
  // En coordenadas locales de la ventana (400 × 320).
  const vistaVentana = `
    <rect x="0" y="0" width="400" height="320" fill="#A6E0F7"/>
    <circle cx="312" cy="78" r="42" fill="${COLOR.sol}"/>
    ${nube(130, 86, 0.52, 0.95)}
    ${colina(120, 320, 340, 140, COLOR.pastoClaro)}
    ${colina(330, 320, 300, 110, COLOR.pasto)}
    ${arbol(70, 320, 120)}`;

  const defs = `
    ${degradadoVertical('gPared', [[0, '#FFF2DC'], [0.6, '#FBE3C2'], [1, '#EDCB9F']])}
    ${degradadoVertical('gSuelo', [[0, '#E6C9A3'], [1, '#B98D5E']])}
    ${degradadoVertical('gMueble', [[0, '#5FB3F2'], [1, '#2F6FED']])}
    ${degradadoRadial('gLuzCocina', [[0, '#FFFBEA'], [1, '#FFFBEA00']], { cx: 0.46, cy: 0.26, r: 0.6 })}`;

  const cuerpo = `
    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gPared)"/>

    <!-- azulejos de la mitad alta: trama fina que no compite con la comida -->
    <g opacity="0.5">
      ${Array.from({ length: 13 }, (_, i) => `<line x1="0" y1="${120 + i * 48}" x2="${ANCHO}" y2="${120 + i * 48}" stroke="${COLOR.blanco}" stroke-width="3"/>`).join('')}
      ${Array.from({ length: 21 }, (_, i) => `<line x1="${i * 96}" y1="120" x2="${i * 96}" y2="700" stroke="${COLOR.blanco}" stroke-width="3"/>`).join('')}
    </g>

    ${sueloTablas(700, { fugaX: 700 })}
    <rect x="0" y="676" width="${ANCHO}" height="30" fill="${COLOR.crema}" ${trazo(6)}/>

    ${ventana(760, 150, 400, 320, vistaVentana)}

    <!-- alacena con frascos, a la derecha pero por encima del panel -->
    <g>
      <rect x="1320" y="150" width="440" height="200" rx="18" fill="${COLOR.maderaClara}" ${trazo(7)}/>
      <rect x="1320" y="310" width="440" height="24" rx="12" fill="${COLOR.madera}" ${trazo(5)}/>
      ${[0, 1, 2, 3]
        .map((i) => {
          const colores = [COLOR.rojo, COLOR.verde, COLOR.amarillo, COLOR.morado];
          const x = 1372 + i * 102;
          return `<g><rect x="${x}" y="${208}" width="62" height="100" rx="12" fill="${colores[i]}" ${trazo(6)}/>
                  <rect x="${x - 6}" y="${192}" width="74" height="24" rx="10" fill="${COLOR.crema}" ${trazo(5)}/></g>`;
        })
        .join('')}
    </g>

    <!-- encimera baja a la izquierda: apoya la escena y tapa el zócalo -->
    <g>
      ${sombraContacto(250, 940, 300, 42, 0.26)}
      <rect x="40" y="690" width="420" height="250" rx="22" fill="url(#gMueble)" ${trazo(7)}/>
      <rect x="24" y="664" width="452" height="42" rx="18" fill="${COLOR.crema}" ${trazo(6)}/>
      <line x1="250" y1="706" x2="250" y2="940" stroke="${COLOR.azulOscuro}" stroke-width="5" opacity="0.6"/>
      <circle cx="214" cy="760" r="11" fill="${COLOR.crema}"/>
      <circle cx="286" cy="760" r="11" fill="${COLOR.crema}"/>
    </g>

    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gLuzCocina)" opacity="0.55"/>
    ${vineta(ANCHO, ALTO, 0.28)}`;

  return svg(ANCHO, ALTO, defs, cuerpo);
}

// --- 6. Rincón del agua (hidratación) ------------------------------------

// Max va en x ≈ 800 y los vasos en fila a su derecha (x > 1150, y ≈ 620).
// La mesa donde se apoyan los vasos forma parte del fondo.
export function fondoHidratacion() {
  // En coordenadas locales de la ventana (380 × 300).
  const vistaVentana = `
    <rect x="0" y="0" width="380" height="300" fill="#AEE6FA"/>
    <circle cx="300" cy="72" r="40" fill="${COLOR.sol}"/>
    ${nube(120, 80, 0.5, 0.95)}
    ${colina(110, 300, 320, 130, COLOR.pastoClaro)}
    ${colina(300, 300, 300, 105, COLOR.pasto)}
    ${arbol(60, 300, 108)}`;

  const defs = `
    ${degradadoVertical('gPared', [[0, '#E6F6FF'], [0.6, '#C9E9FB'], [1, '#A7D6F0']])}
    ${degradadoVertical('gSuelo', [[0, '#9FC8DF'], [1, '#6FA3C2']])}
    ${degradadoVertical('gMesa', [[0, COLOR.maderaClara], [1, COLOR.maderaOscura]])}
    ${degradadoRadial('gLuzAgua', [[0, '#FFFFFF'], [1, '#FFFFFF00']], { cx: 0.6, cy: 0.24, r: 0.6 })}`;

  const cuerpo = `
    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gPared)"/>
    ${sueloTablas(760, { fugaX: 980, color: '#9FC8DF', oscuro: '#6FA3C2', juntas: 11 })}
    <rect x="0" y="736" width="${ANCHO}" height="30" fill="${COLOR.crema}" ${trazo(6)}/>

    ${ventana(180, 160, 380, 300, vistaVentana)}

    <!-- gotas decorativas en la pared: el tema de la etapa, sin texto -->
    <g opacity="0.45">
      ${[[1480, 190, 1.5], [1640, 300, 1.1], [1360, 330, 0.9], [1760, 190, 0.8]]
        .map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})"
              d="M0 -40 C22 -12 34 6 34 22 A34 34 0 0 1 -34 22 C-34 6 -22 -12 0 -40 Z"
              fill="${COLOR.agua}" ${trazo(5, COLOR.aguaOscura)}/>`)
        .join('')}
    </g>

    <!-- mesa donde se apoyan los vasos: la fila cae sobre y ≈ 620-760 -->
    <g>
      ${sombraContacto(1500, 1016, 420, 54, 0.28)}
      <rect x="1086" y="742" width="830" height="36" rx="18" fill="url(#gMesa)" ${trazo(7)}/>
      <rect x="1140" y="778" width="40" height="230" rx="16" fill="${COLOR.maderaOscura}" ${trazo(6)}/>
      <rect x="1822" y="778" width="40" height="230" rx="16" fill="${COLOR.maderaOscura}" ${trazo(6)}/>
      <rect x="1086" y="742" width="830" height="14" rx="7" fill="${COLOR.crema}" opacity="0.45"/>
    </g>

    <!-- jarra de agua sobre la mesa, a la derecha del todo -->
    <g>
      ${sombraContacto(1800, 744, 70, 16, 0.22)}
      <path d="M1746 560 q-14 0 -14 16 l0 150 q0 18 20 18 l78 0 q20 0 20 -18 l0 -150 q0 -16 -14 -16 Z"
            fill="${COLOR.cristal}" opacity="0.92" ${trazo(6)}/>
      <path d="M1736 630 l0 90 q0 18 20 18 l78 0 q20 0 20 -18 l0 -90 Z" fill="${COLOR.agua}" opacity="0.85"/>
      <path d="M1850 600 q40 10 40 44 q0 34 -40 44" fill="none" ${trazo(7)}/>
    </g>

    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gLuzAgua)" opacity="0.5"/>
    ${vineta(ANCHO, ALTO, 0.26)}`;

  return svg(ANCHO, ALTO, defs, cuerpo);
}

// --- 7. Cuarto de Max (descanso) -----------------------------------------

// El hallazgo 9 del encargo: la cama estaba pegada al borde inferior y el
// cuarto era un rectángulo plano. Ahora el cuarto tiene pared de fondo,
// ventana con luna, suelo en perspectiva, alfombra, mesa de noche con
// lámpara y estantería; la cama es una pieza aparte (`cama.png`) que la
// escena coloca a media altura, para que Max se acueste dentro del cuarto y
// no sobre el borde de la pantalla.
export function fondoCuarto() {
  // En coordenadas locales de la ventana (420 × 330).
  const vistaVentana = `
    <rect x="0" y="0" width="420" height="330" fill="#16224A"/>
    ${estrellas(42, { ancho: 420, alto: 250, semilla: 31 })}
    ${luna(300, 92, 48)}
    ${colina(100, 330, 340, 110, '#22305e')}
    ${colina(330, 330, 300, 140, '#1a2650')}`;

  const defs = `
    ${degradadoVertical('gPared', [[0, '#4E5F92'], [0.55, '#3C4C77'], [1, '#2E3A5E']])}
    ${degradadoVertical('gSuelo', [[0, '#6B4F8A'], [1, '#3E2D55']])}
    ${degradadoRadial('gLampara', [[0, '#FFE9A8'], [1, '#FFE9A800']], { cx: 0.5, cy: 0.5, r: 0.5 })}`;

  const cuerpo = `
    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gPared)"/>
    ${sueloTablas(690, { fugaX: 940, color: '#6B4F8A', oscuro: '#3E2D55', juntas: 12 })}
    <rect x="0" y="664" width="${ANCHO}" height="30" fill="#2A3350" ${trazo(6, '#1b2338')}/>

    ${ventana(1310, 130, 420, 330, vistaVentana, { marco: '#D9E4F5' })}

    <!-- guirnalda de estrellas sobre la pared izquierda -->
    <g opacity="0.9">
      <path d="M90 180 Q330 260 570 176" fill="none" stroke="#8FA4D6" stroke-width="5"/>
      ${[0, 1, 2, 3, 4, 5]
        .map((i) => {
          const t = i / 5;
          const x = 90 + t * 480;
          const y = 180 + Math.sin(t * Math.PI) * 68;
          return `<g transform="translate(${x} ${y})">
            <circle cx="0" cy="0" r="26" fill="${COLOR.amarillo}" opacity="0.28" filter="url(#desenfoqueCorto)"/>
            <path d="M0 -16 L5 -5 L17 -4 L8 4 L11 16 L0 9 L-11 16 L-8 4 L-17 -4 L-5 -5 Z" fill="${COLOR.amarillo}"/>
          </g>`;
        })
        .join('')}
    </g>

    <!-- estantería con juguetes, a la izquierda y por encima del globo -->
    <g>
      <rect x="150" y="330" width="330" height="22" rx="11" fill="${COLOR.maderaClara}" ${trazo(6)}/>
      <circle cx="222" cy="296" r="34" fill="${COLOR.rojo}" ${trazo(6)}/>
      <rect x="282" y="268" width="56" height="62" rx="10" fill="${COLOR.verde}" ${trazo(6)}/>
      <path d="M382 330 L412 262 L442 330 Z" fill="${COLOR.amarillo}" ${trazo(6)}/>
    </g>

    <!-- alfombra ovalada: el suelo deja de ser una rampa vacía -->
    <g>
      <ellipse cx="960" cy="986" rx="560" ry="112" fill="#7E5FA6" opacity="0.75"/>
      <ellipse cx="960" cy="986" rx="560" ry="112" fill="none" stroke="#9D7FC4" stroke-width="8"/>
      <ellipse cx="960" cy="986" rx="420" ry="80" fill="none" stroke="#C7AEE4" stroke-width="7" opacity="0.6"/>
      <ellipse cx="960" cy="986" rx="270" ry="48" fill="none" stroke="#9D7FC4" stroke-width="6" opacity="0.6"/>
    </g>

    <!-- mesa de noche con lámpara encendida: la única fuente de luz cálida -->
    <g>
      ${sombraContacto(1560, 1004, 160, 32, 0.34)}
      <rect x="1430" y="736" width="268" height="44" rx="16" fill="${COLOR.maderaClara}" ${trazo(7)}/>
      <rect x="1452" y="780" width="224" height="210" rx="16" fill="${COLOR.madera}" ${trazo(7)}/>
      <rect x="1478" y="818" width="172" height="58" rx="12" fill="${COLOR.maderaOscura}" ${trazo(5)}/>
      <rect x="1478" y="896" width="172" height="58" rx="12" fill="${COLOR.maderaOscura}" ${trazo(5)}/>
      <circle cx="1920" cy="0" r="0" fill="none"/>
      <circle cx="1564" cy="640" r="190" fill="url(#gLampara)" opacity="0.75"/>
      <rect x="1550" y="676" width="28" height="64" rx="12" fill="${COLOR.maderaOscura}" ${trazo(5)}/>
      <path d="M1498 676 L1518 600 L1610 600 L1630 676 Z" fill="${COLOR.amarillo}" ${trazo(7)}/>
    </g>

    ${vineta(ANCHO, ALTO, 0.42)}`;

  return svg(ANCHO, ALTO, defs, cuerpo);
}

// --- 8. Fiesta final ------------------------------------------------------

// Max va en x ≈ 810 (alto 820) y el mural de 15 tarjetas ocupa x > 1050.
export function fondoFinal() {
  const defs = `
    ${degradadoVertical('gCielo', [[0, '#1F3C86'], [0.5, '#3F6FD0'], [1, '#86B9F2']])}
    ${degradadoVertical('gEscenario', [[0, '#C06A2F'], [1, '#8A4720']])}
    ${degradadoRadial('gFoco', [[0, '#FFF4C9'], [1, '#FFF4C900']], { cx: 0.42, cy: 0.3, r: 0.55 })}`;

  const confeti = Array.from({ length: 46 }, (_, i) => {
    const colores = [COLOR.rojo, COLOR.amarillo, COLOR.verde, COLOR.azulClaro, COLOR.rosa, COLOR.morado];
    const x = (i * 211) % ANCHO;
    const y = (i * 137) % 700;
    const giro = (i * 47) % 360;
    return `<rect x="${x}" y="${y}" width="18" height="28" rx="6" transform="rotate(${giro} ${x + 9} ${y + 14})"
             fill="${colores[i % colores.length]}" opacity="0.85"/>`;
  }).join('');

  const cuerpo = `
    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gCielo)"/>
    ${estrellas(70, { ancho: ANCHO, alto: 620, semilla: 11 })}

    <!-- dos focos abiertos desde arriba: la escena es una fiesta -->
    <path d="M520 0 L300 760 L760 760 Z" fill="#FFF3C4" opacity="0.14"/>
    <path d="M1380 0 L1140 760 L1620 760 Z" fill="#FFF3C4" opacity="0.12"/>

    <!-- guirnaldas de banderines -->
    ${[0, 1]
      .map((fila) => {
        const yBase = 120 + fila * 96;
        const cuerda = `<path d="M-20 ${yBase} Q480 ${yBase + 90} 960 ${yBase} Q1440 ${yBase - 90} 1940 ${yBase}" fill="none" stroke="${COLOR.crema}" stroke-width="5" opacity="0.8"/>`;
        const banderas = Array.from({ length: 16 }, (_, i) => {
          const t = i / 15;
          const x = -20 + t * 1960;
          const y = yBase + Math.sin(t * Math.PI * 2) * 86 * (fila === 0 ? 1 : -1);
          const colores = [COLOR.rojo, COLOR.amarillo, COLOR.verde, COLOR.azulClaro, COLOR.rosa];
          return `<path d="M${x - 20} ${y} L${x + 20} ${y} L${x} ${y + 52} Z" fill="${colores[i % colores.length]}" ${trazo(4)}/>`;
        }).join('');
        return cuerda + banderas;
      })
      .join('')}

    ${confeti}

    <!-- tarima: Max se sube a ella, y el mural queda detrás a la derecha -->
    <rect x="0" y="760" width="${ANCHO}" height="${ALTO - 760}" fill="url(#gEscenario)"/>
    <rect x="0" y="748" width="${ANCHO}" height="34" rx="16" fill="${COLOR.amarillo}" ${trazo(7)}/>
    ${Array.from({ length: 15 }, (_, i) => `<line x1="${i * 128 + 64}" y1="782" x2="${i * 128 + 64}" y2="${ALTO}" stroke="#6F3718" stroke-width="5" opacity="0.5"/>`).join('')}

    <rect width="${ANCHO}" height="${ALTO}" fill="url(#gFoco)" opacity="0.5"/>
    ${vineta(ANCHO, ALTO, 0.3)}`;

  return svg(ANCHO, ALTO, defs, cuerpo);
}
