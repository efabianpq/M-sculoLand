const FUENTE = 'Segoe UI, Arial, sans-serif';

// Un plato de loza, no un disco oscuro: crema con reborde, que es lo que
// hace que un niño de cuatro años lo reconozca como el sitio donde va la
// comida (hallazgo 7). Sobre crema, los colores de los grupos se leen como
// tintes de porción y no como luces de semáforo.
const ESTILO = {
  fondo: 0xf7f1e4,
  fondoAlfa: 1,
  borde: 0xc9b99a,
  separador: 0xb9a98a,
  vacio: 0.12,
  colorContador: '#2a3550',
  colorRotulo: '#e6e9ef',
  tamanoContador: 64,
  tamanoRotulo: 32,
  pulsoMs: 160,
  pulsoEscala: 1.06
};

// El plato de NutritionScene (tarea P11): un círculo repartido en tantos
// sectores como grupos de alimentos (src/data/foodItems.js).
//
// Cada sector muestra el DIBUJO de su grupo, no solo su color. Es el
// hallazgo 7 del encargo: «no debe ser con colores sino con figuras de los
// alimentos porque los niños no saben leer». Un sector vacío enseña su
// dibujo en gris y pequeño —es la pista de qué falta—, y al servirlo el
// dibujo recupera su color y su tamaño. El color del grupo sigue ahí, en el
// fondo del sector, pero ya no es el único portador de información
// (CLAUDE.md, mejora M8).
//
// No hay número de porciones en pantalla, mismo principio que BarraEnergia
// (CLAUDE.md: nunca calorías, nunca pesos, nunca "bueno" o "malo"; aquí ni
// siquiera hay un "lleno" o "vacío").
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

    // Contorno oscuro: el rótulo cae sobre la pared clara de la cocina y sin
    // él no llega al contraste de 4,5:1 que exige CLAUDE.md.
    this.rotulo = escena.add
      .text(0, radio + grosor + 24, 'Variedad en el plato', {
        fontFamily: FUENTE,
        fontSize: `${ESTILO.tamanoRotulo}px`,
        color: ESTILO.colorRotulo,
        align: 'center',
        stroke: '#10131a',
        strokeThickness: 6
      })
      .setOrigin(0.5, 0);

    // Un dibujo por sector, colocado en el centro de masa de su porción.
    // Se crean una vez y luego solo cambian de tinte y de tamaño: así
    // «servir» un grupo es un tween y no un redibujado.
    this.figuras = new Map();
    const porSector = (Math.PI * 2) / grupos.length;
    grupos.forEach((grupo, indice) => {
      const angulo = -Math.PI / 2 + porSector * (indice + 0.5);
      const distancia = radio * 0.58;
      const figura = escena.add
        .image(Math.cos(angulo) * distancia, Math.sin(angulo) * distancia, grupo.asset)
        .setDisplaySize(radio * 0.62, radio * 0.62);
      this.figuras.set(grupo.id, { figura, base: radio * 0.62 });
    });

    this.contenedor.add([this.fondo, this.sectores, ...[...this.figuras.values()].map((f) => f.figura), this.contador, this.rotulo]);
    this.dibujarSectores();
    this.refrescarFiguras();
  }

  // Gris y pequeño mientras falta; a color y a tamaño completo en cuanto se
  // sirve. El cambio de tinte es lo que convierte el plato en una lista de
  // la compra que un niño de cuatro años puede leer sin letras.
  refrescarFiguras() {
    for (const grupo of this.grupos) {
      const entrada = this.figuras.get(grupo.id);
      if (!entrada) continue;
      const servido = (this.conteos.get(grupo.id) || 0) > 0;
      entrada.figura.setTint(servido ? 0xffffff : 0x55606f);
      entrada.figura.setAlpha(servido ? 1 : 0.65);
      const destino = servido ? entrada.base : entrada.base * 0.78;
      if (this.movimientoReducido) {
        entrada.figura.setDisplaySize(destino, destino);
      } else {
        this.escena.tweens.killTweensOf(entrada.figura);
        this.escena.tweens.add({
          targets: entrada.figura,
          displayWidth: destino,
          displayHeight: destino,
          duration: 260,
          ease: 'Back.easeOut'
        });
      }
    }
  }

  // `conteo` es cuántas veces se agregó ESE grupo; solo importa si es cero
  // o más de cero para la opacidad, nunca se muestra como número (ver
  // comentario de cabecera).
  establecer(idGrupo, conteo) {
    if (!this.conteos.has(idGrupo) || this.conteos.get(idGrupo) === conteo) return;
    this.conteos.set(idGrupo, conteo);
    this.dibujarSectores();
    this.refrescarFiguras();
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
    this.refrescarFiguras();
    return this;
  }

  destruir() {
    this.escena.tweens.killTweensOf(this.contenedor);
    this.contenedor.destroy();
  }
}
