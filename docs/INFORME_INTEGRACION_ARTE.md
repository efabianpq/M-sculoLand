# Informe de integración del arte de Max

Qué hace Max en cada etapa con el arte ilustrado de las Fases 1-3, qué
piezas son sustitutos y qué queda pendiente. Las capturas que lo respaldan
están en `docs/capturas-arte/`, tomadas a 1920 × 1080 del lienzo real del
juego (no de la ventana del navegador).

Compañeros de este documento: `docs/INFORME_ARTE.md` mide la entrega de arte
pieza a pieza, y `src/data/maxAnimaciones.js` es el catálogo ejecutable de
las 22 acciones, con el motivo de cada sustituto escrito al lado.

---

## 1. Qué hace Max en cada etapa

| Etapa | Acciones y expresiones | Sustitutos activos | Capturas |
|---|---|---|---|
| **Intro** (`intro`) | D1 idle mientras entra caminando; D2 hablar con la frase de llegada | *Caminar* no existe en la entrega: Max reproduce su idle y el desplazamiento lo hace la escena | `01-intro` |
| **Diálogo** (`dialogo`) | D1 idle, D2 hablar; expresiones del delgado: preocupación, risa, sorpresa, esfuerzo, una por parlamento | — | `02-dialogo-1..4` |
| **Zonas musculares** (`muscle`) | Pose base delgada (frontal y posterior) con respiración; giro entre vistas; al completar 16/16: transformación, M4 flexionar y expresión celebración | *Girar* (D6) no se entregó: lo resuelve un tween que estrecha a Max hasta el canto y cambia de vista ahí | `03-muscle-1..6` |
| **Circuito** (`movement`) | M8 correr, M5 saltar, M6 esquivar (con espejo según el lado), M7 agacharse, M9 bailar, M10 celebrar, M1 idle entre retos | *Señalar* (M3) → clip de hablar (M2) | `04-movement-*` |
| **Alimentación** (`nutrition`) | Expresión cansancio al llegar, M1 idle tras el primer alimento, M2 hablar en cada reacción, expresión risa con el plato variado | *Cansado* (M11) → expresión cansancio sostenida | `05-nutrition-1..2` |
| **Hidratación** (`hydration`) | Expresión sed, M12 beber, expresión risa | — | `06-hydration-1..3` |
| **Descanso** (`sleep`) | Expresión bostezo, acostarse, M15 dormir en bucle con zZz, despertar y M10 celebrar | *Bostezar* (M13) → expresión bostezo. *Acostarse* (M14) y *despertar* (M16) → fundido corto hasta la cama y de vuelta | `07-sleep-1..3` |
| **Final** (`finale`) | M4 flexionar, M10 celebrar, expresión celebración; mural y diplomas | *Agradecer* (M17) → flexionar + risa | `08-finale-1..4` |

En cualquier etapa, cuando Max habla reproduce D2/M2 mientras dura su voz y
vuelve a su pose al terminar. Cuenta las voces encadenadas para no cerrar la
boca entre dos frases seguidas, y las frases que suenan mientras está
haciendo otra cosa —bebiendo, saltando, dormido— se piden con `gesto: false`
para no interrumpir el gesto.

## 2. Los 16 overlays musculares

Se recortan del PNG del Max **musculoso** con una máscara suave por zona
(`npm run arte:overlays`), así que encajan sobre el cuerpo por construcción.
Comprobación automática del propio generador, del cuello para abajo:

| Vista | Diferencia media contra la base musculosa | Píxeles comparados |
|---|---|---|
| Frontal | 5,14 / 255 (2,0 %) | 176 378 |
| Posterior | 5,27 / 255 (2,1 %) | 185 805 |

Lo que queda de diferencia es el contorno y la cabeza, que no cubre ninguna
zona porque no es un músculo del mapa didáctico (§5.1). No hay halos ni
costuras: la hoja de contacto
(`docs/capturas-arte/overlays-hoja-de-contacto.png`) incluye las ocho zonas
apiladas solas, donde se vería cualquier hueco, y la diferencia amplificada
cuatro veces.

Las anclas y las cajas de `src/data/muscles.js` las mide ese mismo generador
sobre cada PNG; ya no están escritas a mano. El modo técnico (tecla `D`)
dibuja la cuadrícula del lienzo nuevo de 1000 × 1250 con las cajas y las
anclas encima de Max (captura `03-muscle-3-depuracion`).

## 3. Partida completa

Recorrido de principio a fin, las nueve etapas en orden, con el flujo real
del juego (el botón «Comenzar», el avance automático de las etapas de
conversación y la barra espaciadora del adulto):

`boot → intro → dialogo → muscle → movement → nutrition → hydration → sleep → finale`

**Sin una sola excepción ni error de consola.** Lo único que aparece son doce
mensajes previstos:

- ocho avisos de `AudioManager` diciendo que la música es un tono de prueba,
  porque los archivos definitivos todavía no están grabados;
- cuatro de `MaxActor` nombrando las acciones provisionales que se usaron en
  ese recorrido (señalar, celebrar, beber y dormir), con el motivo.

## 4. Rendimiento por etapa

Medido en Chrome sobre el servidor de desarrollo, en el orden real de la
actividad y con la caché de texturas vacía al empezar.

| Etapa | Carga al entrar | Coste de un fotograma | p95 | Margen a 60 fps |
|---|---|---|---|---|
| Intro | 192 ms | 0,06 ms | 0,2 ms | holgado |
| Diálogo | 9 ms | 0,68 ms | 1,0 ms | holgado |
| Zonas musculares | 441 ms | 5,16 ms | 8,0 ms | sobra el 69 % |
| Circuito | 179 ms | 2,21 ms | 3,5 ms | sobra el 87 % |
| Alimentación | 49 ms | 2,24 ms | 3,7 ms | sobra el 87 % |
| Hidratación | 69 ms | 0,85 ms | 1,7 ms | holgado |
| Descanso | 48 ms | 1,04 ms | 1,8 ms | holgado |
| Final | 76 ms | 3,80 ms | 6,1 ms | sobra el 77 % |

**Cómo se midió el rendimiento, y por qué así.** Chrome recorta
`requestAnimationFrame` a 1 fps cuando su ventana queda tapada por otra, así
que leer los FPS en esas condiciones mide el ahorro de energía de Windows,
no el juego. Lo que se mide aquí es lo que tarda el bucle de Phaser en
actualizar y pintar un fotograma, que no depende de eso: con el presupuesto
de 16,67 ms que da 60 fps, la etapa más cara (la muscular, con Max, los
overlays y los 16 botones ilustrados) gasta 5,2 ms de media y 8 ms en su
peor percentil. Queda margen de sobra. **Para una lectura de FPS a secas hay
que dejar la ventana de Chrome al frente**, que es como va a estar el día de
la actividad en pantalla completa.

Los tiempos de carga se midieron con la caché HTTP del navegador caliente
(respuestas 304). En el primer arranque del día habrá que leer los PNG del
disco: la etapa muscular es la que más pide, 20,6 MB en seis páginas de
atlas.

Memoria de textura por etapa, según `npm run assets:validar`: la más pesada
es la muscular con 230 MiB, por debajo del límite de 256 que marca el aviso
A5. Ninguna etapa carga las nueve páginas del personaje; cada una pide solo
las de las acciones que usa.

## 5. Problemas abiertos

Nada de esto impide ensayar ni hacer la actividad. Por orden de lo que más
se nota en pantalla:

1. **Celebrar (M10) es una copia exacta de flexionar (M4)**, confirmado por
   hash en `validar-entrega.mjs`. En la etapa muscular y en el final las dos
   van seguidas, así que se ve el mismo gesto dos veces. Se diferencian por
   la expresión y por el ritmo, pero la solución de verdad es que M10 se
   dibuje distinta.
2. **Correr (M8) está dibujada de perfil** y con otro trazo que el resto del
   rig frontal, así que en el circuito Max cambia de estilo justo en ese
   reto.
3. **Dormir (M15) tiene los ojos abiertos.** La entrega rota el personaje
   entero para simular la horizontal y la cara no se rehízo. Lo que sí se
   corrigió: los cuatro fotogramas centrales traían una marca suelta a 262 px
   por encima del cuerpo —resto de donde estaba la cara antes de girarla—
   que en pantalla se leía como dos pestañas flotando solas; el empaquetador
   la borra.
4. **Beber (M12) usa una botella simple** superpuesta, de otro acabado que
   el personaje.
5. **Los iconos de los botones 5, 6, 15 y 16** salen siendo casi todo guante
   o bota, porque el traje de Max cubre el antebrazo y la pantorrilla. Se
   entienden con el número y la etiqueta al lado, pero si la docente los ve
   confusos, el arreglo es artístico (subir el corte del guante y de la
   bota), no de código.
6. **Max y la expresión no pueden convivir** mientras se mueve: el arte es
   plano y no trae la cara en una capa aparte, así que durante un clip se ve
   la cara neutra. En la etapa de diálogo se resuelve con una pausa de 0,7 s
   que deja ver la cara antes de cada frase; en las demás, la expresión
   queda puesta antes y después de hablar.
7. **La etapa de alimentación deja a Max más pequeño** que las demás (560 px
   de alto frente a 918): el plato y la bandeja ocupan la mitad derecha
   entera y el globo tiene que ir encima de él. Es la única etapa donde no
   se cumple «Max a un lado, texto al otro».
8. **La música sigue siendo un tono de prueba** en las ocho etapas, y las
   voces de Max no están grabadas. Es trabajo pendiente de audio, no de
   arte, pero es lo que más se va a notar el día de la actividad.

## 6. Cómo reproducir esto

```
npm run arte              # empaqueta los atlas del personaje
npm run arte:overlays     # recorta los 16 overlays y mide la diferencia
npm run datos:validar     # contenido + composición de las ocho etapas
npm run assets:validar    # reglas V1-V10 y A1-A5 del manifiesto
npm run pruebas           # 37 pruebas de lógica
npm run build             # sin avisos
```

Para las capturas: `node scripts/capturas.mjs` levanta el receptor local y,
con `npm run dev` abierto, `await __capturar('nombre')` desde la consola del
juego manda el PNG exacto del lienzo. `await __avanzar(ms)` hace correr el
juego a mano, que es lo que permite capturar un fotograma concreto de una
animación aunque Windows tenga la ventana tapada.
