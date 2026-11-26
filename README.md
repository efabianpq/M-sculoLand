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
| `npm run assets:placeholders` | Genera assets placeholder (se implementa en la tarea P3). |
| `npm run assets:validar` | Valida `docs/asset-manifest.json` contra los assets en disco (se implementa en la tarea P3). |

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

## Estructura

Sigue la sección 9.2 de `docs/ESPECIFICACION.md` y la sección 8 de
`docs/ARQUITECTURA.md`. Las etapas de juego (`IntroScene`, `MuscleScene`,
etc.) son por ahora pantallas placeholder: se implementan en las tareas
P4 en adelante.
