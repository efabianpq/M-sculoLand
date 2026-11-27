const FUENTE = 'Segoe UI, Arial, sans-serif';

const ESTILO = {
  fondo: 0x141a26,
  fondoAlfa: 0.92,
  borde: 0x39414f,
  separador: 0x0b0e14,
  vacio: 0.14,
  colorContador: '#ffffff',
  colorRotulo: '#9aa5b1',
  tamanoContador: 64,
  tamanoRotulo: 32,
  pulsoMs: 160,
  pulsoEscala: 1.06
};

// El plato de NutritionScene (tarea P11): un círculo repartido en tantos
// sectores como grupos de alimentos (src/data/foodItems.js). Cada sector se
// tiñe del color de SU grupo y se oscurece hacia el color pleno a medida que
// recibe alimentos: no hay número de porciones en pantalla, es el mismo
// principio que BarraEnergia (CLAUDE.md: nunca calorías, nunca pesos, nunca
// "bueno" o "malo"; aquí ni siquiera hay un "lleno" o "vacío").
//
// El componente es puramente visual: no decide qué cuenta para completar la
// etapa (eso es ProgresoNutricion). Solo pinta lo que la escena le dice con
// `establecer(idGrupo, conteo)` y `establecerContador(texto)`.
export default class PlatoNutricion {
  constructor(escena, { x, y, radio, grosor }, { grupos, movimientoReducido = false } = {}) {
    this.escena = escena;
    this.grupos = grupos;
    this.radio = radio;
    this.grosor = grosor;
    this.movimientoReducido = movimientoReducido;
    this.conteos = new Map(grupos.map((grupo) => [grupo.id, 0]));

    this.contenedor = escena.add.container(x, y);

    this.fondo = escena.add.graphics();
    this.fondo.fillStyle(ESTILO.fondo, ESTILO.fondoAlfa);
    this.fondo.fillCircle(0, 0, radio + grosor);

    this.sectores = escena.add.graphics();

    this.contador = escena.add
      .text(0, 0, '', {
        fontFamily: FUENTE,
        fontSize: `${ESTILO.tamanoContador}px`,
        color: ESTILO.colorContador,
        align: 'center'
      })
      .setOrigin(0.5);

    this.rotulo = escena.add
      .text(0, radio + grosor + 24, 'Variedad en el plato', {
        fontFamily: FUENTE,
        fontSize: `${ESTILO.tamanoRotulo}px`,
        color: ESTILO.colorRotulo,
        align: 'center'
      })
      .setOrigin(0.5, 0);

    this.contenedor.add([this.fondo, this.sectores, this.contador, this.rotulo]);
    this.dibujarSectores();
  }

  // `conteo` es cuántas veces se agregó ESE grupo; solo importa si es cero
  // o más de cero para la opacidad, nunca se muestra como número (ver
  // comentario de cabecera).
  establecer(idGrupo, conteo) {
    if (!this.conteos.has(idGrupo) || this.conteos.get(idGrupo) === conteo) return;
    this.conteos.set(idGrupo, conteo);
    this.dibujarSectores();
    this.pulso();
  }

  establecerContador(texto) {
    this.contador.setText(texto);
  }

  dibujarSectores() {
    const g = this.sectores;
    g.clear();

    const total = this.grupos.length;
    const porSector = (Math.PI * 2) / total;

    this.grupos.forEach((grupo, indice) => {
      const desde = -Math.PI / 2 + indice * porSector;
      const hasta = desde + porSector;
      const conteo = this.conteos.get(grupo.id) || 0;
      const color = Number.parseInt(grupo.color.replace('#', ''), 16);
      // Un sector sin nada todavía es casi gris (apenas se insinúa el
      // color); cada alimento adicional del mismo grupo lo acerca un poco
      // más al color pleno, con techo en 1 para que no se sature de golpe.
      const alfa = conteo <= 0 ? ESTILO.vacio : Math.min(1, 0.5 + conteo * 0.18);

      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, this.radio, desde, hasta, false);
      g.closePath();
      g.fillStyle(color, alfa);
      g.fillPath();
      g.lineStyle(3, ESTILO.separador, 0.9);
      g.strokePath();
    });

    g.lineStyle(6, ESTILO.borde, 1);
    g.strokeCircle(0, 0, this.radio);
  }

  // Un solo pulso de escala al llegar un alimento nuevo, nunca un parpadeo
  // de color (ARQUITECTURA.md §5.3, máximo 3 destellos por segundo de
  // CLAUDE.md). Respeta prefers-reduced-motion.
  pulso() {
    if (this.movimientoReducido) return;
    this.escena.tweens.killTweensOf(this.contenedor);
    this.contenedor.setScale(1);
    this.escena.tweens.add({
      targets: this.contenedor,
      scaleX: ESTILO.pulsoEscala,
      scaleY: ESTILO.pulsoEscala,
      duration: ESTILO.pulsoMs,
      ease: 'Sine.easeOut',
      yoyo: true
    });
  }

  setProfundidad(valor) {
    this.contenedor.setDepth(valor);
    return this;
  }

  reiniciar() {
    this.escena.tweens.killTweensOf(this.contenedor);
    this.contenedor.setScale(1);
    for (const grupo of this.grupos) this.conteos.set(grupo.id, 0);
    this.dibujarSectores();
    return this;
  }

  destruir() {
    this.escena.tweens.killTweensOf(this.contenedor);
    this.contenedor.destroy();
  }
}
