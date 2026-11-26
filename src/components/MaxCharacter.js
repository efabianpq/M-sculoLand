import { LIENZO, aLocal, tamanoEnPantalla } from '../app/Lienzo.js';
import { rutaDeAsset } from '../app/Manifiesto.js';

const CUERPOS = {
  frontal: 'max_frontal_delgado',
  posterior: 'max_posterior_delgado'
};

// Max y el lienzo común que comparte con los overlays (ARQUITECTURA.md §4.1,
// decisión D1).
//
// La clave está en el contenedor `lienzo`: se coloca en el pivote (la línea
// de suelo) y se escala una sola vez. Los hijos se posicionan en coordenadas
// del lienzo de 1536 × 2048, así que el cuerpo y los 16 overlays comparten
// lienzo, escala, pivote y sistema de coordenadas sin que nadie tenga que
// ajustar nada. Si el PNG está bien, en pantalla está bien.
export default class MaxCharacter {
  static precargar(escena, { vista = 'frontal' } = {}) {
    const clave = CUERPOS[vista];
    escena.load.image(clave, rutaDeAsset(clave));
  }

  constructor(escena, { origen, escala, vista = 'frontal' }) {
    this.escena = escena;
    this.origen = origen;
    this.escala = escala;
    this.vista = vista;

    this.lienzo = escena.add.container(origen.x, origen.y).setScale(escala);

    const [x, y] = aLocal([0, 0]);
    this.cuerpo = escena.add.image(x, y, CUERPOS[vista]).setOrigin(0, 0);

    // Capa propia para los overlays: así quedan siempre por encima del
    // cuerpo, sin depender del orden en que la escena los cree.
    this.capaOverlays = escena.add.container(0, 0);

    this.lienzo.add([this.cuerpo, this.capaOverlays]);
  }

  // Contenedor al que se añaden los MuscleOverlay.
  get contenedorOverlays() {
    return this.capaOverlays;
  }

  // Caja que ocupa el lienzo en pantalla; la usa el modo de depuración.
  get cajaEnPantalla() {
    const { ancho, alto } = tamanoEnPantalla(this.escala);
    const [x, y] = aLocal([0, 0]);
    return {
      x: this.origen.x + x * this.escala,
      y: this.origen.y + y * this.escala,
      ancho,
      alto
    };
  }

  get tamanoLienzo() {
    return { ancho: LIENZO.ancho, alto: LIENZO.alto };
  }

  destruir() {
    this.lienzo.destroy();
  }
}
