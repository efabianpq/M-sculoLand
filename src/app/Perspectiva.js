// Perspectiva frontal del circuito de movimiento (ESPECIFICACION.md §6:
// «los obstáculos se presentan frente a él»; mejora M9: «se acercan en
// perspectiva»).
//
// Es la única función que convierte profundidad en pantalla, igual que
// `Lienzo.aPantalla` es la única que convierte el lienzo común (decisión
// D8): la escena no calcula ni una posición a mano.
//
// El modelo, en una idea: un carril que va del punto de fuga a los pies de
// Max. El avance se mide de 0 a 1 y lo que se interpola es el TAMAÑO
// APARENTE, no la distancia:
//
//     avance 0 -> escala `escalaLejos` (8 %), en el punto de fuga
//     avance 1 -> escala 1 (tamaño natural), en la línea de suelo
//
//     escala(p) = escalaLejos + (1 − escalaLejos) · p
//     x(p)      = fugaX + carril(p) · escala(p)
//     y(p)      = horizonteY + (sueloY − horizonteY) · escala(p)
//
// Interpolar el tamaño aparente y no la distancia es una decisión de ritmo,
// y es la diferencia entre que se vea bien y que no: con la distancia
// interpolada linealmente, un obstáculo se queda dieciocho segundos como un
// punto en el horizonte y aparece de golpe en los dos últimos. Así, en
// cambio, crece y baja a paso constante, que es lo que un niño de 4 años
// puede seguir con la mirada y anticipar.
//
// El carril también se interpola, de `carrilLejosPx` a `carrilCercaPx`: por
// eso el punto de fuga puede estar a un lado (y no detrás del cuerpo de Max,
// donde todo lo lejano quedaría tapado por él) y el obstáculo sigue llegando
// exactamente a sus pies.
//
// Avances mayores que 1 son válidos: es el obstáculo pasando de largo hacia
// la cámara. No importa Phaser: se puede probar en Node (`npm run pruebas`).

function escalaDeAvance(p, { escalaLejos }) {
  return escalaLejos + (1 - escalaLejos) * p;
}

// Punto de la pista a un avance dado. `desvioPx` separa del centro del
// carril (medido a tamaño natural) y `elevacionPx` levanta del suelo.
export function proyectarAvance(p, escenario, { desvioPx = 0, elevacionPx = 0 } = {}) {
  const { fugaX, horizonteY, sueloY, carrilLejosPx, carrilCercaPx } = escenario;
  const escala = escalaDeAvance(p, escenario);
  const carril = carrilLejosPx + (carrilCercaPx - carrilLejosPx) * p + desvioPx;
  return {
    x: fugaX + carril * escala,
    y: horizonteY + (sueloY - horizonteY) * escala - elevacionPx * escala,
    escala
  };
}

// Las líneas de la pista, de la más a la izquierda a la más a la derecha:
// pares [punto de fuga, borde inferior de la pantalla] listos para dibujar.
// Son las que hacen que la profundidad se vea aunque nada se mueva.
//
// Se prolongan hasta `limiteY` (el borde de la pantalla) y no hasta la línea
// de suelo: si pararan a los pies de Max se vería dónde «acaba» el mundo.
export function lineasDePista(escenario) {
  const { lineas, anchoPistaPx, fugaX, horizonteY, sueloY, limiteY } = escenario;
  const prolongacion = (limiteY - horizonteY) / (sueloY - horizonteY);
  const salida = [];
  for (let i = 0; i < lineas; i += 1) {
    const t = lineas === 1 ? 0.5 : i / (lineas - 1);
    const cerca = proyectarAvance(1, escenario, { desvioPx: (t - 0.5) * anchoPistaPx });
    salida.push({
      desde: { x: fugaX, y: horizonteY },
      hasta: {
        x: fugaX + (cerca.x - fugaX) * prolongacion,
        y: limiteY
      }
    });
  }
  return salida;
}
