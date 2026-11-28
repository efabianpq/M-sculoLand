import { LIENZO_MAX } from '../data/maxAnimaciones.js';
import ZONAS from '../config/zonasSeguras.json' with { type: 'json' };

// Zonas seguras de la pantalla de diseño (src/config/zonasSeguras.json).
//
// Para qué: el Max ilustrado ocupa bastante más ancho que el personaje
// anterior, y "¿cabe el globo al lado de Max?" dejó de ser una pregunta que
// se pueda contestar mirando. Aquí viven la caja que ocupa Max en pantalla
// y las comprobaciones de solape, y las usa `npm run datos:validar` para
// revisar las ocho etapas de una vez en vez de abrir el juego y mirar.
//
// Todas las medidas están en píxeles de diseño (1920 × 1080). El escalado
// FIT de Phaser las lleva a la pantalla real sin deformar, así que un
// solape aquí es un solape allí.
export const { pantalla, margen, separacionMinima, bandas, mitades } = ZONAS;

// Lo que ocupa Max en pantalla, a partir de cómo lo declara la escena.
//
// `origen` es su línea de suelo y `alto` la altura del personaje: la caja
// sube desde el suelo y se centra en el origen. El ancho sale de la
// proporción medida del arte (504 px de ancho por 940 de alto declarados en
// el manifiesto del atlas), no de una estimación.
export function cajaDeMax({ origen, alto }) {
  const ancho = alto * (LIENZO_MAX.anchoPersonaje / LIENZO_MAX.alturaPersonaje);
  return {
    x: origen.x - ancho / 2,
    y: origen.y - alto,
    ancho,
    alto
  };
}

export function caja({ x, y, ancho, alto }) {
  return { x, y, ancho, alto };
}

export function solapan(a, b, holgura = 0) {
  return (
    a.x < b.x + b.ancho + holgura &&
    b.x < a.x + a.ancho + holgura &&
    a.y < b.y + b.alto + holgura &&
    b.y < a.y + a.alto + holgura
  );
}

// Cuánto se sale una caja de la pantalla por cada lado (0 si cabe).
export function desbordes(c, margenPx = margen) {
  return {
    izquierda: Math.max(0, margenPx - c.x),
    arriba: Math.max(0, margenPx - c.y),
    derecha: Math.max(0, c.x + c.ancho - (pantalla.ancho - margenPx)),
    abajo: Math.max(0, c.y + c.alto - (pantalla.alto - margenPx))
  };
}

export function cabeEnPantalla(c, margenPx = margen) {
  const d = desbordes(c, margenPx);
  return d.izquierda === 0 && d.arriba === 0 && d.derecha === 0 && d.abajo === 0;
}

export function describir(c) {
  return `[${Math.round(c.x)}, ${Math.round(c.y)}, ${Math.round(c.ancho)}x${Math.round(c.alto)}]`;
}
