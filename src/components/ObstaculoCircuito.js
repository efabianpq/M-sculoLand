import { proyectarAvance } from '../app/Perspectiva.js';

// Un obstáculo del circuito frontal: sale del punto de fuga y se acerca a
// Max creciendo en perspectiva (ESPECIFICACION.md §6, mejora M9).
//
// Está dibujado por código, con las formas y los colores que declara
// `movementChallenges.js`, por la misma razón que el personaje (Ruta A del
// plan de construcción): son cinco siluetas simples, grandes y de borde
// marcado, y así no hay cinco PNG más que validar, ni memoria de textura, ni
// riesgo de que el día del evento falte un archivo.
//
// La pieza se dibuja UNA vez a tamaño de cerca y después solo se escala y se
// coloca: acercarse no vuelve a dibujar nada, así que la aproximación es
// suave a 60 FPS y no hay ni un cambio brusco de luminancia (CLAUDE.md:
// máximo 3 destellos por segundo).
//
// El origen local de la pieza es su punto de apoyo en el suelo (abajo y al
// centro), que es lo que permite colocarla con `Perspectiva.proyectar` sin
// corregir nada después.
//
// Su PROFUNDIDAD de dibujo no es fija, la decide la distancia: ver
// `AVANCE_DELANTE_DE_MAX`.

// Avance a partir del cual el obstáculo pasa a dibujarse DELANTE de Max.
//
// Es el hallazgo 6 del encargo: «los obstáculos no los está esquivando, las
// imágenes pasan por encima del personaje». Con una profundidad fija por
// delante, la valla se le dibuja encima del cuerpo aunque él salte, y no
// hay forma de que un niño vea que la ha librado.
//
// 0,97 y no 1: a avance 1 el obstáculo está exactamente en la línea de
// suelo de Max, así que el cambio tiene que haber ocurrido un pelo antes
// para que no se vea el salto de capa justo en el fotograma en que se
// cruzan.
const AVANCE_DELANTE_DE_MAX = 0.97;

export default class ObstaculoCircuito {
  constructor(escena, obstaculo, escenario, { profundidadLejos = -5, profundidadCerca = 20 } = {}) {
    this.escena = escena;
    this.obstaculo = obstaculo;
    this.escenario = escenario;
    this.profundidadLejos = profundidadLejos;
    this.profundidadCerca = profundidadCerca;
    // `avance` va de 0 (punto de fuga) a 1 (a los pies de Max); más de 1 es
    // el obstáculo pasando de largo (src/app/Perspectiva.js).
    this.avance = 0;

    this.contenedor = escena.add.container(escenario.fugaX, escenario.horizonteY);
    this.sombra = escena.add.graphics();
    this.pieza = escena.add.graphics();
    this.contenedor.add([this.sombra, this.pieza]);

    this.dibujarSombra();
    this.dibujar();
    this.colocar(0);
  }

  color(clave = 'color') {
    return Number.parseInt(String(this.obstaculo[clave] || '#ffffff').replace('#', ''), 16);
  }

  // Sombra de contacto: un óvalo bajo la pieza. Es lo que hace que el
  // obstáculo se lea apoyado en el suelo y no flotando en el aire.
  dibujarSombra() {
    const { anchoPx, elevacionPx = 0 } = this.obstaculo;
    if (elevacionPx > 0) return; // una barrera en alto no toca el suelo
    this.sombra.fillStyle(0x0b0e14, 0.3);
    this.sombra.fillEllipse(0, 0, anchoPx * 1.05, anchoPx * 0.22);
  }

  dibujar() {
    const { forma } = this.obstaculo;
    const dibujantes = {
      valla: () => this.dibujarValla(),
      conos: () => this.dibujarConos(),
      meta: () => this.dibujarMeta(),
      barrera: () => this.dibujarBarrera(),
      notas: () => this.dibujarNotas()
    };
    (dibujantes[forma] || dibujantes.valla)();
  }

  // Valla baja: lo que Max salta.
  dibujarValla() {
    const { anchoPx, altoPx } = this.obstaculo;
    const g = this.pieza;
    const poste = Math.max(16, anchoPx * 0.07);
    const mitad = anchoPx / 2;

    g.fillStyle(this.color('colorSecundario'), 1);
    g.fillRoundedRect(-mitad, -altoPx, poste, altoPx, poste / 2);
    g.fillRoundedRect(mitad - poste, -altoPx, poste, altoPx, poste / 2);

    g.fillStyle(this.color(), 1);
    g.fillRoundedRect(-mitad, -altoPx, anchoPx, altoPx * 0.34, 18);
    g.fillStyle(this.color('colorSecundario'), 1);
    g.fillRoundedRect(-mitad, -altoPx * 0.52, anchoPx, altoPx * 0.16, 12);
  }

  // Dos conos juntos en el centro del carril: Max los esquiva dando un paso
  // a un lado.
  //
  // Antes iban a ±1,5 anchos del centro, es decir uno a cada borde del
  // carril, con Max cómodamente en medio: no había nada que esquivar, y el
  // paso lateral lo metía justo contra uno de ellos. Centrados y juntos, el
  // paso lateral es lo que le libra (hallazgo 6).
  dibujarConos() {
    const { anchoPx, altoPx } = this.obstaculo;
    const g = this.pieza;
    const separacion = anchoPx * 0.44;

    for (const lado of [-1, 1]) {
      const cx = lado * separacion;
      g.fillStyle(this.color(), 1);
      g.fillTriangle(cx - anchoPx * 0.42, 0, cx + anchoPx * 0.42, 0, cx, -altoPx);
      g.fillStyle(this.color('colorSecundario'), 1);
      g.fillTriangle(
        cx - anchoPx * 0.26,
        -altoPx * 0.38,
        cx + anchoPx * 0.26,
        -altoPx * 0.38,
        cx,
        -altoPx * 0.62
      );
      g.fillStyle(this.color(), 1);
      g.fillRoundedRect(cx - anchoPx * 0.5, -anchoPx * 0.12, anchoPx, anchoPx * 0.12, 8);
    }
  }

  // Meta: la llegada a la que Max corre (ESPECIFICACION.md §6, «Max avanza
  // hacia la meta»).
  dibujarMeta() {
    const { anchoPx, altoPx } = this.obstaculo;
    const g = this.pieza;
    const poste = Math.max(18, anchoPx * 0.05);
    const mitad = anchoPx / 2;
    const banda = altoPx * 0.3;

    g.fillStyle(this.color(), 1);
    g.fillRoundedRect(-mitad, -altoPx, poste, altoPx, poste / 2);
    g.fillRoundedRect(mitad - poste, -altoPx, poste, altoPx, poste / 2);
    g.fillRoundedRect(-mitad, -altoPx, anchoPx, banda, 16);

    // Cuadros de meta: contraste alto, sin ser un parpadeo (son estáticos).
    const casillas = 8;
    const ancho = anchoPx / casillas;
    g.fillStyle(this.color('colorSecundario'), 1);
    for (let i = 0; i < casillas; i += 2) {
      g.fillRect(-mitad + i * ancho, -altoPx + banda * 0.22, ancho, banda * 0.56);
    }
  }

  // Barrera en alto: Max se agacha para pasar por debajo.
  dibujarBarrera() {
    const { anchoPx, altoPx } = this.obstaculo;
    const g = this.pieza;
    const mitad = anchoPx / 2;

    g.fillStyle(this.color(), 1);
    g.fillRoundedRect(-mitad, -altoPx, anchoPx, altoPx, altoPx / 2);
    g.fillStyle(this.color('colorSecundario'), 1);
    for (let i = 0; i < 5; i += 1) {
      g.fillRoundedRect(-mitad + 30 + i * (anchoPx - 60) / 5, -altoPx * 0.72, anchoPx * 0.08, altoPx * 0.44, 8);
    }
  }

  // Notas de música: el último reto no trae nada que esquivar, trae ritmo.
  dibujarNotas() {
    const { anchoPx, altoPx } = this.obstaculo;
    const g = this.pieza;
    const radio = anchoPx * 0.14;
    const notas = [
      { x: -anchoPx * 0.42, y: -altoPx * 0.18, clave: 'color' },
      { x: 0, y: -altoPx * 0.62, clave: 'colorSecundario' },
      { x: anchoPx * 0.44, y: -altoPx * 0.3, clave: 'color' }
    ];

    for (const nota of notas) {
      g.fillStyle(this.color(nota.clave), 1);
      g.fillEllipse(nota.x, nota.y, radio * 2.2, radio * 1.7);
      g.fillRoundedRect(nota.x + radio * 0.8, nota.y - radio * 3.4, radio * 0.46, radio * 3.4, radio * 0.23);
      g.fillRoundedRect(nota.x + radio * 0.8, nota.y - radio * 3.4, radio * 1.5, radio * 0.5, radio * 0.25);
    }
  }

  // --- Colocación -----------------------------------------------------------

  colocar(avance) {
    this.avance = avance;
    const punto = proyectarAvance(avance, this.escenario, {
      elevacionPx: this.obstaculo.elevacionPx || 0
    });
    this.contenedor.setPosition(punto.x, punto.y);
    this.contenedor.setScale(punto.escala);
    // La profundidad la decide la distancia, no una constante: detrás de
    // Max mientras se acerca, delante solo cuando ya lo ha rebasado.
    this.contenedor.setDepth(
      avance < AVANCE_DELANTE_DE_MAX ? this.profundidadLejos : this.profundidadCerca
    );
    return this;
  }

  // Acercarse: un solo tween lineal del avance. Como lo que se interpola es
  // el tamaño aparente (src/app/Perspectiva.js), el obstáculo crece y baja a
  // paso constante, sin acelerones ni frenazos que nadie ha pedido.
  acercar({ hasta, duracionMs, alTerminar = null }) {
    this.cancelar();
    const estado = { avance: this.avance };
    this.tween = this.escena.tweens.add({
      targets: estado,
      avance: hasta,
      duration: Math.max(1, duracionMs),
      ease: 'Linear',
      onUpdate: () => this.colocar(estado.avance),
      onComplete: () => {
        this.tween = null;
        alTerminar?.();
      }
    });
    return this;
  }

  // Salida: el obstáculo pasa de largo hacia la cámara y se desvanece por el
  // camino, en vez de taparle la pantalla a quince niños.
  salir({ hasta, duracionMs, alTerminar = null }) {
    this.cancelar();
    const estado = { avance: this.avance };
    this.escena.tweens.add({
      targets: this.contenedor,
      alpha: 0,
      duration: Math.max(1, duracionMs),
      ease: 'Sine.easeIn'
    });
    this.tween = this.escena.tweens.add({
      targets: estado,
      avance: hasta,
      duration: Math.max(1, duracionMs),
      ease: 'Sine.easeIn',
      onUpdate: () => this.colocar(estado.avance),
      onComplete: () => {
        this.tween = null;
        alTerminar?.();
      }
    });
    return this;
  }

  cancelar() {
    this.tween?.remove();
    this.tween = null;
    this.escena.tweens.killTweensOf(this.contenedor);
    return this;
  }

  destruir() {
    this.cancelar();
    this.contenedor.destroy();
  }
}
