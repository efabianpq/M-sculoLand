import { GRUPOS, GRUPOS_PRINCIPALES, grupoPorId } from '../data/foodItems.js';

// Estado de la escena de alimentación, sin una sola línea de Phaser (mismo
// criterio que ProgresoMuscular y ChallengeRunner): las reglas que no pueden
// fallar se prueban en Node.
//
// Las reglas aquí son dos, y las dos salen de CLAUDE.md y ESPECIFICACION.md
// §7.1:
//
//   - La escena está "completa" cuando el plato tiene al menos un alimento
//     de cada grupo PRINCIPAL (frutas, verduras, proteína, lácteos). Las
//     golosinas nunca cuentan para esto: son parte del plato, nunca un
//     requisito ni un motivo para no terminar.
//   - Ningún grupo tiene techo ni se puede "quitar": un niño puede agregar
//     el mismo alimento varias veces y eso nunca es un error ni se regaña.
export default class ProgresoNutricion {
  constructor() {
    this.conteos = new Map(GRUPOS.map((grupo) => [grupo.id, 0]));
  }

  // --- Lectura -------------------------------------------------------------

  get total() {
    return GRUPOS_PRINCIPALES.length;
  }

  get listos() {
    return GRUPOS_PRINCIPALES.filter((grupo) => this.conteoDe(grupo.id) > 0).length;
  }

  get completa() {
    return this.listos >= this.total;
  }

  get texto() {
    return `${this.listos}/${this.total}`;
  }

  conteoDe(idGrupo) {
    return this.conteos.get(idGrupo) ?? 0;
  }

  tieneAlgo(idGrupo) {
    return this.conteoDe(idGrupo) > 0;
  }

  // --- Escritura -----------------------------------------------------------

  // Agrega un alimento del grupo al plato. Siempre tiene éxito si el grupo
  // existe: no hay alimento "equivocado" ni límite que rechace una elección
  // (CLAUDE.md: nunca una selección produce un mensaje de culpa).
  agregar(idGrupo) {
    const grupo = grupoPorId(idGrupo);
    if (!grupo) {
      return { ok: false, grupo: null, conteo: 0, completa: this.completa };
    }
    const conteo = this.conteoDe(idGrupo) + 1;
    this.conteos.set(idGrupo, conteo);
    return { ok: true, grupo, conteo, completa: this.completa };
  }

  reiniciar() {
    for (const grupo of GRUPOS) this.conteos.set(grupo.id, 0);
    return this;
  }

  // --- Persistencia --------------------------------------------------------

  serializar() {
    return { conteos: Object.fromEntries(this.conteos) };
  }

  restaurar(instantanea = {}) {
    this.reiniciar();
    const conteos = instantanea?.conteos || {};
    for (const grupo of GRUPOS) {
      const valor = conteos[grupo.id];
      if (Number.isFinite(valor) && valor > 0) {
        this.conteos.set(grupo.id, Math.floor(valor));
      }
    }
    return this;
  }
}
