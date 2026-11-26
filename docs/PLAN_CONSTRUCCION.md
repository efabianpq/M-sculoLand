# MuscoLand — Viabilidad, mejoras y plan de construcción con Claude Code

Nov 26, 2026 · @Fabian

## Resumen y veredicto

MuscoLand es viable: es una aplicación web local y sencilla que Claude Code puede construir casi por completo. El riesgo real está en el arte 2D, la voz y el video de introducción, no en el código.

- **Código (viabilidad alta):** HTML + Phaser 3 + Vite, sin backend ni cuentas. Son 8 escenas con datos simples, construibles en 17 tareas encadenadas, cada una con su verificación.
- **Arte (viabilidad media):** Max en dos estados, vista posterior y 16 overlays perfectamente alineados es lo más laborioso. Propongo generarlo por código sobre un solo lienzo vectorial (mejora M1) para garantizar la alineación.
- **Video de introducción (viabilidad media):** depende de grabar el colegio y editar. Propongo una intro animada de respaldo para que la actividad nunca dependa de un solo archivo.
- **Operación (viabilidad alta, con una precaución):** abrir el build con doble clic (file://) falla con módulos ES y con la carga de Phaser. Se resuelve con un lanzador local offline (mejora M2).

**Alcance y reglas:** se mantienen intactos las 8 escenas, las 16 zonas, los 5 retos, el modo offline, el uso de solo nombres de pila y la exclusión de backend, cuentas y analítica. Las 14 mejoras propuestas no cambian ninguna de esas reglas.

**Orden de lectura:** la sección 2 lista lo que conviene aclarar en la especificación, la 3 evalúa la viabilidad por componente, la 4 describe las mejoras, la 5 prepara el entorno y explica qué modelo y esfuerzo usar, y la 6 trae los 17 prompts listos para pegar en Claude Code.

## Revisión de la especificación

La especificación v1.2 está lista para empezar: tiene alcance cerrado, un orden de construcción sensato y criterios de aceptación verificables. Solo hay 12 puntos por aclarar, ninguno bloquea el arranque.

### Fortalezas

- Aclara desde el inicio que no es un producto comercial, lo que evita sobreingeniería.
- Exige validar una prueba vertical de dos overlays antes de producir los 16.
- Incluye reglas de seguridad física, de privacidad de menores y de mensajes sin culpa ni comparación corporal.
- Define estructura de carpetas, IDs de audio, requisitos RF-01 a RF-15 y una definición de terminado.

### Puntos por aclarar o corregir

| # | Hallazgo | Propuesta |
| --- | --- | --- |
| 1 | El documento dice «Cloud Code» como si fuera un servicio. La herramienta es Claude Code y corre en tu computador. | Corregir el nombre para no confundir al colegio ni al equipo. |
| 2 | «Izquierdo/derecho» es ambiguo para niños de 4 años: Max está de frente, así que su izquierda es la derecha de la pantalla. | Fijar la convención: izquierdo = lado izquierdo de Max. En pantalla se distingue por color e ícono, no solo por palabra. |
| 3 | Las zonas 15 y 16 dicen «posterior o lateral». | Decidir posterior. Los gemelos se ven bien desde atrás y no hace falta una tercera pose. |
| 4 | Solo se pide Max posterior (ART-04), pero la transformación final también se verá de espaldas. | Pedir posterior delgado y posterior musculoso, o componer el musculoso con los overlays (mejora M1). |
| 5 | «Las piezas permanecen visibles al cambiar de vista»: un bíceps no se ve desde la espalda. | Aclarar que el estado persiste y el contador es global; cada vista muestra solo las zonas que le corresponden. |
| 6 | ART-03 (Max musculoso) y los 16 overlays pueden verse distintos entre sí. | Definir Max musculoso = delgado + los 16 overlays compuestos. Un solo origen, cero discrepancias. |
| 7 | «Funcionar offline» y «carpeta local empaquetada»: abrir index.html con doble clic falla en Chrome con módulos ES. | Lanzador local con servidor sin dependencias y Chrome en pantalla completa (mejora M2). |
| 8 | La voz del navegador (speechSynthesis) se acepta como prototipo, pero las voces naturales de Edge suelen requerir internet y es-CO puede no existir sin conexión. | Grabar la voz real de Max. Probar el respaldo en el mismo computador del evento. |
| 9 | Los 15 niños y las 16 zonas se mencionan, pero no cómo se asignan los turnos en pantalla. | Ficha «Turno de \[nombre\]» con rotación y la zona 16 como «¡todos juntos!» (mejora M7). |
| 10 | Faltan tamaños mínimos medibles para «botones grandes» y «texto mínimo». | Botones y zonas táctiles de al menos 120 px y texto de al menos 48 px a 1080p, contraste 4,5:1. |
| 11 | La regla 17 prohíbe usar datos de menores en herramientas externas, y Claude Code envía el contenido de los archivos que lee a un servicio. | Durante el desarrollo, students.json solo con marcadores. Los nombres reales se escriben al final, a mano, fuera de cualquier sesión de Claude Code. |
| 12 | La lista de alimentos usa ejemplos genéricos. | Sumar ejemplos locales dentro de los mismos grupos (guayaba, mango, aguacate, plátano). Validar con la docente. |

### Decisiones que necesito de ti antes de empezar

- ¿Cuál es la fecha de la actividad? Con ella ajusto el cronograma de la sección 7.
- ¿Quién dibuja a Max: un diseñador, una herramienta de imágenes con IA o el generador por código (mejora M1)? Define si usas la Ruta A o B del prompt P7.
- ¿Quién graba la voz de Max y con qué micrófono?
- ¿El computador del evento es el mismo que usas para desarrollar? Si no tiene Node.js instalado, el lanzador cambia.
- ¿Pantalla táctil o mouse inalámbrico?
- ¿Los nombres de los niños ya están autorizados?

## Viabilidad por componente

Todo el software es viable con Claude Code; lo que puede retrasar la actividad son los materiales que no son código: arte, voz y video. Estas son estimaciones mías, no mediciones: ajusta con tu ritmo real tras las primeras tareas.

| Componente | Viabilidad | Quién lo hace | Riesgo principal | Mitigación |
| --- | --- | --- | --- | --- |
| Base técnica (Vite, Phaser 3, escalado, offline) | Alta | Claude Code | Lanzamiento offline en Windows | Servidor local + Chrome en pantalla completa (M2) |
| Escena muscular, 16 zonas, vista posterior | Alta | Claude Code | Overlays desalineados | Un solo lienzo, anclas en datos, modo depuración (M1) |
| Circuito frontal, 5 retos | Alta | Claude Code | Que se sienta aburrido o muy largo | Profundidad, pausas de respiración y control del facilitador (M9) |
| Alimentación con arrastrar y soltar | Alta | Claude Code | Arrastre impreciso en táctil | Botón «Agregar al plato» como alternativa |
| Hidratación y sueño | Alta | Claude Code | Ninguno relevante | Escenas cortas y simples |
| Final y diplomas imprimibles | Alta | Claude Code | Cortes al imprimir | Hoja con CSS de impresión y prueba a PDF |
| Audio y voz de Max | Media | Una persona graba | Voz sin grabar a tiempo | Respaldo con voz del navegador y subtítulos grandes (M4, M12) |
| Arte 2D de Max y overlays | Media | Diseñador, herramienta de IA o generador por código | Es la ruta crítica del proyecto | Prueba vertical primero y arte vectorial por código (M1) |
| Video composite de introducción | Media | Edición externa | Permisos, grabación y edición | Grabar espacios vacíos; intro animada de respaldo (M4) |
| Operación en el colegio (HDMI, parlantes, mouse o táctil) | Alta | Tú | Fallo de audio o pantalla el día | Chequeo previo, ensayo en el equipo real y copia en USB (M3) |

### Qué puede y qué no puede hacer Claude Code aquí

- **Puede:** escribir y depurar todo el código, generar assets placeholder, validar el manifiesto, crear arte vectorial plano por código y redactar manual, plan de pruebas y diplomas.
- **Puede, con revisión tuya:** los textos de Max (breves, en español de Colombia). Los valida la docente.
- **No reemplaza:** la voz grabada de Max, el video con las tomas reales del colegio ni el criterio pedagógico de la docente. Un arte ilustrado a mano será más rico que uno geométrico generado por código; para niños de 4 años, un estilo plano y de formas gruesas funciona bien.

### Riesgos que la especificación no cubre

- **Contexto de Claude Code saturado:** sesiones largas degradan la calidad. Cada prompt va en una sesión limpia (/clear) y termina en un commit.
- **Cambios de modelo a mitad de tarea:** cambiar de modelo o de esfuerzo invalida la caché del contexto. Se elige al empezar cada prompt, no durante.
- **Dependencia de un solo computador:** si el portátil falla el día, no hay actividad. Llevar la carpeta completa en USB y un segundo equipo probado.
- **Diseño aprobado tarde:** si Max cambia después de producir los 16 overlays, se rehace todo. La aprobación del model sheet es una puerta obligatoria antes del prompt P8.

## Mejoras propuestas (dentro del alcance y las reglas)

Propongo 14 mejoras que aumentan la confiabilidad y el valor pedagógico sin añadir escenas, músculos, retos ni funciones comerciales. Cada una indica su prioridad; las de prioridad alta conviene aprobarlas antes de empezar.

### A. Confiabilidad el día de la actividad

- **M1 · Arte vectorial en un solo lienzo (alta).** Max delgado, Max posterior y los 16 overlays se generan como capas SVG sobre el mismo lienzo y se exportan a PNG con transparencia, como pide la especificación. La alineación queda garantizada por construcción, y Max musculoso es el delgado más los 16 overlays. Si después llega arte de un diseñador, usa el mismo manifiesto y validador.
- **M2 · Lanzador offline (alta).** Un servidor local sin dependencias y un archivo iniciar.bat que abre Chrome o Edge en pantalla completa con el audio habilitado. Resuelve el problema de file:// y evita depender de internet.
- **M3 · Pantalla de chequeo previo (alta).** Antes de comenzar muestra un semáforo: assets presentes, audio con tono de prueba, video, pantalla completa y una prueba táctil con un botón grande. El facilitador sabe en 20 segundos si todo está listo.
- **M4 · Plan B automático (alta).** Si falta el MP4, entra una intro animada en Phaser. Si falta una voz, se usa la voz del navegador con subtítulo grande. Si falla un overlay, el modo técnico lo señala.
- **M5 · Facilitador con atajos y recuperación (alta).** Panel oculto con la tecla F, atajos (espacio = siguiente, R = repetir voz, P = pausa, flechas = escena) y reloj de sesión visible solo para el adulto. El progreso se guarda localmente para continuar si se cierra la pestaña. No hay telemetría: nada sale del equipo.

### B. Mejoras pedagógicas

- **M6 · Conexión músculo-movimiento (alta).** En cada reto del circuito se iluminan con suavidad las zonas que trabajan (saltar: muslos y pantorrillas; agacharse: muslos; bailar: todo el cuerpo) y Max lo dice. Cumple el objetivo 2 reutilizando los overlays ya hechos.
- **M7 · Turnos visibles (media).** Una ficha «Turno de \[nombre\]» rota entre los 15 niños, y la zona 16 se anuncia como «¡todos juntos!». Sin nombres autorizados se muestra «Explorador 1…».
- **M8 · Pistas visuales sin leer (media).** Cada zona tiene color, ícono y un resplandor suave sobre Max. Para izquierda y derecha: pulsera roja en el lado izquierdo de Max y azul en el derecho, que además enseña lateralidad.
- **M9 · Circuito con profundidad y energía de equipo (media).** Los obstáculos se acercan en perspectiva, hay huellas de colores para los pasos laterales, un anillo de cuenta regresiva «tiempo para moverse» y pausas de 10 segundos para respirar. Una barra de energía del grupo solo sube: es cooperativa, sin puntajes individuales ni penalizaciones. Max se mueve hacia el mismo lado de la pantalla que los niños (efecto espejo).
- **M10 · Plato variado (media).** El plato tiene sectores por grupo que se llenan de color a medida que hay variedad. Las golosinas reciben un mensaje neutral y Max sigue contento. Sin calorías, pesos ni etiquetas de bueno o malo.
- **M11 · Repaso corto en el final (baja, opcional).** Un álbum donde se iluminan las 16 zonas y Max hace dos o tres preguntas muy simples, como «¿con qué saltamos?». Dura menos de un minuto y se puede omitir.

### C. Calidad de producción

- **M12 · Audio robusto (alta).** Cola de voz que nunca se solapa, música que baja cuando habla Max, tres volúmenes independientes, botón repetir y subtítulos grandes opcionales.
- **M13 · Diplomas en una sola hoja (media).** Un botón «Imprimir todos» genera los 15 diplomas «Guardián de los Músculos» con CSS de impresión, además de la descarga local en PNG. Solo nombres de pila.
- **M14 · Accesibilidad y seguridad visual (alta).** Sin destellos de más de 3 por segundo, respeto a la preferencia de movimiento reducido, contraste 4,5:1, zonas táctiles de 120 px o más, texto de 48 px o más y colores que no dependan de distinguir rojo de verde.

### Tono de Max (requisito)

Max debe ser muy divertido, alegre y, sobre todo, educativo: es una actividad escolar para niños de 4 años. Estas reglas quedan escritas en CLAUDE.md y las desarrolla el prompt P6.

- **Humor suave y alegre:** exclamaciones, onomatopeyas, rimas cortas y juegos de movimiento («¡saltamos como ranas!»). Max se ríe de sí mismo, nunca de los niños ni de los cuerpos.
- **Una enseñanza correcta por frase:** qué es un músculo, para qué sirve, cómo se cuida. Se repite de formas distintas, porque a los 4 años la repetición ayuda a aprender.
- **Participación constante:** preguntas cortas, pausas para responder e invitaciones a moverse. Max nombra al niño que tiene el turno.
- **Lenguaje sencillo:** español de Colombia, máximo 12 palabras por frase. Los nombres como bíceps o tríceps son opcionales, como «palabra nueva», y los decide la docente.
- **Variedad:** 2 o 3 reacciones distintas por zona, reto y alimento, para que Max no suene repetido.
- **Validación:** la docente revisa todos los textos antes de grabar la voz.

### Lo que no se agrega

Backend, cuentas, analítica, multijugador, puntajes competitivos, nuevas escenas, músculos o retos adicionales, voces generadas en servicios externos ni conexión a internet. Cualquier mejora que roce esas líneas queda fuera.

### Qué aprobar

Si dudas, aprueba las de prioridad alta (M1 a M6, M12 y M14) y deja el resto para cuando el prototipo funcione. Esas ocho cubren los riesgos más probables.

## Preparación, CLAUDE.md y guía de modelos y esfuerzo

Antes del primer prompt necesitas un entorno mínimo, un archivo CLAUDE.md con las reglas del proyecto y una regla fija para elegir modelo y esfuerzo en cada tarea. Los comandos de esta sección los verifiqué en la documentación oficial de Claude Code (ver Fuentes).

### 5.1 Entorno (una sola vez)

1. Instala Node.js LTS, Git para Windows, Visual Studio Code y Chrome. Todos son gratuitos.
2. Instala Claude Code. En PowerShell: `irm https://claude.ai/install.ps1 | iex`. Abre una terminal nueva y comprueba con `claude --version`. Necesitas una cuenta Claude de pago (Pro, Max, Team o Enterprise) o una cuenta de Console.
3. Clona el repositorio: `git clone https://github.com/efabianpq/M-sculoLand.git muscoland` y entra con `cd muscoland`. Funciona aunque esté vacío. Conviene que sea privado.
4. Crea la subcarpeta `docs` y copia `CLAUDE.md` (en la raíz) y `ESPECIFICACION.md` (en `docs`). Te los dejo ya listos en el chat. Crea también `arte-entrega` por si llega arte externo.
5. Primer commit: `git add .`, luego `git commit -m "Documentos iniciales de MuscoLand"` y `git push -u origin HEAD`. La primera vez Windows abre el inicio de sesión de GitHub.
6. Escribe `claude` en esa carpeta y ejecuta `/context` para confirmar que cargó CLAUDE.md. Después sigue con el prompt P1 de la sección 6.

### 5.2 Contenido de CLAUDE.md

Es corto a propósito: la documentación de Claude Code advierte que un CLAUDE.md largo hace que se ignoren reglas. Solo incluye lo que evitaría errores.

```markdown
# MuscoLand — reglas del proyecto

Aplicación educativa PUNTUAL y NO comercial para ~15 niños de 4 años
(Colegio Colorín Colorado, Jardín B). Antes se llamaba «Músculo Manía».
Especificación: docs/ESPECIFICACION.md.
Arquitectura: docs/ARQUITECTURA.md (se crea en la tarea P1).
Repositorio: https://github.com/efabianpq/M-sculoLand.git

## Prohibido
- Backend, API remota, base de datos, cuentas, analítica, telemetría, pagos,
  CDN o cualquier recurso de internet en ejecución.
- Datos reales de menores. students.json solo con marcadores
  (NOMBRE_1…NOMBRE_15) y fuera de git. Nunca lo completes ni pidas nombres.
- Subir al repositorio fotos, videos o nombres reales de niños.
- Mensajes de culpa, comparación corporal, calorías, pesos o "bueno/malo"
  en alimentos.
- Más de 3 destellos por segundo.

## Voz de Max (requisito)
- Muy divertido, alegre y EDUCATIVO: es una actividad escolar para
  niños de 4 años.
- Cada frase enseña un dato correcto y simple, con humor suave:
  exclamaciones, onomatopeyas, rimas cortas y preguntas que invitan a
  participar o a moverse.
- Máximo 12 palabras, español de Colombia, palabras sencillas. 2 o 3
  variantes por situación para no repetirse.
- Max se ríe de sí mismo, nunca de los niños. No regaña ni compara cuerpos.
- La docente valida los textos antes de grabar la voz.
- Todos los textos viven en src/data/guion.js.

## Stack y comandos
- HTML5, CSS3, JavaScript ES modules, Vite, Phaser 3 (versiones fijadas).
- npm run dev | build | assets:placeholders | assets:validar
- Diseño a 1920×1080, escalado FIT. Chrome/Edge en Windows, sin internet.

## Convenciones
- Todo dirigido por datos (src/data/*.js, src/config/*.json); sin
  posiciones mágicas.
- Un lienzo común para Max y los overlays; anclas en src/data/muscles.js.
- Zonas táctiles ≥120 px, texto ≥48 px, contraste ≥4,5:1.
- Cada escena respeta el contrato de docs/ARQUITECTURA.md y los controles
  del facilitador.

## Flujo de trabajo y git
- Una tarea por sesión. Termina con verificación (build + comprobación)
  y muestra la evidencia.
- Commit al terminar cada tarea con un mensaje descriptivo y push a origin.
  Si el push falla por credenciales, avísame y no insistas.
- .gitignore: node_modules, dist, students.json, public/assets/video/*.mp4.
- No refactorices fuera del alcance. Si algo es ambiguo, pregunta
  (máximo 5 preguntas).
- Al compactar, conserva: archivos modificados, comandos de prueba y
  decisiones de arquitectura.
```

### 5.3 Qué modelo y qué esfuerzo usar

Regla simple: el modelo más potente solo donde un error es caro de deshacer (diseño, alineación del arte, lógica del circuito, revisión final). Lo demás lo hace bien Sonnet, y lo mecánico, Haiku. El esfuerzo en Claude Code va de `low` a `xhigh`, más `max`, que solo dura la sesión y aquí no hace falta.

| Rol | Modelo | Esfuerzo | Prompts |
| --- | --- | --- | --- |
| Diseño y decisiones difíciles | Opus 5.5 | high | P1, P4, P7 (Ruta A), P10 |
| Auditoría final | Opus 5.5 | xhigh | P15 |
| Implementación de escenas con lógica interactiva | Sonnet 5.5 | high | P5, P8, P11, P14 |
| Implementación estándar | Sonnet 5.5 | medium | P2, P3, P7 (Ruta B), P9, P12, P13, P16, P17 |
| Textos de Max y datos | Sonnet 5.5 | high | P6 |
| Ajustes rápidos (un texto, un color, una posición) | Haiku 5.5 | low | Fuera del plan |

Si tu plan no muestra Opus en el selector, usa Sonnet 5.5 con esfuerzo `xhigh` en esos prompts. Si ves Claude Fable 5.2, puedes usarlo solo en la auditoría P15.

### 5.4 Procedimiento para cada prompt

1. Escribe `/clear` para empezar con contexto limpio.
2. Elige el modelo con `/model` (con las flechas izquierda y derecha ajustas el esfuerzo) o fija el esfuerzo con `/effort high`. Hazlo ahora, no a mitad de tarea: cambiar de modelo o de esfuerzo invalida la caché del contexto.
3. En P1, activa el modo plan con `/plan` o Shift+Tab hasta ver «plan mode on». Claude lee y propone, pero no escribe código.
4. Pega el prompt completo.
5. Exige evidencia: salida del build, captura de pantalla, lista de pruebas. Si no la muestra, píesela.
6. Comprueba que hizo el commit y el push. Si se rompió algo, usa `/rewind` o «deshaz eso».
7. Si corriges dos veces lo mismo, haz `/clear` y reescribe el prompt con lo aprendido. Es mejor que acumular correcciones. Si falla de nuevo, sube de Sonnet a Opus.
8. En los hitos (después de P4, P8, P10 y P14) ejecuta `/code-review` para que un revisor con contexto limpio mire el diff.

## Plan de construcción: 17 prompts para Claude Code

Cada prompt es una sesión independiente: `/clear`, elegir modelo y esfuerzo, pegar, exigir evidencia y confirmar el commit. El orden respeta el de la especificación (primero la prueba vertical, luego el resto) y añade una puerta de diseño antes de producir los 16 overlays. El prompt P4 reemplaza al de la sección 20 de la especificación, adaptado a este orden.

| Prompt | Tarea | Modelo | Esfuerzo | Resultado verificable |
| --- | --- | --- | --- | --- |
| P1 | Arquitectura y plan técnico (modo plan) | Opus 5.5 | high | ARQUITECTURA.md aprobado |
| P2 | Base Vite + Phaser, diagnóstico y lanzador offline | Sonnet 5.5 | medium | Build y diagnóstico funcionan |
| P3 | Assets placeholder, manifiesto y validador | Sonnet 5.5 | medium | Validador en verde |
| P4 | Prueba vertical con dos overlays | Opus 5.5 | high | Hito 1: definición de terminado (§19) |
| P5 | Audio y controles del facilitador | Sonnet 5.5 | high | Dos voces nunca se solapan |
| P6 | Datos y guion de Max | Sonnet 5.5 | high | Validador de datos en verde |
| P7 | Arte: Ruta A (por código) o Ruta B (importar) | Opus 5.5 high / Sonnet 5.5 medium | high / medium | Hoja de contacto aprobada (puerta de diseño) |
| P8 | Escena muscular completa | Sonnet 5.5 | high | Hito 2: 16 zonas y transformación |
| P9 | Introducción con video y respaldo | Sonnet 5.5 | medium | Video y respaldo funcionan |
| P10 | Circuito frontal | Opus 5.5 | high | Hito 3: 5 retos completos |
| P11 | Alimentación | Sonnet 5.5 | high | Arrastrar y botón alternativo |
| P12 | Hidratación y sueño | Sonnet 5.5 | medium | Dos escenas completas |
| P13 | Final y diplomas | Sonnet 5.5 | medium | 15 diplomas imprimibles |
| P14 | Integración y chequeo previo | Sonnet 5.5 | high | Hito 4: recorrido completo offline |
| P15 | Auditoría independiente | Opus 5.5 | xhigh | Lista de hallazgos clasificada |
| P16 | Corrección de hallazgos | Sonnet 5.5 | medium | Bloqueantes e importantes cerrados |
| P17 | Empaquetado, manual y pruebas | Sonnet 5.5 | medium | Hito 5: listo para el evento |

### P1 · Arquitectura y plan técnico

**Modelo:** Opus 5.5 · **Esfuerzo:** high · **Modo:** plan (`/plan`). Es la decisión que condiciona todo lo demás, por eso va con el modelo más potente y sin escribir código todavía.

```text
Vamos a construir «MuscoLand» (lee CLAUDE.md y docs/ESPECIFICACION.md,
secciones 5 a 9, 11, 14 y 20). TODAVÍA NO escribas código de la aplicación.

En modo plan, entrégame docs/ARQUITECTURA.md con:
1. Contrato común de escenas (entrar, salir, pausar, reanudar, reiniciar) y
   cómo SceneFlow navega entre las 9 etapas, incluida la navegación manual
   del facilitador (volver, saltar, repetir).
2. Estado global en memoria (zonas activadas, vista actual, turno, escena)
   y su persistencia opcional en localStorage para «continuar donde
   quedamos», sin datos sensibles.
3. AudioManager: canales voz/música/efectos, cola de voz sin solapamiento,
   música que baja cuando habla Max, repetir última instrucción, respaldo con
   speechSynthesis y desbloqueo de audio con el primer clic.
4. Esquema del manifiesto de assets y reglas del validador: nombres
   estables, tamaños y un lienzo común vertical (proponé uno, p. ej.
   1536×2048) con pivote y anclas para cuerpo y overlays.
5. Escalado a 1920×1080, zonas táctiles ≥120 px y modo facilitador
   (tecla F) con atajos de teclado.
6. Lanzamiento offline en Windows: servidor local sin dependencias y Chrome
   en pantalla completa, considerando que file:// no sirve con módulos ES.
7. Riesgos técnicos y cómo se prueba cada uno.

Reglas: sin backend, analítica ni cuentas; solución simple y proporcional a
una actividad puntual. Si hay decisiones ambiguas, hazme hasta 5 preguntas
antes de escribir el documento.
```

**Aprobación:** lee ARQUITECTURA.md, responde sus preguntas y pídele ajustes. No avances hasta estar de acuerdo con el lienzo común y el lanzador.

### P2 · Base del proyecto, diagnóstico y lanzador

**Modelo:** Sonnet 5.5 · **Esfuerzo:** medium.

```text
Siguiendo CLAUDE.md y docs/ARQUITECTURA.md, crea la base del proyecto
«MuscoLand»: Vite + Phaser 3 (versiones fijadas en package.json), la
estructura de carpetas de la sección 9.2 de la especificación, index.html,
estilos, README y .gitignore (ignora node_modules, dist, students.json y
public/assets/video/*.mp4).
Crea school.json y game.json. Crea students.example.json con SOLO los
marcadores NOMBRE_1 a NOMBRE_15 (este sí va a git). La app lee students.json
y, si no existe, usa students.example.json.

Implementa BootScene como diagnóstico: carga los JSON, valida los assets del
manifiesto, muestra una lista verde/roja legible, un botón grande «Comenzar»
y un menú técnico para saltar a cualquier escena. Escalado FIT a 1920×1080 y
pantalla completa en el primer clic.

Crea también scripts/servidor.mjs (servidor estático sin dependencias) e
iniciar.bat que lo arranca y abre Chrome o Edge en pantalla completa.

Verificación: muestra la salida de `npm run dev` y `npm run build`, y
comprueba que el build se sirve y abre con el lanzador sin errores de consola.
Haz commit y push.
```

### P3 · Assets placeholder, manifiesto y validador

**Modelo:** Sonnet 5.5 · **Esfuerzo:** medium.

```text
Crea el flujo de assets:
1. scripts/generar-placeholders.mjs: produce en public/assets PNG RGBA
   claramente rotulados como PLACEHOLDER (Max delgado frontal y posterior,
   16 overlays alineados al lienzo común con un color y número por zona,
   fondos, alimentos, UI) y audios silenciosos o tonos para voz, música y
   efectos. Usa la librería más simple que funcione bien en Windows.
2. docs/asset-manifest.json: ID, ruta, dimensiones, vista y estado
   (placeholder o final) de cada asset.
3. scripts/validar-assets.mjs: falla si falta un archivo, si un overlay no
   tiene exactamente el tamaño del lienzo o si no tiene canal alfa.
Todo se regenera con comandos npm (assets:placeholders, assets:validar).

Verificación: ejecuta ambos comandos, muestra el reporte y haz commit.
```

### P4 · Prueba vertical con dos overlays (Hito 1)

**Modelo:** Opus 5.5 · **Esfuerzo:** high. Valida el modelo del personaje, las coordenadas y el mecanismo de capas antes de producir nada más.

```text
Implementa la PRUEBA VERTICAL de la sección 19 de la especificación en
src/scenes/MuscleScene.js y los componentes MaxCharacter, MuscleOverlay y
DialogueBox: Max delgado placeholder centrado y dos overlays (zonas 1 y 7)
activables por clic o touch desde un panel de botones numerados grandes.

Cada activación: animación breve (escala elástica y brillo suave, SIN
parpadeos), sonido, frase de Max y contador de zonas únicas (1/16, 2/16).
Un overlay se activa una sola vez. Reinicio discreto para el facilitador.

Los overlays comparten lienzo, escala, pivote y coordenadas con el cuerpo:
define las anclas en src/data/muscles.js, sin posiciones mágicas. Añade un
modo de depuración (tecla D) que dibuje la cuadrícula del lienzo y el borde
de cada overlay.

Verificación: build sin errores; activa ambas zonas, comprueba que repetir el
clic no suma, que el reinicio funciona y que la consola está limpia. Toma una
captura con Max y los dos overlays y describe cualquier desalineación.
Haz commit.
```

**Hito 1:** cumple la definición de terminado de la sección 19. Revisa tú la captura; ejecuta `/code-review` antes de seguir.

### P5 · Audio y controles del facilitador

**Modelo:** Sonnet 5.5 · **Esfuerzo:** high.

```text
Implementa src/audio/AudioManager.js y los controles globales según
docs/ARQUITECTURA.md: tres canales con volumen independiente, cola de voz que
nunca solapa diálogos, música que baja mientras habla Max, botón «Repetir»
(última instrucción), respaldo con speechSynthesis si falta el archivo de
voz, subtítulo grande opcional y desbloqueo de audio con el clic inicial.
IDs de audio estables (intro_01, muscle_01, movement_jump_01…).

Crea el panel de facilitador (se muestra u oculta con la tecla F y un botón
discreto): pausa y reanudar, volver a la escena anterior, reiniciar escena,
volumen por canal, repetir voz y reloj de sesión. Atajos: espacio =
siguiente, R = repetir, P = pausa, flechas = cambiar de escena. Botones
≥120 px.

Intégralo con la prueba vertical sin romperla.

Verificación: añade a docs/test-plan.md las pruebas de audio y controles y
ejecútalas; demuestra que dos voces consecutivas no se solapan. Haz commit.
```

### P6 · Datos y guion de Max

**Modelo:** Sonnet 5.5 · **Esfuerzo:** high. Aquí vive el humor y la pedagogía de Max, así que no va con el modelo más económico. La docente revisa los textos y tú apruebas el tono con 10 frases de ejemplo antes de seguir.

```text
Completa los datos de MuscoLand con la información de las secciones 5, 6 y 7
de la especificación. Sin código de escenas.

PRIMERO crea docs/GUIA_VOZ_MAX.md: personalidad de Max (superhéroe simpático,
alegre, juguetón y algo torpe a propósito), saludo y despedida
característicos, onomatopeyas y rimas cortas para mover los músculos, qué hace
reír a niños de 4 años sin burlarse de nadie y 10 frases de ejemplo. El humor
es de Max riéndose de sí mismo; nunca de los niños ni de los cuerpos.

LUEGO los datos, siguiendo esa guía:
- src/data/muscles.js: 16 zonas con id, nombre interno, etiqueta infantil,
  vista (frontal o posterior), asset, color, ícono, anclas y 2 o 3 frases
  divertidas de Max por zona. Zonas 15 y 16 en vista posterior.
- src/data/movementChallenges.js: 5 retos con instrucción de voz en tono de
  juego (ritmo, rima o imitación de animales), acción de los niños,
  alternativa de bajo impacto, duración, zonas musculares que se iluminan y
  respuesta de Max.
- src/data/foodItems.js: alimentos por grupo (frutas, verduras, proteínas,
  lácteos o alternativas, golosinas) con ejemplos locales de Colombia dentro
  de esos grupos. Max reacciona con humor y sin culpa; las golosinas, «de vez
  en cuando».
- src/data/guion.js: todos los textos de Max con IDs de audio estables.

REGLA: cada frase debe ser divertida Y enseñar un dato correcto y simple (qué
es un músculo, para qué sirve, cómo se cuida). Máximo 12 palabras, español de
Colombia. Marca con TODO las que deba revisar la docente.

Verificación: crea y ejecuta scripts/validar-datos.mjs: 16 zonas únicas, IDs
de audio sin duplicados, alternativa de bajo impacto en cada reto y ninguna
frase de más de 12 palabras. Muéstrame 10 frases de ejemplo para aprobar el
tono. Haz commit y push.
```

### P7 · Arte de Max y overlays (puerta de diseño)

Elige una ruta según quién produce el arte. Ninguna es obligatoria: la Ruta B se usa si alguien más entrega los dibujos. **No pases a P8 hasta aprobar la hoja de contacto.**

**Ruta A — arte generado por código.** Modelo: Opus 5.5 · Esfuerzo: high.

```text
RUTA A (arte por código). Crea scripts/arte/ con un generador de SVG de Max
en estilo plano, amigable y de formas gruesas para niños de 4 años, sobre UN
lienzo común (el definido en ARQUITECTURA.md):
- Max delgado frontal y posterior (traje, capa, rostro) con las expresiones
  alegría, sorpresa, esfuerzo, cansancio, sueño y celebración.
- 16 overlays musculares como capas SVG independientes, alineadas al mismo
  lienzo y correctas para su vista (frontal o posterior). Pulsera roja en el
  lado izquierdo de Max y azul en el derecho.
- Max musculoso = delgado + los 16 overlays compuestos (no es un dibujo aparte).
- Exporta a PNG RGBA con los nombres del manifiesto y reemplaza los
  placeholders. Conserva los SVG como fuente editable.
El estado delgado debe verse simpático, sin ridiculizar el cuerpo.

Verificación: genera docs/hoja-max.png con Max delgado, Max musculoso y los 16
overlays por separado; ejecuta `npm run assets:validar` y muéstrame la hoja
para aprobarla antes de seguir. Haz commit.
```

**Ruta B — arte entregado por un diseñador o creado con otra herramienta.** Modelo: Sonnet 5.5 · Esfuerzo: medium.

```text
RUTA B (arte externo). Los archivos están en /arte-entrega. Escribe
scripts/importar-arte.mjs que: renombre según el manifiesto, verifique canal
alfa, centre y ajuste cada pieza sobre el lienzo común, avise de los overlays
cuyos bordes no coinciden con el cuerpo base y optimice el peso sin pérdida
visible. Genera docs/reporte-importacion.md con lo que debe corregirse y
docs/hoja-max.png como hoja de contacto.

Verificación: ejecuta la importación y `npm run assets:validar`; muéstrame el
reporte y la hoja. Haz commit.
```

### P8 · Escena muscular completa (Hito 2)

**Modelo:** Sonnet 5.5 · **Esfuerzo:** high.

```text
Extiende MuscleScene a las 16 zonas usando src/data/muscles.js:
- Panel de 16 botones numerados, grandes, con color e ícono.
- Vista frontal y posterior con giro suave de Max. El estado de cada zona es
  global y el contador cuenta zonas únicas (n/16). Cada vista muestra solo
  las zonas que le corresponden.
- Turnos: ficha «Turno de [nombre]» que rota por students.json (si son
  marcadores, «Explorador N») y la zona 16 marcada como «¡Todos juntos!».
- Al completar las 16: transformación final a Max musculoso (composición de
  overlays, sin parpadeos) y frase de cierre.
- Reiniciar y volver, solo para el facilitador.

Verificación: agrega a docs/test-plan.md las pruebas de overlays, progreso y
turnos y ejecútalas (script con Playwright o similar; si no es viable, lista
manual). Confirma que ninguna zona se activa dos veces y que las zonas
posteriores solo aparecen de espaldas. Haz commit.
```

### P9 · Introducción con video y respaldo

**Modelo:** Sonnet 5.5 · **Esfuerzo:** medium. Puede hacerse en cualquier momento después de P5.

```text
Implementa IntroScene: reproduce public/assets/video/intro_colorin.mp4 con la
etiqueta de video HTML5. Si el archivo no existe o falla, entra una intro
animada en Phaser (Max camina hasta el centro y aparece «Colorín Colorado ·
Jardín B» leído de school.json). Controles del facilitador: pausa,
reanudar, reiniciar y saltar. Al terminar, transición limpia a MuscleScene y
una frase breve de Max pidiendo ayuda. Debe funcionar sin internet.

Verificación: prueba con un MP4 corto de ejemplo (créalo con ffmpeg si está
disponible) y sin MP4; confirma que el respaldo entra solo y que no hay
errores en consola. Haz commit.
```

### P10 · Circuito frontal (Hito 3)

**Modelo:** Opus 5.5 · **Esfuerzo:** high. Es la escena con más diseño de interacción y seguridad.

```text
Implementa MovementFrontScene con un ChallengeRunner dirigido por datos
(src/data/movementChallenges.js):
- Max de frente y obstáculos que se acercan en perspectiva (escala y
  profundidad). Huellas de colores para los pasos laterales.
- Por reto: instrucción de voz, anillo de cuenta regresiva «tiempo para
  moverse», pausa de 10 s para respirar entre retos, alternativa de bajo
  impacto visible para el facilitador y respuesta de Max (salta, esquiva,
  corre en el sitio, se agacha, baila).
- Barra de energía de equipo que solo sube: cooperativa, sin puntajes
  individuales ni penalizaciones.
- Conexión pedagógica: durante cada reto, ilumina con suavidad los overlays
  de las zonas trabajadas y Max lo dice en una frase corta.
- Efecto espejo: Max se mueve hacia el mismo lado de la pantalla que los
  niños.
- El facilitador puede repetir la instrucción, saltar o extender un reto.
- Sin parpadeos intensos ni cámara temblorosa; respeta prefers-reduced-motion.

Verificación: recorre los 5 retos en modo depuración, confirma que el total
dura entre 7 y 9 minutos a ritmo normal y que cada reto tiene voz, tiempo,
respuesta visual y alternativa segura. Haz commit.
```

**Hito 3:** ejecuta `/code-review` y pruébalo tú con movimiento real, con alguien haciendo de niño.

### P11 · Alimentación variada

**Modelo:** Sonnet 5.5 · **Esfuerzo:** high. El arrastre táctil es lo que más suele fallar.

```text
Implementa NutritionScene: mesa con plato y alimentos de src/data/foodItems.js.
Dos formas de elegir: arrastrar y soltar (mouse y táctil) o pulsar «Agregar al
plato». El plato tiene sectores por grupo que se llenan de color a medida que
hay variedad: sin calorías, pesos ni etiquetas de bueno o malo. Las golosinas
reciben un mensaje neutral «de vez en cuando» y Max sigue contento; nunca hay
regaños ni sonidos negativos. Max reacciona con una frase breve. La escena
cierra cuando hay un alimento de cada grupo principal o cuando el facilitador
pulsa «Continuar».

Verificación: prueba con mouse y con simulación táctil, consola limpia, zonas
táctiles ≥120 px y revisión de guion.js para confirmar que ninguna selección
produce un mensaje de culpa. Haz commit.
```

### P12 · Hidratación y sueño

**Modelo:** Sonnet 5.5 · **Esfuerzo:** medium.

```text
Implementa HydrationScene (Max tiene sed, los niños eligen el vaso de agua
entre 2 o 3 opciones, Max bebe y dice la frase) y SleepScene (Max bosteza, los
niños lo acuestan tocando la cama, la luz se atenua, aparece la luna, suena
música tranquila, Max duerme y despierta recuperado). Transiciones suaves sin
parpadeos, voz por AudioManager y controles del facilitador.

Verificación: recorrido de ambas escenas en modo depuración, consola limpia y
música que baja bajo la voz. Haz commit.
```

### P13 · Final y diplomas

**Modelo:** Sonnet 5.5 · **Esfuerzo:** medium.

```text
Implementa FinalScene: Max musculoso agradece a «Colorín Colorado · Jardín B»
(de school.json), mural de exploradores con los nombres de pila de
students.json (con marcadores, «Explorador N») y celebración sin parpadeos.
Genera diplomas «Guardián de los Músculos»: vista previa individual y botón
«Imprimir todos» que crea una página con 15 diplomas listos para imprimir
(CSS @media print, tamaño carta o A4), más descarga local en PNG. Solo
nombres de pila; nada sale del equipo.

Verificación: imprime a PDF desde Chrome y comprueba que cabe sin cortes;
prueba con nombres largos. Haz commit.
```

### P14 · Integración y chequeo previo (Hito 4)

**Modelo:** Sonnet 5.5 · **Esfuerzo:** high.

```text
Integra el flujo completo: BOOT, INTRO, MUSCULAR, CIRCUITO, ALIMENTACIÓN,
HIDRATACIÓN, SUEÑO y FINAL con SceneFlow. Añade:
- Pantalla de «Chequeo previo» con semáforo: assets, audio con tono de
  prueba, video, pantalla completa y prueba táctil con un botón grande.
- Progreso guardado localmente para «Continuar donde quedamos» (solo
  progreso, ningún dato sensible).
- Navegación libre del facilitador (volver, saltar, repetir) sin perder el
  estado, parámetro ?escena= para ensayo y reloj de sesión.

Verificación: recorrido completo en modo ensayo; recarga la página a mitad de
la actividad y continúa; con la red apagada todo funciona. Documenta cómo lo
probaste. Haz commit.
```

### P15 · Auditoría independiente

**Modelo:** Opus 5.5 · **Esfuerzo:** xhigh. Inicia una sesión nueva para que el revisor no esté sesgado por lo que escribió el constructor. Si quieres, ejecuta antes `/code-review xhigh`.

```text
Haz una revisión independiente de todo el proyecto frente a
docs/ESPECIFICACION.md (secciones 10, 11, 15 y 17) y docs/ARQUITECTURA.md.
Reporta SOLO hallazgos que afecten: corrección, requisitos RF-01 a RF-15,
funcionamiento offline, privacidad de menores o mensajes de culpa o
comparación corporal. No propongas refactorizaciones de estilo.
Clasifica cada hallazgo como Bloqueante, Importante u Opcional, con archivo y
línea. No cambies código todavía.
```

### P16 · Corrección de hallazgos

**Modelo:** Sonnet 5.5 · **Esfuerzo:** medium.

```text
Corrige únicamente estos hallazgos Bloqueantes e Importantes, uno por uno:
[pega aquí la lista de P15]. Para cada uno, explica la causa, aplica el
cambio mínimo y demuestra con evidencia que quedó resuelto. No toques nada
más. Haz un commit por hallazgo.
```

### P17 · Empaquetado, manual y pruebas (Hito 5)

**Modelo:** Sonnet 5.5 · **Esfuerzo:** medium.

```text
Prepara la entrega: `npm run build`, carpeta lista para copiar, iniciar.bat
(abre Chrome o Edge en pantalla completa con el servidor local y el audio
habilitado) e instrucciones para copiar todo a una memoria USB. Escribe
docs/MANUAL_FACILITADOR.md (1 a 2 páginas: antes, durante y después; frases
sugeridas; alternativa de bajo impacto por reto; qué hacer si fallan audio,
video o touch) y deja docs/test-plan.md con casillas de verificación.

Verificación: en una copia sin node_modules, confirma que la carpeta final y
iniciar.bat funcionan sin internet. Haz commit.
```

### Ajuste rápido (fuera del plan)

Para cambiar un texto, un color o una posición: `/clear`, Haiku 5.5 con esfuerzo `low` y un prompt de una línea que nombre el archivo y el cambio exacto. Si el cambio toca varias escenas, usa Sonnet 5.5 medium.

## Ruta crítica y cronograma

El arte de Max es la ruta crítica: el código avanza en paralelo, pero conviene no producir los 16 overlays hasta aprobar el diseño. Los cuatro bloques son una estimación mía de unos 7 días cada uno; los ajusto cuando me confirmes la fecha de la actividad.

&#91;embedded content: cronograma por bloques · 5 carriles, 2 puertas\]

Dos puertas ordenan el trabajo: aprobar el diseño de Max antes de producir los 16 overlays y tener arte, voz y video listos antes de integrar y ensayar. Los nombres reales de los niños se escriben al final, a mano, en el equipo del evento.

## Ensayo y día de la actividad

La prueba que más pesa es un ensayo completo en el computador, la pantalla y los parlantes reales, con el Wi-Fi apagado. Estas listas se pueden marcar a medida que avanzas.

### Una semana antes

- [ ] Autorizaciones del colegio y de los acudientes para usar nombres de pila y, si aplica, filmar.
- [ ] Nombres autorizados escritos a mano en students.json, fuera de cualquier sesión de Claude Code.
- [ ] Voces de Max grabadas, normalizadas y copiadas con sus IDs de audio.
- [ ] Textos de Max validados por la docente.
- [ ] Video MP4 final probado, o decisión de usar la intro animada de respaldo.
- [ ] Ensayo completo sin internet, midiendo la duración de cada escena.

### El día anterior

- [ ] Carpeta completa copiada en una memoria USB y probada en un segundo equipo.
- [ ] Cargador, mouse inalámbrico con pilas, cable HDMI y adaptador, y extensión.
- [ ] Suspensión, protector de pantalla y notificaciones desactivados.
- [ ] Diplomas y manual del facilitador impresos, si los quieres en papel.

### Diez minutos antes

- [ ] Abrir con iniciar.bat y ver el chequeo previo todo en verde.
- [ ] Probar voz, música y efectos; dejar el volumen general cerca del 70 %.
- [ ] Probar mouse o pantalla táctil.
- [ ] Despejar el espacio de movimiento: sin muebles ni objetos en el suelo.

### Si algo falla

| Si falla… | Haz esto |
| --- | --- |
| El audio no suena | Revisa la salida HDMI o de parlantes en Windows, usa Repetir y activa los subtítulos grandes. |
| El video no reproduce | Salta con la flecha derecha o usa la intro animada de respaldo. |
| El mouse o el táctil no responde | Usa los atajos: espacio para siguiente, flechas para cambiar de escena. |
| Se cierra el navegador | Vuelve a abrir iniciar.bat y elige «Continuar donde quedamos». |
| Los niños pierden la atención | Salta o acorta una escena desde el panel del facilitador; la especificación lo permite. |
| El computador falla | Usa el segundo equipo con la copia de la memoria USB. |

### Después de la actividad

- [ ] Guardar la versión final del proyecto y los diplomas generados.
- [ ] Dejar students.json con marcadores o conservarlo según lo que acuerde el colegio.

### Fuentes

Documentación oficial de Claude Code, consultada el 26 de noviembre de 2026, y la especificación del proyecto.

- [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices.md): verificación, CLAUDE.md, modo plan, /clear y revisión con contexto limpio.
- [Commands](https://code.claude.com/docs/en/commands.md): /model, /effort (de low a xhigh y max), /plan, /clear, /rewind y /code-review.
- [Quickstart](https://code.claude.com/docs/en/quickstart.md): instalación en Windows y comandos esenciales.
- MuscoLand (antes Músculo Manía), especificación funcional, visual y técnica, versión 1.2 (documento adjunto).
