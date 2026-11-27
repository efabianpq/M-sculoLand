import Phaser from 'phaser';

import ModoTecnico from '../app/ModoTecnico.js';
import ProgresoDescanso from '../app/ProgresoDescanso.js';
import audioManager from '../audio/AudioManager.js';
import { assetDe, rutaDeAsset } from '../app/Manifiesto.js';
import DialogueBox from '../components/DialogueBox.js';
import MaxActor from '../game/MaxActor.js';
import { DISPOSICION, TIEMPOS } from '../data/sleepDisposicion.js';
import { GUION } from '../data/guion.js';
import { zonaPorId } from '../data/muscles.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const FONDO = 'bg_bedroom';
const SFX_CELEBRACION = 'sfx_celebracion';

const PROFUNDIDAD = {
  fondo: -30,
  velo: -20,
  cama: 0,
  // Max va POR ENCIMA de la cama: al acostarse se tumba sobre ella, y con
  // la misma profundidad el rectángulo de la cama lo taparía por completo.
  max: 20,
  luna: 10,
  interfaz: 100,
  controles: 800
};

const MINIMO_TACTIL_REAL = 120;

// SleepScene — escena 6 de la especificación (§7.3) y tarea P12 del plan de
// construcción.
//
// Qué hay en pantalla: Max bosteza junto a una cama (dibujada, igual que la
// mesa de NutritionScene: no hay arte propio todavía). Los niños lo
// acuestan tocándola; la luz se atenúa, aparece la luna, Max se duerme y
// despierta recuperado (ESPECIFICACION.md §7.3).
//
// Un solo paso interno, como en HydrationScene: tocar la cama completa la
// etapa (ARQUITECTURA.md §1.1, fila 7). Nada usa setTimeout — la secuencia
// completa (atenuar, dormir, despertar) corre con this.time.delayedCall y
// this.tweens, que Phaser limpia solo al cerrar la escena (regla 3 del
// contrato). La transición de luz es un fundido lineal de alfa, nunca un
// salto brusco (CLAUDE.md: máximo 3 destellos por segundo).
export default class SleepScene extends Phaser.Scene {
  static key = 'sleep';

  static meta = {
    id: 'sleep',
    orden: 7,
    titulo: 'Descanso',
    duracionObjetivoSeg: 90,
    assetsRequeridos: [FONDO, SFX_CELEBRACION],
    musica: 'mus_sleep',
    permiteSaltar: true,
    tienePasosInternos: true
  };

  constructor() {
    super(SleepScene.key);
  }

  init() {
    this.progreso = new ProgresoDescanso();
    this.avisosCarga = [];
    this.cerrando = false;
    this.movimientoReducido =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  preload() {
    this.load.on('loaderror', (archivo) => {
      this.avisosCarga.push(`no cargó ${archivo.key}`);
    });

    this.load.image(FONDO, rutaDeAsset(FONDO));
    MaxActor.precargar(this, { estado: 'musculoso', acciones: ['idle', 'hablar', 'dormir', 'celebrar'] });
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
    this.construirVelo();
    this.construirLuna();
    this.construirMax();
    this.construirCama();
    this.construirDialogo();
    this.construirControlesFacilitador();
    this.construirModoTecnico();
    this.vigilarZonasTactiles();

    audioManager.musica(SleepScene.meta.musica);

    this.events.once('shutdown', () => this.onSalir('apagado'));

    this.aplicarInstantaneaVisual();

    if (!ctx.instantanea) this.decir(GUION.sleep[0]);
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

  // Si la etapa ya estaba completa (al repetir), se deja a Max despierto y
  // la luz normal, sin repetir la secuencia de dormir (§1.5, el estado
  // manda).
  aplicarInstantaneaVisual() {
    if (!this.progreso.completa) return;
    this.cama?.setAlpha(0.4);
    this.velo.setAlpha(0);
    this.luna.setAlpha(0);
    this.max.detenerAnimacion();
    this.max.setExpresion('alegria');
    this.max.reproducirAnimacion('idle', { movimientoReducido: this.movimientoReducido });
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

  // Velo de noche: tapa toda la pantalla y sube de alfa cuando Max se
  // acuesta. Por encima del fondo y por debajo de la cama y de Max, para
  // que el cuarto se oscurezca sin esconder a quien está durmiendo.
  construirVelo() {
    const { width, height } = this.scale;
    this.velo = this.add
      .rectangle(0, 0, width, height, 0x060a18, 1)
      .setOrigin(0, 0)
      .setDepth(PROFUNDIDAD.velo)
      .setAlpha(0);
  }

  construirLuna() {
    const { luna } = DISPOSICION;
    this.luna = this.add.container(luna.x, luna.y).setDepth(PROFUNDIDAD.luna).setAlpha(0);
    const g = this.add.graphics();
    g.fillStyle(0xfff3c4, 0.95);
    g.fillCircle(0, 0, luna.radio);
    g.fillStyle(0x060a18, 1);
    g.fillCircle(luna.radio * 0.4, -luna.radio * 0.3, luna.radio * 0.8);
    this.luna.add(g);
  }

  construirMax() {
    this.max = new MaxActor(this, { ...DISPOSICION.max, vista: 'frontal', estado: 'musculoso' });
    this.max.setProfundidad(PROFUNDIDAD.max);
    this.max.setExpresion('cansancio');
    this.max.reproducirAnimacion('idle', { movimientoReducido: this.movimientoReducido });
  }

  // La cama: dibujada (sin arte propio todavía, igual que la mesa de
  // NutritionScene). Toda la caja es la zona táctil, bien por encima del
  // mínimo de 120 px.
  construirCama() {
    const { cama } = DISPOSICION;
    const contenedor = this.add.container(cama.x + cama.ancho / 2, cama.y + cama.alto / 2).setDepth(PROFUNDIDAD.cama);

    const g = this.add.graphics();
    g.fillStyle(0x6b4a33, 1);
    g.fillRoundedRect(-cama.ancho / 2, -cama.alto / 2, cama.ancho, cama.alto, 24);
    g.fillStyle(0xe9e9e9, 1);
    g.fillRoundedRect(-cama.ancho / 2 + 20, -cama.alto / 2 - 30, cama.ancho / 3, 60, 18);
    g.lineStyle(4, 0x4a3221, 1);
    g.strokeRoundedRect(-cama.ancho / 2, -cama.alto / 2, cama.ancho, cama.alto, 24);

    contenedor.add(g);
    contenedor.setSize(cama.ancho, cama.alto).setInteractive({ useHandCursor: true });

    contenedor.on('pointerover', () => {
      if (!this.progreso.dormido) contenedor.setScale(1.03);
    });
    contenedor.on('pointerout', () => contenedor.setScale(1));
    contenedor.on('pointerup', () => {
      contenedor.setScale(1);
      this.acostarAMax();
    });

    this.cama = contenedor;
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
  // las demás escenas (ARQUITECTURA.md §1.5 y §5.4).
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

  // --- Secuencia de dormir y despertar --------------------------------------

  // Único camino que toca el estado (§7.3): tocar la cama una vez basta.
  // Mientras la secuencia corre, un segundo toque no hace nada (progreso
  // manda, no un flag de "animación en curso" aparte).
  acostarAMax() {
    if (this.progreso.dormido) return;
    this.progreso.acostar();

    const reducido = this.movimientoReducido;

    this.tweens.add({
      targets: [this.velo],
      alpha: 0.6,
      duration: TIEMPOS.atenuarMs,
      ease: 'Sine.easeInOut'
    });
    this.tweens.add({
      targets: [this.luna],
      alpha: 1,
      duration: TIEMPOS.atenuarMs,
      ease: 'Sine.easeInOut'
    });

    // El globo y la voz/subtítulo muestran siempre la misma frase (§3.2,
    // §3.4): la segunda línea espera a que termine de sonar la primera, no
    // a un temporizador a ojo. Cuánto dura "dormido" es un asunto aparte
    // (TIEMPOS.dormidoMs), que corre sobre el final de la animación, no de
    // la voz.
    this.decir(GUION.sleep[1], {
      categoria: 'reaccion',
      alTerminar: () => {
        if (this.cerrando) return;
        this.decir(GUION.sleep[2], { categoria: 'reaccion' });
      }
    });

    // Acostarse no es un clip: la Fase 3 no entregó M14, y M15 (dormir) ya
    // viene dibujada tumbada. MaxActor lo resuelve llevándolo a la cama con
    // un fundido corto y dejándolo en el bucle de dormir.
    this.max.acostar({
      destino: DISPOSICION.max.origenAcostado,
      movimientoReducido: reducido,
      alTerminar: () => {
        if (this.cerrando) return;
        this.time.delayedCall(TIEMPOS.dormidoMs, () => this.despertarAMax());
      }
    });
  }

  despertarAMax() {
    if (this.cerrando) return;
    this.progreso.despertar();

    this.tweens.add({
      targets: [this.velo],
      alpha: 0,
      duration: TIEMPOS.despertarMs,
      ease: 'Sine.easeInOut'
    });
    this.tweens.add({
      targets: [this.luna],
      alpha: 0,
      duration: TIEMPOS.despertarMs,
      ease: 'Sine.easeInOut'
    });

    this.max.despertar({
      destino: DISPOSICION.max.origen,
      movimientoReducido: this.movimientoReducido,
      alTerminar: () => {
        if (this.cerrando || !this.max) return;
        this.max.setExpresion('alegria');
        this.max.play('celebrar');
      }
    });

    audioManager.efecto(SFX_CELEBRACION);
    this.decir(GUION.sleep[3], { categoria: 'reaccion' });
  }

  // Reinicio del facilitador: vuelve a pedir que lo acuesten, sin recargar
  // la página (mismo criterio que NutritionScene y HydrationScene).
  reiniciarEtapa() {
    audioManager.detenerVoz();
    this.cancelarSostenido();
    this.progreso.reiniciar();
    this.velo.setAlpha(0);
    this.luna.setAlpha(0);
    this.max.detenerAnimacion({ volverAReposo: false });
    this.max.lienzo.setAngle(0).setAlpha(1);
    this.max.setPosicion(DISPOSICION.max.origen.x, DISPOSICION.max.origen.y);
    this.max.setExpresion('cansancio');
    this.decir(GUION.sleep[0]);
  }

  // --- Verificaciones de desarrollo ------------------------------------------

  vigilarZonasTactiles() {
    this.scale.on('resize', this.alRedimensionar, this);
    this.alRedimensionar();
  }

  alRedimensionar() {
    const pxDeDisenoPorPxReal = this.scale.displayScale.x || 1;
    const avisos = [...this.avisosCarga];
    const { cama } = DISPOSICION;

    const realAncho = cama.ancho / pxDeDisenoPorPxReal;
    const realAlto = cama.alto / pxDeDisenoPorPxReal;
    avisos.push(`cama: ${cama.ancho}x${cama.alto} px de diseno = ${realAncho.toFixed(0)}x${realAlto.toFixed(0)} px reales`);
    if (realAncho < MINIMO_TACTIL_REAL || realAlto < MINIMO_TACTIL_REAL) {
      avisos.push(`cama por debajo de ${MINIMO_TACTIL_REAL} px reales`);
      console.warn(
        `SleepScene: la cama mide ${realAncho.toFixed(0)}x${realAlto.toFixed(0)} px reales, por debajo del mínimo de ${MINIMO_TACTIL_REAL} px (ARQUITECTURA.md §5.2).`
      );
    }

    this.modoTecnico?.registrarAvisos(avisos);
  }

  decir(frase, { categoria = 'instruccion', alTerminar } = {}) {
    if (!frase) return null;
    this.dialogo.decir(frase.texto);
    audioManager.decir(frase.id, { categoria, texto: frase.texto, alTerminar });
    return frase;
  }

  update() {
    this.modoTecnico?.actualizar();
  }
}
