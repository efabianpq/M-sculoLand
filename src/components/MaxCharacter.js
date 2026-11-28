import Phaser from 'phaser';

import { aLocal, pivoteDe, tamanoEnPantalla } from '../app/Lienzo.js';
import { rutaDeAsset } from '../app/Manifiesto.js';
import { CLIPS, POSES, clip as clipDe } from '../data/maxAnimations.js';
import {
  ESTADOS,
  EXPRESIONES,
  arbolOrdenado,
  nodoDeZona,
  nombreFotograma,
  nombreFotogramaExpresion,
  pivoteDeNodo
} from '../data/maxRig.js';

const VISTA_POR_DEFECTO = 'frontal';
const GEOMETRIA = 'max_geometria';

// El rig procedural vive en SU lienzo de 1536 × 2048, el que generó
// scripts/arte/max/. El lienzo común del proyecto ya es el del arte
// ilustrado (1000 × 1250), así que este componente lleva el suyo encima en
// vez de leerlo del manifiesto. Es código con fecha de caducidad: queda
// solo para MaxLabScene, el banco del Max viejo, y se retira con él.
const LIENZO = { ancho: 1536, alto: 2048, pivote: [0.5, 0.9668], ejeSimetria: 768, lineaSuelo: 1980 };
const PIVOTE_PX = pivoteDe(LIENZO);

// Max, el personaje protagonista: un rig 2D articulado por capas montado
// sobre el lienzo común de 1536 × 2048 (ARQUITECTURA.md §4.1, decisión D1).
//
// Cómo funciona, en tres ideas:
//
// 1. El contenedor `lienzo` se coloca en el pivote (la línea de suelo) y se
//    escala UNA vez. Todo lo que cuelga de él vive en coordenadas de lienzo,
//    así que Max y los 16 overlays comparten sistema de coordenadas sin que
//    nadie tenga que ajustar nada.
// 2. Dentro, un árbol de contenedores reproduce el esqueleto de
//    src/data/maxRig.js: cada nodo se coloca en su articulación, así que
//    girarlo gira la extremidad entera alrededor del punto correcto. Las
//    piezas terminan en casquete redondo centrado en el pivote, que es lo
//    que impide que se abra un hueco al mover el brazo.
// 3. Cada pieza es un fotograma de un atlas generado por
//    scripts/arte/max/ a partir del MISMO archivo de rig. Por eso la pose de
//    reposo del personaje vivo y el PNG plano son idénticas.
//
// Las escenas no tocan nada de esto: piden estado, orientación, expresión y
// animación.
export default class MaxCharacter {
  static claveAtlas(vista) {
    return `max_piezas_${vista}`;
  }

  // Carga solo lo que la escena necesita: un atlas por vista pedida.
  static precargar(escena, { vista = VISTA_POR_DEFECTO, vistas = null } = {}) {
    const lista = vistas || [vista];
    escena.load.json(GEOMETRIA, rutaDeAsset(GEOMETRIA));
    for (const v of lista) {
      const clave = MaxCharacter.claveAtlas(v);
      escena.load.atlas(clave, rutaDeAsset(clave), rutaDeAsset(`${clave}_json`));
    }
  }

  constructor(escena, { origen, escala, vista = VISTA_POR_DEFECTO, estado = 'delgado', expresion = 'alegria', espejo = false } = {}) {
    this.escena = escena;
    this.origen = { ...origen };
    this.escala = escala;
    this.vista = vista;
    this.estado = ESTADOS.includes(estado) ? estado : 'delgado';
    this.expresion = EXPRESIONES.includes(expresion) ? expresion : 'alegria';
    this.espejo = espejo;
    this.animacionActual = null;
    this.girando = false;
    this.tweenGiro = null;
    this.tweens = [];
    this.temporizadores = [];
    this.musculosVisibles = new Set();

    this.geometria = escena.cache.json.get(GEOMETRIA);
    if (!this.geometria) {
      throw new Error('MaxCharacter: falta max_geometria.json; ¿se llamó a MaxCharacter.precargar?');
    }

    this.lienzo = escena.add.container(this.origen.x, this.origen.y).setScale(escala);
    // El rig vive en su propio contenedor dentro del lienzo: al cambiar de
    // orientación se reconstruye SOLO este, y lo que otros hayan añadido al
    // lienzo (la cuadrícula del modo técnico, por ejemplo) sobrevive.
    this.raiz = escena.add.container(0, 0);
    this.lienzo.add(this.raiz);
    this.construir();
  }

  // --- Construcción del árbol ----------------------------------------------

  construir() {
    this.contenedores = new Map();
    this.pivotes = new Map();
    this.imagenes = new Map();
    this.ranuras = new Map();
    this.reposo = new Map();

    const nodos = arbolOrdenado(this.vista);

    for (const nodo of nodos) {
      const pivote = pivoteDeNodo(nodo, this.vista);
      const padre = nodo.padre ? this.contenedores.get(nodo.padre) : this.raiz;
      const pivotePadre = nodo.padre ? this.pivotes.get(nodo.padre) : [PIVOTE_PX.x, PIVOTE_PX.y];
      if (!padre) continue;

      const contenedor = this.escena.add.container(pivote[0] - pivotePadre[0], pivote[1] - pivotePadre[1]);
      padre.add(contenedor);
      this.contenedores.set(nodo.id, contenedor);
      this.pivotes.set(nodo.id, pivote);
      this.reposo.set(nodo.id, { x: contenedor.x, y: contenedor.y, rotation: 0, scaleX: 1, scaleY: 1 });

      for (const idPieza of nodo.piezas) {
        const imagen = this.crearPieza(idPieza, pivote);
        if (imagen) {
          contenedor.add(imagen);
          this.imagenes.set(idPieza, imagen);
        }
      }

      if (nodo.expresion) {
        const imagen = this.crearExpresion(nodo.expresion, this.expresion, pivote);
        if (imagen) {
          contenedor.add(imagen);
          this.imagenes.set(`expresion_${nodo.expresion}`, imagen);
        }
      }

      // Ranuras musculares: un contenedor vacío en el punto exacto de la pila
      // donde el músculo debe aparecer (encima de la tela, debajo del
      // cinturón y del emblema).
      for (const idZona of nodo.ranuras || []) {
        const ranura = this.escena.add.container(0, 0);
        contenedor.add(ranura);
        this.ranuras.set(idZona, { contenedor: ranura, origenCanvas: pivote });
      }
    }

    this.aplicarEspejo();
  }

  geometriaDe(nombre) {
    return this.geometria?.vistas?.[this.vista]?.[nombre] || null;
  }

  // Una pieza es un fotograma recortado del atlas. El origen se calcula para
  // que el pivote del nodo caiga justo en la articulación: así la pieza queda
  // donde el dibujo plano la puso, sin medir nada a ojo.
  crearPieza(idPieza, pivote) {
    const fotograma = nombreFotograma(idPieza, this.estado);
    return this.crearDesdeFotograma(fotograma, pivote);
  }

  crearExpresion(parte, expresion, pivote) {
    return this.crearDesdeFotograma(nombreFotogramaExpresion(parte, expresion), pivote);
  }

  crearDesdeFotograma(fotograma, pivote) {
    const geo = this.geometriaDe(fotograma);
    if (!geo) return null;
    const imagen = this.escena.add.image(0, 0, MaxCharacter.claveAtlas(this.vista), fotograma);
    imagen.setDisplaySize(geo.w, geo.h);
    imagen.setOrigin((pivote[0] - geo.x) / geo.w, (pivote[1] - geo.y) / geo.h);
    imagen.setData('fotograma', fotograma);
    return imagen;
  }

  // Cambiar el fotograma de una imagen ya colocada conservando su pivote.
  recolocarPieza(imagen, fotograma, pivote) {
    const geo = this.geometriaDe(fotograma);
    if (!geo) {
      imagen.setVisible(false);
      return;
    }
    imagen.setVisible(true);
    imagen.setTexture(MaxCharacter.claveAtlas(this.vista), fotograma);
    imagen.setDisplaySize(geo.w, geo.h);
    imagen.setOrigin((pivote[0] - geo.x) / geo.w, (pivote[1] - geo.y) / geo.h);
    imagen.setData('fotograma', fotograma);
  }

  aplicarEspejo() {
    // El espejo se aplica al lienzo entero, no a las piezas: la vista lateral
    // contraria (270°) es la misma anatomía girada, nunca un dibujo nuevo.
    this.lienzo.setScale(this.espejo ? -this.escala : this.escala, this.escala);
  }

  // --- API pública ---------------------------------------------------------

  // Estado físico: 'delgado' | 'musculoso'.
  setEstadoFisico(estado) {
    if (!ESTADOS.includes(estado) || estado === this.estado) return this;
    this.estado = estado;
    for (const nodo of arbolOrdenado(this.vista)) {
      const pivote = this.pivotes.get(nodo.id);
      if (!pivote) continue;
      for (const idPieza of nodo.piezas) {
        const imagen = this.imagenes.get(idPieza);
        if (imagen) this.recolocarPieza(imagen, nombreFotograma(idPieza, estado), pivote);
      }
    }
    return this;
  }

  // Orientación: 'frontal' | 'posterior' | 'lateral'. `espejo` da la lateral
  // contraria (270°) sin dibujar una pieza más.
  setOrientacion(vista, { espejo = false } = {}) {
    if (vista === this.vista && espejo === this.espejo) return this;
    const animacion = this.animacionActual;
    this.detenerAnimacion();
    const musculos = [...this.musculosVisibles];

    if (vista !== this.vista) {
      this.vista = vista;
      this.raiz.removeAll(true);
      this.construir();
      this.escena.events.emit('max:rigReconstruido', this);
    }
    this.espejo = espejo;
    this.aplicarEspejo();

    this.musculosVisibles = new Set(musculos);
    if (animacion) this.reproducirAnimacion(animacion);
    return this;
  }

  // Giro suave entre frontal y posterior (tarea P8). Max se estrecha hasta
  // quedar casi de canto, cambia de orientación en ese instante —cuando no
  // hay nada que ver— y vuelve a abrirse. Se lee como un giro de verdad y,
  // sobre todo, el cambio de piezas ocurre con el personaje a scaleX ≈ 0,06:
  // no hay parpadeo porque no hay fotograma en el que se vean las dos vistas
  // ni un hueco en blanco (CLAUDE.md: máximo 3 destellos por segundo).
  //
  // `alCambiar` se llama justo en el punto de canto: es donde la escena
  // vuelve a montar los overlays, que cuelgan del rig y se destruyen al
  // reconstruirlo.
  girarA(vista, { duracionMs = 460, movimientoReducido = false, alCambiar = null, alTerminar = null } = {}) {
    if (vista === this.vista) {
      alCambiar?.();
      alTerminar?.();
      return this;
    }

    if (movimientoReducido) {
      this.setOrientacion(vista);
      alCambiar?.();
      alTerminar?.();
      return this;
    }

    // El factor se aplica a mano sobre scaleX porque `setOrientacion`
    // reconstruye el rig y vuelve a poner la escala completa por el camino.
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
        this.setOrientacion(vista);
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
            alTerminar?.();
          }
        });
      }
    });

    return this;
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
    return this;
  }

  // Expresión: cambia solo ojos, cejas y boca. La cara, la máscara y el pelo
  // no se tocan, que es lo que hace que Max siga siendo Max (§7 del encargo).
  setExpresion(nombre) {
    if (!EXPRESIONES.includes(nombre)) return this;
    this.expresion = nombre;
    for (const parte of ['ojos', 'cejas', 'boca']) {
      const imagen = this.imagenes.get(`expresion_${parte}`);
      const pivote = this.pivotes.get(parte);
      if (imagen && pivote) this.recolocarPieza(imagen, nombreFotogramaExpresion(parte, nombre), pivote);
    }
    return this;
  }

  // Boca aparte, para que Max pueda hablar sin cambiar de humor.
  setBoca(fotogramaExpresion) {
    const imagen = this.imagenes.get('expresion_boca');
    const pivote = this.pivotes.get('boca');
    if (imagen && pivote) this.recolocarPieza(imagen, nombreFotogramaExpresion('boca', fotogramaExpresion), pivote);
    return this;
  }

  // --- Animación -----------------------------------------------------------

  reproducirAnimacion(nombre, { movimientoReducido = false, alTerminar = null } = {}) {
    const definicion = clipDe(nombre);
    if (!definicion) return this;
    this.detenerAnimacion();
    this.animacionActual = nombre;

    const amortiguar = movimientoReducido ? 0.35 : 1;
    const lateralidad = this.signoDeVista();

    for (const idNodo of definicion.adelante || []) {
      this.contenedores.get(idNodo)?.parentContainer?.bringToTop(this.contenedores.get(idNodo));
    }

    if (definicion.expresion) this.setExpresion(definicion.expresion);

    let tweenMasLargo = null;
    for (const pista of definicion.pistas) {
      const contenedor = this.contenedores.get(pista.nodo);
      if (!contenedor) continue;
      const base = this.reposo.get(pista.nodo);
      const config = {
        targets: contenedor,
        duration: definicion.duracionMs,
        repeat: definicion.bucle ? -1 : 0,
        yoyo: Boolean(definicion.vaiven),
        ease: pista.ease || definicion.ease || 'Sine.easeInOut',
        interpolation: 'linear'
      };
      if (pista.grados) config.rotation = pista.grados.map((g) => base.rotation + Phaser.Math.DegToRad(g * amortiguar * lateralidad));
      if (pista.x) config.x = pista.x.map((v) => base.x + v * amortiguar * lateralidad);
      if (pista.y) config.y = pista.y.map((v) => base.y + v * amortiguar);
      if (pista.escalaX) config.scaleX = pista.escalaX.map((v) => 1 + (v - 1) * amortiguar);
      if (pista.escalaY) config.scaleY = pista.escalaY.map((v) => 1 + (v - 1) * amortiguar);

      const tween = this.escena.tweens.add(config);
      this.tweens.push(tween);
      if (!tweenMasLargo) tweenMasLargo = tween;
    }

    // Boca de "hablando": alterna dos fonemas mientras dura el clip.
    if (definicion.boca) {
      const evento = this.escena.time.addEvent({
        delay: definicion.boca.intervaloMs,
        loop: true,
        callback: () => {
          const fases = definicion.boca.fases;
          this.indiceBoca = ((this.indiceBoca ?? -1) + 1) % fases.length;
          this.setBoca(fases[this.indiceBoca]);
        }
      });
      this.temporizadores.push(evento);
    }

    if (alTerminar && tweenMasLargo && !definicion.bucle) {
      tweenMasLargo.once('complete', alTerminar);
    }

    return this;
  }

  // Los clips están escritos para la vista frontal. De espaldas, la cámara
  // ve al mismo niño desde el otro lado, así que los giros y los
  // desplazamientos horizontales se invierten; si no, al celebrar cruzaría
  // las piernas en vez de abrirlas. La vista lateral reflejada (270°) no
  // necesita nada: el espejo del lienzo ya invierte sus rotaciones.
  signoDeVista() {
    return this.vista === 'posterior' ? -1 : 1;
  }

  detenerAnimacion({ volverAReposo = true } = {}) {
    this.tweens.forEach((tween) => tween.remove());
    this.tweens = [];
    this.temporizadores.forEach((evento) => evento.remove(false));
    this.temporizadores = [];
    this.animacionActual = null;
    this.indiceBoca = undefined;
    if (volverAReposo) this.volverAReposo();
    return this;
  }

  volverAReposo() {
    for (const [id, contenedor] of this.contenedores) {
      const base = this.reposo.get(id);
      if (!base) continue;
      contenedor.setPosition(base.x, base.y).setRotation(base.rotation).setScale(base.scaleX, base.scaleY);
    }
    this.setExpresion(this.expresion);
    return this;
  }

  // Pose estática (sin bucle): útil para dejar a Max señalando mientras la
  // docente explica, o dormido durante toda la etapa de descanso.
  adoptarPose(nombre) {
    const pose = POSES[nombre];
    if (!pose) return this;
    this.detenerAnimacion();
    for (const [idNodo, valores] of Object.entries(pose.nodos || {})) {
      const contenedor = this.contenedores.get(idNodo);
      const base = this.reposo.get(idNodo);
      if (!contenedor || !base) continue;
      const lateralidad = this.signoDeVista();
      if (valores.grados !== undefined) contenedor.setRotation(base.rotation + Phaser.Math.DegToRad(valores.grados * lateralidad));
      if (valores.x !== undefined) contenedor.x = base.x + valores.x * lateralidad;
      if (valores.y !== undefined) contenedor.y = base.y + valores.y;
    }
    if (pose.expresion) this.setExpresion(pose.expresion);
    return this;
  }

  // --- Músculos ------------------------------------------------------------

  // Punto de montaje de un overlay muscular: el contenedor de la ranura y el
  // punto del lienzo al que corresponde su origen local. MuscleOverlay se
  // coloca con esos dos datos y queda alineado por construcción, además de
  // viajar con la extremidad cuando Max se mueve.
  montajeDeZona(zona) {
    return this.ranuras.get(zona.id) || { contenedor: this.contenedores.get(nodoDeZona(zona.id)) || this.raiz, origenCanvas: this.pivotes.get(nodoDeZona(zona.id)) || [PIVOTE_PX.x, PIVOTE_PX.y] };
  }

  mostrarMusculo(idZona) {
    this.musculosVisibles.add(idZona);
    return this;
  }

  ocultarMusculo(idZona) {
    this.musculosVisibles.delete(idZona);
    return this;
  }

  // Transformación final: Max pasa de delgado a musculoso con un rebote
  // suave, un solo pulso, sin destellos (CLAUDE.md: máximo 3 por segundo).
  transformarEnMusculoso({ duracionMs = 900, movimientoReducido = false, alTerminar = null } = {}) {
    if (this.estado === 'musculoso') {
      alTerminar?.();
      return this;
    }
    if (movimientoReducido) {
      this.setEstadoFisico('musculoso');
      alTerminar?.();
      return this;
    }
    const mitad = duracionMs / 2;
    this.escena.tweens.add({
      targets: this.lienzo,
      scaleY: this.escala * 0.96,
      duration: mitad * 0.4,
      ease: 'Sine.easeInOut',
      yoyo: true,
      onYoyo: () => this.setEstadoFisico('musculoso'),
      onComplete: () => {
        this.setEstadoFisico('musculoso');
        this.escena.tweens.add({
          targets: this.lienzo,
          scaleX: { from: (this.espejo ? -1 : 1) * this.escala * 1.05, to: (this.espejo ? -1 : 1) * this.escala },
          scaleY: { from: this.escala * 1.05, to: this.escala },
          duration: mitad,
          ease: 'Back.easeOut',
          onComplete: () => alTerminar?.()
        });
      }
    });
    return this;
  }

  // --- Colocación ----------------------------------------------------------

  setPosicion(x, y) {
    this.origen = { x, y };
    this.lienzo.setPosition(x, y);
    return this;
  }

  setEscala(escala) {
    this.escala = escala;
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

  // Caja que ocupa el lienzo en pantalla; la usa el modo de depuración.
  get cajaEnPantalla() {
    const { ancho, alto } = tamanoEnPantalla(this.escala, LIENZO);
    const [x, y] = aLocal([0, 0], LIENZO);
    return { x: this.origen.x + x * this.escala, y: this.origen.y + y * this.escala, ancho, alto };
  }

  get tamanoLienzo() {
    return { ancho: LIENZO.ancho, alto: LIENZO.alto };
  }

  get animaciones() {
    return Object.keys(CLIPS);
  }

  destruir() {
    this.detenerAnimacion({ volverAReposo: false });
    // Un giro a medias no debe seguir escribiendo sobre un contenedor
    // destruido si la escena se cierra justo mientras Max da la vuelta.
    this.tweenGiro?.remove();
    this.tweenGiro = null;
    this.girando = false;
    this.lienzo.destroy();
  }
}
