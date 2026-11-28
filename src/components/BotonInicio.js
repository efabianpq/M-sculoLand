import Phaser from 'phaser';
import { rutaDeAsset } from '../app/Manifiesto.js';

const ASSET = 'ui_boton_casa';

// Pulsación sostenida, no un toque. El encargo pide un botón RÁPIDO para
// volver al menú (hallazgo 2) y medio segundo lo es; pero un toque suelto no
// se puede poner en una pantalla que van a tocar quince niños de cuatro
// años, porque el primero que roce la esquina saca a todo el salón de la
// etapa. El anillo que se va llenando enseña además que hace falta sostener,
// sin ninguna palabra escrita.
const SOSTENER_MS = 500;

// Posición común a todas las etapas: esquina superior izquierda. Es la única
// esquina libre en las ocho pantallas (la inferior derecha la ocupan los
// controles del facilitador, la superior derecha los contadores del HUD y la
// inferior izquierda el globo de Max en varias etapas).
export const POSICION_INICIO = { x: 86, y: 64, lado: 104 };

// Botón «volver al menú principal», visible en todas las etapas
// (hallazgo 2 del encargo: «en cada juego no hay un botón rápido para volver
// al menú principal»).
//
// A diferencia de los controles del facilitador, este NO está al 25 % de
// opacidad: el problema que resuelve es justamente que no se veía. Es una
// casita dibujada, no una flecha, porque a los cuatro años la casa se
// entiende y la flecha hacia atrás no.
export default class BotonInicio {
  static precargar(escena) {
    if (!escena.textures.exists(ASSET)) escena.load.image(ASSET, rutaDeAsset(ASSET));
  }

  constructor(escena, { flujo, x = POSICION_INICIO.x, y = POSICION_INICIO.y, lado = POSICION_INICIO.lado, profundidad = 900 } = {}) {
    this.escena = escena;
    this.flujo = flujo;
    this.tween = null;

    this.contenedor = escena.add.container(x, y).setDepth(profundidad);
    this.contenedor.setScrollFactor?.(0);

    // Si el arte no cargó (el asset es del manifiesto y puede faltar el día
    // del evento), el botón sigue existiendo como círculo con un emoji: lo
    // que no puede pasar es quedarse sin salida de la etapa.
    if (escena.textures.exists(ASSET)) {
      this.icono = escena.add.image(0, 0, ASSET);
      this.icono.setDisplaySize(lado, lado);
    } else {
      const respaldo = escena.add.graphics();
      respaldo.fillStyle(0xffc43d, 1);
      respaldo.fillCircle(0, 0, lado / 2);
      respaldo.lineStyle(6, 0x16202e, 1);
      respaldo.strokeCircle(0, 0, lado / 2);
      this.icono = escena.add.container(0, 0, [
        respaldo,
        escena.add.text(0, 0, '🏠', { fontSize: `${Math.round(lado * 0.5)}px` }).setOrigin(0.5)
      ]);
    }

    this.anillo = escena.add.graphics();
    this.contenedor.add([this.icono, this.anillo]);

    // Zona táctil de 120 px como mínimo (CLAUDE.md), aunque el dibujo mida
    // algo menos.
    const tactil = Math.max(120, lado);
    this.contenedor.setSize(tactil, tactil).setInteractive({ useHandCursor: true });

    this.contenedor.on('pointerdown', () => this.iniciar());
    this.contenedor.on('pointerup', () => this.cancelar());
    this.contenedor.on('pointerout', () => this.cancelar());
    this.contenedor.on('pointercancel', () => this.cancelar());

    escena.events.once('shutdown', () => this.destruir());
  }

  iniciar() {
    this.cancelar();
    const progreso = { valor: 0 };
    this.tween = this.escena.tweens.add({
      targets: progreso,
      valor: 1,
      duration: SOSTENER_MS,
      ease: 'Linear',
      onUpdate: () => this.dibujarAnillo(progreso.valor),
      onComplete: () => {
        this.tween = null;
        this.dibujarAnillo(0);
        this.volverAlInicio();
      }
    });
  }

  dibujarAnillo(progreso) {
    this.anillo.clear();
    if (progreso <= 0) return;
    const radio = this.contenedor.width / 2 - 6;
    this.anillo.lineStyle(8, 0x2f6fed, 1);
    this.anillo.beginPath();
    this.anillo.arc(
      0,
      0,
      radio,
      Phaser.Math.DegToRad(-90),
      Phaser.Math.DegToRad(-90 + 360 * progreso),
      false
    );
    this.anillo.strokePath();
  }

  cancelar() {
    this.tween?.remove();
    this.tween = null;
    this.anillo?.clear();
  }

  // La navegación pasa SIEMPRE por `flujo` (regla D6 de ARQUITECTURA.md):
  // ninguna escena llama a scene.start por su cuenta.
  volverAlInicio() {
    this.flujo?.irAlInicio();
  }

  destruir() {
    this.cancelar();
    this.contenedor?.destroy();
    this.contenedor = null;
  }
}
