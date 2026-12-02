import audioManager from '../audio/AudioManager.js';
import {
  ALIAS_EXPRESION,
  DESVIO_PIES,
  EXPRESIONES,
  FACTOR_ESCALA_ANIMACION_SOBRE_BASE,
  GRUPOS_POR_ESTADO,
  LIENZO_ANIMACION,
  LIENZO_MAX,
  PAGINAS_ATLAS,
  PIVOTE_MAX,
  VISTAS_BASE,
  animacion,
  fotogramaBase,
  fotogramaExpresion,
  paginasDeAcciones,
  ubicacionFotograma
} from '../data/maxAnimaciones.js';

const ESTADOS = ['delgado', 'musculoso'];
const EXPRESION_DE_LA_BASE = 'alegria';
const RESPIRACION_MS = 2800;
const RESPIRACION_ESCALA = 1.015;
const GIRO_MS = 460;

// Escala del sprite de clip dentro del lienzo común: los fotogramas de
// animación vienen a 0,64x el tamaño de las bases, así que se agrandan para
// que Max mida lo mismo esté quieto o animado (Tarea 4 del encargo).
const ESCALA_CLIP = 1 / FACTOR_ESCALA_ANIMACION_SOBRE_BASE;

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

// Max, el personaje protagonista: PNG ilustrados de la entrega de arte
// (Fases 1-3) montados sobre el lienzo común de 1000 × 1250 con el pivote en
// la línea de pies (ARQUITECTURA.md §4.1, decisión D1).
//
// Cómo funciona, en tres ideas:
//
// 1. El contenedor `lienzo` se coloca en el pivote y se escala UNA vez. Todo
//    lo que cuelga de él —el cuerpo, los 16 overlays, la cuadrícula del modo
//    técnico— vive en coordenadas de lienzo, así que la alineación queda
//    garantizada por construcción y no por medir con cuidado.
// 2. Dentro hay un solo sprite. Una pose fija (base o expresión) usa el
//    lienzo de 1000 × 1250 con los pies en y = 1190; un clip usa el de
//    640 × 800 con los pies en y = 760 y se agranda 1/0,64. Las dos cosas se
//    anclan al MISMO punto del lienzo, de modo que Max no da un salto al
//    pasar de estar quieto a moverse.
// 3. Lo que el arte no entregó no se inventa: `maxAnimaciones.js` dice qué
//    acción es real, cuál es provisional y cuál se resuelve con un
//    sustituto o con un tween (girar, acostarse, despertar).
//
// Las escenas no tocan nada de esto: piden estado, orientación, expresión y
// animación.
// Qué movimiento de cuerpo entero acompaña a cada acción. Es una tabla y no
// un `switch` dentro del método para que se vea de un vistazo cuáles tienen
// acompañamiento y cuáles no: las que faltan se reproducen tal cual.
const ACOMPANAMIENTOS = {
  bailar: (actor) => actor._balancearBaile(),
  correr: (actor) => actor._rebotarCarrera(),
  celebrar: (actor) => actor._saltitosCelebracion(),
  flexionar: (actor) => actor._saltitosCelebracion()
};

export default class MaxActor {
  static get LIENZO() {
    return LIENZO_MAX;
  }

  // Carga solo las páginas de atlas que la escena va a usar.
  //
  // `acciones` es la forma recomendada: trae las bases, las expresiones y
  // exactamente las páginas de esos clips. `estados` carga todo lo de un
  // estado físico y se reserva para el banco de pruebas, que sí los usa
  // todos.
  // La cuenta de referencias es de la ESCENA que precarga, no del actor.
  //
  // Tiene que serlo: `scene.textures` es global al juego y Phaser arranca la
  // escena nueva antes de apagar la vieja. Con la cuenta en el actor, al
  // pasar de una etapa a otra ocurría esto: la etapa nueva veía las páginas
  // ya cargadas y no las pedía, la vieja se apagaba después, soltaba su
  // actor, la cuenta llegaba a cero y borraba las texturas — y la etapa
  // nueva se quedaba dibujando el cuadro rosa de «textura ausente».
  // Contando por escena, la etapa nueva suma su referencia en `preload`,
  // que es antes de que la vieja se apague, y no se borra nada.
  static precargar(escena, { estado = null, estados = null, acciones = null } = {}) {
    const paginas =
      acciones && estado
        ? paginasDeAcciones(estado, acciones)
        : (estados || [estado || 'delgado']).flatMap((e) => paginasDeEstado(e));

    const vistos = new Set();
    for (const pagina of paginas) {
      if (vistos.has(pagina.clave)) continue;
      vistos.add(pagina.clave);
      referenciasPorPagina.set(pagina.clave, (referenciasPorPagina.get(pagina.clave) || 0) + 1);
      if (!escena.textures.exists(pagina.clave)) escena.load.atlas(pagina.clave, pagina.imagen, pagina.json);
    }

    escena.events.once('shutdown', () => MaxActor._soltarPaginas(escena, vistos));
  }

  static _soltarPaginas(escena, claves) {
    let seBorroAlguna = false;
    for (const clave of claves) {
      const cuenta = (referenciasPorPagina.get(clave) || 0) - 1;
      if (cuenta > 0) {
        referenciasPorPagina.set(clave, cuenta);
        continue;
      }
      referenciasPorPagina.delete(clave);
      if (escena.textures.exists(clave)) {
        escena.textures.remove(clave);
        seBorroAlguna = true;
      }
    }

    // Hallazgo 9 del segundo encargo: «al volver al inicio, la pantalla se
    // queda en negro». Pasaba porque `anims.create` (en `_reproducirClip`)
    // resuelve y GUARDA los objetos Frame de Phaser al crear la animación,
    // no por clave: si después se borra la página de más arriba, esos
    // objetos quedan apuntando a una textura destruida (`source: null`).
    // La próxima vez que alguien reproduzca esa animación —por ejemplo,
    // Max saludando de nuevo en la portada—, Phaser lee `sourceSize` de un
    // Frame sin `source` y la escena entera revienta a mitad de `create()`,
    // antes de dibujar nada: de ahí la pantalla negra. Si de verdad se borró
    // alguna página, las animaciones de Max quedan obsoletas y hay que
    // tirarlas: `_reproducirClip` las vuelve a crear frescas la próxima vez
    // que se pidan, ya con los Frame de la textura recién cargada.
    if (seBorroAlguna) {
      for (const clave of [...escena.anims.anims.keys()]) {
        if (clave.startsWith('max__')) escena.anims.remove(clave);
      }
    }
  }

  // `escala` convierte lienzo -> pantalla, igual que la escala del Max
  // procedural. `alto` es una comodidad para el banco de pruebas: la altura
  // del personaje en píxeles de pantalla.
  constructor(
    escena,
    {
      origen = { x: 0, y: 0 },
      escala = null,
      alto = null,
      vista = 'frontal',
      estado = 'delgado',
      expresion = EXPRESION_DE_LA_BASE,
      espejo = false,
      sombra = false,
      animarAlHablar = true,
      reposo = 'idle'
    } = {}
  ) {
    this.escena = escena;
    this.origen = { ...origen };
    this.escala = escala ?? (alto ? alto / LIENZO_MAX.alturaPersonaje : 1);
    this.estado = ESTADOS.includes(estado) ? estado : 'delgado';
    this.vista = vista;
    this.espejo = espejo;
    this.expresion = expresion;
    // Si la escena tiene overlays musculares puestos (la etapa de zonas),
    // animar el habla los escondería: están recortados contra la pose base
    // y no contra los fotogramas del clip. Esas escenas apagan esto y Max
    // habla sosteniendo su pose.
    this.animarAlHablar = animarAlHablar;
    // A qué vuelve Max cuando termina de hacer algo: a su clip de idle (lo
    // normal, Max respira dibujado) o a la pose fija (las etapas con
    // overlays musculares encima, que solo encajan sobre la pose base).
    this.reposo = reposo;
    this.vocesEnCurso = 0;
    this.animacionActual = null;
    this.girando = false;
    this.tweenGiro = null;
    this.tweenRespiracion = null;
    this.tweenSombra = null;
    this.tweensTransformacion = [];
    this.tweensGesto = [];
    // Movimiento procedural que se SUMA a la pose dibujada: desplazamiento
    // en pantalla, aplastado/estirado e inclinación. Existe porque el arte
    // entregado apenas se mueve —el clip de saltar son doce fotogramas casi
    // idénticos— y sin esto Max no se quita de en medio de un obstáculo.
    // Hallazgos 6 y 11 del encargo.
    this.gesto = { x: 0, y: 0, escalaX: 1, escalaY: 1, angulo: 0 };
    this.musculosVisibles = new Set();
    this._datosClipActual = null;
    this._alTerminarExterno = null;
    this.destruido = false;

    this.lienzo = escena.add.container(0, 0);
    this._colocarLienzo();

    // Capa de sombra: opcional porque no todas las escenas la quieren (Max
    // acostado en la etapa de descanso no proyecta una sombra de pie).
    this.sombra = sombra
      ? escena.add.ellipse(0, 6 / this.escala, LIENZO_MAX.alturaPersonaje * 0.42, LIENZO_MAX.alturaPersonaje * 0.1, 0x000000, 0.28)
      : null;
    if (this.sombra) this.lienzo.add(this.sombra);

    const idInicial = fotogramaBase(this.estado, this.vista);
    this.sprite = escena.add.sprite(0, 0, ubicacionFotograma(idInicial)?.pagina, idInicial);
    this.lienzo.add(this.sprite);

    // Los overlays musculares cuelgan de su propia capa, encima del cuerpo:
    // así una zona recuperada no queda tapada por el PNG del cuerpo ni se
    // reordena cada vez que cambia el fotograma.
    this.capaMusculos = escena.add.container(0, 0);
    this.lienzo.add(this.capaMusculos);

    this._mostrarPose(idInicial);
    this.aplicarEspejo();

    this.sprite.on('animationcomplete', (animacionFinalizada) => this._alTerminarClip(animacionFinalizada.key));

    // Arranca ya en su reposo: el idle dibujado, o la pose base con
    // respiración si la escena lo pidió así.
    this.volverAReposo();
  }

  // --- Descarga de texturas -------------------------------------------------

  // Destruir un actor NO libera texturas: de eso se encarga el `shutdown` de
  // la escena que las precargó (ver `precargar`). Una misma escena puede
  // tener dos actores —el banco de pruebas tiene dos Max— y el primero en
  // morir no puede llevarse el atlas del otro.
  destruir() {
    if (this.destruido) return;
    this.destruido = true;
    this.detenerAnimacion({ volverAReposo: false });
    this._detenerRespiracion();
    this.tweenSombra?.remove();
    this.tweenGiro?.remove();
    this.tweenGiro = null;
    this.girando = false;
    this.cancelarGesto({ reposar: false });
    this.lienzo?.destroy();
    this.sprite = null;
    this.lienzo = null;
  }

  // --- Colocación ----------------------------------------------------------

  setPosicion(x, y) {
    this.origen = { x, y };
    this._colocarLienzo();
    return this;
  }

  // El lienzo se coloca `DESVIO_PIES` por debajo del origen declarado: la
  // entrega dibuja la suela de Max unos píxeles por encima de su línea de
  // pies nominal, y sin esta corrección Max flotaría sobre el suelo de cada
  // escena. Es un desplazamiento del lienzo entero, así que los overlays y
  // la cuadrícula del modo técnico viajan con él.
  _colocarLienzo() {
    this.lienzo.setPosition(
      this.origen.x + this.gesto.x,
      this.origen.y + this.gesto.y + DESVIO_PIES * this.escala
    );
  }

  setEscala(escala) {
    this.escala = escala;
    this._colocarLienzo();
    this.aplicarEspejo();
    return this;
  }

  setVisible(visible) {
    this.lienzo.setVisible(visible);
    return this;
  }

  setProfundidad(valor) {
    this.lienzo.setDepth(valor);
    return this;
  }

  // El espejo se aplica al lienzo entero, no al sprite: así los overlays y
  // la cuadrícula del modo técnico se reflejan con él.
  aplicarEspejo() {
    const signo = this.espejo ? -1 : 1;
    this.lienzo.setScale(signo * this.escala * this.gesto.escalaX, this.escala * this.gesto.escalaY);
    this.lienzo.setAngle(this.gesto.angulo);
    return this;
  }

  // Vuelve a colocar el lienzo con el gesto actual. Lo llaman los tweens de
  // gesto en cada paso: es un único punto por el que pasa todo el
  // movimiento procedural, igual que `Lienzo.aPantalla` es el único sitio
  // donde se convierten coordenadas (decisión D8).
  _aplicarGesto() {
    this._colocarLienzo();
    this.aplicarEspejo();
    return this;
  }

  cancelarGesto({ reposar = true } = {}) {
    this.tweensGesto.forEach((tween) => tween?.remove());
    this.tweensGesto = [];
    if (reposar) {
      this.gesto = { x: 0, y: 0, escalaX: 1, escalaY: 1, angulo: 0 };
      this._aplicarGesto();
    }
    return this;
  }

  get x() {
    return this.lienzo.x;
  }

  get y() {
    return this.lienzo.y;
  }

  // Un punto del lienzo común (las anclas de src/data/muscles.js, por
  // ejemplo) en píxeles de pantalla. Lo usan los globos de diálogo para
  // apuntar el rabito al pecho de Max sin repetir la aritmética del pivote
  // en seis escenas.
  puntoDelLienzo([x, y]) {
    const signo = this.espejo ? -1 : 1;
    return {
      x: this.lienzo.x + signo * (x - PIVOTE_MAX[0]) * this.escala,
      y: this.lienzo.y + (y - PIVOTE_MAX[1]) * this.escala
    };
  }

  get tamanoLienzo() {
    return { ancho: LIENZO_MAX.ancho, alto: LIENZO_MAX.alto };
  }

  // Caja que ocupa el lienzo en pantalla; la usa el modo de depuración.
  get cajaEnPantalla() {
    return {
      x: this.origen.x - PIVOTE_MAX[0] * this.escala,
      y: this.lienzo.y - PIVOTE_MAX[1] * this.escala,
      ancho: LIENZO_MAX.ancho * this.escala,
      alto: LIENZO_MAX.alto * this.escala
    };
  }

  // --- Poses fijas (bases y expresiones) ------------------------------------

  // Coloca un fotograma de pose fija: lienzo de 1000 × 1250 anclado a la
  // línea de pies. `aplicarEscala: false` lo usa el giro a mitad de tween,
  // cuando el scaleX ya está a 0 y no se debe pisar.
  _mostrarPose(idFotograma, { aplicarEscala = true } = {}) {
    const ubicacion = ubicacionFotograma(idFotograma);
    if (!ubicacion) {
      avisarUnaVez(`sin-fotograma-${idFotograma}`, `no se encontró el fotograma "${idFotograma}" en ningún atlas.`);
      return this;
    }
    this.sprite.anims.stop();
    this.sprite.setTexture(ubicacion.pagina, idFotograma);
    this.sprite.setOrigin(0.5, LIENZO_MAX.lineaSuelo / LIENZO_MAX.alto);
    this.sprite.setPosition(0, 0);
    if (aplicarEscala) this.sprite.setScale(1, 1);
    this.animacionActual = null;
    this._datosClipActual = null;
    this.capaMusculos.setVisible(true);
    return this;
  }

  // Pose de reposo: la expresión vigente si existe para este estado, y si no
  // la base de la vista actual (la base YA es la cara de alegría, por eso
  // 'alegria' no tiene archivo propio).
  _poseDeReposo() {
    const nombre = ALIAS_EXPRESION[this.expresion] || this.expresion;
    if (nombre !== EXPRESION_DE_LA_BASE && EXPRESIONES[this.estado]?.includes(nombre)) {
      return fotogramaExpresion(this.estado, nombre);
    }
    return fotogramaBase(this.estado, this.vista);
  }

  // Expresión: una pose fija distinta de la base. Las expresiones solo
  // existen de frente (Fase 2), así que pedir una estando de espaldas
  // giraría a Max sin avisar: en ese caso se queda la base posterior.
  setExpresion(nombre) {
    const real = ALIAS_EXPRESION[nombre] || nombre;
    if (real !== EXPRESION_DE_LA_BASE && !EXPRESIONES[this.estado]?.includes(real)) {
      avisarUnaVez(`expresion-${this.estado}-${real}`, `la expresión "${real}" no existe para ${this.estado}; se usa la base.`);
      this.expresion = EXPRESION_DE_LA_BASE;
    } else {
      this.expresion = real;
    }
    this.detenerAnimacion({ volverAReposo: false });
    this._mostrarPose(this.vista === 'frontal' ? this._poseDeReposo() : fotogramaBase(this.estado, this.vista));
    this._iniciarRespiracion();
    return this;
  }

  // Nombre del encargo para lo mismo.
  expresionDe(nombre) {
    return this.setExpresion(nombre);
  }

  // Respiración de las poses fijas. Los clips no la llevan: ya respiran
  // ellos (idle son 8 fotogramas dibujados), y encimarle un tween de escala
  // haría que Max "latiera" dos veces a la vez.
  _iniciarRespiracion() {
    this._detenerRespiracion();
    if (this.animacionActual) return;
    this.tweenRespiracion = this.escena.tweens.add({
      targets: this.sprite,
      scaleX: { from: 1, to: RESPIRACION_ESCALA },
      scaleY: { from: 1, to: RESPIRACION_ESCALA },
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

  // --- Estado físico y orientación ------------------------------------------

  // Cambio de estado pedido desde fuera. Gana a una transformación en
  // marcha: si el facilitador reinicia la etapa justo mientras Max se
  // transforma, el tween terminaría después y lo dejaría musculoso con el
  // progreso a cero.
  setEstadoFisico(estado) {
    this.cancelarTransformacion();
    return this._cambiarEstado(estado);
  }

  // El cambio en sí, sin cancelar nada: lo usa también la transformación,
  // que no puede cancelarse a sí misma a mitad del gesto.
  _cambiarEstado(estado) {
    if (!ESTADOS.includes(estado) || estado === this.estado) return this;
    // No se tocan referencias de textura: las páginas de los dos estados
    // las precargó la escena (una etapa que transforma a Max pide los dos),
    // y es su `shutdown` quien las suelta.
    this.estado = estado;
    this.detenerAnimacion({ volverAReposo: false });
    this._mostrarPose(this._poseDeReposo());
    this._iniciarRespiracion();
    return this;
  }

  setOrientacion(vista, { espejo = false } = {}) {
    if (!VISTAS_BASE[this.estado]?.includes(vista)) {
      avisarUnaVez(`vista-${vista}`, `la vista "${vista}" no existe en el arte ilustrado; se ignora.`);
      return this;
    }
    this.vista = vista;
    this.espejo = espejo;
    this.detenerAnimacion({ volverAReposo: false });
    this._mostrarPose(this._poseDeReposo());
    this.aplicarEspejo();
    this._iniciarRespiracion();
    return this;
  }

  // Giro entre frontal y posterior (sustituto de D6, que la Fase 3 no
  // entregó). Max se estrecha hasta quedar de canto, cambia de vista en ese
  // instante —cuando no hay nada que ver— y vuelve a abrirse. No hay
  // parpadeo: ninguna propiedad va y vuelve más de una vez.
  //
  // `alCambiar` se llama justo en el punto de canto: es donde la escena
  // vuelve a montar los overlays de la vista nueva.
  girarA(vista, { duracionMs = GIRO_MS, movimientoReducido = false, alCambiar = null, alTerminar = null } = {}) {
    if (vista === this.vista) {
      alCambiar?.();
      alTerminar?.();
      return this;
    }

    if (movimientoReducido) {
      this.setOrientacion(vista, { espejo: this.espejo });
      alCambiar?.();
      alTerminar?.();
      return this;
    }

    this.detenerAnimacion({ volverAReposo: false });
    this._detenerRespiracion();

    const signo = () => (this.espejo ? -1 : 1) * this.escala;
    const canto = { factor: 1 };
    const aplicar = () => this.lienzo.setScale(signo() * canto.factor, this.escala);
    const mitad = duracionMs / 2;

    this.girando = true;
    this.tweenGiro = this.escena.tweens.add({
      targets: canto,
      factor: 0.06,
      duration: mitad,
      ease: 'Sine.easeIn',
      onUpdate: aplicar,
      onComplete: () => {
        this.vista = vista;
        this._mostrarPose(this._poseDeReposo());
        aplicar();
        alCambiar?.();
        this.tweenGiro = this.escena.tweens.add({
          targets: canto,
          factor: 1,
          duration: mitad,
          ease: 'Sine.easeOut',
          onUpdate: aplicar,
          onComplete: () => {
            this.girando = false;
            this.tweenGiro = null;
            this.aplicarEspejo();
            this._iniciarRespiracion();
            alTerminar?.();
          }
        });
      }
    });
    return this;
  }

  // Alterna frontal <-> posterior (API corta del encargo).
  girar(opciones = {}) {
    return this.girarA(this.vista === 'posterior' ? 'frontal' : 'posterior', opciones);
  }

  // Corta un giro a medias y deja a Max abierto del todo. Lo necesita el
  // reinicio del facilitador: si alguien pulsa «reiniciar» justo mientras
  // Max da la vuelta, la etapa no puede quedarse con el personaje de canto.
  cancelarGiro() {
    if (!this.tweenGiro) return this;
    this.tweenGiro.remove();
    this.tweenGiro = null;
    this.girando = false;
    this.aplicarEspejo();
    this._iniciarRespiracion();
    return this;
  }

  // --- Animaciones -----------------------------------------------------------

  idle() {
    return this.play('idle', { bucle: true });
  }

  // `nombre`: cualquiera de las 22 acciones de maxAnimaciones.js. Si falta o
  // es provisional, se avisa una sola vez por consola y se usa el sustituto
  // — nunca rompe el juego.
  play(nombre, { bucle, alTerminar } = {}) {
    const datos = animacion(this.estado, nombre);
    if (!datos) {
      avisarUnaVez(`sin-animacion-${this.estado}-${nombre}`, `no existe "${nombre}" para ${this.estado}; se ignora.`);
      alTerminar?.();
      return this;
    }
    if (datos.tipo === 'transicion') {
      avisarUnaVez(`transicion-${this.estado}-${nombre}`, `"${nombre}" es una transición; usa girar()/acostar()/despertar().`);
      alTerminar?.();
      return this;
    }
    if (datos.provisional) {
      avisarUnaVez(`provisional-${this.estado}-${nombre}`, `"${nombre}" es provisional — ${datos.motivo}`);
    }

    // Sustituto "idle/hablar + expresión": no hay capa de cara separada en
    // el arte plano, así que en vez de animar se sostiene la pose fija de
    // esa expresión (con su respiración), que es lo que de verdad transmite
    // "cansado" o "con sueño" sin fingir un gesto que el PNG no tiene.
    if (datos.expresionSustituta && datos.bucle) {
      this.setExpresion(datos.expresionSustituta);
      alTerminar?.();
      return this;
    }

    this._alTerminarExterno = alTerminar || null;
    this._reproducirClip(nombre, datos, { bucle: bucle ?? datos.bucle });
    return this;
  }

  // Compatibilidad con el contrato que ya usaban las escenas. El arte
  // ilustrado no tiene amortiguación de movimiento por pista: con
  // `prefers-reduced-motion` lo que se hace es quedarse en la pose de
  // reposo en vez de reproducir el clip, que es la versión sobria honesta
  // de "menos movimiento" cuando los fotogramas vienen dibujados.
  reproducirAnimacion(nombre, { movimientoReducido = false, alTerminar = null } = {}) {
    const datos = animacion(this.estado, nombre);
    if (movimientoReducido && datos?.tipo === 'clip' && !datos.bucle) {
      this.detenerAnimacion();
      alTerminar?.();
      return this;
    }
    return this.play(nombre, { alTerminar: alTerminar || undefined });
  }

  _reproducirClip(nombre, datos, { bucle }) {
    const clave = `max__${datos.estado}__${datos.accion}`;
    if (!this.escena.anims.exists(clave)) {
      this.escena.anims.create({
        key: clave,
        frames: datos.fotogramas.map((f) => ({ key: f.pagina, frame: f.id })),
        frameRate: datos.fps,
        repeat: bucle ? -1 : 0
      });
    }

    this._detenerRespiracion();
    // Un overlay recortado contra la base no encaja sobre un fotograma de
    // clip (otra pose, otro lienzo): mientras Max se mueve, los músculos ya
    // están dibujados en el propio fotograma.
    this.capaMusculos.setVisible(false);
    this.sprite.setOrigin(0.5, LIENZO_ANIMACION.lineaSuelo / LIENZO_ANIMACION.alto);
    this.sprite.setPosition(0, 0);
    this.sprite.setScale(ESCALA_CLIP, ESCALA_CLIP);
    this.animacionActual = nombre;
    this._datosClipActual = datos;
    this.sprite.play({ key: clave, repeat: bucle ? -1 : 0 });
  }

  _alTerminarClip(claveAnimacion) {
    const datos = this._datosClipActual;
    if (!datos) return;
    if (claveAnimacion !== `max__${datos.estado}__${datos.accion}`) return;

    // El callback se recoge ANTES de volver al reposo: volver al reposo
    // puede arrancar el clip de idle, y ese `play` pisaría la referencia
    // dejando la animación sin aviso de fin.
    const callback = this._alTerminarExterno;
    this._alTerminarExterno = null;

    if (datos.expresionSustituta) this.setExpresion(datos.expresionSustituta);
    else this.volverAReposo();

    callback?.();
  }

  detenerAnimacion({ volverAReposo = true } = {}) {
    // `anims` puede no existir si Phaser ya destruyó el sprite: al cerrar
    // una escena, el evento `shutdown` llega DESPUÉS de vaciar su lista de
    // dibujo, y ahí es donde las escenas llaman a destruir().
    this.sprite?.anims?.stop();
    this.animacionActual = null;
    this._datosClipActual = null;
    this._alTerminarExterno = null;
    if (volverAReposo) this.volverAReposo();
    return this;
  }

  // Vuelve a lo que corresponda cuando Max no está haciendo nada.
  //
  // La expresión manda: si la escena le puso cara de sed o de cansancio, el
  // reposo es esa pose, no el idle, porque el clip de idle borraría la cara
  // (en el arte ilustrado no hay capa de rostro separada). Sin expresión,
  // vuelve al idle dibujado, o a la pose base en las etapas que lo piden.
  volverAReposo() {
    const expresionPuesta = (ALIAS_EXPRESION[this.expresion] || this.expresion) !== EXPRESION_DE_LA_BASE;
    if (!expresionPuesta && this.reposo === 'idle' && this.vista === 'frontal' && animacion(this.estado, 'idle')) {
      return this.play('idle', { bucle: true });
    }
    this._mostrarPose(this._poseDeReposo());
    this._iniciarRespiracion();
    return this;
  }

  // --- Voz -------------------------------------------------------------------

  // Habla mientras dura esa voz y vuelve a su pose cuando termina.
  //
  // La cola de voz del juego es única y nunca solapa (ARQUITECTURA.md §3.2
  // y §3.4), pero sí encadena: una escena puede pedir dos frases seguidas y
  // la segunda empieza justo cuando acaba la primera. Por eso se cuentan
  // las voces en curso en vez de volver a la pose al terminar cada una: si
  // se hiciera así, Max cerraría la boca entre frase y frase de la misma
  // parrafada.
  hablar(idAudio, { categoria = 'instruccion', texto = '', prioridad = 'normal', gesto = true, alTerminar = null } = {}) {
    // `gesto: false` para las frases que suenan mientras Max está haciendo
    // otra cosa que no se puede interrumpir: bebiendo, o dormido en la
    // cama. Ahí se oye la voz pero el cuerpo sigue a lo suyo, que es lo
    // contrario de lo que haría un clip de hablar encima.
    const animar = this.animarAlHablar && gesto;
    if (animar) {
      this.vocesEnCurso += 1;
      this.play('hablar', { bucle: true });
    }

    audioManager.decir(idAudio, {
      categoria,
      texto,
      prioridad,
      alTerminar: () => {
        if (animar) {
          this.vocesEnCurso = Math.max(0, this.vocesEnCurso - 1);
          // Solo se vuelve al reposo si Max SIGUE hablando: entre que
          // empezó la frase y terminó, la escena pudo mandarlo a beber, a
          // saltar o a dormir, y la voz no tiene por qué arrancarlo de
          // ahí. (La escena también pudo cerrarse, de ahí el `scene`.)
          const sigueHablando = this.animacionActual === 'hablar';
          if (this.vocesEnCurso === 0 && sigueHablando && this.sprite?.scene) this.volverAReposo();
        }
        alTerminar?.();
      }
    });
    return this;
  }

  // Corta el habla sin tocar la cola de voz (de eso se encarga la escena con
  // audioManager.detenerVoz): deja a Max en su pose de reposo.
  dejarDeHablar() {
    this.vocesEnCurso = 0;
    if (this.animacionActual === 'hablar') this.volverAReposo();
    return this;
  }

  // --- Esquivar y saltar -------------------------------------------------

  // 'izq' usa la pose tal como está dibujada (M6 se grabó esquivando a la
  // izquierda); 'der' es su espejo, como indica el LEEME de Fase 3
  // ("game may mirror for right").
  esquivar(lado, { alTerminar } = {}) {
    // El espejo se deshace al terminar. Si se quedara puesto, el siguiente
    // reto del circuito saldría reflejado: Max correría, se agacharía y
    // bailaría al revés durante el resto de la etapa.
    const espejoPrevio = this.espejo;
    this.espejo = lado === 'der';
    this.aplicarEspejo();
    return this.play('esquivar', {
      bucle: false,
      alTerminar: () => {
        this.espejo = espejoPrevio;
        this.aplicarEspejo();
        alTerminar?.();
      }
    });
  }

  // Salto con arco de verdad (hallazgo 6: «los obstáculos no los está
  // esquivando, las imágenes pasan por encima del personaje»).
  //
  // El clip entregado NO levanta a Max del suelo: son doce fotogramas con
  // una diferencia mínima entre ellos, se ve en la hoja de contacto de
  // docs/capturas-arte. Así que la altura la pone el actor moviendo el
  // lienzo y el clip aporta la pose. El resultado tiene las cuatro partes
  // que hacen que un salto se lea: anticipación (se encoge), impulso (sube
  // estirado), caída y aterrizaje (vuelve a encogerse).
  //
  // `alturaPx` va en píxeles de PANTALLA y no de lienzo: lo que importa es
  // que la suela pase por encima del obstáculo, y el obstáculo se mide en
  // pantalla.
  //
  // `apiceDeSaltoMs` es lo que la escena necesita para sincronizar: cuánto
  // tarda Max en llegar al punto más alto desde que se le pide el salto.
  static apiceDeSaltoMs(duracionMs = 760) {
    return Math.round(duracionMs * 0.18 + duracionMs * 0.41);
  }

  saltar({ alturaPx = 230, duracionMs = 760, alTerminar } = {}) {
    this.cancelarGesto();
    const { tweens } = this.escena;
    const anticipacionMs = duracionMs * 0.18;
    const subidaMs = duracionMs * 0.41;
    const bajadaMs = duracionMs * 0.41;

    this.play('saltar', { bucle: false });

    const aterrizar = () =>
      this.tweensGesto.push(
        tweens.add({
          targets: this.gesto,
          escalaY: 0.9,
          escalaX: 1.08,
          duration: 90,
          yoyo: true,
          ease: 'Sine.easeOut',
          onUpdate: () => this._aplicarGesto(),
          onComplete: () => {
            this.cancelarGesto();
            this.volverAReposo();
            alTerminar?.();
          }
        })
      );

    const caer = () =>
      this.tweensGesto.push(
        tweens.add({
          targets: this.gesto,
          y: 0,
          escalaY: 1,
          escalaX: 1,
          duration: bajadaMs,
          ease: 'Quad.easeIn',
          onUpdate: () => this._aplicarGesto(),
          onComplete: aterrizar
        })
      );

    const impulsar = () =>
      this.tweensGesto.push(
        tweens.add({
          targets: this.gesto,
          y: -alturaPx,
          escalaY: 1.06,
          escalaX: 0.95,
          duration: subidaMs,
          ease: 'Quad.easeOut',
          onUpdate: () => this._aplicarGesto(),
          onComplete: caer
        })
      );

    this.tweensGesto.push(
      tweens.add({
        targets: this.gesto,
        escalaY: 0.88,
        escalaX: 1.07,
        duration: anticipacionMs,
        ease: 'Sine.easeOut',
        onUpdate: () => this._aplicarGesto(),
        onComplete: impulsar
      })
    );

    // La sombra se encoge mientras Max está en el aire: es lo que hace que
    // la altura se lea como altura y no como que la cámara se alejó.
    if (this.sombra) {
      this.tweenSombra?.remove();
      this.tweenSombra = tweens.add({
        targets: this.sombra,
        scaleX: 0.5,
        scaleY: 0.4,
        alpha: 0.14,
        duration: anticipacionMs + subidaMs,
        yoyo: true,
        ease: 'Sine.easeInOut'
      });
    }
    return this;
  }

  // Agacharse de verdad: el clip entregado baja unos pocos píxeles y por
  // debajo de una barrera no pasa. Aquí el actor aplasta el lienzo, que es
  // lo que mete la cabeza bajo el listón.
  static apiceDeAgacharseMs(duracionMs = 700) {
    return Math.round(duracionMs * 0.35);
  }

  agacharse({ profundidad = 0.42, duracionMs = 700, alTerminar } = {}) {
    this.cancelarGesto();
    const { tweens } = this.escena;
    const bajarMs = duracionMs * 0.35;
    const sostenerMs = duracionMs * 0.2;
    const subirMs = duracionMs * 0.45;

    this.play('agacharse', { bucle: false });

    const levantarse = () =>
      this.tweensGesto.push(
        tweens.add({
          targets: this.gesto,
          escalaY: 1,
          escalaX: 1,
          delay: sostenerMs,
          duration: subirMs,
          ease: 'Back.easeOut',
          easeParams: [1.4],
          onUpdate: () => this._aplicarGesto(),
          onComplete: () => {
            this.cancelarGesto();
            this.volverAReposo();
            alTerminar?.();
          }
        })
      );

    this.tweensGesto.push(
      tweens.add({
        targets: this.gesto,
        escalaY: 1 - profundidad,
        escalaX: 1 + profundidad * 0.28,
        duration: bajarMs,
        ease: 'Quad.easeOut',
        onUpdate: () => this._aplicarGesto(),
        onComplete: levantarse
      })
    );
    return this;
  }

  // Paso lateral con inclinación: el cuerpo se va antes que los pies, que es
  // lo que distingue esquivar de teletransportarse. `desplazamientoPx` es el
  // desplazamiento en pantalla y `signo` el lado (+1 = derecha de la
  // pantalla, el MISMO lado al que se mueven los niños, mejora M9).
  static apiceDeEsquivarMs(duracionMs = 520) {
    return Math.round(duracionMs * 0.6);
  }

  esquivarLateral({ desplazamientoPx = 240, signo = 1, duracionMs = 520, alTerminar } = {}) {
    this.cancelarGesto();
    const { tweens } = this.escena;

    // El espejo se deshace al terminar. Si se quedara puesto, el siguiente
    // reto del circuito saldría reflejado: Max correría, se agacharía y
    // bailaría al revés durante el resto de la etapa.
    const espejoPrevio = this.espejo;
    this.espejo = signo > 0;
    this.play('esquivar', { bucle: false });

    const volver = () =>
      this.tweensGesto.push(
        tweens.add({
          targets: this.gesto,
          x: 0,
          angulo: 0,
          delay: duracionMs * 0.25,
          duration: duracionMs * 0.6,
          ease: 'Quad.easeInOut',
          onUpdate: () => this._aplicarGesto(),
          onComplete: () => {
            this.espejo = espejoPrevio;
            this.cancelarGesto();
            this.volverAReposo();
            alTerminar?.();
          }
        })
      );

    this.tweensGesto.push(
      tweens.add({
        targets: this.gesto,
        x: signo * desplazamientoPx,
        angulo: signo * 7,
        duration: duracionMs * 0.6,
        ease: 'Quad.easeOut',
        onUpdate: () => this._aplicarGesto(),
        onComplete: volver
      })
    );
    return this;
  }

  // --- Movimiento de acompañamiento (hallazgo 11) --------------------------

  // «Los movimientos del personaje también [son muy planos]». Lo son de
  // origen: medidos fotograma a fotograma sobre la entrega, el clip de
  // bailar son doce poses casi idénticas, el de saltar no despega del suelo
  // y el de celebrar es una copia exacta del de flexionar. Ninguno de esos
  // clips puede arreglarse con más fotogramas de los mismos dibujos.
  //
  // Lo que sí se puede es añadirles el movimiento del CUERPO ENTERO que les
  // falta: el balanceo del baile, el rebote de la carrera, los saltitos de
  // la celebración. Eso vive aquí, en los mismos `gesto.*` que usan saltar,
  // agacharse y esquivar, y se suma a la pose dibujada en vez de sustituirla.
  //
  // `reproducirConMovimiento` es lo que llaman las escenas: si la acción
  // tiene acompañamiento, lo pone; si no, es exactamente
  // `reproducirAnimacion` y no cambia nada.
  reproducirConMovimiento(nombre, { movimientoReducido = false, alTerminar = null } = {}) {
    const acompanamiento = ACOMPANAMIENTOS[nombre];
    if (!acompanamiento || movimientoReducido) {
      return this.reproducirAnimacion(nombre, { movimientoReducido, alTerminar });
    }
    this.cancelarGesto();
    this.reproducirAnimacion(nombre, { alTerminar });
    acompanamiento(this);
    return this;
  }

  // Balanceo de un lado a otro con rebote y una pizca de inclinación. Un
  // compás completo (ida y vuelta) dura 1,1 s: es un vaivén de posición, no
  // un cambio de luminancia, así que el límite de 3 destellos por segundo de
  // CLAUDE.md no entra en juego.
  _balancearBaile() {
    const { tweens } = this.escena;
    this.tweensGesto.push(
      tweens.add({
        targets: this.gesto,
        x: { from: -30, to: 30 },
        angulo: { from: -6, to: 6 },
        duration: 560,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        onUpdate: () => this._aplicarGesto()
      })
    );
    this.tweensGesto.push(
      tweens.add({
        targets: this.gesto,
        y: -22,
        escalaY: 1.03,
        duration: 280,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        onUpdate: () => this._aplicarGesto()
      })
    );
  }

  // Trote en el sitio: un rebote corto y rápido. Sin desplazamiento lateral,
  // porque el reto es «correr en el sitio» y Max tiene que hacer lo mismo
  // que los niños (efecto espejo, mejora M9).
  _rebotarCarrera() {
    this.tweensGesto.push(
      this.escena.tweens.add({
        targets: this.gesto,
        y: -26,
        escalaY: 1.02,
        duration: 170,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        onUpdate: () => this._aplicarGesto()
      })
    );
  }

  // Celebrar: dos saltitos con aplastado al caer. No es `saltar`: son más
  // bajos, más rápidos y en bucle mientras dura la fiesta.
  _saltitosCelebracion() {
    this.tweensGesto.push(
      this.escena.tweens.add({
        targets: this.gesto,
        y: -80,
        escalaY: 1.05,
        escalaX: 0.97,
        duration: 260,
        yoyo: true,
        repeat: -1,
        hold: 40,
        repeatDelay: 220,
        ease: 'Quad.easeOut',
        onUpdate: () => this._aplicarGesto()
      })
    );
  }

  // --- Transformación ------------------------------------------------------

  // Delgado -> musculoso con un rebote y un único destello suave (tope del
  // encargo y de CLAUDE.md: máximo 3 destellos por segundo — aquí hay uno).
  cancelarTransformacion() {
    this.tweensTransformacion.forEach((tween) => tween.remove());
    this.tweensTransformacion = [];
    return this;
  }

  transformar({ duracionMs = 900, movimientoReducido = false, alTerminar } = {}) {
    if (this.estado === 'musculoso') {
      alTerminar?.();
      return this;
    }
    if (movimientoReducido) {
      this._cambiarEstado('musculoso');
      alTerminar?.();
      return this;
    }

    this.detenerAnimacion({ volverAReposo: false });
    this._detenerRespiracion();
    const mitad = duracionMs / 2;
    const signo = () => (this.espejo ? -1 : 1) * this.escala;

    const alturaPantalla = LIENZO_MAX.alturaPersonaje * this.escala;
    const destello = this.escena.add
      .ellipse(this.origen.x, this.origen.y - alturaPantalla / 2, alturaPantalla * 0.9, alturaPantalla * 1.05, 0xffffff, 0)
      .setDepth((this.lienzo.depth || 0) + 1);

    this.tweensTransformacion.push(this.escena.tweens.add({
      targets: this.lienzo,
      scaleY: this.escala * 0.96,
      duration: mitad * 0.4,
      ease: 'Sine.easeInOut',
      yoyo: true,
      onYoyo: () => {
        this._cambiarEstado('musculoso');
        this._detenerRespiracion();
        this.escena.tweens.add({
          targets: destello,
          alpha: { from: 0, to: 0.55 },
          duration: 110,
          yoyo: true,
          onComplete: () => destello.destroy()
        });
      },
      onComplete: () => {
        this._cambiarEstado('musculoso');
        this._detenerRespiracion();
        this.tweensTransformacion.push(
          this.escena.tweens.add({
            targets: this.lienzo,
            scaleX: { from: signo() * 1.05, to: signo() },
            scaleY: { from: this.escala * 1.05, to: this.escala },
            duration: mitad,
            ease: 'Back.easeOut',
            onComplete: () => {
              this.tweensTransformacion = [];
              this.aplicarEspejo();
              this._iniciarRespiracion();
              alTerminar?.();
            }
          })
        );
      }
    }));
    return this;
  }

  // Mismo gesto con el nombre que ya usaban las escenas.
  transformarEnMusculoso(opciones = {}) {
    return this.transformar(opciones);
  }

  // --- Sustitutos de transición (acostarse y despertar) -------------------

  // Sustituto de M14/acostarse (la Fase 3 no entregó esa acción).
  //
  // Importante: M15 "dormir" YA viene dibujada tumbada (el LEEME de la Fase
  // 3 lo dice y se confirma midiendo el alfa: 334 x 176 px, más ancha que
  // alta). Así que acostarse NO puede ser una rotación de 90° encima — eso
  // dejaría a Max de pie otra vez, pero de lado. Lo que se hace es llevarlo
  // del sitio donde está de pie al sitio donde duerme con un fundido corto
  // y una leve inclinación, y cambiar a la pose tumbada en mitad del
  // fundido, cuando casi no se ve.
  //
  // `destino` es donde queda tumbado (lo decide la escena, que es la que
  // sabe dónde está la cama); si no se pasa, se queda donde está.
  acostar({ destino = null, duracionMs = 800, movimientoReducido = false, alTerminar } = {}) {
    this.detenerAnimacion({ volverAReposo: false });
    this._detenerRespiracion();

    const tumbarse = () => {
      if (destino) this.setPosicion(destino.x, destino.y);
      this.lienzo.setAngle(0);
      this.play('dormir', { bucle: true });
    };

    if (movimientoReducido) {
      tumbarse();
      alTerminar?.();
      return this;
    }

    const mitad = duracionMs / 2;
    this.escena.tweens.add({
      targets: this.lienzo,
      alpha: 0,
      angle: -12,
      duration: mitad,
      ease: 'Sine.easeIn',
      onComplete: () => {
        tumbarse();
        this.escena.tweens.add({
          targets: this.lienzo,
          alpha: 1,
          duration: mitad,
          ease: 'Sine.easeOut',
          onComplete: () => alTerminar?.()
        });
      }
    });
    return this;
  }

  // Sustituto de M16/despertar: el mismo fundido al revés, de vuelta a la
  // pose de pie y al sitio donde estaba.
  despertar({ destino = null, duracionMs = 800, movimientoReducido = false, alTerminar } = {}) {
    const levantarse = () => {
      this.detenerAnimacion({ volverAReposo: false });
      if (destino) this.setPosicion(destino.x, destino.y);
      this.lienzo.setAngle(0);
      this.volverAReposo();
    };

    if (movimientoReducido) {
      levantarse();
      alTerminar?.();
      return this;
    }

    const mitad = duracionMs / 2;
    this.escena.tweens.add({
      targets: this.lienzo,
      alpha: 0,
      duration: mitad,
      ease: 'Sine.easeIn',
      onComplete: () => {
        levantarse();
        this.escena.tweens.add({
          targets: this.lienzo,
          alpha: 1,
          angle: 0,
          duration: mitad,
          ease: 'Sine.easeOut',
          onComplete: () => alTerminar?.()
        });
      }
    });
    return this;
  }

  // --- Músculos ------------------------------------------------------------

  // Punto de montaje de un overlay muscular: la capa de músculos del lienzo
  // y el punto del lienzo al que corresponde su origen local. Los overlays
  // son PNG del tamaño completo del lienzo, así que con esos dos datos
  // quedan alineados por construcción.
  montajeDeZona() {
    return { contenedor: this.capaMusculos, origenCanvas: PIVOTE_MAX };
  }

  mostrarMusculo(idZona) {
    this.musculosVisibles.add(idZona);
    return this;
  }

  ocultarMusculo(idZona) {
    this.musculosVisibles.delete(idZona);
    return this;
  }

  // --- Modo depuración (tecla D; la escena decide cuándo llamar esto) -----

  get etiquetaDepuracion() {
    return `${this.estado} · ${this.vista} · ${this.animacionActual || 'pose ' + this.expresion}`;
  }
}
