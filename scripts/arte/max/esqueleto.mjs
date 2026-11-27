// Puente entre el generador de arte y el rig del personaje.
//
// El esqueleto NO vive aquí: vive en src/data/maxRig.js, junto al resto de
// los datos del juego, porque lo comparten el dibujo (este script) y el
// personaje vivo en Phaser. Así es imposible que el PNG y el rig articulado
// se desincronicen: hay un solo juego de articulaciones.
export {
  ALTURAS,
  ARTICULACIONES,
  CABEZA,
  EJE,
  ESTADOS,
  EXPRESIONES,
  GROSORES,
  LADOS,
  LATERAL,
  NODOS,
  NODOS_POR_ID,
  PIEZAS,
  PIEZAS_POR_ID,
  SUELO,
  VISTAS,
  arbolOrdenado,
  articulacion,
  enDerechaDePantalla,
  espejo,
  nodoDeZona,
  nombreFotograma,
  nombreFotogramaExpresion,
  pivoteDeNodo,
  signo
} from '../../../src/data/maxRig.js';
