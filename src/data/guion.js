// Todos los textos que dice Max viven aquí (regla de CLAUDE.md). Ninguna
// escena escribe una frase en línea.
//
// Voz de Max: muy divertido, alegre y EDUCATIVO. Cada frase enseña un dato
// correcto y simple con humor suave; máximo 12 palabras; español de Colombia;
// 2 o 3 variantes por situación para no repetirse. Max se ríe de sí mismo,
// nunca de los niños, y no compara cuerpos.
//
// TODO (docente): validar estos textos antes de grabar la voz. La tarea P6
// completa el guion de las 16 zonas y de las demás escenas siguiendo
// docs/GUIA_VOZ_MAX.md; aquí solo están los de la prueba vertical (zonas 1
// y 7) más las frases de servicio de la escena.
//
// Los ids de audio son estables (ARQUITECTURA.md §3.7): cuando lleguen las
// grabaciones, el archivo se llama como el id y no hay que tocar código.
export const GUION = {
  muscle: {
    bienvenida: [
      { id: 'muscle_bienvenida_01', texto: '¡Hola, exploradores! Perdí mis músculos. ¿Me ayudan a buscarlos?' },
      { id: 'muscle_bienvenida_02', texto: '¡Soy Max! Sin músculos no puedo moverme. ¡Ayúdenme, por favor!' },
      { id: 'muscle_bienvenida_03', texto: '¡Qué pena! Se me escaparon los músculos. ¿Buscamos uno juntos?' }
    ],
    zonas: {
      brazo_sup_izq: [
        { id: 'muscle_brazo_sup_izq_01', texto: '¡Mi bíceps! Este músculo dobla el brazo. ¿Lo doblamos juntos?' },
        { id: 'muscle_brazo_sup_izq_02', texto: '¡Uy, cosquillas! El bíceps me ayuda a cargar la lonchera.' },
        { id: 'muscle_brazo_sup_izq_03', texto: '¡Pum! Volvió mi bíceps. Sirve para abrazar muy fuerte. ¡Pruébenlo!' }
      ],
      pecho: [
        { id: 'muscle_pecho_01', texto: '¡Mi pecho! Los pectorales me ayudan a empujar. ¡Empujen conmigo!' },
        { id: 'muscle_pecho_02', texto: '¡Plof! Volvieron mis pectorales. Cuidan el corazón que hace tum-tum.' },
        { id: 'muscle_pecho_03', texto: '¡Qué pecho tan fuerte! Sirve para empujar la puerta. ¡Uf, uf!' }
      ]
    },
    repetida: [
      { id: 'muscle_repetida_01', texto: '¡Ese ya lo tengo, gracias! Busquemos otro músculo, exploradores.' },
      { id: 'muscle_repetida_02', texto: '¡Jaja, me hicieron cosquillas dos veces! Probemos otra zona.' },
      { id: 'muscle_repetida_03', texto: 'Ese músculo ya volvió. ¡Vamos por uno nuevo!' }
    ],
    pendiente: [
      { id: 'muscle_pendiente_01', texto: '¡Ese músculo llega pronto! Hoy probamos el brazo y el pecho.' },
      { id: 'muscle_pendiente_02', texto: '¡Uy, ese todavía está de paseo! Elijamos otro, por favor.' }
    ],
    animo: [
      { id: 'muscle_animo_01', texto: '¡Vamos muy bien! Cada músculo me ayuda a moverme mejor.' },
      { id: 'muscle_animo_02', texto: '¡Qué equipo tan fuerte! Los músculos trabajan cuando jugamos.' }
    ],
    reinicio: [
      { id: 'muscle_reinicio_01', texto: '¡Ups! Mis músculos se fueron de paseo. ¡Empecemos otra vez!' },
      { id: 'muscle_reinicio_02', texto: '¡Juguemos de nuevo! Yo me río de mí mismo y sigo.' }
    ]
  }
};

// Rotación por lista para no repetir la misma variante dos veces seguidas.
// El contador vive aquí y no en la escena, así que una escena que se reinicia
// no vuelve a empezar por la misma frase.
const contadores = new WeakMap();

export function siguienteFrase(lista) {
  if (!Array.isArray(lista) || lista.length === 0) return null;
  const indice = contadores.get(lista) ?? 0;
  contadores.set(lista, (indice + 1) % lista.length);
  return lista[indice];
}

export function frasesDeZona(idZona) {
  return GUION.muscle.zonas[idZona] || null;
}
