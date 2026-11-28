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

  // Hace correr el juego durante `ms` de tiempo REAL, pero a mano.
  //
  // Existe porque Chrome estrangula requestAnimationFrame cuando su ventana
  // queda tapada por otra: el juego baja a 1 fps y una animación de 800 ms
  // tarda casi un minuto, lo que hace imposible verificar nada desde la
  // consola. Los temporizadores de setTimeout no sufren ese recorte, así
  // que aquí se usa uno para llamar al bucle de Phaser.
  //
  // Los pasos llevan la marca de tiempo REAL, no una inventada. Una versión
  // anterior adelantaba el reloj más rápido que el mundo, y al soltarlo
  // otra vez el reloj de la escena retrocedía: los `delayedCall` quedaban
  // en el futuro y no disparaban nunca. Es decir, medía mal justo lo que
  // venía a comprobar.
  //
  //   await __avanzar(800)
  window.__avanzar = async (ms, { pasoMs = 4 } = {}) => {
    const bucle = juego.loop;
    const estabaCorriendo = bucle.running;
    if (estabaCorriendo) bucle.sleep();

    const fin = performance.now() + ms;
    let fotogramas = 0;
    while (performance.now() < fin) {
      bucle.step(performance.now());
      fotogramas += 1;
      await new Promise((r) => setTimeout(r, pasoMs));
    }

    if (estabaCorriendo) bucle.wake();
    return fotogramas;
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
