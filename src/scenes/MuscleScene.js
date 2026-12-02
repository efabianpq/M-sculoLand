import Phaser from 'phaser';

import ModoTecnico from '../app/ModoTecnico.js';
import ProgresoMuscular, { MOTIVOS } from '../app/ProgresoMuscular.js';
import audioManager from '../audio/AudioManager.js';
import { cargarExploradores, etiquetaDeTurno } from '../app/Exploradores.js';
import { existeAsset, rutaDeAsset } from '../app/Manifiesto.js';
import DialogueBox from '../components/DialogueBox.js';
import FichaTurno from '../components/FichaTurno.js';
import MaxActor from '../game/MaxActor.js';
import MuscleOverlay from '../components/MuscleOverlay.js';
import { GUION, siguienteFrase, frasesDeZona } from '../data/guion.js';
import Ambiente from '../components/Ambiente.js';
import BotonInicio from '../components/BotonInicio.js';
import BotonSiguiente from '../components/BotonSiguiente.js';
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
const SFX_CELEBRACION = 'sfx_celebracion';

// Paleta del panel. El número blanco sobre la cara oscura da un contraste muy
// superior al 4,5:1 exigido; el color de la zona viaja en el borde y en la
// pastilla, y el ícono (el dibujo real del músculo) es el tercer portador de
// información, así que el color nunca va solo (CLAUDE.md, mejora M8).
const PANEL = {
  caraActiva: 0x141a26,
  caraInactiva: 0x0e1219,
  caraConseguida: 0x1b2a22,
  bordeInactivo: 0x39414f,
  radio: 22,
  colorNumero: '#ffffff',
  colorNumeroInactivo: '#8a93a3',
  // Recuadro del ícono dentro del botón de 176 px: el dibujo del músculo
  // recortado de su propio overlay, a la derecha del número.
  icono: { x: 42, y: 6, ancho: 92, alto: 104 }
};

// Pausa entre la aparición del músculo y la reacción de Max, y entre el
// último músculo y la transformación final.
const RITMO = { reaccionMs: 1500, cierreMs: 700 };

const MINIMO_TACTIL_REAL = 120;

// MuscleScene — escena 2 de la especificación (§5) y tarea P8 del plan de
// construcción (hito 2: las 16 zonas y la transformación final).
//
// Qué hay en pantalla: Max sobre el lienzo común a la izquierda, un panel de
// 16 botones numerados a la derecha, el botón de cambio de vista debajo de
// la rejilla (ARQUITECTURA.md §5.2) y la ficha «Turno de [nombre]» arriba a
// la izquierda (decisión D4).
//
// Las tres reglas que no pueden fallar viven en `ProgresoMuscular`, no aquí:
//
//   - ninguna zona cuenta dos veces,
//   - el contador cuenta zonas únicas (n/16) y es global a las dos vistas,
//   - las zonas posteriores solo aparecen de espaldas.
//
// Esta clase pinta lo que ese estado dice y se ocupa de que el cambio se
// vea bien: giro suave de Max, un solo pulso por overlay y una
// transformación final sin parpadeos.
//
// Cumple el contrato de escena de ARQUITECTURA.md §1.2: el progreso se
// serializa y se restaura, la navegación se delega en `flujo`, el teclado
// entra por `Atajos.js` -> `accionFacilitador`, y todos los temporizadores y
// animaciones son de Phaser, para que no sobreviva nada al cerrar la escena.
export default class MuscleScene extends Phaser.Scene {
  static key = 'muscle';

  static meta = {
    id: 'muscle',
    orden: 3,
    titulo: 'Reconstrucción de músculos',
    duracionObjetivoSeg: 600,
    assetsRequeridos: [
      FONDO,
      SFX_APARECE,
      SFX_CELEBRACION,
      ...ZONAS_HABILITADAS.map((numero) => zonaPorNumero(numero).overlay),
      ...ZONAS_HABILITADAS.map((numero) => `icono_${zonaPorNumero(numero).id}`)
    ],
    musica: 'mus_muscle',
    permiteSaltar: true,
    tienePasosInternos: true
  };

  constructor() {
    super(MuscleScene.key);
  }

  init() {
    this.progreso = new ProgresoMuscular({ vista: 'frontal' });
    this.exploradores = { nombres: [], total: null };
    this.botones = new Map();
    this.overlays = new Map();
    this.avisosCarga = [];
    this.tweenSostenido = null;
    this.anilloActivo = null;
    this.cerrando = false;
    // prefers-reduced-motion: sin rebotes elásticos (ARQUITECTURA.md §5.3).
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
    // Max empieza delgado y termina musculoso, así que esta etapa necesita
    // las dos. Se pide por ACCIONES y no por estado: por estado entrarían
    // también el circuito, la hidratación y el descanso, que aquí no se usan
    // (unos 200 MiB de textura de más — el aviso A5 de assets:validar).
    MaxActor.precargar(this, { estado: 'delgado', acciones: ['idle', 'hablar'] });
    MaxActor.precargar(this, { estado: 'musculoso', acciones: ['idle', 'hablar', 'flexionar', 'celebrar'] });

    // Los 16 overlays se cargan de una vez, al entrar. Son 16 PNG del tamaño
    // del lienzo y pesan en memoria de textura (el aviso A5 del validador ya
    // lo contabiliza), pero cargarlos a mitad de etapa produciría un tirón
    // justo cuando un niño de 4 años acaba de tocar su botón. En una
    // actividad de una sola sesión, ese tirón cuesta más que la memoria.
    ZONAS.forEach((zona) => MuscleOverlay.precargar(this, zona));

    // Ícono real de cada botón del panel (hallazgo 2 del segundo encargo:
    // «adapta el juego a estos diseños»), recortado del material imprimible
    // A1 que ya usa la docente con velcro en el salón. Antes era un recorte
    // de la textura del overlay (un trozo de manga o de piel, difícil de
    // reconocer); ahora es la misma ilustración roja de músculo que el niño
    // ya vio en la cartelera física.
    ZONAS.forEach((zona) => {
      const id = `icono_${zona.id}`;
      if (existeAsset(id)) this.load.image(id, rutaDeAsset(id));
    });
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
    this.construirFicha();
    this.construirPanel();
    this.construirBotonVista();
    this.construirDialogo();
    this.construirAmbiente();
    this.construirBotonInicio();
    this.construirBotonSiguiente();
    this.construirControlesFacilitador();
    this.construirModoTecnico();
    this.vigilarZonasTactiles();

    // Audio solo por AudioManager (regla 7 del contrato, ARQUITECTURA.md
    // §1.2): la escena pide la música de la etapa, nunca crea un Audio().
    audioManager.musica(MuscleScene.meta.musica);

    this.events.once('shutdown', () => this.onSalir('apagado'));

    // Los nombres llegan de un archivo: la ficha arranca con «Explorador N»
    // y se refresca cuando el archivo responde, sin bloquear la escena.
    this.cargarNombres();

    this.refrescarTodo();

    if (ctx.instantanea) {
      this.aplicarInstantaneaVisual();
    } else {
      this.decir(GUION.muscle.bienvenida);
    }
  }

  onSalir() {
    this.cerrando = true;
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
    this.reiniciarEtapa();
  }

  // El espacio significa «siguiente zona» mientras queden zonas por activar;
  // solo cuando no quedan, la etapa deja pasar a la siguiente (§1.5).
  avanzarPasoInterno() {
    return !this.progreso.completa;
  }

  estaCompleta() {
    return this.progreso.completa;
  }

  // Acciones que llegan del panel del facilitador y de `Atajos.js` (§5.5).
  // Ninguna escena escucha el teclado por su cuenta (regla 4 del contrato).
  accionFacilitador(accion) {
    switch (accion) {
      case 'depuracion':
        this.modoTecnico.alternar();
        return true;
      case 'reiniciar':
        this.onReiniciar();
        return true;
      case 'vista':
        this.girarVista();
        return true;
      case 'turnoSiguiente':
        this.moverTurno(1);
        return true;
      case 'turnoAnterior':
        this.moverTurno(-1);
        return true;
      default:
        if (typeof accion === 'number') {
          this.activarZona(accion);
          return true;
        }
        return false;
    }
  }

  // El estado que viaja entre etapas y, más adelante, a localStorage. Solo
  // números: el índice del turno, nunca un nombre (§2.2).
  serializar() {
    return this.progreso.serializar();
  }

  restaurar(instantanea = {}) {
    this.progreso.restaurar(instantanea);
    this.aplicarInstantaneaVisual();
  }

  // Deja la pantalla como la dejó el estado restaurado: los overlays de la
  // vista guardada puestos, sin animación ni sonido, y Max ya transformado
  // si la etapa estaba completa. Volver atrás y adelante no deshace la
  // transformación final: el estado manda (§1.5).
  aplicarInstantaneaVisual() {
    if (this.max.vista !== this.progreso.vista) {
      this.max.setOrientacion(this.progreso.vista);
    }
    this.montarOverlays();
    for (const numero of this.progreso.numeros) {
      const zona = zonaPorNumero(numero);
      if (zona) this.max.mostrarMusculo(zona.id);
    }
    if (this.progreso.completa) this.max.setEstadoFisico('musculoso');
    this.refrescarTodo();
  }

  async cargarNombres() {
    const datos = await cargarExploradores();
    // La escena pudo cerrarse mientras se leía el archivo.
    if (this.cerrando || !this.scene.isActive()) return;
    this.exploradores = datos;
    this.progreso.turnos.setTotal(datos.total);
    this.refrescarTurno({ animar: false });
    this.refrescarPanel();
  }

  // --- Construcción de la pantalla ---------------------------------------

  construirFondo() {
    this.fondo = this.add.image(0, 0, FONDO).setOrigin(0, 0);
  }

  construirMax() {
    this.max = new MaxActor(this, {
      ...DISPOSICION.max,
      vista: this.progreso.vista,
      estado: 'delgado',
      // Aquí Max habla sin cambiar de pose: los 16 overlays están
      // recortados contra la pose base, y el clip de hablar los dejaría
      // fuera del cuerpo justo cuando el niño acaba de recuperar uno.
      animarAlHablar: false,
      // Y por lo mismo su reposo es la pose base, no el clip de idle.
      reposo: 'pose'
    });
    this.montarOverlays();
    // Aquí Max NO reproduce el clip de idle: sostiene su pose base con la
    // respiración suave de MaxActor. Es lo que hace posible la etapa, no una
    // preferencia estética — los 16 overlays están recortados contra la base
    // de 1000 × 1250, y sobre un fotograma de clip (otra pose, otro lienzo)
    // caerían fuera del cuerpo. El movimiento de la escena lo ponen los
    // overlays al aparecer y el giro entre frontal y posterior.
  }

  // Los overlays cuelgan de la capa de músculos del lienzo de Max, que
  // comparte sistema de coordenadas con el cuerpo: un PNG del tamaño del
  // lienzo dibujado en el origen queda alineado por construcción.
  //
  // Solo se montan las ocho zonas de la vista actual (`zonasVisibles`): esa
  // es la razón mecánica de que las zonas posteriores no puedan aparecer de
  // frente ni por error.
  montarOverlays() {
    this.overlays.forEach((overlay) => overlay.destruir());
    this.overlays.clear();
    for (const zona of this.progreso.zonasVisibles()) {
      this.overlays.set(zona.numero, new MuscleOverlay(this, zona, this.max.montajeDeZona(zona)));
      // Las zonas ya conseguidas siguen puestas al girar a Max: el estado
      // manda (regla 1 del contrato de escenas).
      if (this.progreso.estaActivada(zona.numero)) {
        this.overlays.get(zona.numero).mostrarSinAnimacion();
      }
    }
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
      .text(hud.zona.x, hud.zona.y, '', {
        fontFamily: FUENTE,
        fontSize: '48px',
        color: '#ffffff'
      })
      .setOrigin(0, 0.5);
  }

  construirFicha() {
    this.ficha = new FichaTurno(this, DISPOSICION.fichaTurno);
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
        .text(-lado / 2 + 30, 6, String(zona.numero), {
          fontFamily: FUENTE,
          fontSize: '80px',
          color: PANEL.colorNumero
        })
        .setOrigin(0, 0.5);
      const icono = this.crearIcono(zona);
      const marca = this.add
        .text(lado / 2 - 26, -lado / 2 + 26, '✔', {
          fontFamily: FUENTE,
          fontSize: '44px',
          color: '#ffffff'
        })
        .setOrigin(0.5)
        .setVisible(false);
      // Aviso de «para este hay que girar a Max»: el niño ve de antemano que
      // ese músculo está en la espalda, y el giro no le llega de sorpresa.
      const giro = this.add
        .text(-lado / 2 + 22, lado / 2 - 26, '⟳', {
          fontFamily: FUENTE,
          fontSize: '34px',
          color: '#9aa5b1'
        })
        .setOrigin(0, 0.5)
        .setVisible(zona.vista === 'posterior');
      // Distintivo del turno grupal: la zona que elige el salón entero
      // (decisión D4, «la zona 16 es ¡todos juntos!»).
      const grupal = this.add
        .text(0, lado / 2 - 24, 'Todos', {
          fontFamily: FUENTE,
          fontSize: '30px',
          color: '#ffd166'
        })
        .setOrigin(0.5)
        .setVisible(false);

      contenedor.add([grafico, icono, numero, marca, giro, grupal].filter(Boolean));
      contenedor.setSize(lado, lado).setInteractive({ useHandCursor: true });

      this.botones.set(zona.numero, { zona, contenedor, grafico, numero, icono, marca, giro, grupal });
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

  // El ícono del botón es la pieza roja del material imprimible A1
  // (hallazgo 2 del segundo encargo), la misma que la docente pega con
  // velcro en la cartelera física: así el niño reconoce en pantalla lo
  // mismo que ya tocó en papel. Si el ícono no llegó a cargar (el día del
  // evento puede faltar un asset), cae en el recorte del overlay de
  // siempre, para no dejar el botón vacío.
  crearIcono(zona) {
    const { x, y, ancho, alto } = PANEL.icono;
    const claveIcono = `icono_${zona.id}`;

    if (this.textures.exists(claveIcono)) {
      const fuente = this.textures.get(claveIcono).getSourceImage();
      const escala = Math.min(ancho / fuente.width, alto / fuente.height);
      return this.add
        .image(x, y, claveIcono)
        .setOrigin(0.5)
        .setDisplaySize(fuente.width * escala, fuente.height * escala);
    }

    const clave = zona.overlay;
    if (!this.textures.exists(clave)) return null;

    const nombreRecorte = `icono_recorte_${zona.id}`;
    const textura = this.textures.get(clave);
    if (!textura.has(nombreRecorte)) {
      const [cx, cy, cancho, calto] = zona.cajaEsperada;
      textura.add(nombreRecorte, 0, cx, cy, cancho, calto);
      // Phaser apunta `firstFrame` al primer fotograma que se le añade a una
      // textura (Textures/Texture.js:170), y ese es el que devuelve cuando
      // alguien pide la imagen SIN nombre de fotograma. Sin esta línea, el
      // recorte del ícono se convertiría en el fotograma por defecto y
      // `MuscleOverlay` pintaría el icono de 448 × 280 en vez del overlay
      // completo del lienzo: el músculo aparecería suelto en una esquina.
      textura.firstFrame = '__BASE';
    }

    const [, , cancho, calto] = zona.cajaEsperada;
    const escala = Math.min(ancho / cancho, alto / calto);
    return this.add
      .image(x, y, clave, nombreRecorte)
      .setOrigin(0.5)
      .setDisplaySize(cancho * escala, calto * escala);
  }

  dibujarBoton(numeroZona) {
    const boton = this.botones.get(numeroZona);
    if (!boton) return;

    const { lado } = DISPOSICION.panel;
    const mitad = lado / 2;
    const color = Number.parseInt(boton.zona.color.replace('#', ''), 16);
    const habilitada = estaHabilitada(numeroZona);
    const activada = this.progreso.estaActivada(numeroZona);
    const grupal = this.progreso.esZonaGrupal(numeroZona);
    const g = boton.grafico;

    let cara = PANEL.caraActiva;
    if (!habilitada) cara = PANEL.caraInactiva;
    else if (activada) cara = PANEL.caraConseguida;

    g.clear();
    g.fillStyle(cara, 1);
    g.fillRoundedRect(-mitad, -mitad, lado, lado, PANEL.radio);
    g.lineStyle(
      habilitada ? (activada || grupal ? 10 : 6) : 3,
      habilitada ? (grupal && !activada ? 0xffd166 : color) : PANEL.bordeInactivo,
      1
    );
    g.strokeRoundedRect(-mitad, -mitad, lado, lado, PANEL.radio);

    if (habilitada) {
      g.fillStyle(color, 1);
      g.fillRoundedRect(mitad - 48, -mitad + 16, 32, 32, 10);
    }

    boton.numero.setColor(habilitada ? PANEL.colorNumero : PANEL.colorNumeroInactivo);
    boton.marca.setVisible(activada);
    boton.grupal.setVisible(grupal && !activada);
    boton.giro.setVisible(boton.zona.vista !== this.progreso.vista && !activada);
    // Conseguida: el ícono baja de intensidad para que destaquen las que
    // faltan, sin desaparecer (el niño sigue reconociendo su músculo).
    boton.icono?.setAlpha(activada ? 0.55 : 1);
    boton.contenedor.setAlpha(habilitada ? 1 : 0.75);
  }

  refrescarPanel() {
    this.botones.forEach((_, numero) => this.dibujarBoton(numero));
  }

  // Botón de cambio de vista, debajo de la rejilla (ARQUITECTURA.md §5.2).
  // Es de los niños: girar a Max para buscar los músculos de la espalda
  // forma parte del juego, así que es grande, dice qué va a pasar y no
  // necesita pulsación sostenida.
  construirBotonVista() {
    const { x, y, ancho, alto } = DISPOSICION.vista;
    const contenedor = this.add.container(x + ancho / 2, y + alto / 2);

    this.graficoVista = this.add.graphics();
    this.textoBotonVista = this.add
      .text(0, 0, '', {
        fontFamily: FUENTE,
        fontSize: '48px',
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: ancho - 56 }
      })
      .setOrigin(0.5);

    contenedor.add([this.graficoVista, this.textoBotonVista]);
    contenedor.setSize(ancho, alto).setInteractive({ useHandCursor: true });

    contenedor.on('pointerover', () => contenedor.setScale(1.02));
    contenedor.on('pointerout', () => contenedor.setScale(1));
    contenedor.on('pointerdown', () => contenedor.setScale(0.98));
    contenedor.on('pointerup', () => {
      contenedor.setScale(1);
      this.girarVista();
    });

    this.botonVista = contenedor;
    this.dibujarBotonVista();
  }

  dibujarBotonVista() {
    const { ancho, alto, radio } = DISPOSICION.vista;
    const deFrente = this.progreso.vista === 'frontal';
    const g = this.graficoVista;

    g.clear();
    g.fillStyle(0x1d2941, 1);
    g.fillRoundedRect(-ancho / 2, -alto / 2, ancho, alto, radio);
    g.lineStyle(5, 0x5a7bd4, 1);
    g.strokeRoundedRect(-ancho / 2, -alto / 2, ancho, alto, radio);

    this.textoBotonVista.setText(
      deFrente ? '⟳  Ver la espalda de Max' : '⟳  Ver a Max de frente'
    );
  }

  construirDialogo() {
    // El rabito del globo apunta al pecho de Max. El punto sale del ancla
    // de la zona 7 convertida por el propio actor, así que sigue apuntando
    // bien aunque cambien su escala, su posición o el lienzo del arte.
    const pecho = this.max.puntoDelLienzo(zonaPorNumero(7).ancla);
    this.dialogo = new DialogueBox(this, DISPOSICION.dialogo, {
      apuntarA: pecho
    });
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

  // --- Interacción --------------------------------------------------------

  // Giro de Max entre la vista frontal y la posterior, con la media vuelta
  // animada. Los overlays se vuelven a montar en el punto de canto, que es
  // donde el cambio no se ve.
  girarVista({ alTerminar = null } = {}) {
    if (this.max.girando) return false;

    const vista = this.progreso.girar();
    this.max.girarA(vista, {
      movimientoReducido: this.movimientoReducido,
      alCambiar: () => {
        this.montarOverlays();
        this.refrescarVista();
      },
      alTerminar: () => {
        if (this.cerrando) return;
        alTerminar?.();
      }
    });
    return true;
  }

  activarZona(numeroZona) {
    // Durante el giro la pantalla está a medio camino: un clic ahora
    // activaría un músculo que el niño todavía no puede ver aparecer.
    if (this.max.girando) return;

    const motivo = this.progreso.evaluar(numeroZona);

    if (motivo === MOTIVOS.noExiste) return;

    if (motivo === MOTIVOS.deshabilitada) {
      this.decir(GUION.muscle.pendiente, { categoria: 'reaccion' });
      return;
    }

    // Tocar una zona ya marcada la QUITA (hallazgo 3 del segundo encargo:
    // «debería poder quitarse en caso que se oprima por error»). No hace
    // falta girar a Max para esto: la zona ya es visible tal como está.
    if (motivo === MOTIVOS.repetida) {
      this.quitarZona(numeroZona);
      return;
    }

    // La zona está en la otra vista: Max se gira para que el niño vea
    // aparecer su músculo, en vez de que no pase nada en pantalla.
    if (motivo === MOTIVOS.otraVista) {
      this.girarVista({ alTerminar: () => this.consumarZona(numeroZona) });
      return;
    }

    this.consumarZona(numeroZona);
  }

  consumarZona(numeroZona) {
    const resultado = this.progreso.activar(numeroZona);
    if (!resultado.ok) return;

    const { zona } = resultado;
    const overlay = this.overlays.get(numeroZona);
    overlay?.activar({ movimientoReducido: this.movimientoReducido });
    this.max.mostrarMusculo(zona.id);
    audioManager.efecto(SFX_APARECE);

    this.refrescarTodo(zona);
    this.reaccionarAZona();

    const frasesZona = frasesDeZona(zona.id);
    this.decir(frasesZona || GUION.muscle.animo, {
      categoria: frasesZona ? 'instruccion' : 'reaccion'
    });
  }

  // Deshace un toque por error (hallazgo 3 del segundo encargo). No aplica
  // si Max ya se transformó en musculoso (16/16): no hay animación para
  // "desinflar" el cuerpo entero, así que a partir de ahí las 16 zonas
  // quedan fijas.
  quitarZona(numeroZona) {
    if (this.max.estado === 'musculoso') {
      this.decir(GUION.muscle.transformacion, { categoria: 'reaccion' });
      return;
    }

    const resultado = this.progreso.desactivar(numeroZona);
    if (!resultado.ok) return;

    const { zona } = resultado;
    const overlay = this.overlays.get(numeroZona);
    overlay?.desactivar({ movimientoReducido: this.movimientoReducido });
    this.max.ocultarMusculo(zona.id);

    this.refrescarTodo(zona);
    this.decir(GUION.muscle.quitada, { categoria: 'reaccion' });
  }

  // Max reacciona a cada músculo recuperado. De delgado no flexiona: el arte
  // ilustrado no entregó esa acción para el estado delgado, y fingirla con
  // un clip del musculoso enseñaría a Max ya recuperado antes de tiempo. La
  // reacción es la aparición del overlay sobre su cuerpo, con su sonido y su
  // frase; el cuerpo entero solo cambia al llegar a 16/16.
  reaccionarAZona() {
    this.time.delayedCall(RITMO.reaccionMs, () => {
      if (this.cerrando || !this.max) return;
      if (this.progreso.completa) this.transformacionFinal();
    });
  }

  // 16/16: Max pasa de delgado a musculoso con un solo pulso de escala, con
  // los 16 músculos ya compuestos encima del cuerpo (los ocho de esta vista
  // montados sobre el rig y los ocho de la otra esperando al giro). Sin
  // parpadeos: ninguna propiedad va y vuelve más de una vez, y el cambio de
  // piezas ocurre dentro del pulso, no como un corte (CLAUDE.md, §5.3).
  transformacionFinal() {
    // La zona 16 puede ser una de la espalda, y entonces Max estaría de
    // espaldas justo en el momento en que todo el mundo quiere verle la
    // cara. Se da la vuelta antes de transformarse: la transformación y la
    // flexión que vienen después solo existen de frente en el arte.
    if (this.max.vista !== 'frontal') {
      this.girarVista({ alTerminar: () => this.transformarDeFrente() });
      return;
    }
    this.transformarDeFrente();
  }

  // 16/16: Max pasa de delgado a musculoso con un solo pulso de escala, con
  // los 16 músculos ya compuestos encima del cuerpo. Después flexiona (M4)
  // enseñando los músculos nuevos y se queda con la cara de celebración.
  // Sin parpadeos: ninguna propiedad va y vuelve más de una vez
  // (CLAUDE.md, §5.3).
  transformarDeFrente() {
    if (this.cerrando || !this.max) return;
    this.max.transformarEnMusculoso({
      movimientoReducido: this.movimientoReducido,
      alTerminar: () => {
        if (this.cerrando || !this.max) return;
        this.max.play('flexionar', {
          alTerminar: () => {
            if (this.cerrando || !this.max) return;
            this.max.setExpresion('celebracion');
          }
        });
        audioManager.efecto(SFX_CELEBRACION);
        this.time.delayedCall(RITMO.cierreMs, () => {
          if (this.cerrando) return;
          this.decir(GUION.muscle.transformacion);
        });
      }
    });
  }

  // Reinicio del facilitador: el ensayo vuelve a cero sin recargar la
  // página. Vuelve la vista frontal, el turno al primer explorador y Max a
  // delgado (ESPECIFICACION.md §5.3).
  reiniciarEtapa() {
    this.cancelarSostenido();
    // Reiniciar en mitad de un giro no puede dejar a Max de canto.
    this.max.cancelarGiro();
    this.max.detenerAnimacion();
    this.overlays.forEach((overlay) => overlay.reiniciar());
    for (const zona of ZONAS) this.max.ocultarMusculo(zona.id);
    this.progreso.reiniciar();
    this.max.setExpresion('alegria');
    this.max.setEstadoFisico('delgado');
    if (this.max.vista !== this.progreso.vista) this.max.setOrientacion(this.progreso.vista);
    this.montarOverlays();
    this.refrescarTodo();
    this.decir(GUION.muscle.reinicio, { categoria: 'reaccion' });
  }

  // Turno adelante / atrás sin tocar el progreso (§5.5, teclas T y Shift+T).
  moverTurno(paso) {
    if (paso > 0) this.progreso.turnos.avanzar();
    else this.progreso.turnos.retroceder();
    this.refrescarTurno();
    this.refrescarPanel();
  }

  // --- Refresco de la interfaz -------------------------------------------

  refrescarTodo(zona = null) {
    this.refrescarProgreso(zona);
    this.refrescarTurno();
    this.refrescarPanel();
    this.dibujarBotonVista();
  }

  refrescarVista() {
    this.refrescarProgreso();
    this.refrescarPanel();
    this.dibujarBotonVista();
  }

  refrescarProgreso(zona = null) {
    this.textoContador.setText(this.progreso.texto);
    const lado = this.progreso.vista === 'frontal' ? 'Max de frente' : 'Max de espaldas';
    this.textoZona.setText(zona ? `Zona ${zona.numero} · ${zona.etiquetaInfantil}` : lado);
  }

  refrescarTurno({ animar = true } = {}) {
    const { indice, total } = this.progreso.turnos;
    this.ficha.actualizar(etiquetaDeTurno({ indice, total, nombres: this.exploradores.nombres }), {
      animar,
      movimientoReducido: this.movimientoReducido
    });
  }

  // El globo de diálogo (Phaser) y la voz/subtítulo (AudioManager) muestran
  // siempre la misma frase, elegida una sola vez (§3.2, §3.4): las frases
  // de bienvenida y de zona son "instruccion" (las puede repetir R); las
  // reacciones cortas son "reaccion" (se reemplazan, nunca se repiten).
  decir(lista, { categoria = 'instruccion' } = {}) {
    const frase = siguienteFrase(lista);
    if (!frase) return;
    this.dialogo.decir(frase.texto);
    // Lo dice Max, no el AudioManager a secas: MaxActor reproduce D2/M2
    // mientras dura la voz y vuelve a su pose al terminar, contando las
    // voces encadenadas para no cerrar la boca entre frase y frase.
    this.max.hablar(frase.id, { categoria, texto: frase.texto });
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
    const avisos = [...this.avisosCarga];

    const controles = [
      ['boton de zona', DISPOSICION.panel.lado],
      ['boton de vista', DISPOSICION.vista.alto]
    ];

    for (const [nombre, ladoDiseno] of controles) {
      const real = ladoDiseno / pxDeDisenoPorPxReal;
      avisos.push(`${nombre}: ${ladoDiseno} px de diseno = ${real.toFixed(0)} px reales`);
      if (real < MINIMO_TACTIL_REAL) {
        avisos.push(`${nombre} por debajo de ${MINIMO_TACTIL_REAL} px reales`);
        console.warn(
          `MuscleScene: ${nombre} mide ${real.toFixed(0)} px reales, por debajo del mínimo de ${MINIMO_TACTIL_REAL} px (ARQUITECTURA.md §5.2).`
        );
      }
    }

    this.modoTecnico?.registrarAvisos(avisos);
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
      semilla: 43,
      movimientoReducido: this.movimientoReducido
    });
  }

}
