import { iniciar } from './app/AppController.js';

iniciar();

// Gancho de depuración local, solo en npm run dev (Vite elimina esta rama
// en npm run build): permite probar AudioManager desde la consola sin
// depender del timing de clics reales.
if (import.meta.env.DEV) {
  import('./audio/AudioManager.js').then(({ default: audioManager }) => {
    window.__muscoland_audio = audioManager;
  });
}
