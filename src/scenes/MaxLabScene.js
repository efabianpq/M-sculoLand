import Phaser from 'phaser';

import MaxCharacter from '../components/MaxCharacter.js';
import MuscleOverlay from '../components/MuscleOverlay.js';
import { NOMBRES_CLIPS, NOMBRES_POSES } from '../data/maxAnimations.js';
import { EXPRESIONES } from '../data/maxRig.js';
import { ZONAS } from '../data/muscles.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const GRIS = '#9aa5b1';

const ORIENTACIONES = [
  { etiqueta: 'Frontal 0°', vista: 'frontal', espejo: false },
  { etiqueta: 'Lateral 90°', vista: 'lateral', espejo: false },
  { etiqueta: 'Posterior 180°', vista: 'posterior', espejo: false },
  { etiqueta: 'Lateral 270°', vista: 'lateral', espejo: true }
];

const ESTADOS = [
  { etiqueta: 'Delgado', valor: 'delgado' },
  { etiqueta: 'Musculoso', valor: 'musculoso' }
];

// Banco de pruebas de Max (fase 8 del rediseño del personaje).
//
// No es una etapa de la actividad: no aparece en game.json y los niños nunca
// llegan aquí. Es la pantalla con la que se valida, dentro del juego real y
// no en una lámina, lo que pide el encargo: alineación de las piezas,
// volumen, articulaciones sin huecos, animaciones fluidas y overlays
// musculares montados sobre el rig.
export default class MaxLabScene extends Phaser.Scene {
  static key = 'maxlab';

  static meta = {
    id: 'maxlab',
    orden: 99,
    titulo: 'Banco de pruebas de Max',
    duracionObjetivoSeg: 0,
    assetsRequeridos: [],
    musica: null,
    permiteSaltar: true,
    tienePasosInternos: false
  };

  constructor() {
    super(MaxLabScene.key);
  }

  init() {
    this.indiceOrientacion = 0;
    this.estado = 'delgado';
    this.expresion = 'alegria';
    this.animacion = 'idle';
    this.overlays = new Map();
    this.zonasVisibles = new Set();
    this.botones = [];
    this.movimientoReducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  preload() {
    MaxCharacter.precargar(this, { vistas: ['frontal', 'posterior', 'lateral'] });
    ZONAS.forEach((zona) => MuscleOverlay.precargar(this, zona));
  }

  create(datos = {}) {
    this.flujo = datos.flujo || null;
    const { width, height } = this.scale;

    this.add.rectangle(0, 0, width, height, 0x121826).setOrigin(0, 0);
    this.suelo = this.add.rectangle(0, 1000, width, 80, 0x1b2438).setOrigin(0, 0);

    this.add
      .text(40, 28, 'Banco de pruebas de Max — rig 2D por capas', {
        fontFamily: FUENTE,
        fontSize: '40px',
        color: '#ffffff'
      })
      .setOrigin(0, 0);

    this.textoEstado = this.add
      .text(40, 82, '', { fontFamily: FUENTE, fontSize: '26px', color: GRIS })
      .setOrigin(0, 0);

    this.max = new MaxCharacter(this, {
      origen: { x: 640, y: 1012 },
      escala: 0.46,
      vista: 'frontal',
      estado: this.estado,
      expresion: this.expresion
    });

    this.construirPanel();
    this.montarOverlays();
    this.reproducir(this.animacion);
    this.refrescar();

    this.events.once('shutdown', () => this.max?.destruir());
  }

  // --- Contrato mínimo de escena ------------------------------------------

  onEntrar() {}
  onSalir() {}
  onPausar() {}
  onReanudar() {}
  onReiniciar() {
    this.scene.restart({ flujo: this.flujo });
  }
  avanzarPasoInterno() {
    return true;
  }
  estaCompleta() {
    return true;
  }
  serializar() {
    return {};
  }
  restaurar() {}

  // --- Panel de control ----------------------------------------------------

  construirPanel() {
    let y = 150;
    const x = 1060;

    y = this.grupoBotones(x, y, 'Orientación', ORIENTACIONES.map((o, indice) => ({
      etiqueta: o.etiqueta,
      alPulsar: () => this.cambiarOrientacion(indice),
      activo: () => this.indiceOrientacion === indice
    })));

    y = this.grupoBotones(x, y, 'Estado físico', [
      ...ESTADOS.map((e) => ({
        etiqueta: e.etiqueta,
        alPulsar: () => {
          this.estado = e.valor;
          this.max.setEstadoFisico(e.valor);
          this.refrescar();
        },
        activo: () => this.estado === e.valor
      })),
      {
        etiqueta: 'Transformar ▶',
        alPulsar: () => {
          this.max.setEstadoFisico('delgado');
          this.estado = 'musculoso';
          this.max.transformarEnMusculoso({ movimientoReducido: this.movimientoReducido });
          this.refrescar();
        },
        activo: () => false
      }
    ]);

    y = this.grupoBotones(x, y, 'Expresión', EXPRESIONES.map((nombre) => ({
      etiqueta: nombre,
      alPulsar: () => {
        this.expresion = nombre;
        this.max.setExpresion(nombre);
        this.refrescar();
      },
      activo: () => this.expresion === nombre
    })));

    y = this.grupoBotones(x, y, 'Animación', [
      ...NOMBRES_CLIPS.map((nombre) => ({
        etiqueta: nombre,
        alPulsar: () => this.reproducir(nombre),
        activo: () => this.animacion === nombre
      })),
      ...NOMBRES_POSES.filter((nombre) => nombre !== 'reposo').map((nombre) => ({
        etiqueta: `pose: ${nombre}`,
        alPulsar: () => {
          this.animacion = `pose:${nombre}`;
          this.max.adoptarPose(nombre);
          this.refrescar();
        },
        activo: () => this.animacion === `pose:${nombre}`
      }))
    ]);

    this.grupoBotones(40, 940, 'Músculos de esta vista', [
      {
        etiqueta: 'Mostrar todos',
        alPulsar: () => this.alternarTodos(true),
        activo: () => false
      },
      {
        etiqueta: 'Quitar todos',
        alPulsar: () => this.alternarTodos(false),
        activo: () => false
      },
      {
        etiqueta: '⟵ Volver al chequeo',
        alPulsar: () => this.flujo?.irA('boot'),
        activo: () => false
      }
    ]);
  }

  grupoBotones(x, y, titulo, entradas) {
    this.add.text(x, y, titulo, { fontFamily: FUENTE, fontSize: '22px', color: GRIS }).setOrigin(0, 0);
    let cursorX = x;
    let cursorY = y + 30;
    const alto = 46;
    const maximoX = x + 720;

    for (const entrada of entradas) {
      const texto = this.add
        .text(cursorX, cursorY, entrada.etiqueta, {
          fontFamily: FUENTE,
          fontSize: '20px',
          color: '#ffffff',
          backgroundColor: '#263249',
          padding: { x: 14, y: 10 }
        })
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });

      texto.on('pointerup', () => {
        entrada.alPulsar();
        this.refrescar();
      });

      this.botones.push({ texto, activo: entrada.activo });

      cursorX += texto.width + 10;
      if (cursorX > maximoX) {
        cursorX = x;
        cursorY += alto;
      }
    }

    return cursorY + alto + 18;
  }

  // --- Músculos ------------------------------------------------------------

  montarOverlays() {
    this.overlays.forEach((overlay) => overlay.destruir());
    this.overlays.clear();

    const vista = ORIENTACIONES[this.indiceOrientacion].vista;
    // La vista lateral no tiene overlays propios: los músculos están
    // definidos de frente y de espaldas (muscles.js). De perfil se oculta el
    // panel de zonas en vez de enseñar un bulto en el sitio equivocado.
    const zonas = ZONAS.filter((zona) => zona.vista === vista);

    for (const zona of zonas) {
      const overlay = new MuscleOverlay(this, zona, this.max.montajeDeZona(zona));
      this.overlays.set(zona.numero, overlay);
      if (this.zonasVisibles.has(zona.numero)) overlay.mostrarSinAnimacion();
    }

    this.construirBotonesZona(zonas);
  }

  construirBotonesZona(zonas) {
    this.botonesZona?.destroy(true);
    this.botonesZona = this.add.container(40, 150);

    zonas.forEach((zona, indice) => {
      const boton = this.add
        .text(0, indice * 54, `${zona.numero}. ${zona.palabraNueva}`, {
          fontFamily: FUENTE,
          fontSize: '20px',
          color: '#ffffff',
          backgroundColor: '#1d2941',
          fixedWidth: 206,
          padding: { x: 12, y: 12 }
        })
        .setInteractive({ useHandCursor: true });

      boton.on('pointerup', () => {
        const overlay = this.overlays.get(zona.numero);
        if (!overlay) return;
        if (this.zonasVisibles.has(zona.numero)) {
          this.zonasVisibles.delete(zona.numero);
          this.max.ocultarMusculo(zona.id);
          overlay.reiniciar();
        } else {
          this.zonasVisibles.add(zona.numero);
          this.max.mostrarMusculo(zona.id);
          overlay.activar({ movimientoReducido: this.movimientoReducido });
        }
        this.pintarBotonZona(boton, zona);
        this.refrescar();
      });

      this.pintarBotonZona(boton, zona);
      this.botonesZona.add(boton);
    });
  }

  pintarBotonZona(boton, zona) {
    const activo = this.zonasVisibles.has(zona.numero);
    boton.setBackgroundColor(activo ? zona.color : '#1d2941');
    boton.setColor(activo ? '#101622' : '#ffffff');
  }

  alternarTodos(mostrar) {
    for (const [numero, overlay] of this.overlays) {
      const zona = ZONAS.find((z) => z.numero === numero);
      if (mostrar) {
        this.zonasVisibles.add(numero);
        this.max.mostrarMusculo(zona.id);
        overlay.mostrarSinAnimacion();
      } else {
        this.zonasVisibles.delete(numero);
        this.max.ocultarMusculo(zona.id);
        overlay.reiniciar();
      }
    }
    this.construirBotonesZona(ZONAS.filter((z) => z.vista === ORIENTACIONES[this.indiceOrientacion].vista));
  }

  // --- Estado --------------------------------------------------------------

  cambiarOrientacion(indice) {
    this.indiceOrientacion = indice;
    const { vista, espejo } = ORIENTACIONES[indice];
    this.max.setOrientacion(vista, { espejo });
    this.montarOverlays();
    this.reproducir(this.animacion.startsWith('pose:') ? 'idle' : this.animacion);
  }

  reproducir(nombre) {
    this.animacion = nombre;
    this.max.reproducirAnimacion(nombre, { movimientoReducido: this.movimientoReducido });
    this.refrescar();
  }

  refrescar() {
    const orientacion = ORIENTACIONES[this.indiceOrientacion];
    // Solo cuentan los músculos montados en ESTA vista: los de la espalda
    // siguen recordados, pero de frente no se ven.
    const visibles = [...this.overlays.keys()].filter((numero) => this.zonasVisibles.has(numero)).length;
    this.textoEstado.setText(
      `${orientacion.etiqueta} · ${this.estado} · expresión ${this.expresion} · ${this.animacion} · ${visibles} músculos visibles`
    );
    this.botones.forEach(({ texto, activo }) => {
      const encendido = activo();
      texto.setBackgroundColor(encendido ? '#3d8bf0' : '#263249');
    });
  }
}
