# Informe de arte — entrega acumulada Fases 1-3

Generado por `scripts/arte/validar-entrega.mjs`. Todas las medidas (tamaño, canal
alfa, línea de pies, duplicados) se calcularon leyendo los PNG reales — no se
asumió ningún número del encargo sin volverlo a medir.

## 1. Catálogo de las 22 acciones esperadas

| ID | Estado | Acción | Clasificación | Motivo |
|----|--------|--------|----------------|--------|
| D1 | delgado | idle | presente | — |
| D2 | delgado | hablar | presente | — |
| D3 | delgado | saludar | **ausente** | No entregada. Sustituto previsto: hablar (delgado). |
| D4 | delgado | pedir_ayuda | **ausente** | No entregada. Sustituto previsto: idle (delgado) + expresión preocupación. |
| D6 | delgado | girar | **ausente** | No entregada. Sustituto previsto: escala X 1→0→1 en 0,35 s + cambio a base posterior. |
| M1 | musculoso | idle | presente | — |
| M2 | musculoso | hablar | presente | — |
| M3 | musculoso | senalar | **ausente** | No entregada. Sustituto previsto: hablar (musculoso). |
| M4 | musculoso | flexionar | presente | — |
| M5 | musculoso | saltar | presente | — |
| M6 | musculoso | esquivar | presente | — |
| M7 | musculoso | agacharse | **provisional** | Línea de pies medida: 731–755px (varía por fotograma) (objetivo 760px). Fuera de tolerancia ±8px: se realineará en preparar-arte.mjs. |
| M8 | musculoso | correr | **provisional** | Observación del encargo (no verificable por este script): dibujada de perfil y con otro diseño que el resto del rig frontal. |
| M9 | musculoso | bailar | **provisional** | Línea de pies medida: 755–787px (varía por fotograma) (objetivo 760px). Fuera de tolerancia ±8px: se realineará en preparar-arte.mjs. |
| M10 | musculoso | celebrar | **provisional** | Confirmado: copia byte a byte de M4 (flexionar), fotograma a fotograma (hash idéntico). |
| M11 | musculoso | cansado | **ausente** | No entregada. Sustituto previsto: idle (musculoso) + expresión cansancio. |
| M12 | musculoso | beber | **provisional** | LEEME Fase 3: usa una botella simple dibujada como objeto superpuesto. |
| M13 | musculoso | bostezar | **ausente** | No entregada. Sustituto previsto: idle (musculoso) + expresión bostezo. |
| M14 | musculoso | acostarse | **ausente** | No entregada. Sustituto previsto: rotación 90° en 0,8 s hacia la pose de dormir. |
| M15 | musculoso | dormir | **provisional** | LEEME Fase 3: rota el personaje completo para simular la posición horizontal; requiere revisión artística. |
| M16 | musculoso | despertar | **ausente** | No entregada. Sustituto previsto: inverso de acostarse, vuelve a idle. |
| M17 | musculoso | agradecer | **ausente** | No entregada. Sustituto previsto: flexionar + expresión risa. |

## 2. Fase 1 — bases (1000×1250, personaje 940px, pies declarados en y=1190)

| Archivo | Tamaño | Línea de pies medida | Peso |
|---------|--------|------------------------|------|
| max_delgado_frontal_alegria.png | 1000x1250 | 1183px ✓ | 421 KB |
| max_musculoso_frontal_alegria.png | 1000x1250 | 1182px ✓ | 450 KB |
| max_delgado_posterior.png | 1000x1250 | 1183px ✓ | 365 KB |
| max_musculoso_posterior.png | 1000x1250 | 1183px ✓ | 397 KB |

## 3. Fase 2 — expresiones (12) y bases de referencia (4)

12 expresiones, 1000×1250 RGBA, verificadas por tamaño y canal alfa.

| Expresión | Nota |
|-----------|------|
| delgado frontal esfuerzo | — |
| delgado frontal preocupacion | — |
| delgado frontal risa | — |
| delgado frontal sorpresa | — |
| musculoso frontal bostezo | — |
| musculoso frontal cansancio | LEEME Fase 2: puede requerir revisión facial para párpados cerrados sin duplicar ojos. |
| musculoso frontal celebracion | Idéntica (hash) a: Fase_2_Expresiones/MuscoLand_Fase2_Corregida/expresiones/max_musculoso_frontal_risa.png |
| musculoso frontal dormido | LEEME Fase 2: puede requerir revisión facial para párpados cerrados sin duplicar ojos. |
| musculoso frontal esfuerzo | — |
| musculoso frontal risa | Idéntica (hash) a: Fase_2_Expresiones/MuscoLand_Fase2_Corregida/expresiones/max_musculoso_frontal_celebracion.png |
| musculoso frontal sed | — |
| musculoso frontal sorpresa | — |

## 4. Fase 3 — línea de pies por fotograma (agacharse y bailar)

### M7 — agacharse

| Fotograma | Borde inferior del alfa | Desvío de 760px |
|-----------|--------------------------|-------------------|
| 1 | 755px | -5px |
| 2 | 745px | -15px |
| 3 | 739px | -21px |
| 4 | 733px | -27px |
| 5 | 731px | -29px |
| 6 | 731px | -29px |
| 7 | 733px | -27px |
| 8 | 739px | -21px |
| 9 | 745px | -15px |
| 10 | 755px | -5px |

### M9 — bailar

| Fotograma | Borde inferior del alfa | Desvío de 760px |
|-----------|--------------------------|-------------------|
| 1 | 755px | -5px |
| 2 | 759px | -1px |
| 3 | 774px | +14px |
| 4 | 787px | +27px |
| 5 | 785px | +25px |
| 6 | 769px | +9px |
| 7 | 755px | -5px |
| 8 | 759px | -1px |
| 9 | 774px | +14px |
| 10 | 787px | +27px |
| 11 | 784px | +24px |
| 12 | 770px | +10px |

## 5. Duplicados exactos encontrados (hash SHA-256)

_Dentro de una misma acción, pares simétricos (ida y vuelta de un gesto) son esperables y no son un problema. Lo que vale la pena leer aquí son los grupos que cruzan de una acción a otra: revelan cuánta de la aproximación por interpolación es, en la práctica, reutilizar el mismo fotograma base._

- Fase_1_Bases/muscoland_fase1/base/max_delgado_frontal_alegria.png  =  Fase_2_Expresiones/MuscoLand_Fase2_Corregida/base/max_delgado_frontal_alegria.png
- Fase_1_Bases/muscoland_fase1/base/max_musculoso_frontal_alegria.png  =  Fase_2_Expresiones/MuscoLand_Fase2_Corregida/base/max_musculoso_frontal_alegria.png
- Fase_1_Bases/muscoland_fase1/base/max_delgado_posterior.png  =  Fase_2_Expresiones/MuscoLand_Fase2_Corregida/base/max_delgado_posterior.png
- Fase_1_Bases/muscoland_fase1/base/max_musculoso_posterior.png  =  Fase_2_Expresiones/MuscoLand_Fase2_Corregida/base/max_musculoso_posterior.png
- Fase_2_Expresiones/MuscoLand_Fase2_Corregida/expresiones/max_musculoso_frontal_celebracion.png  =  Fase_2_Expresiones/MuscoLand_Fase2_Corregida/expresiones/max_musculoso_frontal_risa.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/idle/max_musculoso_idle_01.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/idle/max_musculoso_idle_05.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/hablar/max_musculoso_hablar_01.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/hablar/max_musculoso_hablar_05.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/saltar/max_musculoso_saltar_01.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/esquivar/max_musculoso_esquivar_01.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/esquivar/max_musculoso_esquivar_08.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/agacharse/max_musculoso_agacharse_01.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/agacharse/max_musculoso_agacharse_10.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/bailar/max_musculoso_bailar_01.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/beber/max_musculoso_beber_01.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/beber/max_musculoso_beber_10.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/idle/max_musculoso_idle_02.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/idle/max_musculoso_idle_04.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/idle/max_musculoso_idle_06.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/idle/max_musculoso_idle_08.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/hablar/max_musculoso_hablar_02.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/hablar/max_musculoso_hablar_03.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/hablar/max_musculoso_hablar_06.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/hablar/max_musculoso_hablar_07.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/hablar/max_musculoso_hablar_04.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/hablar/max_musculoso_hablar_08.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/flexionar/max_musculoso_flexionar_01.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/celebrar/max_musculoso_celebrar_01.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/flexionar/max_musculoso_flexionar_02.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/celebrar/max_musculoso_celebrar_02.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/flexionar/max_musculoso_flexionar_03.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/celebrar/max_musculoso_celebrar_03.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/flexionar/max_musculoso_flexionar_04.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/celebrar/max_musculoso_celebrar_04.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/flexionar/max_musculoso_flexionar_05.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/celebrar/max_musculoso_celebrar_05.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/flexionar/max_musculoso_flexionar_06.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/celebrar/max_musculoso_celebrar_06.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/flexionar/max_musculoso_flexionar_07.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/celebrar/max_musculoso_celebrar_07.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/flexionar/max_musculoso_flexionar_08.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/celebrar/max_musculoso_celebrar_08.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/flexionar/max_musculoso_flexionar_09.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/celebrar/max_musculoso_celebrar_09.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/flexionar/max_musculoso_flexionar_10.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/celebrar/max_musculoso_celebrar_10.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/esquivar/max_musculoso_esquivar_02.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/esquivar/max_musculoso_esquivar_06.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/agacharse/max_musculoso_agacharse_02.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/agacharse/max_musculoso_agacharse_09.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/agacharse/max_musculoso_agacharse_03.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/agacharse/max_musculoso_agacharse_08.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/agacharse/max_musculoso_agacharse_04.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/agacharse/max_musculoso_agacharse_07.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/agacharse/max_musculoso_agacharse_05.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/agacharse/max_musculoso_agacharse_06.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/beber/max_musculoso_beber_02.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/beber/max_musculoso_beber_09.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/dormir/max_musculoso_dormir_01.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/dormir/max_musculoso_dormir_06.png
- Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/dormir/max_musculoso_dormir_02.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/dormir/max_musculoso_dormir_03.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/dormir/max_musculoso_dormir_04.png  =  Fase_3_Animaciones_Prioridad_1/animaciones/musculoso/dormir/max_musculoso_dormir_05.png

## 6. Peso bruto de la entrega

- Fase 1 (bases): 1.59 MB
- Fase 2 (expresiones + bases de referencia): 6.72 MB
- Fase 3 (animaciones): 24.47 MB
- **Total: 32.78 MB** (límite de empaquetado: 40 MB)
