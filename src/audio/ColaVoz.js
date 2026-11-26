// Cola de voz FIFO de una sola fuente (ARQUITECTURA.md §3.2, decisión D7).
// Funciones puras sobre un array plano: AudioManager es quien posee la cola,
// esto solo aplica las reglas de encolado para que queden en un solo lugar.
export const LIMITE_COLA = 3;

// 1. Una sola fuente activa; aquí solo se decide el ORDEN de la cola, nunca
//    se reproducen dos a la vez (eso lo garantiza AudioManager).
// 2. prioridad 'alta' entra al frente, sin interrumpir lo que ya suena.
// 3. Las reacciones se reemplazan, no se acumulan.
// 4. Tope de 3: se descartan reacciones primero; si no hay ninguna, se
//    recorta la entrada más reciente para no perder instrucciones viejas.
export function encolar(cola, entrada) {
  if (entrada.categoria === 'reaccion') {
    const indice = cola.findIndex((pendiente) => pendiente.categoria === 'reaccion');
    if (indice !== -1) {
      cola[indice] = entrada;
      return cola;
    }
  }

  if (entrada.prioridad === 'alta') {
    cola.unshift(entrada);
  } else {
    cola.push(entrada);
  }

  while (cola.length > LIMITE_COLA) {
    const indiceReaccion = cola.map((e) => e.categoria).lastIndexOf('reaccion');
    if (indiceReaccion !== -1) {
      cola.splice(indiceReaccion, 1);
    } else {
      cola.pop();
    }
  }

  return cola;
}
