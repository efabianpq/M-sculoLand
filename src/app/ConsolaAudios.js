import { GUION } from '../data/guion.js';
import manifiesto from '../../docs/asset-manifest.json';
import audioManager from '../audio/AudioManager.js';
import * as reemplazos from '../audio/AudioOverrides.js';

// Consola de administración de audios (hallazgo 1 del segundo encargo):
// «tener una consola de administración de los audios, donde esté cada
// audio, con su respectivo texto y que yo pueda cargar mi propio mp3 para
// reemplazarlo por uno personalizado y así yo controlar los diálogos de
// todo el juego».
//
// Vive fuera del lienzo de Phaser (DOM), igual criterio que PanelFacilitador
// y PanelDiplomas: es una lista larga con texto y archivos, no algo que
// tenga que compartir coordenadas con Max. Un solo panel para toda la
// sesión, igual que PanelFacilitador (ARQUITECTURA.md §5.4).
//
// Guarda los reemplazos en el navegador (IndexedDB, vía AudioOverrides.js):
// nunca sale nada a internet (CLAUDE.md: «prohibido... cualquier recurso de
// internet en ejecución»).

// Recorre GUION entero (es un árbol de secciones -> ... -> listas de
// {id, texto}) y junta todas las frases que encuentre, sin tener que saber
// de antemano cuántos niveles tiene cada sección.
function recolectarFrases(nodo, fuera) {
  if (Array.isArray(nodo)) {
    for (const item of nodo) {
      if (item && typeof item.id === 'string' && typeof item.texto === 'string') fuera.push(item);
    }
    return;
  }
  if (nodo && typeof nodo === 'object') {
    for (const valor of Object.values(nodo)) recolectarFrases(valor, fuera);
  }
}

const ETIQUETA_SECCION = {
  intro: 'Video del colegio',
  dialogo: 'Max perdió sus músculos',
  muscle: 'Zonas musculares',
  movement: 'Circuito de movimiento',
  nutrition: 'Alimentación',
  hydration: 'Hidratación',
  sleep: 'Descanso',
  finale: 'Celebración final'
};

function listaDeSecciones() {
  const secciones = [];
  for (const [clave, nodo] of Object.entries(GUION)) {
    const frases = [];
    recolectarFrases(nodo, frases);
    if (!frases.length) continue;
    // Un id de frase no se repite dentro de GUION (lo comprueba
    // npm run datos:validar), pero la misma frase puede aparecer bajo dos
    // ramas (p. ej. frasesDeZona reutiliza `zonas`) — de ahí el Map por id.
    const porId = new Map(frases.map((f) => [f.id, f]));
    secciones.push({
      titulo: ETIQUETA_SECCION[clave] || clave,
      items: [...porId.values()].map((f) => ({ id: f.id, texto: f.texto, tipo: 'voz' }))
    });
  }

  const musica = manifiesto.assets.filter((a) => a.tipo === 'musica');
  if (musica.length) {
    secciones.push({
      titulo: 'Música de fondo',
      items: musica.map((a) => ({ id: a.id, texto: a.id.replace(/^mus_/, ''), tipo: 'musica' }))
    });
  }

  const sfx = manifiesto.assets.filter((a) => a.tipo === 'sfx');
  if (sfx.length) {
    secciones.push({
      titulo: 'Efectos de sonido',
      items: sfx.map((a) => ({ id: a.id, texto: a.id.replace(/^sfx_/, ''), tipo: 'sfx' }))
    });
  }

  return secciones;
}

function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export default class ConsolaAudios {
  constructor() {
    this.visible = false;
    this.secciones = listaDeSecciones();
    this._crearPanel();
  }

  alternar() {
    this.visible ? this.ocultar() : this.mostrar();
  }

  mostrar() {
    this.visible = true;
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
    panel.className = 'panel-audios';
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('inert', '');

    const filas = this.secciones
      .map(
        (seccion) => `
        <div class="panel-audios-seccion">
          <h3>${escapar(seccion.titulo)}</h3>
          ${seccion.items.map((item) => this._filaHtml(item)).join('')}
        </div>
      `
      )
      .join('');

    panel.innerHTML = `
      <div class="panel-audios-cabecera">
        <span>🎙 Consola de audios</span>
        <input type="search" class="panel-audios-buscar" placeholder="Buscar por texto o id..." />
        <button type="button" class="panel-boton-texto" data-accion="cerrar-audios" aria-label="Cerrar consola de audios">✕</button>
      </div>
      <p class="panel-audios-ayuda">
        Cada fila es un audio del juego. «▶» lo reproduce tal como está ahora.
        «📁 Reemplazar» sube tu propio MP3 (se guarda en este navegador,
        nunca sale a internet). «↺» borra tu reemplazo y vuelve al original.
      </p>
      <div class="panel-audios-lista">${filas}</div>
    `;

    document.body.appendChild(panel);
    this.panel = panel;
    this.lista = panel.querySelector('.panel-audios-lista');

    panel.querySelector('[data-accion="cerrar-audios"]').addEventListener('click', () => this.ocultar());

    panel.querySelector('.panel-audios-buscar').addEventListener('input', (evento) => {
      this._filtrar(evento.target.value.trim().toLowerCase());
    });

    // Delegación: 143+ frases no necesitan 143+ listeners propios.
    this.lista.addEventListener('click', (evento) => this._alClicEnLista(evento));
    this.lista.addEventListener('change', (evento) => this._alCambiarArchivo(evento));
  }

  _filaHtml({ id, texto, tipo }) {
    const tieneReemplazo = reemplazos.tieneReemplazo(id);
    return `
      <div class="fila-audio" data-id="${escapar(id)}" data-tipo="${tipo}">
        <div class="fila-audio-texto">
          <strong>${escapar(id)}</strong>
          <span>${escapar(texto)}</span>
        </div>
        <span class="fila-audio-estado" data-campo="estado">${tieneReemplazo ? '🟢 Personalizado' : '⚪ Original'}</span>
        <button type="button" class="panel-boton-mini" data-accion="previsualizar" aria-label="Reproducir ${escapar(id)}">▶</button>
        <label class="panel-boton-mini panel-boton-archivo" title="Reemplazar audio">
          📁<input type="file" accept="audio/*" hidden />
        </label>
        <button type="button" class="panel-boton-mini" data-accion="restaurar" aria-label="Restaurar original" ${
          tieneReemplazo ? '' : 'disabled'
        }>↺</button>
      </div>
    `;
  }

  _filtrar(texto) {
    this.lista.querySelectorAll('.fila-audio').forEach((fila) => {
      const coincide =
        !texto ||
        fila.dataset.id.toLowerCase().includes(texto) ||
        fila.querySelector('.fila-audio-texto span').textContent.toLowerCase().includes(texto);
      fila.classList.toggle('oculta', !coincide);
    });
    this.lista.querySelectorAll('.panel-audios-seccion').forEach((seccion) => {
      const quedaAlguna = [...seccion.querySelectorAll('.fila-audio')].some((f) => !f.classList.contains('oculta'));
      seccion.classList.toggle('oculta', !quedaAlguna);
    });
  }

  _alClicEnLista(evento) {
    const fila = evento.target.closest('.fila-audio');
    if (!fila) return;
    const { id, tipo } = fila.dataset;

    if (evento.target.closest('[data-accion="previsualizar"]')) {
      this._previsualizar(id, tipo, fila);
      return;
    }
    if (evento.target.closest('[data-accion="restaurar"]')) {
      this._restaurar(id, fila);
    }
  }

  async _alCambiarArchivo(evento) {
    const entrada = evento.target;
    if (entrada.type !== 'file' || !entrada.files?.length) return;
    const fila = entrada.closest('.fila-audio');
    const { id } = fila.dataset;
    const archivo = entrada.files[0];

    await reemplazos.establecer(id, archivo);
    audioManager.invalidar(id);
    fila.querySelector('[data-campo="estado"]').textContent = '🟢 Personalizado';
    fila.querySelector('[data-accion="restaurar"]').removeAttribute('disabled');
    entrada.value = '';
  }

  async _restaurar(id, fila) {
    await reemplazos.quitar(id);
    audioManager.invalidar(id);
    fila.querySelector('[data-campo="estado"]').textContent = '⚪ Original';
    fila.querySelector('[data-accion="restaurar"]').setAttribute('disabled', '');
  }

  _previsualizar(id, tipo, fila) {
    const texto = fila.querySelector('.fila-audio-texto span').textContent;
    if (tipo === 'musica') {
      audioManager.musica(id, { crossfadeMs: 200 });
      return;
    }
    if (tipo === 'sfx') {
      audioManager.efecto(id);
      return;
    }
    audioManager.detenerVoz();
    audioManager.decir(id, { categoria: 'instruccion', texto });
  }
}
