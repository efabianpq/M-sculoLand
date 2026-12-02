import { assetDe, existeAsset, rutaDeAsset } from '../app/Manifiesto.js';
import { encolar } from './ColaVoz.js';
import { hablar } from './VozRespaldo.js';
import * as reemplazosAudio from './AudioOverrides.js';

// Ruta real a pedir para un id: el reemplazo de la docente si existe
// (consola de audios, hallazgo 1 del segundo encargo), si no el asset del
// manifiesto de siempre. Un solo punto de decisión para voz, música y
// efectos, así que la consola no tiene que saber nada de buffers ni de
// elementos <audio>.
function rutaReal(idAsset) {
  return reemplazosAudio.obtenerRuta(idAsset) || rutaDeAsset(idAsset);
}

// AudioManager — el único módulo que toca audio en MuscoLand (CLAUDE.md,
// ARQUITECTURA.md §3, regla 7 del contrato: "ninguna escena construye un
// Audio()"). Vive fuera del ciclo de vida de cualquier escena: es un único
// AudioContext para toda la sesión (D7), así que usa setTimeout/clearTimeout
// en vez de this.time de Phaser (la prohibición de la regla 3 del contrato es
// para las ESCENAS, que Phaser limpia al cerrarlas; este módulo no es una
// escena y debe sobrevivir a todas).
//
// Tres buses de ganancia hacia el máster (§3.1):
//   voz    -> gainVoz     -> gainMaster -> destino
//   musica -> gainMusica  -> gainMaster -> destino   (ducking vive aquí)
//   efectos-> gainEfectos -> gainMaster -> destino
const VOLUMENES_INICIALES = { voz: 1.0, musica: 0.35, efectos: 0.7 };
const FACTOR_DUCKING = 0.25;
const GUARDA_DUCKING_MS = 150;
const RAMPA_MINIMA_MS = 120;
const FADE_DETENER_VOZ_MS = 80;
const MAXIMO_EFECTOS_SIMULTANEOS = 4;

class AudioManager {
  constructor() {
    this.ctx = null;
    this.nodos = {};
    this.volumenes = { ...VOLUMENES_INICIALES };
    this.silenciado = false;
    this.factorDucking = FACTOR_DUCKING;

    this.cola = [];
    this.reproduciendo = false;
    this.fuenteActual = null; // { cancelar() }
    this.ultimaInstruccion = null;

    this.desbloqueado = false;
    this.huecosDeVoz = []; // ids sin buffer ni texto, para el modo técnico

    this.buffers = new Map(); // idDeAsset -> AudioBuffer
    this.cargasEnCurso = new Map(); // idDeAsset -> Promise<AudioBuffer>
    this.elementosMusica = new Map(); // idDeAsset -> HTMLAudioElement
    this.gananciasMusica = new WeakMap(); // HTMLAudioElement -> GainNode (crossfade)
    this.elementoMusicaActual = null;
    this.idMusicaActual = null;
    this.enDucking = false;
    this.temporizadorDesduck = null;

    this.efectosActivos = new Set();

    this._instalarRedDeSeguridad();
  }

  // --- Arranque y desbloqueo (§3.6) ---------------------------------------

  _asegurarContexto() {
    if (this.ctx) return;
    const Contexto = window.AudioContext || window.webkitAudioContext;
    this.ctx = new Contexto();

    this.nodos.master = this.ctx.createGain();
    this.nodos.voz = this.ctx.createGain();
    this.nodos.musica = this.ctx.createGain();
    this.nodos.efectos = this.ctx.createGain();

    this.nodos.voz.gain.value = this.volumenes.voz;
    this.nodos.musica.gain.value = this.volumenes.musica;
    this.nodos.efectos.gain.value = this.volumenes.efectos;
    this.nodos.master.gain.value = this.silenciado ? 0 : 1;

    this.nodos.voz.connect(this.nodos.master);
    this.nodos.musica.connect(this.nodos.master);
    this.nodos.efectos.connect(this.nodos.master);
    this.nodos.master.connect(this.ctx.destination);
  }

  // Capa 1: el botón «Comenzar» del chequeo previo (gesto oficial, §3.6).
  // Reanuda el contexto y reproduce un buffer silencioso para que Chrome
  // quede convencido de que el audio ya tuvo su gesto de usuario.
  desbloquear() {
    this._asegurarContexto();
    this.ctx.resume?.();
    const silencio = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
    const fuente = this.ctx.createBufferSource();
    fuente.buffer = silencio;
    fuente.connect(this.ctx.destination);
    fuente.start(0);
    this.desbloqueado = true;
  }

  // Capa 3: red de seguridad para quien abre la app sin el lanzador.
  _instalarRedDeSeguridad() {
    const reintentar = () => {
      if (this.ctx?.state === 'suspended') this.ctx.resume?.();
    };
    window.addEventListener('pointerdown', reintentar, { once: true });
    window.addEventListener('keydown', reintentar, { once: true });
  }

  // --- Rampas (§3.1: todo cambio de ganancia usa linearRamp >= 120 ms) ---

  _rampear(param, valor, duracionMs) {
    const segundos = Math.max(duracionMs, RAMPA_MINIMA_MS) / 1000;
    const ahora = this.ctx.currentTime;
    param.cancelScheduledValues(ahora);
    param.setValueAtTime(param.value, ahora);
    param.linearRampToValueAtTime(valor, ahora + segundos);
  }

  // --- Voz: decir, cola, repetir, detener (§3.2, §3.4) ---------------------

  // audio.decir(idAudio, { categoria, prioridad, texto, alTerminar })
  decir(idAudio, { categoria = 'instruccion', prioridad = 'normal', texto = '', alTerminar } = {}) {
    this._asegurarContexto();
    encolar(this.cola, { idAudio, categoria, prioridad, texto, alTerminar });
    this._procesarCola();
  }

  _procesarCola() {
    if (this.reproduciendo) return;
    const entrada = this.cola.shift();
    if (!entrada) {
      this._desduckMusica();
      return;
    }

    this.reproduciendo = true;
    this._duckMusica();
    if (entrada.categoria === 'instruccion') this.ultimaInstruccion = entrada;

    const terminar = () => {
      this.reproduciendo = false;
      this.fuenteActual = null;
      entrada.alTerminar?.();
      this._procesarCola();
    };

    const assetVoz = this._buscarAssetDeVoz(entrada.idAudio);
    if (assetVoz) {
      this._reproducirAsset(assetVoz, terminar);
      return;
    }

    if (entrada.texto) {
      this.fuenteActual = hablar(entrada.texto, {
        volumen: this.silenciado ? 0 : this.volumenes.voz,
        alTerminar: terminar
      });
      return;
    }

    // Ni buffer ni texto: hueco de voz (§3.5, último eslabón de la cadena).
    // Se registra para el modo técnico —que es donde el adulto lo ve— y la
    // cola sigue adelante tras una pausa corta. Antes también se pintaba un
    // subtítulo con puntos suspensivos; ya no hay subtítulos (hallazgo 10).
    if (!this.huecosDeVoz.includes(entrada.idAudio)) this.huecosDeVoz.push(entrada.idAudio);
    this.fuenteActual = { cancelar: () => clearTimeout(temporizadorHueco) };
    const temporizadorHueco = setTimeout(terminar, 2500);
  }

  // Un reemplazo de la consola de audios cuenta igual que un asset del
  // manifiesto: la docente puede grabar un audio para una frase que todavía
  // no tenía archivo (la mayoría, mientras el reparto real no llega) y debe
  // sonar iguamente, no quedarse en el hueco de voz (§3.5).
  _buscarAssetDeVoz(idAudio) {
    if (existeAsset(idAudio) || reemplazosAudio.tieneReemplazo(idAudio)) return { id: idAudio };
    const idDerivado = `voz_${idAudio}`;
    if (existeAsset(idDerivado) || reemplazosAudio.tieneReemplazo(idDerivado)) return { id: idDerivado };
    return null;
  }

  async _reproducirAsset(asset, terminar) {
    try {
      const buffer = await this._obtenerBuffer(asset.id);
      // La entrada pudo cancelarse (detenerVoz) mientras decodificaba.
      if (!this.reproduciendo) return;
      this._reproducirBuffer(buffer, terminar);
    } catch (error) {
      console.warn(`AudioManager: no se pudo decodificar "${asset.id}" (${error.message}); se omite.`);
      terminar();
    }
  }

  async _obtenerBuffer(idAsset) {
    if (this.buffers.has(idAsset)) return this.buffers.get(idAsset);
    if (this.cargasEnCurso.has(idAsset)) return this.cargasEnCurso.get(idAsset);

    const promesa = fetch(rutaReal(idAsset))
      .then((respuesta) => respuesta.arrayBuffer())
      .then((datos) => this.ctx.decodeAudioData(datos))
      .then((buffer) => {
        this.buffers.set(idAsset, buffer);
        this.cargasEnCurso.delete(idAsset);
        return buffer;
      });
    this.cargasEnCurso.set(idAsset, promesa);
    return promesa;
  }

  _reproducirBuffer(buffer, terminar) {
    const fuente = this.ctx.createBufferSource();
    fuente.buffer = buffer;
    // Ganancia propia de esta reproducción: detenerVoz le aplica el fade de
    // 80 ms sin tocar el volumen general del canal de voz.
    const ganancia = this.ctx.createGain();
    ganancia.gain.value = 1;
    fuente.connect(ganancia).connect(this.nodos.voz);

    const envoltorio = {
      cancelar: () => {
        fuente.onended = null;
        const ahora = this.ctx.currentTime;
        ganancia.gain.cancelScheduledValues(ahora);
        ganancia.gain.setValueAtTime(ganancia.gain.value, ahora);
        ganancia.gain.linearRampToValueAtTime(0, ahora + FADE_DETENER_VOZ_MS / 1000);
        fuente.stop(ahora + FADE_DETENER_VOZ_MS / 1000);
      }
    };
    fuente.onended = () => {
      try {
        fuente.disconnect();
        ganancia.disconnect();
      } catch {
        // ya estaba desconectada por cancelar(); no es un error.
      }
      terminar();
    };

    this.fuenteActual = envoltorio;
    fuente.start();
  }

  // §3.2 regla 5: vacía la cola y corta la fuente con fade de 80 ms.
  detenerVoz() {
    this.cola.length = 0;
    this.fuenteActual?.cancelar();
    this.fuenteActual = null;
    this.reproduciendo = false;
    this._cancelarTemporizadorDesduck();
    this.enDucking = false;
    this._aplicarVolumenMusicaActual(200);
  }

  // §3.4: repite SOLO la última instrucción, nunca una reacción; idempotente
  // porque cada llamada corta lo que suena y vuelve a poner una sola copia.
  repetirUltima() {
    if (!this.ultimaInstruccion) return;
    const instruccion = this.ultimaInstruccion;
    this.detenerVoz();
    this.decir(instruccion.idAudio, {
      categoria: instruccion.categoria,
      prioridad: 'alta',
      texto: instruccion.texto,
      alTerminar: instruccion.alTerminar
    });
  }

  // --- Música con ducking (§3.3) -------------------------------------------

  musica(idAsset, { crossfadeMs = 600 } = {}) {
    this._asegurarContexto();
    if (this.idMusicaActual === idAsset) return;
    if (!existeAsset(idAsset)) {
      console.info(`AudioManager: música "${idAsset}" no está en el manifiesto; se omite (plan B silencioso).`);
      return;
    }
    // El placeholder es un tono puro en bucle (scripts/generar-placeholders.mjs):
    // sirve para distinguir etapas durante pruebas de silencio, pero en bucle
    // real suena como un zumbido constante. Mientras no llegue la música
    // final, mejor silencio que ese zumbido (mismo plan B que un asset
    // ausente) — salvo que la consola de audios ya tenga un reemplazo
    // puesto, que es justo la música final que faltaba.
    if (!reemplazosAudio.tieneReemplazo(idAsset) && assetDe(idAsset).estado === 'placeholder') {
      console.info(`AudioManager: música "${idAsset}" es un tono de prueba (placeholder); se omite hasta tener el archivo final.`);
      return;
    }

    const anterior = this.elementoMusicaActual;
    const elemento = this._obtenerElementoMusica(idAsset);
    const gananciaCrossfade = this.gananciasMusica.get(elemento);

    elemento.currentTime = 0;
    elemento.play?.().catch(() => {
      // Autoplay bloqueado antes del desbloqueo (§3.6): se reintenta al
      // llamar a desbloquear(), que ya deja el <audio> listo para sonar.
    });

    const ahora = this.ctx.currentTime;
    gananciaCrossfade.gain.cancelScheduledValues(ahora);
    gananciaCrossfade.gain.setValueAtTime(0, ahora);
    gananciaCrossfade.gain.linearRampToValueAtTime(1, ahora + Math.max(crossfadeMs, RAMPA_MINIMA_MS) / 1000);

    if (anterior && anterior !== elemento) {
      const gananciaAnterior = this.gananciasMusica.get(anterior);
      this._rampear(gananciaAnterior.gain, 0, crossfadeMs);
      setTimeout(() => anterior.pause(), crossfadeMs + 50);
    }

    this.elementoMusicaActual = elemento;
    this.idMusicaActual = idAsset;
    this._aplicarVolumenMusicaActual(crossfadeMs);
  }

  _obtenerElementoMusica(idAsset) {
    if (this.elementosMusica.has(idAsset)) return this.elementosMusica.get(idAsset);

    const elemento = new Audio(rutaReal(idAsset));
    elemento.loop = true;
    elemento.preload = 'auto';

    const nodoFuente = this.ctx.createMediaElementSource(elemento);
    const gananciaCrossfade = this.ctx.createGain();
    gananciaCrossfade.gain.value = 0;
    nodoFuente.connect(gananciaCrossfade).connect(this.nodos.musica);

    this.elementosMusica.set(idAsset, elemento);
    this.gananciasMusica.set(elemento, gananciaCrossfade);
    return elemento;
  }

  _duckMusica() {
    this._cancelarTemporizadorDesduck();
    if (this.enDucking) return;
    this.enDucking = true;
    this._aplicarVolumenMusicaActual(250);
  }

  _desduckMusica() {
    this._cancelarTemporizadorDesduck();
    this.temporizadorDesduck = setTimeout(() => {
      this.enDucking = false;
      this.temporizadorDesduck = null;
      this._aplicarVolumenMusicaActual(400);
    }, GUARDA_DUCKING_MS);
  }

  _cancelarTemporizadorDesduck() {
    if (this.temporizadorDesduck) {
      clearTimeout(this.temporizadorDesduck);
      this.temporizadorDesduck = null;
    }
  }

  _aplicarVolumenMusicaActual(duracionMs) {
    if (!this.nodos.musica) return;
    const factor = this.enDucking ? this.factorDucking : 1;
    const objetivo = this.silenciado ? 0 : this.volumenes.musica * factor;
    this._rampear(this.nodos.musica.gain, objetivo, duracionMs);
  }

  // --- Efectos cortos (§3.1: máximo 4 simultáneos) -------------------------

  async efecto(idAsset, { volumen = 1 } = {}) {
    this._asegurarContexto();
    if (!existeAsset(idAsset)) return;
    if (this.efectosActivos.size >= MAXIMO_EFECTOS_SIMULTANEOS) return; // quinto se descarta en silencio

    let buffer;
    try {
      buffer = await this._obtenerBuffer(idAsset);
    } catch {
      return;
    }

    const fuente = this.ctx.createBufferSource();
    fuente.buffer = buffer;
    const ganancia = this.ctx.createGain();
    ganancia.gain.value = Math.min(1, Math.max(0, volumen));
    fuente.connect(ganancia).connect(this.nodos.efectos);

    this.efectosActivos.add(fuente);
    fuente.onended = () => {
      this.efectosActivos.delete(fuente);
      try {
        fuente.disconnect();
        ganancia.disconnect();
      } catch {
        // nada que limpiar si ya se desconectó.
      }
    };
    fuente.start();
  }

  // --- Controles del facilitador (volumen, silencio, subtítulos) ---------

  setVolumen(canal, valor) {
    this._asegurarContexto();
    const v = Math.min(1, Math.max(0, valor));
    this.volumenes[canal] = v;
    if (canal === 'musica') {
      this._aplicarVolumenMusicaActual(150);
    } else if (this.nodos[canal]) {
      this._rampear(this.nodos[canal].gain, this.silenciado ? 0 : v, 150);
    }
  }

  silenciarTodo(silenciado) {
    this._asegurarContexto();
    this.silenciado = silenciado;
    this._rampear(this.nodos.master.gain, silenciado ? 0 : 1, 150);
  }

  // --- Consola de audios (hallazgo 1 del segundo encargo) -----------------

  // La docente acaba de poner o quitar un reemplazo para `id`: lo que haya
  // en caché (el buffer decodificado de una voz/efecto, o el <audio> de una
  // música) todavía es el archivo viejo. Se suelta aquí para que la próxima
  // vez que algo pida este id, `rutaReal` decida de nuevo y se cargue el
  // archivo correcto.
  invalidar(id) {
    this.buffers.delete(id);
    this.cargasEnCurso.delete(id);

    const elemento = this.elementosMusica.get(id);
    if (elemento) {
      elemento.pause();
      if (this.elementoMusicaActual === elemento) {
        this.elementoMusicaActual = null;
        this.idMusicaActual = null;
      }
      this.elementosMusica.delete(id);
    }
  }

}

export const audioManager = new AudioManager();
export default audioManager;
