import Phaser from 'phaser';
import SceneFlow from '../app/SceneFlow.js';
import { configurarControlesGlobales } from '../app/ControlesGlobales.js';
import audioManager from '../audio/AudioManager.js';
import { cargarExploradores } from '../app/Exploradores.js';
import MaxActor from '../game/MaxActor.js';
import { existeAsset, rutaDeAsset } from '../app/Manifiesto.js';
import manifiesto from '../../docs/asset-manifest.json';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const VERDE = '#3ecf6e';
const ROJO = '#ff5c5c';
const GRIS = '#9aa5b1';

const FONDO = 'bg_portada';
const LOGO = 'ui_logo';
const BOTON_JUGAR = 'ui_boton_jugar';

// Composición de la portada en el lienzo de diseño de 1920 × 1080. Max se
// para sobre el camino de tierra del fondo (que llega a y = 1080), con el
// logo encima de él y el botón grande a su derecha, donde el camino deja
// sitio.
const PORTADA = {
  // El logo ocupa de y = 60 a y = 342 (940 px de ancho sobre un dibujo de
  // 1200 × 360). Max empieza justo debajo: con 620 px de alto y los pies en
  // y = 1020, su coronilla cae en y = 400 y no se le monta encima.
  logo: { x: 960, y: 60, ancho: 940 },
  max: { origen: { x: 620, y: 1020 }, alto: 620 },
  botonJugar: { x: 1380, y: 700 },
  botonSonido: { x: 1380, y: 880, ancho: 420, alto: 104 },
  // Pie discreto para el adulto: estado del chequeo en una línea, abajo a la
  // izquierda y en letra pequeña, lejos del botón grande.
  estado: { x: 48, y: 1030, tamano: 26 },
  // Botón de pulsación sostenida que abre el chequeo técnico. Al 25 % de
  // opacidad y en la esquina, igual que el resto de controles del
  // facilitador (ARQUITECTURA.md §1.5 y §5.4).
  llaveTecnica: { x: 1856, y: 1012, lado: 72, sostenerMs: 800 }
};

// BootScene — pantalla de inicio (hallazgo 1 del encargo: «debemos colocar
// una pantalla de inicio bonita del videojuego, la actual muestra datos
// técnicos y no está bien organizada»).
//
// Lo que cambió: el chequeo previo de assets, el resumen del colegio y el
// menú de etapas siguen existiendo —el facilitador los necesita antes de
// empezar— pero ya no son la portada. Ahora la portada es el escenario
// ilustrado, el logo, Max saludando y un botón «JUGAR»; el diagnóstico vive
// detrás de una pulsación sostenida en la esquina, como los demás controles
// de adulto.
//
// Lo que NO cambió, porque es lo que hace que la sesión arranque bien:
// el botón grande sigue siendo el gesto oficial de desbloqueo de audio y de
// pantalla completa (§3.6, §6.3), el diagnóstico sigue corriendo al entrar
// (solo que su resultado se resume en una línea) y las etapas se siguen
// tomando de config/game.json.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload() {
    this.load.image(FONDO, rutaDeAsset(FONDO));
    this.load.image(LOGO, rutaDeAsset(LOGO));
    this.load.image(BOTON_JUGAR, rutaDeAsset(BOTON_JUGAR));
    // Max saluda en la portada: delgado (todavía no ha recuperado nada) y
    // solo con las dos acciones que necesita aquí.
    MaxActor.precargar(this, { estado: 'delgado', acciones: ['idle', 'hablar'] });
  }

  create(data = {}) {
    this.flujo = data.flujo || new SceneFlow(this.game);
    this.flujo.actual = 'boot';
    this.panel = configurarControlesGlobales(this.flujo);

    const { width, height } = this.scale;
    this.add.image(0, 0, FONDO).setOrigin(0, 0).setDisplaySize(width, height).setDepth(-10);

    this.construirMax();
    this.construirLogo();
    this.construirBotonJugar();
    this.construirBotonSonido();
    this.construirPie();
    this.construirLlaveTecnica();

    this.events.once('shutdown', () => this.max?.destruir());

    this.ejecutarDiagnostico();
  }

  // --- Portada --------------------------------------------------------------

  construirMax() {
    this.max = new MaxActor(this, { ...PORTADA.max, estado: 'delgado', sombra: true });
    this.max.setProfundidad(5);
  }

  construirLogo() {
    const { x, y, ancho } = PORTADA.logo;
    const logo = this.add.image(x, y, LOGO).setOrigin(0.5, 0).setDepth(20);
    logo.setScale(ancho / logo.width);

    // Un vaivén lento y pequeño. Un ciclo completo dura 3,4 s: muy por
    // debajo del límite de 3 destellos por segundo de CLAUDE.md, y no hay
    // ningún cambio de luminancia, solo de posición.
    this.tweens.add({
      targets: logo,
      y: y + 14,
      duration: 1700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  // El botón grande hace tres cosas a la vez, y las tres tienen que pasar
  // con el MISMO gesto del adulto: desbloquear el audio (§3.6, capa 1),
  // pedir pantalla completa (§6.3) y entrar en la primera etapa.
  construirBotonJugar() {
    const { x, y } = PORTADA.botonJugar;
    const boton = this.add.image(x, y, BOTON_JUGAR).setDepth(20).setInteractive({ useHandCursor: true });

    boton.on('pointerover', () => boton.setScale(1.05));
    boton.on('pointerout', () => boton.setScale(1));
    boton.on('pointerup', () => this.comenzar());

    this.tweens.add({
      targets: boton,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  comenzar() {
    audioManager.desbloquear();
    if (!this.scale.isFullscreen) {
      try {
        this.scale.startFullscreen();
      } catch {
        // El navegador puede negar el gesto (p. ej. automatización o kiosco
        // ya a pantalla completa); la sesión sigue su curso.
      }
    }
    this.flujo.irA(this.obtenerPrimeraEtapaTrasBoot());
  }

  // Capa 2 del desbloqueo de audio (§3.6): el adulto oye un acorde y una
  // frase de Max antes de empezar, que es la única comprobación que de
  // verdad confirma que los parlantes del salón están encendidos.
  construirBotonSonido() {
    const { x, y, ancho, alto } = PORTADA.botonSonido;
    const contenedor = this.add.container(x, y).setDepth(20);
    const g = this.add.graphics();
    g.fillStyle(0x10131a, 0.78);
    g.fillRoundedRect(-ancho / 2, -alto / 2, ancho, alto, alto / 2);
    g.lineStyle(5, 0xffd166, 1);
    g.strokeRoundedRect(-ancho / 2, -alto / 2, ancho, alto, alto / 2);

    const texto = this.add
      .text(0, 0, '🔊  Probar sonido', { fontFamily: FUENTE, fontSize: '38px', color: '#ffffff' })
      .setOrigin(0.5);

    contenedor.add([g, texto]);
    contenedor.setSize(ancho, alto).setInteractive({ useHandCursor: true });
    contenedor.on('pointerup', () => {
      audioManager.desbloquear();
      audioManager.efecto('sfx_overlay_aparece');
      this.max?.hablar('intro_prueba_sonido', {
        categoria: 'instruccion',
        texto: '¡Hola! Soy Max. Si me escuchas, ya quedó listo el sonido.'
      });
    });
  }

  construirPie() {
    const { x, y, tamano } = PORTADA.estado;
    this.textoEstado = this.add
      .text(x, y, 'Revisando los archivos del juego…', {
        fontFamily: FUENTE,
        fontSize: `${tamano}px`,
        color: GRIS
      })
      .setOrigin(0, 0.5)
      .setDepth(20);
  }

  // --- Chequeo técnico (detrás de una pulsación sostenida) ------------------

  construirLlaveTecnica() {
    const { x, y, lado, sostenerMs } = PORTADA.llaveTecnica;
    const contenedor = this.add.container(x, y).setAlpha(0.25).setDepth(30);
    const mitad = lado / 2;

    const cara = this.add.graphics();
    cara.fillStyle(0x0b0e14, 0.9);
    cara.fillRoundedRect(-mitad, -mitad, lado, lado, 16);
    cara.lineStyle(2, 0x9aa5b1, 0.8);
    cara.strokeRoundedRect(-mitad, -mitad, lado, lado, 16);
    const icono = this.add
      .text(0, 0, '⚙', { fontFamily: FUENTE, fontSize: '36px', color: '#9aa5b1' })
      .setOrigin(0.5);
    const anillo = this.add.graphics();

    contenedor.add([cara, icono, anillo]);
    contenedor.setSize(lado, lado).setInteractive({ useHandCursor: true });

    let tween = null;
    const dibujarAnillo = (progreso) => {
      anillo.clear();
      if (progreso <= 0) return;
      anillo.lineStyle(6, 0xffd166, 1);
      anillo.beginPath();
      anillo.arc(0, 0, mitad - 6, Phaser.Math.DegToRad(-90), Phaser.Math.DegToRad(-90 + 360 * progreso), false);
      anillo.strokePath();
    };
    const cancelar = () => {
      tween?.remove();
      tween = null;
      dibujarAnillo(0);
    };

    contenedor.on('pointerover', () => contenedor.setAlpha(0.9));
    contenedor.on('pointerout', () => {
      contenedor.setAlpha(0.25);
      cancelar();
    });
    contenedor.on('pointerdown', () => {
      cancelar();
      const progreso = { valor: 0 };
      tween = this.tweens.add({
        targets: progreso,
        valor: 1,
        duration: sostenerMs,
        ease: 'Linear',
        onUpdate: () => dibujarAnillo(progreso.valor),
        onComplete: () => {
          cancelar();
          this.alternarChequeo();
        }
      });
    });
    contenedor.on('pointerup', cancelar);
  }

  alternarChequeo() {
    if (this.capaChequeo) {
      this.capaChequeo.destroy();
      this.capaChequeo = null;
      return;
    }
    this.capaChequeo = this.pintarChequeo();
  }

  // El chequeo completo: la lista de archivos, el resumen del colegio, el
  // menú para saltar a cualquier etapa y el banco de pruebas de Max. Es la
  // pantalla que antes era la portada; ahora es una capa que se abre encima.
  pintarChequeo() {
    const { width, height } = this.scale;
    const capa = this.add.container(0, 0).setDepth(900);

    const velo = this.add.rectangle(0, 0, width, height, 0x0b0e14, 0.97).setOrigin(0, 0).setInteractive();
    capa.add(velo);

    capa.add(
      this.add
        .text(width / 2, 48, 'MuscoLand — chequeo previo', {
          fontFamily: FUENTE,
          fontSize: '46px',
          color: '#ffffff'
        })
        .setOrigin(0.5, 0)
    );

    if (this.resumenColegio) {
      capa.add(
        this.add
          .text(width - 60, 58, this.resumenColegio, { fontFamily: FUENTE, fontSize: '26px', color: GRIS })
          .setOrigin(1, 0)
      );
    }

    const filas = this.filasDiagnostico || [];
    // El manifiesto completo pasa de setenta líneas, así que la lista se
    // reparte en tantas columnas como haga falta para no salirse de la
    // franja libre (y de 120 a 790, por encima del menú de etapas). El
    // número de columnas es derivado: añadir assets no rompe la pantalla.
    const ALTO_FILA = 28;
    const FILAS_POR_COLUMNA = Math.floor((790 - 120) / ALTO_FILA);
    const columnas = Math.max(1, Math.ceil(filas.length / FILAS_POR_COLUMNA));
    const porColumna = Math.ceil(filas.length / columnas);
    const anchoColumna = (width - 120) / columnas;
    filas.forEach((fila, indice) => {
      const columna = Math.floor(indice / porColumna);
      capa.add(
        this.add.text(
          60 + columna * anchoColumna,
          120 + (indice % porColumna) * ALTO_FILA,
          `${fila.ok ? '✔' : '✘'}  ${fila.texto}`,
          {
            fontFamily: FUENTE,
            fontSize: '20px',
            color: fila.ok ? VERDE : ROJO,
            wordWrap: { width: anchoColumna - 24 }
          }
        )
      );
    });

    const etapas = (this.gameConfig?.etapas || []).filter((etapa) => etapa.id !== 'boot');
    if (etapas.length > 0) {
      const ancho = width / etapas.length;
      etapas.forEach((etapa, indice) => {
        const boton = this.add
          .text(ancho * indice + ancho / 2, height - 220, etapa.titulo, {
            fontFamily: FUENTE,
            fontSize: '22px',
            color: '#ffffff',
            backgroundColor: '#2a2f3a',
            align: 'center',
            wordWrap: { width: ancho - 20 },
            padding: { x: 16, y: 20 }
          })
          .setOrigin(0.5)
          .setInteractive({ useHandCursor: true });
        boton.on('pointerup', () => this.flujo.irA(etapa.id));
        capa.add(boton);
      });
    }

    const banco = this.add
      .text(width / 2 - 180, height - 90, 'Banco de pruebas de Max', {
        fontFamily: FUENTE,
        fontSize: '24px',
        color: '#ffffff',
        backgroundColor: '#2a2f3a',
        padding: { x: 22, y: 16 }
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    banco.on('pointerup', () => this.flujo.irA('pruebaMax', 'salto'));
    capa.add(banco);

    const cerrar = this.add
      .text(width / 2 + 180, height - 90, 'Cerrar', {
        fontFamily: FUENTE,
        fontSize: '24px',
        color: '#ffffff',
        backgroundColor: '#2f6fed',
        padding: { x: 34, y: 16 }
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    cerrar.on('pointerup', () => this.alternarChequeo());
    capa.add(cerrar);

    return capa;
  }

  obtenerPrimeraEtapaTrasBoot() {
    const etapas = this.gameConfig?.etapas || [];
    const siguiente = etapas.find((etapa) => etapa.id !== 'boot');
    return siguiente ? siguiente.id : 'intro';
  }

  // --- Diagnóstico ----------------------------------------------------------

  async ejecutarDiagnostico() {
    const filas = [];

    const school = await this.verificarJson(filas, 'school.json', 'config/school.json');
    const game = await this.verificarJson(filas, 'game.json', 'config/game.json');
    this.gameConfig = game;
    if (game?.etapas) this.flujo.establecerEtapas(game.etapas);

    await this.verificarAlumnos(filas);
    await this.verificarAssetsManifiesto(filas);

    this.filasDiagnostico = filas;
    this.resumenColegio = school && game ? `${school.schoolName} · ${school.classroomName}` : null;

    const fallos = filas.filter((fila) => !fila.ok).length;
    this.textoEstado?.setText(
      fallos === 0
        ? 'Todo listo ✔   ·   mantén pulsada la rueda de la esquina para ver el chequeo'
        : `${fallos} archivo(s) por revisar   ·   mantén pulsada la rueda de la esquina`
    );
    this.textoEstado?.setColor(fallos === 0 ? VERDE : ROJO);

    // Si la capa de chequeo estaba abierta mientras llegaba el diagnóstico,
    // se vuelve a pintar con los datos ya completos.
    if (this.capaChequeo) {
      this.capaChequeo.destroy();
      this.capaChequeo = this.pintarChequeo();
    }
  }

  async verificarJson(filas, etiqueta, ruta) {
    try {
      const respuesta = await fetch(ruta);
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const datos = await respuesta.json();
      filas.push({ ok: true, texto: `${etiqueta} — cargado` });
      return datos;
    } catch (error) {
      filas.push({ ok: false, texto: `${etiqueta} — no encontrado (${error.message})` });
      return null;
    }
  }

  // La lista de exploradores la resuelve un solo módulo para toda la app
  // (src/app/Exploradores.js), así que el chequeo previo informa justo de lo
  // que la ficha de turno va a mostrar. Aquí se escribe el origen y el
  // número, nunca un nombre (ARQUITECTURA.md §2.2).
  async verificarAlumnos(filas) {
    const { total, fuente, reales } = await cargarExploradores();
    if (reales) {
      filas.push({ ok: true, texto: `${fuente} — ${total} nombres autorizados` });
    } else {
      filas.push({
        ok: true,
        texto: `${fuente} — ${total} marcadores; la ficha dirá «Explorador 1…${total}»`
      });
    }
  }

  async verificarAssetsManifiesto(filas) {
    const assets = manifiesto?.assets || [];
    if (assets.length === 0) {
      filas.push({ ok: true, texto: 'Manifiesto de assets vacío' });
      return;
    }

    for (const asset of assets) {
      try {
        const respuesta = await fetch(asset.ruta, { method: 'HEAD' });
        if (respuesta.ok) {
          filas.push({ ok: true, texto: `${asset.id} — ok` });
        } else if (asset.opcional) {
          filas.push({ ok: true, texto: `${asset.id} — falta (opcional, hay plan B)` });
        } else {
          filas.push({ ok: false, texto: `${asset.id} — falta: ${asset.ruta}` });
        }
      } catch (error) {
        filas.push({ ok: false, texto: `${asset.id} — error al comprobar (${error.message})` });
      }
    }
  }
}

// `existeAsset` se importa para que el chequeo falle en desarrollo si alguien
// renombra uno de los tres assets de la portada: pedir una ruta de un id que
// no está en el manifiesto lanza, y lanzaría dentro de preload, donde el
// error es mucho más difícil de leer.
for (const id of [FONDO, LOGO, BOTON_JUGAR]) {
  if (!existeAsset(id)) {
    throw new Error(`BootScene: el manifiesto no declara "${id}" (¿falta npm run arte:escenarios?)`);
  }
}
