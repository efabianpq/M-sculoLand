import Phaser from 'phaser';

import ChallengeRunner from '../app/ChallengeRunner.js';
import ModoTecnico from '../app/ModoTecnico.js';
import { assetDe, rutaDeAsset } from '../app/Manifiesto.js';
import { lineasDePista } from '../app/Perspectiva.js';
import audioManager from '../audio/AudioManager.js';
import AnilloTiempo from '../components/AnilloTiempo.js';
import BarraEnergia from '../components/BarraEnergia.js';
import DialogueBox from '../components/DialogueBox.js';
import HuellasLaterales from '../components/HuellasLaterales.js';
import MaxActor from '../game/MaxActor.js';
import MuscleOverlay from '../components/MuscleOverlay.js';
import ObstaculoCircuito from '../components/ObstaculoCircuito.js';
import { GUION, frasesDeReto, siguienteFrase } from '../data/guion.js';
import {
  DISPOSICION,
  DURACION_TOTAL_SEG,
  EXTENSION_SEG,
  FASES,
  RETOS,
  TOTAL_RETOS,
  VISTA_CIRCUITO
} from '../data/movementChallenges.js';
import { zonaEspejoDe, zonaPorId } from '../data/muscles.js';
import Ambiente from '../components/Ambiente.js';
import BotonInicio from '../components/BotonInicio.js';
import BotonSiguiente from '../components/BotonSiguiente.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const FONDO = 'bg_movement_front';
const SFX_PASO = 'sfx_overlay_aparece';
const SFX_CELEBRACION = 'sfx_celebracion';

// Orden de dibujo.
//
// El obstáculo NO tiene una profundidad fija: la decide su distancia
// (`ObstaculoCircuito.colocar`). Mientras viene de lejos va DETRÁS de Max,
// que es donde está de verdad, y solo pasa delante cuando ya lo ha rebasado
// y viene hacia la cámara.
//
// Es el hallazgo 6 del encargo: «los obstáculos no los está esquivando, las
// imágenes pasan por encima del personaje, no tiene sentido». Con el
// obstáculo siempre delante, una valla que llega a los pies de Max se le
// dibuja encima del cuerpo aunque él salte, y la escena deja de tener
// sentido físico.
const PROFUNDIDAD = {
  fondo: -30,
  escenario: -20,
  huellas: -10,
  obstaculoLejos: -5,
  max: 0,
  obstaculoCerca: 20,
  interfaz: 100,
  controles: 800
};

// Cuánto tarda el obstáculo en recorrer el último tramo, el que Max supera.
const LLEGADA_MS = 900;

// Cómo supera Max cada tipo de obstáculo, y cuánto tarda en llegar al punto
// en que de verdad lo libra (el ápice del salto, el fondo de la sentadilla,
// el final del paso lateral). La escena resta ese ápice a LLEGADA_MS para
// arrancar el gesto a tiempo: así el obstáculo pasa justo cuando Max está
// arriba, no un segundo después.
//
// Las alturas están medidas contra el obstáculo de cada reto
// (movementChallenges.js): la valla mide 150 px y Max la pasa con 260;
// la barrera deja un hueco a 790 px de elevación y agacharse al 42 % le
// baja la coronilla por debajo.
const EVASION = {
  saltar: { tipo: 'saltar', alturaPx: DISPOSICION.max.alturaSaltoPx, duracionMs: 780 },
  agacharse: { tipo: 'agacharse', profundidad: 0.42, duracionMs: 720 },
  esquivar: { tipo: 'esquivar', duracionMs: 560 }
};

function apiceDeEvasion(evasion) {
  if (!evasion) return 0;
  if (evasion.tipo === 'saltar') return MaxActor.apiceDeSaltoMs(evasion.duracionMs);
  if (evasion.tipo === 'agacharse') return MaxActor.apiceDeAgacharseMs(evasion.duracionMs);
  return MaxActor.apiceDeEsquivarMs(evasion.duracionMs);
}

// Multiplicador del reloj para recorrer los cinco retos en una prueba sin
// esperar ocho minutos. Solo funciona con el modo técnico encendido
// (tecla `A`), así que no puede dispararse durante la actividad.
const FACTOR_PRUEBA = 8;

// Zonas que el circuito puede iluminar: la unión de las `zonasIluminadas` de
// los cinco retos (mejora M6).
const ZONAS_DEL_CIRCUITO = [...new Set(RETOS.flatMap((reto) => reto.zonasIluminadas || []))]
  .map((id) => zonaPorId(id))
  .filter(Boolean);

// La pieza del rig de la que se cuelga el overlay de una zona.
//
// Si la zona es de la vista frontal, la suya. Si es de la posterior
// (pantorrillas), la de su zona ESPEJO: el arte está dibujado en el sitio que
// le toca en la vista posterior, que de frente es el lado contrario de la
// pantalla, y colgándolo de la pieza espejo queda donde el dibujo lo puso y
// viaja con la pierna correcta (ARQUITECTURA.md §4.2 y el comentario de
// `zonaEspejoDe`). Solo es legítimo porque los datos exigen que estas zonas
// se iluminen por PARES simétricos, y eso lo comprueba `datos:validar`.
function zonaAnfitriona(zona) {
  if (zona.vista === VISTA_CIRCUITO) return zona;
  return zonaEspejoDe(zona.id) || zona;
}

// MovementFrontScene — escena 3 de la especificación (§6) y tarea P10 del
// plan de construcción (hito 3: el circuito frontal completo).
//
// Qué hay en pantalla: Max de frente en el centro, una pista en perspectiva
// por la que se le acercan los obstáculos, el anillo «tiempo para moverse» a
// la derecha, la barra de energía del equipo arriba, el globo de Max y la
// tarjeta del facilitador a la izquierda.
//
// Lo que de verdad define esta escena no es el dibujo, son cuatro reglas de
// seguridad y de pedagogía (ESPECIFICACION.md §6.1, mejoras M6 y M9):
//
//   · Cada reto tiene instrucción de voz, un tiempo acotado, una respuesta
//     visible de Max y una alternativa de bajo impacto a la vista del
//     adulto. Si falta cualquiera de las cuatro, el reto no está terminado.
//   · Entre retos hay una pausa para respirar. Siempre.
//   · La energía es del equipo y solo sube: no hay puntajes individuales ni
//     forma de perder.
//   · Max se mueve hacia el MISMO lado de la pantalla que los niños (efecto
//     espejo), nunca al contrario.
//
// Esas reglas viven en `ChallengeRunner` (probado en Node) y en
// `movementChallenges.js`; aquí solo se dibujan. Como `MuscleScene`, cumple
// el contrato de ARQUITECTURA.md §1.2: el progreso se serializa, la
// navegación se delega en `flujo`, el teclado entra por `accionFacilitador` y
// todos los temporizadores y animaciones son de Phaser, para que no
// sobreviva nada al cerrar la escena.
export default class MovementFrontScene extends Phaser.Scene {
  static key = 'movement';

  static meta = {
    id: 'movement',
    orden: 4,
    titulo: 'Circuito de movimiento',
    duracionObjetivoSeg: DURACION_TOTAL_SEG,
    assetsRequeridos: [
      FONDO,
      SFX_PASO,
      SFX_CELEBRACION,
      ...ZONAS_DEL_CIRCUITO.map((zona) => zona.overlay)
    ],
    musica: 'mus_movement',
    permiteSaltar: true,
    tienePasosInternos: true
  };

  constructor() {
    super(MovementFrontScene.key);
  }

  init() {
    this.runner = new ChallengeRunner({ alCambiarFase: (info) => this.alCambiarFase(info) });
    this.overlays = new Map();
    this.resaltadas = new Set();
    this.obstaculo = null;
    this.temporizadorDemostracion = null;
    this.temporizadorRespuesta = null;
    this.fraseInstruccion = null;
    this.avisosCarga = [];
    this.tweenSostenido = null;
    this.anilloActivo = null;
    this.ultimoSegundoDibujado = null;
    this.factorTiempo = 1;
    this.cerrando = false;
    // prefers-reduced-motion: sin latidos ni rebotes (ARQUITECTURA.md §5.3).
    this.movimientoReducido =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  preload() {
    BotonInicio.precargar(this);
    BotonSiguiente.precargar(this);
    Ambiente.precargar(this, { tipo: 'nubes' });
    this.load.on('loaderror', (archivo) => {
      this.avisosCarga.push(`no cargó ${archivo.key}`);
    });

    this.load.image(FONDO, rutaDeAsset(FONDO));
    // Una sola vista: el circuito es frontal de principio a fin
    // (ESPECIFICACION.md §6), así que no hay giro ni atlas posterior.
    // Las cinco acciones del circuito (§6.2) más idle y hablar. Pedirlas una
    // por una deja fuera las páginas de hidratación, descanso y final.
    MaxActor.precargar(this, {
      estado: 'musculoso',
      acciones: ['idle', 'hablar', 'senalar', 'correr', 'saltar', 'esquivar', 'agacharse', 'bailar', 'celebrar']
    });

    // Solo los overlays que algún reto ilumina (siete de los dieciséis), y
    // todos de una vez al entrar: cargar un PNG del tamaño del lienzo a
    // mitad de etapa daría un tirón justo cuando quince niños están
    // saltando. Es la misma decisión que en MuscleScene.
    ZONAS_DEL_CIRCUITO.forEach((zona) => MuscleOverlay.precargar(this, zona));
  }

  create(datos = {}) {
    this.onEntrar({
      flujo: datos.flujo,
      origen: datos.origen || 'avance',
      instantanea: datos.instantanea || null
    });
  }

  // --- Contrato de escena (ARQUITECTURA.md §1.2) --------------------------

  onEntrar(ctx = {}) {
    this.flujo = ctx.flujo || null;

    if (ctx.instantanea) this.runner.restaurar(ctx.instantanea);

    this.construirFondo();
    this.construirEscenario();
    this.construirHuellas();
    this.construirMax();
    this.construirResaltados();
    this.construirHud();
    this.construirEnergia();
    this.construirAnillo();
    this.construirDialogo();
    this.construirTarjetaFacilitador();
    this.construirAmbiente();
    this.construirBotonInicio();
    this.construirBotonSiguiente();
    this.construirControles();
    this.construirModoTecnico();
    this.vigilarRedimension();

    // Audio solo por AudioManager (regla 7 del contrato): la escena pide la
    // música de la etapa, nunca crea un Audio().
    audioManager.musica(MovementFrontScene.meta.musica);

    this.events.once('shutdown', () => this.onSalir('apagado'));

    this.barra.establecer(this.runner.energia, {
      marcasLogradas: this.runner.completados.length,
      animar: false
    });

    // Al volver a la etapa, el circuito retoma el reto donde se quedó sin
    // repetir la bienvenida (el estado manda, regla 1 del contrato).
    if (!ctx.instantanea) this.decir(GUION.movement.bienvenida);
    this.runner.iniciar();
  }

  onSalir() {
    this.cerrando = true;
    this.cancelarSostenido();
    this.detenerDemostracion();
    this.cancelarRespuestaPendiente();
    this.quitarObstaculo();
    this.dialogo?.cancelarTemporizador();
    this.anillo?.ocultar();
    this.scale.off('resize', this.alRedimensionar, this);
    // Regla 6 del contrato: onSalir detiene la voz en curso, incluso si la
    // escena se cierra sin pasar por flujo.irA.
    audioManager.detenerVoz();
  }

  // Phaser congela los tweens y this.time de la escena al pausarla, y el
  // reloj del circuito vive en `update`, así que la cuenta regresiva se
  // detiene sola (ARQUITECTURA.md §1.3). Aquí solo queda soltar el anillo
  // del botón sostenido que el adulto pudiera tener a medio pulsar.
  onPausar() {
    this.cancelarSostenido();
  }

  onReanudar() {}

  onReiniciar() {
    this.reiniciarEtapa();
  }

  // El espacio significa «siguiente reto» mientras queden retos; solo
  // cuando ya no quedan, la etapa deja pasar a la siguiente (§1.5).
  avanzarPasoInterno() {
    if (this.runner.enCierre || this.runner.completa) return false;
    this.saltarReto();
    return true;
  }

  estaCompleta() {
    return this.runner.completados.length >= TOTAL_RETOS;
  }

  // Acciones del panel del facilitador y de `Atajos.js` (§5.5). Ninguna
  // escena escucha el teclado por su cuenta (regla 4 del contrato).
  accionFacilitador(accion) {
    switch (accion) {
      case 'depuracion':
        this.modoTecnico.alternar();
        this.publicarInformacion();
        return true;
      case 'reiniciar':
        this.onReiniciar();
        return true;
      case 'extender':
        this.extenderReto();
        return true;
      case 'repetirInstruccion':
        this.repetirInstruccion();
        return true;
      case 'saltarReto':
        this.saltarReto();
        return true;
      case 'acelerar':
        return this.alternarFactorDePrueba();
      default:
        return false;
    }
  }

  serializar() {
    return this.runner.serializar();
  }

  restaurar(instantanea = {}) {
    this.runner.restaurar(instantanea);
    this.barra.establecer(this.runner.energia, {
      marcasLogradas: this.runner.completados.length,
      animar: false
    });
    this.runner.iniciar();
  }

  // --- Construcción de la pantalla ---------------------------------------

  construirFondo() {
    // Mismo criterio que la música en AudioManager: mientras el asset sea un
    // placeholder (una cuadrícula gris con su nombre escrito), el plan B
    // dibujado por código se ve mejor que el marcador. Cuando llegue el arte
    // definitivo y el manifiesto diga `final`, se usa el archivo y la pista
    // en perspectiva se dibuja encima.
    this.fondoEsPlaceholder = assetDe(FONDO).estado === 'placeholder';
    if (this.fondoEsPlaceholder) return;
    this.fondo = this.add.image(0, 0, FONDO).setOrigin(0, 0).setDepth(PROFUNDIDAD.fondo);
  }

  // La pista: cielo, suelo y las líneas que convergen en el punto de fuga.
  // Es lo que hace que la profundidad se vea aunque no haya nada moviéndose,
  // y se dibuja una sola vez (ni un tween, ni un redibujado por fotograma).
  construirEscenario() {
    const escenario = DISPOSICION.escenario;
    const { width, height } = this.scale;
    const g = this.add.graphics().setDepth(PROFUNDIDAD.escenario);

    if (this.fondoEsPlaceholder) {
      g.fillStyle(escenario.colorCielo, 1);
      g.fillRect(0, 0, width, escenario.horizonteY);
      // Un solo color de suelo: cualquier banda horizontal extra se lee como
      // un escalón y contradice la perspectiva que dibujan las líneas.
      g.fillStyle(escenario.colorSuelo, 1);
      g.fillRect(0, escenario.horizonteY, width, height - escenario.horizonteY);
    }

    g.lineStyle(3, escenario.colorLineas, 0.16);
    for (const linea of lineasDePista(escenario)) {
      g.lineBetween(linea.desde.x, linea.desde.y, linea.hasta.x, linea.hasta.y);
    }

    g.lineStyle(4, escenario.colorLineas, 0.24);
    g.lineBetween(0, escenario.horizonteY, width, escenario.horizonteY);

    this.escenarioGrafico = g;
  }

  construirHuellas() {
    this.huellas = new HuellasLaterales(this, {
      escenario: DISPOSICION.escenario,
      pasoLateral: DISPOSICION.pasoLateral
    });
    this.huellas.setProfundidadDibujo(PROFUNDIDAD.huellas);
  }

  construirMax() {
    this.max = new MaxActor(this, {
      ...DISPOSICION.max,
      vista: VISTA_CIRCUITO,
      // Llega del reto anterior con sus dieciséis músculos recuperados
      // (ARQUITECTURA.md §1.1: esta etapa va después de `muscle`).
      estado: 'musculoso'
    });
    this.max.setProfundidad(PROFUNDIDAD.max);
    this.max.reproducirAnimacion('idle', { movimientoReducido: this.movimientoReducido });
  }

  // Overlays de las zonas que el circuito ilumina (mejora M6). Se montan
  // apagados: aquí no se está recuperando un músculo, se señala el que
  // trabaja en cada reto.
  construirResaltados() {
    this.overlays.forEach((overlay) => overlay.destruir());
    this.overlays.clear();
    this.resaltadas.clear();
    for (const zona of ZONAS_DEL_CIRCUITO) {
      const montaje = this.max.montajeDeZona(zonaAnfitriona(zona));
      this.overlays.set(zona.id, new MuscleOverlay(this, zona, montaje));
    }
  }

  construirHud() {
    const { hud } = DISPOSICION;
    this.add
      .rectangle(0, 0, this.scale.width, hud.alto, 0x0b0e14, 0.6)
      .setOrigin(0, 0)
      .setDepth(PROFUNDIDAD.interfaz);

    this.add
      .text(hud.titulo.x, hud.titulo.y, '¡A movernos con Max!', {
        fontFamily: FUENTE,
        fontSize: '56px',
        color: '#ffffff'
      })
      .setOrigin(0, 0.5)
      .setDepth(PROFUNDIDAD.interfaz);

    this.textoReto = this.add
      .text(hud.reto.x, hud.reto.y, '', {
        fontFamily: FUENTE,
        fontSize: '48px',
        color: '#ffd166'
      })
      .setOrigin(1, 0.5)
      .setDepth(PROFUNDIDAD.interfaz);
  }

  construirEnergia() {
    this.barra = new BarraEnergia(this, DISPOSICION.energia, {
      marcas: TOTAL_RETOS,
      movimientoReducido: this.movimientoReducido
    });
    this.barra.setProfundidad(PROFUNDIDAD.interfaz);
  }

  construirAnillo() {
    this.anillo = new AnilloTiempo(this, DISPOSICION.anillo, {
      movimientoReducido: this.movimientoReducido
    });
    this.anillo.setProfundidad(PROFUNDIDAD.interfaz);
  }

  construirDialogo() {
    // El rabito del globo apunta al pecho de Max. El punto sale del ancla
    // de la zona del pecho convertida por el propio actor, así que sigue
    // apuntando bien aunque cambien su escala, su posición o el lienzo.
    const pecho = this.max.puntoDelLienzo(zonaPorId('pecho').ancla);
    this.dialogo = new DialogueBox(this, DISPOSICION.dialogo, {
      apuntarA: pecho
    });
    this.dialogo.setProfundidad(PROFUNDIDAD.interfaz);
  }

  // Tarjeta del facilitador: la acción que toca y la alternativa de bajo
  // impacto, siempre a la vista (ESPECIFICACION.md §6.1, «ofrecer
  // alternativa de bajo impacto para cada reto»). No es un panel oculto a
  // propósito: si el adulto tiene que abrir algo para encontrar la
  // alternativa, no la ofrece.
  construirTarjetaFacilitador() {
    const { x, y, ancho, alto, relleno, tamanoRotulo, tamanoTexto, saltoBloque } =
      DISPOSICION.facilitador;
    const anchoTexto = ancho - relleno * 2;

    const g = this.add.graphics().setDepth(PROFUNDIDAD.interfaz);
    g.fillStyle(0x141a26, 0.94);
    g.fillRoundedRect(x, y, ancho, alto, 28);
    g.lineStyle(5, 0x5aa9e6, 1);
    g.strokeRoundedRect(x, y, ancho, alto, 28);

    const rotulo = (textoY, texto) =>
      this.add
        .text(x + relleno, textoY, texto, {
          fontFamily: FUENTE,
          fontSize: `${tamanoRotulo}px`,
          color: '#9aa5b1'
        })
        .setOrigin(0, 0)
        .setDepth(PROFUNDIDAD.interfaz);

    const cuerpo = (textoY, color) =>
      this.add
        .text(x + relleno, textoY, '', {
          fontFamily: FUENTE,
          fontSize: `${tamanoTexto}px`,
          color,
          lineSpacing: 6,
          wordWrap: { width: anchoTexto }
        })
        .setOrigin(0, 0)
        .setDepth(PROFUNDIDAD.interfaz);

    rotulo(y + relleno, 'Los niños');
    this.textoAccion = cuerpo(y + relleno + tamanoRotulo + 8, '#ffffff');
    rotulo(y + relleno + saltoBloque, 'Alternativa suave');
    this.textoAlternativa = cuerpo(y + relleno + saltoBloque + tamanoRotulo + 8, '#ffd166');
  }

  // Controles del facilitador, en la esquina inferior derecha: discretos, al
  // 25 % de opacidad y con pulsación sostenida (ARQUITECTURA.md §1.5 y
  // §5.4). La etiqueta de ayuda dice en texto qué hace el que está debajo
  // del puntero, para que el adulto no tenga que acordarse de cinco iconos.
  construirControles() {
    const { y, lado, separacion, xDerecha, ayuda } = DISPOSICION.controles;

    this.textoAyuda = this.add
      .text(ayuda.x, ayuda.y, '', {
        fontFamily: FUENTE,
        fontSize: '32px',
        color: '#9aa5b1'
      })
      .setOrigin(1, 0.5)
      .setDepth(PROFUNDIDAD.controles);

    const controles = [
      { etiqueta: '⟲', descripcion: 'reiniciar el circuito', sostenerMs: 2000, alAccionar: () => this.reiniciarEtapa() },
      { etiqueta: '⟵', descripcion: 'volver a la etapa anterior', sostenerMs: 600, alAccionar: () => this.flujo?.retroceder() },
      { etiqueta: '▶', descripcion: 'saltar al siguiente reto', sostenerMs: 600, alAccionar: () => this.saltarReto() },
      { etiqueta: '⏱', descripcion: `extender el reto ${EXTENSION_SEG} s`, sostenerMs: 400, alAccionar: () => this.extenderReto() },
      { etiqueta: '🔊', descripcion: 'repetir la instrucción', sostenerMs: 400, alAccionar: () => this.repetirInstruccion() }
    ];

    controles.forEach((control, indice) => {
      this.crearBotonSostenido({
        ...control,
        x: xDerecha - indice * separacion,
        y,
        lado
      });
    });
  }

  crearBotonSostenido({ x, y, lado, sostenerMs, etiqueta, descripcion, alAccionar }) {
    const contenedor = this.add.container(x, y).setAlpha(0.25).setDepth(PROFUNDIDAD.controles);
    const mitad = lado / 2;

    const cara = this.add.graphics();
    cara.fillStyle(0x0b0e14, 0.9);
    cara.fillRoundedRect(-mitad, -mitad, lado, lado, 16);
    cara.lineStyle(2, 0x9aa5b1, 0.8);
    cara.strokeRoundedRect(-mitad, -mitad, lado, lado, 16);

    const texto = this.add
      .text(0, 0, etiqueta, { fontFamily: FUENTE, fontSize: '36px', color: '#9aa5b1' })
      .setOrigin(0.5);

    const anillo = this.add.graphics();

    contenedor.add([cara, texto, anillo]);
    contenedor.setSize(lado, lado).setInteractive({ useHandCursor: true });

    const dibujarAnillo = (progreso) => {
      anillo.clear();
      if (progreso <= 0) return;
      anillo.lineStyle(6, 0xffd166, 1);
      anillo.beginPath();
      anillo.arc(
        0,
        0,
        mitad - 6,
        Phaser.Math.DegToRad(-90),
        Phaser.Math.DegToRad(-90 + 360 * progreso),
        false
      );
      anillo.strokePath();
    };

    const iniciar = () => {
      this.cancelarSostenido();
      const progreso = { valor: 0 };
      this.anilloActivo = anillo;
      this.tweenSostenido = this.tweens.add({
        targets: progreso,
        valor: 1,
        duration: sostenerMs,
        ease: 'Linear',
        onUpdate: () => dibujarAnillo(progreso.valor),
        onComplete: () => {
          this.tweenSostenido = null;
          this.anilloActivo = null;
          dibujarAnillo(0);
          alAccionar();
        }
      });
    };

    contenedor.on('pointerover', () => {
      contenedor.setAlpha(0.9);
      this.textoAyuda.setText(`mantener pulsado: ${descripcion}`);
    });
    contenedor.on('pointerout', () => {
      contenedor.setAlpha(0.25);
      this.textoAyuda.setText('');
      this.cancelarSostenido();
    });
    contenedor.on('pointerdown', iniciar);
    contenedor.on('pointerup', () => this.cancelarSostenido());

    return contenedor;
  }

  cancelarSostenido() {
    if (this.tweenSostenido) {
      this.tweenSostenido.remove();
      this.tweenSostenido = null;
    }
    if (this.anilloActivo) {
      this.anilloActivo.clear();
      this.anilloActivo = null;
    }
  }

  construirModoTecnico() {
    this.modoTecnico = new ModoTecnico(this, {
      lienzo: this.max.lienzo,
      canvas: MaxActor.LIENZO,
      zonas: ZONAS_DEL_CIRCUITO,
      origen: DISPOSICION.max.origen,
      escala: this.max.escala,
      paso: DISPOSICION.depuracion.paso,
      info: DISPOSICION.depuracion.info,
      // En esta etapa «habilitada» significa «la ilumina el reto en curso»:
      // así el modo técnico enseña de un vistazo si la conexión
      // músculo-movimiento está señalando las zonas correctas.
      estaHabilitada: (numero) =>
        this.runner.zonasIluminadas.includes(
          ZONAS_DEL_CIRCUITO.find((zona) => zona.numero === numero)?.id
        ),
      avisos: this.avisosCarga
    });
  }

  vigilarRedimension() {
    this.scale.on('resize', this.alRedimensionar, this);
    this.alRedimensionar();
  }

  // En el circuito no hay ni un control táctil para los niños: se mira y se
  // baila, no se toca (ESPECIFICACION.md §6). Así que aquí no hay zonas de
  // 120 px que vigilar como en MuscleScene; lo que se publica es el factor
  // de escala real, que es lo que hace falta para leer el resto del panel.
  alRedimensionar() {
    const pxDeDisenoPorPxReal = this.scale.displayScale.x || 1;
    this.escalaReal = 1 / pxDeDisenoPorPxReal;
    this.publicarInformacion();
  }

  // --- Secuencia del circuito ---------------------------------------------

  alCambiarFase(info) {
    if (this.cerrando) return;
    // La respuesta de Max se dispara con un retardo (espera a que le llegue
    // el obstáculo). Si el facilitador salta de fase mientras ese retardo
    // está en el aire, Max diría su frase encima de la instrucción del reto
    // siguiente: se cancela antes de entrar en la fase nueva.
    this.cancelarRespuestaPendiente();
    const { fase, reto, ronda, paso } = info;

    switch (fase) {
      case FASES.presentacion:
        this.entrarEnPresentacion(reto);
        break;
      case FASES.movimiento:
        this.entrarEnMovimiento(reto, ronda, paso);
        break;
      case FASES.respuesta:
        this.entrarEnRespuesta(reto, paso);
        break;
      case FASES.respiracion:
        this.entrarEnRespiracion();
        break;
      case FASES.cierre:
        this.entrarEnCierre();
        break;
      default:
        break;
    }

    this.resaltarZonas(this.runner.zonasIluminadas);
    this.refrescarHud();
    this.refrescarTarjeta(reto);
    this.publicarInformacion();
  }

  // Presentación: llega el obstáculo desde el fondo y Max dice qué vamos a
  // hacer. Las huellas del reto quedan puestas desde el principio, para que
  // los niños vean dónde van a pisar antes de que empiece el tiempo.
  entrarEnPresentacion(reto) {
    this.detenerDemostracion();
    this.quitarObstaculo();
    this.anillo.ocultar();

    this.huellas.construir(reto.pasos || []);
    this.huellas.setVisible(Boolean(reto.pasos));

    this.max.reproducirAnimacion('senalar', { movimientoReducido: this.movimientoReducido });
    this.decirInstruccion(reto);

    // El obstáculo tiene que cruzar la pista entera antes de que Max lo
    // supere: se le da la presentación y el tiempo de movimiento completos.
    const { escenario } = DISPOSICION;
    const duracion =
      (reto.fases.presentacionSeg + reto.fases.movimientoSeg) * 1000;
    this.crearObstaculo(reto).acercar({ hasta: escenario.avanceEspera, duracionMs: duracion });
  }

  // Tiempo para moverse: Max demuestra el movimiento en bucle, el anillo
  // cuenta y las zonas que trabajan se iluminan con suavidad.
  entrarEnMovimiento(reto, ronda, paso) {
    if (!this.obstaculo) {
      // Segunda ronda: el obstáculo anterior ya pasó, viene otro.
      const { escenario } = DISPOSICION;
      this.crearObstaculo(reto).acercar({
        hasta: escenario.avanceEspera,
        duracionMs: reto.fases.movimientoSeg * 1000
      });
    }

    this.demostrar(reto.demostracion);

    if (paso) this.huellas.encender(paso.ladoPantalla, { movimientoReducido: this.movimientoReducido });

    // Primera ronda: Max cuenta qué músculos se están encendiendo (mejora
    // M6). Segunda: repite la instrucción con otra variante, que es la forma
    // natural de decir «otra vez» sin regañar a nadie.
    if (ronda === 1) this.decir(frasesDeReto(reto.id, 'musculos'), { categoria: 'reaccion', gesto: false });
    else this.decirInstruccion(reto);
  }

  // Respuesta de Max: supera el obstáculo. En el reto de pasos laterales se
  // mueve hacia el MISMO lado de la pantalla que los niños (efecto espejo,
  // mejora M9): el dato que manda es `ladoPantalla`, nunca el lado
  // anatómico de Max.
  entrarEnRespuesta(reto, paso) {
    this.detenerDemostracion();
    this.anillo.ocultar();

    const { escenario } = DISPOSICION;
    // Se guarda cuál es el obstáculo de ESTA respuesta: el de la ronda
    // siguiente ya puede estar en pista cuando termine de salir el de ahora.
    const obstaculo = this.obstaculo;
    obstaculo?.acercar({
      hasta: escenario.avanceLlegada,
      duracionMs: LLEGADA_MS,
      alTerminar: () => {
        if (this.cerrando) return;
        obstaculo.salir({
          hasta: escenario.avanceSalida,
          duracionMs: escenario.salidaMs,
          // Hay que soltarlo aquí: si se quedara en pista (invisible), la
          // siguiente ronda creería que ya hay obstáculo y no vendría otro.
          alTerminar: () => {
            if (this.obstaculo === obstaculo) this.quitarObstaculo();
          }
        });
      }
    });

    // Max arranca su movimiento ANTES de que el obstáculo le llegue, y
    // cuánto antes no es un número a ojo: es exactamente lo que tarda en
    // llegar al ápice de su gesto. Así el obstáculo pasa cuando Max ya está
    // arriba (o abajo, o a un lado) y no cuando está empezando a moverse.
    const animacion = paso?.animacion || reto.respuesta?.animacion;
    const evasion = EVASION[animacion] || null;
    const antelacionMs = apiceDeEvasion(evasion);

    this.temporizadorRespuesta = this.time.delayedCall(Math.max(0, LLEGADA_MS - antelacionMs), () => {
      this.temporizadorRespuesta = null;
      if (this.cerrando) return;
      if (animacion) this.reproducirRespuesta(animacion, paso, evasion);
      audioManager.efecto(SFX_PASO);
      this.decir(frasesDeReto(reto.id, 'respuesta'), { categoria: 'reaccion', gesto: false });
    });
  }

  // La respuesta es lo que de verdad libra el obstáculo, así que no basta
  // con reproducir el clip: el arte entregado apenas mueve a Max. Saltar,
  // agacharse y esquivar pasan por los gestos procedurales de MaxActor, que
  // sí lo levantan, lo aplastan o lo desplazan de verdad (hallazgo 6).
  //
  // Correr y bailar no esquivan nada —el reto 3 llega a una meta y el 5 son
  // notas de música— y se quedan con su clip tal cual.
  //
  // Con `prefers-reduced-motion` también se usan los gestos: son
  // desplazamientos suaves de una sola ida y vuelta, sin rebotes elásticos
  // ni cambios de luminancia (ARQUITECTURA.md §5.3). Quitarlos dejaría a
  // Max sin esquivar, que es justo lo que se está arreglando.
  reproducirRespuesta(animacion, paso, evasion) {
    if (!evasion) {
      // Correr y bailar: no hay nada que esquivar, pero sí movimiento de
      // cuerpo entero que el clip no trae (hallazgo 11).
      this.max.reproducirConMovimiento(animacion, { movimientoReducido: this.movimientoReducido });
      return;
    }

    if (evasion.tipo === 'saltar') {
      this.max.saltar({ alturaPx: evasion.alturaPx, duracionMs: evasion.duracionMs });
      return;
    }
    if (evasion.tipo === 'agacharse') {
      this.max.agacharse({ profundidad: evasion.profundidad, duracionMs: evasion.duracionMs });
      return;
    }

    // Esquivar: el lado sale del paso que toca, el mismo que el de las
    // huellas, para que Max se mueva al MISMO lado de la pantalla que los
    // niños (efecto espejo, mejora M9).
    const ladoPantalla = paso?.ladoPantalla || 'derecha';
    if (paso) this.huellas.encender(ladoPantalla, { movimientoReducido: this.movimientoReducido });
    this.max.esquivarLateral({
      signo: ladoPantalla === 'izquierda' ? -1 : 1,
      desplazamientoPx: DISPOSICION.pasoLateral.desplazamientoPx,
      duracionMs: evasion.duracionMs
    });
  }

  // Pausa de respiración entre retos (mejora M9 y ESPECIFICACION.md §6.1).
  // La pantalla se calma del todo: no hay obstáculo, no hay zonas
  // encendidas, Max solo respira y el anillo late despacio.
  entrarEnRespiracion() {
    this.detenerDemostracion();
    this.quitarObstaculo();
    this.huellas.apagarTodas();
    // La pausa de respiración es una pausa de verdad: se suelta cualquier
    // gesto procedural en curso, no solo el clip.
    this.max.cancelarGesto();
    this.max.reproducirAnimacion('idle', { movimientoReducido: this.movimientoReducido });
    this.anillo.mostrarRespiracion({ segundos: this.runner.restanteSeg });
    this.decir(GUION.movement.respiracion);
  }

  entrarEnCierre() {
    this.detenerDemostracion();
    this.quitarObstaculo();
    this.huellas.setVisible(false);
    this.anillo.ocultar();
    this.max.reproducirConMovimiento('celebrar', { movimientoReducido: this.movimientoReducido });
    audioManager.efecto(SFX_CELEBRACION);
    this.decir(GUION.movement.cierre, { gesto: false });
  }

  // --- Piezas de la secuencia ---------------------------------------------

  crearObstaculo(reto) {
    this.quitarObstaculo();
    this.obstaculo = new ObstaculoCircuito(this, reto.obstaculo, DISPOSICION.escenario, {
      profundidadLejos: PROFUNDIDAD.obstaculoLejos,
      profundidadCerca: PROFUNDIDAD.obstaculoCerca
    });
    return this.obstaculo;
  }

  quitarObstaculo() {
    this.obstaculo?.destruir();
    this.obstaculo = null;
  }

  // Demostración en bucle de lo que los niños tienen que hacer. Los clips
  // que no son de bucle (saltar, agacharse) se repiten con un temporizador
  // de Phaser, que la escena limpia sola al cerrarse (regla 3 del contrato).
  demostrar(demostracion) {
    this.detenerDemostracion();
    if (!demostracion?.animacion) return;

    // La demostración usa los gestos completos: saltar y agacharse son los
    // mismos que luego superan el obstáculo, para que lo que los niños ven
    // ensayar sea exactamente lo que después funciona (hallazgos 6 y 11).
    const reproducir = () => {
      if (this.cerrando) return;
      const evasion = EVASION[demostracion.animacion];
      if (evasion && evasion.tipo === 'saltar') {
        this.max.saltar({ alturaPx: evasion.alturaPx, duracionMs: evasion.duracionMs });
        return;
      }
      if (evasion && evasion.tipo === 'agacharse') {
        this.max.agacharse({ profundidad: evasion.profundidad, duracionMs: evasion.duracionMs });
        return;
      }
      this.max.reproducirConMovimiento(demostracion.animacion, {
        movimientoReducido: this.movimientoReducido
      });
    };

    reproducir();
    if (demostracion.repetirCadaMs) {
      this.temporizadorDemostracion = this.time.addEvent({
        delay: demostracion.repetirCadaMs,
        loop: true,
        callback: reproducir
      });
    }
  }

  detenerDemostracion() {
    if (this.temporizadorDemostracion) {
      this.temporizadorDemostracion.remove(false);
      this.temporizadorDemostracion = null;
    }
    // Los acompañamientos de bailar y correr son tweens en bucle: si no se
    // sueltan aquí, Max sigue balanceándose durante el reto siguiente.
    this.max?.cancelarGesto();
  }

  cancelarRespuestaPendiente() {
    if (this.temporizadorRespuesta) {
      this.temporizadorRespuesta.remove(false);
      this.temporizadorRespuesta = null;
    }
  }

  // Resaltado de las zonas que trabajan (mejora M6). Solo cambia lo que hace
  // falta: una zona que sigue encendida entre dos fases no se reinicia, así
  // que el brillo no da un salto al pasar de «moverse» a «responder».
  resaltarZonas(ids = []) {
    for (const [id, overlay] of this.overlays) {
      const debeEstar = ids.includes(id);
      if (debeEstar && !this.resaltadas.has(id)) {
        overlay.resaltar({ movimientoReducido: this.movimientoReducido });
        this.resaltadas.add(id);
      } else if (!debeEstar && this.resaltadas.has(id)) {
        overlay.apagarResaltado({ movimientoReducido: this.movimientoReducido });
        this.resaltadas.delete(id);
      }
    }
  }

  // --- Controles del facilitador ------------------------------------------

  // Repetir la instrucción: vuelve a decir la frase del reto en curso y a
  // mostrarla en el globo. No es `audioManager.repetirUltima()` a propósito:
  // esa repite la última instrucción que haya sonado, y aquí el adulto
  // quiere la del reto, aunque Max haya dicho algo después.
  repetirInstruccion() {
    const frase = this.fraseInstruccion;
    if (!frase) return;
    audioManager.detenerVoz();
    this.dialogo.decir(frase.texto);
    audioManager.decir(frase.id, {
      categoria: 'instruccion',
      prioridad: 'alta',
      texto: frase.texto
    });
  }

  extenderReto() {
    if (!this.runner.extender(EXTENSION_SEG)) return;
    this.publicarInformacion();
  }

  saltarReto() {
    // Cortar la voz es parte de saltar: si no, la instrucción del reto que
    // el adulto acaba de dejar atrás sigue sonando encima del siguiente.
    audioManager.detenerVoz();
    this.runner.saltarReto();
  }

  reiniciarEtapa() {
    audioManager.detenerVoz();
    this.cancelarSostenido();
    this.detenerDemostracion();
    this.cancelarRespuestaPendiente();
    this.quitarObstaculo();
    // El gesto procedural lo suelta el propio actor: la escena ya no toca
    // la posición del lienzo a mano, así no hay dos sitios que la decidan.
    this.max.cancelarGesto();
    this.resaltarZonas([]);
    this.barra.reiniciar();
    this.runner.reiniciar();
    this.decir(GUION.movement.bienvenida, { categoria: 'reaccion' });
  }

  // Acelerador del reloj: herramienta de prueba, no de la actividad. Solo
  // responde con el modo técnico encendido, y lo deja escrito en el panel
  // para que nadie se confunda si se le queda puesto.
  alternarFactorDePrueba() {
    if (!this.modoTecnico?.activo) return false;
    this.factorTiempo = this.factorTiempo === 1 ? FACTOR_PRUEBA : 1;
    this.publicarInformacion();
    return true;
  }

  // --- Refresco de la interfaz -------------------------------------------

  refrescarHud() {
    const reto = this.runner.reto;
    if (this.runner.enCierre) {
      this.textoReto.setText('¡Circuito completo!');
      return;
    }
    this.textoReto.setText(`Reto ${reto.numero} de ${TOTAL_RETOS} · ${reto.nombre}`);
  }

  refrescarTarjeta(reto = this.runner.reto) {
    if (this.runner.enCierre) {
      this.textoAccion.setText('Un aplauso para el equipo.');
      this.textoAlternativa.setText('Respirar y tomar agua.');
      return;
    }
    if (!reto) return;
    this.textoAccion.setText(reto.accionNinos);
    this.textoAlternativa.setText(reto.alternativaBajoImpacto);
  }

  // Las líneas que el modo técnico muestra junto a la cuadrícula del lienzo.
  // Son las que se leen para verificar la etapa: qué reto, qué fase, cuánto
  // falta y cuánto dura el circuito completo a ritmo normal.
  publicarInformacion() {
    if (!this.modoTecnico) return;
    const reto = this.runner.reto;
    const total = DURACION_TOTAL_SEG;
    const minutos = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
    this.modoTecnico.registrarInformacion([
      `circuito  ${TOTAL_RETOS} retos, ${total} s previstos (${minutos}) a ritmo normal`,
      `reto      ${reto ? `${reto.numero}/${TOTAL_RETOS} ${reto.id}` : '—'}  ronda ${this.runner.ronda}/${this.runner.rondasDelReto}  ${reto ? `${reto.duracionSeg} s` : ''}`,
      `fase      ${this.runner.fase}  ${this.runner.restanteSeg} s de ${Math.round(this.runner.duracionFaseMs / 1000)} s`,
      `energia   ${Math.round(this.runner.energia * 100)} %  ·  retos cerrados ${this.runner.completados.length}/${TOTAL_RETOS}`,
      `zonas     ${this.runner.zonasIluminadas.join(', ') || '—'}`,
      `obstaculo ${reto ? reto.obstaculo.forma : '—'}  avance ${(this.obstaculo?.avance ?? 0).toFixed(2)}`,
      `escala    ${(this.escalaReal ?? 1).toFixed(3)} px reales por px de diseno`,
      `reloj     x${this.factorTiempo}${this.factorTiempo === 1 ? '' : '  (A: acelerador de PRUEBA encendido)'}`
    ]);
  }

  // El globo de diálogo (Phaser) y la voz/subtítulo (AudioManager) muestran
  // siempre la misma frase, elegida una sola vez (§3.2, §3.4).
  // `gesto: false` para las frases que suenan mientras Max está haciendo
  // un movimiento del circuito: si gesticulara al hablar, el clip de
  // hablar sustituiría al de saltar o bailar y Max no llegaría a hacerlo.
  decir(lista, { categoria = 'instruccion', gesto = true } = {}) {
    const frase = siguienteFrase(lista);
    if (!frase) return null;
    this.dialogo.decir(frase.texto);
    // Lo dice Max, no el AudioManager a secas: MaxActor reproduce D2/M2
    // mientras dura la voz y vuelve a su pose al terminar, contando las
    // voces encadenadas para no cerrar la boca entre frase y frase.
    this.max.hablar(frase.id, { categoria, texto: frase.texto, gesto });
    return frase;
  }

  // La instrucción del reto se guarda aparte: es la que repite el botón del
  // facilitador y la tecla `R`.
  decirInstruccion(reto) {
    const frase = this.decir(frasesDeReto(reto.id, 'instruccion'));
    if (frase) this.fraseInstruccion = frase;
  }

  // --- Reloj ---------------------------------------------------------------

  update(_tiempo, delta) {
    if (this.cerrando) return;

    this.runner.tic(delta * this.factorTiempo);

    const segundos = this.runner.restanteSeg;
    if (this.runner.fase === FASES.movimiento) {
      this.anillo.mostrarCuentaRegresiva({ progreso: this.runner.progresoFase, segundos });
    } else if (this.runner.fase === FASES.respiracion) {
      this.anillo.mostrarRespiracion({ segundos });
    }

    this.barra.establecer(this.runner.energia, {
      marcasLogradas: this.runner.completados.length
    });

    // El panel técnico se reescribe una vez por segundo, no sesenta: es
    // texto de Phaser y redibujar su textura cada fotograma no es gratis.
    if (this.modoTecnico?.activo && segundos !== this.ultimoSegundoDibujado) {
      this.ultimoSegundoDibujado = segundos;
      this.publicarInformacion();
    }

    this.modoTecnico?.actualizar();
  }

  // Salida al menú principal, visible en todas las etapas (hallazgo 2 del
  // encargo). La navegación la hace `flujo`, nunca la escena.
  construirBotonInicio() {
    this.botonInicio = new BotonInicio(this, { flujo: this.flujo });
  }

  construirBotonSiguiente() {
    this.botonSiguiente = new BotonSiguiente(this, { flujo: this.flujo });
  }


  // Lo único que se mueve del escenario (hallazgo 11). Ver
  // src/components/Ambiente.js: con `prefers-reduced-motion` no se crea.
  construirAmbiente() {
    this.ambiente = new Ambiente(this, {
      tipo: 'nubes',
      profundidad: -25,
      semilla: 31,
      movimientoReducido: this.movimientoReducido
    });
  }

}
