// Posiciones de IntroScene (ARQUITECTURA.md §1.1, fila 1; PLAN_CONSTRUCCION.md,
// tarea P9). Max musculoso (todavía no perdió nada: eso lo cuenta
// DialogueScene) entra caminando desde fuera de cuadro y se queda en el
// centro de la pantalla de 1920×1080 mientras se lee el video o, si falta,
// el plan B animado.
export const DISPOSICION = {
  max: {
    // Misma línea de suelo que usan las demás escenas (muscles.js), para que
    // Max no "flote" distinto si se compara una escena con otra.
    origenFuera: { x: -260, y: 1042 },
    origenCentro: { x: 960, y: 1042 },
    // Altura del personaje en pantalla (el lienzo del Max ilustrado mide
    // 1000 × 1250): 918 px es lo que medía el Max anterior a escala 0,45.
    alto: 918
  },
  texto: { x: 960, y: 140, tamano: 72 },
  dialogo: { x: 40, y: 700, ancho: 760, alto: 300 }
};

// Tiempo de la caminata del plan B (ms).
export const DURACION_CAMINATA_MS = 2200;

// Si el MP4 no avisa ni éxito ni error en este tiempo, se asume que no hay
// video (servidor caído, archivo enorme) y entra el plan B (§1.5, riesgo de
// quedarse esperando para siempre).
export const ESPERA_MAXIMA_VIDEO_MS = 4000;
