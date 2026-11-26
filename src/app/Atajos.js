import audioManager from '../audio/AudioManager.js';

// Único listener de teclado del proyecto (ARQUITECTURA.md, decisión D9 y
// §5.5): se instala una sola vez en `window` y enruta a SceneFlow, a
// AudioManager o al panel. Ninguna escena debe escuchar `keydown` por su
// cuenta (regla 4 del contrato de escenas).
let instalado = false;

export function instalarAtajos({ flujo, panel }) {
  if (instalado) return;
  instalado = true;

  window.addEventListener('keydown', (evento) => {
    // Los atajos se ignoran con el foco en un campo de texto (§5.5); el
    // panel no tiene ninguno hoy, pero la regla se deja escrita por si
    // llega uno en el futuro.
    const foco = document.activeElement;
    if (foco && (foco.tagName === 'INPUT' || foco.tagName === 'TEXTAREA')) {
      if (evento.code !== 'KeyF' && evento.code !== 'Escape') return;
    }

    switch (evento.code) {
      case 'KeyF':
        panel.alternar();
        evento.preventDefault();
        break;
      case 'Space':
        flujo.avanzar();
        evento.preventDefault();
        break;
      case 'KeyR':
        audioManager.repetirUltima();
        evento.preventDefault();
        break;
      case 'KeyP':
        flujo.alternarPausa();
        evento.preventDefault();
        break;
      case 'ArrowLeft':
        flujo.retroceder();
        evento.preventDefault();
        break;
      case 'ArrowRight':
        flujo.saltar();
        evento.preventDefault();
        break;
      default:
        break;
    }
  });
}
