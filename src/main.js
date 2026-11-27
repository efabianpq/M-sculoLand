import { iniciar } from './app/AppController.js';

const juego = iniciar();

// Gancho de depuración local, solo en npm run dev (Vite elimina esta rama
// en npm run build): permite probar AudioManager desde la consola sin
// depender del timing de clics reales.
if (import.meta.env.DEV) {
  import('./audio/AudioManager.js').then(({ default: audioManager }) => {
    window.__muscoland_audio = audioManager;
  });
  // Gancho de pruebas: `scripts/pruebas/README` y las pruebas O/P/T de
  // docs/test-plan.md recorren la escena muscular desde la consola con
  // `__muscoland.escena()`, sin tener que acertarle a un botón con el ratón.
  window.__muscoland = {
    juego,
    escena: (clave = 'muscle') => juego.scene.getScene(clave),
    activa: () => juego.scene.getScenes(true)[0]
  };

  // Puente con scripts/capturas.mjs: la página manda el PNG del lienzo al
  // receptor local, que lo escribe en docs/capturas-arte/. Se usa el
  // snapshot del renderizador y no canvas.toDataURL porque con WebGL el
  // búfer de dibujo ya está vaciado cuando toDataURL llega (saldría negro).
  window.__capturar = (nombre, { puerto = 5191 } = {}) =>
    new Promise((resolver, rechazar) => {
      juego.renderer.snapshot((imagen) => {
        if (!imagen?.src) {
          rechazar(new Error('el snapshot del renderizador vino vacío'));
          return;
        }
        fetch(`http://127.0.0.1:${puerto}/captura/${encodeURIComponent(nombre)}`, {
          method: 'POST',
          body: imagen.src
        })
          .then((respuesta) => (respuesta.ok ? resolver(nombre) : rechazar(new Error(`receptor: ${respuesta.status}`))))
          .catch(rechazar);
      });
    });
}
