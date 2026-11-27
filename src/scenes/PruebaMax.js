import Phaser from 'phaser';

import MaxActor from '../game/MaxActor.js';
import { EXPRESIONES, NOMBRES_ACCION, animacion } from '../data/maxAnimaciones.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const GRIS = '#9aa5b1';
const AZUL = '#3d8bf0';
const FONDO_BOTON = '#263249';

// Qué tan "confiable" es cada pieza, para la etiqueta del botón (Tarea 5 del
// encargo: "una etiqueta que diga si la pieza es provisional o falta").
// Una transición o un sustituto significa que la Fase 3 no la entregó; un
// clip real marcado provisional sí se entregó, pero con una reserva
// conocida (docs/INFORME_ARTE.md).
function estadoDePieza(datos) {
  if (!datos) return null;
  if (datos.tipo === 'transicion') return { etiqueta: 'FALTA', detalle: datos.motivo };
  if (datos.sustituyeA) return { etiqueta: 'FALTA · usa sustituto', detalle: datos.motivo };
  if (datos.provisional) return { etiqueta: 'PROVISIONAL', detalle: datos.motivo };
  return null;
}

// Banco de pruebas del Max ILUSTRADO (rama arte-animado). Igual que
// MaxLabScene es al Max procedural: no es una etapa de la actividad, no
// está en game.json y los niños nunca llegan aquí. Se llega desde el botón
// "🧪 Prueba Max" del panel del facilitador (tecla F) y se vuelve con el
// botón de esta escena, siguiendo el mismo patrón que ya usa el chequeo
// previo para llegar a MaxLabScene (SceneFlow.irA con un id fuera de
// game.json).
export default class PruebaMax extends Phaser.Scene {
  static key = 'pruebaMax';

  constructor() {
    super(PruebaMax.key);
  }

  init(datos = {}) {
    this.flujo = datos.flujo || null;
    this.origen = datos.origen || 'boot';
    this.botones = [];
  }

  preload() {
    // El banco sí los usa todos: aquí se piden por estado a propósito, al
    // revés que las escenas de la actividad, que piden solo sus acciones.
    MaxActor.precargar(this, { estados: ['delgado', 'musculoso'] });
  }

  create() {
    const { width } = this.scale;

    this.add.rectangle(0, 0, width, 1080, 0x121826).setOrigin(0, 0);
    this.add
      .text(40, 24, 'Prueba de Max ilustrado — arte real (Fases 1-3)', { fontFamily: FUENTE, fontSize: '34px', color: '#ffffff' })
      .setOrigin(0, 0);

    this.maxDelgado = new MaxActor(this, { origen: { x: 300, y: 560 }, estado: 'delgado', alto: 420, sombra: true });
    this.maxMusculoso = new MaxActor(this, { origen: { x: 980, y: 560 }, estado: 'musculoso', alto: 420, sombra: true });

    this.textoDelgado = this.add.text(140, 760, '', { fontFamily: FUENTE, fontSize: '18px', color: GRIS, wordWrap: { width: 320 } });
    this.textoMusculoso = this.add.text(820, 760, '', { fontFamily: FUENTE, fontSize: '18px', color: GRIS, wordWrap: { width: 320 } });

    let y = 70;
    y = this.grupoBotones(1280, y, 'Delgado · acciones', this.botonesDeAcciones('delgado', this.maxDelgado));
    y = this.grupoBotones(1280, y, 'Delgado · expresiones', this.botonesDeExpresiones('delgado', this.maxDelgado));
    y = this.grupoBotones(1280, y + 10, 'Transformar', [
      {
        etiqueta: 'Delgado ▶ musculoso',
        alPulsar: () => this.maxDelgado.transformar({ alTerminar: () => this.refrescar() })
      }
    ]);

    let y2 = y + 40;
    y2 = this.grupoBotones(40, y2 > 860 ? y2 : 860, 'Musculoso · acciones', this.botonesDeAcciones('musculoso', this.maxMusculoso));
    this.grupoBotones(40, y2, 'Musculoso · expresiones', this.botonesDeExpresiones('musculoso', this.maxMusculoso));

    this.add
      .text(width - 220, 24, '⟵ Volver', {
        fontFamily: FUENTE,
        fontSize: '22px',
        color: '#ffffff',
        backgroundColor: '#1d2941',
        padding: { x: 16, y: 10 }
      })
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.flujo?.irA(this.origen));

    this.refrescar();
    this.events.once('shutdown', () => {
      this.maxDelgado?.destruir();
      this.maxMusculoso?.destruir();
    });
  }

  botonesDeAcciones(estado, actor) {
    return NOMBRES_ACCION[estado].map((nombre) => {
      const datos = animacion(estado, nombre);
      const reserva = estadoDePieza(datos);
      return {
        etiqueta: reserva ? `${nombre} ⚠` : nombre,
        reserva,
        alPulsar: () => this.ejecutarAccion(actor, nombre)
      };
    });
  }

  botonesDeExpresiones(estado, actor) {
    return EXPRESIONES[estado].map((nombre) => ({
      etiqueta: nombre,
      alPulsar: () => {
        actor.setExpresion(nombre);
        this.refrescar();
      }
    }));
  }

  // Las transiciones (girar, acostarse, despertar) no pasan por play(): cada
  // una tiene su propio método en MaxActor.
  ejecutarAccion(actor, nombre) {
    const metodoDeTransicion = { girar: 'girar', acostarse: 'acostar', despertar: 'despertar' }[nombre];
    if (metodoDeTransicion) actor[metodoDeTransicion]({ alTerminar: () => this.refrescar() });
    else actor.play(nombre, { alTerminar: () => this.refrescar() });
    this.refrescar();
  }

  grupoBotones(x, y, titulo, entradas) {
    this.add.text(x, y, titulo, { fontFamily: FUENTE, fontSize: '20px', color: GRIS }).setOrigin(0, 0);
    let cursorX = x;
    let cursorY = y + 26;
    const alto = 40;
    const maximoX = x + 620;

    for (const entrada of entradas) {
      const texto = this.add
        .text(cursorX, cursorY, entrada.etiqueta, {
          fontFamily: FUENTE,
          fontSize: '17px',
          color: '#ffffff',
          backgroundColor: entrada.reserva ? '#4a3420' : FONDO_BOTON,
          padding: { x: 10, y: 8 }
        })
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });

      if (entrada.reserva?.detalle) texto.setData('detalle', `${entrada.reserva.etiqueta}: ${entrada.reserva.detalle}`);
      texto.on('pointerup', () => {
        entrada.alPulsar();
        const detalle = texto.getData('detalle');
        if (detalle) this.mostrarDetalle(detalle);
      });

      this.botones.push(texto);
      cursorX += texto.width + 8;
      if (cursorX > maximoX) {
        cursorX = x;
        cursorY += alto;
      }
    }

    return cursorY + alto + 16;
  }

  mostrarDetalle(texto) {
    this.textoDetalle?.destroy();
    this.textoDetalle = this.add
      .text(40, 1040, texto, { fontFamily: FUENTE, fontSize: '16px', color: AZUL, backgroundColor: '#0b0e14cc', padding: { x: 10, y: 6 } })
      .setOrigin(0, 0);
  }

  refrescar() {
    this.textoDelgado.setText(`Delgado: ${this.maxDelgado.etiquetaDepuracion}`);
    this.textoMusculoso.setText(`Musculoso: ${this.maxMusculoso.etiquetaDepuracion}`);
  }
}
