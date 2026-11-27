# MuscoLand — Plan de pruebas

Este documento recoge las pruebas manuales y semiautomatizadas del
proyecto, con un caso por riesgo de `docs/ARQUITECTURA.md` §7 y por fila de
`docs/ESPECIFICACION.md` §15. Se amplía en cada tarea; esta entrega (tarea
P5) añade las pruebas de **audio y controles del facilitador**.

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
