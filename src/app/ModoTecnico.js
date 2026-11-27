import { LIENZO, aLocal, aPantalla, pivoteDe } from './Lienzo.js';

const FUENTE = 'Consolas, Courier New, monospace';
const COLORES = {
  cuadricula: 0xffffff,
  borde: 0x3ecf6e,
  eje: 0xffd166,
  suelo: 0xff5c5c,
  tactil: 0x3d8bf0,
  texto: '#9aa5b1',
  textoFuerte: '#3ecf6e',
  aviso: '#ff5c5c'
};

// Modo técnico, tecla D (ARQUITECTURA.md §5.5). Dibuja la cuadrícula del
// lienzo cada 128 px, el borde y el id de cada overlay, un punto en cada
// ancla, la caja de cada zona táctil y los FPS. Es la herramienta con la que
// se verifica el hito 1: si una pieza está desalineada, aquí se ve en el
// acto.
//
// Los trazos se añaden al mismo contenedor del lienzo que el cuerpo y los
// overlays, así que la cuadrícula está en el sistema de coordenadas real que
// se quiere comprobar, no en una aproximación. Los grosores se dividen por la
// escala para que un trazo de 2 px se vea de 2 px en pantalla.
//
// Las etiquetas van en espacio de pantalla, convertidas con Lienzo.aPantalla,
// para que el texto no se escale a 0,45 y quede ilegible.
export default class ModoTecnico {
  constructor(escena, { lienzo, canvas = LIENZO, zonas, origen, escala, paso, info, estaHabilitada, avisos = [] }) {
    this.escena = escena;
    // El lienzo que se está comprobando: el del Max ilustrado (1000 × 1250)
    // o el del manifiesto. Todas las medidas del panel salen de aquí, así
    // que la cuadrícula siempre es la del sistema de coordenadas real.
    this.canvas = canvas;
    this.pivote = pivoteDe(canvas);
    this.zonas = zonas;
    this.origen = origen;
    this.escala = escala;
    this.paso = paso;
    this.info = info;
    this.estaHabilitada = estaHabilitada;
    this.avisos = avisos;
    // Líneas informativas de la escena (no son avisos): el circuito de
    // movimiento publica aquí el reto, la fase y los tiempos previstos, que
    // es con lo que se verifica que la etapa dura entre 7 y 9 minutos.
    this.informacion = [];
    this.activo = false;

    this.trazos = escena.add.graphics();
    lienzo.add(this.trazos);

    this.etiquetas = escena.add.container(0, 0).setDepth(900);
    this.panel = escena.add
      .text(info.x, info.y, '', {
        fontFamily: FUENTE,
        fontSize: '22px',
        color: COLORES.texto,
        lineSpacing: 6,
        backgroundColor: '#0b0e14cc',
        padding: { x: 16, y: 14 }
      })
      .setDepth(901);

    this.capa = [this.trazos, this.etiquetas, this.panel];
    this.ocultar();
  }

  alternar() {
    this.activo = !this.activo;
    if (this.activo) {
      this.dibujar();
      this.capa.forEach((objeto) => objeto.setVisible(true));
    } else {
      this.ocultar();
    }
    return this.activo;
  }

  ocultar() {
    this.capa.forEach((objeto) => objeto.setVisible(false));
  }

  grosor(px) {
    return px / this.escala;
  }

  dibujar() {
    const g = this.trazos;
    g.clear();
    this.etiquetas.removeAll(true);

    const { canvas } = this;
    const [x0, y0] = aLocal([0, 0], canvas);

    // Cuadrícula del lienzo cada `paso` px.
    g.lineStyle(this.grosor(1), COLORES.cuadricula, 0.16);
    for (let x = 0; x <= canvas.ancho; x += this.paso) {
      g.lineBetween(x0 + x, y0, x0 + x, y0 + canvas.alto);
    }
    for (let y = 0; y <= canvas.alto; y += this.paso) {
      g.lineBetween(x0, y0 + y, x0 + canvas.ancho, y0 + y);
    }

    // Borde del lienzo común, eje de simetría y línea de suelo.
    g.lineStyle(this.grosor(3), COLORES.borde, 0.9);
    g.strokeRect(x0, y0, canvas.ancho, canvas.alto);

    g.lineStyle(this.grosor(2), COLORES.eje, 0.8);
    g.lineBetween(x0 + canvas.ejeSimetria, y0, x0 + canvas.ejeSimetria, y0 + canvas.alto);

    g.lineStyle(this.grosor(2), COLORES.suelo, 0.9);
    g.lineBetween(x0, y0 + canvas.lineaSuelo, x0 + canvas.ancho, y0 + canvas.lineaSuelo);

    this.zonas.forEach((zona) => this.dibujarZona(g, zona));
    this.dibujarPanel();
  }

  dibujarZona(g, zona) {
    const habilitada = this.estaHabilitada(zona.numero);
    const color = Number.parseInt(zona.color.replace('#', ''), 16);
    const alfa = habilitada ? 0.95 : 0.3;

    // Zona táctil declarada en muscles.js.
    const [tx, ty, tw, th] = zona.zonaTactil;
    const [tlx, tly] = aLocal([tx, ty], this.canvas);
    g.lineStyle(this.grosor(1), COLORES.tactil, alfa * 0.6);
    g.strokeRect(tlx, tly, tw, th);

    // Borde de la pieza: la caja esperada del overlay.
    const [cx, cy, cw, ch] = zona.cajaEsperada;
    const [clx, cly] = aLocal([cx, cy], this.canvas);
    g.lineStyle(this.grosor(habilitada ? 3 : 2), color, alfa);
    g.strokeRect(clx, cly, cw, ch);

    // Punto en el ancla.
    const [alx, aly] = aLocal(zona.ancla, this.canvas);
    g.fillStyle(color, alfa);
    g.fillCircle(alx, aly, this.grosor(5));

    const [px, py] = aPantalla(zona.ancla, { escala: this.escala, origen: this.origen, lienzo: this.canvas });
    const etiqueta = this.escena.add
      .text(px, py, `${zona.numero} ${zona.id}`, {
        fontFamily: FUENTE,
        fontSize: '18px',
        color: habilitada ? '#ffffff' : COLORES.texto,
        backgroundColor: '#0b0e14cc',
        padding: { x: 5, y: 3 }
      })
      .setOrigin(0.5, 1.4);
    this.etiquetas.add(etiqueta);
  }

  dibujarPanel() {
    const { ancho, alto, ejeSimetria, lineaSuelo } = this.canvas;
    const lineas = [
      'MODO TECNICO (D)',
      `lienzo  ${ancho} x ${alto}  paso ${this.paso} px`,
      `pivote  ${this.pivote.x.toFixed(0)}, ${this.pivote.y.toFixed(0)}  (eje ${ejeSimetria}, suelo ${lineaSuelo})`,
      `escala  ${this.escala}  origen ${this.origen.x}, ${this.origen.y}`,
      `zonas   ${this.zonas.length} declaradas, ${this.zonas.filter((z) => this.estaHabilitada(z.numero)).length} habilitadas`,
      'verde: borde del lienzo | amarillo: eje | rojo: linea de suelo',
      'color de zona: caja esperada | azul: zona tactil | punto: ancla'
    ];
    if (this.informacion.length > 0) {
      lineas.push('', ...this.informacion);
    }
    if (this.avisos.length > 0) {
      lineas.push('', ...this.avisos.map((aviso) => `! ${aviso}`));
    }
    this.panel.setText(lineas);
    this.panel.setColor(this.avisos.length > 0 ? COLORES.aviso : COLORES.textoFuerte);
  }

  actualizar() {
    if (!this.activo) return;
    const fps = this.escena.game.loop.actualFps.toFixed(0);
    const pxDeDisenoPorPxReal = this.escena.scale.displayScale.x || 1;
    const linea = `fps ${fps}   factor de escala ${(1 / pxDeDisenoPorPxReal).toFixed(3)}`;
    const lineas = this.panel.text.split('\n');
    lineas[0] = `MODO TECNICO (D)   ${linea}`;
    this.panel.setText(lineas);
  }

  registrarAvisos(avisos) {
    this.avisos = avisos;
    if (this.activo) this.dibujarPanel();
  }

  // Igual que `registrarAvisos`, pero en gris y sin el «!»: lo que la escena
  // quiere poder leer durante una prueba, no lo que está mal.
  registrarInformacion(lineas) {
    this.informacion = Array.isArray(lineas) ? lineas : [];
    if (this.activo) this.dibujarPanel();
  }

  destruir() {
    this.capa.forEach((objeto) => objeto.destroy());
  }
}
