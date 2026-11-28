import Phaser from 'phaser';
import SceneFlow from '../app/SceneFlow.js';
import { configurarControlesGlobales } from '../app/ControlesGlobales.js';
import audioManager from '../audio/AudioManager.js';
import { cargarExploradores } from '../app/Exploradores.js';
import manifiesto from '../../docs/asset-manifest.json';

const FUENTE = 'Segoe UI, Arial, sans-serif';
const VERDE = '#3ecf6e';
const ROJO = '#ff5c5c';
const GRIS = '#9aa5b1';

// BootScene — chequeo previo (ARQUITECTURA.md §1.1, fila 0; PLAN_CONSTRUCCION
// P2). Carga la configuración, comprueba los assets no opcionales del
// manifiesto y deja un botón «Comenzar» (gesto de pantalla completa, §6.3)
// más un menú técnico para saltar a cualquier etapa durante el desarrollo.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(data = {}) {
    this.flujo = data.flujo || new SceneFlow(this.game);
    this.flujo.actual = 'boot';
    this.panel = configurarControlesGlobales(this.flujo);

    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x10131a).setOrigin(0, 0);

    this.add.text(width / 2, 64, 'MuscoLand — Chequeo previo', {
      fontFamily: FUENTE,
      fontSize: '56px',
      color: '#ffffff'
    }).setOrigin(0.5, 0);

    this.listaY = 160;
    this.listaTexto = this.add.text(120, this.listaY, 'Cargando diagnóstico…', {
      fontFamily: FUENTE,
      fontSize: '28px',
      color: GRIS,
      lineSpacing: 14
    });

    this.resumenTexto = this.add.text(width - 120, this.listaY, '', {
      fontFamily: FUENTE,
      fontSize: '28px',
      color: GRIS,
      align: 'right'
    }).setOrigin(1, 0);

    this.estadoDiagnostico = this.add.text(width / 2, 130, 'Cargando…', {
      fontFamily: FUENTE,
      fontSize: '26px',
      color: GRIS
    }).setOrigin(0.5);

    this.crearBotonComenzar(width, height);
    this.crearBotonProbarSonido(width, height);
    this.crearMenuTecnico(width, height);

    this.ejecutarDiagnostico();
  }

  crearBotonComenzar(width, height) {
    this.botonComenzar = this.add.text(width / 2 - 160, height - 110, 'Comenzar', {
      fontFamily: FUENTE,
      fontSize: '56px',
      color: '#ffffff',
      backgroundColor: '#2f6fed',
      padding: { x: 64, y: 32 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    // El gesto oficial de desbloqueo de audio (§3.6, capa 1): reanuda el
    // AudioContext y arranca el <audio> de música en silencio antes de
    // navegar, para que el contexto quede vivo toda la sesión.
    this.botonComenzar.on('pointerup', () => {
      audioManager.desbloquear();
      if (!this.scale.isFullscreen) {
        try {
          this.scale.startFullscreen();
        } catch {
          // El navegador puede negar el gesto (p. ej. automatización o
          // kiosco ya a pantalla completa); el chequeo sigue su curso.
        }
      }
      const primeraEtapa = this.obtenerPrimeraEtapaTrasBoot();
      this.flujo.irA(primeraEtapa);
    });
  }

  // Capa 2 del desbloqueo de audio (§3.6): el adulto oye un acorde y una
  // frase de Max antes de empezar, que es la única comprobación que de
  // verdad confirma que los parlantes del salón están encendidos.
  crearBotonProbarSonido(width, height) {
    this.botonProbarSonido = this.add.text(width / 2 + 160, height - 110, 'Probar sonido', {
      fontFamily: FUENTE,
      fontSize: '40px',
      color: '#ffffff',
      backgroundColor: '#2a2f3a',
      padding: { x: 48, y: 38 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.botonProbarSonido.on('pointerup', () => {
      audioManager.desbloquear();
      audioManager.efecto('sfx_overlay_aparece');
      audioManager.decir('intro_prueba_sonido', {
        categoria: 'instruccion',
        texto: '¡Hola! Soy Max. Si me escuchas, ya quedó listo el sonido.'
      });
    });
  }

  obtenerPrimeraEtapaTrasBoot() {
    const etapas = this.gameConfig?.etapas || [];
    const siguiente = etapas.find((etapa) => etapa.id !== 'boot');
    return siguiente ? siguiente.id : 'intro';
  }

  crearMenuTecnico(width, height) {
    this.add.text(width / 2, height - 340, 'Menú técnico — saltar a cualquier etapa', {
      fontFamily: FUENTE,
      fontSize: '24px',
      color: GRIS
    }).setOrigin(0.5);

    this.filaMenuTecnico = this.add.container(0, height - 260);

    // Banco de pruebas del personaje: fuera del recorrido de los niños, solo
    // para revisar el rig de Max antes de la actividad.
    const banco = this.add.text(width - 60, 64, 'Banco de pruebas de Max', {
      fontFamily: FUENTE,
      fontSize: '22px',
      color: '#ffffff',
      backgroundColor: '#2a2f3a',
      padding: { x: 18, y: 12 }
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });

    banco.on('pointerup', () => this.flujo.irA('pruebaMax', 'salto'));
  }

  pintarMenuTecnico(etapas) {
    const otras = etapas.filter((etapa) => etapa.id !== 'boot');
    const ancho = this.scale.width / otras.length;

    otras.forEach((etapa, indice) => {
      const x = ancho * indice + ancho / 2;
      const boton = this.add.text(x, 0, etapa.titulo, {
        fontFamily: FUENTE,
        fontSize: '22px',
        color: '#ffffff',
        backgroundColor: '#2a2f3a',
        align: 'center',
        wordWrap: { width: ancho - 20 },
        padding: { x: 16, y: 20 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      boton.on('pointerup', () => this.flujo.irA(etapa.id));
      this.filaMenuTecnico.add(boton);
    });
  }

  async ejecutarDiagnostico() {
    const filas = [];

    const school = await this.verificarJson(filas, 'school.json', 'config/school.json');
    const game = await this.verificarJson(filas, 'game.json', 'config/game.json');
    this.gameConfig = game;
    if (game?.etapas) this.flujo.establecerEtapas(game.etapas);

    await this.verificarAlumnos(filas);
    await this.verificarAssetsManifiesto(filas);

    this.pintarLista(filas);

    if (game?.etapas) {
      this.pintarMenuTecnico(game.etapas);
    }

    if (school && game) {
      this.resumenTexto.setText(`${school.schoolName} · ${school.classroomName}`);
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
      filas.push({ ok: true, texto: 'Manifiesto de assets vacío — se completa en la tarea P3' });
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

  pintarLista(filas) {
    // Cada fila necesita su propio color (verde/rojo), así que se reemplaza
    // el texto de "Cargando…" por un contenedor con un Text por fila.
    this.listaTexto.destroy();
    this.listaTexto = this.add.container(120, this.listaY);
    filas.forEach((fila, indice) => {
      const linea = this.add.text(0, indice * 40, `${fila.ok ? '✔' : '✘'}  ${fila.texto}`, {
        fontFamily: FUENTE,
        fontSize: '26px',
        color: fila.ok ? VERDE : ROJO
      });
      this.listaTexto.add(linea);
    });

    const fallos = filas.filter((fila) => !fila.ok).length;
    this.estadoDiagnostico.setText(fallos === 0 ? 'Todo listo ✔' : `${fallos} elemento(s) por revisar`);
    this.estadoDiagnostico.setColor(fallos === 0 ? VERDE : ROJO);
  }
}
