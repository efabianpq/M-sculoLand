// Estado de HydrationScene, sin una sola línea de Phaser (mismo criterio
// que ProgresoNutricion): una sola acción -- elegir un vaso -- y la etapa
// queda completa (ARQUITECTURA.md §1.1, fila 6: "progreso interno: 1
// acción"). Cualquier vaso vale lo mismo; aquí solo se guarda cuál se eligió
// para poder restaurar la pantalla igual si el facilitador repite la etapa.
export default class ProgresoHidratacion {
  constructor() {
    this.vasoElegido = null;
  }

  get completa() {
    return this.vasoElegido !== null;
  }

  elegir(idVaso) {
    this.vasoElegido = idVaso;
    return this;
  }

  reiniciar() {
    this.vasoElegido = null;
    return this;
  }

  serializar() {
    return { vasoElegido: this.vasoElegido };
  }

  restaurar(instantanea = {}) {
    this.vasoElegido = instantanea?.vasoElegido ?? null;
    return this;
  }
}
