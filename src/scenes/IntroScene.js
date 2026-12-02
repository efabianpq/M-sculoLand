import Phaser from 'phaser';

import audioManager from '../audio/AudioManager.js';
import { existeAsset, rutaDeAsset } from '../app/Manifiesto.js';
import MaxActor from '../game/MaxActor.js';
import DialogueBox from '../components/DialogueBox.js';
import { GUION, siguienteFrase } from '../data/guion.js';
import { DISPOSICION, DURACION_CAMINATA_MS, ESPERA_MAXIMA_VIDEO_MS } from '../data/introDisposicion.js';
import Ambiente from '../components/Ambiente.js';
import BotonInicio from '../components/BotonInicio.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const FONDO = 'bg_parque';
const ESCUELA_POR_DEFECTO = { schoolName: 'Colorín Colorado', classroomName: 'Jardín B' };

// IntroScene — etapa 1 de la especificación (§4) y tarea P9 del plan de
// construcción. Reproduce el video composite del colegio con la etiqueta
// <video> de HTML5; si el archivo no existe, no carga o el navegador lo
// rechaza, entra sola una intro animada en Phaser (Max camina hasta el
// centro y aparece el nombre del colegio y del salón, leídos de
// school.json). Al terminar cualquiera de los dos caminos, Max pide ayuda
// con una frase y la escena avanza sola a la siguiente etapa.
//
// Cumple el contrato de ARQUITECTURA.md §1.2: nada de scene.start directo
// (se usa flujo.avanzar()), ningún temporizador fuera de this.time/this.tweens
// salvo el <video> del DOM (que onSalir siempre suelta, regla 6), y el
// teclado llega por accionFacilitador, nunca por un listener propio.
export default class IntroScene extends Phaser.Scene {
  static key = 'intro';

  static meta = {
    id: 'intro',
    orden: 1,
    titulo: 'Video del colegio',
    duracionObjetivoSeg: 120,
    assetsRequeridos: [FONDO],
    musica: 'mus_intro',
    permiteSaltar: true,
    tienePasosInternos: false
  };

  constructor() {
    super(IntroScene.key);
  }

  init() {
    this.escuela = ESCUELA_POR_DEFECTO;
    this.video = null;
    this.videoPausadoPorFacilitador = false;
    this.temporizadorVideo = null;
    this.terminado = false;
    this.cerrando = false;
    this.movimientoReducido =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  preload() {
    BotonInicio.precargar(this);
    Ambiente.precargar(this, { tipo: 'nubes' });
    this.load.image(FONDO, rutaDeAsset(FONDO));
    MaxActor.precargar(this, { estado: 'delgado', acciones: ['idle', 'hablar'] });
  }

  create(datos = {}) {
    this.onEntrar({ flujo: datos.flujo, origen: datos.origen || 'avance' });
  }

  // --- Contrato de escena (ARQUITECTURA.md §1.2) --------------------------

  onEntrar(ctx = {}) {
    this.flujo = ctx.flujo || null;

    this.construirFondo();
    this.construirMax();
    this.construirTexto();
    this.construirDialogo();
    this.construirAmbiente();
    this.construirBotonInicio();
    this.vigilarRedimension();

    this.events.once('shutdown', () => this.onSalir('apagado'));

    audioManager.musica(IntroScene.meta.musica);

    // El nombre del colegio llega de un archivo: el texto arranca con el
    // valor por defecto y se corrige si el archivo responde, sin bloquear
    // la escena ni el video (§1.2, mismo patrón que MuscleScene.cargarNombres).
    this.cargarEscuela();

    this.iniciarSecuencia();
  }

  onSalir() {
    this.cerrando = true;
    this.quitarVideo();
    this.dialogo?.cancelarTemporizador();
    this.scale.off('resize', this.alRedimensionar, this);
    // Regla 6 del contrato: onSalir suelta los nodos DOM que la escena creó
    // (el <video>, ya suelto en quitarVideo) y detiene la voz en curso.
    audioManager.detenerVoz();
  }

  // Phaser congela los tweens y this.time de la escena solo; el <video> es
  // DOM y hay que pausarlo a mano (ARQUITECTURA.md §1.3).
  onPausar() {
    if (this.video && !this.video.paused) {
      this.video.pause();
      this.videoPausadoPorFacilitador = true;
    }
  }

  onReanudar() {
    if (this.video && this.videoPausadoPorFacilitador) {
      this.video.play().catch(() => {});
      this.videoPausadoPorFacilitador = false;
    }
  }

  onReiniciar() {
    this.quitarVideo();
    this.tweens.killTweensOf(this.max.lienzo);
    this.max.detenerAnimacion();
    this.max.setPosicion(DISPOSICION.max.origenFuera.x, DISPOSICION.max.origenFuera.y);
    this.texto.setAlpha(0);
    this.dialogo.ocultar();
    this.terminado = false;
    this.iniciarSecuencia();
  }

  // Sin pasos internos (meta.tienePasosInternos = false): el espacio pasa
  // directo a la siguiente etapa cuando la escena ya terminó su secuencia.
  avanzarPasoInterno() {
    return false;
  }

  estaCompleta() {
    return this.terminado;
  }

  accionFacilitador(accion) {
    if (accion === 'reiniciar') {
      this.onReiniciar();
      return true;
    }
    return false;
  }

  serializar() {
    return {};
  }

  restaurar() {
    // Etapa corta y saltable, sin progreso que valga la pena recordar: cada
    // entrada vuelve a reproducir el video o el plan B desde el principio.
  }

  async cargarEscuela() {
    try {
      const respuesta = await fetch('config/school.json');
      if (!respuesta.ok) return;
      const datos = await respuesta.json();
      // La escena pudo cerrarse mientras se leía el archivo.
      if (this.cerrando) return;
      this.escuela = { ...ESCUELA_POR_DEFECTO, ...datos };
      this.actualizarTexto();
    } catch {
      // Sin school.json: se queda con el nombre por defecto (§1.5).
    }
  }

  // --- Construcción de la pantalla ---------------------------------------

  // El parque ilustrado (`bg_parque`). Antes eran dos rectángulos de color
  // —cielo arriba, verde abajo— y era la primera cosa que un niño veía del
  // juego después del video: justo lo que el hallazgo 11 llama «gráficos
  // muy planos».
  construirFondo() {
    const { width, height } = this.scale;
    this.add.image(0, 0, FONDO).setOrigin(0, 0).setDisplaySize(width, height).setDepth(-20);
  }

  construirMax() {
    this.max = new MaxActor(this, {
      origen: { ...DISPOSICION.max.origenFuera },
      alto: DISPOSICION.max.alto,
      vista: 'frontal',
      // Max llega ya sin sus músculos: es lo que viene a contar («vine a
      // pedirles un favor», GUION.intro) y lo que explica en la etapa
      // siguiente. El arte ilustrado solo tiene D1 y D2 para el delgado,
      // que son justo las dos acciones que esta etapa necesita.
      estado: 'delgado'
    });
  }

  construirTexto() {
    const { x, y, tamano } = DISPOSICION.texto;
    this.texto = this.add
      .text(x, y, '', {
        fontFamily: FUENTE,
        fontSize: `${tamano}px`,
        color: '#ffffff',
        stroke: '#10131a',
        strokeThickness: 6,
        align: 'center'
      })
      .setOrigin(0.5)
      .setAlpha(0);
    this.actualizarTexto();
  }

  actualizarTexto() {
    if (!this.texto) return;
    this.texto.setText(`${this.escuela.schoolName} · ${this.escuela.classroomName}`);
  }

  construirDialogo() {
    this.dialogo = new DialogueBox(this, DISPOSICION.dialogo);
  }

  vigilarRedimension() {
    this.scale.on('resize', this.alRedimensionar, this);
  }

  alRedimensionar() {
    this.posicionarVideo();
  }

  // --- Secuencia: video o plan B -------------------------------------------

  async iniciarSecuencia() {
    const exito = existeAsset('video_intro') && (await this.intentarVideo());
    if (this.cerrando) return;
    if (!exito) this.reproducirRespaldo();
  }

  intentarVideo() {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.className = 'intro-video';
      video.playsInline = true;
      video.preload = 'auto';

      let resuelto = false;
      const fallar = () => {
        if (resuelto) return;
        resuelto = true;
        this.temporizadorVideo?.remove(false);
        this.temporizadorVideo = null;
        video.remove();
        resolve(false);
      };
      const listo = () => {
        if (resuelto) return;
        resuelto = true;
        this.temporizadorVideo?.remove(false);
        this.temporizadorVideo = null;
        resolve(true);
      };

      video.addEventListener('error', fallar);
      video.addEventListener(
        'loadedmetadata',
        () => {
          if (this.cerrando) return;
          document.body.appendChild(video);
          this.video = video;
          this.posicionarVideo();
          video.play().catch(() => {
            // Política de autoplay sin gesto reciente (§3.6): se reintenta
            // en silencio para que, al menos, la parte visual avance sola.
            video.muted = true;
            video.play().catch(fallar);
          });
          listo();
        },
        { once: true }
      );
      video.addEventListener('ended', () => this.alTerminarVideo());

      // Si en este tiempo no hay ni metadata ni error (servidor caído,
      // archivo corrupto), se asume que no hay video y entra el plan B
      // (§1.5: ninguna etapa puede quedarse esperando para siempre).
      this.temporizadorVideo = this.time.delayedCall(ESPERA_MAXIMA_VIDEO_MS, fallar);

      video.src = rutaDeAsset('video_intro');
    });
  }

  posicionarVideo() {
    if (!this.video) return;
    const rect = this.scale.canvas.getBoundingClientRect();
    Object.assign(this.video.style, {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`
    });
  }

  quitarVideo() {
    if (this.temporizadorVideo) {
      this.temporizadorVideo.remove(false);
      this.temporizadorVideo = null;
    }
    if (this.video) {
      this.video.pause();
      this.video.remove();
      this.video = null;
    }
    this.videoPausadoPorFacilitador = false;
  }

  alTerminarVideo() {
    if (this.cerrando) return;
    this.quitarVideo();
    this.mostrarCierre();
  }

  // Plan B (PLAN_CONSTRUCCION.md, tarea P9): Max camina hasta el centro y
  // aparece el nombre del colegio y del salón.
  reproducirRespaldo() {
    if (this.cerrando) return;

    const destino = DISPOSICION.max.origenCentro;

    if (this.movimientoReducido) {
      this.max.setPosicion(destino.x, destino.y);
      this.max.reproducirAnimacion('idle', { movimientoReducido: true });
      this.mostrarCierre();
      return;
    }

    this.max.reproducirAnimacion('idle', { movimientoReducido: false });
    this.tweens.add({
      targets: this.max.lienzo,
      x: destino.x,
      duration: DURACION_CAMINATA_MS,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (this.cerrando) return;
        this.max.origen = { ...destino };
        this.max.reproducirAnimacion('idle', { movimientoReducido: false });
        this.mostrarCierre();
      }
    });
  }

  // Último paso de los dos caminos: se ve el nombre del colegio, Max pide
  // ayuda con una frase breve y, al terminar de decirla, la escena avanza
  // sola (§1.2: ninguna escena llama a scene.start; se pide flujo.avanzar()).
  mostrarCierre() {
    if (this.cerrando || this.terminado) return;
    this.terminado = true;

    this.tweens.add({ targets: this.texto, alpha: 1, duration: 400, ease: 'Sine.easeOut' });

    const frase = siguienteFrase(GUION.intro);
    if (!frase) {
      this.time.delayedCall(1500, () => this.avanzar());
      return;
    }

    this.dialogo.decir(frase.texto);
    // Lo dice Max: D2 mientras dura la voz y vuelta a su pose al terminar.
    this.max.hablar(frase.id, {
      categoria: 'instruccion',
      texto: frase.texto,
      alTerminar: () => {
        if (this.cerrando) return;
        this.avanzar();
      }
    });
  }

  avanzar() {
    this.flujo?.avanzar();
  }

  // Salida al menú principal, visible en todas las etapas (hallazgo 2 del
  // encargo). La navegación la hace `flujo`, nunca la escena.
  construirBotonInicio() {
    this.botonInicio = new BotonInicio(this, { flujo: this.flujo });
  }


  // Lo único que se mueve del escenario (hallazgo 11). Ver
  // src/components/Ambiente.js: con `prefers-reduced-motion` no se crea.
  construirAmbiente() {
    this.ambiente = new Ambiente(this, {
      tipo: 'nubes',
      profundidad: -15,
      semilla: 11,
      movimientoReducido: this.movimientoReducido
    });
  }

}
