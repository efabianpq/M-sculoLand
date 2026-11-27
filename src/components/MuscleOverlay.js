import Phaser from 'phaser';
import { aLocal } from '../app/Lienzo.js';
import { rutaDeAsset } from '../app/Manifiesto.js';

// Animación de aparición. Reglas de seguridad visual (CLAUDE.md y
// ARQUITECTURA.md §5.3): un solo pulso de brillo, nunca por debajo de 333 ms,
// y el cambio de luminancia es local a la zona, no de pantalla completa. No
// hay parpadeo: ninguna propiedad va y vuelve más de una vez.
const APARICION = {
  fundidoMs: 240,
  escalaMs: 480,
  escalaInicial: 1.18,
  brilloMs: 280,
  brilloMax: 0.32
};

// Fundido sobrio para `prefers-reduced-motion` (§5.3): sin rebote elástico.
const APARICION_REDUCIDA = { fundidoMs: 200 };

// Resaltado sostenido para el circuito de movimiento (mejora M6): la zona
// que trabaja se mantiene encendida con suavidad mientras dura el reto.
//
// Es un brillo lento a propósito. Un ciclo completo dura 2,6 s (0,38 Hz),
// muy por debajo del límite de 3 destellos por segundo de CLAUDE.md, la
// amplitud es pequeña y el cambio de luminancia es local a un músculo, no de
// pantalla completa (ARQUITECTURA.md §5.3). Con `prefers-reduced-motion` no
// late: se queda en un brillo fijo.
const RESALTADO = {
  fundidoMs: 420,
  alfaPieza: 0.8,
  cicloMs: 2600,
  brilloMin: 0.08,
  brilloMax: 0.26,
  brilloFijo: 0.16
};

// Un overlay muscular sobre el lienzo común (ARQUITECTURA.md §4.1).
//
// El PNG es del tamaño completo del lienzo, así que basta dibujarlo en el
// origen del lienzo para que quede alineado. El truco de la animación es el
// contenedor `grupo`: se coloca en el ancla de la zona y el PNG se desplaza
// -ancla, de modo que escalar el grupo escala la pieza alrededor de su propio
// ancla y, en reposo (escala 1), la alineación es exacta por construcción.
//
// El montaje lo decide MaxCharacter: cada zona se cuelga de la RANURA de su
// pieza del rig (el bíceps del brazo, los abdominales del tronco), no de una
// capa suelta. Por eso el músculo viaja con la extremidad cuando Max flexiona
// o camina, en vez de quedarse flotando sobre el fondo.
export default class MuscleOverlay {
  static precargar(escena, zona) {
    escena.load.image(zona.overlay, rutaDeAsset(zona.overlay));
  }

  // `montaje` = { contenedor, origenCanvas }: el contenedor donde colgarse y
  // el punto del lienzo al que corresponde su origen local.
  constructor(escena, zona, montaje) {
    this.escena = escena;
    this.zona = zona;
    this.activado = false;
    this.tweenResaltado = null;

    const [anclaX, anclaY] = zona.ancla;
    const contenedorPadre = montaje?.contenedor ?? montaje;
    const origenCanvas = montaje?.origenCanvas ?? null;
    const [localX, localY] = origenCanvas
      ? [anclaX - origenCanvas[0], anclaY - origenCanvas[1]]
      : aLocal(zona.ancla);

    this.grupo = escena.add.container(localX, localY);

    this.imagen = escena.add.image(-anclaX, -anclaY, zona.overlay).setOrigin(0, 0);

    // Copia en mezcla aditiva: es el «brillo suave» de la especificación 5.2.
    // Suma luz sobre la propia silueta de la pieza, sin aros ni destellos.
    this.brillo = escena.add
      .image(-anclaX, -anclaY, zona.overlay)
      .setOrigin(0, 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0);

    this.grupo.add([this.imagen, this.brillo]);
    this.grupo.setAlpha(0).setVisible(false);

    contenedorPadre.add(this.grupo);
  }

  // Devuelve false si la zona ya estaba activada: el contador de zonas únicas
  // no debe subir y la escena lo usa para responder «ese ya lo tengo»
  // (ESPECIFICACION.md §5.3).
  activar({ movimientoReducido = false } = {}) {
    if (this.activado) return false;
    this.activado = true;
    this.animarAparicion({ movimientoReducido });
    return true;
  }

  animarAparicion({ movimientoReducido }) {
    const { tweens } = this.escena;
    tweens.killTweensOf(this.grupo);
    tweens.killTweensOf(this.brillo);

    this.grupo.setVisible(true).setAlpha(0);
    this.brillo.setAlpha(0);

    if (movimientoReducido) {
      this.grupo.setScale(1);
      tweens.add({
        targets: this.grupo,
        alpha: 1,
        duration: APARICION_REDUCIDA.fundidoMs,
        ease: 'Sine.easeOut'
      });
      return;
    }

    this.grupo.setScale(APARICION.escalaInicial);

    tweens.add({
      targets: this.grupo,
      alpha: 1,
      duration: APARICION.fundidoMs,
      ease: 'Sine.easeOut'
    });

    tweens.add({
      targets: this.grupo,
      scaleX: 1,
      scaleY: 1,
      duration: APARICION.escalaMs,
      ease: 'Back.easeOut',
      easeParams: [1.6]
    });

    // Un pulso y solo uno: sube y baja una vez, 560 ms en total.
    tweens.add({
      targets: this.brillo,
      alpha: APARICION.brilloMax,
      duration: APARICION.brilloMs,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: 0
    });
  }

  // --- Resaltado sostenido (circuito de movimiento, mejora M6) -------------

  // Enciende la zona con suavidad y la deja latiendo despacio mientras dura
  // el reto. No marca la zona como «activada»: aquí no se está recuperando
  // un músculo, se está señalando el que trabaja.
  resaltar({ movimientoReducido = false } = {}) {
    const { tweens } = this.escena;
    tweens.killTweensOf(this.grupo);
    tweens.killTweensOf(this.brillo);

    this.grupo.setVisible(true).setScale(1);
    tweens.add({
      targets: this.grupo,
      alpha: RESALTADO.alfaPieza,
      duration: movimientoReducido ? APARICION_REDUCIDA.fundidoMs : RESALTADO.fundidoMs,
      ease: 'Sine.easeOut'
    });

    if (movimientoReducido) {
      this.brillo.setAlpha(RESALTADO.brilloFijo);
      return this;
    }

    this.brillo.setAlpha(RESALTADO.brilloMin);
    this.tweenResaltado = tweens.add({
      targets: this.brillo,
      alpha: RESALTADO.brilloMax,
      duration: RESALTADO.cicloMs / 2,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });
    return this;
  }

  // Apaga el resaltado y devuelve la zona a como estaba: puesta si era un
  // músculo ya recuperado, invisible si solo estaba señalada.
  apagarResaltado({ movimientoReducido = false } = {}) {
    const { tweens } = this.escena;
    this.detenerResaltado();
    tweens.killTweensOf(this.grupo);
    tweens.killTweensOf(this.brillo);
    this.brillo.setAlpha(0);

    const destino = this.activado ? 1 : 0;
    tweens.add({
      targets: this.grupo,
      alpha: destino,
      duration: movimientoReducido ? APARICION_REDUCIDA.fundidoMs : RESALTADO.fundidoMs,
      ease: 'Sine.easeIn',
      onComplete: () => this.grupo.setVisible(destino > 0)
    });
    return this;
  }

  detenerResaltado() {
    if (this.tweenResaltado) {
      this.tweenResaltado.remove();
      this.tweenResaltado = null;
    }
    return this;
  }

  // Reinicio del facilitador (ESPECIFICACION.md §5.3): la pieza desaparece sin
  // animación, para que el ensayo vuelva a cero de inmediato.
  reiniciar() {
    this.detenerResaltado();
    this.escena.tweens.killTweensOf(this.grupo);
    this.escena.tweens.killTweensOf(this.brillo);
    this.activado = false;
    this.grupo.setScale(1).setAlpha(0).setVisible(false);
    this.brillo.setAlpha(0);
  }

  // Restaura una zona ya activada (al volver a entrar en la etapa) sin
  // repetir la animación ni el sonido.
  mostrarSinAnimacion() {
    this.detenerResaltado();
    this.escena.tweens.killTweensOf(this.grupo);
    this.escena.tweens.killTweensOf(this.brillo);
    this.activado = true;
    this.grupo.setScale(1).setAlpha(1).setVisible(true);
    this.brillo.setAlpha(0);
  }

  destruir() {
    this.detenerResaltado();
    this.escena.tweens.killTweensOf(this.grupo);
    this.escena.tweens.killTweensOf(this.brillo);
    this.grupo.destroy();
  }
}
