import Phaser from 'phaser';

import ModoTecnico from '../app/ModoTecnico.js';
import { rutaDeAsset } from '../app/Manifiesto.js';
import audioManager from '../audio/AudioManager.js';
import DialogueBox from '../components/DialogueBox.js';
import MaxActor from '../game/MaxActor.js';
import { DISPOSICION, EXPRESIONES_POR_PARLAMENTO } from '../data/dialogoDisposicion.js';
import { GUION } from '../data/guion.js';
import { ZONAS, estaHabilitada, zonaPorId } from '../data/muscles.js';
import Ambiente from '../components/Ambiente.js';
import BotonInicio from '../components/BotonInicio.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const FONDO = 'bg_parque';

// Beat entre poner la cara y empezar a hablar (ms).
//
// No es decoración: en el arte ilustrado la cara no es una capa aparte, así
// que mientras Max reproduce D2 (hablar) se ve su cara neutra, no la
// expresión. Si la voz arrancara a la vez que la expresión, los niños no
// llegarían a verla nunca. Con esta pausa ven la cara —preocupado,
// riéndose, sorprendido— antes de oír la frase, y la expresión vuelve a
// quedar puesta al terminar de hablar.
const PAUSA_EXPRESION_MS = 700;

const PROFUNDIDAD = {
  fondo: -30,
  max: 0,
  interfaz: 100,
  controles: 800
};

// DialogueScene — etapa 2 de la especificación (§2, fila 1) y fila 2 de
// ARQUITECTURA.md §1.1. Max, ya delgado, cuenta a los niños que perdió sus
// músculos y les pide ayuda; al terminar el último parlamento la etapa
// avanza sola a la reconstrucción de las 16 zonas.
//
// Es una etapa de conversación, no de juego: lo único que pasa en pantalla
// es Max hablando. Por eso se apoya entera en el arte del Max delgado, que
// es el único estado para el que la entrega trae acciones (D1 idle y D2
// hablar) y las cuatro expresiones de la Fase 2.
//
// El ritmo lo marca la voz, no un temporizador: cada parlamento espera a
// que AudioManager avise que terminó el anterior (§3.2 y §3.4, cola única
// que nunca se solapa). El adulto puede adelantarse con la barra
// espaciadora, que consume un parlamento antes de pasar de etapa.
export default class DialogueScene extends Phaser.Scene {
  static key = 'dialogo';

  static meta = {
    id: 'dialogo',
    orden: 2,
    titulo: 'Max perdió sus músculos',
    duracionObjetivoSeg: 60,
    assetsRequeridos: [FONDO],
    musica: 'mus_dialogo',
    permiteSaltar: true,
    tienePasosInternos: true
  };

  constructor() {
    super(DialogueScene.key);
  }

  init() {
    this.avisosCarga = [];
    this.indice = 0;
    this.terminado = false;
    this.cerrando = false;
    this.movimientoReducido =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  preload() {
    BotonInicio.precargar(this);
    Ambiente.precargar(this, { tipo: 'nubes' });
    this.load.image(FONDO, rutaDeAsset(FONDO));
    this.load.on('loaderror', (archivo) => {
      this.avisosCarga.push(`no cargó ${archivo.key}`);
    });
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
    this.construirControlesFacilitador();
    this.construirModoTecnico();

    audioManager.musica(DialogueScene.meta.musica);

    this.events.once('shutdown', () => this.onSalir('apagado'));

    this.decirParlamento(0);
  }

  onSalir() {
    this.cerrando = true;
    this.cancelarSostenido();
    this.dialogo?.cancelarTemporizador();
    audioManager.detenerVoz();
  }

  onPausar() {
    this.cancelarSostenido();
  }

  onReanudar() {}

  onReiniciar() {
    audioManager.detenerVoz();
    this.cancelarSostenido();
    this.indice = 0;
    this.terminado = false;
    this.max.dejarDeHablar();
    this.decirParlamento(0);
  }

  // La barra espaciadora adelanta un parlamento. Devuelve false cuando ya
  // se dijeron todos: entonces SceneFlow pasa a la etapa siguiente (§1.5).
  avanzarPasoInterno() {
    if (this.terminado) return false;
    const siguiente = this.indice + 1;
    if (siguiente >= GUION.dialogo.length) {
      this.terminar();
      return false;
    }
    audioManager.detenerVoz();
    this.max.dejarDeHablar();
    this.decirParlamento(siguiente);
    return true;
  }

  estaCompleta() {
    return this.terminado;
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

  // Solo el índice del parlamento: ningún dato de ningún niño (§2.2).
  serializar() {
    return { indice: this.indice, terminado: this.terminado };
  }

  restaurar(instantanea = {}) {
    this.indice = instantanea.indice ?? 0;
    this.terminado = Boolean(instantanea.terminado);
    this.decirParlamento(this.indice, { conVoz: false });
  }

  // --- Construcción de la pantalla ---------------------------------------

  // El MISMO parque que la intro (`bg_parque`), para que la etapa se lea
  // como la continuación de la llegada de Max y no como otro sitio.
  construirFondo() {
    const { width, height } = this.scale;
    this.add
      .image(0, 0, FONDO)
      .setOrigin(0, 0)
      .setDisplaySize(width, height)
      .setDepth(PROFUNDIDAD.fondo);
  }

  construirMax() {
    this.max = new MaxActor(this, { ...DISPOSICION.max, vista: 'frontal', estado: 'delgado' });
    this.max.setProfundidad(PROFUNDIDAD.max);
  }

  construirTexto() {
    const { titulo, pista } = DISPOSICION;
    this.add
      .text(titulo.x, titulo.y, '¡Max necesita ayuda!', {
        fontFamily: FUENTE,
        fontSize: `${titulo.tamano}px`,
        color: '#ffffff',
        stroke: '#10131a',
        strokeThickness: 6
      })
      .setOrigin(0, 0)
      .setDepth(PROFUNDIDAD.interfaz);

    // Blanco con contorno oscuro y no gris oscuro a secas: la pista cae
    // sobre el pasto claro del parque y así llega al contraste de 4,5:1 que
    // exige CLAUDE.md.
    this.textoPista = this.add
      .text(pista.x, pista.y, '', {
        fontFamily: FUENTE,
        fontSize: `${pista.tamano}px`,
        color: '#ffffff',
        stroke: '#10131a',
        strokeThickness: 5
      })
      .setOrigin(0, 0)
      .setDepth(PROFUNDIDAD.interfaz);
  }

  construirDialogo() {
    const pecho = this.max.puntoDelLienzo(zonaPorId('pecho').ancla);
    this.dialogo = new DialogueBox(this, DISPOSICION.dialogo, { apuntarA: pecho });
    this.dialogo.setProfundidad(PROFUNDIDAD.interfaz);
  }

  construirModoTecnico() {
    this.modoTecnico = new ModoTecnico(this, {
      lienzo: this.max.lienzo,
      canvas: MaxActor.LIENZO,
      zonas: ZONAS,
      origen: DISPOSICION.max.origen,
      escala: this.max.escala,
      paso: DISPOSICION.depuracion.paso,
      info: DISPOSICION.depuracion.info,
      estaHabilitada,
      avisos: this.avisosCarga
    });
  }

  // --- Parlamentos ---------------------------------------------------------

  // Un parlamento: la cara que le toca, el texto en el globo y la voz. Max
  // reproduce D2 mientras suena y vuelve a su pose —la de esa expresión— al
  // terminar; el siguiente parlamento arranca ahí, no con un temporizador.
  decirParlamento(indice, { conVoz = true } = {}) {
    if (this.cerrando) return;
    const frase = GUION.dialogo[indice];
    if (!frase) {
      this.terminar();
      return;
    }

    this.indice = indice;
    this.max.setExpresion(EXPRESIONES_POR_PARLAMENTO[indice] || 'alegria');
    this.dialogo.decir(frase.texto);
    this.refrescarPista();

    if (!conVoz) return;

    this.time.delayedCall(PAUSA_EXPRESION_MS, () => {
      if (this.cerrando || this.indice !== indice) return;
      this.hablarParlamento(indice, frase);
    });
  }

  hablarParlamento(indice, frase) {
    this.max.hablar(frase.id, {
      categoria: 'instruccion',
      texto: frase.texto,
      alTerminar: () => {
        if (this.cerrando || this.indice !== indice) return;
        const siguiente = indice + 1;
        if (siguiente < GUION.dialogo.length) this.decirParlamento(siguiente);
        else this.terminar();
      }
    });
  }

  refrescarPista() {
    const total = GUION.dialogo.length;
    this.textoPista?.setText(`${this.indice + 1} de ${total} · espacio para seguir`);
  }

  // Último parlamento dicho: la etapa queda completa y se pide el avance.
  // Nunca `scene.start` directo (§1.2, decisión D6).
  terminar() {
    if (this.terminado) return;
    this.terminado = true;
    this.textoPista?.setText('Listo · espacio para empezar a buscar los músculos');
    this.time.delayedCall(600, () => {
      if (this.cerrando) return;
      this.flujo?.avanzar();
    });
  }

  // --- Controles del facilitador ------------------------------------------

  construirControlesFacilitador() {
    this.crearBotonSostenido({
      ...DISPOSICION.reinicio,
      etiqueta: '⟲',
      descripcion: 'reiniciar la etapa',
      alAccionar: () => this.onReiniciar()
    });

    this.crearBotonSostenido({
      ...DISPOSICION.volver,
      etiqueta: '⟵',
      descripcion: 'volver a la etapa anterior',
      alAccionar: () => this.flujo?.retroceder()
    });
  }

  // Botón discreto al 25 % de opacidad con pulsación sostenida, igual que en
  // las demás etapas (ARQUITECTURA.md §1.5 y §5.4): un niño que toque la
  // esquina por curiosidad no lo dispara.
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
      anillo.arc(0, 0, mitad - 6, Phaser.Math.DegToRad(-90), Phaser.Math.DegToRad(-90 + 360 * progreso));
      anillo.strokePath();
    };

    const soltar = () => {
      this.cancelarSostenido();
      contenedor.setAlpha(0.25);
      dibujarAnillo(0);
    };

    contenedor.on('pointerdown', () => {
      contenedor.setAlpha(0.9);
      const estado = { progreso: 0 };
      this.tweenSostenido = this.tweens.add({
        targets: estado,
        progreso: 1,
        duration: sostenerMs,
        onUpdate: () => dibujarAnillo(estado.progreso),
        onComplete: () => {
          soltar();
          alAccionar();
        }
      });
      this.anilloActivo = anillo;
    });
    contenedor.on('pointerup', soltar);
    contenedor.on('pointerout', soltar);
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

  update() {
    this.modoTecnico?.actualizar();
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
      semilla: 23,
      movimientoReducido: this.movimientoReducido
    });
  }

}
