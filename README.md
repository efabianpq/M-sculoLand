# MuscoLand

Aplicación educativa **puntual y no comercial** para ~15 niños de 4 años
(Colegio Colorín Colorado, Jardín B). Antes se llamaba «Músculo Manía».

No tiene backend, API remota, base de datos, cuentas, analítica, telemetría
ni recursos de internet en ejecución: todo corre localmente en el navegador.

Documentos de referencia:

- `docs/ESPECIFICACION.md`
- `docs/ARQUITECTURA.md`
- `docs/PLAN_CONSTRUCCION.md`

## Requisitos

- Node.js LTS y npm.
- Google Chrome o Microsoft Edge (Windows).

## Instalación

```bash
npm install
```

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta Vite en modo desarrollo (`http://localhost:5173`). |
| `npm run build` | Genera la carpeta `dist/` lista para el evento. |
| `npm run preview` | Sirve `dist/` con el servidor de Vite, para probar el build rápido. |
| `npm run assets:placeholders` | Genera los assets placeholder en `public/assets` y reescribe el manifiesto. |
| `npm run assets:validar` | Valida `docs/asset-manifest.json` contra los assets en disco y contra `src/data/muscles.js`. |
| `npm run datos:validar` | Valida `src/data/*.js`: 16 zonas únicas, ids de audio sin repetir y frases de 12 palabras o menos. |
| `npm run pruebas` | Pruebas automáticas de la escena muscular (overlays, progreso y turnos). Node puro, sin navegador. |

## Ejecutar el día del evento (sin terminal)

1. `npm run build` (una sola vez, o cada vez que cambie el código).
2. Doble clic en `iniciar.bat`: arranca `scripts/servidor.mjs` (un servidor
   estático sin dependencias, solo en `127.0.0.1`) y abre Chrome o Edge en
   modo kiosco a pantalla completa.
3. Al cerrar el navegador, `iniciar.bat` detiene el servidor automáticamente.

`index.html` no se puede abrir con doble clic directamente: los módulos ES
y los `fetch` de configuración requieren un origen `http://`, no `file://`.

## Personalizar colegio, salón y nombres

- `public/config/school.json` — nombre del colegio, salón y título.
- `public/config/game.json` — orden de las etapas y parámetros de pantalla.
- `public/config/students.example.json` — **va al repositorio**, solo con
  los marcadores `NOMBRE_1`…`NOMBRE_15`.
- `public/config/students.json` — **no va al repositorio** (ver
  `.gitignore`). Si no existe, la app usa `students.example.json` y muestra
  «Explorador 1…15». Se completa solo con nombres de pila autorizados por el
  colegio y las familias, y nunca se sube a ningún servicio externo. Para
  personalizar un `dist/` ya compilado sin volver a ejecutar `npm run
  build`, basta con copiar `students.json` dentro de `dist/config/`.

## Diagnóstico inicial (`BootScene`)

Al abrir la app, `BootScene` carga `school.json`, `game.json` y
`students.json`/`students.example.json`, comprueba los assets no opcionales
de `docs/asset-manifest.json` y muestra una lista verde/roja legible. El
botón grande «Comenzar» es el gesto que activa pantalla completa. El menú
técnico inferior permite saltar directamente a cualquier etapa durante el
desarrollo.

## Prueba vertical de músculos (`MuscleScene`)

Es la prueba vertical de la sección 19 de la especificación: valida el modelo
del personaje, las coordenadas y el mecanismo de capas antes de producir los
16 overlays.

- Max delgado placeholder sobre el **lienzo común** de 1536 × 2048 con pivote
  en la línea de suelo. Cuerpo y overlays son imágenes del mismo tamaño,
  dibujadas en el mismo contenedor: comparten lienzo, escala, pivote y
  coordenadas por construcción.
- Panel de 16 botones numerados de 176 × 176 px (4 × 4). Solo las zonas **1 y
  7** están activas mientras dura la prueba; las otras 14 se ven
  deshabilitadas para comprobar la disposición definitiva. La lista está en
  `ZONAS_HABILITADAS`, en `src/data/muscles.js`.
- Cada activación: aparición con escala elástica y un único pulso de brillo
  (sin parpadeos), efecto de sonido, frase de Max y contador de zonas únicas.
  Repetir el clic no suma ni duplica la pieza.
- Controles del facilitador, discretos en la esquina inferior derecha y al
  25 % de opacidad: **reiniciar** (mantener pulsado 2 s, con anillo de
  progreso) y **volver al chequeo** (mantener pulsado 0,6 s).
- Tecla **D**: modo técnico. Dibuja la cuadrícula del lienzo cada 128 px, el
  borde del lienzo, el eje de simetría, la línea de suelo, la caja y el ancla
  de las 16 zonas, los FPS y el tamaño real de las zonas táctiles.

Todas las posiciones salen de `src/data/muscles.js` y se convierten en un
solo sitio, `src/app/Lienzo.js`. Los textos de Max viven en
`src/data/guion.js` y los valida la docente antes de grabar la voz.

## Estructura

Sigue la sección 9.2 de `docs/ESPECIFICACION.md` y la sección 8 de
`docs/ARQUITECTURA.md`. Las etapas `IntroScene`, `MovementFrontScene`,
`NutritionScene`, `HydrationScene`, `SleepScene`, `DialogueScene` y
`FinalScene` son todavía pantallas placeholder: se implementan en las tareas
P5 en adelante.
