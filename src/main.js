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

  // Avanza el reloj del juego a mano, en pasos de un fotograma a 60 fps.
  //
  // Existe porque Chrome estrangula requestAnimationFrame cuando su ventana
  // queda tapada por otra: el juego baja a 1 fps y una animación de 800 ms
  // tarda casi un minuto en terminar, lo que hace imposible verificar nada
  // desde la consola. Avanzando el bucle a mano, una captura sale siempre
  // en el mismo fotograma de la animación, esté la ventana delante o
  // detrás. Solo existe en npm run dev.
  //
  //   await __avanzar(800)   // 48 fotogramas de animación
  window.__avanzar = async (ms, { porLote = 12 } = {}) => {
    const PASO = 1000 / 60;
    const bucle = juego.loop;
    const pasos = Math.max(1, Math.round(ms / PASO));

    // Se para el requestAnimationFrame real mientras dura el avance. Si no,
    // los dos relojes se pisan: `TimeStep.step` calcula el delta contra
    // `lastTime`, así que un fotograma real intercalado deja los manuales
    // con delta 0 y no avanza nada.
    const estabaCorriendo = bucle.running;
    if (estabaCorriendo) bucle.sleep();

    let t = bucle.lastTime;
    for (let i = 0; i < pasos; i += 1) {
      t += PASO;
      bucle.step(t);
      // Se cede el hilo cada pocos fotogramas para que el render llegue a
      // pintar y para no bloquear la pestaña.
      if (i % porLote === porLote - 1) await new Promise((r) => setTimeout(r, 0));
    }

    if (estabaCorriendo) bucle.wake();
    return pasos;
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
