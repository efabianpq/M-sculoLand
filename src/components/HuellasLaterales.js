import { proyectarAvance } from '../app/Perspectiva.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';

const ESTILO = {
  alfaApagada: 0.45,
  alfaEncendida: 1,
  pulsoMs: 420,
  fundidoMs: 260,
  tamanoRotulo: 36,
  colorRotulo: '#ffffff'
};

// Huellas de colores para los pasos laterales (mejora M9).
//
// Son dos pies dibujados en el suelo, uno a cada lado de Max, con el color
// del lado de la PANTALLA al que toca moverse (`ladoPantalla` de
// movementChallenges.js, nunca el `lado` anatómico de muscles.js: §4.2). La
// que toca se enciende; la otra se queda tenue.
//
// Para un niño de 4 años esto hace dos cosas que una flecha no hace: dice
// *dónde* pisar, no solo hacia dónde, y deja la indicación puesta mientras
// dura el reto, así que quien se distrajo puede volver a engancharse sin
// que nadie se lo tenga que repetir.
//
// Van en perspectiva, en el mismo suelo que los obstáculos, para que no
// parezcan pegatinas flotando sobre la pantalla.
export default class HuellasLaterales {
  constructor(escena, { escenario, pasoLateral }) {
    this.escena = escena;
    this.escenario = escenario;
    this.pasoLateral = pasoLateral;
    this.huellas = new Map();

    this.contenedor = escena.add.container(0, 0).setVisible(false);
  }

  // `pasos` son los del reto: [{ ladoPantalla, colorHuella }, …].
  construir(pasos = []) {
    this.limpiar();
    for (const paso of pasos) {
      const signo = paso.ladoPantalla === 'izquierda' ? -1 : 1;
      // A tamaño natural (avance 1), que es la profundidad a la que está Max,
      // y un poco por delante de sus pies.
      const punto = proyectarAvance(1, this.escenario, {
        desvioPx: signo * this.pasoLateral.desplazamientoPx
      });
      const grupo = this.escena.add
        .container(punto.x, punto.y + this.pasoLateral.huellaDesplazamientoY)
        .setAlpha(ESTILO.alfaApagada);
      const color = Number.parseInt(String(paso.colorHuella).replace('#', ''), 16);
      grupo.add(this.dibujarPie(color, punto.escala));
      // La flecha va ENCIMA del pie: debajo se salía de la pantalla, y al
      // lado se le metía a Max entre las piernas.
      grupo.add(
        this.escena.add
          .text(0, -70, paso.ladoPantalla === 'izquierda' ? '◀' : '▶', {
            fontFamily: FUENTE,
            fontSize: `${ESTILO.tamanoRotulo}px`,
            color: ESTILO.colorRotulo
          })
          .setOrigin(0.5, 1)
      );
      this.contenedor.add(grupo);
      this.huellas.set(paso.ladoPantalla, grupo);
    }
    this.contenedor.setVisible(this.huellas.size > 0);
    return this;
  }

  // Un pie visto desde arriba: planta ovalada y cinco deditos. Aplastado en
  // vertical por la perspectiva del suelo.
  dibujarPie(color, escala) {
    const ancho = this.pasoLateral.huellaAnchoPx * escala;
    const alto = ancho * 0.6;
    const g = this.escena.add.graphics();

    g.fillStyle(color, 0.92);
    g.fillEllipse(0, 0, ancho, alto);
    g.fillEllipse(0, -alto * 0.42, ancho * 0.74, alto * 0.5);

    g.fillStyle(color, 1);
    for (let i = 0; i < 5; i += 1) {
      const t = (i / 4 - 0.5) * ancho * 0.62;
      g.fillCircle(t, -alto * 0.72, ancho * 0.07);
    }

    g.lineStyle(Math.max(2, 3 * escala), 0xffffff, 0.8);
    g.strokeEllipse(0, 0, ancho, alto);
    return g;
  }

  // Enciende la huella del lado que toca y apaga la otra. Un solo pulso de
  // escala, nunca un parpadeo (CLAUDE.md, máximo 3 destellos por segundo).
  encender(ladoPantalla, { movimientoReducido = false } = {}) {
    for (const [lado, grupo] of this.huellas) {
      const activa = lado === ladoPantalla;
      this.escena.tweens.killTweensOf(grupo);
      this.escena.tweens.add({
        targets: grupo,
        alpha: activa ? ESTILO.alfaEncendida : ESTILO.alfaApagada,
        duration: ESTILO.fundidoMs,
        ease: 'Sine.easeOut'
      });
      if (activa && !movimientoReducido) {
        grupo.setScale(1);
        this.escena.tweens.add({
          targets: grupo,
          scaleX: 1.12,
          scaleY: 1.12,
          duration: ESTILO.pulsoMs,
          ease: 'Sine.easeInOut',
          yoyo: true,
          repeat: 0
        });
      }
    }
    return this;
  }

  apagarTodas() {
    for (const grupo of this.huellas.values()) {
      this.escena.tweens.killTweensOf(grupo);
      grupo.setAlpha(ESTILO.alfaApagada).setScale(1);
    }
    return this;
  }

  setVisible(visible) {
    this.contenedor.setVisible(visible && this.huellas.size > 0);
    return this;
  }

  setProfundidadDibujo(valor) {
    this.contenedor.setDepth(valor);
    return this;
  }

  limpiar() {
    for (const grupo of this.huellas.values()) {
      this.escena.tweens.killTweensOf(grupo);
      grupo.destroy();
    }
    this.huellas.clear();
    this.contenedor.setVisible(false);
    return this;
  }

  destruir() {
    this.limpiar();
    this.contenedor.destroy();
  }
}
