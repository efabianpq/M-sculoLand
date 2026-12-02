import Phaser from 'phaser';

import ModoTecnico from '../app/ModoTecnico.js';
import audioManager from '../audio/AudioManager.js';
import { cargarExploradores } from '../app/Exploradores.js';
import { assetDe, rutaDeAsset } from '../app/Manifiesto.js';
import { crearCanvasDiploma, descargarDiplomaPNG, dibujarDiploma, nombreDeArchivo, abrirImpresionDiplomas } from '../app/Diplomas.js';
import DialogueBox from '../components/DialogueBox.js';
import MaxActor from '../game/MaxActor.js';
import { DISPOSICION } from '../data/finaleDisposicion.js';
import { GUION } from '../data/guion.js';
import { zonaPorId } from '../data/muscles.js';
import Ambiente from '../components/Ambiente.js';
import BotonInicio from '../components/BotonInicio.js';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const FONDO = 'bg_finale';
const SFX_CELEBRACION = 'sfx_celebracion';
const ESCUELA_POR_DEFECTO = { schoolName: 'Colorín Colorado', classroomName: 'Jardín B' };

const PROFUNDIDAD = {
  fondo: -30,
  mural: 0,
  estrellas: 20,
  interfaz: 100,
  controles: 800
};

// FinalScene — etapa 8 de la especificación (§8) y tarea P13 del plan de
// construcción.
//
// Qué hay en pantalla: Max musculoso agradece a Colorín Colorado · Jardín B
// (school.json), un mural con los nombres de pila de los exploradores
// (students.json, siempre con marcadores por Exploradores.js: ARQUITECTURA.md
// D4 y CLAUDE.md "nunca datos reales de menores") y un botón para ver los
// diplomas «Guardián de los Músculos» de cada uno.
//
// Es la última etapa (permiteSaltar: false en game.json) y no tiene pasos
// internos que consumir: llegar aquí ya es la meta. La celebración es solo
// movimiento suave de estrellas, nunca un cambio brusco de luminancia
// (CLAUDE.md: máximo 3 destellos por segundo).
export default class FinalScene extends Phaser.Scene {
  static key = 'finale';

  static meta = {
    id: 'finale',
    orden: 8,
    titulo: 'Celebración final',
    duracionObjetivoSeg: 150,
    assetsRequeridos: [FONDO, SFX_CELEBRACION],
    musica: 'mus_finale',
    permiteSaltar: false,
    tienePasosInternos: false
  };

  constructor() {
    super(FinalScene.key);
  }

  init() {
    this.escuela = { ...ESCUELA_POR_DEFECTO };
    this.nombres = [];
    this.indiceDiploma = 0;
    this.avisosCarga = [];
    this.cerrando = false;
    this.movimientoReducido =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  preload() {
    BotonInicio.precargar(this);
    this.load.on('loaderror', (archivo) => {
      this.avisosCarga.push(`no cargó ${archivo.key}`);
    });

    this.load.image(FONDO, rutaDeAsset(FONDO));
    MaxActor.precargar(this, { estado: 'musculoso', acciones: ['idle', 'hablar', 'flexionar', 'celebrar', 'agradecer'] });
  }

  create(datos = {}) {
    this.onEntrar({ flujo: datos.flujo, origen: datos.origen || 'avance' });
  }

  // --- Contrato de escena (ARQUITECTURA.md §1.2) --------------------------

  onEntrar(ctx = {}) {
    this.flujo = ctx.flujo || null;

    this.construirFondo();
    this.construirEstrellas();
    this.construirMax();
    this.construirDialogo();
    this.construirMural();
    this.construirBotonDiplomas();
    this.construirPanelDiplomas();
    this.construirAmbiente();
    this.construirBotonInicio();
    this.construirControlesFacilitador();
    this.construirModoTecnico();
    this.vigilarZonasTactiles();

    audioManager.musica(FinalScene.meta.musica);

    this.events.once('shutdown', () => this.onSalir('apagado'));

    this.cargarEscuela();
    this.cargarNombres();
    this.reproducirCelebracion();
  }

  onSalir() {
    this.cerrando = true;
    this.cancelarSostenido();
    this.dialogo?.cancelarTemporizador();
    this.scale.off('resize', this.alRedimensionar, this);
    this.panelDiplomas?.remove();
    this.panelDiplomas = null;
    audioManager.detenerVoz();
  }

  onPausar() {
    this.cancelarSostenido();
  }

  onReanudar() {}

  onReiniciar() {
    this.reiniciarEtapa();
  }

  // Sin pasos internos: la etapa está completa en cuanto se entra a ella.
  avanzarPasoInterno() {
    return false;
  }

  estaCompleta() {
    return true;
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
    return {};
  }

  restaurar() {
    // Etapa sin progreso propio que recordar (igual criterio que
    // IntroScene): cada entrada repite la celebración desde el principio.
  }

  async cargarEscuela() {
    try {
      const respuesta = await fetch('config/school.json');
      if (!respuesta.ok) return;
      const datos = await respuesta.json();
      if (this.cerrando) return;
      this.escuela = { ...ESCUELA_POR_DEFECTO, ...datos };
      this.actualizarAgradecimiento();
    } catch {
      // Sin school.json: se queda con el nombre por defecto (§1.5).
    }
  }

  async cargarNombres() {
    const { nombres } = await cargarExploradores();
    if (this.cerrando) return;
    this.nombres = nombres;
    this.pintarMural();
    if (this.panelDiplomas) this.dibujarDiplomaActual();
  }

  // --- Construcción de la pantalla ---------------------------------------

  construirFondo() {
    const { width, height } = this.scale;
    this.fondoEsPlaceholder = assetDe(FONDO).estado === 'placeholder';
    if (!this.fondoEsPlaceholder) {
      this.add.image(0, 0, FONDO).setOrigin(0, 0).setDepth(PROFUNDIDAD.fondo);
      return;
    }
    this.add.graphics().setDepth(PROFUNDIDAD.fondo).fillStyle(0x1b1033, 1).fillRect(0, 0, width, height);
  }

  // Estrellitas decorativas con un vaivén lento (muy por debajo de 3
  // destellos por segundo): dan sensación de fiesta sin parpadear.
  construirEstrellas() {
    this.estrellas = DISPOSICION.estrellas.map(({ x, y }) => {
      const estrella = this.add
        .text(x, y, '⭐', { fontFamily: FUENTE, fontSize: '56px' })
        .setOrigin(0.5)
        .setDepth(PROFUNDIDAD.estrellas)
        .setAlpha(0.85);

      if (!this.movimientoReducido) {
        this.tweens.add({
          targets: estrella,
          y: y - 18,
          alpha: 0.5,
          duration: 1600 + Math.random() * 500,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut'
        });
      }
      return estrella;
    });
  }

  construirMax() {
    this.max = new MaxActor(this, { ...DISPOSICION.max, vista: 'frontal', estado: 'musculoso' });
    this.max.setExpresion('celebracion');
    this.secuenciaDeFiesta();
  }

  // La fiesta final, en el orden del encargo: flexiona enseñando los
  // músculos que los niños le devolvieron (M4), celebra (M10) y se queda
  // agradeciendo con la cara de celebración. "Agradecer" (M17) no se
  // entregó: el catálogo lo resuelve con flexionar + risa, y aquí la
  // expresión que queda puesta es la de celebración, que es la que pide
  // §8 para la foto final.
  secuenciaDeFiesta() {
    // `reproducirConMovimiento` y no `play`: los dos clips son la misma
    // tanda de poses casi quietas (validar-entrega.mjs confirma por hash que
    // celebrar es copia exacta de flexionar), así que los saltitos que les
    // pone MaxActor son todo lo que distingue una fiesta de una foto
    // (hallazgo 11).
    this.max.reproducirConMovimiento('flexionar', {
      movimientoReducido: this.movimientoReducido,
      alTerminar: () => {
        if (this.cerrando || !this.max) return;
        this.max.reproducirConMovimiento('celebrar', {
          movimientoReducido: this.movimientoReducido,
          alTerminar: () => {
            if (this.cerrando || !this.max) return;
            this.max.cancelarGesto();
            this.max.setExpresion('celebracion');
          }
        });
      }
    });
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

  // Mural de exploradores (§8: "mostrar los nombres de pila"). Cada tarjeta
  // es un rectángulo dibujado -sin arte propio todavía, igual criterio que
  // la mesa de NutritionScene- y arranca con «Explorador N» hasta que
  // cargarNombres() resuelva students.json.
  construirMural() {
    const { mural } = DISPOSICION;
    this.add
      .text(mural.titulo.x, mural.titulo.y, 'Mural de exploradores', {
        fontFamily: FUENTE,
        fontSize: `${mural.titulo.tamano}px`,
        color: '#ffffff',
        fontStyle: 'bold'
      })
      .setOrigin(0.5)
      .setDepth(PROFUNDIDAD.mural);

    this.tarjetasMural = [];
    const total = mural.columnas * mural.filas;
    for (let indice = 0; indice < total; indice += 1) {
      this.tarjetasMural.push(this.crearTarjetaMural(indice));
    }
  }

  crearTarjetaMural(indice) {
    const { mural } = DISPOSICION;
    const columna = indice % mural.columnas;
    const fila = Math.floor(indice / mural.columnas);
    const x = mural.xInicio + columna * (mural.celda.ancho + mural.celda.separacionX);
    const y = mural.yInicio + fila * (mural.celda.alto + mural.celda.separacionY);

    const contenedor = this.add.container(x, y).setDepth(PROFUNDIDAD.mural);

    const g = this.add.graphics();
    g.fillStyle(0x1d2433, 0.92);
    g.fillRoundedRect(0, 0, mural.celda.ancho, mural.celda.alto, 16);
    g.lineStyle(3, 0xffd166, 0.9);
    g.strokeRoundedRect(0, 0, mural.celda.ancho, mural.celda.alto, 16);

    const estrella = this.add
      .text(mural.celda.ancho / 2, 28, '🌟', { fontFamily: FUENTE, fontSize: '28px' })
      .setOrigin(0.5);

    const texto = this.add
      .text(mural.celda.ancho / 2, mural.celda.alto - 36, '', {
        fontFamily: FUENTE,
        fontSize: `${mural.texto.tamano}px`,
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: mural.celda.ancho - 16 }
      })
      .setOrigin(0.5);

    contenedor.add([g, estrella, texto]);
    return { contenedor, texto };
  }

  // Se pinta aparte de crearTarjetaMural porque los nombres llegan después,
  // de un fetch asíncrono (cargarNombres), igual patrón que
  // IntroScene.cargarEscuela.
  pintarMural() {
    this.tarjetasMural?.forEach(({ texto }, indice) => {
      texto.setText(this.nombres[indice] || `Explorador ${indice + 1}`);
    });
  }

  actualizarAgradecimiento() {
    // El nombre del colegio solo entra en el guion de voz (decir), no hay
    // texto fijo en pantalla que corregir aquí: ver reproducirCelebracion().
  }

  // Botón visible (no oculto tras pulsación sostenida, a diferencia de
  // "reiniciar" y "volver"): ver el propio diploma es parte de la fiesta, no
  // una herramienta exclusiva del facilitador.
  construirBotonDiplomas() {
    const { botonDiplomas: b } = DISPOSICION;
    const contenedor = this.add.container(b.x, b.y).setDepth(PROFUNDIDAD.controles);

    const g = this.add.graphics();
    g.fillStyle(0x2f6fed, 1);
    g.fillRoundedRect(-b.ancho / 2, -b.alto / 2, b.ancho, b.alto, 24);
    g.lineStyle(4, 0xffd166, 1);
    g.strokeRoundedRect(-b.ancho / 2, -b.alto / 2, b.ancho, b.alto, 24);

    const texto = this.add
      .text(0, 0, '🎓 Ver diplomas', { fontFamily: FUENTE, fontSize: `${b.tamanoTexto}px`, color: '#ffffff' })
      .setOrigin(0.5);

    contenedor.add([g, texto]);
    contenedor.setSize(b.ancho, b.alto).setInteractive({ useHandCursor: true });

    contenedor.on('pointerover', () => contenedor.setScale(1.03));
    contenedor.on('pointerout', () => contenedor.setScale(1));
    contenedor.on('pointerdown', () => contenedor.setScale(0.97));
    contenedor.on('pointerup', () => {
      contenedor.setScale(1.03);
      this.mostrarDiplomas();
    });
  }

  // --- Panel de diplomas (DOM) ---------------------------------------------
  //
  // Vive fuera del lienzo de Phaser, igual criterio que PanelFacilitador:
  // más simple para texto, botones y el <canvas> de vista previa que no
  // necesita compartir coordenadas con Max. onSalir lo quita del DOM
  // (regla 6 del contrato).

  construirPanelDiplomas() {
    const panel = document.createElement('div');
    panel.className = 'panel-diplomas';
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('inert', '');

    panel.innerHTML = `
      <div class="panel-diplomas-cabecera">
        <span>🎓 Diplomas · Guardián de los Músculos</span>
        <button type="button" class="panel-boton-texto" data-accion="cerrar-diplomas" aria-label="Cerrar diplomas">✕</button>
      </div>
      <div class="panel-diplomas-vista">
        <canvas class="diploma-canvas" width="880" height="680"></canvas>
      </div>
      <div class="panel-diplomas-navegacion">
        <button type="button" class="panel-boton-mini" data-accion="diploma-anterior" aria-label="Diploma anterior">‹</button>
        <span data-campo="contador-diploma">Explorador 1 de 15</span>
        <button type="button" class="panel-boton-mini" data-accion="diploma-siguiente" aria-label="Diploma siguiente">›</button>
      </div>
      <div class="panel-diplomas-acciones">
        <button type="button" class="panel-boton" data-accion="descargar-diploma">⬇ Descargar PNG</button>
        <button type="button" class="panel-boton" data-accion="imprimir-diplomas">🖨 Imprimir todos</button>
      </div>
    `;

    document.body.appendChild(panel);
    this.panelDiplomas = panel;
    this.canvasDiploma = panel.querySelector('.diploma-canvas');

    panel.querySelector('[data-accion="cerrar-diplomas"]').addEventListener('click', () => this.ocultarDiplomas());
    panel.querySelector('[data-accion="diploma-anterior"]').addEventListener('click', () => this.cambiarDiploma(-1));
    panel.querySelector('[data-accion="diploma-siguiente"]').addEventListener('click', () => this.cambiarDiploma(1));
    panel.querySelector('[data-accion="descargar-diploma"]').addEventListener('click', () => this.descargarDiplomaActual());
    panel.querySelector('[data-accion="imprimir-diplomas"]').addEventListener('click', () => this.imprimirTodosLosDiplomas());
  }

  mostrarDiplomas() {
    this.indiceDiploma = 0;
    this.panelDiplomas.classList.add('visible');
    this.panelDiplomas.removeAttribute('inert');
    this.panelDiplomas.setAttribute('aria-hidden', 'false');
    this.dibujarDiplomaActual();
  }

  ocultarDiplomas() {
    this.panelDiplomas.classList.remove('visible');
    this.panelDiplomas.setAttribute('inert', '');
    this.panelDiplomas.setAttribute('aria-hidden', 'true');
  }

  contextoDiploma() {
    return {
      escuela: this.escuela.schoolName,
      salon: this.escuela.classroomName,
      fecha: new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })
    };
  }

  nombreDiplomaActual() {
    return this.nombres[this.indiceDiploma] || `Explorador ${this.indiceDiploma + 1}`;
  }

  dibujarDiplomaActual() {
    if (!this.canvasDiploma || this.nombres.length === 0) return;
    const nombre = this.nombreDiplomaActual();
    const ctx = this.canvasDiploma.getContext('2d');
    dibujarDiploma(ctx, this.canvasDiploma.width, this.canvasDiploma.height, { nombre, ...this.contextoDiploma() });

    const contador = this.panelDiplomas.querySelector('[data-campo="contador-diploma"]');
    if (contador) contador.textContent = `${nombre} · ${this.indiceDiploma + 1} de ${this.nombres.length}`;
  }

  cambiarDiploma(delta) {
    if (this.nombres.length === 0) return;
    this.indiceDiploma = (this.indiceDiploma + delta + this.nombres.length) % this.nombres.length;
    this.dibujarDiplomaActual();
  }

  descargarDiplomaActual() {
    if (this.nombres.length === 0) return;
    const nombre = this.nombreDiplomaActual();
    const canvas = crearCanvasDiploma({ nombre, ...this.contextoDiploma() });
    descargarDiplomaPNG(canvas, nombreDeArchivo(nombre));
  }

  imprimirTodosLosDiplomas() {
    if (this.nombres.length === 0) return;
    const exito = abrirImpresionDiplomas(this.nombres, this.contextoDiploma());
    if (!exito) {
      this.dialogo?.decir('Permití las ventanas nuevas en el navegador para imprimir.');
    }
  }

  // --- Controles del facilitador -------------------------------------------

  construirControlesFacilitador() {
    this.crearBotonSostenido({
      ...DISPOSICION.reinicio,
      etiqueta: '⟲',
      descripcion: 'repetir la celebración',
      alAccionar: () => this.reiniciarEtapa()
    });

    this.crearBotonSostenido({
      ...DISPOSICION.volver,
      etiqueta: '⟵',
      descripcion: 'volver a la etapa anterior',
      alAccionar: () => this.flujo?.retroceder()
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

  // --- Celebración ---------------------------------------------------------

  // Las cinco frases del guion de cierre corren una tras otra (§8): nada
  // interactivo que esperar, llegar a esta etapa ya es la meta.
  reproducirCelebracion() {
    audioManager.efecto(SFX_CELEBRACION);
    this.decirEnCadena(['finale_01', 'finale_02', 'finale_03', 'finale_04', 'finale_05']);
  }

  decirEnCadena(ids) {
    const [actual, ...resto] = ids;
    const frase = GUION.finale.find((f) => f.id === actual);
    if (!frase) return;
    // `gesto: false`: la fiesta de Max (flexionar + celebrar) corre en
    // paralelo a la cadena de frases. Con gesto, el clip de hablar la
    // cortaría en el primer parlamento.
    this.decir(frase, {
      gesto: false,
      alTerminar: () => {
        if (this.cerrando || resto.length === 0) return;
        this.decirEnCadena(resto);
      }
    });
  }

  reiniciarEtapa() {
    audioManager.detenerVoz();
    this.cancelarSostenido();
    this.ocultarDiplomas();
    this.max.detenerAnimacion({ volverAReposo: false });
    this.max.setExpresion('celebracion');
    this.secuenciaDeFiesta();
    this.reproducirCelebracion();
  }

  // --- Verificaciones de desarrollo ------------------------------------------

  vigilarZonasTactiles() {
    this.scale.on('resize', this.alRedimensionar, this);
    this.alRedimensionar();
  }

  alRedimensionar() {
    const pxDeDisenoPorPxReal = this.scale.displayScale.x || 1;
    const avisos = [...this.avisosCarga];
    const { botonDiplomas } = DISPOSICION;

    const realAncho = botonDiplomas.ancho / pxDeDisenoPorPxReal;
    const realAlto = botonDiplomas.alto / pxDeDisenoPorPxReal;
    avisos.push(`botón diplomas: ${botonDiplomas.ancho}x${botonDiplomas.alto} px de diseno = ${realAncho.toFixed(0)}x${realAlto.toFixed(0)} px reales`);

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


  // Lo único que se mueve del escenario (hallazgo 11). Ver
  // src/components/Ambiente.js: con `prefers-reduced-motion` no se crea.
  construirAmbiente() {
    this.ambiente = new Ambiente(this, {
      tipo: 'motas',
      profundidad: -5,
      semilla: 71,
      movimientoReducido: this.movimientoReducido
    });
  }

}
