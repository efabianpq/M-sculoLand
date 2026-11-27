// Catálogo de animaciones del Max ilustrado (rama arte-animado).
//
// Derivado de public/assets/max/atlas-manifiesto.json, que a su vez viene de
// manifiesto.csv de la Fase 3 (scripts/arte/preparar-arte.mjs, npm run arte).
// Lo único que NO viene del arte real son las 9 acciones que el encargo
// pidió sustituir porque todavía no existen (saludar, pedir_ayuda, girar,
// señalar, cansado, bostezar, acostarse, despertar, agradecer): ese mapa de
// sustitutos es una decisión de producto, no un dato medible.
//
// Independiente del Max procedural (src/data/maxAnimations.js,
// src/data/maxRig.js, src/components/MaxCharacter.js): ese sigue
// dibujándose por código y las escenas de producción lo siguen usando. Este
// archivo alimenta a src/game/MaxActor.js, que monta PNG ilustrados.
import manifiestoArte from '../../public/assets/max/atlas-manifiesto.json';

export const LINEA_PISO_ANIMACION = manifiestoArte.lineaPisoAnimacion;
export const FACTOR_ESCALA_ANIMACION_SOBRE_BASE = manifiestoArte.factorEscalaAnimacionSobreBase;

// id de fotograma (de cualquier grupo: base, expresión o clip) -> página de
// atlas donde vive (grupo, página, imagen, json). Un mismo clip puede
// repartirse entre dos páginas si cae en el borde del empaquetado (le pasó a
// "esquivar"), así que la ubicación se resuelve por fotograma, nunca una
// sola vez por clip.
const UBICACION_POR_FOTOGRAMA = new Map();
for (const [grupo, paginas] of Object.entries(manifiestoArte.grupos)) {
  for (const pagina of paginas) {
    for (const id of pagina.frames) UBICACION_POR_FOTOGRAMA.set(id, { grupo, ...pagina });
  }
}

export function ubicacionFotograma(idFotograma) {
  return UBICACION_POR_FOTOGRAMA.get(idFotograma) || null;
}

// Todas las páginas de atlas a precargar (clave de textura = nombre de
// página), con el grupo al que pertenecen, para que MaxActor.precargar()
// pueda cargar solo lo que un estado necesita sin enumerar archivos a mano.
export const PAGINAS_ATLAS = Object.entries(manifiestoArte.grupos).flatMap(([grupo, paginas]) =>
  paginas.map((pagina) => ({ grupo, clave: pagina.pagina, imagen: pagina.imagen, json: pagina.json }))
);

// Grupos de atlas que necesita cada estado físico, además de "max-base"
// (bases + expresiones, que ambos estados comparten siempre).
export const GRUPOS_POR_ESTADO = {
  delgado: ['max-delgado'],
  musculoso: ['max-circuito', 'max-hidratacion', 'max-descanso', 'max-final']
};

function idBase(estado, vista) {
  return `base__${estado}__${vista}`;
}
function idExpresion(estado, nombre) {
  return `expresion__${estado}__${nombre}`;
}

function nombresConPrefijo(prefijo) {
  const nombres = [];
  for (const pagina of manifiestoArte.grupos['max-base']) {
    for (const id of pagina.frames) {
      if (id.startsWith(prefijo)) nombres.push(id.slice(prefijo.length));
    }
  }
  return nombres;
}

export const VISTAS_BASE = {
  delgado: nombresConPrefijo('base__delgado__'),
  musculoso: nombresConPrefijo('base__musculoso__')
};

export const EXPRESIONES = {
  delgado: nombresConPrefijo('expresion__delgado__'),
  musculoso: nombresConPrefijo('expresion__musculoso__')
};

export function fotogramaBase(estado, vista) {
  return idBase(estado, vista);
}
export function fotogramaExpresion(estado, nombre) {
  return idExpresion(estado, nombre);
}

// --- Catálogo de las 22 acciones (ESPECIFICACION.md §5-7 + encargo) ------

// Acciones reales con alguna reserva conocida (ver docs/INFORME_ARTE.md,
// generado por scripts/arte/validar-entrega.mjs): motivo citado, no solo
// "provisional".
const MOTIVOS_PROVISIONALES = {
  musculoso__celebrar: 'Copia exacta de flexionar (M4), fotograma a fotograma — confirmado por hash en validar-entrega.mjs.',
  musculoso__agacharse: 'Pies realineados por fotograma a la línea de piso de 760px: la entrega original los dejaba flotar durante la sentadilla.',
  musculoso__bailar: 'Se aplicó un único desplazamiento a todo el clip para anclar el rebote del baile a la línea de piso de 760px.',
  musculoso__correr: 'Observación del encargo (no verificable por software): dibujada de perfil y con otro diseño que el resto del rig frontal.',
  musculoso__beber: 'LEEME Fase 3: usa una botella simple dibujada como objeto superpuesto.',
  musculoso__dormir: 'LEEME Fase 3: rota el personaje completo para simular la posición horizontal; requiere revisión artística.'
};

function clipReal(estado, accion) {
  const datos = manifiestoArte.clips[`${estado}__${accion}`];
  if (!datos) return null;
  const motivo = MOTIVOS_PROVISIONALES[`${estado}__${accion}`] || null;
  return {
    tipo: 'clip',
    estado,
    accion,
    fps: datos.fps,
    bucle: datos.bucle,
    fotogramas: datos.fotogramas,
    provisional: Boolean(motivo),
    motivo
  };
}

// Sustituto por otra acción real, con expresión opcional encima (p. ej.
// "cansado" = idle musculoso + expresión cansancio). Nunca inventa
// fotogramas: reutiliza los de la acción que sí existe.
function clipSustituto({ estado, usa, expresion, motivo }) {
  const base = clipReal(estado, usa);
  if (!base) throw new Error(`maxAnimaciones: el sustituto necesita ${estado}/${usa}, que no está en el atlas`);
  return {
    ...base,
    provisional: true,
    motivo,
    expresionSustituta: expresion || null,
    sustituyeA: { estado, accion: usa }
  };
}

// Sustituto implementado como transición (tween), no como clip de
// fotogramas: MaxActor.girar()/acostar()/despertar() lo resuelven
// directamente (Tarea 4).
function transicion(descripcion, motivo) {
  return { tipo: 'transicion', provisional: true, descripcion, motivo };
}

export const ANIMACIONES = {
  delgado: {
    idle: clipReal('delgado', 'idle'),
    hablar: clipReal('delgado', 'hablar'),
    saludar: clipSustituto({ estado: 'delgado', usa: 'hablar', motivo: 'No entregada: usa "hablar" (delgado) en su lugar.' }),
    pedir_ayuda: clipSustituto({
      estado: 'delgado',
      usa: 'idle',
      expresion: 'preocupacion',
      motivo: 'No entregada: usa "idle" (delgado) + expresión preocupación.'
    }),
    girar: transicion(
      'Escala X 1→0→1 en 0,35 s; en el punto de canto (scaleX≈0) cambia a la base posterior.',
      'No entregada: D6 girar no está en la Fase 3.'
    )
  },
  musculoso: {
    idle: clipReal('musculoso', 'idle'),
    hablar: clipReal('musculoso', 'hablar'),
    senalar: clipSustituto({ estado: 'musculoso', usa: 'hablar', motivo: 'No entregada: usa "hablar" (musculoso) en su lugar.' }),
    flexionar: clipReal('musculoso', 'flexionar'),
    saltar: clipReal('musculoso', 'saltar'),
    esquivar: clipReal('musculoso', 'esquivar'),
    agacharse: clipReal('musculoso', 'agacharse'),
    correr: clipReal('musculoso', 'correr'),
    bailar: clipReal('musculoso', 'bailar'),
    celebrar: clipReal('musculoso', 'celebrar'),
    cansado: clipSustituto({
      estado: 'musculoso',
      usa: 'idle',
      expresion: 'cansancio',
      motivo: 'No entregada: usa "idle" (musculoso) + expresión cansancio.'
    }),
    beber: clipReal('musculoso', 'beber'),
    bostezar: clipSustituto({
      estado: 'musculoso',
      usa: 'idle',
      expresion: 'bostezo',
      motivo: 'No entregada: usa "idle" (musculoso) + expresión bostezo.'
    }),
    acostarse: transicion(
      'Rotación del actor 90° en 0,8 s hacia la pose de dormir.',
      'No entregada: M14 acostarse no está en la Fase 3.'
    ),
    dormir: clipReal('musculoso', 'dormir'),
    despertar: transicion(
      'Inverso de acostarse: rotación de vuelta en 0,8 s y cambio a idle.',
      'No entregada: M16 despertar no está en la Fase 3.'
    ),
    agradecer: clipSustituto({
      estado: 'musculoso',
      usa: 'flexionar',
      expresion: 'risa',
      motivo: 'No entregada: usa "flexionar" + expresión risa en su lugar.'
    })
  }
};

export const NOMBRES_ACCION = {
  delgado: Object.keys(ANIMACIONES.delgado),
  musculoso: Object.keys(ANIMACIONES.musculoso)
};

export function animacion(estado, nombre) {
  return ANIMACIONES[estado]?.[nombre] || null;
}
