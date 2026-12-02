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
import BotonInicio from '../components/BotonInicio.js';
import BotonSiguiente from '../components/BotonSiguiente.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const FONDO = 'bg_bedroom';
const ASSET_CAMA = 'obj_cama';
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
    assetsRequeridos: [FONDO, ASSET_CAMA, SFX_CELEBRACION],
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
    BotonInicio.precargar(this);
    BotonSiguiente.precargar(this);
    this.load.on('loaderror', (archivo) => {
      this.avisosCarga.push(`no cargó ${archivo.key}`);
    });

    this.load.image(FONDO, rutaDeAsset(FONDO));
    this.load.image(ASSET_CAMA, rutaDeAsset(ASSET_CAMA));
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
    this.construirZetas();
    this.construirCama();
    this.construirDialogo();
    this.construirBotonInicio();
    this.construirBotonSiguiente();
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
    this.detenerLlamadaCama();
    this.cama?.setAlpha(0.75);
    this.velo.setAlpha(0);
    this.luna.setAlpha(0);
    this.max.detenerAnimacion({ volverAReposo: false });
    this.max.setExpresion('alegria');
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

  // Halo sobre la luna que ya dibuja el fondo dentro de la ventana. Se
  // enciende cuando Max se duerme y se apaga cuando despierta: es el único
  // cambio de luz de la etapa, aparte del velo.
  //
  // Son cinco círculos concéntricos cada vez más tenues y no un degradado:
  // Phaser Graphics no tiene degradados radiales, y cinco pasos a esta
  // escala se leen como un halo continuo.
  construirLuna() {
    const { luna } = DISPOSICION;
    this.luna = this.add.container(luna.x, luna.y).setDepth(PROFUNDIDAD.luna).setAlpha(0);
    const g = this.add.graphics();
    for (let paso = 5; paso >= 1; paso -= 1) {
      g.fillStyle(0xfff3c4, 0.1);
      g.fillCircle(0, 0, luna.radio * (0.9 + paso * 0.5));
    }
    g.fillStyle(0xfff8dc, 0.85);
    g.fillCircle(0, 0, luna.radio);
    this.luna.add(g);
  }

  construirMax() {
    this.max = new MaxActor(this, { ...DISPOSICION.max, vista: 'frontal', estado: 'musculoso' });
    this.max.setProfundidad(PROFUNDIDAD.max);
    // Max bosteza (§7.3). La Fase 3 no entregó M13: el sustituto del
    // catálogo es sostener la expresión de bostezo, que es justo lo que
    // pide la escena antes de que lo acuesten.
    this.max.setExpresion('bostezo');
  }

  // Los zZz los dibuja el juego, no el arte: la entrega de la Fase 3 no los
  // trae. Son tres letras que suben y se desvanecen por encima de la cabeza
  // de Max dormido, escalonadas para que siempre haya una en el aire.
  //
  // Nada parpadea: cada letra hace un único recorrido de opacidad (entra,
  // sube, sale) en 2,8 s, muy por debajo del límite de 3 destellos por
  // segundo de CLAUDE.md.
  construirZetas() {
    const { zetas } = DISPOSICION;
    this.zetas = [];
    for (let i = 0; i < zetas.cantidad; i += 1) {
      const letra = this.add
        .text(0, 0, 'z', {
          fontFamily: FUENTE,
          fontSize: `${zetas.tamanoBase + i * zetas.crecimiento}px`,
          color: zetas.color,
          // Contorno oscuro: la habitación está a media luz y una letra
          // clara sin borde se pierde contra la cama y la pared.
          stroke: '#0b0e14',
          strokeThickness: 6
        })
        .setOrigin(0.5)
        .setDepth(PROFUNDIDAD.max + 1)
        .setAlpha(0);
      this.zetas.push(letra);
    }
  }

  // Arranca el vaivén de los zZz sobre la cabeza del Max dormido. El punto
  // de partida sale de la geometría del clip (origenAcostado más el
  // desplazamiento de la cabeza), no de un número suelto.
  iniciarZetas() {
    const { zetas } = DISPOSICION;
    const origen = DISPOSICION.max.origenAcostado;
    const salida = { x: origen.x + zetas.desde.x, y: origen.y + zetas.desde.y };
    this.detenerZetas();

    this.tweensZetas = this.zetas.map((letra, i) => {
      letra.setPosition(salida.x, salida.y).setAlpha(0);
      return this.tweens.add({
        targets: letra,
        x: salida.x + zetas.derivaPx,
        y: salida.y - zetas.subidaPx,
        duration: zetas.duracionMs,
        delay: i * (zetas.duracionMs / this.zetas.length),
        repeat: -1,
        onRepeat: () => letra.setPosition(salida.x, salida.y),
        // La opacidad se lleva aquí y no como propiedad del tween porque es
        // una curva, no una interpolación: entra en el primer tercio de la
        // subida y se va en los otros dos. Una sola subida y una sola
        // bajada por letra, sin parpadeo.
        //
        // Se calcula desde la ALTURA recorrida y no desde `tween.progress`:
        // con `repeat: -1` el progreso de un tween no es un número de 0 a 1
        // por vuelta, y la letra se quedaba invisible.
        onUpdate: (tween, objetivo) => {
          const recorrido = Phaser.Math.Clamp((salida.y - objetivo.y) / zetas.subidaPx, 0, 1);
          objetivo.setAlpha(recorrido < 0.3 ? recorrido / 0.3 : Math.max(0, 1 - (recorrido - 0.3) / 0.7));
        }
      });
    });
  }

  detenerZetas() {
    (this.tweensZetas || []).forEach((tween) => tween.remove());
    this.tweensZetas = null;
    (this.zetas || []).forEach((letra) => letra.setAlpha(0));
  }

  // La cama: el PNG ilustrado `obj_cama`, apoyado sobre la alfombra del
  // cuarto. Toda su caja es la zona táctil, muy por encima del mínimo de
  // 120 px (CLAUDE.md).
  //
  // Mientras Max está despierto la cama respira muy despacio (un ciclo de
  // 2,4 s, sin cambio de color): es lo único que se mueve en la pantalla
  // aparte de Max, así que es lo que dice «tócame» sin una sola palabra.
  construirCama() {
    const { cama } = DISPOSICION;
    const contenedor = this.add
      .container(cama.x + cama.ancho / 2, cama.y + cama.alto / 2)
      .setDepth(PROFUNDIDAD.cama);

    const imagen = this.add.image(0, 0, ASSET_CAMA).setDisplaySize(cama.ancho, cama.alto);
    contenedor.add(imagen);
    contenedor.setSize(cama.ancho, cama.alto).setInteractive({ useHandCursor: true });

    if (!this.movimientoReducido) {
      this.tweenLlamadaCama = this.tweens.add({
        targets: contenedor,
        scaleX: 1.018,
        scaleY: 1.018,
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }

    contenedor.on('pointerover', () => {
      if (!this.progreso.dormido) imagen.setTint(0xfff0c8);
    });
    contenedor.on('pointerout', () => imagen.clearTint());
    contenedor.on('pointerup', () => {
      imagen.clearTint();
      this.acostarAMax();
    });

    this.cama = contenedor;
  }

  // La cama deja de llamar la atención en cuanto cumple su función.
  detenerLlamadaCama() {
    if (!this.tweenLlamadaCama) return;
    this.tweenLlamadaCama.remove();
    this.tweenLlamadaCama = null;
    this.cama?.setScale(1);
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
    this.detenerLlamadaCama();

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
    // `gesto: false`: estas dos frases suenan mientras Max se acuesta y
    // duerme. Si Max las "gesticulara" con el clip de hablar, se pondría de
    // pie en mitad de la cama.
    this.decir(GUION.sleep[1], {
      categoria: 'reaccion',
      gesto: false,
      alTerminar: () => {
        if (this.cerrando) return;
        this.decir(GUION.sleep[2], { categoria: 'reaccion', gesto: false });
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
        this.iniciarZetas();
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

    this.detenerZetas();
    this.max.despertar({
      destino: DISPOSICION.max.origen,
      movimientoReducido: this.movimientoReducido,
      alTerminar: () => {
        if (this.cerrando || !this.max) return;
        // Despierto y descansado: celebra y, al acabar el gesto, lo cuenta.
        this.max.setExpresion('alegria');
        this.max.play('celebrar', {
          alTerminar: () => {
            if (this.cerrando) return;
            this.decir(GUION.sleep[3], { categoria: 'reaccion' });
          }
        });
      }
    });

    audioManager.efecto(SFX_CELEBRACION);
  }

  // Reinicio del facilitador: vuelve a pedir que lo acuesten, sin recargar
  // la página (mismo criterio que NutritionScene y HydrationScene).
  reiniciarEtapa() {
    audioManager.detenerVoz();
    this.cancelarSostenido();
    this.progreso.reiniciar();
    this.velo.setAlpha(0);
    this.luna.setAlpha(0);
    this.detenerZetas();
    this.max.detenerAnimacion({ volverAReposo: false });
    this.max.lienzo.setAngle(0).setAlpha(1);
    this.max.setPosicion(DISPOSICION.max.origen.x, DISPOSICION.max.origen.y);
    this.max.setExpresion('bostezo');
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

}
