// Diplomas «Guardián de los Músculos» (ESPECIFICACION.md §8;
// PLAN_CONSTRUCCION.md, tarea P13). Sin una sola línea de Phaser: dibuja en
// un <canvas> 2D normal, para que la MISMA función sirva de vista previa en
// pantalla, de descarga en PNG y de imagen de cada hoja impresa. Así el
// diploma que se ve nunca es distinto del que se imprime o se descarga.
//
// Todo corre en el equipo: ni el canvas ni la ventana de impresión piden
// nada a internet (CLAUDE.md). Solo nombres de pila (Exploradores.js ya se
// encarga de que nunca llegue un apellido ni un dato real sin autorización).
const FUENTE = 'Segoe UI, Arial, sans-serif';

const COLORES = {
  fondo: '#fdf6e3',
  borde: '#d4a017',
  bordeClaro: '#ffd166',
  texto: '#2a1f0f',
  textoSuave: '#6b4a1f',
  acento: '#2f6fed'
};

// Relación 11:8.5 (carta en horizontal), para que la hoja impresa aproveche
// el papel sin recortes (verificación de la tarea P13).
export const RELACION_ANCHO_ALTO = 11 / 8.5;

// Encoge el nombre hasta que entre en el ancho disponible, para que un
// nombre largo no se salga del diploma ni quede amontonado (verificación de
// la tarea P13: "prueba con nombres largos").
function tamanoDeFuenteParaNombre(ctx, nombre, anchoMaximo, tamanoMaximo) {
  let tamano = tamanoMaximo;
  const minimo = tamanoMaximo * 0.4;
  while (tamano > minimo) {
    ctx.font = `700 ${tamano}px ${FUENTE}`;
    if (ctx.measureText(nombre).width <= anchoMaximo) break;
    tamano -= 2;
  }
  return tamano;
}

export function dibujarDiploma(ctx, ancho, alto, { nombre, escuela, salon, fecha }) {
  ctx.clearRect(0, 0, ancho, alto);

  ctx.fillStyle = COLORES.fondo;
  ctx.fillRect(0, 0, ancho, alto);

  const margen = ancho * 0.035;
  ctx.strokeStyle = COLORES.borde;
  ctx.lineWidth = ancho * 0.012;
  ctx.strokeRect(margen, margen, ancho - margen * 2, alto - margen * 2);
  ctx.strokeStyle = COLORES.bordeClaro;
  ctx.lineWidth = ancho * 0.004;
  ctx.strokeRect(margen * 1.7, margen * 1.7, ancho - margen * 3.4, alto - margen * 3.4);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `${ancho * 0.07}px ${FUENTE}`;
  ctx.fillText('🏅', ancho / 2, alto * 0.22);

  ctx.fillStyle = COLORES.acento;
  ctx.font = `700 ${ancho * 0.042}px ${FUENTE}`;
  ctx.fillText('GUARDIÁN DE LOS MÚSCULOS', ancho / 2, alto * 0.33);

  ctx.fillStyle = COLORES.textoSuave;
  ctx.font = `${ancho * 0.02}px ${FUENTE}`;
  ctx.fillText('se otorga con mucho orgullo a', ancho / 2, alto * 0.41);

  const anchoMaximoNombre = ancho - margen * 5.5;
  const tamanoNombre = tamanoDeFuenteParaNombre(ctx, nombre, anchoMaximoNombre, ancho * 0.075);
  ctx.fillStyle = COLORES.texto;
  ctx.font = `700 ${tamanoNombre}px ${FUENTE}`;
  ctx.fillText(nombre, ancho / 2, alto * 0.52);

  ctx.strokeStyle = COLORES.bordeClaro;
  ctx.lineWidth = ancho * 0.003;
  ctx.beginPath();
  ctx.moveTo(ancho * 0.32, alto * 0.575);
  ctx.lineTo(ancho * 0.68, alto * 0.575);
  ctx.stroke();

  ctx.fillStyle = COLORES.textoSuave;
  ctx.font = `${ancho * 0.019}px ${FUENTE}`;
  ctx.fillText('Por moverse, comer rico, hidratarse y descansar como un superhéroe.', ancho / 2, alto * 0.65);
  ctx.font = `600 ${ancho * 0.019}px ${FUENTE}`;
  ctx.fillText(`${escuela} · ${salon}`, ancho / 2, alto * 0.705);

  ctx.textAlign = 'left';
  ctx.font = `${ancho * 0.017}px ${FUENTE}`;
  ctx.fillStyle = COLORES.textoSuave;
  ctx.fillText(fecha, margen * 2.3, alto - margen * 2.1);

  ctx.textAlign = 'right';
  ctx.font = `700 ${ancho * 0.021}px ${FUENTE}`;
  ctx.fillStyle = COLORES.acento;
  ctx.fillText('💪 Max', ancho - margen * 2.3, alto - margen * 2.1);
}

export function crearCanvasDiploma(datos, { ancho = 1650, alto = Math.round(1650 / RELACION_ANCHO_ALTO) } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;
  dibujarDiploma(canvas.getContext('2d'), ancho, alto, datos);
  return canvas;
}

// Nombre de archivo sin acentos ni espacios, para que funcione igual en
// cualquier sistema de archivos del colegio.
export function nombreDeArchivo(nombre) {
  const limpio = nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `diploma_${limpio || 'explorador'}.png`;
}

// Descarga local: nada sale del equipo (CLAUDE.md), es el mismo gesto que
// guardar cualquier imagen desde el navegador.
export function descargarDiplomaPNG(canvas, nombreArchivo) {
  const enlace = document.createElement('a');
  enlace.href = canvas.toDataURL('image/png');
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
}

function escaparHtml(texto) {
  const mapa = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(texto).replace(/[&<>"']/g, (c) => mapa[c]);
}

// Una hoja carta en horizontal por diploma (RF-13, tarea P13): @page fija
// el tamaño y el margen, y cada diploma ya viene dibujado a una resolución
// generosa para que se vea nítido impreso, no solo en pantalla.
export function construirPaginaImpresion(nombres, { escuela, salon, fecha }) {
  const anchoImpresion = 2000;
  const altoImpresion = Math.round(anchoImpresion / RELACION_ANCHO_ALTO);

  const hojas = nombres
    .map((nombre) => {
      const canvas = crearCanvasDiploma(
        { nombre, escuela, salon, fecha },
        { ancho: anchoImpresion, alto: altoImpresion }
      );
      return `<section class="hoja"><img src="${canvas.toDataURL('image/png')}" alt="Diploma de ${escaparHtml(nombre)}" /></section>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="es-CO">
<head>
<meta charset="UTF-8" />
<title>Diplomas · Guardián de los Músculos</title>
<style>
  @page { size: letter landscape; margin: 0.35in; }
  html, body { margin: 0; padding: 0; background: #e8e8e8; }
  .hoja {
    width: 100%;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    page-break-after: always;
    box-sizing: border-box;
  }
  .hoja:last-child { page-break-after: auto; }
  .hoja img { max-width: 100%; max-height: 100%; }
  @media screen {
    .hoja { height: 7.5in; margin: 0.25in auto; background: #ffffff; box-shadow: 0 0 14px rgba(0, 0, 0, 0.25); }
  }
  @media print {
    .hoja { background: none; box-shadow: none; }
  }
</style>
</head>
<body>
${hojas}
</body>
</html>`;
}

// Abre la hoja imprimible en una pestaña nueva y lanza el diálogo de
// impresión de Chrome (verificación de la tarea P13: "imprime a PDF desde
// Chrome"). Si el navegador bloquea la ventana nueva, devuelve false para
// que la escena avise en vez de quedarse esperando en silencio.
export function abrirImpresionDiplomas(nombres, contexto) {
  const ventana = window.open('', '_blank');
  if (!ventana) return false;

  ventana.document.open();
  ventana.document.write(construirPaginaImpresion(nombres, contexto));
  ventana.document.close();
  ventana.onload = () => {
    ventana.focus();
    ventana.print();
  };
  return true;
}
