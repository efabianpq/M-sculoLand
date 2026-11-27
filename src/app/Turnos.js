// Rotación de turnos (ARQUITECTURA.md, decisión D4 y §2.1).
//
// Esta clase NO conoce ni un solo nombre de niño, y es a propósito: el
// estado guarda `turno.indice`, un número, y el nombre se resuelve al pintar
// leyendo `students.json` (§2.2). Así, si alguien inspecciona el
// localStorage del equipo del colegio después de la actividad, no encuentra
// un dato de un menor ni por accidente.
//
// El índice va de 0 a `total`. Los valores 0…total-1 son los turnos
// individuales; el valor `total` es el turno grupal, el «¡Todos juntos!» de
// la última zona: con 15 exploradores y 16 zonas, las quince primeras las
// elige un niño cada una y la decimosexta la elige el salón entero
// (ESPECIFICACION.md §5.2, paso 14).
export const TOTAL_POR_DEFECTO = 15;

function acotar(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), maximo);
}

export default class Turnos {
  constructor({ total = TOTAL_POR_DEFECTO, indice = 0 } = {}) {
    this.total = Math.max(1, Math.trunc(total) || TOTAL_POR_DEFECTO);
    this.indice = acotar(Math.trunc(indice) || 0, 0, this.total);
  }

  get modo() {
    return this.indice >= this.total ? 'grupal' : 'individual';
  }

  get esGrupal() {
    return this.modo === 'grupal';
  }

  // Número que se le enseña al adulto («turno 8 de 15»): 1-based y acotado,
  // para que el turno grupal no muestre un «16 de 15» que no significa nada.
  get numero() {
    return Math.min(this.indice + 1, this.total);
  }

  // Cambiar el número de exploradores (al cargar students.json) conserva el
  // turno en curso siempre que siga existiendo.
  setTotal(total) {
    this.total = Math.max(1, Math.trunc(total) || TOTAL_POR_DEFECTO);
    this.indice = acotar(this.indice, 0, this.total);
    return this;
  }

  avanzar() {
    this.indice = acotar(this.indice + 1, 0, this.total);
    return this;
  }

  retroceder() {
    this.indice = acotar(this.indice - 1, 0, this.total);
    return this;
  }

  irA(indice) {
    this.indice = acotar(Math.trunc(indice) || 0, 0, this.total);
    return this;
  }

  reiniciar() {
    this.indice = 0;
    return this;
  }

  serializar() {
    return { indice: this.indice, total: this.total, modo: this.modo };
  }

  restaurar(instantanea = {}) {
    if (Number.isFinite(instantanea.total)) this.setTotal(instantanea.total);
    if (Number.isFinite(instantanea.indice)) this.irA(instantanea.indice);
    return this;
  }
}
