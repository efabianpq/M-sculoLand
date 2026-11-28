# MuscoLand — Plan de pruebas

Este documento recoge las pruebas manuales y semiautomatizadas del
proyecto, con un caso por riesgo de `docs/ARQUITECTURA.md` §7 y por fila de
`docs/ESPECIFICACION.md` §15. Se amplía en cada tarea: la P5 añadió las
pruebas de **audio y controles del facilitador**, la fase 8 del rediseño de
Max las del **rig por capas**, la P8 las de **overlays, progreso y turnos**
de la escena muscular completa y la P10 las del **circuito frontal de
movimiento** (últimas dos secciones, con 31 casos automatizados en
`npm run pruebas`).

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

- **[x]** `npm run arte` y `npm run arte:overlays` terminan sin errores. Si algún músculo se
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

---

## Circuito frontal de movimiento — 5 retos (tarea P10, hito 3)

Pruebas de la escena `movement`: los datos de los retos (R), el motor del
circuito (C) y la perspectiva de la pista (G).

**Cómo se ejecutan.** Los casos R1–R5, C1–C9 y G1–G2 están **automatizados**
en `scripts/pruebas/movement.test.mjs` y se lanzan con `npm run pruebas`.
Prueban el estado y los datos, no el dibujo: `ChallengeRunner`,
`Perspectiva`, `movementChallenges.js` y `guion.js` no importan Phaser, así
que corren en Node sin navegador. Lo visual se cubre con el recorrido
**M1–M9** de más abajo, hecho en Chrome contra `npm run dev` con el gancho
`window.__muscoland` (solo existe en desarrollo).

Además, `npm run datos:validar` bloquea la compilación si el circuito deja
de durar entre 7 y 9 minutos, si un reto se queda sin instrucción, tiempo,
respuesta o alternativa de bajo impacto, si una animación declarada no
existe, si un paso lateral usa el lado anatómico en vez del de pantalla, o
si una zona posterior se ilumina sin su espejo.

### R — Los datos de los cinco retos

| id | Qué comprueba | Resultado |
|----|---------------|-----------|
| R1 | Cada reto tiene instrucción de voz, tiempos de las cuatro fases, respuesta visual y alternativa de bajo impacto | **[x]** automatizada |
| R2 | El circuito completo dura entre 7 y 9 minutos a ritmo normal, con margen para dos extensiones del facilitador | **[x]** automatizada |
| R3 | Toda zona iluminada se puede dibujar de frente: las posteriores solo por pares espejo (§4.2) | **[x]** automatizada |
| R4 | Todos los ids de audio del circuito existen en `guion.js` y ninguno se repite | **[x]** automatizada |
| R5 | Toda animación declarada existe en `maxAnimaciones.js` y los pasos solo usan `ladoPantalla` | **[x]** automatizada |

### C — El motor del circuito (`ChallengeRunner`)

| id | Qué comprueba | Resultado |
|----|---------------|-----------|
| C1 | Cada reto recorre presentación → (movimiento → respuesta) × rondas → respiración, y el circuito acaba en una sola celebración | **[x]** automatizada |
| C2 | El recorrido real tarda lo que dicen los datos (472 s) y acaba con los 5 retos y la energía al 100 % | **[x]** automatizada |
| C3 | La energía del equipo solo sube, nunca baja, en todo el recorrido | **[x]** automatizada |
| C4 | Saltar un reto no penaliza: la energía no baja y el circuito acaba lleno aunque se salten los cinco | **[x]** automatizada |
| C5 | Extender alarga el tiempo de moverse y de respirar, nunca la instrucción, y jamás acorta | **[x]** automatizada |
| C6 | Entre dos retos siempre hay una pausa para respirar | **[x]** automatizada |
| C7 | La instantánea conserva energía y retos, vuelve al inicio del reto y tolera datos inválidos | **[x]** automatizada |
| C8 | Reiniciar vuelve al primer reto y a cero de energía | **[x]** automatizada |
| C9 | Un tic enorme (pestaña que vuelve del fondo) cruza varias fases sin perder ningún aviso ni comerse tiempo | **[x]** automatizada |

### G — La perspectiva de la pista

| id | Qué comprueba | Resultado |
|----|---------------|-----------|
| G1 | El obstáculo crece y baja sin retrocesos del punto de fuga a los pies de Max, y pasar de largo sigue siendo válido | **[x]** automatizada |
| G2 | Las líneas de la pista salen del punto de fuga, llegan al borde inferior y están centradas en Max a su profundidad | **[x]** automatizada |

### M — Recorrido en Chrome (lo que necesita pantalla)

Ejecutado el 2026-11-27 contra `npm run dev` en Chrome, ventana de
1568 × 726 (factor de escala 0,673). Consola **limpia**: ni un error ni un
aviso de la aplicación; el único mensaje propio es el informativo de
`AudioManager` avisando de que `mus_movement` todavía es un tono de prueba.

- **[x] M1 — Los cinco retos, de principio a fin.** Recorrido completo con
  el reloj acelerado: 30 cambios de fase en el orden esperado, los cinco
  retos cerrados, HUD en «¡Circuito completo!» y la barra al 100 %.
- **[x] M2 — Cada reto tiene las cuatro cosas.** Voz (globo + subtítulo),
  anillo «tiempo para moverse» contando, respuesta visible de Max (salta,
  esquiva, corre, se agacha, baila) y la alternativa de bajo impacto en la
  tarjeta del facilitador, visible todo el tiempo sin abrir ningún panel.
- **[x] M3 — Obstáculos en perspectiva.** La valla, los conos, la meta, la
  barrera y las notas salen del punto de fuga (a la derecha, nunca detrás
  del cuerpo de Max) y crecen a paso constante hasta sus pies; al superarlos
  pasan de largo desvaneciéndose, sin taparle la pantalla a nadie.
- **[x] M4 — La barrera obliga a agacharse.** Su borde inferior queda en
  `y = 252` y la coronilla de Max va de 198 (de pie) a 272 (agachado),
  medido sobre el rig: pasa por encima de él agachado y por debajo de él de
  pie. Con la altura inicial (`y = 462`) la barra le cruzaba la cara.
- **[x] M5 — Efecto espejo y huellas.** En el reto de pasos laterales Max se
  desplaza a `x = 1220` cuando el paso es «derecha» (origen 960): el MISMO
  lado de la pantalla al que se mueven los niños. La huella de ese lado se
  enciende y la otra se queda tenue.
- **[x] M6 — Conexión músculo-movimiento.** Durante cada reto se iluminan
  con suavidad las zonas que trabajan (4 al saltar y al correr, 3 al
  esquivar y al agacharse, 5 al bailar) y Max lo dice en una frase corta.
  Las pantorrillas, que son zonas posteriores, caen sobre las dos piernas
  correctas gracias al montaje por zona espejo.
- **[x] M7 — Energía cooperativa.** Sube de 20 en 20 % con cada reto
  cerrado, enciende una marca por reto y nunca baja; al llegar al final
  cambia a ámbar. Saltarse retos la deja igual de llena.
- **[x] M8 — Controles del facilitador.** Los cinco botones de la esquina
  están al 25 % de opacidad, exigen pulsación sostenida y, al pasar el
  puntero, escriben qué hacen («mantener pulsado: extender el reto 15 s»).
  Por teclado: `E` extiende 15 s, `Espacio` pasa al siguiente reto sin salir
  de la etapa (y solo deja pasar de etapa cuando ya no quedan retos), `R`
  repite la instrucción y `A` acelera el reloj **solo** con el modo técnico
  encendido.
- **[x] M9 — `prefers-reduced-motion`.** Las zonas se quedan en un brillo
  fijo (sin latido), el anillo de respiración no late y la barra sube sin
  animación. El circuito avanza igual.

### Regresiones encontradas y corregidas en esta tarea

1. **La barra de energía no se llenaba nunca.** La escena llama a
   `BarraEnergia.establecer()` en cada fotograma; al no recordar el destino
   de la subida en curso, cada llamada cancelaba el tween anterior y creaba
   otro, y como Phaser procesa los tweens nuevos al principio del fotograma
   siguiente, ninguno llegaba a avanzar. La barra se quedaba en cero
   mientras la energía subía al 100 %. Corregido guardando `destino` aparte
   de `valor` y saliendo temprano cuando no cambia nada.
2. **El reloj del circuito se comía tiempo en los tics grandes.** `tic()`
   recortaba el sobrante a la duración de la fase siguiente «por seguridad»:
   un tic de 60 s avanzaba solo 32 s de fases. Corregido arrastrando el
   sobrante entero; la red de seguridad de verdad es el contador de cambios.
   Lo detectó la prueba C9.
3. **La respuesta de Max se decía encima del reto siguiente.** La respuesta
   se dispara con un retardo (espera a que le llegue el obstáculo); si el
   facilitador saltaba de fase mientras ese retardo estaba en el aire, Max
   decía su frase sobre la instrucción del reto nuevo. Corregido cancelando
   el temporizador en cada cambio de fase, y cortando la voz al saltar de
   reto o reiniciar.

### Notas de disposición

- Las **huellas** se apoyaban en la línea de suelo y se salían por el borde
  inferior de la pantalla; suben 36 px y la flecha pasa a ir encima del pie.
- La **tarjeta del facilitador** se metía debajo de la franja del subtítulo
  grande (DOM, abajo a la izquierda, hasta dos líneas de 56 px). Ahora
  termina en `y = 786` y sus textos están acotados a dos líneas por
  `datos:validar`. Mientras no haya voces grabadas el subtítulo es
  obligatorio y puede tapar unos segundos la huella izquierda; con las
  grabaciones puestas el subtítulo deja de ser obligatorio y el problema
  desaparece.
- El **fondo** `bg_movement_front` es todavía un placeholder (una cuadrícula
  gris con su nombre escrito). Mientras lo sea, la escena dibuja su propia
  pista por código y no usa el archivo, con el mismo criterio con el que
  `AudioManager` se salta la música de prueba; cuando el manifiesto diga
  `final`, se usa el archivo y la pista se dibuja encima.
- **Rendimiento**: 60 FPS con los siete overlays cargados, el modo técnico
  encendido y el reloj a x8. Las primeras medidas dieron 30-45 fps, pero
  eran ruido del navegador automatizado: repetidas sin captura de pantalla
  en curso, tanto `muscle` como `movement` vuelven a 60.
