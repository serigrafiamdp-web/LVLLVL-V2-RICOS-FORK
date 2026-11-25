# Pruebas TEST y módulos activos de LVLLVL RICO

## Current runtime TESTs versus historical archive (24/11/2026)

**Read this before selecting an old TEST:** [Bass Cadet / source ownership](../docs/START_HERE_BASS_CADET.md) · [exact live script list](../docs/ACTIVE_RUNTIME_MANIFEST.md) · [test-by-test methodology](../docs/TEST_WORKFLOW.md) · [archive index](../docs/HISTORIAL_TESTS_ARCHIVADOS.md) · [cleanup report](../docs/TEST_CLEANUP_AUDIT_2026-11-24.md).

There are **68 TEST folders still present in production**, because their scripts are loaded by \`gh-pages/index.html\`; these are **not automatically PASS**. Another **79 superseded/inactive TEST folders (241 files)** have been removed only from the current production tree and preserved fully in the [backup branch](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/archive/gh-pages-before-test-cleanup-2026-11-24). Historical links in this document now go directly to archived source where appropriate.


## Código fuente y última exportación confirmada (24/11/2026)

- **[Índice de fuentes propio, ramas y dependencia del LVLLVL original](../docs/CODIGO_FUENTE_Y_RAMAS.md).**
- **TEST432:** corrección del ensamblador que mostraba números como 152; **PASS informado por el usuario para exportación sin popups**. [Fuente del motor unificado](test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js) · [pruebas y diagnóstico](test431-unified-map-scroll/README.md). La verificación VICE de todas las direcciones no está cerrada.
- Los scripts de TEST427, TEST428 y TEST429 permanecen como archivos históricos, pero **no están cargados en la página principal**.


**Actualizado: 22/11/2026 (Argentina)** · [Nuevas features RICO](../README.md) · [Editor habitual](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/) · [Progreso](../docs/PROGRESO_2026-11-16.md) · [Inventario de features](../docs/FEATURES_RICO_2026-11-17.md)

## PASS, regresiones y experimentos recientes

| TEST | Estado |
|---|---|
| 364 | **PASS**: 16 índices de color C64 |
| 365 | Paleta elegida conservada, integrado |
| 366 | **PASS**: selector solo C64 |
| 367 | FAIL; primer acceso SpotySID sustituido |
| 368 | Acceso SpotySID integrado junto a HELP |
| 369 | **PASS**: parpadeo inicial corregido |
| 370 | Diagnóstico real de ASM 404 en ZIP original, ruta reemplazada |
| 371 | Muzza TASS **experimental**, PRG reconstruido todavía sin funcionamiento validado |
| 372 | **PASS del usuario**: exportación EBCM restaurada con LILCHEB |
| 373 | Se renombra menú **Interface → 64tass Export**; integrado, pendiente de PASS visual independiente |
| 380 | **Remix Tileset**: selección de casillero CUSTOM a la derecha y copia de cualquier glyph SOURCE a ese destino; cursor avanza dentro del mismo BANK. **8 checks JS PASS**, falta PASS visual en navegador. [Detalles](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test380-remix-target-cursor/README.md) |
| 397 | Preview de **41×25**, con Window virtual C64 **40×25** para la exportación horizontal; centrado preservado en el caso TEST402 |
| 398–400 | Intentos de recuperar color ECM para 11 frames horizontales; **sin PASS** |
| 401 | Auditoría del mapa ECM empaquetado en el PRG; **FAIL por falsa detección de SID** |
| **402** | **PASS del usuario (NINE OK)**: 11 frames, 10 estáticas + 1 Map Scroll horizontal, **4 fondos ECM 6/12/14/15**, sin SID. [Ficha](test402-ecm-no-false-sid/README.md) · [Matriz de desbloqueos](../docs/MODOS_EXPORTACION_DESBLOQUEADOS.md) |
| **403** | **PASS del usuario** para **Export → PRG → Frames Ping Pong**, conectado a TEST205/206/402 y TEST355. Sin confirmación individual por ruta o PRG adjunto; pruebas JS/ASM previas también realizadas. [Detalles](test403-export-prg-frames-pingpong/README.md) |
| **404** | **FAIL del usuario:** el prefetch no produjo más velocidad a 8 px/tick y a 4 px/tick se observó una imagen defectuosa. **No integrar.** Aislado y sin cambios en producción. [Informe](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test404-horizontal-scroll-prefetch/README.md) |
| **405** | **Nuevo motor incremental horizontal ECM:** adapta el shift directo de TEST219, inserta columna de 25 caracteres y usa deltas de Color RAM precalculados. ASM real con 11 frames sintéticas y ECM+Ping Pong **ensambla PASS**; **VICE pendiente**. Aislado, no toca producción. [Abrir test](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test405-incremental-horizontal-ecm/index.html) · [Ficha](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test405-incremental-horizontal-ecm/README.md) |
| **406** | **ECM variable frames**: corrige pérdida de colores tras edición de duración/cantidad de frames. PRG aportado tenía **9 frames** y exportaba en C64 Standard, no ECM. Nuevo exportador de 2–32 frames, compatible con scroll incremental TEST405 y Ping Pong TEST403. **5 ensamblados ECM PASS y PASS del usuario para TEST406**; otros Map Scroll sin validar. [Editor](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test406-flexible-ecm-framecount/index.html) · [Diagnóstico](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test406-flexible-ecm-framecount/README.md) |
| **407** | **ECM Map Scroll adicional:** 16 modos 40×25 (cardinales, Map Ping Pong, Move, Move In), 4 diagonales de una frame y Up/Down de mapa vertical grande 40×N. **FAIL del usuario en el enrutamiento Up/Down/diagonal con Screen real: no se descargaba PRG ni aparecía error.** ASM sintético anterior no cubría su geometría. Aislado y sin alterar TEST406 PASS. [Editor](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test407-ecm-map-scroll-family/index.html) · [Informe](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test407-ecm-map-scroll-family/README.md) |
| **408** | **Corrección de conexión ECM real:** Screen 52×25, 11 frames, Rico Window X=6, Up/Down y cuatro diagonales (10 estáticas + 1 con scroll); obtiene motor cardinal TEST379 o diagonal multiframe TEST363/378. **El usuario confirmó movimiento en VICE en Up/Down/diagonales; se percibe lento y entrecortado.** Compilación y descarga PASS; rendimiento no aprobado. [Editor](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test408-ecm-router-real-projects/index.html) · [Informe](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test408-ecm-router-real-projects/README.md) |
| **409** | **Optimización ECM experimental:** Up/Down con una pasada de Color RAM y máximo 192 colores/IRQ; las cuatro diagonales con desplazamiento incremental de pantalla y sombra de color, refrescando 25 celdas de columna + 40 de fila. **FAIL en VICE: imagen totalmente corrupta. Motor desactivado en la página TEST409.** [Editor](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test409-ecm-incremental-map/index.html) · [Informe](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test409-ecm-incremental-map/README.md) |
| **410** | **Recuperación y auditoría de ruta ECM:** el PRG aportado de 15.237 bytes provenía de la ruta nativa, no del reproductor optimizado. TEST409 desactivado; exportación ECM 52×25 multiframe solo se descarga si TEST402/406/408 correcto fue quien la construyó. **6 integraciones ASM/exportación y 6 pruebas de auditoría PASS; VICE pendiente.** [Editor seguro](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test410-ecm-export-audit/index.html) · [Informe](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test410-ecm-export-audit/README.md) |
| **411** | **ECM Up/Down y diagonal optimizados sin TEST409:** vertical: cambios de Color RAM calculados en exportación (8 escrituras por fase para NINE SCROLL OK); diagonal: renderer rápido TEST378 con filas 48+39, sin modificar posiciones. **24 PRG ensamblados/auditados PASS, equivalencia de mapa/color PASS; VICE y fluidez pendientes**. [Editor](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test411-ecm-fast-vertical-colors/index.html) · [Informe](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test411-ecm-fast-vertical-colors/README.md) |
| **412** | **Optimización de esperas ECM:** Up/Down con cuatro copias directas 6502 de pantalla 40×25; diagonales de color disperso con bucle de caracteres desenrollado y actualizaciones puntuales de Color RAM. Fallback a TEST411 en color denso. **24 PRG ensamblados/auditados PASS, 4,8 millones de comparaciones de colores PASS; VICE pendiente**. [Editor](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test412-ecm-fast-coarse-vertical/index.html) · [Informe](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test412-ecm-fast-coarse-vertical/README.md) |
| **413** | **ECM 8 píxeles / 1 tick:** el IRQ encadena inmediatamente la preparación del siguiente bloque en Up/Down y diagonales; elimina el cuadro de espera entre petición y siguiente pantalla. También admite las **16 celdas especiales reales** que TEST412D excluía. **24 exportaciones ASM/auditoría ECM PASS, 4,8 M celdas de colores comprobadas, VICE pendiente.** [Editor](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test413-ecm-8px-pipeline/index.html) · [Informe](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test413-ecm-8px-pipeline/README.md) |
| **414** | **ECM 52×28/48×28 real:** se acepta el JSON adjunto de 9 frames (Window 40×28 en último, Scroll Area 48×28, Up 4px/1tick) usando 40×25 viewport VIC, **28 filas reales circularmente visibles**. PRG de **38.916 bytes** producido con el JSON exacto y 33 glifos ECM; 4 fondos preservados. **ASM PASS, VICE pendiente.** [Editor](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test414-ecm-map-52x28/index.html) · [Informe](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test414-ecm-map-52x28/README.md) |
| **418 (motor TEST350)** | **PASS del usuario**: Rico y Brujo en **Text Mode, 24 frames fijas**, se exporta a ECM conservando fondos azules, barras grises y glifos espejados. 61 glifos físicos; 1.536.000 píxeles auditados y 24 transiciones de color/pantalla equivalentes. No confundir con la carpeta histórica TEST414 de scroll; otras combinaciones quedan pendientes. [Informe](../docs/TEST418_TEXTMODE_ECM_BUGFIXES_2026-11-22.md) |

## Carpetas TEST que intervienen en producción

Los nombres TEST no significan que puedan borrarse. **Siempre consultar `gh-pages/index.html`** para determinar cuáles se cargan.

- `test242-ondas-pingpong/` y `test243..247-*/`: motores y optimizaciones Group Animate.
- `test326-horizontal-map-limits/`, `test327-horizontal-animated-map/`, `test328-ecm-preserve-4-backgrounds/`: horizontal y EBCM.
- `test350-ecm-safe-router/`, `test351-ecm-frames-sid/`, `test352-standard-frames-sid/`: modos y audio. **TEST418** amplía en TEST350 el enrutamiento estático de Text Mode a ECM sin sobreescribir los otros motores.
- `test354-calaca-diagonal-frames/`, `test355-export-combinations/`, `test363-diagonal-multiframe-unlocked/`: frames, Group y diagonales (VICE de las rutas nuevas pendiente).
- `test358-native-right-dock/`, `test359-full-height-right-sidebar/`, `test369-startup-workspace-flicker/`: Dock y layout.
- `test364-c64-palette-reader/`, `test365-c64-palette-selection/`, `test366-c64-only-palettes/`: paletas C64.
- `test368-spotysid-link-fix/`, `test371-muzza-live-asm/`, `test372-restore-ebcm-export/`: menú SpotySID, ZIP experimental y reparación EBCM.

El [manifiesto del 14/11](../docs/MANIFIESTO_SCRIPTS_ACTIVOS_2026-11-14.md) es una foto histórica; el `index.html` es la fuente de verdad para TEST364–372.

## Respaldo y normas de prueba

- [Checkpoint 21/11 — TEST403 Ping Pong Frames PASS](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test403-export-prg-frames-pingpong-pass-2026-11-21) — commit `54c8d873`.

- [Checkpoint 21/11 — TEST402 PASS](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test402-ecm-11frames-pass-2026-11-21) — commit `7fc4faa`.
- [Checkpoint 16/11 — TEST372 PASS](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test372-pass-2026-11-16).
- [Checkpoint anterior — TEST369 PASS](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test369-pass-2026-11-16).
- [Archivo de 39 carpetas antiguas (14/11)](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/archive/tests-pre-audit-2026-11-14-test362-pass); [informe](../docs/LIMPIEZA_TESTS_Y_ARCHIVO_2026-11-14.md).

**Riesgo conocido TEST402:** una escena ajena con la misma forma 52×25 / 11 frames pero modo C64 Multicolor puede quedar atrapada por su guarda de modo en vez de delegarse al exportador anterior. En una prueba con mocks se confirmó la intercepción; **no existe un fallo de usuario confirmado**. Mantener checkpoint y retestar antes de cambios.

**Regla:** correcciones aisladas, sin romper exportaciones existentes ni sustituir una función por una versión incompleta. Diferenciar test JavaScript, ASM, PRG generado, PRG funcionando y PASS en VICE. Los proyectos privados de usuarios no se publican.
