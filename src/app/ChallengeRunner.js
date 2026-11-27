import {
  CIERRE_SEG,
  EXTENSION_SEG,
  FASES,
  PASOS_DE_ENERGIA,
  RETOS,
  pasoDeRonda
} from '../data/movementChallenges.js';

// El motor del circuito de movimiento, sin una sola línea de Phaser.
//
// Está separado de `MovementFrontScene` por las mismas dos razones que
// `ProgresoMuscular` lo está de `MuscleScene`:
//
// 1. Lo que no puede fallar el día del evento se puede probar en Node, sin
//    navegador: que los cinco retos duren entre 7 y 9 minutos, que cada uno
//    tenga voz, tiempo, respuesta y alternativa, que la barra de energía
//    SOLO suba y que saltar o extender un reto no rompa la secuencia.
// 2. El estado del circuito es uno solo (reto, ronda, fase, energía) y vive
//    fuera de la escena, así que salir y volver a la etapa no lo pierde
//    (regla 1 del contrato, ARQUITECTURA.md §1.2).
//
// Reglas de diseño que este objeto hace cumplir, y que son pedagógicas
// antes que técnicas (ESPECIFICACION.md §6.1, mejora M9):
//
//   · La energía es del EQUIPO y solo sube. No hay marcador individual, no
//     hay forma de perder energía y saltarse un reto no la baja: nadie
//     queda penalizado por no haber querido moverse.
//   · Entre retos hay siempre una pausa para respirar. No es un adorno: es
//     la fase que impide que ocho minutos de movimiento se conviertan en
//     ocho minutos de agitación.
//   · El facilitador manda: puede repetir, extender o saltar en cualquier
//     momento, y el motor sigue siendo coherente después.
//
// El reloj lo trae quien lo use (`tic(deltaMs)`): en la escena es el `delta`
// de Phaser, en las pruebas son milisegundos inventados. Aquí no hay ni un
// setTimeout (regla 3 del contrato).

const SEGUNDO_MS = 1000;

export default class ChallengeRunner {
  constructor({ retos = RETOS, cierreSeg = CIERRE_SEG, alCambiarFase = null } = {}) {
    this.retos = retos;
    this.cierreSeg = cierreSeg;
    this.alCambiarFase = alCambiarFase;
    this.pasosDeEnergia = retos === RETOS ? PASOS_DE_ENERGIA : this._contarPasos(retos);
    this._reiniciarEstado();
  }

  _contarPasos(retos) {
    return retos.reduce((suma, reto) => suma + Math.max(1, reto.rondas || 1), 0);
  }

  _reiniciarEstado() {
    this.indice = 0;
    this.ronda = 1;
    this.fase = FASES.presentacion;
    this.transcurridoMs = 0;
    this.duracionFaseMs = 0;
    this.energiaValor = 0;
    this.completados = [];
    this.terminado = false;
    this.iniciado = false;
  }

  // --- Lectura --------------------------------------------------------------

  get total() {
    return this.retos.length;
  }

  get reto() {
    return this.retos[this.indice] || null;
  }

  get rondasDelReto() {
    return Math.max(1, this.reto?.rondas || 1);
  }

  // El paso lateral de esta ronda (solo el reto de esquivar los declara).
  // `ladoPantalla` es el lado de la PANTALLA, nunca el de Max (§4.2).
  get paso() {
    return pasoDeRonda(this.reto, this.ronda);
  }

  get enCierre() {
    return this.fase === FASES.cierre;
  }

  get completa() {
    return this.terminado;
  }

  // 0…1 para la barra de energía del equipo.
  get energia() {
    return this.energiaValor;
  }

  get restanteMs() {
    return Math.max(0, this.duracionFaseMs - this.transcurridoMs);
  }

  get restanteSeg() {
    return Math.ceil(this.restanteMs / SEGUNDO_MS);
  }

  // 0…1 de la fase en curso; lo usa el anillo de cuenta regresiva.
  get progresoFase() {
    if (this.duracionFaseMs <= 0) return 1;
    return Math.min(1, this.transcurridoMs / this.duracionFaseMs);
  }

  // Zonas musculares que esta fase ilumina (mejora M6). Solo mientras los
  // niños se mueven y mientras Max responde: en la pausa para respirar la
  // pantalla se calma del todo.
  get zonasIluminadas() {
    if (this.fase !== FASES.movimiento && this.fase !== FASES.respuesta) return [];
    return this.reto?.zonasIluminadas || [];
  }

  // Duración declarada de una fase, en milisegundos.
  duracionDeFase(fase, reto = this.reto) {
    if (fase === FASES.cierre) return this.cierreSeg * SEGUNDO_MS;
    const fases = reto?.fases || {};
    const segundos = {
      [FASES.presentacion]: fases.presentacionSeg,
      [FASES.movimiento]: fases.movimientoSeg,
      [FASES.respuesta]: fases.respuestaSeg,
      [FASES.respiracion]: fases.respiracionSeg
    }[fase];
    return (segundos || 0) * SEGUNDO_MS;
  }

  // --- Reloj ----------------------------------------------------------------

  iniciar() {
    this.iniciado = true;
    this._entrarEn(this.fase, { origen: 'inicio' });
    return this;
  }

  // Avanza el reloj. Devuelve cuántas fases cambiaron, que es lo que permite
  // probar el recorrido completo de golpe sin dibujar nada.
  tic(deltaMs) {
    if (!this.iniciado || this.terminado) return 0;
    this.transcurridoMs += Math.max(0, deltaMs);

    let cambios = 0;
    // `while` y no `if`: un tic grande (una pestaña que vuelve del fondo, o
    // una prueba que avanza un minuto de golpe) puede cruzar varias fases.
    //
    // El sobrante se arrastra ENTERO a la fase siguiente. Recortarlo a la
    // duración de esa fase parecía una red de seguridad y era una fuga: el
    // circuito se comía el tiempo y avanzaba menos de lo que marcaba el
    // reloj. La red de seguridad de verdad es el contador de cambios, que
    // corta si alguien declara una fase de 0 segundos.
    while (!this.terminado && this.transcurridoMs >= this.duracionFaseMs) {
      const sobrante = this.transcurridoMs - this.duracionFaseMs;
      this._siguienteFase('tiempo');
      this.transcurridoMs = this.terminado ? 0 : sobrante;
      cambios += 1;
      if (cambios > 1000) break;
    }
    return cambios;
  }

  // --- Secuencia ------------------------------------------------------------

  // presentación → (movimiento → respuesta) × rondas → respiración → reto+1
  _siguienteFase(origen) {
    const reto = this.reto;

    if (this.fase === FASES.cierre) {
      this.terminado = true;
      return;
    }

    if (this.fase === FASES.presentacion) {
      this._entrarEn(FASES.movimiento, { origen });
      return;
    }

    if (this.fase === FASES.movimiento) {
      // La energía del equipo sube justo cuando se acaba el tiempo de
      // moverse: el grupo se movió, así que Max lo logra. Nunca baja, y no
      // depende de que nadie lo haya hecho «bien».
      this._sumarEnergia(1 / this.pasosDeEnergia);
      this._entrarEn(FASES.respuesta, { origen });
      return;
    }

    if (this.fase === FASES.respuesta) {
      if (this.ronda < Math.max(1, reto?.rondas || 1)) {
        this.ronda += 1;
        this._entrarEn(FASES.movimiento, { origen });
        return;
      }
      this._entrarEn(FASES.respiracion, { origen });
      return;
    }

    // Fin de la pausa para respirar: se cierra el reto y entra el siguiente.
    this._cerrarReto();
    if (this.indice + 1 < this.total) {
      this.indice += 1;
      this.ronda = 1;
      this._entrarEn(FASES.presentacion, { origen });
      return;
    }
    this._entrarEn(FASES.cierre, { origen });
  }

  _cerrarReto() {
    const reto = this.reto;
    if (reto && !this.completados.includes(reto.id)) this.completados.push(reto.id);
    // Un reto cerrado deja la barra, como mínimo, en su parte proporcional:
    // así saltarse un reto no deja la energía a medias ni castiga al grupo,
    // y al final del circuito la barra está siempre llena.
    this._sumarEnergiaHasta(this.completados.length / this.total);
  }

  _entrarEn(fase, { origen = 'tiempo' } = {}) {
    this.fase = fase;
    this.transcurridoMs = 0;
    this.duracionFaseMs = this.duracionDeFase(fase);
    this.alCambiarFase?.({
      fase,
      origen,
      reto: this.reto,
      ronda: this.ronda,
      paso: this.paso,
      duracionMs: this.duracionFaseMs,
      primeraRonda: this.ronda === 1,
      energia: this.energiaValor
    });
  }

  _sumarEnergia(delta) {
    this.energiaValor = Math.min(1, this.energiaValor + Math.max(0, delta));
  }

  _sumarEnergiaHasta(valor) {
    this.energiaValor = Math.min(1, Math.max(this.energiaValor, valor));
  }

  // --- Controles del facilitador (mejora M9) --------------------------------

  // Extender la fase en curso: el salón está enganchado y la docente quiere
  // treinta segundos más de baile. Solo alarga lo que tiene sentido alargar.
  extender(segundos = EXTENSION_SEG) {
    if (this.terminado) return false;
    if (this.fase !== FASES.movimiento && this.fase !== FASES.respiracion) return false;
    this.duracionFaseMs += Math.max(0, segundos) * SEGUNDO_MS;
    return true;
  }

  // Saltar al siguiente reto. Cierra el actual (la energía sube, no baja) y
  // entra en la presentación del siguiente, o en la celebración si era el
  // último.
  saltarReto() {
    if (this.terminado) return false;
    if (this.fase === FASES.cierre) {
      this.terminado = true;
      return true;
    }
    this._cerrarReto();
    if (this.indice + 1 < this.total) {
      this.indice += 1;
      this.ronda = 1;
      this._entrarEn(FASES.presentacion, { origen: 'facilitador' });
    } else {
      this._entrarEn(FASES.cierre, { origen: 'facilitador' });
    }
    return true;
  }

  // Saltar la fase en curso sin saltarse el reto: sirve cuando los niños ya
  // acabaron antes de que se agote el anillo.
  siguienteFase() {
    if (this.terminado) return false;
    this._siguienteFase('facilitador');
    this.transcurridoMs = 0;
    return true;
  }

  irAReto(indice) {
    const destino = Math.min(Math.max(0, Math.trunc(indice) || 0), this.total - 1);
    this.indice = destino;
    this.ronda = 1;
    this.terminado = false;
    this._entrarEn(FASES.presentacion, { origen: 'facilitador' });
    return true;
  }

  // Reinicio de la etapa (botón sostenido del facilitador): el ensayo vuelve
  // a cero, energía incluida. No es una penalización, es empezar de nuevo.
  reiniciar() {
    const iniciado = this.iniciado;
    this._reiniciarEstado();
    this.iniciado = iniciado;
    if (iniciado) this._entrarEn(FASES.presentacion, { origen: 'reinicio' });
    return this;
  }

  // --- Persistencia (ARQUITECTURA.md §2.1, clave `reto`) --------------------

  serializar() {
    return {
      indice: this.indice,
      completados: [...this.completados],
      energia: this.energiaValor,
      terminado: this.terminado
    };
  }

  // Se restaura al PRINCIPIO del reto en curso, con la energía y los retos
  // completados intactos. A propósito: volver a una etapa a mitad de una
  // cuenta regresiva de catorce segundos dejaría a los niños moviéndose sin
  // haber oído la instrucción.
  restaurar(instantanea = {}) {
    if (Number.isFinite(instantanea.indice)) {
      this.indice = Math.min(Math.max(0, Math.trunc(instantanea.indice)), this.total - 1);
    }
    if (Array.isArray(instantanea.completados)) {
      this.completados = instantanea.completados.filter((id) =>
        this.retos.some((reto) => reto.id === id)
      );
    }
    if (Number.isFinite(instantanea.energia)) {
      this.energiaValor = Math.min(1, Math.max(0, instantanea.energia));
    }
    // Derivados, como manda §2.1: la energía nunca puede mostrar menos de lo
    // que los retos completados ya ganaron.
    this._sumarEnergiaHasta(this.completados.length / this.total);
    this.terminado = Boolean(instantanea.terminado);
    this.ronda = 1;
    this.fase = this.terminado ? FASES.cierre : FASES.presentacion;
    this.transcurridoMs = 0;
    this.duracionFaseMs = this.duracionDeFase(this.fase);
    return this;
  }
}
