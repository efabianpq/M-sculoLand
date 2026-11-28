import audioManager from '../audio/AudioManager.js';

const DURACION_LOCK_MS = 300;

// Único punto de navegación entre etapas (ARQUITECTURA.md, regla D6 y §1.2,
// §1.4 y §1.5). Ninguna escena debe llamar a this.scene.start directamente:
// siempre pide un método de `flujo` para que la navegación quede
// centralizada en un solo lugar.
export default class SceneFlow {
  constructor(game) {
    this.game = game;
    this.actual = null;
    this.etapas = [];
    this.transicionEnCurso = false;
    this.pausado = false;
    this.velo = null;
  }

  establecerEtapas(etapas) {
    this.etapas = [...etapas].sort((a, b) => a.orden - b.orden);
  }

  etapa() {
    const indice = this.etapas.findIndex((etapa) => etapa.id === this.actual);
    const actual = this.etapas[indice];
    return { id: actual?.id ?? this.actual, indice, total: this.etapas.length, titulo: actual?.titulo ?? '' };
  }

  puedeAvanzar() {
    return !this.transicionEnCurso;
  }

  escenaActual() {
    return this.actual ? this.game.scene.getScene(this.actual) : null;
  }

  siguienteId() {
    const indice = this.etapas.findIndex((etapa) => etapa.id === this.actual);
    return indice === -1 ? null : this.etapas[indice + 1]?.id ?? null;
  }

  anteriorId() {
    const indice = this.etapas.findIndex((etapa) => etapa.id === this.actual);
    return indice <= 0 ? null : this.etapas[indice - 1]?.id ?? null;
  }

  // Mientras hay una transición en curso, toda navegación se ignora: un
  // doble clic en «siguiente» no se come una etapa (§1.5, riesgo R11).
  irA(id, origen = 'avance', datosExtra = {}) {
    if (!this.puedeAvanzar()) return;
    this.transicionEnCurso = true;

    audioManager.detenerVoz();

    const anterior = this.actual;
    this.actual = id;
    this.game.scene.start(id, { flujo: this, origen: anterior, ...datosExtra });
    if (anterior && anterior !== id) {
      this.game.scene.stop(anterior);
    }

    setTimeout(() => {
      this.transicionEnCurso = false;
    }, DURACION_LOCK_MS);
  }

  // Espacio: pide avanzarPasoInterno(); si la etapa ya no tiene pasos
  // internos por consumir, pasa a la siguiente (§1.5).
  avanzar() {
    if (!this.puedeAvanzar()) return;
    const escena = this.escenaActual();
    const consumioPaso =
      typeof escena?.avanzarPasoInterno === 'function' && escena.avanzarPasoInterno();
    if (consumioPaso) return;
    const siguiente = this.siguienteId();
    if (siguiente) this.irA(siguiente, 'avance');
  }

  // Flecha derecha: salta a la siguiente etapa aunque la actual esté
  // incompleta (§1.5).
  saltar() {
    if (!this.puedeAvanzar()) return;
    const siguiente = this.siguienteId();
    if (siguiente) this.irA(siguiente, 'salto');
  }

  // Flecha izquierda: etapa anterior, con su progreso intacto (§1.5).
  retroceder() {
    if (!this.puedeAvanzar()) return;
    const anterior = this.anteriorId();
    if (anterior) this.irA(anterior, 'retroceso');
  }

  // Vuelve a la portada (hallazgo 2 del encargo). Es un salto, no un
  // retroceso: no recorre las etapas intermedias ni dispara sus pasos
  // internos. El progreso de la etapa que se abandona se pierde a
  // propósito, igual que al saltar de etapa desde el menú técnico.
  irAlInicio() {
    if (!this.puedeAvanzar() || this.actual === 'boot') return;
    this.irA('boot', 'salto');
  }

  // Botón del panel: onSalir + onEntrar conservando el progreso acumulado.
  repetirEtapa() {
    if (!this.puedeAvanzar() || !this.actual) return;
    const escena = this.escenaActual();
    const instantanea = typeof escena?.serializar === 'function' ? escena.serializar() : null;
    this.irA(this.actual, 'avance', instantanea ? { instantanea } : {});
  }

  // Botón del panel con pulsación sostenida: borra el progreso de ESTA
  // etapa y reentra (§1.5). No reinicia la aplicación completa.
  reiniciarEtapa() {
    this.escenaActual()?.onReiniciar?.();
  }

  pausar() {
    if (this.pausado || !this.actual) return;
    this.pausado = true;
    this.game.scene.pause(this.actual);
    this.escenaActual()?.onPausar?.();
    this._mostrarVelo();
  }

  reanudar() {
    if (!this.pausado || !this.actual) return;
    this.pausado = false;
    this.game.scene.resume(this.actual);
    this.escenaActual()?.onReanudar?.();
    this._ocultarVelo();
  }

  alternarPausa() {
    if (this.pausado) this.reanudar();
    else this.pausar();
  }

  // Velo translúcido con la palabra «Pausa»: nunca deja la pantalla en
  // negro, para que los niños no crean que se apagó (§1.3).
  _mostrarVelo() {
    if (!this.velo) {
      this.velo = document.createElement('div');
      this.velo.className = 'velo-pausa';
      this.velo.textContent = 'Pausa';
      document.body.appendChild(this.velo);
    }
    this.velo.classList.add('visible');
  }

  _ocultarVelo() {
    this.velo?.classList.remove('visible');
  }
}
