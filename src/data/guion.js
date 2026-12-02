// Todos los textos que dice Max viven aquí (regla de CLAUDE.md). Ninguna
// escena escribe una frase en línea.
//
// Voz de Max: ver docs/GUIA_VOZ_MAX.md (personalidad, saludo/despedida,
// onomatopeyas y qué hace reír a un niño de 4 años sin burlarse de nadie).
// Resumen: muy divertido, alegre y EDUCATIVO. Cada frase enseña un dato
// correcto y simple con humor suave; máximo 12 palabras; español de
// Colombia; 2 o 3 variantes por situación para no repetirse. Max se ríe de
// sí mismo, nunca de los niños, y no compara cuerpos.
//
// TODO (docente): validar todos estos textos antes de grabar la voz. Son la
// primera versión completa (tarea P6); la grabación real puede ajustar
// matices sin cambiar los ids.
//
// Los ids de audio son estables (ARQUITECTURA.md §3.7): cuando lleguen las
// grabaciones, el archivo se llama como el id y no hay que tocar código.
// `npm run datos:validar` comprueba que ningún id se repite y que ninguna
// frase pasa de 12 palabras.
export const GUION = {
  // Video composite (ESPECIFICACION.md §4) o, si falta el MP4, intro animada
  // en Phaser (PLAN_CONSTRUCCION.md, tarea P9).
  intro: [
    { id: 'intro_01', texto: '¡Hola, exploradores de Jardín B! Llegué a Colorín Colorado.' },
    { id: 'intro_02', texto: '¡Qué colegio tan bonito! Vine a pedirles un favor.' },
    { id: 'intro_03', texto: 'Necesito su ayuda. ¡Vamos juntos a esta aventura!' }
  ],

  // Escena 1 de la especificación (DialogueScene): Max cuenta que perdió
  // sus músculos, 3-4 parlamentos (ARQUITECTURA.md §1.1).
  dialogo: [
    { id: 'dialogo_01', texto: '¡Hola de nuevo! Miren, estoy muy flaquito y débil.' },
    { id: 'dialogo_02', texto: 'Perdí mis músculos jugando. ¡Qué pena, pero me da risa!' },
    { id: 'dialogo_03', texto: '¿Me ayudan a buscarlos? Son 16 y están escondidos.' },
    { id: 'dialogo_04', texto: '¡Gracias, exploradores! Empecemos esta aventura súper divertida.' }
  ],

  // Escena 2 de la especificación (§5): reconstrucción de las 16 zonas
  // musculares. `zonas` usa los mismos `id` de src/data/muscles.js.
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
      brazo_sup_der: [
        { id: 'muscle_brazo_sup_der_01', texto: '¡Mi otro bíceps! Sirve para lanzar la pelota lejos.' },
        { id: 'muscle_brazo_sup_der_02', texto: '¡Uy, doble cosquillas! Ahora abrazo con las dos manos.' },
        { id: 'muscle_brazo_sup_der_03', texto: '¡Listo! El bíceps derecho también ayuda a cargar mochilas.' }
      ],
      brazo_post_izq: [
        { id: 'muscle_brazo_post_izq_01', texto: '¡Mi tríceps! Este estira el brazo para empujar fuerte.' },
        { id: 'muscle_brazo_post_izq_02', texto: '¡Jaja, por detrás también tengo músculo! Empujemos una puerta imaginaria.' },
        { id: 'muscle_brazo_post_izq_03', texto: '¡El tríceps volvió! Ayuda a estirar brazos para lanzar.' }
      ],
      brazo_post_der: [
        { id: 'muscle_brazo_post_der_01', texto: '¡Otro tríceps! Con este empujo puertas pesadas de un tirón.' },
        { id: 'muscle_brazo_post_der_02', texto: '¡Uy, qué cosquillas por detrás! El tríceps estira mi brazo.' },
        { id: 'muscle_brazo_post_der_03', texto: '¡Gracias! Con los dos tríceps empujo con toda mi fuerza.' }
      ],
      antebrazo_izq: [
        { id: 'muscle_antebrazo_izq_01', texto: '¡Mi antebrazo! Me ayuda a agarrar bien las cosas.' },
        { id: 'muscle_antebrazo_izq_02', texto: '¡Ja! Con este antebrazo aprieto fuerte mi mano.' },
        { id: 'muscle_antebrazo_izq_03', texto: '¡Qué bien! Ahora puedo saludar y dar la mano.' }
      ],
      antebrazo_der: [
        { id: 'muscle_antebrazo_der_01', texto: '¡El otro antebrazo! Ahora agarro cosas con las dos manos.' },
        { id: 'muscle_antebrazo_der_02', texto: '¡Uy, cosquillas en la muñeca! Ya puedo dibujar bien.' },
        { id: 'muscle_antebrazo_der_03', texto: '¡Listo! Mis antebrazos me ayudan a amarrar los zapatos.' }
      ],
      pecho: [
        { id: 'muscle_pecho_01', texto: '¡Mi pecho! Los pectorales me ayudan a empujar. ¡Empujen conmigo!' },
        { id: 'muscle_pecho_02', texto: '¡Plof! Volvieron mis pectorales. Cuidan el corazón que hace tum-tum.' },
        { id: 'muscle_pecho_03', texto: '¡Qué pecho tan fuerte! Sirve para empujar la puerta. ¡Uf, uf!' }
      ],
      abdomen: [
        { id: 'muscle_abdomen_01', texto: '¡Mi abdomen! Me ayuda a mantenerme derechito y fuerte.' },
        { id: 'muscle_abdomen_02', texto: '¡Jiji, cosquillas en la barriguita! Así puedo agacharme mejor.' },
        { id: 'muscle_abdomen_03', texto: '¡Ya tengo abdomen! Me ayuda a girar sin caerme.' }
      ],
      espalda_sup: [
        { id: 'muscle_espalda_sup_01', texto: '¡Mi espalda de arriba! Me ayuda a estar derechito.' },
        { id: 'muscle_espalda_sup_02', texto: '¡Uy, por detrás también crecí! Levanto los brazos bien alto.' },
        { id: 'muscle_espalda_sup_03', texto: '¡Qué rico! La espalda me ayuda a cargar mi mochila.' }
      ],
      espalda_inf: [
        { id: 'muscle_espalda_inf_01', texto: '¡Espalda de abajo! Me ayuda a agacharme sin caerme.' },
        { id: 'muscle_espalda_inf_02', texto: '¡Ja! Con esta espalda me levanto rapidito del piso.' },
        { id: 'muscle_espalda_inf_03', texto: '¡Gracias! Ya puedo agacharme y levantarme sin problema.' }
      ],
      muslo_izq: [
        { id: 'muscle_muslo_izq_01', texto: '¡Mi cuádriceps! Me ayuda a caminar y subir escaleras.' },
        { id: 'muscle_muslo_izq_02', texto: '¡Uy, qué piernón! Ahora puedo patear la pelota fuerte.' },
        { id: 'muscle_muslo_izq_03', texto: '¡Listo! Este músculo me ayuda a caminar lejos sin cansarme.' }
      ],
      muslo_der: [
        { id: 'muscle_muslo_der_01', texto: '¡El otro cuádriceps! Ahora corro y salto mucho mejor.' },
        { id: 'muscle_muslo_der_02', texto: '¡Jaja, mis piernas ya hacen equipo! Vamos a correr.' },
        { id: 'muscle_muslo_der_03', texto: '¡Gracias! Con estas piernas subo escaleras sin cansarme.' }
      ],
      isquio_izq: [
        { id: 'muscle_isquio_izq_01', texto: '¡Mi isquiotibial! Me ayuda a doblar la rodilla.' },
        { id: 'muscle_isquio_izq_02', texto: '¡Uy, por detrás de la pierna! Frena cuando camino rápido.' },
        { id: 'muscle_isquio_izq_03', texto: '¡Qué bien! Ahora doblo la rodilla sin ninguna molestia.' }
      ],
      isquio_der: [
        { id: 'muscle_isquio_der_01', texto: '¡El otro isquiotibial! Me ayuda a correr muy rápido.' },
        { id: 'muscle_isquio_der_02', texto: '¡Jiji, cosquillas atrás de la pierna! Ya corro mejor.' },
        { id: 'muscle_isquio_der_03', texto: '¡Listo! Mis piernas frenan y corren cuando yo quiero.' }
      ],
      pantorrilla_izq: [
        { id: 'muscle_pantorrilla_izq_01', texto: '¡Mi gemelo! Me ayuda a saltar y pararme en puntitas.' },
        { id: 'muscle_pantorrilla_izq_02', texto: '¡Uy, cosquillas en la pantorrilla! Ahora salto más alto.' },
        { id: 'muscle_pantorrilla_izq_03', texto: '¡Gracias! Con este músculo me pongo de puntitas fácil.' }
      ],
      pantorrilla_der: [
        { id: 'muscle_pantorrilla_der_01', texto: '¡El último músculo! Mi otro gemelo me ayuda a bailar.' },
        { id: 'muscle_pantorrilla_der_02', texto: '¡Uy, qué cosquillas! Ya puedo caminar, saltar y bailar.' },
        { id: 'muscle_pantorrilla_der_03', texto: '¡Listo, completo! Gracias por devolverme todos mis músculos.' }
      ]
    },
    // Ya no bloquea: un segundo toque sobre una zona marcada la QUITA
    // (hallazgo 3 del segundo encargo, «debería poder quitarse en caso que
    // se oprima por error»). Estas frases viven ahora bajo `quitada`.
    quitada: [
      { id: 'muscle_quitada_01', texto: '¡Uy! Lo quité. Si fue sin querer, tóquenlo otra vez.' },
      { id: 'muscle_quitada_02', texto: '¡Fuera por ahora! Un toque más y vuelve a aparecer.' },
      { id: 'muscle_quitada_03', texto: '¡Jaja, se escapó de nuevo! Lo buscamos cuando quieran.' }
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
    ],
    // Las 16 zonas completas (especificación 5.2, paso 15): transformación
    // final de Max delgado a Max musculoso.
    transformacion: [
      { id: 'muscle_transformacion_01', texto: '¡Sí! ¡Ya soy el Max musculoso otra vez!' },
      { id: 'muscle_transformacion_02', texto: '¡Gracias, Jardín B! Ahora puedo moverme con toda mi fuerza.' },
      { id: 'muscle_transformacion_03', texto: '¡Lo logramos juntos! Mis 16 músculos ya están completos.' }
    ]
  },

  // Escena 3 de la especificación (§6): circuito frontal de movimiento. Los
  // ids de `retos` usan la misma clave que src/data/movementChallenges.js.
  movement: {
    bienvenida: [
      { id: 'movement_bienvenida_01', texto: '¡Ya tengo músculos! Ahora juguemos a moverlos todos juntos.' },
      { id: 'movement_bienvenida_02', texto: '¡Hora de moverse! Cada reto cuida un músculo distinto.' }
    ],
    retos: {
      jump: {
        instruccion: [
          { id: 'movement_jump_01', texto: '¡Bum, bum, bum! Saltemos como ranas, bien alto.' },
          { id: 'movement_jump_02', texto: '¡A saltar se dijo! Cinco saltitos suaves, vamos equipo.' },
          { id: 'movement_jump_03', texto: '¡Arriba las puntitas! Salten conmigo, uno, dos, tres.' }
        ],
        // Conexión músculo-movimiento (mejora M6): mientras se iluminan las
        // zonas que trabajan, Max dice en una frase corta cuáles son.
        musculos: [
          { id: 'movement_jump_mus_01', texto: '¡Mírenme brillar! Muslos y pantorrillas me impulsan al saltar.' },
          { id: 'movement_jump_mus_02', texto: '¡Mis piernas se encienden! Saltar hace fuertes los muslos.' }
        ],
        respuesta: [
          { id: 'movement_jump_resp_01', texto: '¡Lo logré! Mis piernas me ayudaron a saltar alto.' },
          { id: 'movement_jump_resp_02', texto: '¡Bum! Salté el obstáculo gracias a ustedes, gracias.' }
        ]
      },
      dodge: {
        instruccion: [
          { id: 'movement_dodge_01', texto: '¡Un paso a la derecha! Zuaz, zuaz, esquivemos juntos.' },
          { id: 'movement_dodge_02', texto: '¡Ahora a la izquierda! Como peces, nadamos de lado.' },
          { id: 'movement_dodge_03', texto: '¡Derecha, izquierda, derecha! Movamos las caderas con cuidado.' }
        ],
        musculos: [
          { id: 'movement_dodge_mus_01', texto: '¡Se iluminan mis muslos y mi barriguita! Me mueven de lado.' },
          { id: 'movement_dodge_mus_02', texto: 'Mi abdomen me sostiene y mis muslos me mueven. ¡Equipazo!' }
        ],
        respuesta: [
          { id: 'movement_dodge_resp_01', texto: '¡Esquivé todo! Mis piernas se mueven para los lados.' },
          { id: 'movement_dodge_resp_02', texto: '¡Zuaz, zuaz! Nada me detiene con este equipo.' }
        ]
      },
      run: {
        instruccion: [
          { id: 'movement_run_01', texto: '¡Pam, pam, pam! Corramos despacito, sin salir del sitio.' },
          { id: 'movement_run_02', texto: '¡Como ratoncitos! Piecitos rápidos, pero sin movernos de aquí.' },
          { id: 'movement_run_03', texto: '¡A trotar se dijo! Levanten las rodillas con calma.' }
        ],
        musculos: [
          { id: 'movement_run_mus_01', texto: '¡Trotando se encienden mis muslos y mis pantorrillas!' },
          { id: 'movement_run_mus_02', texto: '¡Mis piernas brillan de tanto trotar! Así se hacen fuertes.' }
        ],
        respuesta: [
          { id: 'movement_run_resp_01', texto: '¡Corrí hasta la meta! Mis piernas son muy fuertes.' },
          { id: 'movement_run_resp_02', texto: '¡Pam, pam! Llegué gracias a todo este equipo.' }
        ]
      },
      squat: {
        instruccion: [
          { id: 'movement_squat_01', texto: '¡Abajo, como el sapo! Ahora arriba, bien despacito.' },
          { id: 'movement_squat_02', texto: '¡Shh, agáchense conmigo! Y ahora subimos otra vez.' },
          { id: 'movement_squat_03', texto: '¡Doblemos las rodillas despacio! Así cuidamos nuestras piernas.' }
        ],
        musculos: [
          { id: 'movement_squat_mus_01', texto: '¡Al agacharme brillan mis muslos y mi abdomen! ¡Qué fuerza!' },
          { id: 'movement_squat_mus_02', texto: 'Mis muslos me bajan y mi barriguita me sube. ¡Gracias!' }
        ],
        respuesta: [
          { id: 'movement_squat_resp_01', texto: '¡Esquivé la barrera agachándome! Mi espalda me ayudó mucho.' },
          { id: 'movement_squat_resp_02', texto: '¡Arriba y abajo! Mis piernas y espalda trabajan juntas.' }
        ]
      },
      dance: {
        instruccion: [
          { id: 'movement_dance_01', texto: '¡Tun, tun, tun! Bailemos como monos felices.' },
          { id: 'movement_dance_02', texto: '¡Baile de superhéroes! Muevan todo el cuerpo, libres.' },
          { id: 'movement_dance_03', texto: '¡Sacudan los brazos y las piernas! Así nos reímos.' }
        ],
        musculos: [
          { id: 'movement_dance_mus_01', texto: '¡Bailando brillan brazos, barriguita y pantorrillas! ¡Todo junto!' },
          { id: 'movement_dance_mus_02', texto: '¡Mírenme! Bailar enciende muchos músculos a la vez. ¡Qué rico!' }
        ],
        respuesta: [
          { id: 'movement_dance_resp_01', texto: '¡Qué baile tan divertido! Moverse también cuida el cuerpo.' },
          { id: 'movement_dance_resp_02', texto: '¡Tun, tun! Bailar con ustedes es mi parte favorita.' }
        ]
      }
    },
    // Pausa de 10 segundos para respirar entre retos (mejora M9 y
    // ESPECIFICACION.md §6.1: «dejar pausas entre instrucciones»).
    respiracion: [
      { id: 'movement_respiracion_01', texto: 'Respiremos juntos: aire adentro y aire afuera. ¡Qué descanso!' },
      { id: 'movement_respiracion_02', texto: 'Inflemos la barriga como globos. Adentro, afuera. ¡Muy bien!' },
      { id: 'movement_respiracion_03', texto: 'Descansemos un ratico. Aire adentro, aire afuera. ¡Así se recupera!' }
    ],
    cierre: [
      { id: 'movement_cierre_01', texto: '¡Lo logramos! Movernos ayuda a que el cuerpo esté fuerte.' },
      { id: 'movement_cierre_02', texto: '¡Qué circuito tan divertido! Gracias por moverse conmigo, equipo.' }
    ]
  },

  // Escena 4 de la especificación (§7.1): alimentación variada. `grupos` usa
  // la misma clave que src/data/foodItems.js.
  nutrition: {
    bienvenida: [
      { id: 'nutrition_bienvenida_01', texto: '¡Qué hambre! Ayúdenme a armar un plato bien variado.' },
      { id: 'nutrition_bienvenida_02', texto: '¡Mi plato está vacío! ¿Me ayudan con varios alimentos?' }
    ],
    grupos: {
      frutas: [
        { id: 'nutrition_frutas_01', texto: '¡Rico banano! Las frutas ayudan a cuidar nuestro cuerpo.' },
        { id: 'nutrition_frutas_02', texto: '¡Ñam, ñam! Esta fruta me da mucha energía.' },
        { id: 'nutrition_frutas_03', texto: '¡Gracias por la fruta! Comer variado me hace bien.' }
      ],
      verduras: [
        { id: 'nutrition_verduras_01', texto: '¡Verduras al plato! También nos ayudan a crecer sanos.' },
        { id: 'nutrition_verduras_02', texto: '¡Uy, qué verde! Esta verdura me da muchas vitaminas.' },
        { id: 'nutrition_verduras_03', texto: '¡Crujiente y rica! Gracias por cuidar mi plato variado.' }
      ],
      proteina: [
        { id: 'nutrition_proteina_01', texto: '¡Este alimento ayuda a mi cuerpo a crecer fuerte.' },
        { id: 'nutrition_proteina_02', texto: '¡Rico! Esto ayuda a repararme después de jugar tanto.' },
        { id: 'nutrition_proteina_03', texto: '¡Gracias! Este grupo también me da fuerza para moverme.' }
      ],
      lacteos: [
        { id: 'nutrition_lacteos_01', texto: '¡Esto tiene calcio! Ayuda a cuidar mis huesos fuertes.' },
        { id: 'nutrition_lacteos_02', texto: '¡Glup, rico! Este alimento también me da proteínas.' },
        { id: 'nutrition_lacteos_03', texto: '¡Gracias! Lácteos o su alternativa, ambos me ayudan igual.' }
      ],
      // Mensaje neutral, de vez en cuando, sin culpa (regla de CLAUDE.md):
      // Max sigue contento y nunca regaña la elección.
      golosinas: [
        { id: 'nutrition_golosinas_01', texto: '¡Qué rico! Esto lo disfrutamos de vez en cuando.' },
        { id: 'nutrition_golosinas_02', texto: '¡Delicioso! Pero mi plato necesita también frutas y verduras.' },
        { id: 'nutrition_golosinas_03', texto: '¡Jiji, me encanta! De vez en cuando, con alegría.' }
      ]
    },
    cierre: [
      { id: 'nutrition_cierre_01', texto: '¡Qué plato tan variado! Gracias por cuidar mi alimentación.' },
      { id: 'nutrition_cierre_02', texto: '¡Comí de todo un poco! Así me siento mejor.' }
    ]
  },

  // Escena 5 de la especificación (§7.2): hidratación.
  hydration: [
    { id: 'hydration_01', texto: '¡Qué sed tengo! ¿Me dan un vaso de agua?' },
    { id: 'hydration_02', texto: '¡Glup, glup, glup! El agua hidrata todo mi cuerpo.' },
    { id: 'hydration_03', texto: '¡Gracias! Beber agua me ayuda a estar fuerte y sano.' }
  ],

  // Escena 6 de la especificación (§7.3): descanso.
  sleep: [
    { id: 'sleep_01', texto: '¡Buaaa, qué sueño! Ayúdenme a acostarme un ratito.' },
    { id: 'sleep_02', texto: 'Dormir ayuda a mi cuerpo a recuperar energía.' },
    { id: 'sleep_03', texto: '¡Zzz, zzz! Descansar también cuida mis músculos nuevos.' },
    { id: 'sleep_04', texto: '¡Ya descansé! Despertar con energía se siente increíble.' }
  ],

  // Escena 7 de la especificación (§8): celebración final y diplomas.
  finale: [
    { id: 'finale_01', texto: '¡Gracias, Jardín B! Ya soy el Max musculoso completo.' },
    { id: 'finale_02', texto: '¡Lo logramos juntos! Músculos, movimiento, comida, agua y sueño.' },
    { id: 'finale_03', texto: '¡Son unos exploradores increíbles! Gracias por cuidarme tan bien.' },
    { id: 'finale_04', texto: '¡Aquí está su diploma! Son Guardianes de los Músculos.' },
    { id: 'finale_05', texto: '¡Música de superhéroe! Nos vemos en la próxima aventura.' }
  ]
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

export function frasesDeReto(idReto, tipo = 'instruccion') {
  const reto = GUION.movement.retos[idReto];
  return reto ? reto[tipo] || null : null;
}

export function frasesDeGrupo(idGrupo) {
  return GUION.nutrition.grupos[idGrupo] || null;
}
