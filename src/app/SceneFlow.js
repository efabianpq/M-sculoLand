// Único punto de navegación entre etapas (ARQUITECTURA.md, regla D6 y §1.2).
// Ninguna escena debe llamar a this.scene.start directamente: siempre pide
// flujo.irA(id) para que la navegación quede centralizada en un solo lugar.
export default class SceneFlow {
  constructor(game) {
    this.game = game;
    this.actual = null;
  }

  irA(id, datosExtra = {}) {
    const anterior = this.actual;
    this.actual = id;
    this.game.scene.start(id, { flujo: this, origen: anterior, ...datosExtra });
    if (anterior && anterior !== id) {
      this.game.scene.stop(anterior);
    }
  }
}
