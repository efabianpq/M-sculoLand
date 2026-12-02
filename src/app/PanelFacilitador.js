import audioManager from '../audio/AudioManager.js';
import ConsolaAudios from './ConsolaAudios.js';

const SOSTENER_MS = 600;

// Panel oculto del facilitador (ARQUITECTURA.md §5.4). Vive fuera del
// lienzo de Phaser porque es HTML: más simple y más nítido para texto y
// controles que no necesitan compartir coordenadas con Max ni los
// overlays. Se abre con F o con el botón discreto de la esquina inferior
// derecha (25 % de opacidad, pulsación sostenida de 600 ms).
export default class PanelFacilitador {
  constructor({ flujo }) {
    this.flujo = flujo;
    this.visible = false;
    this.inicioSesionMs = performance.now();

    this._crearPanel();
    this._crearBotonDiscreto();

    this.temporizadorReloj = setInterval(() => this._actualizarReloj(), 1000);
    this._actualizarReloj();
  }

  alternar() {
    this.visible ? this.ocultar() : this.mostrar();
  }

  // Pide una acción a la escena activa y vuelve a pintar lo que el panel
  // muestra de ella. Ninguna escena está obligada a entenderla: las que no,
  // devuelven false y el panel se queda como estaba.
  _enEscena(accion) {
    this.flujo.escenaActual()?.accionFacilitador?.(accion);
    this.refrescar();
  }

  // Refresca los campos que dependen de la escena (turno y vista). Lo llama
  // el panel al abrirse y `Atajos.js` cuando una tecla cambia el estado.
  refrescar() {
    const escena = this.flujo.escenaActual();
    const turno = escena?.progreso?.turnos;
    const vista = escena?.progreso?.vista;

    const campoTurno = this.panel.querySelector('[data-campo="turno"]');
    const campoVista = this.panel.querySelector('[data-campo="vista"]');
    if (!campoTurno || !campoVista) return;

    // Solo el número del turno, nunca el nombre: el panel es el sitio más
    // fácil de fotografiar de toda la pantalla (§2.2).
    campoTurno.textContent = turno
      ? turno.esGrupal
        ? 'Turno: todos juntos'
        : `Turno: ${turno.numero} de ${turno.total}`
      : 'Turno: —';
    campoVista.textContent = vista
      ? `Vista: ${vista === 'posterior' ? 'posterior' : 'frontal'}`
      : 'Vista: —';
  }

  mostrar() {
    this.visible = true;
    this.refrescar();
    this.panel.classList.add('visible');
    this.panel.removeAttribute('inert');
    this.panel.setAttribute('aria-hidden', 'false');
  }

  ocultar() {
    this.visible = false;
    this.panel.classList.remove('visible');
    this.panel.setAttribute('inert', '');
    this.panel.setAttribute('aria-hidden', 'true');
  }

  _crearPanel() {
    const panel = document.createElement('div');
    panel.className = 'panel-facilitador';
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('inert', '');

    panel.innerHTML = `
      <div class="panel-cabecera">
        <span>MuscoLand · facilitador</span>
        <button type="button" class="panel-boton-texto panel-cerrar" aria-label="Cerrar panel">✕</button>
      </div>
      <div class="panel-reloj">Sesión 00:00</div>
      <div class="panel-acciones">
        <button type="button" class="panel-boton" data-accion="pausa">⏸ Pausa</button>
        <button type="button" class="panel-boton" data-accion="volver">⟵ Volver</button>
        <button type="button" class="panel-boton" data-accion="reiniciar">⟲ Reiniciar escena</button>
        <button type="button" class="panel-boton" data-accion="repetir">🔊 Repetir voz (R)</button>
        <button type="button" class="panel-boton" data-accion="prueba-max">🧪 Prueba Max</button>
        <button type="button" class="panel-boton" data-accion="consola-audios">🎙 Consola de audios</button>
      </div>
      <div class="panel-etapa">
        <div class="panel-fila">
          <span class="panel-etiqueta" data-campo="turno">Turno: —</span>
          <button type="button" class="panel-boton-mini" data-accion="turno-anterior" aria-label="Turno anterior">‹</button>
          <button type="button" class="panel-boton-mini" data-accion="turno-siguiente" aria-label="Turno siguiente">›</button>
        </div>
        <div class="panel-fila">
          <span class="panel-etiqueta" data-campo="vista">Vista: —</span>
          <button type="button" class="panel-boton-mini" data-accion="vista" aria-label="Cambiar vista">⟳ V</button>
        </div>
      </div>
      <div class="panel-volumenes">
        <label>Voz
          <input type="range" min="0" max="1" step="0.05" data-canal="voz" value="${audioManager.volumenes.voz}" />
        </label>
        <label>Música
          <input type="range" min="0" max="1" step="0.05" data-canal="musica" value="${audioManager.volumenes.musica}" />
        </label>
        <label>Efectos
          <input type="range" min="0" max="1" step="0.05" data-canal="efectos" value="${audioManager.volumenes.efectos}" />
        </label>
        <button type="button" class="panel-boton" data-accion="silenciar">Silenciar</button>
      </div>
    `;

    document.body.appendChild(panel);
    this.panel = panel;

    panel.querySelector('.panel-cerrar').addEventListener('click', () => this.ocultar());
    panel.querySelector('[data-accion="pausa"]').addEventListener('click', (evento) => {
      this.flujo.alternarPausa();
      evento.currentTarget.textContent = this.flujo.pausado ? '▶ Reanudar' : '⏸ Pausa';
    });
    panel.querySelector('[data-accion="volver"]').addEventListener('click', () => this.flujo.retroceder());
    panel.querySelector('[data-accion="reiniciar"]').addEventListener('click', () => this.flujo.reiniciarEtapa());
    panel.querySelector('[data-accion="repetir"]').addEventListener('click', () => audioManager.repetirUltima());
    // Banco de pruebas del Max ilustrado (rama arte-animado): no es una
    // etapa de game.json, se llega aquí igual que al banco de pruebas del
    // Max procedural desde el chequeo previo (SceneFlow.irA con un id fuera
    // de la lista de etapas).
    panel.querySelector('[data-accion="prueba-max"]').addEventListener('click', () => {
      this.flujo.irA('pruebaMax', 'salto');
      this.ocultar();
    });
    // Consola de audios (hallazgo 1 del segundo encargo): un solo panel
    // para toda la sesión, se crea la primera vez que se pide.
    panel.querySelector('[data-accion="consola-audios"]').addEventListener('click', () => {
      if (!this.consolaAudios) this.consolaAudios = new ConsolaAudios();
      this.consolaAudios.mostrar();
    });

    // Turno y vista (ARQUITECTURA.md §5.4). Se delegan en la escena activa
    // por `accionFacilitador`: el panel no sabe nada de zonas ni de nombres.
    panel.querySelector('[data-accion="turno-anterior"]').addEventListener('click', () => this._enEscena('turnoAnterior'));
    panel.querySelector('[data-accion="turno-siguiente"]').addEventListener('click', () => this._enEscena('turnoSiguiente'));
    panel.querySelector('[data-accion="vista"]').addEventListener('click', () => this._enEscena('vista'));

    panel.querySelector('[data-accion="silenciar"]').addEventListener('click', (evento) => {
      const silenciado = !audioManager.silenciado;
      audioManager.silenciarTodo(silenciado);
      evento.currentTarget.textContent = silenciado ? 'Activar sonido' : 'Silenciar';
    });

    panel.querySelectorAll('input[type="range"][data-canal]').forEach((control) => {
      control.addEventListener('input', (evento) => {
        audioManager.setVolumen(evento.target.dataset.canal, Number(evento.target.value));
      });
    });
  }

  // Botón discreto al 25 % de opacidad: una pulsación sostenida de 600 ms
  // evita que un niño que toque la esquina por curiosidad abra el panel
  // (§1.5, §5.4).
  _crearBotonDiscreto() {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'panel-boton-discreto';
    boton.setAttribute('aria-label', 'Abrir panel del facilitador');
    boton.innerHTML = '<span class="anillo"></span>';
    document.body.appendChild(boton);
    this.botonDiscreto = boton;

    let temporizador = null;
    const cancelar = () => {
      if (temporizador) clearTimeout(temporizador);
      temporizador = null;
      boton.classList.remove('sosteniendo');
    };
    const iniciar = () => {
      cancelar();
      boton.classList.add('sosteniendo');
      temporizador = setTimeout(() => {
        cancelar();
        this.alternar();
      }, SOSTENER_MS);
    };

    boton.addEventListener('pointerdown', iniciar);
    boton.addEventListener('pointerup', cancelar);
    boton.addEventListener('pointerleave', cancelar);
    boton.addEventListener('pointercancel', cancelar);
  }

  _actualizarReloj() {
    const segundosTotales = Math.floor((performance.now() - this.inicioSesionMs) / 1000);
    const minutos = String(Math.floor(segundosTotales / 60)).padStart(2, '0');
    const segundos = String(segundosTotales % 60).padStart(2, '0');
    this.panel.querySelector('.panel-reloj').textContent = `Sesión ${minutos}:${segundos}`;
  }
}
