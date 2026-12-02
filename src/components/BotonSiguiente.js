import Phaser from 'phaser';
import { existeAsset, rutaDeAsset } from '../app/Manifiesto.js';

const ASSET = 'ui_boton_siguiente';

// Mismo gesto de pulsación sostenida que BotonInicio, y por la misma
// razón: un toque suelto en la esquina de una pantalla que van a tocar
// quince niños de cuatro años saltaría de etapa por accidente.
const SOSTENER_MS = 500;

// Esquina superior derecha, simétrica a BotonInicio (esquina superior
// izquierda): es la otra esquina libre en las ocho pantallas (ARQUITECTURA.md
// §1.5, misma lista de huecos que documenta BotonInicio).
export const POSICION_SIGUIENTE = { x: 1920 - 86, y: 64, lado: 104 };

// Botón «siguiente juego», visible en todas las etapas (hallazgo 7 del
// segundo encargo: «no hay botones para pasar al siguiente juego a medida
// que se termina uno o cuando uno quiera cambiar de juego»).
//
// Usa `flujo.saltar()` (regla D6: ninguna escena llama a scene.start por su
// cuenta), que avanza a la etapa siguiente aunque la actual esté incompleta
// — exactamente lo que pide «o cuando uno quiera cambiar de juego»: es una
// decisión del facilitador, no un premio por terminar.
export default class BotonSiguiente {
  static precargar(escena) {
    // El asset es opcional: si el día del evento todavía no existe un ícono
    // propio, el respaldo del constructor (círculo + ⏭) deja el botón
    // igual de usable.
    if (existeAsset(ASSET) && !escena.textures.exists(ASSET)) {
      escena.load.image(ASSET, rutaDeAsset(ASSET));
    }
  }

  constructor(
    escena,
    { flujo, x = POSICION_SIGUIENTE.x, y = POSICION_SIGUIENTE.y, lado = POSICION_SIGUIENTE.lado, profundidad = 900 } = {}
  ) {
    this.escena = escena;
    this.flujo = flujo;
    this.tween = null;

    this.contenedor = escena.add.container(x, y).setDepth(profundidad);
    this.contenedor.setScrollFactor?.(0);

    // Igual que BotonInicio: si el arte no cargó, un círculo con una flecha
    // de texto hace de respaldo. Lo que no puede pasar es quedarse sin
    // forma de avanzar.
    if (escena.textures.exists(ASSET)) {
      this.icono = escena.add.image(0, 0, ASSET);
      this.icono.setDisplaySize(lado, lado);
    } else {
      const respaldo = escena.add.graphics();
      respaldo.fillStyle(0x3ecf6e, 1);
      respaldo.fillCircle(0, 0, lado / 2);
      respaldo.lineStyle(6, 0x16202e, 1);
      respaldo.strokeCircle(0, 0, lado / 2);
      this.icono = escena.add.container(0, 0, [
        respaldo,
        escena.add.text(0, 0, '⏭', { fontSize: `${Math.round(lado * 0.5)}px` }).setOrigin(0.5)
      ]);
    }

    this.anillo = escena.add.graphics();
    this.contenedor.add([this.icono, this.anillo]);

    // Zona táctil de 120 px como mínimo (CLAUDE.md).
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
        this.irALaSiguiente();
      }
    });
  }

  dibujarAnillo(progreso) {
    this.anillo.clear();
    if (progreso <= 0) return;
    const radio = this.contenedor.width / 2 - 6;
    this.anillo.lineStyle(8, 0x3ecf6e, 1);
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

  irALaSiguiente() {
    this.flujo?.saltar();
  }

  destruir() {
    this.cancelar();
    this.contenedor?.destroy();
    this.contenedor = null;
  }
}
