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
