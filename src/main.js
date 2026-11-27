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
}
