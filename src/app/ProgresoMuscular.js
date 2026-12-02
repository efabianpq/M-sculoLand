import {
  TOTAL_ZONAS,
  VISTAS,
  estaHabilitada,
  vistaOpuesta,
  zonaPorNumero,
  zonasDeVista
} from '../data/muscles.js';
import Turnos from './Turnos.js';

// Estado de la escena muscular, sin una sola línea de Phaser.
//
// Está separado de `MuscleScene` por dos razones, y las dos importan:
//
// 1. Las tres reglas que no pueden fallar el día del evento —ninguna zona
//    cuenta dos veces, el contador cuenta zonas ÚNICAS, y las zonas
//    posteriores solo existen de espaldas— se pueden probar en Node, sin
//    navegador. Son las pruebas O1–O3, P1–P4 y T1–T5 de docs/test-plan.md.
// 2. El estado de cada zona es global (una sola colección para las dos
//    vistas): girar a Max no reinicia nada y no existe un «progreso de la
//    vista frontal» distinto del de la posterior.
//
// Cuando llegue `EstadoGlobal` (ARQUITECTURA.md §2.1) este objeto será su
// proyección para la etapa `muscle`; `serializar`/`restaurar` ya tienen la
// forma del esquema guardado.

// Motivos por los que una zona no se puede recuperar ahora mismo. La escena
// elige qué decir (o qué hacer) con cada uno; aquí solo se nombran.
export const MOTIVOS = {
  lista: 'lista',
  noExiste: 'no-existe',
  deshabilitada: 'deshabilitada',
  repetida: 'repetida',
  otraVista: 'otra-vista'
};

export default class ProgresoMuscular {
  constructor({ vista = 'frontal', totalExploradores } = {}) {
    this.vista = VISTAS.includes(vista) ? vista : 'frontal';
    // numero de zona -> orden de recuperación (1…16). Un Map, y no un Set,
    // porque el orden es lo que empareja cada zona con el turno que la
    // eligió (esquema de §2.1: `zonas[id] = { activada, orden, turno }`).
    this.activadas = new Map();
    this.turnos = new Turnos(totalExploradores ? { total: totalExploradores } : {});
  }

  // --- Lectura -------------------------------------------------------------

  get total() {
    return TOTAL_ZONAS;
  }

  get cuenta() {
    return this.activadas.size;
  }

  get completa() {
    return this.cuenta >= TOTAL_ZONAS;
  }

  get numeros() {
    return [...this.activadas.keys()].sort((a, b) => a - b);
  }

  get restantes() {
    return TOTAL_ZONAS - this.cuenta;
  }

  get texto() {
    return `${this.cuenta}/${TOTAL_ZONAS}`;
  }

  estaActivada(numero) {
    return this.activadas.has(numero);
  }

  ordenDe(numero) {
    return this.activadas.get(numero) ?? null;
  }

  // Las zonas que le corresponden a la vista actual: las ocho que se pueden
  // ver y tocar ahora mismo. Las otras ocho no tienen overlay montado.
  zonasVisibles() {
    return zonasDeVista(this.vista);
  }

  esDeVistaActual(numero) {
    return zonaPorNumero(numero)?.vista === this.vista;
  }

  // ¿Esta zona es de las que elige el salón entero? Lo es cuando el turno ya
  // pasó por todos los exploradores: con 15 niños y 16 zonas, la última.
  esZonaGrupal(numero) {
    return this.turnos.esGrupal && !this.estaActivada(numero) && estaHabilitada(numero);
  }

  // --- Decisión ------------------------------------------------------------

  // Por qué sí o por qué no se puede recuperar esta zona ahora. La escena
  // consulta esto ANTES de girar a Max, para no hacerle dar media vuelta por
  // un músculo que ya tenía puesto.
  evaluar(numero) {
    const zona = zonaPorNumero(numero);
    if (!zona) return MOTIVOS.noExiste;
    if (!estaHabilitada(numero)) return MOTIVOS.deshabilitada;
    if (this.activadas.has(numero)) return MOTIVOS.repetida;
    if (zona.vista !== this.vista) return MOTIVOS.otraVista;
    return MOTIVOS.lista;
  }

  // --- Escritura -----------------------------------------------------------

  // Recupera una zona. Devuelve siempre un resultado describiendo qué pasó;
  // solo cuando `ok` es verdadero sube el contador y rota el turno.
  //
  // Exige que la zona sea de la vista actual: así «las zonas posteriores
  // solo aparecen de espaldas» es una invariante del estado y no un acuerdo
  // entre quien pinta y quien cuenta.
  activar(numero) {
    const motivo = this.evaluar(numero);
    const zona = zonaPorNumero(numero);
    if (motivo !== MOTIVOS.lista) {
      return { ok: false, motivo, zona, orden: this.ordenDe(numero), completa: this.completa };
    }

    const turno = this.turnos.serializar();
    const orden = this.cuenta + 1;
    this.activadas.set(numero, orden);
    this.turnos.avanzar();

    return { ok: true, motivo, zona, orden, turno, completa: this.completa };
  }

  // Deshace una zona ya marcada (hallazgo 3 del segundo encargo: «cuando se
  // le da check no se le puede quitar, debería poder quitarse en caso que
  // se oprima por error»). El turno no se toca: quitar un músculo no le
  // devuelve el turno a nadie, solo libera esa zona para volver a elegirla.
  desactivar(numero) {
    if (!this.activadas.has(numero)) return { ok: false, zona: zonaPorNumero(numero) };

    this.activadas.delete(numero);
    // Reordena 1…cuenta sin huecos, conservando el orden de recuperación
    // relativo de las zonas que siguen marcadas.
    const porOrden = [...this.activadas.entries()].sort((a, b) => a[1] - b[1]);
    this.activadas.clear();
    porOrden.forEach(([n], indice) => this.activadas.set(n, indice + 1));

    return { ok: true, zona: zonaPorNumero(numero), completa: this.completa };
  }

  setVista(vista) {
    if (!VISTAS.includes(vista)) return this.vista;
    this.vista = vista;
    return this.vista;
  }

  girar() {
    return this.setVista(vistaOpuesta(this.vista));
  }

  // Reinicio del facilitador: vuelve a cero el progreso, el turno y la vista.
  reiniciar() {
    this.activadas.clear();
    this.turnos.reiniciar();
    this.vista = 'frontal';
    return this;
  }

  // --- Persistencia --------------------------------------------------------

  // Las zonas se guardan en orden de recuperación, que es lo que permite
  // restaurar el `orden` de cada una sin guardar un objeto por zona.
  serializar() {
    const porOrden = [...this.activadas.entries()].sort((a, b) => a[1] - b[1]);
    return {
      zonas: porOrden.map(([numero]) => numero),
      vista: this.vista,
      turno: this.turnos.serializar()
    };
  }

  restaurar(instantanea = {}) {
    this.activadas.clear();
    const zonas = Array.isArray(instantanea.zonas) ? instantanea.zonas : [];
    for (const numero of zonas) {
      if (zonaPorNumero(numero) && !this.activadas.has(numero)) {
        this.activadas.set(numero, this.activadas.size + 1);
      }
    }
    if (VISTAS.includes(instantanea.vista)) this.vista = instantanea.vista;
    if (instantanea.turno) {
      this.turnos.restaurar(instantanea.turno);
    } else {
      // Instantánea vieja o a medias: el turno se deduce del progreso, que
      // es exactamente la regla de «derivados» de ARQUITECTURA.md §2.1.
      this.turnos.irA(this.cuenta);
    }
    return this;
  }
}
