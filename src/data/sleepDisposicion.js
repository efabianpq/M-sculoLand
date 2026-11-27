// Datos de SleepScene (ESPECIFICACION.md §7.3; PLAN_CONSTRUCCION.md,
// tarea P12). Todo dirigido por datos (CLAUDE.md): la cama y la luna se
// dibujan con Phaser (no hay asset propio todavía, igual que la mesa de
// NutritionScene), pero ninguna posición vive en la escena.
export const DISPOSICION = {
  // El clip "dormir" (maxAnimations.js) gira la cadera -82° y la desplaza
  // 150×640 px de lienzo: Max termina recostado bastante más abajo y a la
  // derecha de donde empezó de pie. El origen queda arriba a propósito
  // (nunca de pie "en el suelo" como en las demás escenas) para que, ya
  // acostado, el cuerpo entero quepa en los 1080 px de alto sin cortarse.
  max: { origen: { x: 760, y: 640 }, escala: 0.32 },
  dialogo: { x: 40, y: 140, ancho: 620, alto: 220 },
  // Zona táctil de la cama: un rectángulo bien por encima del mínimo de
  // 120 px (CLAUDE.md), colocado donde termina Max acostado.
  cama: { x: 660, y: 760, ancho: 460, alto: 230 },
  luna: { x: 1700, y: 170, radio: 70 },
  reinicio: { x: 1856, y: 1012, lado: 72, sostenerMs: 2000 },
  volver: { x: 1760, y: 1012, lado: 72, sostenerMs: 600 },
  depuracion: { paso: 128, info: { x: 48, y: 430 } }
};

// Duraciones del gesto (ms): atenuar la luz, el tiempo dormido y despertar.
// Nada usa setTimeout: todo pasa por this.time (regla 3 del contrato).
export const TIEMPOS = {
  atenuarMs: 1200,
  dormidoMs: 2600,
  despertarMs: 900
};
