**MUSCOLAND**

*La aventura del cuerpo humano*

**ESPECIFICACIÓN FUNCIONAL, VISUAL Y TÉCNICA  
PARA DESARROLLO CON CLAUDE CODE**

Proyecto educativo puntual y no comercial  
Colegio Colorín Colorado · Jardín B  
Aproximadamente 15 niños · Edad objetivo: 4 años

Versión 1.2 · Documento para entregar al equipo de desarrollo

# 0. Aclaración de alcance y naturaleza del proyecto

MuscoLand NO es un producto comercial, una plataforma pública, un servicio por suscripción ni un sistema que deba prepararse para venderse o escalarse. Es una aplicación educativa de uso puntual, creada específicamente para una actividad presencial de enseñanza sobre el sistema muscular con los niños de aproximadamente cuatro años del salón Jardín B del colegio Colorín Colorado.

El objetivo es utilizarla durante una actividad dirigida por los padres/docentes. Se desarrollará con ayuda de Claude Code como entorno/agente de programación, pero la aplicación final será un proyecto web local que se ejecutará en un computador conectado a un televisor o videobeam.

| **Aspecto**      | **Definición / decisión**                                                                                                   |
|------------------|-----------------------------------------------------------------------------------------------------------------------------|
| Tipo de proyecto | Prototipo educativo personalizado para una actividad presencial puntual.                                                    |
| Uso previsto     | Una sesión de aproximadamente 25–33 minutos para un grupo de unos 15 niños.                                                 |
| Audiencia        | Niños de 4 años, con un adulto que facilita y controla el videojuego.                                                       |
| Comercialización | No se venderá, licenciará, publicará como producto ni ofrecerá como servicio.                                               |
| Usuarios/cuentas | No requiere registro, autenticación, perfiles ni gestión de usuarios.                                                       |
| Backend          | No requiere servidor, API, base de datos remota ni panel administrativo.                                                    |
| Analítica        | No requiere seguimiento de usuarios, telemetría ni métricas comerciales.                                                    |
| Conectividad     | Debe funcionar sin conexión a internet durante la actividad.                                                                |
| Datos personales | Usar solo nombres de pila si hay autorización; no recopilar ni transmitir datos de menores.                                 |
| Mantenimiento    | No se requiere arquitectura de operación continua. El código debe ser sencillo de ejecutar y modificar para esta actividad. |

Consecuencia técnica: priorizar simplicidad, confiabilidad, facilidad de ensayo y ejecución offline por encima de escalabilidad, multiusuario, despliegue cloud, seguridad transaccional, administración o monetización. No construir funcionalidades que no aporten a la experiencia educativa presencial.

# 1. Resumen del proyecto

Max es un superhéroe 2D que ha perdido sus músculos. Llega al colegio Colorín Colorado y visita el salón Jardín B para pedir ayuda a los niños. La experiencia se desarrolla en tres pilares: (1) descubrir y reconstruir 16 zonas musculares de Max mediante overlays; (2) ayudarlo a superar un circuito frontal mientras los niños realizan movimientos; y (3) cuidarlo con alimentación variada, hidratación y descanso. Al finalizar, Max recupera sus capacidades y agradece al grupo.

## 1.1 Decisiones visuales y de interacción aprobadas

| **Área**     | **Decisión cerrada**                                                                            |
|--------------|-------------------------------------------------------------------------------------------------|
| Personaje    | Max ilustrado en 2D, con diseño consistente.                                                    |
| Músculos     | 16 overlays transparentes superpuestos sobre el cuerpo base.                                    |
| Circuito     | Vista frontal: Max mira hacia los niños y responde a obstáculos que aparecen frente a él.       |
| Introducción | Video composite: grabaciones reales del colegio con Max 2D integrado en la edición.             |
| Interacción  | Touch/clic. El adulto facilita la secuencia; los niños indican opciones y realizan movimientos. |
| Ejecución    | Aplicación web local, offline, pantalla completa, conectada por HDMI a TV/videobeam.            |

## 1.2 Objetivos pedagógicos

- Comprender que los músculos son partes del cuerpo que están debajo de la piel y ayudan a movernos junto con los huesos.

- Relacionar los músculos con acciones concretas: caminar, correr, saltar, bailar, agacharse y abrazar.

- Reconocer hábitos básicos de cuidado: alimentación variada, agua, actividad física y descanso.

- Fomentar participación, turnos, conversación, observación y movimiento colectivo.

- Evitar terminología anatómica compleja, competencia negativa y mensajes de vergüenza corporal.

# 2. Experiencia y flujo general

| **Orden** | **Escena**                             | **Duración orientativa** | **Resultado**                                               |
|-----------|----------------------------------------|--------------------------|-------------------------------------------------------------|
| 0         | Video de llegada al colegio y al salón | 1:30–2:30                | Max llega a Colorín Colorado y se presenta.                 |
| 1         | Max cuenta que perdió sus músculos     | 1 min                    | Los niños aceptan ayudarlo.                                 |
| 2         | Reconstrucción de 16 zonas musculares  | 8–10 min                 | Los niños activan overlays y Max cambia.                    |
| 3         | Circuito frontal de movimiento         | 3–5 min                  | Los niños imitan movimientos y Max supera obstáculos.       |
| 4         | Alimentación variada                   | 3–4 min                  | Los niños ayudan a elegir alimentos variados.               |
| 5         | Hidratación                            | 1–2 min                  | Los niños seleccionan agua.                                 |
| 6         | Descanso                               | 1–2 min                  | Los niños ayudan a Max a dormir.                            |
| 7         | Celebración final                      | 2–3 min                  | Max agradece a Jardín B y se muestran los nombres/diplomas. |

Duración estimada total: 21–29 minutos. El facilitador puede saltar, repetir o extender una escena si la dinámica del grupo lo requiere.

> Revisión de la docente (hallazgo 5 del encargo): el circuito de movimiento
> baja de 7–9 min a 3–5 min. No se recorta el movimiento de los niños, se
> recorta la espera: los cronómetros de 20 y 15 segundos pasan a 9–14 s de
> movimiento y 5 s de respuesta. Si el salón pide más, el botón «extender»
> del facilitador suma 10 s por pulsación, sin límite.

# 3. Dirección de arte: personaje Max

## 3.1 Diseño visual

- Personaje 2D original, amigable, expresivo y fácil de reconocer desde lejos.

- Proporciones estilizadas para público preescolar: cabeza expresiva, ojos grandes y silueta clara.

- Definir una hoja de modelo (model sheet) antes de producir piezas: vista frontal, posterior y 3/4; paleta de color; vestuario; proporciones; expresiones.

- Crear dos estados principales: Max delgado y Max musculoso. Deben mantener rostro, cabello, traje, colores y escala.

- El estado delgado no debe ridiculizar el cuerpo ni asociar delgadez con debilidad moral. La historia es una fantasía de pérdida temporal de músculos.

- El cuerpo base debe estar diseñado desde el inicio para recibir los overlays musculares sin que parezcan piezas flotantes.

## 3.2 Recursos gráficos requeridos

| **ID** | **Recurso**            | **Formato/entrega**                                                          | **Uso**                                                                               |
|--------|------------------------|------------------------------------------------------------------------------|---------------------------------------------------------------------------------------|
| ART-01 | Model sheet de Max     | PNG de referencia + fuente editable                                          | Guía de consistencia.                                                                 |
| ART-02 | Max delgado frontal    | PNG RGBA cuerpo completo                                                     | Escena 1.                                                                             |
| ART-03 | Max musculoso frontal  | PNG RGBA, misma pose/escala                                                  | Transformación y final.                                                               |
| ART-04 | Max posterior          | PNG RGBA, misma escala                                                       | Mostrar músculos posteriores.                                                         |
| ART-05 | 16 overlays musculares | 16 PNG RGBA alineados a un lienzo común                                      | Aparición por clic.                                                                   |
| ART-06 | Expresiones            | Sprites o capas: alegría, sorpresa, esfuerzo, cansancio, sueño y celebración | Diálogos.                                                                             |
| ART-07 | Animaciones            | Spritesheets o rig 2D                                                        | Idle, hablar, señalar, correr, saltar, esquivar, agacharse, beber, dormir y celebrar. |
| ART-08 | Fondos                 | PNG/WebP 16:9                                                                | Circuito frontal, mesa de comida, dormitorio, final.                                  |
| ART-09 | Elementos UI           | SVG/PNG/CSS                                                                  | Botones, progreso, panel de facilitador y transiciones.                               |
| ART-10 | Alimentos y objetos    | PNG RGBA                                                                     | Frutas, verduras, proteínas, agua, cama, luna, estrellas.                             |

## 3.3 Reglas de exportación

- Personajes y overlays en PNG con transparencia real (canal alfa).

- Todas las piezas musculares deben compartir lienzo, escala, pivote y coordenadas de referencia.

- Entregar fuente editable y exportaciones finales.

- Nombrar los recursos con convenciones estables y documentar sus dimensiones.

- Separar capas de cuerpo, músculo, traje, cara y efectos cuando la composición lo requiera.

- Optimizar el peso de imágenes sin perder calidad perceptible en pantalla grande.

# 4. Introducción: video composite de Colorín Colorado

La introducción es un video preproducido. El equipo integra a Max 2D dentro de las grabaciones reales del colegio. La aplicación solo debe reproducir el MP4 y pasar a la escena interactiva al terminar.

## 4.1 Grabaciones necesarias

1.  Fachada o plano identificable del colegio Colorín Colorado.

2.  Entrada principal y llegada al colegio.

3.  Recorrido estable desde la entrada hacia el salón.

4.  Puerta o señal del salón Jardín B.

5.  Plano general del salón preparado y sin niños, para integrar a Max.

6.  Planos de referencia de iluminación y perspectiva.

## 4.2 Requisitos de grabación y edición

- Grabar horizontal 16:9, idealmente 1920×1080 o 4K, 30 fps.

- Usar tomas estables, sin zoom digital, con 3–5 segundos quietos al principio y al final.

- Evitar contraluces fuertes y movimientos rápidos de cámara.

- Integrar a Max con escala, perspectiva, dirección de luz y sombra coherentes.

- Se recomienda composición 2D estilizada; no hace falta perseguir realismo fotográfico.

- Solicitar autorización del colegio y de acudientes si aparecen menores identificables. Preferir grabar espacios vacíos.

| **Entregable**    | **Formato**                  | **Aceptación**                                                 |
|-------------------|------------------------------|----------------------------------------------------------------|
| Video final       | MP4 H.264, 1920×1080, 30 fps | Se reproduce localmente, voz sincronizada y transición limpia. |
| Audio maestro     | WAV                          | Voz clara y sin saturación.                                    |
| Proyecto editable | Formato del editor elegido   | Permite ajustar textos, timing y posición de Max.              |

Guion orientativo: «¡Hola! ¿Dónde estoy? ¡Qué colegio tan bonito! ¡Estoy en Colorín Colorado! Me dijeron que aquí estudian unos niños increíbles del Jardín B. ¡Hola, exploradores! Soy Max y necesito su ayuda: he perdido mis músculos. ¿Me ayudan a recuperarlos?»

# 5. Escena 1: reconstrucción de los 16 músculos

Max aparece delgado en una pose frontal. Los niños, uno por uno, indican qué parte del cuerpo desean ayudar a recuperar. El adulto facilitador selecciona la zona desde un panel de 16 botones. El overlay correspondiente aparece sobre Max con animación y sonido.

## 5.1 Mapa de zonas didácticas

| **N.º** | **Zona didáctica**              | **Referencia orientativa** | **Vista**           |
|---------|---------------------------------|----------------------------|---------------------|
| 1       | Brazo superior izquierdo        | Bíceps                     | Frontal             |
| 2       | Brazo superior derecho          | Bíceps                     | Frontal             |
| 3       | Brazo posterior izquierdo       | Tríceps                    | Posterior           |
| 4       | Brazo posterior derecho         | Tríceps                    | Posterior           |
| 5       | Antebrazo izquierdo             | Músculos del antebrazo     | Frontal             |
| 6       | Antebrazo derecho               | Músculos del antebrazo     | Frontal             |
| 7       | Pecho                           | Pectorales                 | Frontal             |
| 8       | Abdomen                         | Abdominales                | Frontal             |
| 9       | Espalda superior                | Músculos de espalda        | Posterior           |
| 10      | Espalda inferior                | Músculos de espalda        | Posterior           |
| 11      | Muslo izquierdo                 | Cuádriceps                 | Frontal             |
| 12      | Muslo derecho                   | Cuádriceps                 | Frontal             |
| 13      | Parte posterior muslo izquierdo | Isquiotibiales             | Posterior           |
| 14      | Parte posterior muslo derecho   | Isquiotibiales             | Posterior           |
| 15      | Pantorrilla izquierda           | Gemelos/sóleo              | Posterior o lateral |
| 16      | Pantorrilla derecha             | Gemelos/sóleo              | Posterior o lateral |

Aclaración anatómica: son 16 zonas didácticas, no 16 músculos anatómicos únicos. No mostrar músculos posteriores como si estuvieran visibles desde una vista frontal. El personaje debe girar a una pose posterior para activar las zonas 3, 4, 9, 10, 13, 14 y, según el diseño final, 15 y 16.

## 5.2 Secuencia de interacción

7.  Max pregunta quién quiere ayudarlo y qué zona desea recuperar.

8.  El niño indica verbalmente la zona; el facilitador lo acompaña si necesita opciones.

9.  El facilitador hace clic/touch en el número correspondiente del panel.

10. El overlay aparece con animación breve de escala, elasticidad o brillo.

11. Max reacciona con una frase corta y una expresión.

12. El contador de avance se actualiza: 1/16, 2/16, etc.

13. Se alternan vistas frontal y posterior cuando sea necesario.

14. Cada niño tiene un turno individual; la zona número 16 puede elegirse colectivamente si participan 15 niños.

15. Al completar las 16 zonas, Max realiza una transformación final a su estado musculoso.

## 5.3 Comportamiento funcional

- Cada overlay se activa una sola vez; no duplicar al repetir clic.

- Las piezas activadas permanecen visibles al cambiar entre vista frontal y posterior.

- El progreso cuenta zonas únicas activadas.

- El facilitador dispone de reinicio para ensayos, no como control prominente durante la actividad.

- Los botones deben ser grandes, numerados y fáciles de pulsar.

- Cada zona tiene nombre interno, etiqueta infantil, vista, asset, frase de Max y posición/anchor.

Ejemplo de respuesta: «¡Mira! ¡Me está creciendo el músculo del brazo! Ahora puedo flexionarlo. ¡Gracias por ayudarme!».

# 6. Escena 2: circuito frontal de movimiento

La escena utiliza perspectiva frontal. Max mira hacia los niños y los obstáculos se presentan frente a él, con señales grandes y claras. No se construirá un juego de plataformas lateral.

| **Reto**          | **Instrucción de Max**                          | **Acción de los niños**                      | **Respuesta de Max**      |
|-------------------|-------------------------------------------------|----------------------------------------------|---------------------------|
| Saltar            | «¡Saltemos hacia arriba!»                       | Cinco saltos suaves o elevarse sobre puntas. | Max salta el obstáculo.   |
| Derecha/izquierda | «¡Un paso a la derecha! ¡Ahora a la izquierda!» | Pasos laterales pequeños.                    | Max esquiva objetos.      |
| Correr            | «¡Corramos en nuestro lugar!»                   | Marcha o trote suave en el sitio.            | Max avanza hacia la meta. |
| Agacharse         | «¡Abajo! ¡Ahora arriba!»                        | Flexión suave de rodillas o inclinarse.      | Max esquiva una barrera.  |
| Bailar            | «¡Baile de superhéroes!»                        | Movimiento libre durante 15–20 segundos.     | Max baila y celebra.      |

## 6.1 Reglas de seguridad

- El facilitador verifica que haya espacio libre de muebles y objetos.

- Ofrecer alternativa de bajo impacto para cada reto.

- No pedir carreras reales entre los niños ni desplazamientos rápidos por el salón.

- No penalizar a nadie por no realizar un movimiento.

- Evitar parpadeos intensos, cámara temblorosa o movimiento visual brusco.

- Dejar pausas entre instrucciones para que los niños puedan escuchar y actuar.

## 6.2 Animaciones necesarias

- Idle frontal y respiración

- Hablar/gesticular

- Señalar

- Correr en el sitio

- Saltar

- Esquivar a izquierda/derecha

- Agacharse y levantarse

- Bailar

- Celebrar

# 7. Escena 3: cuidado de Max

## 7.1 Alimentación variada

Max llega cansado y aparece una mesa con un plato. Los niños eligen o arrastran alimentos al plato. El propósito es enseñar variedad y hábitos, no etiquetar alimentos como moralmente buenos o malos.

| **Elemento**         | **Ejemplos**                           | **Mensaje**                                                                      |
|----------------------|----------------------------------------|----------------------------------------------------------------------------------|
| Frutas               | Manzana, banano, naranja               | «Las frutas ayudan a cuidar nuestro cuerpo».                                     |
| Verduras             | Brócoli, zanahoria, tomate             | «Las verduras también nos ayudan a crecer sanos».                                |
| Proteínas            | Huevo, pescado, pollo, fríjoles        | «Estos alimentos ayudan a nuestro cuerpo a crecer y repararse».                  |
| Lácteos/alternativas | Leche, yogur y alternativas apropiadas | «Algunos alimentos aportan calcio y proteínas».                                  |
| Golosinas            | Caramelo, pastel, gaseosa              | «Podemos disfrutarlos de vez en cuando; no reemplazan una alimentación variada». |

- Permitir arrastrar y soltar o pulsar «Agregar al plato» como alternativa.

- Dar feedback positivo y neutral, nunca avergonzar por una selección.

- No utilizar conteo de calorías, dietas ni peso corporal.

- Mostrar que una alimentación variada se compone de distintos grupos de alimentos.

## 7.2 Hidratación

Max expresa sed después de jugar. Los niños seleccionan agua. Max bebe y dice: «¡El agua ayuda a mantener nuestro cuerpo hidratado!»

## 7.3 Descanso

Max bosteza y los niños lo ayudan a acostarse. Se atenúa la luz, aparece la luna y suena música tranquila. Mensaje: «Dormir y descansar ayuda a nuestro cuerpo a recuperarse».

# 8. Final y personalización

- Max aparece musculoso y agradece a los niños de Colorín Colorado, Jardín B.

- Mostrar los nombres de pila en un mural de exploradores, si se cuenta con autorización.

- Generar diplomas individuales opcionales con el título «Guardián de los Músculos».

- El diploma puede imprimirse o guardarse localmente; no necesita cuenta ni envío por correo.

Usar solo nombres de pila. No incluir apellidos, fotografías ni otros datos de los menores sin autorización específica.

# 9. Arquitectura técnica mínima

La arquitectura debe ser deliberadamente sencilla porque el proyecto es puntual y no comercial. Se recomienda una aplicación web estática que se ejecute localmente. Claude Code será el entorno/agente utilizado para desarrollar el código, no un servicio de producción ni un backend.

| **Componente**     | **Tecnología sugerida**                  | **Responsabilidad**                                                   |
|--------------------|------------------------------------------|-----------------------------------------------------------------------|
| Interfaz y control | HTML5 + CSS3 + JavaScript ES modules     | Inicio, panel de facilitador, navegación y botones.                   |
| Motor 2D           | Phaser 3                                 | Escenas, sprites, animaciones, overlays, eventos y temporizadores.    |
| Build local        | Vite                                     | Servidor de desarrollo y empaquetado de recursos.                     |
| Video              | HTML5 \<video\>                          | Reproducción del MP4 composite.                                       |
| Audio              | HTMLAudioElement / Web Audio API         | Voz, música, efectos y volumen.                                       |
| Configuración      | JSON local                               | Colegio, salón, lista de nombres y rutas de recursos.                 |
| Persistencia       | Memoria de sesión; localStorage opcional | Recordar progreso durante ensayo, sin almacenar información sensible. |
| Distribución       | Carpeta local empaquetada                | Ejecución sin internet en el computador del evento.                   |

No incluir: backend, API remota, autenticación, cuentas, base de datos, analítica, pagos, panel de administración, despliegue cloud, sistema multi-tenant, escalabilidad comercial ni telemetría.

## 9.1 Flujo de escenas

> BOOT / VALIDATE ASSETS  
> → INTRO VIDEO  
> → MAX DIALOGUE  
> → MUSCLE SCENE (16 OVERLAYS)  
> → FRONT MOVEMENT SCENE (5 RETOS)  
> → NUTRITION SCENE  
> → HYDRATION SCENE  
> → SLEEP SCENE  
> → FINALE / DIPLOMAS

## 9.2 Estructura de carpetas

> muscoland/  
> ├── index.html  
> ├── package.json  
> ├── vite.config.js  
> ├── README.md  
> ├── public/  
> │ └── assets/  
> │ ├── video/intro_colorin.mp4  
> │ ├── audio/voice/  
> │ ├── audio/music/  
> │ ├── audio/sfx/  
> │ ├── characters/max/model/  
> │ ├── characters/max/skinny/  
> │ ├── characters/max/muscular/  
> │ ├── characters/max/spritesheets/  
> │ ├── muscles/front/  
> │ ├── muscles/back/  
> │ ├── backgrounds/muscle/  
> │ ├── backgrounds/movement-front/  
> │ ├── backgrounds/nutrition/  
> │ ├── backgrounds/bedroom/  
> │ ├── backgrounds/finale/  
> │ ├── food/  
> │ └── ui/  
> ├── src/  
> │ ├── main.js  
> │ ├── app/AppController.js  
> │ ├── app/SceneFlow.js  
> │ ├── config/school.json  
> │ ├── config/students.json  
> │ ├── config/game.json  
> │ ├── audio/AudioManager.js  
> │ ├── data/muscles.js  
> │ ├── data/movementChallenges.js  
> │ ├── data/foodItems.js  
> │ ├── scenes/IntroScene.js  
> │ ├── scenes/MuscleScene.js  
> │ ├── scenes/MovementFrontScene.js  
> │ ├── scenes/NutritionScene.js  
> │ ├── scenes/HydrationScene.js  
> │ ├── scenes/SleepScene.js  
> │ ├── scenes/FinalScene.js  
> │ ├── components/MaxCharacter.js  
> │ ├── components/MuscleOverlay.js  
> │ ├── components/DialogueBox.js  
> │ └── styles/main.css  
> └── docs/  
> ├── asset-manifest.xlsx  
> └── test-plan.md

## 9.3 Configuración de colegio y estudiantes

> // school.json  
> {  
> "schoolName": "Colorín Colorado",  
> "classroomName": "Jardín B",  
> "gameTitle": "MuscoLand",  
> "language": "es-CO",  
> "introVideo": "/assets/video/intro_colorin.mp4"  
> }
>
> // students.json — completar solo con nombres autorizados  
> \[  
> { "id": "student-01", "firstName": "NOMBRE_1" },  
> { "id": "student-02", "firstName": "NOMBRE_2" }  
> \]

El archivo students.json se completa cuando el colegio/familias autoricen el uso de los nombres de pila. Los nombres no deben enviarse a servicios externos.

# 10. Requisitos funcionales

| **ID** | **Requisito**                                                        | **Prioridad** |
|--------|----------------------------------------------------------------------|---------------|
| RF-01  | Iniciar en pantalla completa y adaptarse a 1920×1080.                | Alta          |
| RF-02  | Reproducir video local y pasar a la escena interactiva al finalizar. | Alta          |
| RF-03  | Pausar/reanudar/reiniciar video desde controles del facilitador.     | Media         |
| RF-04  | Mostrar 16 zonas y activar overlays mediante clic/touch.             | Alta          |
| RF-05  | Actualizar progreso de zonas únicas activadas.                       | Alta          |
| RF-06  | Mostrar vista posterior para zonas musculares posteriores.           | Alta          |
| RF-07  | Ejecutar cinco retos de movimiento en vista frontal.                 | Alta          |
| RF-08  | Repetir instrucciones de voz.                                        | Alta          |
| RF-09  | Seleccionar o arrastrar alimentos a un plato.                        | Alta          |
| RF-10  | Seleccionar agua para hidratar a Max.                                | Alta          |
| RF-11  | Animar a Max acostándose y durmiendo.                                | Alta          |
| RF-12  | Mostrar colegio, salón y nombres configurados.                       | Alta          |
| RF-13  | Mostrar celebración final y diplomas opcionales.                     | Media         |
| RF-14  | Funcionar completamente offline.                                     | Alta          |
| RF-15  | Incluir controles de pausa, volver, volumen y reinicio.              | Alta          |

# 11. Requisitos no funcionales

- Compatibilidad con Chrome o Edge actuales en Windows.

- Objetivo de rendimiento de 30–60 FPS en un portátil moderno.

- Resolución de diseño 1920×1080 con escalado proporcional.

- Todos los recursos esenciales locales; sin CDN ni APIs externas.

- Audio controlable por separado: voz, música y efectos.

- Botones grandes, contraste alto y texto mínimo.

- Precarga de assets y pantalla de diagnóstico antes de comenzar.

- Sin envío ni recopilación de datos personales de niños.

# 12. Audio y guion

Para la presentación final, grabar previamente la voz de Max. La síntesis de voz del navegador puede utilizarse en prototipos, pero no debe ser una dependencia crítica.

- Frases cortas, tono cálido y ritmo pausado.

- Dejar silencios para respuestas de los niños y participación del adulto.

- IDs estables de audio: intro_01, muscle_01, movement_jump_01, nutrition_01, hydration_01, sleep_01.

- Normalizar niveles para que la voz siempre sea entendible sobre música y efectos.

- Incluir botón para repetir la última instrucción.

# 13. Plan de producción

| **Fase**              | **Trabajo**                                                                     | **Entregable verificable**                        |
|-----------------------|---------------------------------------------------------------------------------|---------------------------------------------------|
| 0\. Preparación       | Crear proyecto local, instalar dependencias, estructura y validación de assets. | Aplicación base ejecuta en el equipo.             |
| 1\. Biblia visual     | Aprobar Max 2D, colores, proporciones, expresiones y poses frontal/posterior.   | Model sheet aprobado.                             |
| 2\. Prueba de overlay | Crear Max delgado/musculoso y dos overlays de prueba.                           | Dos piezas alineadas y animadas dentro de Phaser. |
| 3\. Escena muscular   | Completar 16 overlays, selección por facilitador, progreso y transformación.    | Escena 1 terminada.                               |
| 4\. Circuito frontal  | Crear escenario, animaciones y cinco retos de movimiento.                       | Escena 2 terminada.                               |
| 5\. Cuidado           | Alimentos, selección/arrastre, agua, cama y sueño.                              | Escena 3 terminada.                               |
| 6\. Video composite   | Grabar colegio, integrar Max, editar y exportar MP4.                            | Introducción final probada.                       |
| 7\. Personalización   | Configurar Colorín Colorado, Jardín B y nombres autorizados.                    | Experiencia personalizada.                        |
| 8\. QA y ensayo       | Probar offline, audio, pantalla, controles y recorrido completo.                | Build final listo para actividad.                 |

Orden recomendado: no producir los 16 overlays ni todas las animaciones antes de validar la prueba vertical de dos overlays. Esa prueba confirma el modelo del personaje, el tamaño, las coordenadas y el mecanismo de integración.

# 14. Requisitos de hardware y ejecución

| **Elemento**          | **Recomendación**                                                                               |
|-----------------------|-------------------------------------------------------------------------------------------------|
| Computador            | Windows 10/11, Intel Core i5 o Ryzen 5, 8 GB RAM mínimo; 16 GB recomendado.                     |
| Pantalla              | TV o videobeam Full HD, 1920×1080.                                                              |
| Conexión              | HDMI; no requiere internet.                                                                     |
| Audio                 | Parlantes externos con volumen suficiente para el salón.                                        |
| Control               | Mouse inalámbrico o pantalla táctil.                                                            |
| Navegador             | Chrome o Edge actualizado.                                                                      |
| Entorno de desarrollo | Node.js LTS, npm y Visual Studio Code u otro editor; Claude Code como asistente de programación. |

El equipo debe probar el build final en el mismo computador, navegador, pantalla y sistema de audio que se usarán en Colorín Colorado.

# 15. Pruebas y criterios de aceptación

| **Prueba**      | **Criterio de aceptación**                                                    |
|-----------------|-------------------------------------------------------------------------------|
| Offline         | Con Wi-Fi desactivado, el juego abre y todas las escenas funcionan.           |
| Intro           | MP4 se reproduce, se puede pausar y termina en la escena muscular.            |
| Overlays        | Los 16 overlays aparecen alineados, una sola vez y en la vista correcta.      |
| Progreso        | El contador solo suma zonas únicas.                                           |
| Turnos          | 15 niños pueden participar y queda una elección grupal final.                 |
| Circuito        | Los cinco retos tienen voz, tiempo y respuesta visual.                        |
| Seguridad       | Cada reto tiene alternativa de bajo impacto y no exige correr por el salón.   |
| Alimentación    | Feedback respetuoso; no hay mensajes de culpa o prohibición absoluta.         |
| Agua y descanso | Se entiende que el agua hidrata y el sueño permite descansar/recuperarse.     |
| Audio           | No se solapan diálogos importantes; volumen regulable.                        |
| Final           | Se muestra Colorín Colorado, Jardín B y cierre de la aventura.                |
| Recuperación    | El facilitador puede volver a una escena o reiniciar sin cerrar el navegador. |

# 16. Riesgos y mitigaciones

| **Riesgo**                            | **Mitigación**                                                    |
|---------------------------------------|-------------------------------------------------------------------|
| Grabación inestable                   | Tomas cortas, estabilizadas y con pausas al inicio/final.         |
| Overlays fuera de posición            | Lienzo común, pivotes comunes y prueba temprana.                  |
| Músculos posteriores en vista frontal | Crear pose posterior o no mostrarlos hasta cambiar de vista.      |
| Audio bloqueado por navegador         | Botón de inicio que habilite audio y pruebas en equipo real.      |
| Demasiada duración                    | Retos cortos y control del facilitador.                           |
| Touch impreciso                       | Áreas de pulsación grandes y alternativa mouse.                   |
| Falla de internet                     | Empaquetar todos los recursos y ensayar offline.                  |
| Privacidad de menores                 | Nombres de pila autorizados; no subir datos a servicios externos. |

# 17. Privacidad, permisos y seguridad

- El uso de nombres de pila requiere autorización del colegio y/o acudientes según corresponda.

- Evitar filmar niños identificables; si aparecen, obtener autorizaciones correspondientes.

- No utilizar fotografías, voces o datos de los menores en herramientas externas sin autorización.

- No recopilar información sobre salud, peso, rendimiento o capacidades físicas.

- Realizar movimientos con supervisión y espacio despejado.

- Evitar comparaciones entre cuerpos: Max recupera la capacidad de jugar y moverse, no obtiene valor personal por verse musculoso.

# 18. Entregables del equipo

- Proyecto fuente con package.json, instrucciones de instalación y ejecución.

- Build local que funcione offline.

- Model sheet y fuentes editables de Max.

- Max delgado, Max musculoso y pose posterior.

- 16 overlays PNG transparentes alineados y documentados.

- Spritesheets o rig 2D con animaciones requeridas.

- Fondos, UI, alimentos, cama y objetos.

- Video composite MP4 y proyecto de edición.

- Audios de Max, música y efectos.

- Configuración JSON de colegio, salón y lista autorizada de nombres.

- Manifiesto de assets y plan de pruebas ejecutado.

- Manual de operación para el adulto facilitador.

# 19. Definition of Done del prototipo inicial

- El proyecto abre localmente en Chrome/Edge.

- Max delgado aparece en pantalla con la pose aprobada.

- Dos overlays de prueba se activan por clic/touch y quedan alineados.

- Cada overlay tiene animación, sonido y diálogo.

- El contador se actualiza correctamente.

- El facilitador puede reiniciar la prueba.

- El prototipo funciona sin internet.

# 20. Instrucción inicial para Claude Code

El equipo puede entregar a Claude Code la siguiente instrucción como primer prompt de implementación:

> Construye la base de MuscoLand como una aplicación web local y offline.  
> Es un proyecto educativo puntual y no comercial para una actividad presencial  
> con niños de 4 años. No crees backend, autenticación, base de datos, API remota,  
> analítica, cuentas ni funciones comerciales.  
>   
> Usa HTML5, CSS3, JavaScript ES modules, Vite y Phaser 3. Configura el proyecto  
> con una escena de diagnóstico que cargue school.json, students.json y game.json,  
> valide la existencia de assets locales y muestre un menú técnico de prueba.  
>   
> Implementa primero una escena MuscleScene con un personaje placeholder 2D  
> centrado, un cuerpo base y dos overlays PNG transparentes activables por clic  
> o touch. Los overlays deben compartir lienzo, escala y coordenadas. Al activar  
> una zona, reproduce una animación breve, actualiza un contador de zonas únicas  
> y ejecuta un diálogo de audio configurable. Añade un control de reinicio para  
> el facilitador.  
>   
> No inventes assets finales: usa placeholders claramente identificados hasta  
> que el equipo entregue los diseños aprobados. Mantén el código modular y  
> documenta cómo ejecutar el proyecto localmente. La prioridad es validar la  
> prueba vertical de dos overlays antes de desarrollar las demás escenas.

# 21. Próximas acciones inmediatas

16. Crear el repositorio y la base local Vite + Phaser 3.

17. Definir la biblia visual de Max y aprobar el diseño 2D.

18. Crear Max delgado y musculoso con misma pose, escala y lienzo.

19. Crear dos overlays piloto y probar su alineación en Phaser.

20. Definir formalmente la vista posterior para las zonas musculares posteriores.

21. Grabar los planos del colegio y salón siguiendo la guía audiovisual.

22. Solo después de validar el prototipo, producir los 16 overlays y el resto de escenas.

Fin del documento. La prioridad de este proyecto es una experiencia educativa personalizada, atractiva, confiable y fácil de ejecutar en una única actividad presencial. La solución debe permanecer simple y proporcional a ese propósito.
