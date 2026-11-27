import Phaser from 'phaser';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const ESTILO = {
  fondo: 0x141a26,
  fondoAlfa: 0.94,
  borde: 0xffd166,
  radio: 28,
  grosorBorde: 5,
  relleno: 32,
  tamanoTexto: 48,
  interlineado: 12,
  colorTexto: '#ffffff',
  fundidoMs: 220,
  duracionMs: 5600
};

// Globo de diálogo de Max. Texto a 48 px sobre fondo oscuro: contraste muy
// por encima del 4,5:1 exigido (CLAUDE.md, ARQUITECTURA.md §5.2).
//
// En P4 se dibuja con Phaser. Cuando la tarea P5 traiga CapaDom y los
// subtítulos HTML, este componente conservará su API (`decir` / `ocultar`) y
// solo cambiará por dentro.
export default class DialogueBox {
  constructor(escena, { x, y, ancho, alto }, { apuntarA = null } = {}) {
    this.escena = escena;
    this.caja = { x, y, ancho, alto };
    this.temporizador = null;

    this.contenedor = escena.add.container(x, y).setAlpha(0).setVisible(false);

    const fondo = escena.add.graphics();
    fondo.fillStyle(ESTILO.fondo, ESTILO.fondoAlfa);
    fondo.fillRoundedRect(0, 0, ancho, alto, ESTILO.radio);
    fondo.lineStyle(ESTILO.grosorBorde, ESTILO.borde, 1);
    fondo.strokeRoundedRect(0, 0, ancho, alto, ESTILO.radio);

    // Rabito del globo apuntando a Max, para que se entienda quién habla.
    if (apuntarA) {
      const puntaY = Phaser.Math.Clamp(apuntarA.y - y, ESTILO.radio + 40, alto - ESTILO.radio - 40);
      fondo.fillStyle(ESTILO.fondo, ESTILO.fondoAlfa);
      fondo.fillTriangle(ancho - 2, puntaY - 34, ancho - 2, puntaY + 34, ancho + 46, puntaY);
    }

    this.texto = escena.add.text(ESTILO.relleno, ESTILO.relleno, '', {
      fontFamily: FUENTE,
      fontSize: `${ESTILO.tamanoTexto}px`,
      color: ESTILO.colorTexto,
      lineSpacing: ESTILO.interlineado,
      wordWrap: { width: ancho - ESTILO.relleno * 2 }
    });

    this.contenedor.add([fondo, this.texto]);
  }

  decir(texto, { duracionMs = ESTILO.duracionMs } = {}) {
    if (!texto) return;

    this.cancelarTemporizador();
    this.texto.setText(texto);
    // Centrado vertical: las frases de Max ocupan de una a cuatro líneas.
    this.texto.setY(Math.max(ESTILO.relleno, (this.caja.alto - this.texto.height) / 2));

    this.escena.tweens.killTweensOf(this.contenedor);
    this.contenedor.setVisible(true);
    this.escena.tweens.add({
      targets: this.contenedor,
      alpha: 1,
      duration: ESTILO.fundidoMs,
      ease: 'Sine.easeOut'
    });

    if (duracionMs > 0) {
      this.temporizador = this.escena.time.delayedCall(duracionMs, () => this.ocultar());
    }
  }

  ocultar() {
    this.cancelarTemporizador();
    this.escena.tweens.killTweensOf(this.contenedor);
    this.escena.tweens.add({
      targets: this.contenedor,
      alpha: 0,
      duration: ESTILO.fundidoMs,
      ease: 'Sine.easeIn',
      onComplete: () => this.contenedor.setVisible(false)
    });
  }

  setProfundidad(valor) {
    this.contenedor.setDepth(valor);
    return this;
  }

  cancelarTemporizador() {
    if (this.temporizador) {
      this.temporizador.remove(false);
      this.temporizador = null;
    }
  }

  destruir() {
    this.cancelarTemporizador();
    this.escena.tweens.killTweensOf(this.contenedor);
    this.contenedor.destroy();
  }
}
