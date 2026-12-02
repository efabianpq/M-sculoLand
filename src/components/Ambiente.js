import { rutaDeAsset } from '../app/Manifiesto.js';

// Capa de ambiente: lo poco que se mueve en un fondo que, por lo demás, es
// una imagen fija (hallazgo 11 del encargo, «los gráficos del juego son muy
// planos»).
//
// Qué resuelve: un PNG de parque, por bien dibujado que esté, se lee como
// una lámina pegada detrás de Max. Dos o tres nubes cruzando el cielo muy
// despacio bastan para que el escenario pase a ser un sitio donde está
// pasando algo. Es el mismo truco de siempre y cuesta tres tweens.
//
// Reglas que cumple, y por las que está escrito así:
//
//   · Nada parpadea. Lo único que cambia es la posición; la opacidad se fija
//     al crear cada pieza y no se vuelve a tocar (CLAUDE.md: máximo 3
//     destellos por segundo).
//   · Nada compite con Max ni con los controles: las piezas viven por encima
//     del fondo y por debajo de todo lo demás, y son casi transparentes.
//   · Con `prefers-reduced-motion` no se crea nada. No es que se quede
//     quieto: es que no existe (ARQUITECTURA.md §5.3).
//   · Todos los tweens son de la escena, así que se van solos al cerrarla
//     (regla 3 del contrato de escenas).

const ASSET_NUBE = 'obj_nube';

const TIPOS = {
  // Nubes de cielo abierto: grandes, lentas y muy claras. Son el MISMO
  // dibujo que pinta el fondo (`obj_nube`), para que la que cruza y las que
  // están pintadas detrás sean la misma clase de nube.
  nubes: {
    cantidad: 3,
    alfa: 0.75,
    // Ancho en pantalla; el alto sale de la proporción del dibujo (320×160).
    ancho: [200, 330],
    banda: [70, 290],
    duracionMs: [52000, 78000]
  },
  // Motas de polvo a contraluz, para los interiores: pequeñas, tibias y aún
  // más lentas.
  motas: {
    cantidad: 7,
    color: 0xfff3c4,
    alfa: 0.22,
    radio: [6, 16],
    banda: [140, 620],
    duracionMs: [34000, 56000]
  }
};

// Generador determinista: la misma escena reparte siempre el ambiente igual,
// así que una captura de pantalla se puede comparar con la siguiente.
function aleatorioDeterminista(semilla) {
  let estado = semilla;
  return () => {
    estado = (estado * 1103515245 + 12345) % 2147483648;
    return estado / 2147483648;
  };
}

export default class Ambiente {
  // Las escenas con nubes tienen que precargar su dibujo.
  static precargar(escena, { tipo = 'nubes' } = {}) {
    if (tipo !== 'nubes') return;
    if (!escena.textures.exists(ASSET_NUBE)) escena.load.image(ASSET_NUBE, rutaDeAsset(ASSET_NUBE));
  }

  // `tipo` es 'nubes' (exteriores) o 'motas' (interiores).
  constructor(escena, { tipo = 'nubes', profundidad = -15, semilla = 17, movimientoReducido = false } = {}) {
    this.escena = escena;
    this.piezas = [];
    if (movimientoReducido) return;

    const ajuste = TIPOS[tipo] || TIPOS.nubes;
    const { width } = escena.scale;
    const azar = aleatorioDeterminista(semilla);

    const esNube = tipo === 'nubes' && escena.textures.exists(ASSET_NUBE);
    // Si el dibujo de la nube no cargó, no se inventa nada con círculos: la
    // capa de ambiente es decoración y lo peor que puede hacer es estorbar.
    if (tipo === 'nubes' && !esNube) return;

    for (let i = 0; i < ajuste.cantidad; i += 1) {
      const y = ajuste.banda[0] + azar() * (ajuste.banda[1] - ajuste.banda[0]);
      const duracion = ajuste.duracionMs[0] + azar() * (ajuste.duracionMs[1] - ajuste.duracionMs[0]);
      // El punto de partida se reparte por todo el recorrido, no todos
      // amontonados fuera de la pantalla: si no, el primer medio minuto de
      // la etapa no se mueve nada.
      const avanceInicial = azar();

      let pieza;
      let medio;
      if (esNube) {
        const ancho = ajuste.ancho[0] + azar() * (ajuste.ancho[1] - ajuste.ancho[0]);
        pieza = escena.add.image(0, 0, ASSET_NUBE).setAlpha(ajuste.alfa);
        pieza.setDisplaySize(ancho, ancho * (160 / 320));
        medio = ancho / 2;
      } else {
        const radio = ajuste.radio[0] + azar() * (ajuste.radio[1] - ajuste.radio[0]);
        pieza = escena.add.circle(0, 0, radio, ajuste.color, ajuste.alfa);
        medio = radio;
      }

      pieza.setDepth(profundidad);
      const desde = -medio * 2;
      const hasta = width + medio * 2;
      pieza.setPosition(desde + (hasta - desde) * avanceInicial, y);

      this.piezas.push(pieza);
      escena.tweens.add({
        targets: pieza,
        x: hasta,
        duration: duracion * (1 - avanceInicial),
        ease: 'Linear',
        onComplete: () => {
          pieza.x = desde;
          escena.tweens.add({
            targets: pieza,
            x: hasta,
            duration: duracion,
            ease: 'Linear',
            repeat: -1
          });
        }
      });
    }

    escena.events.once('shutdown', () => this.destruir());
  }

  destruir() {
    for (const pieza of this.piezas) {
      this.escena.tweens.killTweensOf(pieza);
      pieza.destroy();
    }
    this.piezas = [];
  }
}
