import Phaser from 'phaser';

import audioManager from '../audio/AudioManager.js';
import {
  ANIMACIONES,
  EXPRESIONES,
  FACTOR_ESCALA_ANIMACION_SOBRE_BASE,
  GRUPOS_POR_ESTADO,
  LINEA_PISO_ANIMACION,
  PAGINAS_ATLAS,
  animacion,
  fotogramaBase,
  fotogramaExpresion,
  ubicacionFotograma
} from '../data/maxAnimaciones.js';

// Dimensiones y línea de pies de cada lienzo (docs/INFORME_ARTE.md, medidas
// reales con validar-entrega.mjs — no asumidas del encargo). El de
// animación viene de maxAnimaciones.js porque ahí es donde vive el dato
// generado; el de bases es una constante propia porque Fase 1/2 no generan
// un manifiesto de atlas con ese dato.
const ALTO_LIENZO_BASE = 1250;
const PIES_Y_BASE = 1190;
const ALTURA_PERSONAJE_BASE = 940;
const ALTO_LIENZO_ANIMACION = 800;

const ALTO_POR_DEFECTO = 820;
const RESPIRACION_MS = 2800;
const RESPIRACION_ESCALA = 1.015;

const avisados = new Set();
function avisarUnaVez(clave, mensaje) {
  if (avisados.has(clave)) return;
  avisados.add(clave);
  console.warn(`MaxActor: ${mensaje}`);
}

// Cuenta de referencias por página de atlas: varias instancias de MaxActor
// (p. ej. las dos de PruebaMax) comparten las mismas texturas, y
// scene.textures es GLOBAL al juego, no por escena — así que solo se libera
// una página cuando ya no la usa ningún actor vivo.
const referenciasPorPagina = new Map();

function paginasDeEstado(estado) {
  const grupos = new Set(['max-base', ...(GRUPOS_POR_ESTADO[estado] || [])]);
  return PAGINAS_ATLAS.filter((pagina) => grupos.has(pagina.grupo));
}

// Max ilustrado: monta PNG reales (bases, expresiones y animaciones de
// Fase 1-3) en vez del rig por código de src/components/MaxCharacter.js.
// Sistema paralelo e independiente — las escenas de producción siguen
// usando MaxCharacter tal cual; esto solo lo usa src/scenes/PruebaMax.js
// hasta que una tarea futura decida migrarlas.
export default class MaxActor {
  // Carga las páginas de atlas que necesita este estado (y las que
  // comparten max-base). Llamar una vez por estado usado en la escena,
  // desde preload(); Phaser deduplica si ya está en caché.
  static precargar(escena, { estados = ['delgado', 'musculoso'] } = {}) {
    const vistos = new Set();
    for (const estado of estados) {
      for (const pagina of paginasDeEstado(estado)) {
        if (vistos.has(pagina.clave)) continue;
        vistos.add(pagina.clave);
        if (!escena.textures.exists(pagina.clave)) escena.load.atlas(pagina.clave, pagina.imagen, pagina.json);
      }
    }
  }

  constructor(scene, x, y, { estado = 'delgado', alto = ALTO_POR_DEFECTO } = {}) {
    this.scene = scene;
    this.estado = estado;
    this.vista = 'frontal';
    this.alto = alto;
    this.animacionActual = null;
    this.tweenRespiracion = null;
    this.tweenSombra = null;

    // Factor de tamaño (Tarea 4 del encargo): las animaciones vienen a
    // 0,64x el tamaño de las bases, así que se les aplica 1/0,64 para que
    // Max mida lo mismo en pantalla esté quieto o animado.
    this.escalaBase = alto / ALTURA_PERSONAJE_BASE;
    this.escalaAnimacion = this.escalaBase / FACTOR_ESCALA_ANIMACION_SOBRE_BASE;

    this._contarPaginas(1);

    const idInicial = fotogramaBase(estado, 'frontal');
    const ubicacionInicial = ubicacionFotograma(idInicial);
    this.sombra = scene.add.ellipse(x, y + 6, alto * 0.42, alto * 0.1, 0x000000, 0.28);
    this.sprite = scene.add.sprite(x, y, ubicacionInicial.pagina, idInicial);
    this._mostrarFotogramaBase(idInicial);
    this._iniciarRespiracion();

    this.sprite.on('animationcomplete', (animacionFinalizada) => this._alTerminarClip(animacionFinalizada.key));
  }

  // --- Carga/descarga de texturas ------------------------------------------

  _contarPaginas(delta) {
    for (const pagina of paginasDeEstado(this.estado)) {
      const actual = (referenciasPorPagina.get(pagina.clave) || 0) + delta;
      referenciasPorPagina.set(pagina.clave, actual);
    }
  }

  destruir() {
    this._detenerRespiracion();
    this.tweenSombra?.remove();
    this._contarPaginas(-1);
    for (const [clave, cuenta] of referenciasPorPagina) {
      if (cuenta <= 0 && this.scene.textures.exists(clave)) {
        this.scene.textures.remove(clave);
        referenciasPorPagina.delete(clave);
      }
    }
    this.sprite.destroy();
    this.sombra.destroy();
  }

  // --- Posición y tamaño -----------------------------------------------------

  setPosicion(x, y) {
    this.sprite.setPosition(x, y);
    this.sombra.setPosition(x, y + 6);
    return this;
  }

  get x() {
    return this.sprite.x;
  }
  get y() {
    return this.sprite.y;
  }

  // --- Poses fijas (bases y expresiones) ------------------------------------

  // Muestra un fotograma de max-base conservando el pivote en los pies.
  // `aplicarEscala: false` lo usa girar() a mitad de tween, cuando el
  // scaleX ya está en 0 y no se debe pisar.
  _mostrarFotogramaBase(idFotograma, { aplicarEscala = true } = {}) {
    const ubicacion = ubicacionFotograma(idFotograma);
    if (!ubicacion) {
      avisarUnaVez(`sin-fotograma-${idFotograma}`, `no se encontró el fotograma "${idFotograma}" en ningún atlas.`);
      return this;
    }
    this.sprite.setTexture(ubicacion.pagina, idFotograma);
    this.sprite.setOrigin(0.5, PIES_Y_BASE / ALTO_LIENZO_BASE);
    if (aplicarEscala) {
      const signo = this.sprite.flipX ? -1 : 1;
      this.sprite.setScale(signo * this.escalaBase, this.escalaBase);
    }
    this.animacionActual = null;
    return this;
  }

  // API del encargo: pose fija de expresión (Fase 2). Detiene cualquier
  // animación y vuelve a respirar en la nueva pose.
  expresion(nombre) {
    if (!EXPRESIONES[this.estado]?.includes(nombre)) {
      avisarUnaVez(`expresion-${this.estado}-${nombre}`, `expresión "${nombre}" no existe para ${this.estado}; se ignora.`);
      return this;
    }
    this.detenerAnimacion();
    this._mostrarFotogramaBase(fotogramaExpresion(this.estado, nombre));
    this._iniciarRespiracion();
    return this;
  }

  _iniciarRespiracion() {
    this._detenerRespiracion();
    this.tweenRespiracion = this.scene.tweens.add({
      targets: this.sprite,
      scaleX: { from: this.sprite.scaleX, to: this.sprite.scaleX * RESPIRACION_ESCALA },
      scaleY: { from: this.sprite.scaleY, to: this.sprite.scaleY * RESPIRACION_ESCALA },
      duration: RESPIRACION_MS,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  _detenerRespiracion() {
    this.tweenRespiracion?.remove();
    this.tweenRespiracion = null;
  }

  // --- Animaciones -----------------------------------------------------------

  idle() {
    return this.play('idle');
  }

  // nombre: cualquiera de las 22 acciones de maxAnimaciones.js. Si falta o
  // es provisional, se avisa una sola vez por consola y se usa el sustituto
  // — nunca rompe el juego.
  play(nombre, { bucle, alTerminar } = {}) {
    const datos = animacion(this.estado, nombre);
    if (!datos) {
      avisarUnaVez(`sin-animacion-${this.estado}-${nombre}`, `no existe "${nombre}" para ${this.estado}; se ignora.`);
      return this;
    }
    if (datos.tipo === 'transicion') {
      avisarUnaVez(`transicion-${this.estado}-${nombre}`, `"${nombre}" es una transición; usa girar()/acostar()/despertar().`);
      return this;
    }
    if (datos.provisional) {
      avisarUnaVez(`provisional-${this.estado}-${nombre}`, `"${nombre}" es provisional — ${datos.motivo}`);
    }

    this._alTerminarExterno = alTerminar || null;

    // Sustituto "idle/hablar + expresión": no hay capa de cara separada en
    // el arte plano, así que en vez de animar se sostiene la pose fija de
    // esa expresión (con su respiración), que es lo que de verdad transmite
    // "cansado" o "con sueño" sin fingir un gesto que el PNG no tiene.
    if (datos.expresionSustituta && datos.bucle) {
      return this.expresion(datos.expresionSustituta);
    }

    this._reproducirClip(nombre, datos, { bucle: bucle ?? datos.bucle });
    return this;
  }

  _reproducirClip(nombre, datos, { bucle }) {
    const clave = `max__${datos.estado}__${datos.accion}`;
    if (!this.scene.anims.exists(clave)) {
      this.scene.anims.create({
        key: clave,
        frames: datos.fotogramas.map((f) => ({ key: f.pagina, frame: f.id })),
        frameRate: datos.fps,
        repeat: bucle ? -1 : 0
      });
    }

    this._detenerRespiracion();
    this.sprite.setOrigin(0.5, LINEA_PISO_ANIMACION / ALTO_LIENZO_ANIMACION);
    const signo = this.sprite.flipX ? -1 : 1;
    this.sprite.setScale(signo * this.escalaAnimacion, this.escalaAnimacion);
    this.animacionActual = nombre;
    this._datosAnimacionActual = datos;
    this.sprite.play({ key: clave, repeat: bucle ? -1 : 0 });
  }

  _alTerminarClip(claveAnimacion) {
    const datos = this._datosAnimacionActual;
    if (!datos) return;
    const esperada = `max__${datos.estado}__${datos.accion}`;
    if (claveAnimacion !== esperada) return;

    if (datos.expresionSustituta) this.expresion(datos.expresionSustituta);
    else this.idle();

    const callback = this._alTerminarExterno;
    this._alTerminarExterno = null;
    callback?.();
  }

  detenerAnimacion() {
    this.sprite.anims.stop();
    this.animacionActual = null;
    return this;
  }

  // --- Voz -------------------------------------------------------------------

  // Habla en bucle mientras dura esa voz en AudioManager (cola única del
  // juego, §3.2/§3.4 de ARQUITECTURA.md: nunca se solapa) y vuelve a idle
  // cuando AudioManager avisa que terminó.
  hablar(audioId) {
    this.play('hablar', { bucle: true });
    audioManager.decir(audioId, { alTerminar: () => this.idle() });
    return this;
  }

  // --- Esquivar y saltar -------------------------------------------------

  // 'izq' usa la pose tal como está dibujada (M6 se grabó esquivando a la
  // izquierda); 'der' es su espejo con flipX, como indica el LEEME de
  // Fase 3 ("game may mirror for right").
  esquivar(lado, { alTerminar } = {}) {
    this.sprite.setFlipX(lado === 'der');
    return this.play('esquivar', { bucle: false, alTerminar });
  }

  // La altura del salto ya está en la animación (el personaje sube y baja
  // dentro de sus propios 640x800): aquí solo se encoge la sombra mientras
  // dura, sin sumar ningún desplazamiento vertical propio del actor.
  saltar({ alTerminar } = {}) {
    const datos = animacion(this.estado, 'saltar');
    const duracionMs = datos ? (datos.fotogramas.length / datos.fps) * 1000 : 1000;
    this.tweenSombra?.remove();
    this.tweenSombra = this.scene.tweens.add({
      targets: this.sombra,
      scaleX: 0.55,
      scaleY: 0.4,
      alpha: 0.16,
      duration: duracionMs / 2,
      yoyo: true,
      ease: 'Sine.easeInOut'
    });
    return this.play('saltar', { bucle: false, alTerminar });
  }

  // --- Transformación ------------------------------------------------------

  // Delgado -> musculoso con un rebote y un único destello suave (tope del
  // encargo: máximo 3 destellos por segundo — aquí hay uno solo).
  transformar({ duracionMs = 900, alTerminar } = {}) {
    if (this.estado === 'musculoso') {
      alTerminar?.();
      return this;
    }
    this.detenerAnimacion();
    this._detenerRespiracion();
    const mitad = duracionMs / 2;

    const destello = this.scene.add
      .ellipse(this.sprite.x, this.sprite.y - this.alto / 2, this.alto * 0.9, this.alto * 1.05, 0xffffff, 0)
      .setDepth((this.sprite.depth || 0) + 1);

    this.scene.tweens.add({
      targets: this.sprite,
      scaleY: this.escalaBase * 0.96,
      duration: mitad * 0.4,
      ease: 'Sine.easeInOut',
      yoyo: true,
      onYoyo: () => {
        this.estado = 'musculoso';
        this._contarPaginasTrasTransformar();
        this._mostrarFotogramaBase(fotogramaBase('musculoso', this.vista));
        this.scene.tweens.add({ targets: destello, alpha: { from: 0, to: 0.55 }, duration: 110, yoyo: true, onComplete: () => destello.destroy() });
      },
      onComplete: () => {
        this.scene.tweens.add({
          targets: this.sprite,
          scaleX: { from: (this.sprite.flipX ? -1 : 1) * this.escalaBase * 1.05, to: (this.sprite.flipX ? -1 : 1) * this.escalaBase },
          scaleY: { from: this.escalaBase * 1.05, to: this.escalaBase },
          duration: mitad,
          ease: 'Back.easeOut',
          onComplete: () => {
            this._iniciarRespiracion();
            alTerminar?.();
          }
        });
      }
    });
    return this;
  }

  // Al pasar a musculoso, este actor ya no necesita las páginas de
  // "delgado" y sí necesita las suyas: se reajusta la cuenta de
  // referencias para que destruir() libere lo correcto más adelante.
  _contarPaginasTrasTransformar() {
    const estadoAnterior = 'delgado';
    for (const pagina of paginasDeEstado(estadoAnterior)) {
      if (GRUPOS_POR_ESTADO.musculoso.includes(pagina.grupo) || pagina.grupo === 'max-base') continue;
      referenciasPorPagina.set(pagina.clave, (referenciasPorPagina.get(pagina.clave) || 1) - 1);
    }
    for (const pagina of paginasDeEstado('musculoso')) {
      referenciasPorPagina.set(pagina.clave, (referenciasPorPagina.get(pagina.clave) || 0) + 1);
    }
  }

  // --- Sustitutos de transición (girar, acostar, despertar) ---------------

  // Sustituto de D6/girar: estrecha el actor hasta scaleX≈0, cambia a la
  // base posterior en ese instante (cuando no hay nada que ver) y vuelve a
  // abrirse — mismo truco sin parpadeo que usa el Max procedural.
  girar({ duracionMs = 350, alTerminar } = {}) {
    this.detenerAnimacion();
    this._detenerRespiracion();
    const escalaXFinal = this.sprite.scaleX;
    const mitad = duracionMs / 2;

    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: 0,
      duration: mitad,
      ease: 'Sine.easeIn',
      onComplete: () => {
        this.vista = this.vista === 'posterior' ? 'frontal' : 'posterior';
        this._mostrarFotogramaBase(fotogramaBase(this.estado, this.vista), { aplicarEscala: false });
        this.scene.tweens.add({
          targets: this.sprite,
          scaleX: escalaXFinal,
          duration: mitad,
          ease: 'Sine.easeOut',
          onComplete: () => {
            this._iniciarRespiracion();
            alTerminar?.();
          }
        });
      }
    });
    return this;
  }

  // Sustituto de M14/acostarse: rota 90° hacia la pose de "dormir" (M15).
  acostar({ duracionMs = 800, alTerminar } = {}) {
    this.detenerAnimacion();
    this._detenerRespiracion();
    this.scene.tweens.add({
      targets: this.sprite,
      angle: 90,
      duration: duracionMs,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.play('dormir', { bucle: true });
        alTerminar?.();
      }
    });
    return this;
  }

  // Sustituto de M16/despertar: lo mismo al revés, y vuelve a idle.
  despertar({ duracionMs = 800, alTerminar } = {}) {
    this.detenerAnimacion();
    this.scene.tweens.add({
      targets: this.sprite,
      angle: 0,
      duration: duracionMs,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.idle();
        alTerminar?.();
      }
    });
    return this;
  }

  // --- Modo debug (tecla D; la escena decide cuándo llamar esto) ----------

  dibujarDepuracion(graphics) {
    const { x, y } = this.sprite;
    graphics.lineStyle(2, 0x3ecf6e, 0.9);
    graphics.lineBetween(x - 70, y, x + 70, y);
    graphics.fillStyle(0xffd166, 1);
    graphics.fillCircle(x, y, 5);
  }

  get etiquetaDepuracion() {
    return `${this.estado} · ${this.vista} · ${this.animacionActual || 'reposo'}`;
  }
}
