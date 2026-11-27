import audioManager from '../audio/AudioManager.js';

// Único listener de teclado del proyecto (ARQUITECTURA.md, decisión D9 y
// §5.5): se instala una sola vez en `window` y enruta a SceneFlow, a
// AudioManager o al panel. Ninguna escena debe escuchar `keydown` por su
// cuenta (regla 4 del contrato de escenas).
//
// Lo que no resuelve aquí se le pide a la escena activa por
// `accionFacilitador(accion)`, que devuelve `true` si la entendió. Así la
// tecla `V` gira a Max en `muscle` y no hace nada en las demás etapas, sin
// que este archivo tenga que saber qué escena está en pantalla.
let instalado = false;

// Teclas que delegan en la escena activa. El valor es la acción del
// contrato de escena (§1.2).
const ACCIONES_DE_ESCENA = {
  KeyD: 'depuracion',
  KeyV: 'vista',
  // Solo el circuito de movimiento las entiende (§5.5: las teclas de escena
  // no hacen nada en las etapas que no las declaran). `E` extiende el reto
  // en curso y `A` acelera el reloj del circuito, que es una herramienta de
  // prueba y únicamente funciona con el modo técnico encendido.
  KeyE: 'extender',
  KeyA: 'acelerar'
};

export function instalarAtajos({ flujo, panel }) {
  if (instalado) return;
  instalado = true;

  const enEscena = (accion) => flujo.escenaActual()?.accionFacilitador?.(accion) === true;

  window.addEventListener('keydown', (evento) => {
    // Los atajos se ignoran con el foco en un campo de texto (§5.5); el
    // panel tiene deslizadores de volumen, así que la regla es real.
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
      // Turno siguiente / anterior (§5.5). Mueve la ficha sin tocar el
      // progreso: sirve cuando un niño no quiere pasar o cuando faltan dos.
      case 'KeyT':
        if (enEscena(evento.shiftKey ? 'turnoAnterior' : 'turnoSiguiente')) {
          panel.refrescar?.();
          evento.preventDefault();
        }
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
        if (ACCIONES_DE_ESCENA[evento.code] && enEscena(ACCIONES_DE_ESCENA[evento.code])) {
          panel.refrescar?.();
          evento.preventDefault();
        }
        break;
    }
  });
}
