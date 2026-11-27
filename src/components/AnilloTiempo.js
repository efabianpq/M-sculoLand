import Phaser from 'phaser';

const FUENTE = 'Segoe UI, Arial, sans-serif';

const ESTILO = {
  fondo: 0x141a26,
  fondoAlfa: 0.92,
  pista: 0x39414f,
  movimiento: 0x3ecf6e,
  respiracion: 0x5aa9e6,
  colorRotulo: '#9aa5b1',
  colorNumero: '#ffffff',
  tamanoRotulo: 36,
  tamanoNumero: 96,
  // La respiración va a 0,2 Hz (5 s por ciclo, inhalar y exhalar): es un
  // movimiento de calma, y queda muy por debajo del límite de 3 destellos
  // por segundo de CLAUDE.md porque además no cambia de color ni de brillo,
  // solo de tamaño.
  respiracionMs: 5000,
  respiracionEscala: 1.08
};

// Anillo «tiempo para moverse» (mejora M9).
//
// Hace dos trabajos con la misma forma, y eso es intencionado: los niños
// aprenden una sola cosa —«cuando el anillo se vacía, cambiamos»— y la
// reconocen también en la pausa para respirar.
//
//   · modo 'movimiento': arco que se vacía con el tiempo y los segundos que
//     faltan en el centro. Verde.
//   · modo 'respiracion': arco completo que late despacio, con la palabra
//     «Respiremos» en vez de un número. Azul.
//
// El arco se redibuja cada fotograma desde el progreso que le pasa la
// escena; no tiene reloj propio, así que pausar la escena lo congela sin
// que haya que acordarse de nada (ARQUITECTURA.md §1.3).
export default class AnilloTiempo {
  constructor(escena, { x, y, radio, grosor }, { movimientoReducido = false } = {}) {
    this.escena = escena;
    this.radio = radio;
    this.grosor = grosor;
    // prefers-reduced-motion: el anillo sigue informando, pero no late
    // (ARQUITECTURA.md §5.3).
    this.movimientoReducido = movimientoReducido;
    this.modo = null;
    this.progreso = 0;
    this.tweenRespiracion = null;

    this.contenedor = escena.add.container(x, y).setVisible(false);

    this.cara = escena.add.graphics();
    this.cara.fillStyle(ESTILO.fondo, ESTILO.fondoAlfa);
    this.cara.fillCircle(0, 0, radio + grosor * 0.6);

    this.arco = escena.add.graphics();

    this.rotulo = escena.add
      .text(0, -radio + 34, '', {
        fontFamily: FUENTE,
        fontSize: `${ESTILO.tamanoRotulo}px`,
        color: ESTILO.colorRotulo,
        align: 'center',
        wordWrap: { width: radio * 1.8 }
      })
      .setOrigin(0.5, 0);

    this.numero = escena.add
      .text(0, 16, '', {
        fontFamily: FUENTE,
        fontSize: `${ESTILO.tamanoNumero}px`,
        color: ESTILO.colorNumero,
        align: 'center'
      })
      .setOrigin(0.5);

    this.contenedor.add([this.cara, this.arco, this.rotulo, this.numero]);
  }

  // `progreso` es lo consumido (0 = acaba de empezar, 1 = se agotó).
  mostrarCuentaRegresiva({ progreso, segundos }) {
    this.cambiarModo('movimiento');
    this.progreso = Phaser.Math.Clamp(progreso, 0, 1);
    this.escribir('Tiempo para moverse', String(Math.max(0, segundos)));
    this.dibujar();
  }

  mostrarRespiracion({ segundos }) {
    this.cambiarModo('respiracion');
    this.progreso = 0;
    this.escribir('Respiremos', String(Math.max(0, segundos)));
    this.dibujar();
  }

  // La escena llama en cada fotograma; un setText repinta la textura del
  // texto, así que solo se escribe cuando de verdad cambió.
  escribir(rotulo, numero) {
    if (this.rotulo.text !== rotulo) this.rotulo.setText(rotulo);
    if (this.numero.text !== numero) this.numero.setText(numero);
  }

  setProfundidad(valor) {
    this.contenedor.setDepth(valor);
    return this;
  }

  cambiarModo(modo) {
    if (this.modo === modo) return;
    this.modo = modo;
    this.contenedor.setVisible(true);
    if (modo === 'respiracion') this.iniciarLatido();
    else this.detenerLatido();
  }

  // El latido es de ESCALA, no de brillo: acompaña la respiración sin
  // ninguna variación de luminancia (ARQUITECTURA.md §5.3).
  iniciarLatido() {
    this.detenerLatido();
    if (this.movimientoReducido) return;
    this.tweenRespiracion = this.escena.tweens.add({
      targets: this.contenedor,
      scaleX: ESTILO.respiracionEscala,
      scaleY: ESTILO.respiracionEscala,
      duration: ESTILO.respiracionMs / 2,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });
  }

  detenerLatido() {
    if (this.tweenRespiracion) {
      this.tweenRespiracion.remove();
      this.tweenRespiracion = null;
    }
    this.contenedor.setScale(1);
  }

  dibujar() {
    const g = this.arco;
    const color = this.modo === 'respiracion' ? ESTILO.respiracion : ESTILO.movimiento;
    const restante = 1 - this.progreso;

    g.clear();
    g.lineStyle(this.grosor, ESTILO.pista, 1);
    g.strokeCircle(0, 0, this.radio);

    if (restante <= 0) return;
    g.lineStyle(this.grosor, color, 1);
    g.beginPath();
    g.arc(
      0,
      0,
      this.radio,
      Phaser.Math.DegToRad(-90),
      Phaser.Math.DegToRad(-90 + 360 * restante),
      false
    );
    g.strokePath();
  }

  ocultar() {
    this.detenerLatido();
    this.modo = null;
    this.contenedor.setVisible(false);
  }

  destruir() {
    this.detenerLatido();
    this.contenedor.destroy();
  }
}
