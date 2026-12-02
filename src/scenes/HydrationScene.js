import Phaser from 'phaser';

import ModoTecnico from '../app/ModoTecnico.js';
import ProgresoHidratacion from '../app/ProgresoHidratacion.js';
import audioManager from '../audio/AudioManager.js';
import { assetDe, rutaDeAsset } from '../app/Manifiesto.js';
import DialogueBox from '../components/DialogueBox.js';
import MaxActor from '../game/MaxActor.js';
import { DISPOSICION, VASOS } from '../data/hydrationDisposicion.js';
import { GUION } from '../data/guion.js';
import { zonaPorId } from '../data/muscles.js';
import Ambiente from '../components/Ambiente.js';
import BotonInicio from '../components/BotonInicio.js';
import BotonSiguiente from '../components/BotonSiguiente.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const FONDO = 'bg_hydration';
const SFX_BEBIDA = 'sfx_bebida';

const PROFUNDIDAD = {
  fondo: -30,
  mesa: 0,
  interfaz: 100,
  controles: 800
};

const MINIMO_TACTIL_REAL = 120;

// HydrationScene — escena 5 de la especificación (§7.2) y tarea P12 del plan
// de construcción.
//
// Qué hay en pantalla: Max en el centro, sediento, y una fila de 2 o 3
// vasos de agua a su derecha (src/data/hydrationDisposicion.js). Los tres
// vasos son agua; solo cambia el tamaño. Elegir cualquiera produce la misma
// reacción (RF-10: "seleccionar agua para hidratar a Max"), así que no hay
// un vaso "equivocado" ni un mensaje de culpa (CLAUDE.md).
//
// Un solo paso interno: elegir un vaso completa la etapa
// (ARQUITECTURA.md §1.1, fila 6). El estado vive en ProgresoHidratacion, no
// aquí, y se serializa/restaura igual que en MuscleScene y NutritionScene.
export default class HydrationScene extends Phaser.Scene {
  static key = 'hydration';

  static meta = {
    id: 'hydration',
    orden: 6,
    titulo: 'Hidratación',
    duracionObjetivoSeg: 90,
    assetsRequeridos: [FONDO, SFX_BEBIDA, ...VASOS.map((vaso) => vaso.asset)],
    musica: 'mus_hydration',
    permiteSaltar: true,
    tienePasosInternos: true
  };

  constructor() {
    super(HydrationScene.key);
  }

  init() {
    this.progreso = new ProgresoHidratacion();
    this.avisosCarga = [];
    this.vasos = new Map();
    this.cerrando = false;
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
    for (const vaso of VASOS) this.load.image(vaso.asset, rutaDeAsset(vaso.asset));
    MaxActor.precargar(this, { estado: 'musculoso', acciones: ['idle', 'hablar', 'beber'] });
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
    this.construirDialogo();
    this.construirVasos();
    this.construirAmbiente();
    this.construirBotonInicio();
    this.construirBotonSiguiente();
    this.construirControlesFacilitador();
    this.construirModoTecnico();
    this.vigilarZonasTactiles();

    audioManager.musica(HydrationScene.meta.musica);

    this.events.once('shutdown', () => this.onSalir('apagado'));

    this.aplicarInstantaneaVisual();

    if (!ctx.instantanea) this.decir(GUION.hydration[0]);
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
  }

  // Si ya había un vaso elegido (al repetir la etapa), Max queda bebiendo
  // sin repetir la fiesta ni el sonido: el estado manda (§1.5).
  aplicarInstantaneaVisual() {
    if (!this.progreso.completa) return;
    for (const [, { marca }] of this.vasos) marca.setVisible(false);
    const elegido = this.vasos.get(this.progreso.vasoElegido);
    if (elegido) elegido.marca.setVisible(true);
    this.max.setExpresion('risa');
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
    // Max llega con sed (§7.2). La expresión es una pose fija con su
    // respiración: en el arte ilustrado la cara no es una capa aparte, así
    // que una expresión y un clip no pueden convivir.
    this.max.setExpresion('sed');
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

  // Cada vaso es un PNG ilustrado (`vaso_pequeno`, `vaso_mediano`,
  // `vaso_grande`): el mismo gesto —pulsar— con el mismo resultado para los
  // tres, así ningún vaso se siente "mejor" que otro.
  construirVasos() {
    const { vasos } = DISPOSICION;
    this.vasos.clear();

    VASOS.forEach((vaso, indice) => {
      const x = vasos.xInicio + indice * vasos.separacion;
      this.crearVaso(vaso, x, vasos);
    });
  }

  // Los tres vasos se apoyan en la misma línea de mesa (`baseY`): solo
  // cambia su tamaño, nunca su apoyo. La zona táctil se ancla igual y mide
  // lo mismo para los tres, así que el vaso "pequeño" no queda con un área
  // de toque por debajo del mínimo de 120 px (CLAUDE.md).
  crearVaso(vaso, x, vasos) {
    const alto = vasos.altoMaximo * vaso.alturaRel;
    // El dibujo mide 300 × 420 y se escala por el alto; el ancho sale de la
    // proporción para que el vidrio no salga deformado.
    const ancho = alto * (300 / 420);
    const baseY = vasos.baseY;

    const contenedor = this.add.container(x, baseY).setDepth(PROFUNDIDAD.mesa);

    const imagen = this.add.image(0, 0, vaso.asset).setOrigin(0.5, 1).setDisplaySize(ancho, alto);

    const marca = this.add
      .text(0, -alto - 16, '✔', { fontFamily: FUENTE, fontSize: '48px', color: '#ffffff' })
      .setOrigin(0.5)
      .setVisible(false);

    contenedor.add([imagen, marca]);
    const ladoTactil = Math.max(140, ancho);
    contenedor.setInteractive(
      new Phaser.Geom.Rectangle(-ladoTactil / 2, -vasos.altoMaximo, ladoTactil, vasos.altoMaximo),
      Phaser.Geom.Rectangle.Contains
    );
    contenedor.input.cursor = 'pointer';

    contenedor.on('pointerover', () => contenedor.setScale(1.05));
    contenedor.on('pointerout', () => contenedor.setScale(1));
    contenedor.on('pointerdown', () => contenedor.setScale(0.95));
    contenedor.on('pointerup', () => {
      contenedor.setScale(1.05);
      this.elegirVaso(vaso.id);
    });

    // Contorno oscuro: el rótulo cae sobre el suelo claro del cuarto y sin
    // él no llega al contraste de 4,5:1 que exige CLAUDE.md.
    this.add
      .text(x, vasos.etiqueta.y, vaso.nombre, {
        fontFamily: FUENTE,
        fontSize: `${vasos.etiqueta.tamano}px`,
        color: '#ffffff',
        align: 'center',
        stroke: '#10131a',
        strokeThickness: 6
      })
      .setOrigin(0.5)
      .setDepth(PROFUNDIDAD.mesa);

    this.vasos.set(vaso.id, { contenedor, marca });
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
  // MuscleScene, MovementFrontScene y NutritionScene (ARQUITECTURA.md §1.5
  // y §5.4).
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

  // --- Interacción ----------------------------------------------------------

  // Único camino que toca el estado (§7.2, RF-10): cualquier vaso produce la
  // misma reacción de Max, nunca un regaño ni una comparación.
  elegirVaso(idVaso) {
    if (this.progreso.completa) return;

    this.progreso.elegir(idVaso);
    const elegido = this.vasos.get(idVaso);
    elegido?.marca.setVisible(true);

    audioManager.efecto(SFX_BEBIDA);

    const reducido = this.movimientoReducido;
    // Bebe (M12) y se queda riéndose: el agua le sentó bien.
    this.max.reproducirAnimacion('beber', {
      movimientoReducido: reducido,
      alTerminar: () => {
        if (this.cerrando || !this.max) return;
        // Ya bebió: se queda riéndose y entonces habla. Las dos frases van
        // DESPUÉS del trago y no a la vez, porque el clip de hablar
        // sustituiría al de beber y Max no llegaría a beber nunca.
        this.max.setExpresion('risa');
        this.celebrarElAgua();
      }
    });
  }

  // El globo (Phaser) y la voz/subtítulo (AudioManager) muestran siempre la
  // misma frase (§3.2, §3.4): la segunda línea espera a que termine de
  // sonar la primera en vez de usar un temporizador a ojo, que se habría
  // desincronizado con la voz real (más lenta que la de prueba).
  celebrarElAgua() {
    this.decir(GUION.hydration[1], {
      categoria: 'reaccion',
      alTerminar: () => {
        if (this.cerrando) return;
        this.decir(GUION.hydration[2], { categoria: 'reaccion' });
      }
    });
  }

  // Reinicio del facilitador: vuelve a pedir que elijan un vaso, sin
  // recargar la página (mismo criterio que NutritionScene).
  reiniciarEtapa() {
    audioManager.detenerVoz();
    this.cancelarSostenido();
    this.progreso.reiniciar();
    for (const [, { marca }] of this.vasos) marca.setVisible(false);
    this.max.detenerAnimacion({ volverAReposo: false });
    this.max.setExpresion('sed');
    this.decir(GUION.hydration[0]);
  }

  // --- Verificaciones de desarrollo ------------------------------------------

  vigilarZonasTactiles() {
    this.scale.on('resize', this.alRedimensionar, this);
    this.alRedimensionar();
  }

  alRedimensionar() {
    const pxDeDisenoPorPxReal = this.scale.displayScale.x || 1;
    const avisos = [...this.avisosCarga];
    const { vasos } = DISPOSICION;

    const real = vasos.ancho / pxDeDisenoPorPxReal;
    avisos.push(`vaso: ${vasos.ancho} px de diseno = ${real.toFixed(0)} px reales`);
    if (real < MINIMO_TACTIL_REAL) {
      avisos.push(`vaso por debajo de ${MINIMO_TACTIL_REAL} px reales`);
      console.warn(
        `HydrationScene: el vaso mide ${real.toFixed(0)} px reales, por debajo del mínimo de ${MINIMO_TACTIL_REAL} px (ARQUITECTURA.md §5.2).`
      );
    }

    this.modoTecnico?.registrarAvisos(avisos);
  }

  decir(frase, { categoria = 'instruccion', gesto = true, alTerminar } = {}) {
    if (!frase) return null;
    this.dialogo.decir(frase.texto);
    // Lo dice Max, no el AudioManager a secas: MaxActor reproduce D2/M2
    // mientras dura la voz y vuelve a su pose al terminar, contando las
    // voces encadenadas para no cerrar la boca entre frase y frase.
    this.max.hablar(frase.id, { categoria, texto: frase.texto, gesto, alTerminar });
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
      semilla: 61,
      movimientoReducido: this.movimientoReducido
    });
  }

}
