const FUENTE = 'Segoe UI, Arial, sans-serif';

const ESTILO = {
  fondo: 0x141a26,
  fondoAlfa: 0.94,
  bordeIndividual: 0x3ecf6e,
  bordeGrupal: 0xffd166,
  radio: 28,
  grosorBorde: 5,
  relleno: 28,
  colorRotulo: '#9aa5b1',
  colorNombre: '#ffffff',
  colorGrupal: '#ffd166',
  tamanoRotulo: 36,
  tamanoNombre: 56,
  pulsoMs: 260
};

// Ficha «Turno de [nombre]» (ARQUITECTURA.md, decisión D4).
//
// Nunca recibe la lista de nombres ni el archivo: recibe el texto ya
// resuelto por `Exploradores.etiquetaDeTurno`. Es un detalle de privacidad
// con forma de componente — aquí no hay nada que guardar ni que registrar
// (§2.2).
//
// Al cambiar de turno hace UN pulso de escala, nunca un parpadeo: la regla
// de los 3 destellos por segundo de CLAUDE.md se cumple por construcción
// porque ninguna propiedad va y vuelve más de una vez.
export default class FichaTurno {
  constructor(escena, { x, y, ancho, alto }) {
    this.escena = escena;
    this.caja = { x, y, ancho, alto };
    this.modo = null;

    this.contenedor = escena.add.container(x + ancho / 2, y + alto / 2);

    this.fondo = escena.add.graphics();
    this.contenedor.add(this.fondo);

    // Dos líneas fijas: el rótulo arriba y el nombre centrado debajo. La
    // ficha siempre tiene las dos («Turno de / Ana», «Esta zona la elegimos
    // / ¡Todos juntos!»), así que no hace falta recolocar nada al vuelo.
    this.rotulo = escena.add
      .text(0, -alto / 2 + 24, '', {
        fontFamily: FUENTE,
        fontSize: `${ESTILO.tamanoRotulo}px`,
        color: ESTILO.colorRotulo
      })
      .setOrigin(0.5, 0);

    this.nombre = escena.add
      .text(0, 18, '', {
        fontFamily: FUENTE,
        fontSize: `${ESTILO.tamanoNombre}px`,
        color: ESTILO.colorNombre,
        align: 'center',
        wordWrap: { width: ancho - ESTILO.relleno * 2 }
      })
      .setOrigin(0.5, 0.5);

    this.contenedor.add([this.rotulo, this.nombre]);
    this.dibujarFondo('individual');
  }

  dibujarFondo(modo) {
    const { ancho, alto } = this.caja;
    const g = this.fondo;
    g.clear();
    g.fillStyle(ESTILO.fondo, ESTILO.fondoAlfa);
    g.fillRoundedRect(-ancho / 2, -alto / 2, ancho, alto, ESTILO.radio);
    g.lineStyle(
      ESTILO.grosorBorde,
      modo === 'grupal' ? ESTILO.bordeGrupal : ESTILO.bordeIndividual,
      1
    );
    g.strokeRoundedRect(-ancho / 2, -alto / 2, ancho, alto, ESTILO.radio);
  }

  // `etiqueta` viene de Exploradores.etiquetaDeTurno: { texto, rotulo, modo }.
  actualizar(etiqueta, { animar = true, movimientoReducido = false } = {}) {
    if (!etiqueta) return this;
    const cambio = this.nombre.text !== etiqueta.texto;

    this.rotulo.setText(etiqueta.rotulo || '');
    this.nombre.setText(etiqueta.texto || '');
    this.nombre.setColor(etiqueta.modo === 'grupal' ? ESTILO.colorGrupal : ESTILO.colorNombre);

    if (etiqueta.modo !== this.modo) {
      this.modo = etiqueta.modo;
      this.dibujarFondo(this.modo);
    }

    if (cambio && animar && !movimientoReducido) this.pulso();
    return this;
  }

  // Un solo pulso de 260 ms: suficiente para que el niño al que le toca mire
  // la ficha, sin ser un destello.
  pulso() {
    this.escena.tweens.killTweensOf(this.contenedor);
    this.contenedor.setScale(1);
    this.escena.tweens.add({
      targets: this.contenedor,
      scaleX: 1.06,
      scaleY: 1.06,
      duration: ESTILO.pulsoMs,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: 0
    });
  }

  setVisible(visible) {
    this.contenedor.setVisible(visible);
    return this;
  }

  destruir() {
    this.escena.tweens.killTweensOf(this.contenedor);
    this.contenedor.destroy();
  }
}
