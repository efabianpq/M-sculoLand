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
    // `alto` es el MÍNIMO: si una frase necesita una línea más de la
    // prevista, el globo crece en vez de dejar la última palabra colgando
    // fuera del recuadro. Cuántas líneas ocupa un texto depende de dónde
    // caigan los espacios, no solo de cuántos caracteres tiene, así que
    // fijar el alto de antemano era apostar.
    this.caja = { x, y, ancho, alto };
    this.altoMinimo = alto;
    this.apuntarA = apuntarA;
    this.temporizador = null;

    this.contenedor = escena.add.container(x, y).setAlpha(0).setVisible(false);
    this.fondo = escena.add.graphics();

    this.texto = escena.add.text(ESTILO.relleno, ESTILO.relleno, '', {
      fontFamily: FUENTE,
      fontSize: `${ESTILO.tamanoTexto}px`,
      color: ESTILO.colorTexto,
      lineSpacing: ESTILO.interlineado,
      wordWrap: { width: ancho - ESTILO.relleno * 2 }
    });

    this.contenedor.add([this.fondo, this.texto]);
    this.redibujar();
  }

  // Dibuja el recuadro y el rabito al alto que toque ahora mismo.
  redibujar() {
    const { ancho, alto } = this.caja;
    this.fondo.clear();
    this.fondo.fillStyle(ESTILO.fondo, ESTILO.fondoAlfa);
    this.fondo.fillRoundedRect(0, 0, ancho, alto, ESTILO.radio);
    this.fondo.lineStyle(ESTILO.grosorBorde, ESTILO.borde, 1);
    this.fondo.strokeRoundedRect(0, 0, ancho, alto, ESTILO.radio);
    if (this.apuntarA) this.dibujarRabito(this.fondo, this.apuntarA);
  }

  dibujarRabito(fondo, apuntarA) {
    const { ancho, alto, x, y } = this.caja;
    const LARGO = 46;
    const MEDIA_BASE = 34;
    // Distancia del objetivo a cada lado del globo: el rabito sale por
    // donde Max esté de verdad.
    const fuera = {
      derecha: apuntarA.x - (x + ancho),
      izquierda: x - apuntarA.x,
      abajo: apuntarA.y - (y + alto),
      arriba: y - apuntarA.y
    };
    const lado = Object.entries(fuera).sort((a, b) => b[1] - a[1])[0][0];

    fondo.fillStyle(ESTILO.fondo, ESTILO.fondoAlfa);

    if (lado === 'derecha' || lado === 'izquierda') {
      const puntaY = Phaser.Math.Clamp(apuntarA.y - y, ESTILO.radio + MEDIA_BASE, alto - ESTILO.radio - MEDIA_BASE);
      const borde = lado === 'derecha' ? ancho - 2 : 2;
      const punta = lado === 'derecha' ? ancho + LARGO : -LARGO;
      fondo.fillTriangle(borde, puntaY - MEDIA_BASE, borde, puntaY + MEDIA_BASE, punta, puntaY);
      return;
    }

    const puntaX = Phaser.Math.Clamp(apuntarA.x - x, ESTILO.radio + MEDIA_BASE, ancho - ESTILO.radio - MEDIA_BASE);
    const borde = lado === 'abajo' ? alto - 2 : 2;
    const punta = lado === 'abajo' ? alto + LARGO : -LARGO;
    fondo.fillTriangle(puntaX - MEDIA_BASE, borde, puntaX + MEDIA_BASE, borde, puntaX, punta);
  }

  decir(texto, { duracionMs = ESTILO.duracionMs } = {}) {
    if (!texto) return;

    this.cancelarTemporizador();
    this.texto.setText(texto);
    // El globo se ajusta a la frase: nunca por debajo del alto declarado,
    // y más alto si al texto no le cabe con sus 32 px de relleno.
    this.caja.alto = Math.max(this.altoMinimo, this.texto.height + ESTILO.relleno * 2);
    this.redibujar();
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
