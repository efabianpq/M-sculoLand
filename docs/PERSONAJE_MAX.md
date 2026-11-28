# Max — rediseño del personaje (rig 2D por capas)

> **RETIRADO.** Este documento describe el Max dibujado por código (el rig
> 2D por capas de `src/components/MaxCharacter.js` y `src/data/maxRig.js`),
> que el juego ya no usa: lo sustituyó el arte ilustrado de las Fases 1 a 3,
> y ese código se eliminó. Se conserva como registro de cómo se construyó y
> de las decisiones de diseño del personaje, varias de las cuales siguen
> vigentes (paleta, proporciones, lenguaje de las expresiones). Lo que manda
> hoy sobre el personaje es `docs/INFORME_ARTE.md`, el catálogo de acciones
> de `src/data/maxAnimaciones.js` y el componente `src/game/MaxActor.js`.

**Referencia maestra obligatoria:** `docs/referencias/05_paquete_maestro_max.png`
**Estado:** retirado; sustituido por el arte ilustrado.

Este documento cubre lo que pidió el encargo «Taran Taran: Max en acción»
(opción B, composición por capas) y se lee junto a `docs/ARQUITECTURA.md`,
que sigue mandando en todo lo demás.

---

## 1. Diagnóstico del Max anterior (fase 1)

Así estaba construido el personaje antes de este trabajo:

| Pieza | Cómo estaba | Problema |
|-------|-------------|----------|
| Arte | `scripts/arte/cuerpo.mjs` dibujaba el cuerpo con `circulo()`, `capsula()` y `rectRedondeado()` | Muñeco geométrico: sin curvas orgánicas, sin volumen, sin contornos de personaje |
| Vestuario | Piel desnuda de hombro a cadera + un calzón azul + una «mantilla» corta | No era un superhéroe: faltaban máscara, traje, emblema, cinturón, guantes y botas; y sobraba la capa, que el encargo prohíbe |
| Cabeza | Un círculo de piel + un flequillo plano + seis caras sueltas | Sin máscara, sin orejas, sin mechones; la cabeza era un disco |
| Vistas | Frontal y posterior; la posterior era casi la frontal sin cara | Sin lateral, sin tres cuartos |
| Estados | Uno solo (delgado). «Musculoso» = delgado + los 8 overlays frontales pegados | No existía un segundo estado del cuerpo, solo una composición |
| Componente | `MaxCharacter.js`, 65 líneas: **una imagen** y un contenedor para overlays | Sin articulaciones, sin expresión, sin animación, sin estado; no se podía mover nada |
| Escenas | Solo `BootScene` y `MuscleScene` estaban construidas; las otras siete eran `EscenaPendiente` | El punto 11 del encargo («Max en todas las escenas») no tenía dónde integrarse todavía |
| Overlays | 16 PNG del lienzo completo, elipses color bronce sobre piel | Dibujados para un cuerpo desnudo; con traje azul no pegaban |

Lo que **sí** funcionaba y se ha conservado intacto:

- El **lienzo común 1536 × 2048 con pivote en la línea de suelo**
  (ARQUITECTURA.md §4.1, decisión D1). Es la mejor decisión del proyecto: la
  alineación cuerpo/overlay no se mide, se garantiza. Todo el rediseño se
  monta encima.
- El **manifiesto de assets con ids eternos** y el **validador V1–V10**.
- El **contrato de escenas** (§1.2) y la navegación por `SceneFlow`.
- La **lateralidad anatómica** (`lado` es siempre el lado de Max, §4.2).

---

## 2. Qué se construyó

### 2.1 Un solo archivo manda: `src/data/maxRig.js`

Contiene el esqueleto (articulaciones, alturas, grosores de cada estado), el
catálogo de piezas y el árbol de capas. Lo importan **los dos mundos**:

```
src/data/maxRig.js
   ├── scripts/arte/max/*        → dibuja cada pieza y la exporta
   └── src/components/MaxCharacter.js → monta el personaje vivo en Phaser
```

Por eso la pose de reposo del rig articulado y el PNG plano del lienzo son
el mismo dibujo, píxel a píxel: no hay dos juegos de medidas que puedan
desincronizarse.

### 2.2 El arte, por código

```
scripts/arte/max/
  paleta.mjs       paleta oficial (#1769AA, #FFD43B, #F47745, #F8D6B3,
                   #6B3E2E, contorno #2B1A12) y grosores de trazo
  trazos.mjs       vocabulario de dibujo: paths Bézier, óvalos, husos y
                   cápsulas cónicas con casquete redondo en la articulación
  esqueleto.mjs    puente de solo lectura hacia src/data/maxRig.js
  piezas.mjs       las piezas del cuerpo, por vista y por estado
  expresiones.mjs  ocho expresiones partidas en ojos / cejas / boca
  musculos.mjs     los 16 overlays, construidos sobre el eje de la extremidad
  generar-max.mjs  render, recorte, empaquetado en atlas y manifiesto
```

`npm run assets:arte` produce:

| Salida | Qué es |
|--------|--------|
| `public/assets/characters/max/rig/max_piezas_{frontal,posterior,lateral}.png/.json` | Tres atlas de piezas (167 fotogramas) a media resolución de lienzo |
| `public/assets/characters/max/rig/max_geometria.json` | Caja de cada fotograma en coordenadas de lienzo; de ahí sale el pivote de cada pieza |
| `public/assets/characters/max/{skinny,muscular}/*.png` | Los tres cuerpos planos de siempre, con sus ids eternos |
| `public/assets/muscles/{front,back}/overlay_NN_*.png` | Los 16 overlays, redibujados |
| `public/assets/characters/max/rostros/rostro_*.png` | Ocho retratos de expresión |
| `scripts/arte/svg/*.svg` | Las fuentes SVG, editables a mano |
| `docs/hoja-max.png` | La hoja de contacto para aprobar |

**Por qué un atlas y no 167 archivos sueltos:** tres peticiones de red en vez
de 167, y una textura por vista en lugar de un centenar. A media resolución
de lienzo sigue sobrando muestreo: Max se dibuja a escala 0,45, así que hay
1,1 téxeles por píxel de pantalla.

### 2.3 El árbol de capas

El orden de `NODOS` en `maxRig.js` **es** el orden de dibujo. Los brazos y
las piernas van antes que el tronco a propósito: así el torso tapa la
articulación del hombro y la de la cadera, y no se abre un hueco al girar.

```
raíz (pivote del lienzo: 768, 1980)
├── sombra
└── pelvis
    ├── pierna_der → pantorrilla_der → bota_der
    ├── pierna_izq → pantorrilla_izq → bota_izq
    └── torso
        ├── brazo_der → antebrazo_der → mano_der     (detrás del tronco)
        ├── brazo_izq → antebrazo_izq → mano_izq     (delante, en lateral)
        ├── cuello
        ├── tronco      ← ranuras: pecho, abdomen, espalda sup. e inf.
        ├── cinturon
        ├── emblema
        └── cabeza
            ├── cabello_trasero · orejas · cara+nariz
            ├── ojos            (expresión, DEBAJO de la máscara)
            ├── mascara
            ├── cejas · boca    (expresión, encima)
            └── cabello_frontal
```

Cada nodo gira sobre su articulación. Las piezas de extremidad terminan en
**casquete redondo centrado en el pivote**, que es la razón técnica de que no
aparezcan huecos al mover un brazo.

### 2.4 Las ranuras musculares

Un overlay no se cuelga de una capa suelta: se cuelga de la **ranura** de su
pieza del rig, en el punto exacto de la pila donde debe verse (encima de la
tela, debajo del cinturón y del emblema).

| Zonas | Ranura en el nodo |
|-------|-------------------|
| 1, 3 / 2, 4 | `brazo_izq` / `brazo_der` |
| 5 / 6 | `antebrazo_izq` / `antebrazo_der` |
| 7, 8, 9, 10 | `tronco` |
| 11, 13 / 12, 14 | `pierna_izq` / `pierna_der` |
| 15 / 16 | `pantorrilla_izq` / `pantorrilla_der` |

Consecuencia visible: cuando Max flexiona, **el bíceps viaja con el brazo**.
Antes se habría quedado flotando sobre el fondo.

### 2.5 Dos estados, un solo niño

`GROSORES` tiene dos juegos de medidas (delgado y musculoso) para las mismas
articulaciones. Toda la cabeza está marcada `porEstado: false`: se dibuja una
vez y se comparte. Esa es la razón técnica de que Max no cambie de cara al
transformarse.

### 2.6 Las animaciones

`src/data/maxAnimations.js` define doce clips como datos (pistas de nodo +
fotogramas clave) y cinco poses fijas. `MaxCharacter` los convierte en tweens
de Phaser: ni un `setTimeout`, ni un bucle propio, todo se limpia al cerrar
la escena (regla 3 del contrato, §1.2).

idle · caminar · correr · saltar · agacharse · señalar · flexionar · bailar ·
beberAgua · dormir · celebrar · hablar.

Con `movimientoReducido` las amplitudes bajan al 35 %, para
`prefers-reduced-motion` (§5.3). Ninguna animación cambia la luminancia de la
pantalla: no hay destellos (regla de CLAUDE.md).

---

## 3. API de `MaxCharacter`

```js
MaxCharacter.precargar(escena, { vistas: ['frontal', 'posterior'] });

const max = new MaxCharacter(escena, {
  origen: { x: 800, y: 1042 }, escala: 0.45,
  vista: 'frontal', estado: 'delgado', expresion: 'alegria'
});

max.setEstadoFisico('musculoso');            // delgado | musculoso
max.setOrientacion('lateral', { espejo: true });  // 0° · 90° · 180° · 270°
max.setExpresion('celebracion');             // ocho expresiones
max.setBoca('habla_abierta');                // solo la boca
max.reproducirAnimacion('flexionar', { movimientoReducido });
max.adoptarPose('dormido');
max.detenerAnimacion();
max.montajeDeZona(zona);                     // dónde se cuelga un overlay
max.mostrarMusculo(idZona) / max.ocultarMusculo(idZona);
max.transformarEnMusculoso({ alTerminar });
max.setPosicion(x, y) / max.setEscala(k) / max.setVisible(v);
max.destruir();
```

Los nombres están en español, como el resto del proyecto; la correspondencia
con los del encargo es directa (`setPhysicalState` → `setEstadoFisico`,
`playAnimation` → `reproducirAnimacion`, etc.).

---

## 4. Cambios en datos ya existentes

**`src/data/muscles.js`** — las `ancla` y `cajaEsperada` de las 16 zonas se
reajustaron al cuerpo real, que es justo lo que ARQUITECTURA.md §4.3 dejaba
previsto («indicativas, se ajustan en P7 contra el arte real»). Los `id`, los
números, los colores, los textos y los ids de audio **no cambiaron**, así que
`guion.js`, el manifiesto y el panel de la escena siguen igual.

El generador comprueba al exportar que el dibujo de cada músculo cabe dentro
de su caja. Un overlay mal puesto rompe `npm run assets:arte`, no el ensayo
general; la regla V7 del validador sigue siendo una red de seguridad real.

**`ZONAS_HABILITADAS`** pasa de `[1, 7]` a `[1, 7, 8, 9]`: los cuatro montajes
distintos que hay que validar (pieza que gira, tronco bajo el emblema, tronco
bajo el cinturón, y vista posterior).

---

## 5. Cómo verificar (fase 8)

1. `npm run assets:arte` — el generador falla si algún músculo se sale de su caja.
2. `npm run assets:validar` — V1 a V10 en verde.
3. `npm run datos:validar`.
4. `npm run build`.
5. `npm run dev`, y en el chequeo previo:
   - **Banco de pruebas de Max** (arriba a la derecha): cuatro orientaciones,
     dos estados, la transformación, ocho expresiones, doce animaciones,
     cinco poses y los músculos de cada vista, encendidos uno a uno.
   - **Zonas musculares**: Max respira, el panel enciende las zonas 1, 7, 8 y
     9; al tocar la 9 Max se gira solo para enseñar la espalda; al completar
     las cuatro se transforma y celebra. `V` gira la vista, `D` abre el modo
     técnico con la cuadrícula del lienzo.

---

## 6. Lo que falta (fases 9 y 10, tras la aprobación)

- Habilitar las 16 zonas y revisar una por una sobre el cuerpo definitivo.
- Las dos vistas de tres cuartos (45° y 135°) del turnaround. Hoy están las
  cuatro que el juego necesita: 0°, 90°, 180° y 270° (esta última es la
  lateral reflejada, que es anatómicamente correcta; la posterior **no** es un
  volteo de la frontal, se dibuja con sus propias piezas).
- Integrar `MaxCharacter` en las siete escenas que todavía son
  `EscenaPendiente` (intro, diálogo, movimiento, alimentación, hidratación,
  descanso y final). El componente ya tiene todo lo que esas escenas van a
  pedirle; se integran cuando se construyan, en los prompts P8 a P13.
- Aviso A5 del validador: la memoria de textura estimada (296 MiB) supera el
  umbral de 256 MiB. Ya lo superaba antes de este trabajo (277 MiB) porque
  los 16 overlays del lienzo completo pesan 201 MiB ellos solos. Ninguna
  escena los carga todos a la vez, pero conviene decidir en la fase 9 si los
  overlays pasan a recortarse, lo que cambiaría la decisión D1.
