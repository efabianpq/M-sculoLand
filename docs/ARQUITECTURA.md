# MuscoLand — Arquitectura técnica

**Estado:** propuesta para aprobación (tarea P1).
**Alcance:** actividad educativa puntual y no comercial, una sola sesión
presencial de 25–33 minutos con ~15 niños de 4 años en el Colegio Colorín
Colorado, Jardín B.
**Documentos relacionados:** `CLAUDE.md`, `docs/ESPECIFICACION.md`
(secciones 5–9, 11, 14–17, 19, 20), `docs/PLAN_CONSTRUCCION.md`.

Este documento define los contratos que debe respetar todo el código
posterior (prompts P2 a P17). No contiene código de la aplicación: define
interfaces, esquemas de datos, reglas de validación y procedimientos de
prueba.

Principio rector: **simple y proporcional**. La aplicación se ejecuta una
vez, en un computador conocido, sin internet. Lo que no sirva a esa sesión
queda fuera. No hay backend, API remota, base de datos, cuentas, analítica,
telemetría, pagos ni recursos de internet en ejecución.

---

## 0. Decisiones fijadas en P1

| # | Decisión | Valor aprobado | Consecuencia |
|---|----------|----------------|--------------|
| D1 | Lienzo común vertical | **1536 × 2048** (3:4), pivote en la línea de suelo | Cuerpo y 16 overlays comparten sistema de coordenadas; la alineación queda garantizada por construcción |
| D2 | Persistencia | **localStorage con diálogo al reabrir** | «Continuar donde quedamos» nunca restaura en silencio; sin datos personales en el almacenamiento |
| D3 | Lanzador | **`iniciar.bat` sirve `dist/` y abre Chrome en modo kiosco** | Pantalla completa real, perfil aislado, sin barras ni avisos; resuelve el problema de `file://` |
| D4 | Turnos y nombres | **Rotación automática con override manual** | Ficha «Turno de [nombre]»; sin `students.json` muestra «Explorador 1…15»; la zona 16 es «¡todos juntos!» |

Decisiones de ingeniería derivadas, tomadas en este documento:

| # | Decisión | Valor |
|---|----------|-------|
| D5 | Fuente única de verdad del estado | `EstadoGlobal` observable; las escenas no guardan progreso propio |
| D6 | Navegación | Solo `SceneFlow` cambia de etapa; ninguna escena llama a `scene.start` |
| D7 | Audio | Web Audio API con tres buses de ganancia; cola de voz FIFO de una sola fuente |
| D8 | Coordenadas | Todo en espacio de lienzo (px de 1536×2048), convertido por una sola función |
| D9 | Teclado | Un único listener en `window` dentro de `Atajos.js`, enrutado a la escena activa |
| D10 | Lateralidad | `lado` siempre es el lado anatómico de Max, nunca el lado de la pantalla |

---

## 1. Contrato común de escenas y navegación

### 1.1 Las nueve etapas

Corresponden al flujo de la sección 9.1 de la especificación y a las
duraciones de la sección 2.

| # | `id` | Escena | Duración objetivo | ¿Saltable? | Progreso interno |
|---|------|--------|-------------------|------------|------------------|
| 0 | `boot` | `BootScene` — diagnóstico y chequeo previo | — | no | pasos del semáforo |
| 1 | `intro` | `IntroScene` — video composite del colegio | 1:30–2:30 | sí | tiempo del video |
| 2 | `dialogo` | `DialogueScene` — Max perdió sus músculos | 1 min | sí | 3–4 parlamentos |
| 3 | `muscle` | `MuscleScene` — 16 zonas musculares | 8–10 min | sí | 0–16 zonas únicas |
| 4 | `movement` | `MovementFrontScene` — circuito frontal | 7–9 min | sí | 0–5 retos |
| 5 | `nutrition` | `NutritionScene` — alimentación variada | 3–4 min | sí | grupos en el plato |
| 6 | `hydration` | `HydrationScene` — hidratación | 1–2 min | sí | 1 acción |
| 7 | `sleep` | `SleepScene` — descanso | 1–2 min | sí | 1 acción |
| 8 | `finale` | `FinalScene` — celebración y diplomas | 2–3 min | no | repaso opcional |

El orden está declarado en `src/config/game.json` (clave `etapas`), no en el
código. Reordenar o desactivar una etapa es un cambio de datos.

### 1.2 El contrato

Toda escena extiende `Phaser.Scene` y además cumple este contrato. Lo que
Phaser ofrece (`init`, `preload`, `create`, `shutdown`) se usa internamente;
el contrato es la superficie que `SceneFlow` conoce.

```
EscenaMuscoLand
├── static meta = {
│     id, orden, titulo,
│     duracionObjetivoSeg,
│     assetsRequeridos: [ 'id_del_manifiesto', ... ],
│     musica: 'mus_muscle',
│     permiteSaltar: true,
│     tienePasosInternos: true
│   }
│
├── onEntrar(ctx)            // ctx = { estado, audio, datos, flujo, origen }
│                            // origen: 'avance' | 'retroceso' | 'salto'
│                            //       | 'reinicio' | 'restauracion'
├── onSalir(motivo)          // mismos valores que origen, más 'apagado'
├── onPausar()               // congela temporizadores propios
├── onReanudar()
├── onReiniciar()            // vuelve al inicio de ESTA etapa
│
├── avanzarPasoInterno()     // -> true si consumió un paso interno;
│                            //    false si la etapa terminó y toca avanzar
├── estaCompleta()           // -> boolean; alimenta el indicador del panel
├── accionFacilitador(a)     // acciones propias de la escena (ej. 'vista')
│
├── serializar()             // -> objeto plano para EstadoGlobal
└── restaurar(instantanea)   // reconstruye la vista desde EstadoGlobal
```

**Reglas obligatorias** (las verifica la revisión de código de cada hito):

1. **El estado vive en `EstadoGlobal`, no en la escena.** `onEntrar` siempre
   reconstruye la pantalla leyendo el estado. Así, volver atrás y adelante
   muchas veces nunca pierde progreso ni duplica overlays.
2. **Ninguna escena cambia de etapa.** Nada de `this.scene.start(...)`: se
   pide `ctx.flujo.avanzar()`. Con eso, la navegación del facilitador y la
   automática recorren exactamente el mismo camino, y solo hay un lugar donde
   pueda fallar.
3. **Temporizadores y animaciones solo con `this.time` y `this.tweens`.**
   Prohibido `setTimeout`, `setInterval` y `requestAnimationFrame` sueltos:
   Phaser limpia los suyos al cerrar la escena, los otros sobreviven y
   producen voces y animaciones fantasma. Es el error más probable al saltar
   de etapa en vivo.
4. **Ningún listener en `window`.** El teclado llega por `accionFacilitador`.
5. **Sin posiciones mágicas.** Toda coordenada sale de `src/data/*.js` o de
   `Lienzo.aPantalla()`.
6. **`onSalir` detiene la voz en curso** y suelta los nodos DOM que creó.
7. **Audio solo por `AudioManager`.** Ninguna escena construye un `Audio()`.

### 1.3 Ciclo de vida sobre Phaser

`SceneFlow` usa `stop` + `start` (no `sleep`), porque el estado no vive en la
escena y así cada entrada arranca limpia.

```
flujo.irA('movement', 'salto')
  │
  ├─ 1. si hay transición en curso -> se ignora (anti doble clic)
  ├─ 2. audio.detenerVoz()
  ├─ 3. fundido a negro 300 ms (siempre el mismo negro, sin destellos)
  ├─ 4. escenaActual.onSalir('salto')  ->  scene.stop()
  ├─ 5. estado.set('etapaActual', 'movement')  ->  se persiste
  ├─ 6. scene.start('movement') -> create() -> onEntrar({origen:'salto'})
  ├─ 7. restaurar(instantanea) si esa etapa ya tenía progreso
  ├─ 8. audio.musica('mus_movement', { crossfadeMs: 600 })
  └─ 9. fundido de entrada 300 ms; se libera el cerrojo de transición
```

Pausa y reanudación usan `scene.pause()` / `scene.resume()` de Phaser más
`onPausar` / `onReanudar` para lo que Phaser no congela: el video HTML5, la
cola de voz, el reloj de sesión y la capa DOM. La pausa muestra un velo
translúcido con la palabra «Pausa» a 96 px; nunca deja la pantalla en negro,
para que los niños no crean que se apagó.

### 1.4 API de `SceneFlow`

```
flujo.avanzar()            // pide avanzarPasoInterno(); si da false, etapa+1
flujo.retroceder()         // etapa-1, origen 'retroceso'
flujo.irA(id, origen)      // salto directo a cualquier etapa
flujo.repetirEtapa()       // onSalir + onEntrar conservando el progreso
flujo.reiniciarEtapa()     // onReiniciar(): borra el progreso de ESA etapa
flujo.reiniciarTodo()      // estado limpio, vuelve a 'boot'
flujo.pausar() / flujo.reanudar()
flujo.etapa()              // { id, indice, total: 9, titulo }
flujo.puedeAvanzar()       // false durante una transición
```

### 1.5 Navegación manual del facilitador

La clave de diseño está en la barra espaciadora: **«siguiente» significa lo
que el adulto espera que signifique**. En el circuito de movimiento avanza al
siguiente reto, no se salta la escena entera; solo cuando ya no quedan retos
pasa de etapa.

| Acción del adulto | Entrada | Efecto |
|-------------------|---------|--------|
| Siguiente | `Espacio` o botón | `avanzarPasoInterno()`; si devuelve `false`, etapa siguiente |
| Volver | `←` | Etapa anterior, con su progreso intacto |
| Saltar | `→` | Etapa siguiente aunque la actual esté incompleta |
| Ir a una etapa | `Ctrl+1…9` o lista del panel | Salto directo (también desde el menú técnico de `boot`) |
| Repetir instrucción | `R` | Solo audio: vuelve a decir la última instrucción |
| Repetir etapa | botón del panel | Reentra conservando el progreso acumulado |
| Reiniciar etapa | botón con pulsación de 2 s | Borra el progreso de esa etapa y reentra |
| Pausa | `P` | Pausa todo y muestra el velo «Pausa» |
| Turno siguiente / anterior | `T` / `Shift+T` | Mueve la ficha de turno sin tocar el progreso |

Protecciones, porque el adulto opera de pie, frente a 15 niños, con un mouse
inalámbrico:

- Mientras hay una transición en curso, toda navegación se ignora. Un doble
  clic en «siguiente» no se come una etapa.
- Lo destructivo (reiniciar etapa, reiniciar todo, borrar datos guardados)
  exige mantener pulsado 2 segundos, con un anillo de progreso visible.
- `reiniciar` nunca aparece en la interfaz de los niños: vive en el panel
  oculto (sección 5), como pide la especificación 5.3.
- Retroceder a `muscle` después de completarla **no** deshace la
  transformación final de Max: el estado manda, y 16/16 sigue siendo 16/16.

---

## 2. Estado global y persistencia

### 2.1 `EstadoGlobal`

Un almacén observable mínimo, sin librerías: un objeto plano, `obtener(ruta)`,
`establecer(ruta, valor)` y `suscribir(ruta, callback)`. Cada escritura emite
el cambio y marca la persistencia como pendiente. El HUD (contador de zonas,
ficha de turno, reloj) se suscribe; nadie consulta en bucle.

```
estado = {
  esquema: 1,                     // versión del formato guardado
  guardadoEn: 1764172800000,      // epoch ms de la última escritura

  etapaActual: 'muscle',
  etapasVisitadas: ['boot', 'intro', 'dialogo', 'muscle'],
  pausado: false,

  // --- escena muscular ---
  vista: 'frontal',               // 'frontal' | 'posterior'
  zonas: {
    'brazo_sup_izq':  { activada: true,  orden: 1, turno: 0 },
    'pecho':          { activada: true,  orden: 2, turno: 1 },
    'abdomen':        { activada: false, orden: null, turno: null }
    // ... las 16
  },
  zonasActivadas: 2,              // derivado, se recalcula al restaurar
  transformacionFinal: false,     // true al llegar a 16/16

  // --- turnos (D4) ---
  turno: { indice: 1, total: 15, modo: 'individual' },  // 'grupal' en la 16

  // --- circuito de movimiento ---
  reto: { indice: 0, completados: [] },

  // --- cuidado de Max ---
  plato: { frutas: 0, verduras: 0, proteinas: 0, lacteos: 0, golosinas: 0 },
  platoItems: ['food_banano', 'food_brocoli'],
  hidratacion: { completada: false },
  sueno: { completada: false },

  // --- preferencias del equipo, no de los niños ---
  audio: { voz: 1.0, musica: 0.35, efectos: 0.7,
           silencio: false, subtitulos: false },
  accesibilidad: { movimientoReducido: false },   // inicializado con
                                                  // prefers-reduced-motion
  facilitador: { panelVisible: false, depuracion: false },
  reloj: { inicioMs: 1764172800000, acumuladoPausaMs: 0 }
}
```

`zonasActivadas` y `transformacionFinal` son derivados: se recalculan desde
`zonas` al restaurar, para que un archivo guardado a medias nunca muestre un
contador que no corresponde a los overlays visibles.

### 2.2 Qué NO entra en el estado (ni en localStorage)

Esta es la parte que protege a los niños, y es una regla de arquitectura, no
una buena intención:

- **Nunca** un nombre de pila. El estado guarda `turno.indice`, un número. El
  nombre se resuelve en tiempo de render leyendo `students.json`, que está
  fuera de git. Si alguien inspecciona el localStorage del equipo del colegio
  después de la actividad, no encuentra un solo dato de un menor.
- Nada de fechas de nacimiento, fotos, audio de los niños, desempeño,
  capacidad física, cuántas veces alguien no quiso participar, ni marcas de
  tiempo por niño.
- Nada de identificadores de equipo, navegador o sesión que sirvan para
  rastrear: no hay `sesionId` aleatorio porque no hay nada que correlacionar.
- Nada sale del equipo: no hay `fetch` a ningún host en todo el código de
  producción. La única excepción autorizada son las rutas relativas del
  propio servidor local.

### 2.3 Persistencia (D2)

| Aspecto | Decisión |
|---------|----------|
| Medio | `localStorage`, clave única `muscoland.sesion` |
| Formato | JSON del estado completo menos `facilitador.panelVisible` |
| Cuándo | Al cambiar de etapa y al completar un paso; escritura con retardo de 500 ms para no escribir 16 veces seguidas |
| Validez | 12 horas. Más viejo, se descarta y se limpia la clave |
| Versión | Si `esquema` no coincide con el de la app, se descarta sin avisar |
| Al reabrir | Diálogo grande con dos botones ≥120 px |
| Borrado | Botón «Borrar datos guardados» en el panel del facilitador |
| Fallo | Si `localStorage` no está disponible (modo incógnito, política), la app sigue funcionando solo en memoria y lo reporta en el chequeo previo |

El diálogo de reapertura muestra información suficiente para que el adulto
decida en cinco segundos, lo cual es el punto de no restaurar en silencio:

```
┌──────────────────────────────────────────────────────┐
│  Encontramos una sesión guardada                     │
│                                                      │
│  Etapa:     3 de 9 — Reconstrucción de músculos      │
│  Progreso:  7 de 16 zonas · turno 8 de 15            │
│  Guardada:  hoy a las 9:42 a.m. (hace 6 minutos)     │
│                                                      │
│  ┌────────────────────────┐ ┌──────────────────────┐  │
│  │ Continuar donde        │ │ Empezar de nuevo     │  │
│  │ quedamos               │ │                      │  │
│  └────────────────────────┘ └──────────────────────┘  │
└──────────────────────────────────────────────────────┘
```

«Empezar de nuevo» limpia la clave antes de arrancar, así que el ensayo del
día anterior no puede aparecer a mitad de la actividad real.

La restauración entra siempre por `irA(etapaGuardada, 'restauracion')`, de
modo que la escena pasa por el mismo `onEntrar` + `restaurar` que cualquier
otra entrada. No hay un segundo camino de inicialización que mantener.

---

## 3. AudioManager

El audio es el riesgo operativo más alto del proyecto: si Max no se escucha o
dos voces se pisan, la actividad se cae frente a los niños. Por eso es el
único subsistema con una API cerrada y obligatoria.

### 3.1 Canales

Web Audio API, un solo `AudioContext`, tres buses de ganancia independientes
hacia el máster:

```
  voz    ──> GainNode(voz)     ─┐
  musica ──> GainNode(musica)  ─┼──> GainNode(master) ──> destination
  efectos──> GainNode(efectos) ─┘
```

- **voz**: `AudioBufferSourceNode`, una sola fuente activa en todo momento.
  Volumen inicial 1.0.
- **musica**: `MediaElementAudioSourceNode` sobre un `<audio loop>`, porque
  las pistas son largas y decodificarlas a buffer gastaría memoria sin
  ganar nada. Volumen inicial 0.35.
- **efectos**: buffers cortos, varios simultáneos permitidos (máximo 4; el
  quinto se descarta en silencio). Volumen inicial 0.7.

Todos los cambios de volumen usan `linearRampToValueAtTime` con 120 ms
mínimo: un cambio instantáneo de ganancia produce un chasquido audible en
parlantes de salón.

Niveles de producción para la grabación de voz: voz normalizada a −16 LUFS
con pico en −3 dBFS; música mezclada 10–12 dB por debajo. Con eso, los
volúmenes por defecto de arriba ya suenan correctos y el adulto casi nunca
necesita tocar los deslizadores.

### 3.2 Cola de voz sin solapamiento

```
audio.decir(idAudio, {
  categoria: 'instruccion' | 'reaccion',
  prioridad: 'alta' | 'normal',
  texto: 'Lo que dice Max',      // para subtítulo y respaldo de voz
  alTerminar: fn
})
```

Reglas de la cola:

1. Una sola fuente de voz activa. Si llega una voz mientras otra suena, **se
   encola**; no se mezcla nunca.
2. `prioridad: 'alta'` entra al frente de la cola (no interrumpe la frase en
   curso, que quedaría cortada a media palabra: espera a que termine y pasa
   primera).
3. **Las reacciones se reemplazan, no se acumulan.** Si ya hay una reacción
   pendiente y llega otra, la nueva sustituye a la vieja. Sin esta regla, 16
   clics rápidos en el panel dejarían a Max hablando solo durante un minuto,
   que es exactamente lo que pasa cuando un niño descubre que los botones
   suenan.
4. La cola se limita a 3 elementos; más allá, se descartan las reacciones y
   se conservan las instrucciones.
5. `audio.detenerVoz()` vacía la cola y corta la fuente con un `fade` de
   80 ms (cortar en seco también chasquea).
6. Cada entrada registra su `texto`, de modo que el subtítulo y el respaldo
   de voz salen del mismo lugar.

### 3.3 Música que baja cuando habla Max (ducking)

```
voz empieza     ──> musica: valor -> valor × 0.25   (rampa 250 ms)
cola vacía      ──> espera 150 ms de guarda
                ──> musica: valor × 0.25 -> valor   (rampa 400 ms)
```

La guarda de 150 ms evita el bombeo: entre dos frases encoladas la música no
sube y baja, se queda abajo hasta que Max termina de hablar de verdad. El
factor 0.25 se aplica sobre el volumen que el adulto haya elegido, así que
bajar la música manualmente sigue funcionando.

En `SleepScene` el ducking se reduce a 0.6 y la música es una nana: ahí el
fondo es parte del mensaje pedagógico y no debe desaparecer.

### 3.4 Repetir la última instrucción

`audio.repetirUltima()`:

1. Solo recuerda entradas con `categoria: 'instruccion'`. Pulsar `R` repite
   «¡Saltemos cinco veces como ranas!», no el «¡qué chistoso!» que Max dijo
   después. Esta distinción es la que hace útil el botón.
2. Vacía la cola y vuelve a reproducir esa instrucción con prioridad alta.
3. Si no hay ninguna instrucción todavía, no hace nada y no suena ningún
   error (un «bip» de error frente a los niños es peor que no hacer nada).
4. Es idempotente: pulsar `R` tres veces no encola tres repeticiones.

### 3.5 Respaldo con `speechSynthesis`

> **Revisión de la docente (hallazgo 10 del encargo).** Los subtítulos se
> retiraron del juego: «no son necesarios, retirarlos del juego, recuerda
> que son niños de 4 años que no leen todavía». Lo que desaparece es la
> franja grande de texto que esta sección describe (`.subtitulo-max`, su
> casilla en el panel del facilitador y la banda `subtituloDom` de
> `src/config/zonasSeguras.json`). Todo lo demás de §3.5 sigue en pie: cada
> entrada de la cola conserva su `texto`, porque es lo que el respaldo de
> `speechSynthesis` pronuncia cuando no hay audio grabado, y los huecos de
> voz se siguen registrando para el modo técnico. Léase esta sección
> entendiendo «subtítulo» como «el texto que viaja con la entrada», no como
> una franja en pantalla.


Para ensayos y como plan B el día del evento (mejora M4). La especificación
12 es explícita: útil en prototipo, **nunca** dependencia crítica.

Cadena de decisión al llamar `decir(id)`:

```
¿existe el buffer del archivo de voz?           -> reproducir
   no ↓
¿hay texto en guion.js para ese id?             -> speechSynthesis
   no ↓
registrar el hueco en el modo técnico y mostrar
el subtítulo durante 2,5 s sin voz
```

Detalles que hacen que no se rompa:

- Voz preferida `es-CO`; si no existe, cualquier `es-*`; si no hay ninguna
  voz española, se usa la voz por defecto con `lang = 'es-CO'`.
- `rate: 0.9`, `pitch: 1.1` (Max es alegre), `volume` = volumen del canal voz.
- `speechSynthesis` no garantiza el evento `end`. Se envuelve en un
  temporizador de seguridad de `max(2500 ms, palabras × 380 ms)`: si no
  avisa, la cola avanza igual. Sin esto, un fallo del motor de voz congela
  todos los diálogos siguientes.
- El ducking de música se aplica igual, con el mismo mecanismo.
- **Mientras el respaldo está activo, el subtítulo es obligatorio**, sin
  importar la preferencia, porque la voz sintética en un salón con 15 niños
  se entiende mal.
- El chequeo previo informa cuántos audios de voz faltan y el modo técnico
  los lista por id. El adulto se entera antes de empezar, no en vivo.

### 3.6 Desbloqueo de audio

Chrome exige un gesto del usuario antes de permitir audio. Se resuelve en
tres capas:

1. **El botón «Comenzar» del chequeo previo** (`BootScene`) es el gesto
   oficial: llama a `ctx.resume()`, reproduce un buffer silencioso de una
   muestra y arranca el `<audio>` de música con `volume = 0`. A partir de
   ahí el contexto queda vivo para toda la sesión.
2. **Tono de prueba audible** en el chequeo previo (mejora M3): el adulto
   pulsa un botón grande «Probar sonido» y oye un acorde de 1,2 s más una
   frase de Max. Verificar que el audio funciona **oyéndolo** es la única
   comprobación que vale; un semáforo verde no prueba que los parlantes del
   salón estén encendidos y con volumen.
3. **Red de seguridad**: un listener de un solo uso en `pointerdown` y
   `keydown` sobre `window` que reintenta `ctx.resume()`. Cubre el caso de
   abrir la app sin el lanzador.

El lanzador añade `--autoplay-policy=no-user-gesture-required`, pero las tres
capas se mantienen: el ensayo puede ocurrir sin el lanzador, y la app no debe
depender de un parámetro de línea de comandos para sonar.

### 3.7 IDs de audio estables

Los ids son contrato (especificación 12) y viven en `src/data/guion.js` junto
con el texto. El manifiesto mapea id → archivo. Un id nunca se renombra: si
cambia la grabación, cambia el archivo.

| Familia | Patrón | Ejemplos |
|---------|--------|----------|
| Intro y diálogo | `intro_NN`, `dialogo_NN` | `intro_01`, `dialogo_03` |
| Zona muscular | `muscle_<zona>_<variante>` | `muscle_pecho_01`, `muscle_pecho_02` |
| Reto de movimiento | `movement_<reto>_NN` | `movement_jump_01`, `movement_dance_01` |
| Alimentación | `nutrition_<grupo>_NN` | `nutrition_frutas_01` |
| Hidratación / sueño | `hydration_NN`, `sleep_NN` | `hydration_01`, `sleep_02` |
| Final | `finale_NN` | `finale_01` |
| Música | `mus_<etapa>` | `mus_muscle`, `mus_sleep` |
| Efectos | `sfx_<nombre>` | `sfx_overlay_aparece`, `sfx_celebracion` |

`scripts/validar-datos.mjs` falla si hay ids duplicados, si un id usado en
una escena no existe en `guion.js`, o si una frase pasa de 12 palabras.

---

## 4. Lienzo común, manifiesto de assets y validador

### 4.1 El lienzo común (D1)

El riesgo número uno del proyecto es que los 16 overlays no coincidan con el
cuerpo de Max. La respuesta no es «medir con cuidado», es **eliminar la
posibilidad**: cuerpo y overlays son imágenes del mismo tamaño exacto, con el
mismo pivote, y se dibujan en la misma posición. Si el arte está bien en su
archivo, está bien en pantalla. No hay nada que ajustar.

```
  LIENZO COMÚN  1536 × 2048  (3:4)        pivote = (0.5, 0.9668)
  ┌──────────────────────────────┐ y=0      es decir x=768, y=1980
  │                              │
  │          ·  cabeza  ·        │ y=100 ..  440
  │        ╭────────────╮        │ hombros    520
  │   ╭──╮ │   pecho    │ ╭──╮   │ pecho      520 .. 800
  │   │  │ ╰────────────╯ │  │   │
  │   │br│ │  abdomen   │ │br│   │ abdomen    800 .. 1060
  │   ╰──╯ ╰────────────╯ ╰──╯   │
  │   (ant)   ╷cadera╷   (ant)   │ cadera    1060 .. 1180
  │        ╭──┴──╮╭──┴──╮        │
  │        │muslo││muslo│        │ muslo     1180 .. 1560
  │        ╰──┬──╯╰──┬──╯        │ rodilla   1560 .. 1620
  │         ╭─┴─╮╭───┴╮          │
  │         │pan││pant│          │ pantorr.  1620 .. 1860
  │         ╰─┬─╯╰─┬──╯          │
  │  ─────────┴─────┴─────────   │ LÍNEA DE SUELO  y = 1980
  │        (sombra, 68 px)       │
  └──────────────────────────────┘ y=2048
       x=0        x=768        x=1536
                 eje de simetría
```

| Parámetro | Valor | Por qué |
|-----------|-------|---------|
| Tamaño | 1536 × 2048 | 3:4 deja espacio para brazos abiertos y capa sin recortes |
| Pivote | `(0.5, 0.9668)` = `(768, 1980)` | Los pies quedan clavados al suelo: al transformarse Max o cambiar de vista, no salta verticalmente |
| Eje de simetría | `x = 768` | Una zona `der` es la `izq` reflejada: `x' = 1536 − x`. El generador de arte produce el par de un solo dibujo |
| Línea de suelo | `y = 1980` | Los 68 px restantes son sombra, que puede desbordar el pivote |
| Escala base en escena | `0.45` → 691 × 922 px | Deja 120 px arriba para el HUD y 38 px abajo; cada escena puede declarar la suya en `game.json` |
| Posición en `MuscleScene` | `(800, 1042)` | Max centrado en la mitad izquierda; el panel de 16 botones ocupa la derecha |

Una sola función hace todas las conversiones, y por eso no hay posiciones
mágicas en ninguna escena:

```
Lienzo.aPantalla(punto, { escala, origen })  // lienzo -> píxeles de escena
Lienzo.aLienzo(punto,   { escala, origen })  // inversa, para depurar clics
Lienzo.espejo(punto)                         // x -> 1536 − x
```

Sobre este lienzo se monta el **rig 2D por capas** del personaje: un árbol de
contenedores que reproduce el esqueleto de `src/data/maxRig.js`, con los
overlays musculares colgados de la pieza que les toca en vez de una capa
suelta. El contrato del lienzo no cambia; el rig vive dentro de él. Está
documentado en `docs/PERSONAJE_MAX.md`.

### 4.2 Lateralidad: la trampa de izquierda y derecha (D10)

En el mapa de la especificación 5.1, «brazo superior izquierdo» es el brazo
izquierdo **de Max**. En vista frontal, Max mira a los niños, así que su
brazo izquierdo aparece a la **derecha** de la pantalla. Confundir esto
produce un error que nadie nota en el código y que la docente ve en dos
segundos.

Regla, verificada por el validador:

- `lado: 'izq' | 'der'` en `muscles.js` es **siempre** el lado anatómico de
  Max.
- En vista **frontal**, `izq` se dibuja en `x > 768`; `der` en `x < 768`.
- En vista **posterior**, se invierte: `izq` en `x < 768`.
- La pulsera de la mejora M8 (roja a la izquierda de Max, azul a la derecha)
  acompaña al cuerpo en las dos vistas y enseña lateralidad.
- Para el efecto espejo del circuito (mejora M9), donde Max debe moverse
  hacia el mismo lado de la pantalla que los niños, se usa un campo
  **distinto**, `ladoPantalla`, en `movementChallenges.js`. Son dos conceptos
  y llevan dos nombres; nunca se reutiliza uno por el otro.

### 4.3 Esquema de `src/data/muscles.js`

Las 16 zonas, dirigidas por datos, sin nada hardcodeado en la escena:

```
{
  id: 'brazo_sup_izq',          // estable; nunca cambia
  numero: 1,                    // el que ve el niño en el botón
  nombreInterno: 'Brazo superior izquierdo',
  etiquetaInfantil: 'Brazo de arriba',
  palabraNueva: 'bíceps',       // opcional, la decide la docente
  vista: 'frontal',             // 'frontal' | 'posterior'
  lado: 'izq',                  // anatómico de Max (4.2)
  overlay: 'overlay_01_brazo_sup_izq',   // id del manifiesto
  color: '#E8552D',
  icono: 'ui_icono_brazo',
  ancla: [1120, 640],           // px de lienzo: destello, partículas, globo
  cajaEsperada: [1030, 520, 180, 300],   // x, y, w, h en px de lienzo
  zonaTactil: [1000, 500, 240, 340],     // área clicable sobre el cuerpo
  audio: ['muscle_brazo_sup_izq_01', 'muscle_brazo_sup_izq_02'],
  retosQueLaUsan: ['dance']     // para la mejora M6
}
```

Anclas y cajas **ya ajustadas contra el arte real** del personaje (lo que
esta sección dejaba previsto para P7). Las zonas `der` son el espejo exacto
respecto a `x = 768`:

| N.º | Zona | Vista | Ancla (lienzo) | Caja esperada |
|-----|------|-------|----------------|---------------|
| 1 | Brazo superior izq. | frontal | 1054, 726 | 950, 584, 208, 286 |
| 2 | Brazo superior der. | frontal | 482, 726 | 378, 584, 208, 286 |
| 3 | Brazo posterior izq. | posterior | 482, 726 | 378, 584, 208, 286 |
| 4 | Brazo posterior der. | posterior | 1054, 726 | 950, 584, 208, 286 |
| 5 | Antebrazo izq. | frontal | 1116, 936 | 1046, 838, 142, 196 |
| 6 | Antebrazo der. | frontal | 420, 936 | 348, 838, 142, 196 |
| 7 | Pecho | frontal | 768, 650 | 524, 526, 488, 250 |
| 8 | Abdomen | frontal | 768, 936 | 606, 822, 324, 230 |
| 9 | Espalda superior | posterior | 768, 636 | 544, 496, 448, 280 |
| 10 | Espalda inferior | posterior | 768, 946 | 614, 834, 308, 226 |
| 11 | Muslo izq. | frontal | 872, 1366 | 788, 1178, 168, 380 |
| 12 | Muslo der. | frontal | 664, 1366 | 580, 1178, 168, 380 |
| 13 | Isquiotibial izq. | posterior | 664, 1366 | 580, 1178, 168, 380 |
| 14 | Isquiotibial der. | posterior | 872, 1366 | 788, 1178, 168, 380 |
| 15 | Pantorrilla izq. | posterior | 664, 1692 | 592, 1588, 148, 208 |
| 16 | Pantorrilla der. | posterior | 872, 1692 | 796, 1588, 148, 208 |

El esqueleto que produce estas cajas vive en `src/data/maxRig.js` y el
generador de arte comprueba al exportar que cada músculo dibujado cabe
dentro de la suya: la regla V7 se cumple por construcción, pero sigue
verificándose de verdad. Ver `docs/PERSONAJE_MAX.md`.

Las zonas 15 y 16 van en vista posterior, como decide el plan de
construcción, para no mostrar gemelos como si se vieran de frente
(especificación 5.1).

### 4.4 Nombres de archivo

Reglas pensadas para Windows y para la web a la vez:

- `snake_case`, solo ASCII, sin espacios, sin tildes, sin eñes, en minúscula.
- Prefijo por familia: `max_`, `overlay_NN_`, `bg_`, `food_`, `ui_`, `voz_`,
  `mus_`, `sfx_`, `video_`.
- Los overlays llevan el número de zona con dos dígitos:
  `overlay_07_pecho.png`. Así ordenan bien en el explorador de archivos.
- **El `id` del manifiesto es eterno.** Cuando llegue el arte definitivo,
  se reemplaza el archivo y se cambia `estado` a `final`; el id no se toca y
  por tanto `muscles.js` y `guion.js` no cambian. Esto es lo que permite que
  los placeholders y el arte final sean intercambiables sin tocar código.
- Windows no distingue mayúsculas y el servidor sí: el validador compara el
  nombre real del directorio carácter por carácter, para que un
  `Max_Frontal.png` no funcione en el portátil del desarrollo y falle el día
  del evento.

### 4.5 `docs/asset-manifest.json`

```
{
  "esquema": 1,
  "lienzo": {
    "ancho": 1536,
    "alto": 2048,
    "pivote": [0.5, 0.9668],
    "ejeSimetria": 768,
    "lineaSuelo": 1980,
    "escalaBase": 0.45
  },
  "assets": [
    {
      "id": "max_frontal_delgado",
      "tipo": "personaje",
      "ruta": "assets/characters/max/skinny/max_frontal_delgado.png",
      "ancho": 1536, "alto": 2048,
      "lienzoComun": true,
      "requiereAlfa": true,
      "vista": "frontal",
      "estado": "placeholder",
      "usadoPor": ["muscle", "movement", "nutrition"]
    },
    {
      "id": "overlay_07_pecho",
      "tipo": "overlay",
      "ruta": "assets/muscles/front/overlay_07_pecho.png",
      "ancho": 1536, "alto": 2048,
      "lienzoComun": true,
      "requiereAlfa": true,
      "zona": 7,
      "vista": "frontal",
      "estado": "placeholder"
    },
    {
      "id": "voz_muscle_pecho_01",
      "tipo": "voz",
      "ruta": "assets/audio/voice/voz_muscle_pecho_01.mp3",
      "idGuion": "muscle_pecho_01",
      "estado": "placeholder",
      "opcional": true
    },
    {
      "id": "video_intro",
      "tipo": "video",
      "ruta": "assets/video/intro_colorin.mp4",
      "estado": "pendiente",
      "opcional": true,
      "planB": "intro animada en Phaser"
    }
  ]
}
```

`opcional: true` significa «si falta, hay plan B y la app arranca»: el
validador avisa pero no falla. Los assets esenciales (cuerpo, overlays,
fondos, UI) no son opcionales.

### 4.6 Reglas del validador (`scripts/validar-assets.mjs`)

Node puro, sin navegador. Devuelve código de salida distinto de cero si hay
algún error, para poder encadenarlo en `npm run build`.

**Errores (bloquean):**

| # | Regla |
|---|-------|
| V1 | Todo asset no opcional del manifiesto existe en el disco |
| V2 | El nombre en disco coincide carácter por carácter con la ruta del manifiesto (incluidas mayúsculas) |
| V3 | No hay `id` ni `ruta` duplicados |
| V4 | Todo PNG con `lienzoComun: true` mide exactamente 1536 × 2048 |
| V5 | Todo PNG con `requiereAlfa: true` tiene canal alfa real (no RGB disfrazado de RGBA) |
| V6 | Ningún overlay es totalmente opaco: si su alfa mínima es 255 en toda la imagen, taparía a Max por completo |
| V7 | La caja de píxeles no transparentes de cada overlay cae dentro de su `cajaEsperada` de `muscles.js` con tolerancia de ±24 px |
| V8 | El lado de cada overlay concuerda con su `lado` y `vista` según la regla 4.2 (centroide del alfa a un lado u otro de `x = 768`) |
| V9 | Hay exactamente 16 overlays, con los números 1 a 16 sin huecos ni repetidos |
| V10 | Todo `idGuion` referenciado por un audio existe en `guion.js` |

**Avisos (no bloquean):**

| # | Regla |
|---|-------|
| A1 | Un asset `opcional` falta: se nombra el plan B que entrará en su lugar |
| A2 | Hay archivos en `public/assets` que no están en el manifiesto (arte huérfano) |
| A3 | Un id de voz no tiene archivo: se usará `speechSynthesis` y se exige texto en `guion.js` |
| A4 | Un PNG pesa más de 1,5 MB o un audio más de 2 MB |
| A5 | Memoria de textura estimada por encima de 256 MiB (ver riesgo R6) |

**Reporte**: tabla en consola con totales por tipo, cuántos `placeholder` y
cuántos `final`, peso total y memoria de textura estimada. La regla V7 es la
que de verdad protege el proyecto: convierte «los overlays están
desalineados» de un hallazgo visual a un error de compilación.

---

## 5. Escalado, zonas táctiles y modo facilitador

### 5.1 Escalado a 1920 × 1080

```
Phaser: { scale: { mode: Phaser.Scale.FIT,
                   autoCenter: Phaser.Scale.CENTER_BOTH,
                   width: 1920, height: 1080 } }
```

Todo se diseña en coordenadas de 1920 × 1080 y Phaser escala proporcional,
con bandas negras si la relación de aspecto no coincide. Negro fijo, nunca
animado: una banda que cambia de color sería un destello.

El problema real no es el canvas, es la **capa DOM**: subtítulos, panel del
facilitador y diálogos son HTML (más nítidos y más simples que el texto de
Phaser para esto), y el HTML no se escala solo. Solución: un único módulo
`CapaDom` que se suscribe al evento `resize` de la escala de Phaser y aplica
al contenedor el mismo factor:

```
contenedor.style.width  = '1920px'
contenedor.style.height = '1080px'
contenedor.style.transform = `translate(-50%, -50%) scale(${factor})`
contenedor.style.left = '50%'
contenedor.style.top  = '50%'
```

Con eso, un texto declarado a 48 px en el HTML mide exactamente lo mismo que
un texto de 48 px dentro del canvas, en cualquier pantalla, y hay un solo
lugar donde el alineamiento DOM/canvas puede romperse.

### 5.2 Zonas táctiles

La regla de la especificación es ≥120 px, y hay una trampa: los 120 px son
**reales en pantalla**, no de diseño. En la TV de 1920 × 1080 el factor es 1
y coinciden; en un portátil de 1366 × 768 (donde se va a ensayar) el factor
es 0,711 y un botón de 120 px de diseño mide 85 px reales.

| Regla | Valor |
|-------|-------|
| Mínimo real exigido | 120 px |
| Mínimo de diseño | **176 px** (120 / 0,711 = 168,8, redondeado hacia arriba) para cumplir también a 1366 × 768 |
| Separación entre zonas táctiles | ≥24 px de diseño |
| Texto | ≥48 px de diseño; títulos ≥72 px |
| Contraste | ≥4,5:1, verificado con los colores de `muscles.js` |
| Color | Nunca el único portador de información: siempre color + número + ícono (mejora M8) |

En desarrollo, una aserción recorre los elementos interactivos tras cada
`resize` y escribe en consola una advertencia con el tamaño real de cualquiera
que baje de 120 px. Barato, y detecta la regresión el día que alguien ajuste
una posición.

Esa cifra decide la disposición del panel de 16 botones de `MuscleScene`:
en 2 columnas × 8 filas los botones ocuparían 376 × 1 576 px de diseño y no
caben en 1 080 de alto. La disposición aprobada es **4 columnas × 4 filas**
de 176 × 176 px con 24 px de separación: 776 × 776 px, que entran de sobra en
la mitad derecha de la pantalla. Max queda en la izquierda, centrado en
`x = 800`; los números van en orden de lectura y el botón de cambio de vista
va debajo de la rejilla.

### 5.3 Accesibilidad y seguridad visual (M14)

- **Máximo 3 destellos por segundo**, regla de CLAUDE.md. En la práctica:
  ninguna animación de brillo repite por debajo de 333 ms, ninguna tiene más
  de dos pulsos, y no hay cambios de luminancia superiores al 25 % en pantalla
  completa. La lista de animaciones con su duración y número de pulsos vive en
  `docs/test-plan.md` y se revisa en cada hito.
- `prefers-reduced-motion` inicializa `accesibilidad.movimientoReducido`;
  con él activo, las animaciones de aparición se reducen a un fundido de
  200 ms y se eliminan los rebotes elásticos. El panel del facilitador lo
  puede activar a mano si algún niño lo necesita.
- Nada de temblor de cámara ni de movimiento visual brusco
  (especificación 6.1).
- El velo de pausa y los fundidos de transición usan siempre el mismo negro
  al 85 % de opacidad.

### 5.4 Modo facilitador (tecla `F`)

Panel DOM oculto, 420 px de ancho, deslizándose desde el borde derecho,
fondo oscuro translúcido. Fuera de la vista de los niños mientras está
cerrado, y con `aria-hidden` y `inert` cuando no está visible.

Se abre de dos formas: con `F`, o con un botón discreto de 56 × 56 px en la
esquina inferior derecha al **25 % de opacidad que exige una pulsación
sostenida de 600 ms**. Un niño que toque la esquina por curiosidad no abre
el panel; el adulto que quiera abrirlo lo logra sin buscar el teclado.

Contenido:

```
┌─ MuscoLand · facilitador ──────────────── [×] ─┐
│  Sesión 12:34          Etapa 3 de 9            │
│  Reconstrucción de músculos  ·  7/16 zonas     │
│                                                │
│  [ ← Volver ]  [ ⏸ Pausa ]  [ Siguiente → ]    │
│  [ ⟲ Repetir etapa ]  [ 🔊 Repetir voz (R) ]   │
│                                                │
│  Ir a la etapa:                                │
│  (1)Intro (2)Diálogo (3)Músculos (4)Circuito   │
│  (5)Comida (6)Agua (7)Sueño (8)Final           │
│                                                │
│  Turno:  8 de 15   [ ‹ anterior ] [ siguiente ›]│
│  Vista:  [ Frontal ] [ Posterior ]      (V)    │
│                                                │
│  Voz      ▓▓▓▓▓▓▓▓▓▓ 100 %                     │
│  Música   ▓▓▓▓░░░░░░  35 %                     │
│  Efectos  ▓▓▓▓▓▓▓░░░  70 %      [ Silenciar ]  │
│                                                │
│  [ ] Subtítulos grandes      [ ] Menos movim.  │
│  [ ] Modo técnico (D)                          │
│                                                │
│  ── zona de riesgo (mantener pulsado 2 s) ──   │
│  [ Reiniciar esta etapa ]                      │
│  [ Reiniciar todo ]  [ Borrar datos guardados ]│
└────────────────────────────────────────────────┘
```

El reloj de sesión es solo para el adulto: ayuda a cumplir los 25–33 minutos
y a decidir si salta una etapa. Nunca se muestra a los niños, y no se guarda
en ningún registro.

### 5.5 Atajos de teclado

Un solo listener de `keydown` en `window`, dentro de `src/app/Atajos.js`,
que resuelve el atajo y llama a `SceneFlow` o a `accionFacilitador`. Las
escenas no escuchan el teclado.

| Tecla | Acción | Ámbito |
|-------|--------|--------|
| `F` | Mostrar/ocultar el panel | global |
| `Espacio` | Siguiente paso o siguiente etapa | global |
| `←` / `→` | Etapa anterior / siguiente | global |
| `Ctrl+1…9` | Ir a la etapa N | global |
| `R` | Repetir la última instrucción | global |
| `P` | Pausa / reanudar | global |
| `M` | Silenciar todo | global |
| `S` | Subtítulos | global |
| `T` / `Shift+T` | Turno siguiente / anterior | global |
| `D` | Modo técnico: cuadrícula del lienzo, bordes de overlay, anclas, FPS | global |
| `1…9`, `0`, `Q W E R T Y` | Activar zona 1…16 | solo `muscle` |
| `V` | Cambiar vista frontal/posterior | solo `muscle` |
| `Esc` | Salir del modo kiosco | lo maneja Chrome |

Reglas: los atajos se ignoran durante una transición y cuando el foco está
en un campo de texto. `Ctrl` y `Alt` se reservan para la navegación global,
de modo que los dígitos sueltos quedan libres para las zonas, que es el atajo
que el adulto va a usar de verdad durante ocho minutos seguidos.

El modo técnico (`D`) dibuja la cuadrícula del lienzo cada 128 px, el borde y
el id de cada overlay, un punto en cada ancla, la caja de cada zona táctil,
los FPS y la lista de assets o voces que faltaron. Es la herramienta con la
que se verifica el hito 1.

---

## 6. Lanzamiento offline en Windows

### 6.1 Por qué `file://` no sirve

Abrir `index.html` con doble clic falla, y conviene tenerlo escrito para que
nadie lo intente el día del evento:

- Los módulos ES se cargan con las reglas de CORS. Desde `file://` el origen
  es opaco, así que Chrome bloquea el `import` con
  `Access to script at 'file:///...' from origin 'null' has been blocked by
  CORS policy`. La pantalla queda en blanco.
- `fetch('config/game.json')` falla por lo mismo, de modo que no habría
  configuración de colegio ni manifiesto.
- El cargador de Phaser usa XHR y tropieza igual.

Conclusión: hace falta un origen HTTP. Como no puede haber dependencias ni
internet, el proyecto trae su propio servidor.

### 6.2 `scripts/servidor.mjs`

Node puro (`node:http`, `node:fs`, `node:path`), cero dependencias, unas 120
líneas. Requisitos:

| Requisito | Detalle |
|-----------|---------|
| Raíz | `dist/` por defecto; `--raiz=.` para desarrollo |
| Enlace | **solo `127.0.0.1`**, nunca `0.0.0.0`: la app no se expone a la red del colegio |
| Puerto | primero libre entre 5180 y 5190 |
| MIME | mapa explícito para `.html .css .js .mjs .json .png .webp .svg .mp3 .ogg .m4a .mp4 .webm .woff2 .ico` |
| `Range` | **obligatorio** para el MP4: Chrome pide rangos al reproducir video; sin respuesta `206 Partial Content` el video puede no iniciar ni permitir avanzar |
| Caché | `Cache-Control: no-store`, para que un ensayo no quede sirviendo assets viejos tras regenerarlos |
| Seguridad | resolver la ruta y verificar que siga dentro de la raíz (bloquea `../`); solo `GET` y `HEAD` |
| Reserva | ruta desconocida sin extensión → `index.html`; con extensión → `404` legible |
| Arranque | escribe la URL y su PID en `.muscoland-servidor.txt` e imprime la URL en consola |
| Cierre | `SIGINT` y `SIGTERM` cierran limpio y borran ese archivo |

### 6.3 `iniciar.bat` (D3)

```
 1. cd /d "%~dp0"                      (funciona con doble clic)
 2. node --version                     si falla -> mensaje claro y pause
 3. existe dist\index.html             si no -> «ejecute npm run build»
 4. start /min  node scripts\servidor.mjs
 5. esperar hasta 10 s a .muscoland-servidor.txt y leer la URL y el PID
 6. buscar el navegador, en este orden:
      %ProgramFiles%\Google\Chrome\Application\chrome.exe
      %ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe
      %LocalAppData%\Google\Chrome\Application\chrome.exe
      %ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe
 7. lanzar y esperar a que se cierre
 8. taskkill /PID <pid del servidor>  y borrar el archivo temporal
```

Parámetros del navegador, cada uno por una razón concreta:

| Parámetro | Para qué |
|-----------|----------|
| `--kiosk` | Pantalla completa real: sin barra de direcciones, sin pestañas, sin botón de cerrar al alcance de un niño |
| `--user-data-dir="%TEMP%\muscoland-perfil"` | Perfil limpio y aislado: sin extensiones, sin sesiones abiertas del adulto, sin «¿restaurar páginas?», sin marcadores |
| `--autoplay-policy=no-user-gesture-required` | El video y el audio pueden arrancar solos (las tres capas de desbloqueo de 3.6 se mantienen igual) |
| `--no-first-run --no-default-browser-check` | Sin diálogos de bienvenida |
| `--disable-component-update --disable-background-networking --disable-sync` | Chrome no intenta salir a internet ni se actualiza a mitad de la actividad |
| `--disable-features=Translate,MediaRouter` | Sin barra de traducción ni búsqueda de dispositivos de transmisión |
| `--start-fullscreen --window-position=0,0` | Arranca en la pantalla correcta si hay dos (TV más portátil) |

Se entregan tres archivos por lotes, para que nadie tenga que recordar
comandos:

- **`iniciar.bat`** — lo del evento: sirve `dist/` y abre en kiosco.
- **`ensayo.bat`** — `npm run dev` y Chrome en ventana normal, con
  herramientas de desarrollo disponibles.
- **`apagar.bat`** — red de seguridad: mata el servidor si quedó vivo.

### 6.4 Lista de verificación del equipo (va al manual del facilitador)

El software está bien y la actividad se cae igual si el portátil se duerme a
los seis minutos. Por eso esto es parte de la arquitectura de entrega:

- Windows: plan de energía «Alto rendimiento», pantalla y suspensión en
  «Nunca», protector de pantalla desactivado.
- Asistente de concentración en «Solo alarmas»: sin notificaciones sobre la
  pantalla completa.
- Escala de pantalla al 100 % y resolución 1920 × 1080 en la salida HDMI.
- Volumen del sistema al 70–80 % y parlantes externos probados con el tono
  del chequeo previo.
- Mouse inalámbrico con pila nueva, o pantalla táctil calibrada.
- Wi-Fi **apagado** durante el ensayo final: es la prueba de que todo es
  local.
- `dist/` compilada y copiada al equipo del evento; el ensayo se hace con esa
  misma carpeta, no con `npm run dev`.

---

## 7. Riesgos técnicos y cómo se prueba cada uno

Severidad: **A** = tumba la actividad, **M** = se nota y hay que improvisar,
**B** = molesto.

| # | Riesgo | Sev. | Mitigación arquitectónica | Cómo se prueba |
|---|--------|------|---------------------------|----------------|
| R1 | Los 16 overlays no coinciden con el cuerpo de Max | A | Lienzo común 1000 × 1250, pivote y eje de simetría compartidos (4.1); overlays recortados del MISMO PNG del Max musculoso sobre el que se pegan (`npm run arte:overlays`) | `npm run assets:validar` con las reglas V4, V7 y V8; hoja de contacto `docs/capturas-arte/overlays-hoja-de-contacto.png`, con la diferencia medida contra la base musculosa; modo técnico `D` con la cuadrícula y los bordes sobre Max |
| R2 | El navegador bloquea el audio y Max no se escucha | A | Tres capas de desbloqueo (3.6) más `--autoplay-policy` en el lanzador | Abrir con `iniciar.bat`, pulsar «Probar sonido» y **oír** el tono y una frase; repetir abriendo sin el lanzador para verificar la red de seguridad |
| R3 | Dos voces de Max se solapan | A | Cola FIFO de una sola fuente, reacciones que se reemplazan, tope de 3 (3.2) | Prueba automatizable en consola: disparar 5 `decir()` seguidos y comprobar en el registro que nunca hay dos fuentes activas; prueba manual de 16 clics rápidos en el panel de zonas |
| R4 | `file://` deja la pantalla en blanco | A | Servidor local propio y lanzador (6.1, 6.2) | Doble clic en `index.html` y registrar el error de CORS en `docs/test-plan.md` como comportamiento conocido; luego abrir con el lanzador y verificar consola limpia |
| R5 | Falta el MP4 de la intro o el códec no se reproduce | M | `opcional: true` en el manifiesto e intro animada en Phaser como plan B (M4); `Range` en el servidor | Renombrar el MP4 y verificar que entra el plan B sin errores; con el MP4 presente, reproducir, pausar, avanzar y comprobar que termina pasando a `dialogo` |
| R6 | Memoria de textura: 17 PNG de 1536 × 2048 ocupan 12 MiB de VRAM cada uno (1536×2048×4 bytes), ~204 MiB en total | M | Aviso A5 del validador con el total estimado; si en el equipo real se cae de 30 FPS o se pasa de 256 MiB, se activa el recorte: el SVG fuente sigue siendo del tamaño del lienzo, el PNG se exporta recortado y el manifiesto guarda `recorte: [x, y, w, h]`, con lo que la alineación se mantiene por construcción | Medir FPS con el modo técnico en el portátil del evento, con las 16 zonas activas y Max en movimiento; `npm run assets:validar` reporta el total. **Decisión diferida a P14**: hasta entonces los overlays son del tamaño del lienzo, como pide P3 |
| R7 | Touch impreciso: los niños no aciertan los botones | M | 176 px de diseño (≥120 px reales incluso a 1366 × 768), 24 px de separación, color + número + ícono (5.2) | Aserción en consola que advierte de cualquier elemento interactivo por debajo de 120 px reales; prueba táctil con un botón grande en el chequeo previo; medición en la pantalla real del salón |
| R8 | Chrome se cierra a mitad de la escena muscular | M | Estado en `localStorage` y diálogo «Continuar donde quedamos» (2.3) | Activar 5 zonas, cerrar la pestaña, reabrir, elegir «Continuar» y verificar que vuelven las 5 zonas, la vista, el turno y los volúmenes; repetir eligiendo «Empezar de nuevo» y verificar que la clave queda limpia |
| R9 | Destellos o movimiento que afecten a un niño sensible | A | Máximo 3 por segundo, ningún pulso por debajo de 333 ms, `prefers-reduced-motion`, sin temblor de cámara (5.3) | Inventario de animaciones en `docs/test-plan.md` con duración y número de pulsos; grabar 10 s de la transformación final y del final de la celebración y contar los pulsos fotograma a fotograma |
| R10 | Un dato de un menor queda guardado o expuesto | A | `students.json` fuera de git, solo el índice de turno en el estado, cero `fetch` externos (2.2) | `git check-ignore -v src/config/students.json`; inspeccionar `localStorage` tras una sesión completa y verificar que no hay un solo nombre; buscar en el código `fetch(`, `XMLHttpRequest`, `http://` y `https://` y comprobar que no queda ninguna llamada a un host externo |
| R11 | El facilitador se salta una etapa con un doble clic | M | Cerrojo de transición y pulsación sostenida en lo destructivo (1.5) | Doble clic rápido en «siguiente» y verificar que avanza una sola etapa; pulsar «Reiniciar etapa» 1 s y verificar que no pasa nada |
| R12 | `speechSynthesis` sin voz en español en el equipo del colegio | M | Cadena `es-CO` → `es-*` → voz por defecto, temporizador de seguridad y subtítulo obligatorio (3.5) | En el equipo real, listar `speechSynthesis.getVoices()` y anotar el resultado en el plan de pruebas; probar con la voz desactivada y verificar que el subtítulo aparece y la cola sigue avanzando |
| R13 | Chrome pregunta, actualiza o traduce durante la actividad | M | Perfil dedicado y parámetros de 6.3 | Ensayo completo con `iniciar.bat` en el equipo del evento, una semana antes y el mismo día, sin tocar el mouse durante 30 minutos |
| R14 | La actividad se alarga y los niños se dispersan | M | Reloj de sesión y «saltar etapa» en el panel (5.4); duraciones objetivo por etapa (1.1) | Ensayo cronometrado de punta a punta con un adulto haciendo de facilitador: objetivo 25–33 minutos |
| R15 | Voces o animaciones fantasma al cambiar de etapa | M | Solo `this.time` y `this.tweens`; `onSalir` detiene la voz (1.2, regla 3) | Recorrer las 9 etapas hacia adelante y hacia atrás dos veces y verificar consola limpia, sin audio superpuesto ni animaciones de la escena anterior |
| R16 | El panel del facilitador queda abierto frente a los niños | B | Se cierra con `F` o con `Esc`; cierre automático a los 45 s sin interacción | Abrir el panel, esperar 45 s y verificar que se cierra solo |

### 7.1 Qué se automatiza y qué se prueba a mano

Dado que es una actividad puntual, no se monta infraestructura de pruebas de
navegador. La cobertura automática se concentra donde es barata y donde el
error es silencioso:

| Comando | Cubre |
|---------|-------|
| `npm run assets:validar` | R1, R6 (medición), y parte de R5 y R12 (huecos de voz) |
| `npm run datos:validar` | Ids de audio duplicados, 16 zonas únicas, frases de más de 12 palabras, alternativa de bajo impacto en cada reto |
| `npm run build` | Que no haya imports rotos ni assets inexistentes |

Todo lo demás es el plan de pruebas manual de `docs/test-plan.md`, con un
caso por fila de la tabla de riesgos y por fila de la sección 15 de la
especificación. Cada caso lleva id, precondición, pasos, resultado esperado y
casilla de verificado; se ejecuta completo en el hito 4 (P14) y otra vez en el
equipo del evento antes de la actividad.

---

## 8. Estructura de archivos

Respeta la sección 9.2 de la especificación y añade los módulos que este
documento introduce (marcados con `+`).

```
muscoland/
├── index.html
├── package.json            Vite y Phaser 3 con versiones fijadas
├── vite.config.js
├── iniciar.bat             +  evento: sirve dist/ y abre Chrome en kiosco
├── ensayo.bat              +  desarrollo: npm run dev
├── apagar.bat              +  red de seguridad
├── .gitignore                 node_modules, dist, students.json, *.mp4
├── scripts/
│   ├── servidor.mjs        +  servidor estático sin dependencias
│   ├── generar-placeholders.mjs
│   ├── validar-assets.mjs
│   ├── validar-datos.mjs   +
│   └── arte/               +  generador SVG (ruta A de P7)
├── public/assets/             video, audio, characters, muscles,
│                              backgrounds, food, ui
├── src/
│   ├── main.js
│   ├── app/
│   │   ├── AppController.js
│   │   ├── SceneFlow.js
│   │   ├── EstadoGlobal.js     +  almacén observable y persistencia
│   │   ├── Atajos.js           +  único listener de teclado
│   │   ├── PanelFacilitador.js +
│   │   ├── CapaDom.js          +  escalado de la capa HTML
│   │   ├── Lienzo.js           +  conversiones lienzo <-> pantalla
│   │   ├── ProgresoMuscular.js +  estado de la etapa muscular (P8)
│   │   ├── Turnos.js           +  rotación de turnos (D4)
│   │   ├── Exploradores.js     +  nombres de la ficha, sin guardarlos
│   │   ├── ChallengeRunner.js  +  motor del circuito: fases, rondas,
│   │   │                          energía de equipo (P10)
│   │   ├── Perspectiva.js      +  carril del circuito frontal (P10)
│   │   └── ModoTecnico.js      +  cuadrícula, bordes, FPS
│   ├── audio/
│   │   ├── AudioManager.js
│   │   ├── ColaVoz.js          +
│   │   └── VozRespaldo.js      +  speechSynthesis
│   ├── config/   school.json, game.json, students.example.json
│   ├── data/     muscles.js, movementChallenges.js, foodItems.js, guion.js
│   ├── scenes/   BootScene +, IntroScene, DialogueScene +, MuscleScene,
│   │             MovementFrontScene, NutritionScene, HydrationScene,
│   │             SleepScene, FinalScene
│   ├── components/ MuscleOverlay.js, DialogueBox.js,
│   │               FichaTurno.js +, ObstaculoCircuito.js +,
│   │               AnilloTiempo.js +, BarraEnergia.js +,
│   │               HuellasLaterales.js +
│   └── styles/main.css
└── docs/
    ├── ESPECIFICACION.md
    ├── PLAN_CONSTRUCCION.md
    ├── ARQUITECTURA.md          este documento
    ├── asset-manifest.json
    ├── test-plan.md
    ├── GUIA_VOZ_MAX.md          (P6)
    └── MANUAL_FACILITADOR.md    (P17)
```

`src/config/students.json` no aparece porque no va a git: la app lee ese
archivo y, si no existe, usa `students.example.json` con los marcadores
`NOMBRE_1`…`NOMBRE_15`.

---

## 9. Lo que este documento deja decidido para los siguientes prompts

| Prompt | Depende de |
|--------|-----------|
| P2 · base y lanzador | §1.1 (nueve etapas y `game.json`), §5.1 (escalado), §6.2–6.3 (servidor y `.bat`), §8 (estructura) |
| P3 · placeholders y validador | §4.1 (lienzo), §4.4 (nombres), §4.5 (manifiesto), §4.6 (reglas V1–V10, A1–A5) |
| P4 · prueba vertical | §1.2 (contrato), §4.1–4.3 (lienzo y anclas), §5.5 (modo técnico `D`) |
| P5 · audio y facilitador | §3 completa, §5.4–5.5 (panel y atajos) |
| P6 · datos y guion | §3.7 (ids de audio), §4.3 (esquema de zona) |
| P7 · arte | §4.1 (lienzo, pivote, eje de simetría), §4.2 (lateralidad) |
| P8–P13 · escenas | §1.2 (contrato), §2.1 (claves de estado) |
| P14–P17 · integración y entrega | §6.4 (lista del equipo), §7 (riesgos y pruebas) |

Preguntas abiertas que **no** bloquean el inicio y se resuelven en su momento:

1. **Recorte de overlays** (R6): se decide en P14 con una medición de FPS en
   el equipo real. Hasta entonces, overlays del tamaño del lienzo.
2. **Palabras nuevas** (`bíceps`, `tríceps`): el campo existe en el esquema;
   la docente decide en P6 cuáles se dicen en voz alta.
3. **Repaso final** (mejora M11, opcional): la etapa `finale` lo contempla
   como paso interno saltable; se implementa solo si sobra tiempo.
