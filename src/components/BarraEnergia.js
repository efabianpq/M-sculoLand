const FUENTE = 'Segoe UI, Arial, sans-serif';

const ESTILO = {
  fondo: 0x141a26,
  fondoAlfa: 0.94,
  borde: 0x39414f,
  relleno: 0x3ecf6e,
  rellenoAlto: 0xffd166,
  marca: 0x39414f,
  marcaLograda: 0xffd166,
  colorRotulo: '#9aa5b1',
  tamanoRotulo: 36,
  grosorBorde: 4,
  subidaMs: 700
};

// Barra de energía del equipo (mejora M9).
//
// La regla que define este componente no es visual, es pedagógica: **solo
// sube**. No existe un método para bajarla, ni un color de «mal», ni un
// número por niño. Es el salón entero el que llena una sola barra, así que
// no hay con quién compararse (ESPECIFICACION.md §6.1: «no penalizar a
// nadie por no realizar un movimiento»; CLAUDE.md: sin mensajes de culpa ni
// comparación).
//
// Las marcas son los retos del circuito: se encienden a medida que el grupo
// los va cerrando, para que el avance se vea sin tener que leer un número.
// El relleno sube con un tween suave —nunca un salto ni un destello— y
// cambia a ámbar al llegar al final, que es la única «celebración» que se
// permite aquí.
export default class BarraEnergia {
  constructor(escena, { x, y, ancho, alto, radio, rotulo }, { marcas = 5, movimientoReducido = false } = {}) {
    this.escena = escena;
    this.caja = { x, y, ancho, alto, radio };
    this.marcas = Math.max(1, marcas);
    this.movimientoReducido = movimientoReducido;
    // `valor` es lo que se ve; `destino` es a dónde va la subida en curso.
    // Hacen falta los dos: la escena llama a `establecer` en CADA fotograma
    // y, sin recordar el destino, cada llamada cancelaba el tween anterior y
    // creaba otro. Phaser procesa los tweens nuevos al principio del
    // fotograma siguiente, así que ninguno llegaba a avanzar nunca y la
    // barra se quedaba clavada en cero mientras la energía subía.
    this.valor = 0;
    this.destino = 0;
    this.marcasLogradas = 0;
    this.tween = null;

    this.rotulo = escena.add
      .text(rotulo.x, rotulo.y, 'Energía del equipo', {
        fontFamily: FUENTE,
        fontSize: `${ESTILO.tamanoRotulo}px`,
        color: ESTILO.colorRotulo
      })
      .setOrigin(0, 0.5);

    this.grafico = escena.add.graphics();
    this.dibujar();
  }

  dibujar() {
    const { x, y, ancho, alto, radio } = this.caja;
    const g = this.grafico;

    g.clear();
    g.fillStyle(ESTILO.fondo, ESTILO.fondoAlfa);
    g.fillRoundedRect(x, y, ancho, alto, radio);

    const anchoRelleno = Math.max(0, Math.min(1, this.valor)) * (ancho - 8);
    if (anchoRelleno > 2) {
      g.fillStyle(this.valor >= 0.999 ? ESTILO.rellenoAlto : ESTILO.relleno, 1);
      g.fillRoundedRect(x + 4, y + 4, anchoRelleno, alto - 8, radio - 4);
    }

    g.lineStyle(ESTILO.grosorBorde, ESTILO.borde, 1);
    g.strokeRoundedRect(x, y, ancho, alto, radio);

    // Una marca por reto, en el borde superior: el grupo ve cuántos tramos
    // ha encendido sin que haya un puntaje.
    for (let i = 1; i <= this.marcas; i += 1) {
      const marcaX = x + (ancho * i) / this.marcas;
      const lograda = i <= this.marcasLogradas;
      g.fillStyle(lograda ? ESTILO.marcaLograda : ESTILO.marca, 1);
      g.fillCircle(marcaX - alto / 2, y + alto / 2, lograda ? 11 : 7);
    }
  }

  // `valor` va de 0 a 1. Si llega un valor menor que el actual se ignora:
  // la barra no puede bajar, y eso es una invariante del componente, no una
  // cortesía de quien lo llama.
  establecer(valor, { marcasLogradas = this.marcasLogradas, animar = true } = {}) {
    const destino = Math.max(this.destino, Math.min(1, Math.max(0, valor)));
    const marcas = Math.max(this.marcasLogradas, marcasLogradas);
    // Nada nuevo que mostrar: ni se redibuja ni se toca la subida en curso.
    if (destino === this.destino && marcas === this.marcasLogradas) return this;

    this.marcasLogradas = marcas;
    this.destino = destino;

    if (!animar || this.movimientoReducido) {
      this.valor = destino;
      this.dibujar();
      return this;
    }

    this.tween?.remove();
    const estado = { valor: this.valor };
    this.tween = this.escena.tweens.add({
      targets: estado,
      valor: destino,
      duration: ESTILO.subidaMs,
      ease: 'Sine.easeOut',
      onUpdate: () => {
        this.valor = estado.valor;
        this.dibujar();
      },
      onComplete: () => {
        this.tween = null;
        this.valor = this.destino;
        this.dibujar();
      }
    });
    return this;
  }

  setProfundidad(valor) {
    this.grafico.setDepth(valor);
    this.rotulo.setDepth(valor);
    return this;
  }

  // Solo el reinicio de la etapa puede volver a cero (es empezar de nuevo,
  // no una penalización).
  reiniciar() {
    this.tween?.remove();
    this.tween = null;
    this.valor = 0;
    this.destino = 0;
    this.marcasLogradas = 0;
    this.dibujar();
    return this;
  }

  destruir() {
    this.tween?.remove();
    this.tween = null;
    this.grafico.destroy();
    this.rotulo.destroy();
  }
}
