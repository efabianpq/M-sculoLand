import Phaser from 'phaser';

import ModoTecnico from '../app/ModoTecnico.js';
import ProgresoNutricion from '../app/ProgresoNutricion.js';
import audioManager from '../audio/AudioManager.js';
import { assetDe, rutaDeAsset } from '../app/Manifiesto.js';
import DialogueBox from '../components/DialogueBox.js';
import MaxActor from '../game/MaxActor.js';
import PlatoNutricion from '../components/PlatoNutricion.js';
import { DISPOSICION, GRUPOS } from '../data/foodItems.js';
import { GUION, frasesDeGrupo, siguienteFrase } from '../data/guion.js';
import { zonaPorId } from '../data/muscles.js';
import Ambiente from '../components/Ambiente.js';
import BotonInicio from '../components/BotonInicio.js';
import BotonSiguiente from '../components/BotonSiguiente.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const FONDO = 'bg_nutrition';
const SFX_AGREGA = 'sfx_overlay_aparece';
const SFX_CELEBRACION = 'sfx_celebracion';

const PROFUNDIDAD = {
  fondo: -30,
  mesa: 0,
  interfaz: 100,
  arrastre: 500,
  controles: 800
};

const MINIMO_TACTIL_REAL = 120;

// NutritionScene — escena 4 de la especificación (§7.1) y tarea P11 del plan
// de construcción.
//
// Qué hay en pantalla: Max (ya musculoso, de la etapa anterior) a la
// izquierda, el plato a media altura y una mesa con los cinco grupos de
// alimentos de src/data/foodItems.js abajo a la derecha.
//
// Dos formas de elegir, con el mismo resultado (ESPECIFICACION.md §7.1,
// RF-09): arrastrar el alimento hasta el plato, o pulsar el botón «Agregar»
// de su columna. Las dos llaman a `agregarAlPlato`, que es el único camino
// que toca el estado.
//
// La regla que no puede fallar vive en `ProgresoNutricion`, no aquí: el
// plato se completa con un alimento de cada grupo PRINCIPAL; las golosinas
// se agregan con el mismo gesto y la misma alegría que cualquier otro grupo,
// nunca con una reprimenda ni con un tope (CLAUDE.md, mejora §7.1: "nunca
// avergonzar por una selección").
//
// Cumple el contrato de escena de ARQUITECTURA.md §1.2, igual que
// MuscleScene y MovementFrontScene: el progreso se serializa y se restaura,
// la navegación se delega en `flujo`, el teclado entra por
// `accionFacilitador`, y todos los temporizadores y animaciones son de
// Phaser.
export default class NutritionScene extends Phaser.Scene {
  static key = 'nutrition';

  static meta = {
    id: 'nutrition',
    orden: 5,
    titulo: 'Alimentación variada',
    duracionObjetivoSeg: 210,
    assetsRequeridos: [FONDO, SFX_AGREGA, SFX_CELEBRACION, ...GRUPOS.map((grupo) => grupo.asset)],
    musica: 'mus_nutrition',
    permiteSaltar: true,
    tienePasosInternos: true
  };

  constructor() {
    super(NutritionScene.key);
  }

  init() {
    this.progreso = new ProgresoNutricion();
    this.iconos = new Map();
    this.avisosCarga = [];
    this.tweenSostenido = null;
    this.anilloActivo = null;
    this.cierreMostrado = false;
    this.cerrando = false;
    // prefers-reduced-motion: sin pulsos (ARQUITECTURA.md §5.3).
    this.movimientoReducido =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  preload() {
    BotonInicio.precargar(this);
    BotonSiguiente.precargar(this);
    this.load.on('loaderror', (archivo) => {
      this.avisosCarga.push(`no cargó ${archivo.key}`);
    });

    this.load.image(FONDO, rutaDeAsset(FONDO));
    // Una sola vista: en esta mesa Max siempre está de frente.
    MaxActor.precargar(this, { estado: 'musculoso', acciones: ['idle', 'hablar', 'flexionar', 'celebrar'] });

    for (const grupo of GRUPOS) this.load.image(grupo.asset, rutaDeAsset(grupo.asset));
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

    if (ctx.instantanea) this.progreso.restaurar(ctx.instantanea);

    this.construirFondo();
    this.construirMax();
    this.construirHud();
    this.construirDialogo();
    this.construirPlato();
    this.construirMesa();
    this.construirBandeja();
    this.construirAmbiente();
    this.construirBotonInicio();
    this.construirBotonSiguiente();
    this.construirControlesFacilitador();
    this.construirModoTecnico();
    this.vigilarZonasTactiles();

    audioManager.musica(NutritionScene.meta.musica);

    this.events.once('shutdown', () => this.onSalir('apagado'));

    this.aplicarInstantaneaVisual();
    this.refrescarTodo();

    if (!ctx.instantanea) this.decir(GUION.nutrition.bienvenida);
  }

  onSalir() {
    this.cerrando = true;
    this.cancelarSostenido();
    this.dialogo?.cancelarTemporizador();
    this.scale.off('resize', this.alRedimensionar, this);
    audioManager.detenerVoz();
  }

  onPausar() {
    this.cancelarSostenido();
  }

  onReanudar() {}

  onReiniciar() {
    this.reiniciarEtapa();
  }

  // Aquí no hay un "siguiente paso" que el espacio deba consumir (los niños
  // eligen alimentos, no avanzan una lista): mientras el plato no esté
  // completo, el espacio no hace nada y la etapa no avanza sola. Saltar (→)
  // sigue funcionando aunque el plato esté a medias (§1.5).
  avanzarPasoInterno() {
    return !this.progreso.completa;
  }

  estaCompleta() {
    return this.progreso.completa;
  }

  accionFacilitador(accion) {
    switch (accion) {
      case 'depuracion':
        this.modoTecnico.alternar();
        return true;
      case 'reiniciar':
        this.onReiniciar();
        return true;
      default:
        return false;
    }
  }

  serializar() {
    return this.progreso.serializar();
  }

  restaurar(instantanea = {}) {
    this.progreso.restaurar(instantanea);
    this.aplicarInstantaneaVisual();
    this.refrescarTodo();
  }

  // Deja el plato pintado como dice el estado restaurado, sin animación ni
  // sonido: volver atrás y adelante no repite la fiesta de cierre si ya
  // estaba completo (§1.5, el estado manda).
  aplicarInstantaneaVisual() {
    for (const grupo of GRUPOS) {
      this.plato.establecer(grupo.id, this.progreso.conteoDe(grupo.id));
    }
    this.cierreMostrado = this.progreso.completa;
  }

  // --- Construcción de la pantalla ---------------------------------------

  construirFondo() {
    const { width, height } = this.scale;
    this.fondoEsPlaceholder = assetDe(FONDO).estado === 'placeholder';
    if (!this.fondoEsPlaceholder) {
      this.add.image(0, 0, FONDO).setOrigin(0, 0).setDepth(PROFUNDIDAD.fondo);
      return;
    }
    this.add.graphics().setDepth(PROFUNDIDAD.fondo).fillStyle(0x12161f, 1).fillRect(0, 0, width, height);
  }

  construirMax() {
    this.max = new MaxActor(this, { ...DISPOSICION.max, vista: 'frontal', estado: 'musculoso' });
    // «Max llega cansado» (§7.1). La expresión es una pose fija con su
    // respiración; en cuanto llega el primer alimento vuelve a su idle.
    this.max.setExpresion('cansancio');
  }

  construirHud() {
    const { hud } = DISPOSICION;
    this.add
      .rectangle(0, 0, this.scale.width, hud.alto, 0x0b0e14, 0.6)
      .setOrigin(0, 0)
      .setDepth(PROFUNDIDAD.interfaz);

    this.add
      .text(hud.titulo.x, hud.titulo.y, '¡Armemos un plato variado!', {
        fontFamily: FUENTE,
        fontSize: '52px',
        color: '#ffffff'
      })
      .setOrigin(0, 0.5)
      .setDepth(PROFUNDIDAD.interfaz);

    this.textoContador = this.add
      .text(hud.contador.x, hud.contador.y, '', {
        fontFamily: FUENTE,
        fontSize: '56px',
        color: '#ffd166'
      })
      .setOrigin(1, 0.5)
      .setDepth(PROFUNDIDAD.interfaz);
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

  construirPlato() {
    this.plato = new PlatoNutricion(this, DISPOSICION.plato, {
      grupos: GRUPOS,
      movimientoReducido: this.movimientoReducido
    });
    this.plato.setProfundidad(PROFUNDIDAD.interfaz);
  }

  // Superficie de la mesa, dibujada (no hay asset de mesa todavía): solo da
  // contexto visual a la columna de alimentos.
  construirMesa() {
    const { bandeja } = DISPOSICION;
    const filas = GRUPOS.length;
    const xDesde = bandeja.iconoX - bandeja.icono.ancho / 2 - 20;
    const xHasta = bandeja.botonX + bandeja.boton.ancho / 2 + 20;
    const yDesde = bandeja.yInicio - Math.max(bandeja.icono.alto, bandeja.boton.alto) / 2 - 20;
    const yHasta =
      bandeja.yInicio + bandeja.separacion * (filas - 1) + Math.max(bandeja.icono.alto, bandeja.boton.alto) / 2 + 20;

    const g = this.add.graphics().setDepth(PROFUNDIDAD.mesa - 1);
    g.fillStyle(0x6b4a33, 0.9);
    g.fillRoundedRect(xDesde, yDesde, xHasta - xDesde, yHasta - yDesde, 28);
    g.lineStyle(4, 0x4a3221, 1);
    g.strokeRoundedRect(xDesde, yDesde, xHasta - xDesde, yHasta - yDesde, 28);
  }

  construirBandeja() {
    const { bandeja } = DISPOSICION;
    this.iconos.clear();
    GRUPOS.forEach((grupo, indice) => {
      const y = bandeja.yInicio + indice * bandeja.separacion;
      this.crearItemBandeja(grupo, y, bandeja);
    });
  }

  // Cada fila: el ícono (arrastrable a mano y con el dedo), el nombre del
  // grupo y el botón «Agregar al plato» como alternativa sin arrastre
  // (RF-09). El ícono reutiliza el dibujo del grupo completo: ningún
  // alimento individual tiene arte propio todavía (comentario de
  // foodItems.js). Toda la columna vive a la derecha del límite que impone
  // el subtítulo grande (comentario de DISPOSICION en foodItems.js).
  crearItemBandeja(grupo, y, bandeja) {
    const posOriginal = { x: bandeja.iconoX, y };

    const arrastre = this.add.container(bandeja.iconoX, y).setDepth(PROFUNDIDAD.mesa);
    const imagen = this.add.image(0, 0, grupo.asset).setDisplaySize(bandeja.icono.ancho, bandeja.icono.alto);
    const marca = this.add
      .text(bandeja.icono.ancho / 2 - 18, -bandeja.icono.alto / 2 + 18, '✔', {
        fontFamily: FUENTE,
        fontSize: '40px',
        color: '#ffffff'
      })
      .setOrigin(0.5)
      .setVisible(false);

    arrastre.add([imagen, marca]);
    arrastre.setSize(bandeja.icono.ancho, bandeja.icono.alto).setInteractive({ useHandCursor: true });
    arrastre.setData('posOriginal', posOriginal);
    this.input.setDraggable(arrastre);

    arrastre.on('dragstart', () => arrastre.setDepth(PROFUNDIDAD.arrastre));
    arrastre.on('drag', (_pointer, dragX, dragY) => {
      arrastre.x = dragX;
      arrastre.y = dragY;
    });
    arrastre.on('dragend', () => {
      arrastre.setDepth(PROFUNDIDAD.mesa);
      if (this.puntoEnPlato(arrastre.x, arrastre.y)) this.agregarAlPlato(grupo.id);
      this.regresarIcono(arrastre);
    });

    this.add
      .text(bandeja.etiquetaX, y, grupo.nombre, {
        fontFamily: FUENTE,
        fontSize: `${bandeja.etiqueta.tamano}px`,
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: bandeja.etiquetaAncho }
      })
      .setOrigin(0.5)
      .setDepth(PROFUNDIDAD.mesa);

    this.crearBotonAgregar(grupo, bandeja.botonX, y, bandeja.boton);

    this.iconos.set(grupo.id, { marca });
  }

  crearBotonAgregar(grupo, x, y, { ancho, alto }) {
    const color = Number.parseInt(grupo.color.replace('#', ''), 16);
    const contenedor = this.add.container(x, y).setDepth(PROFUNDIDAD.mesa);

    const g = this.add.graphics();
    g.fillStyle(0x1d2941, 1);
    g.fillRoundedRect(-ancho / 2, -alto / 2, ancho, alto, 20);
    g.lineStyle(4, color, 1);
    g.strokeRoundedRect(-ancho / 2, -alto / 2, ancho, alto, 20);

    const simbolo = this.add
      .text(0, -18, '+', { fontFamily: FUENTE, fontSize: '44px', color: '#ffffff' })
      .setOrigin(0.5);
    const texto = this.add
      .text(0, 32, 'Agregar', { fontFamily: FUENTE, fontSize: '26px', color: '#ffffff' })
      .setOrigin(0.5);

    contenedor.add([g, simbolo, texto]);
    contenedor.setSize(ancho, alto).setInteractive({ useHandCursor: true });

    contenedor.on('pointerover', () => contenedor.setScale(1.04));
    contenedor.on('pointerout', () => contenedor.setScale(1));
    contenedor.on('pointerdown', () => contenedor.setScale(0.96));
    contenedor.on('pointerup', () => {
      contenedor.setScale(1);
      this.agregarAlPlato(grupo.id);
    });

    return contenedor;
  }

  construirControlesFacilitador() {
    this.crearBotonSostenido({
      ...DISPOSICION.reinicio,
      etiqueta: '⟲',
      descripcion: 'reiniciar la etapa',
      alAccionar: () => this.reiniciarEtapa()
    });

    this.crearBotonSostenido({
      ...DISPOSICION.volver,
      etiqueta: '⟵',
      descripcion: 'volver a la etapa anterior',
      alAccionar: () => this.flujo?.retroceder()
    });
  }

  // Botón discreto al 25 % de opacidad con pulsación sostenida, igual que en
  // MuscleScene y MovementFrontScene (ARQUITECTURA.md §1.5 y §5.4).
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
    contenedor.setData('descripcion', descripcion);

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

    contenedor.on('pointerover', () => contenedor.setAlpha(0.9));
    contenedor.on('pointerout', () => {
      contenedor.setAlpha(0.25);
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

  // No hay overlays musculares en esta escena: el modo técnico solo muestra
  // la cuadrícula del lienzo y los avisos de carga / zonas táctiles.
  construirModoTecnico() {
    this.modoTecnico = new ModoTecnico(this, {
      lienzo: this.max.lienzo,
      canvas: MaxActor.LIENZO,
      zonas: [],
      origen: DISPOSICION.max.origen,
      escala: this.max.escala,
      paso: DISPOSICION.depuracion.paso,
      info: DISPOSICION.depuracion.info,
      estaHabilitada: () => false,
      avisos: this.avisosCarga
    });
  }

  // --- Interacción ---------------------------------------------------------

  // ¿El punto cayó dentro del plato? Un círculo, no una distancia al pixel:
  // soltar cerca del borde también cuenta (los niños de 4 años no apuntan
  // con precisión de adulto).
  puntoEnPlato(x, y) {
    const { plato } = DISPOSICION;
    const radio = plato.radio + plato.grosor;
    const dx = x - plato.x;
    const dy = y - plato.y;
    return dx * dx + dy * dy <= radio * radio;
  }

  regresarIcono(arrastre) {
    const { x, y } = arrastre.getData('posOriginal');
    this.tweens.add({ targets: arrastre, x, y, duration: 260, ease: 'Back.easeOut' });
  }

  // Único camino que toca el estado, venga de arrastrar y soltar o de
  // pulsar el botón (§7.1, RF-09): los dos terminan aquí con el mismo
  // resultado, la misma reacción de Max y el mismo sonido.
  agregarAlPlato(idGrupo) {
    const resultado = this.progreso.agregar(idGrupo);
    if (!resultado.ok) return;

    const { grupo, conteo, completa } = resultado;
    this.plato.establecer(grupo.id, conteo);
    audioManager.efecto(SFX_AGREGA);

    // El cansancio con el que llegó se le quita con el primer alimento:
    // pasa a su idle (M1) y de ahí en adelante reacciona hablando (M2),
    // que es lo que hace `decir` unas líneas más abajo.
    this.max.setExpresion('alegria');
    this.max.play('idle');

    this.refrescarTodo();

    // Las golosinas no tienen "instrucción" que repetir con R, son una
    // reacción corta como cualquier otra alegría de Max (§3.2, §3.4): nunca
    // un regaño, nunca una comparación.
    const frasesGrupo = frasesDeGrupo(grupo.id);
    this.decir(frasesGrupo || GUION.nutrition.bienvenida, { categoria: 'reaccion' });

    if (completa && !this.cierreMostrado) {
      this.cierreMostrado = true;
      this.time.delayedCall(900, () => {
        if (this.cerrando) return;
        this.celebrarCierre();
      });
    }
  }

  // Plato variado: Max se queda riéndose. Es la cara con la que termina la
  // etapa, no un gesto de un segundo, para que la foto final del plato sea
  // un Max contento y no un Max neutro.
  celebrarCierre() {
    audioManager.efecto(SFX_CELEBRACION);
    // Primero la cara, luego la frase: Max habla (M2) sobre la pose de
    // risa y vuelve a ella al terminar, porque `volverAReposo` restaura la
    // expresión vigente.
    this.max.setExpresion('risa');
    this.decir(GUION.nutrition.cierre);
  }

  // Reinicio del facilitador: el plato vuelve a cero, sin recargar la
  // página (ESPECIFICACION.md §5.3, misma idea que MuscleScene).
  reiniciarEtapa() {
    audioManager.detenerVoz();
    this.cancelarSostenido();
    this.progreso.reiniciar();
    this.plato.reiniciar();
    this.cierreMostrado = false;
    this.max.detenerAnimacion({ volverAReposo: false });
    this.max.setExpresion('cansancio');
    this.refrescarTodo();
    this.decir(GUION.nutrition.bienvenida, { categoria: 'reaccion' });
  }

  // --- Refresco de la interfaz ---------------------------------------------

  refrescarTodo() {
    this.textoContador.setText(this.progreso.texto);
    this.plato.establecerContador(this.progreso.texto);
    for (const [idGrupo, { marca }] of this.iconos) {
      marca.setVisible(this.progreso.tieneAlgo(idGrupo));
    }
  }

  // --- Verificaciones de desarrollo ---------------------------------------

  vigilarZonasTactiles() {
    this.scale.on('resize', this.alRedimensionar, this);
    this.alRedimensionar();
  }

  alRedimensionar() {
    const pxDeDisenoPorPxReal = this.scale.displayScale.x || 1;
    const avisos = [...this.avisosCarga];
    const { bandeja } = DISPOSICION;

    const controles = [
      ['icono de alimento', bandeja.icono.ancho],
      ['boton agregar', bandeja.boton.alto]
    ];

    for (const [nombre, ladoDiseno] of controles) {
      const real = ladoDiseno / pxDeDisenoPorPxReal;
      avisos.push(`${nombre}: ${ladoDiseno} px de diseno = ${real.toFixed(0)} px reales`);
      if (real < MINIMO_TACTIL_REAL) {
        avisos.push(`${nombre} por debajo de ${MINIMO_TACTIL_REAL} px reales`);
        console.warn(
          `NutritionScene: ${nombre} mide ${real.toFixed(0)} px reales, por debajo del mínimo de ${MINIMO_TACTIL_REAL} px (ARQUITECTURA.md §5.2).`
        );
      }
    }

    this.modoTecnico?.registrarAvisos(avisos);
  }

  // El globo de diálogo (Phaser) y la voz/subtítulo (AudioManager) muestran
  // siempre la misma frase, elegida una sola vez (§3.2, §3.4).
  // `gesto: false` para la reacción que sigue justo a `setExpresion()`
  // (hallazgo 4 del segundo encargo): sin esto, el clip de hablar pisaba la
  // cara que la escena acababa de poner (alegría, risa, cansancio) un
  // instante antes de que la voz terminara y la devolviera igual.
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

  update() {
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
      tipo: 'motas',
      profundidad: -5,
      semilla: 53,
      movimientoReducido: this.movimientoReducido
    });
  }

}
