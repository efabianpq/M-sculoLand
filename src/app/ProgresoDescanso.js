// Estado de SleepScene, sin una sola línea de Phaser (mismo criterio que
// ProgresoHidratacion y ProgresoNutricion): una sola acción -- acostar a
// Max tocando la cama -- y la etapa queda completa cuando termina de
// despertar (ARQUITECTURA.md §1.1, fila 7: "progreso interno: 1 acción").
export default class ProgresoDescanso {
  constructor() {
    this.dormido = false;
    this.despierto = false;
  }

  get completa() {
    return this.despierto;
  }

  acostar() {
    this.dormido = true;
    return this;
  }

  despertar() {
    this.despierto = true;
    return this;
  }

  reiniciar() {
    this.dormido = false;
    this.despierto = false;
    return this;
  }

  serializar() {
    return { dormido: this.dormido, despierto: this.despierto };
  }

  restaurar(instantanea = {}) {
    this.dormido = Boolean(instantanea?.dormido);
    this.despierto = Boolean(instantanea?.despierto);
    return this;
  }
}
