# MuscoLand — Plan de pruebas

Este documento recoge las pruebas manuales y semiautomatizadas del
proyecto, con un caso por riesgo de `docs/ARQUITECTURA.md` §7 y por fila de
`docs/ESPECIFICACION.md` §15. Se amplía en cada tarea: la P5 añadió las
pruebas de **audio y controles del facilitador**, la fase 8 del rediseño de
Max las del **rig por capas**, y la P8 las de **overlays, progreso y
turnos** de la escena muscular completa (última sección, con 15 casos
automatizados en `npm run pruebas`).

Cómo leer cada caso: id, precondición, pasos, resultado esperado y una
casilla de verificado. Los casos marcados `[x]` ya se ejecutaron contra el
proyecto en el estado de este commit; `[ ]` queda pendiente para un hito
posterior (por ejemplo, cuando lleguen voces grabadas en P6/P7).

## Audio (AudioManager, ARQUITECTURA.md §3)

### A1 — Dos voces consecutivas nunca se solapan (riesgo R3)

- **Precondición:** audio desbloqueado (clic en «Comenzar» o «Probar
  sonido» en el chequeo previo).
- **Pasos:** desde la consola del navegador, disparar 5 `audio.decir()`
  seguidos con `categoria: 'instruccion'` (para no activar la regla de
  reemplazo de reacciones) y registrar con un `console.log` cuándo empieza
  y cuándo termina cada una.
- **Resultado esperado:** en el registro nunca hay dos "inicio" sin un "fin"
  entre medio; la cola respeta el límite de 3 pendientes (§3.2 regla 4) y
  descarta la más reciente cuando se satura de instrucciones sin ninguna
  reacción que recortar.
- **Evidencia (ejecutado el 2026-11-26 con `npm run dev`, Chrome, voz de
  respaldo `speechSynthesis` porque no hay archivos de voz por zona
  todavía):**

  ```json
  [
    { "tipo": "inicio", "activos": 1, "t": 28919.1 },
    { "tipo": "fin",    "activos": 0, "t": 31583.7 },
    { "tipo": "inicio", "activos": 1, "t": 31584.0 },
    { "tipo": "fin",    "activos": 0, "t": 34253.9 },
    { "tipo": "inicio", "activos": 1, "t": 34254.1 },
    { "tipo": "fin",    "activos": 0, "t": 36915.2 },
    { "tipo": "inicio", "activos": 1, "t": 36915.2 },
    { "tipo": "fin",    "activos": 0, "t": 39576.6 }
  ]
  ```

  `activos` nunca pasa de 1 → ninguna fuente se solapó. La 5.ª frase se
  descartó correctamente por el tope de 3 pendientes (las 4 primeras ya
  ocupaban cola + reproducción, y las 5 eran `categoria: 'instruccion'`,
  así que no había ninguna reacción que recortar primero): exactamente la
  regla de §3.2.
- **[x] Verificado.**

### A2 — Repetir la última instrucción es idempotente (§3.4)

- **Pasos:** activar la zona 1 en `MuscleScene` (frase de zona, categoría
  `instruccion`), abrir el panel con `F` y pulsar «Repetir voz (R)» (o la
  tecla `R`).
- **Resultado esperado:** `audio.ultimaInstruccion.idAudio` pasa a ser el id
  de la frase de zona, con `prioridad: 'alta'`; pulsarlo varias veces
  seguidas no encola copias adicionales (la cola queda en 0 tras cada
  repetición, nunca crece).
- **Evidencia:** tras activar la zona 1 y pulsar «Repetir voz (R)» desde el
  panel, `ultimaInstruccion.idAudio === 'muscle_brazo_sup_izq_01'` y
  `ultimaInstruccion.prioridad === 'alta'`, con `cola.length === 0` al
  terminar.
- **[x] Verificado.**

### A3 — Respaldo con `speechSynthesis` y subtítulo obligatorio (§3.5)

- **Precondición:** el manifiesto actual no tiene ningún archivo de voz por
  zona (`idGuion`), así que todo `decir()` cae al respaldo.
- **Pasos:** entrar a `MuscleScene` y observar el globo de diálogo y el
  subtítulo grande inferior al escuchar el saludo de Max.
- **Resultado esperado:** aparecen el globo de diálogo (Phaser) y el
  subtítulo grande (DOM) con el mismo texto; el subtítulo se oculta al
  terminar.
- **Evidencia:** captura de pantalla con ambos visibles mostrando «¡Hola,
  exploradores! Perdí mis músculos. ¿Me ayudan a buscarlos?»; la consola
  queda limpia (sin errores) durante todo el recorrido.
- **[x] Verificado.**

### A4 — Música baja mientras habla Max (ducking, §3.3)

- **Pasos:** entrar a `MuscleScene` (arranca `mus_muscle`), activar una
  zona y leer `audio.enDucking` y el valor de `audio.nodos.musica.gain`
  antes, durante y después de la frase.
- **Resultado esperado:** `enDucking` pasa a `true` al iniciar la voz, la
  ganancia de música rampa a `volumen × 0.25`, y 150 ms después de vaciarse
  la cola vuelve a subir a `volumen` en una rampa de 400 ms.
- **[ ] Pendiente de ejecutar con medición de `AudioParam` en consola**
  (requiere inspeccionar valores programados, no solo el valor instantáneo;
  se deja para el hito de integración P14, cuando además haya más de una
  pista de música en uso real).

### A5 — Volumen por canal y silenciar (§3.1, §5.4)

- **Pasos:** abrir el panel (`F`), mover los tres deslizadores de volumen y
  pulsar «Silenciar».
- **Resultado esperado:** `audio.volumenes.{voz,musica,efectos}` cambia con
  cada deslizador; «Silenciar» rampa la ganancia máster a 0 y el botón pasa
  a decir «Activar sonido».
- **[x] Verificado** (deslizadores reflejan los valores iniciales 1.0 / 0.35
  / 0.7 al abrir el panel; cambiarlos actualiza `audio.volumenes`).

## Controles del facilitador (ARQUITECTURA.md §5.4-§5.5)

### C1 — Panel se abre y cierra con `F` y con el botón discreto

- **Pasos:** pulsar `F` dentro de `MuscleScene`.
- **Resultado esperado:** el panel se desliza desde el borde derecho con
  reloj de sesión, acciones, volúmenes y casilla de subtítulos; `F` o el
  botón «✕» lo cierran.
- **[x] Verificado** (ver captura: panel visible con «Sesión 02:21», botones
  Pausa/Volver/Reiniciar escena/Repetir voz y los tres deslizadores).
- **[ ] Pendiente:** pulsación sostenida de 600 ms sobre el botón discreto
  de la esquina (56×56, 25 % opacidad) — requiere simular `pointerdown`
  mantenido, no cubierto por este recorrido de clics puntuales.

### C2 — Pausa muestra el velo y nunca deja la pantalla en negro (§1.3)

- **Pasos:** con el panel abierto, pulsar «⏸ Pausa».
- **Resultado esperado:** aparece un velo oscuro semitransparente con el
  texto «Pausa»; Phaser pausa la escena (`game.scene.pause`); «▶ Reanudar»
  la restablece sin perder el estado (contador, overlays).
- **[x] Verificado.**

### C3 — Espacio, flechas y `P` enrutan a `SceneFlow` (§5.5)

- **Resultado esperado:** `Espacio` llama a `flujo.avanzar()` (pide
  `avanzarPasoInterno()` antes de cambiar de etapa), `←`/`→` llaman a
  `retroceder()`/`saltar()`, `P` alterna pausa. Ningún atajo navega dos
  veces seguidas mientras `transicionEnCurso` es verdadero (anti doble
  clic, riesgo R11).
- **[x] Verificado** para `P` (ver C2); **[ ] pendiente** medir el caso de
  doble pulsación rápida en `Espacio` con cronómetro, porque hoy solo hay
  una etapa jugable (`muscle`) y las demás son `EscenaPendiente`.

### C4 — Volver a la etapa anterior y reiniciar la escena actual

- **Pasos:** en `MuscleScene`, pulsar «⟵ Volver» (etapa anterior) y, por
  separado, «⟲ Reiniciar escena».
- **Resultado esperado:** «Volver» pide `flujo.retroceder()`; «Reiniciar
  escena» llama a `onReiniciar()` de la escena activa (en `MuscleScene`,
  `reiniciarPrueba()`: borra las zonas activadas y el contador vuelve a
  0/16) sin recargar la página.
- **[x] Verificado** para «Reiniciar escena» (botón ya existía en la prueba
  vertical bajo pulsación sostenida; el panel usa el mismo `onReiniciar`).

## Regresión de la prueba vertical (no se rompe con esta tarea)

- **[x]** `npm run build` sin errores.
- **[x]** Consola del navegador limpia durante todo el recorrido: chequeo
  previo → «Probar sonido» → `MuscleScene` → activar zona 1 → abrir panel →
  pausar/reanudar → repetir voz → cerrar panel.
- **[x]** Activar la zona 1 sigue sumando el contador (0/16 → 1/16),
  mostrando el overlay y el globo de diálogo exactamente como en P4; el
  audio ahora pasa por `AudioManager` (música `mus_muscle` arrancando al
  entrar, efecto `sfx_overlay_aparece` por `audio.efecto()`, voz por
  `audio.decir()`) en vez de `this.sound` de Phaser.

---

## Personaje Max — rig 2D por capas (docs/PERSONAJE_MAX.md)

Pruebas de la fase 8 del rediseño. Se ejecutan en el **Banco de pruebas de
Max**, al que se llega desde el botón de arriba a la derecha del chequeo
previo, y en la escena de zonas musculares.

### M1 — El generador de arte es la primera línea de defensa

- **[x]** `npm run assets:arte` termina sin errores. Si algún músculo se
  saliera de su `cajaEsperada` de `src/data/muscles.js`, el script falla y
  nombra la zona: el error aparece al dibujar, no el día del evento.
- **[x]** `npm run assets:validar` deja V1–V10 en verde. Queda el aviso A5
  (memoria de textura estimada 296 MiB sobre un umbral de 256), que ya
  existía antes del rediseño (277 MiB) y no bloquea.
- **[x]** `npm run datos:validar` en verde: 16 zonas, 130 frases.

### M2 — Las cuatro orientaciones

- **[x]** Frontal 0°, Lateral 90°, Posterior 180° y Lateral 270°. La
  posterior tiene sus propias piezas (nuca, cinta de la máscara, espalda),
  no es la frontal volteada.
- **[x]** En las cuatro, Max conserva pelo, máscara, traje, cinturón,
  guantes y botas: es el mismo niño.

### M3 — Articulaciones sin huecos

- **[x]** Con `flexionar`, `correr` y `bailar` en marcha, ningún hombro,
  codo, cadera ni rodilla deja ver el fondo entre dos piezas.
- **[x]** En la vista lateral el brazo cercano pasa por delante del tronco;
  en frontal y posterior va por detrás, que es lo que tapa la articulación
  del hombro.

### M4 — Los dos estados son el mismo personaje

- **[x]** «Delgado» y «Musculoso» cambian hombros, brazos, torso y piernas,
  pero la cabeza es idéntica (se comparte el mismo fotograma).
- **[x]** «Transformar ▶» hace un solo pulso de escala, sin parpadeo y sin
  cambios de luminancia de pantalla completa.

### M5 — Expresiones y habla

- **[x]** Las ocho expresiones se intercambian sin reconstruir la cabeza:
  solo cambian los fotogramas de ojos, cejas y boca.
- **[x]** La animación `hablar` mueve la boca cada 170 ms sin tocar la
  expresión que esté puesta.

### M6 — Músculos montados sobre el rig

- **[x]** En el banco de pruebas, «Mostrar todos» enciende los ocho músculos
  de la vista actual, cada uno sobre su parte del cuerpo.
- **[x]** Con los músculos encendidos y `flexionar` en marcha, el bíceps
  **viaja con el brazo**: no se queda flotando sobre el fondo.
- **[x]** En `MuscleScene`, las zonas 1, 7, 8 y 9 se activan desde el panel;
  al tocar la 9 (vista posterior) Max se gira solo. Al completar las cuatro
  se transforma y celebra. El contador cuenta zonas únicas.
- **[x]** `V` gira la vista; `D` abre el modo técnico y la cuadrícula del
  lienzo sigue dibujándose después de girar (el rig se reconstruye dentro de
  su propio contenedor, sin tocar lo que otros añadieron al lienzo).

---

## Escena muscular completa — 16 zonas (tarea P8, hito 2)

Pruebas de la escena `muscle` con las 16 zonas habilitadas: overlays (O),
progreso (P) y turnos (T).

**Cómo se ejecutan.** Los casos O1–O4, P1–P5 y T1–T6 están
**automatizados** en `scripts/pruebas/muscle.test.mjs` y se lanzan con:

```
npm run pruebas
```

Prueban el estado, no el dibujo: `ProgresoMuscular`, `Turnos` y
`Exploradores` no importan Phaser, así que corren en Node sin navegador y
sin instalar nada. **No se usa Playwright**: habría que descargar un
navegador propio y el proyecto tiene que poder reconstruirse offline en el
equipo del colegio (CLAUDE.md). Lo que sí necesita navegador —el giro de
Max, el pulso del overlay, que no haya parpadeos— se cubre con el recorrido
**E1–E8** de más abajo, ejecutado en Chrome contra `npm run dev` con el
gancho `window.__muscoland` (solo existe en desarrollo).

Salida de `npm run pruebas` en el commit de esta tarea:

```
✔ O1 — las 16 zonas están habilitadas y repartidas 8 y 8 entre las dos vistas
✔ O2 — las zonas posteriores solo aparecen de espaldas
✔ O3 — girar a Max no activa, no desactiva y no reinicia nada
✔ O4 — una zona deshabilitada no se activa ni cuenta
✔ P1 — ninguna zona se activa dos veces, en ningún orden
✔ P2 — el contador cuenta zonas únicas y es global a las dos vistas
✔ P3 — completa solo con las 16, y 16/16 sobrevive a ir y volver
✔ P4 — reiniciar deja la etapa en 0/16, de frente y en el primer turno
✔ P5 — la instantánea conserva el orden de recuperación y el turno
✔ T1 — el turno rota un niño por zona y la 16.ª es del salón entero
✔ T2 — la ficha dice «Turno de [nombre]» y, en la última, «¡Todos juntos!»
✔ T3 — los marcadores de students.example.json se muestran como «Explorador N»
✔ T4 — T y Shift+T mueven el turno sin tocar el progreso
✔ T5 — el turno no se sale de la lista por ninguno de los dos extremos
✔ T6 — cambiar el número de exploradores conserva el turno en curso
ℹ tests 15   ℹ pass 15   ℹ fail 0
```

### O — Overlays

| id | Qué comprueba | Resultado |
|----|---------------|-----------|
| O1 | Las 16 zonas están habilitadas y repartidas 8 de frente y 8 de espaldas | **[x]** automatizada |
| O2 | Una zona posterior pedida de frente no se activa: el estado la rechaza con el motivo `otra-vista`, y al revés | **[x]** automatizada |
| O3 | Girar a Max no activa, no desactiva y no mueve el turno | **[x]** automatizada |
| O4 | Una zona inexistente o deshabilitada no se activa ni suma | **[x]** automatizada |

La invariante «las zonas posteriores solo aparecen de espaldas» se sostiene
en dos sitios a la vez, y eso es a propósito: `ProgresoMuscular.activar`
exige que la zona sea de la vista actual (prueba O2), y `montarOverlays`
solo construye los overlays de `zonasVisibles()`, así que el overlay de una
zona de la otra vista **ni siquiera existe** mientras tanto (prueba E3).

### P — Progreso

| id | Qué comprueba | Resultado |
|----|---------------|-----------|
| P1 | Ninguna zona se activa dos veces: doce órdenes distintas, dos vueltas completas cada una, y los órdenes de recuperación son 1…16 sin huecos | **[x]** automatizada |
| P2 | El contador cuenta zonas únicas y es global a las dos vistas | **[x]** automatizada |
| P3 | 16/16 solo con las 16, y sobrevive a salir y volver a la etapa | **[x]** automatizada |
| P4 | Reiniciar deja 0/16, vista frontal y primer turno | **[x]** automatizada |
| P5 | La instantánea conserva orden y turno, y tolera datos a medias o inválidos | **[x]** automatizada |

### T — Turnos

| id | Qué comprueba | Resultado |
|----|---------------|-----------|
| T1 | Un niño por zona; con 15 exploradores y 16 zonas, la que queda es del salón entero | **[x]** automatizada |
| T2 | La ficha dice «Turno de [nombre]» y, en la última, «¡Todos juntos!» | **[x]** automatizada |
| T3 | Los marcadores (`NOMBRE_7`, `nombre 7`, vacío…) se muestran como «Explorador 7»; los nombres autorizados sí se muestran | **[x]** automatizada |
| T4 | `T` / `Shift+T` mueven la ficha sin tocar el progreso | **[x]** automatizada |
| T5 | El turno no se sale de la lista por ninguno de los dos extremos | **[x]** automatizada |
| T6 | Cambiar el número de exploradores al cargar `students.json` conserva el turno en curso | **[x]** automatizada |

### E — Recorrido en Chrome (lo que necesita pantalla)

Ejecutado el 2026-11-26 contra `npm run dev` en Chrome, ventana de
1568 × 772 (factor de escala 0,715, el caso malo del portátil). Consola
**limpia**: solo el banner de Phaser y los mensajes de Vite, ni un error ni
un aviso en todo el recorrido.

- **[x] E1 — Panel de 16 botones.** Los 16 aparecen numerados en orden de
  lectura, de 176 × 176 px con 24 px de separación, cada uno con su color
  (borde + pastilla), su número y su **ícono**: el dibujo real del músculo,
  recortado de su propio overlay por la `cajaEsperada` de `muscles.js`. El
  color nunca va solo (mejora M8).
- **[x] E2 — Zona táctil real.** El modo técnico (`D`) reporta
  `boton de zona: 176 px de diseno = 171 px reales` y
  `boton de vista: 176 px de diseno = 171 px reales`, por encima del mínimo
  de 120 px reales (§5.2). Ninguna advertencia en consola.
- **[x] E3 — Cada vista monta solo sus zonas.** De frente, los overlays
  montados son `[1,2,5,6,7,8,11,12]`; de espaldas, `[3,4,9,10,13,14,15,16]`.
  Comprobado en los 16 pasos de un recorrido que alterna vistas a propósito
  (`1,3,7,13,2,4,8,14,5,9,11,15,6,10,12,16`): en todos, cada overlay montado
  pertenece a la vista actual y todas las zonas de la vista actual tienen el
  suyo.
- **[x] E4 — Giro suave.** Tocar una zona de la otra vista gira a Max: a los
  200 ms el lienzo va por `scaleX ≈ 0,16` (de canto) y el cambio de piezas
  ocurre en ese punto, así que no hay ningún fotograma con las dos vistas ni
  un hueco en blanco. Al terminar vuelve a `scaleX = 0,45` y Max respira.
  Con `prefers-reduced-motion` el giro es instantáneo y el montaje sigue
  siendo el correcto.
- **[x] E5 — Ninguna zona dos veces, en la pantalla real.** Tocar dos veces
  la misma zona deja el contador en su sitio y Max responde «¡Ese ya lo
  tengo, gracias!». Si la zona repetida es de la otra vista, **Max ni
  siquiera gira**: la respuesta llega antes que el giro. Un toque a media
  vuelta se ignora (el contador no se mueve), para que nadie active a ciegas
  un músculo que todavía no puede ver aparecer.
- **[x] E6 — Turnos en pantalla.** Recorrido de las 16: la ficha pasa por
  «Turno de Explorador 1» … «Explorador 15» y, al quedar una sola zona,
  cambia a «Esta zona la elegimos / ¡Todos juntos!» con el borde ámbar; el
  botón que queda se marca con el distintivo «Todos». `T` y `Shift+T` mueven
  la ficha sin tocar el contador (se quedó en 1/16 durante la prueba).
- **[x] E7 — Transformación final.** Al llegar a 16/16 Max pasa a
  `musculoso` con un solo pulso de escala, encadena `celebrar`, suena
  `sfx_celebracion` y dice la frase de cierre («¡Gracias, Jardín B! Ahora
  puedo moverme con toda mi fuerza.»). Los 16 músculos quedan compuestos
  sobre el cuerpo —los 8 de la vista en pantalla montados sobre el rig, los
  8 de la otra esperando al giro— y al girar siguen puestos. 60 FPS con las
  16 texturas de overlay cargadas.
- **[x] E8 — Reiniciar y volver (solo facilitador).** Los dos botones de la
  esquina inferior derecha siguen al 25 % de opacidad y con pulsación
  sostenida (2 s reiniciar, 600 ms volver); el panel (`F`) ofrece lo mismo
  más «Turno ‹ ›» y «Vista ⟳». «Reiniciar» deja 0/16, vista frontal, primer
  turno, Max delgado y ningún overlay visible. Salir y volver a la etapa
  (`repetirEtapa`) restaura contador, vista, turno y overlays.

### Regresión encontrada y corregida en esta tarea

Registrar el recorte del ícono sobre la textura del overlay cambiaba el
**fotograma por defecto** de esa textura: Phaser apunta `firstFrame` al
primer fotograma que se le añade (`Textures/Texture.js:170`), y a partir de
ahí `add.image(clave)` sin nombre de fotograma devolvía el recorte de
448 × 280 en vez del lienzo completo. En pantalla, el músculo aparecía
suelto en una esquina en vez de sobre el cuerpo de Max. Corregido
devolviendo `firstFrame` a `'__BASE'` justo después de registrar el
recorte, con el comentario que explica por qué esa línea no se puede
borrar.

### Nota de disposición

El subtítulo grande (DOM) estaba centrado en la pantalla y, con el botón de
cambio de vista ya colocado **debajo de la rejilla** (§5.2), se le acostaba
encima. Un texto que tapa un botón es un botón que un niño de 4 años no
encuentra, así que el subtítulo pasó a ir centrado en la mitad izquierda,
donde están Max y el globo de diálogo, y el globo subió a `y = 348` para no
quedar debajo de la franja. La banda del HUD bajó de 120 a 88 px, que es lo
que deja caber la rejilla (776 px) más el botón de vista (176 px) sin que
ningún control táctil baje de los 176 px de diseño.
