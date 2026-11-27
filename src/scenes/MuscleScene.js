import Phaser from 'phaser';

import ModoTecnico from '../app/ModoTecnico.js';
import audioManager from '../audio/AudioManager.js';
import { rutaDeAsset } from '../app/Manifiesto.js';
import DialogueBox from '../components/DialogueBox.js';
import MaxCharacter from '../components/MaxCharacter.js';
import MuscleOverlay from '../components/MuscleOverlay.js';
import { GUION, siguienteFrase, frasesDeZona } from '../data/guion.js';
import {
  DISPOSICION,
  TOTAL_ZONAS,
  ZONAS,
  ZONAS_HABILITADAS,
  estaHabilitada,
  zonaPorNumero
} from '../data/muscles.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const FONDO = 'bg_muscle';
const SFX_APARECE = 'sfx_overlay_aparece';

// Paleta del panel. El número blanco sobre la cara oscura da un contraste muy
// superior al 4,5:1 exigido; el color de la zona viaja en el borde y en la
// pastilla, nunca como único portador de información (CLAUDE.md, mejora M8).
const PANEL = {
  caraActiva: 0x141a26,
  caraInactiva: 0x0e1219,
  bordeInactivo: 0x39414f,
  radio: 22,
  colorNumero: '#ffffff',
  colorNumeroInactivo: '#8a93a3'
};

const MINIMO_TACTIL_REAL = 120;

// MuscleScene — prueba vertical de la especificación §19 y tarea P4 del plan
// de construcción.
//
// Max delgado placeholder sobre el lienzo común, dos overlays (zonas 1 y 7)
// activables por clic o touch desde el panel de 16 botones numerados, con
// animación breve, sonido, frase de Max y contador de zonas únicas. Cada
// overlay se activa una sola vez. El facilitador tiene reinicio discreto y el
// modo técnico de la tecla D.
//
// Cumple el contrato de escena de ARQUITECTURA.md §1.2: el progreso se
// serializa y se restaura, la navegación se delega en `flujo`, y todos los
// temporizadores y animaciones son de Phaser, para que no sobreviva nada al
// cerrar la escena.
export default class MuscleScene extends Phaser.Scene {
  static key = 'muscle';

  static meta = {
    id: 'muscle',
    orden: 3,
    titulo: 'Reconstrucción de músculos',
    duracionObjetivoSeg: 600,
    assetsRequeridos: [
      FONDO,
      'max_frontal_delgado',
      SFX_APARECE,
      ...ZONAS_HABILITADAS.map((numero) => zonaPorNumero(numero).overlay)
    ],
    musica: 'mus_muscle',
    permiteSaltar: true,
    tienePasosInternos: true
  };

  constructor() {
    super(MuscleScene.key);
  }

  init() {
    this.zonasActivadas = new Set();
    this.vista = 'frontal';
    this.botones = new Map();
    this.overlays = new Map();
    this.avisosCarga = [];
    this.tweenSostenido = null;
    this.anilloActivo = null;
    // prefers-reduced-motion: sin rebotes elásticos (ARQUITECTURA.md §5.3).
    this.movimientoReducido =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  preload() {
    this.load.on('loaderror', (archivo) => {
      this.avisosCarga.push(`no cargó ${archivo.key}`);
    });

    this.load.image(FONDO, rutaDeAsset(FONDO));
    // Las dos vistas del rig: la escena puede girar a Max para enseñar los
    // músculos de la espalda (acción de facilitador 'vista', §1.2).
    MaxCharacter.precargar(this, { vistas: ['frontal', 'posterior'] });

    // Solo se cargan los overlays de la prueba piloto: cada PNG mide
    // 1536 × 2048 y los 16 juntos no tienen por qué ocupar memoria mientras
    // el equipo valida el mecanismo (ESPECIFICACION.md §19).
    this.zonasDePrueba().forEach((zona) => MuscleOverlay.precargar(this, zona));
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

    this.construirFondo();
    this.construirMax();
    this.construirHud();
    this.construirPanel();
    this.construirDialogo();
    this.construirControlesFacilitador();
    this.construirModoTecnico();
    this.conectarTeclado();
    this.vigilarZonasTactiles();

    // Audio solo por AudioManager (regla 7 del contrato, ARQUITECTURA.md
    // §1.2): la escena pide la música de la etapa, nunca crea un Audio().
    audioManager.musica(MuscleScene.meta.musica);

    this.events.once('shutdown', () => this.onSalir('apagado'));

    if (ctx.instantanea) {
      this.restaurar(ctx.instantanea);
    } else {
      this.refrescarProgreso();
      this.decir(GUION.muscle.bienvenida);
    }
  }

  onSalir() {
    this.cancelarSostenido();
    this.dialogo?.cancelarTemporizador();
    this.scale.off('resize', this.alRedimensionar, this);
    // Regla 6 del contrato (ARQUITECTURA.md §1.2): onSalir detiene la voz
    // en curso, incluso si la escena se cierra sin pasar por flujo.irA.
    audioManager.detenerVoz();
  }

  onPausar() {
    this.cancelarSostenido();
  }

  onReanudar() {}

  onReiniciar() {
    this.reiniciarPrueba();
  }

  // El espacio significa «siguiente zona» mientras queden zonas por activar;
  // solo cuando no quedan, la etapa deja pasar a la siguiente (§1.5).
  avanzarPasoInterno() {
    return !this.estaCompleta();
  }

  // En la prueba vertical «completa» son las zonas habilitadas. Cuando P7
  // habilite las 16, esta definición sigue siendo la correcta sin tocarla.
  estaCompleta() {
    return this.zonasActivadas.size >= ZONAS_HABILITADAS.length;
  }

  accionFacilitador(accion) {
    if (accion === 'depuracion') {
      this.modoTecnico.alternar();
      return true;
    }
    if (accion === 'reiniciar') {
      this.onReiniciar();
      return true;
    }
    if (accion === 'vista') {
      this.girarVista();
      return true;
    }
    if (typeof accion === 'number') {
      this.activarZona(accion);
      return true;
    }
    return false;
  }

  serializar() {
    return { zonas: [...this.zonasActivadas].sort((a, b) => a - b), vista: this.vista };
  }

  restaurar(instantanea = {}) {
    const zonas = Array.isArray(instantanea.zonas) ? instantanea.zonas : [];
    this.zonasActivadas = new Set(zonas);
    zonas.forEach((numero) => {
      this.overlays.get(numero)?.mostrarSinAnimacion();
      const zona = zonaPorNumero(numero);
      if (zona) this.max.mostrarMusculo(zona.id);
      this.dibujarBoton(numero);
    });
    // Volver atrás y adelante no deshace la transformación de Max: el estado
    // manda, y completo sigue siendo completo (ARQUITECTURA.md §1.5).
    if (this.estaCompleta()) this.max.setEstadoFisico('musculoso');
    this.refrescarProgreso();
  }

  // --- Construcción de la pantalla ---------------------------------------

  zonasDePrueba() {
    return ZONAS.filter((zona) => estaHabilitada(zona.numero));
  }

  construirFondo() {
    this.fondo = this.add.image(0, 0, FONDO).setOrigin(0, 0);
  }

  construirMax() {
    this.max = new MaxCharacter(this, { ...DISPOSICION.max, vista: this.vista, estado: 'delgado' });
    this.montarOverlays();
    // Respiración: Max está vivo desde el primer segundo, aunque nadie toque
    // nada todavía.
    this.max.reproducirAnimacion('idle', { movimientoReducido: this.movimientoReducido });
  }

  // Cada overlay se cuelga de la ranura de SU pieza del rig: el bíceps del
  // brazo, los abdominales del tronco. Así el músculo acompaña al cuerpo
  // cuando Max respira o flexiona, en vez de quedarse pegado al fondo.
  montarOverlays() {
    this.overlays.forEach((overlay) => overlay.destruir());
    this.overlays.clear();
    this.zonasDePrueba()
      .filter((zona) => zona.vista === this.vista)
      .forEach((zona) => {
        this.overlays.set(zona.numero, new MuscleOverlay(this, zona, this.max.montajeDeZona(zona)));
      });
    // Las zonas ya conseguidas siguen puestas al girar a Max: el estado
    // manda (regla 1 del contrato de escenas).
    this.zonasActivadas.forEach((numero) => this.overlays.get(numero)?.mostrarSinAnimacion());
  }

  // Giro de Max entre la vista frontal y la posterior. Es una acción del
  // facilitador, no de los niños; la etiqueta de zona avisa de qué lado se
  // está mirando para que nadie se pierda.
  girarVista() {
    this.vista = this.vista === 'frontal' ? 'posterior' : 'frontal';
    this.max.setOrientacion(this.vista);
    this.montarOverlays();
    this.max.reproducirAnimacion('idle', { movimientoReducido: this.movimientoReducido });
    this.refrescarProgreso();
  }

  construirHud() {
    const { hud } = DISPOSICION;
    this.add.rectangle(0, 0, this.scale.width, hud.alto, 0x0b0e14, 0.6).setOrigin(0, 0);

    this.add
      .text(hud.titulo.x, hud.titulo.y, '¡Ayudemos a Max!', {
        fontFamily: FUENTE,
        fontSize: '56px',
        color: '#ffffff'
      })
      .setOrigin(0, 0.5);

    this.textoContador = this.add
      .text(hud.contador.x, hud.contador.y, '', {
        fontFamily: FUENTE,
        fontSize: '72px',
        color: '#ffd166'
      })
      .setOrigin(1, 0.5);

    this.textoZona = this.add
      .text(DISPOSICION.etiquetaZona.x, DISPOSICION.etiquetaZona.y, '', {
        fontFamily: FUENTE,
        fontSize: '48px',
        color: '#ffffff'
      })
      .setOrigin(0, 0.5);
  }

  construirPanel() {
    const { x, y, columnas, lado, separacion } = DISPOSICION.panel;

    ZONAS.forEach((zona, indice) => {
      const columna = indice % columnas;
      const fila = Math.floor(indice / columnas);
      const centroX = x + columna * (lado + separacion) + lado / 2;
      const centroY = y + fila * (lado + separacion) + lado / 2;

      const contenedor = this.add.container(centroX, centroY);
      const grafico = this.add.graphics();
      const numero = this.add
        .text(0, 0, String(zona.numero), {
          fontFamily: FUENTE,
          fontSize: '88px',
          color: PANEL.colorNumero
        })
        .setOrigin(0.5);
      const marca = this.add
        .text(lado / 2 - 26, lado / 2 - 26, '✔', {
          fontFamily: FUENTE,
          fontSize: '44px',
          color: '#ffffff'
        })
        .setOrigin(0.5)
        .setVisible(false);

      contenedor.add([grafico, numero, marca]);
      contenedor.setSize(lado, lado).setInteractive({ useHandCursor: true });

      this.botones.set(zona.numero, { zona, contenedor, grafico, numero, marca });
      this.dibujarBoton(zona.numero);

      contenedor.on('pointerover', () => contenedor.setScale(1.04));
      contenedor.on('pointerout', () => contenedor.setScale(1));
      contenedor.on('pointerdown', () => contenedor.setScale(0.96));
      // pointerup cubre clic y touch: Phaser unifica mouse y puntero táctil.
      contenedor.on('pointerup', () => {
        contenedor.setScale(1);
        this.activarZona(zona.numero);
      });
    });
  }

  dibujarBoton(numeroZona) {
    const boton = this.botones.get(numeroZona);
    if (!boton) return;

    const { lado } = DISPOSICION.panel;
    const mitad = lado / 2;
    const color = Number.parseInt(boton.zona.color.replace('#', ''), 16);
    const habilitada = estaHabilitada(numeroZona);
    const activada = this.zonasActivadas.has(numeroZona);
    const g = boton.grafico;

    g.clear();
    g.fillStyle(habilitada ? PANEL.caraActiva : PANEL.caraInactiva, 1);
    g.fillRoundedRect(-mitad, -mitad, lado, lado, PANEL.radio);
    g.lineStyle(habilitada ? (activada ? 10 : 6) : 3, habilitada ? color : PANEL.bordeInactivo, 1);
    g.strokeRoundedRect(-mitad, -mitad, lado, lado, PANEL.radio);

    if (habilitada) {
      g.fillStyle(color, 1);
      g.fillRoundedRect(mitad - 48, -mitad + 16, 32, 32, 10);
    }

    boton.numero.setColor(habilitada ? PANEL.colorNumero : PANEL.colorNumeroInactivo);
    boton.marca.setVisible(activada);
    boton.contenedor.setAlpha(habilitada ? 1 : 0.75);
  }

  construirDialogo() {
    const { origen, escala } = DISPOSICION.max;
    const [, anclaPechoY] = zonaPorNumero(7).ancla;
    this.dialogo = new DialogueBox(this, DISPOSICION.dialogo, {
      // El rabito del globo apunta a la altura del pecho de Max.
      apuntarA: { x: origen.x, y: origen.y + (anclaPechoY - 1980) * escala }
    });
  }

  construirControlesFacilitador() {
    this.crearBotonSostenido({
      ...DISPOSICION.reinicio,
      etiqueta: '⟲',
      descripcion: 'reiniciar la prueba',
      alAccionar: () => this.reiniciarPrueba()
    });

    this.crearBotonSostenido({
      ...DISPOSICION.volver,
      etiqueta: '⟵',
      descripcion: 'volver al chequeo',
      alAccionar: () => this.flujo?.irA('boot')
    });

    this.crearBotonSostenido({
      ...DISPOSICION.girar,
      etiqueta: '⟳',
      descripcion: 'girar a Max (frente / espalda)',
      alAccionar: () => this.girarVista()
    });
  }

  // Botón discreto al 25 % de opacidad que exige pulsación sostenida, con
  // anillo de progreso visible (ARQUITECTURA.md §1.5 y §5.4). No aparece en
  // la interfaz de los niños: vive en la esquina, apagado.
  crearBotonSostenido({ x, y, lado, sostenerMs, etiqueta, descripcion, alAccionar }) {
    const contenedor = this.add.container(x, y).setAlpha(0.25).setDepth(800);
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
      zonas: ZONAS,
      origen: DISPOSICION.max.origen,
      escala: DISPOSICION.max.escala,
      paso: DISPOSICION.depuracion.paso,
      info: DISPOSICION.depuracion.info,
      estaHabilitada,
      avisos: this.avisosCarga
    });
  }

  // La tecla D es provisional: la tarea P5 crea src/app/Atajos.js con el
  // único listener de teclado del proyecto, que llamará a
  // accionFacilitador('depuracion'). Mientras tanto se usa el teclado de
  // Phaser, que se limpia solo al cerrar la escena (regla 3 del contrato).
  conectarTeclado() {
    this.input.keyboard?.on('keydown-D', () => this.accionFacilitador('depuracion'));
    this.input.keyboard?.on('keydown-V', () => this.accionFacilitador('vista'));
  }

  // --- Interacción --------------------------------------------------------

  activarZona(numeroZona) {
    const zona = zonaPorNumero(numeroZona);
    if (!zona) return;

    if (!estaHabilitada(numeroZona)) {
      this.decir(GUION.muscle.pendiente, { categoria: 'reaccion' });
      return;
    }

    // La zona está en la otra vista: Max se gira para que el niño vea
    // aparecer su músculo, en vez de que no pase nada en pantalla.
    if (zona.vista !== this.vista) this.girarVista();

    const overlay = this.overlays.get(numeroZona);
    // Un overlay se activa una sola vez: repetir el clic no duplica la pieza
    // ni suma en el contador (ESPECIFICACION.md §5.3).
    if (!overlay || !overlay.activar({ movimientoReducido: this.movimientoReducido })) {
      this.decir(GUION.muscle.repetida, { categoria: 'reaccion' });
      return;
    }

    this.zonasActivadas.add(numeroZona);
    this.max.mostrarMusculo(zona.id);
    this.dibujarBoton(numeroZona);
    audioManager.efecto(SFX_APARECE);
    this.reaccionarAZona();
    this.refrescarProgreso(zona);
    const frasesZona = frasesDeZona(zona.id);
    this.decir(frasesZona || GUION.muscle.animo, { categoria: frasesZona ? 'instruccion' : 'reaccion' });
  }

  // Max reacciona a cada músculo recuperado: flexiona y vuelve a respirar.
  // Es lo que convierte la aparición del overlay en una escena, y no en un
  // simple cambio de imagen (§9 del rediseño del personaje).
  reaccionarAZona() {
    const reducido = this.movimientoReducido;
    this.max.reproducirAnimacion('flexionar', { movimientoReducido: reducido });
    this.time.delayedCall(1500, () => {
      if (!this.max) return;
      if (this.estaCompleta()) {
        this.max.transformarEnMusculoso({
          movimientoReducido: reducido,
          alTerminar: () => this.max?.reproducirAnimacion('celebrar', { movimientoReducido: reducido })
        });
        return;
      }
      this.max.reproducirAnimacion('idle', { movimientoReducido: reducido });
    });
  }

  reiniciarPrueba() {
    this.cancelarSostenido();
    this.overlays.forEach((overlay) => overlay.reiniciar());
    this.zonasActivadas.clear();
    this.max.setEstadoFisico('delgado');
    this.max.reproducirAnimacion('idle', { movimientoReducido: this.movimientoReducido });
    this.botones.forEach((_, numero) => this.dibujarBoton(numero));
    this.refrescarProgreso();
    this.decir(GUION.muscle.reinicio, { categoria: 'reaccion' });
  }

  refrescarProgreso(zona = null) {
    this.textoContador.setText(`${this.zonasActivadas.size}/${TOTAL_ZONAS}`);
    const lado = this.vista === 'frontal' ? 'Max de frente' : 'Max de espaldas';
    this.textoZona.setText(zona ? `Zona ${zona.numero} · ${zona.etiquetaInfantil}` : lado);
  }

  // El globo de diálogo (Phaser) y la voz/subtítulo (AudioManager) muestran
  // siempre la misma frase, elegida una sola vez (§3.2, §3.4): las frases
  // de bienvenida y de zona son "instruccion" (las puede repetir R); las
  // reacciones cortas son "reaccion" (se reemplazan, nunca se repiten).
  decir(lista, { categoria = 'instruccion' } = {}) {
    const frase = siguienteFrase(lista);
    if (!frase) return;
    this.dialogo.decir(frase.texto);
    audioManager.decir(frase.id, { categoria, texto: frase.texto });
  }

  // --- Verificaciones de desarrollo --------------------------------------

  // Los 120 px de la especificación son reales en pantalla, no de diseño
  // (ARQUITECTURA.md §5.2). Esta comprobación avisa el día que alguien
  // reduzca un botón o la ventana sea más pequeña que lo previsto.
  vigilarZonasTactiles() {
    this.scale.on('resize', this.alRedimensionar, this);
    this.alRedimensionar();
  }

  alRedimensionar() {
    const pxDeDisenoPorPxReal = this.scale.displayScale.x || 1;
    const real = DISPOSICION.panel.lado / pxDeDisenoPorPxReal;
    const avisos = [...this.avisosCarga];
    avisos.push(
      `boton de zona: ${DISPOSICION.panel.lado} px de diseno = ${real.toFixed(0)} px reales`
    );
    if (real < MINIMO_TACTIL_REAL) {
      avisos.push(`zona tactil por debajo de ${MINIMO_TACTIL_REAL} px reales`);
      console.warn(
        `MuscleScene: los botones de zona miden ${real.toFixed(0)} px reales, por debajo del mínimo de ${MINIMO_TACTIL_REAL} px (ARQUITECTURA.md §5.2).`
      );
    }
    this.modoTecnico?.registrarAvisos(avisos);
  }

  update() {
    this.modoTecnico?.actualizar();
  }
}
