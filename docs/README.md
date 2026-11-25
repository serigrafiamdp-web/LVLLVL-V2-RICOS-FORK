# Documentación técnica de LVLLVL RICO

## Technical onboarding / Bass Cadet — source and test history

- [**START HERE: James original vs RICO AI-assisted code**](START_HERE_BASS_CADET.md) — for Susanna (Bass Cadet) and anyone who wants to read the actual source and follow the execution.
- [**Ordered runtime scripts**](ACTIVE_RUNTIME_MANIFEST.md) — all 140 script tags; locate the function wrappers and effective PRG engine.
- [**How we work TEST by TEST**](TEST_WORKFLOW.md) — reproducible change → original assembler → PRG → VICE PAL → PASS/FAIL.
- [**Retired TEST archive and all original sources**](HISTORIAL_TESTS_ARCHIVADOS.md) — 79 archived folders, completely recoverable.
- [**Cleanup audit (exact SHA and file counts)**](TEST_CLEANUP_AUDIT_2026-11-24.md) — 241 retired files; 140/140 scripts preserved.
- [**James source / our source / deployed site**](CODIGO_FUENTE_Y_RAMAS.md) — branch and ownership map.


## Acceso al código y estado actual (24/11/2026)

- **[Mapa completo del código fuente: main, gh-pages, James y módulos RICO](CODIGO_FUENTE_Y_RAMAS.md).** Referencias directas y comprobadas de los archivos, ramas y compilación; advierte sobre la divergencia entre la rama fuente y la distribución pública.
- **[TEST432 — fuente del motor unificado](../TEST/test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js)** · [Diagnóstico y prueba del ensamblador real](../TEST/test431-unified-map-scroll/README.md): exportación PRG sin avisos numéricos con PASS del usuario; otras direcciones siguen pendientes de prueba VICE.


**Actualizada: 22/11/2026 (Argentina)** · [README principal con nuevas features RICO](../README.md) · [Editor público](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/)

## Novedades y progreso

- [**TEST418 — Text Mode a ECM, conservación de fondos y glifos**](TEST418_TEXTMODE_ECM_BUGFIXES_2026-11-22.md): **PASS del usuario en Rico y Brujo, 24 frames**. Corregidos el enrutamiento por modo y los slots de color de fondo duplicados; reserva de variantes espejadas y JSON intacto. Limitado a la ruta estática sin Map Scroll, SID, BANK2 ni Group.

- [**Matriz viva: modos de exportación desbloqueados**](MODOS_EXPORTACION_DESBLOQUEADOS.md): restricciones históricas, evidencia PASS y combinaciones pendientes.
- [**TEST402 — ECM 11 frames + horizontal, cuatro fondos**](../TEST/test402-ecm-no-false-sid/README.md): **PASS informado por el usuario para NINE OK**, checkpoint de código `7fc4faa`, alcance y posible colisión de router descritos.
- [**TEST403 — Export PRG, Ping Pong de frames**](../TEST/test403-export-prg-frames-pingpong/README.md): **PASS comunicado por el usuario** tras conectar los schedulers horizontales y Group multiframe; falta validar cada combinación por separado. [Checkpoint](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test403-export-prg-frames-pingpong-pass-2026-11-21).

- [**Inventario actualizado de funciones RICO (17/11)**](FEATURES_RICO_2026-11-17.md): qué existe en la interfaz, qué tiene PASS y qué sigue experimental.
- [**Progreso del 16/11 — TEST364–372**](PROGRESO_2026-11-16.md): estados de PASS, fuentes y exportaciones pendientes.
- [**TEST372 — restauración EBCM PRG**](../TEST/test372-restore-ebcm-export/README.md): **PASS del usuario**. Los wrappers 104/264 dejaban de respetar Extended.
- [**TEST371 — Muzza 64tass**](../TEST/test371-muzza-live-asm/README.md): ZIP experimental con ASM capturado del PRG; todavía falta un PRG reconstruido que funcione en VICE.
- [**TEST370 — fuentes ASM ausentes**](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test370-muzza-tass64/README.md): nueve módulos del ZIP C64 NEW eran HTML 404.
- [**TEST369 — parpadeo del área de trabajo**](../TEST/test369-startup-workspace-flicker/README.md): PASS.
- [**TEST366 — paletas exclusivas C64**](../TEST/test366-c64-only-palettes/README.md): PASS.

## Arquitectura para programadores

1. [Mapa de Map Scroll, Group Animate, bancos y recursos RAM](ARQUITECTURA_ACTUAL_SCROLL_Y_GROUP_2026-11-14.md).
2. [Manifiesto y orden de scripts del 14/11](MANIFIESTO_SCRIPTS_ACTIVOS_2026-11-14.md) — **instantánea histórica**; actualizar la comparación con `gh-pages/index.html`.
3. [Registro de PASS y regresiones hasta TEST362](PASS_Y_REGRESIONES_2026-11-14.md).
4. [Plan para ASM completo, binarios y ZIP 64tass](PLAN_EXPORTACION_COMPLETA_64TASS_ASM_BIN_2026-11-14.md).
5. [Análisis de fuentes C64 NEW y TEST370](TEST370_INVESTIGACION_MUZZA_EXPORT_TASS64_2026-11-16.md).
6. [Auditoría TEST330](AUDITORIA_MODOS_Y_EXPORT_TEST330_2026-11-05.md) · [Mapa de rutas TEST331](MAPA_FEATURES_EXPORT_TEST331_2026-11-05.md).
7. [Limpieza y recuperación histórica](LIMPIEZA_TESTS_Y_ARCHIVO_2026-11-14.md).

## Documentos históricos conservados

[Arquitectura anterior y SID](ARQUITECTURA_MOTOR_Y_EXPORT.md) · [EBCM horizontal TEST326–328](FEATURES_EXPORT_PRG_ECM_TEST326_328.md) · [Cronología TEST214–228](CRONOLOGIA_TEST214_228.md) · [Historial unificado](HISTORIAL_UNIFICADO_PRUEBAS.md) · [Estado 04/11](ESTADO_PROYECTO_2026-11-04.md) · [MASTER 22/10](ESTADO_MASTER_22_OCTUBRE_2026.md) · [Cierre anterior TEST369](CIERRE_TEST369_PASS_2026-11-16.md).

Las fechas 04/11, 14/11, 16/11 y 17/11 de los documentos históricos se conservan porque corresponden a sus auditorías originales. **Este índice fue actualizado el 22/11/2026** para incluir TEST418; no se reescribieron los registros previos.

**Reglas:** desarrollar en `gh-pages`, mantener orden de wrappers, no agregar restricciones globales, separar PASS del usuario, test JS, ensamblado y VICE. **La corrección TEST402 no constituye garantía de ausencia de regresiones**: revisar el caso 52×25 / 11 frames con C64 Multicolor documentado en la matriz. No publicar proyectos privados de prueba sin permiso.

[Volver a nuevas features](../README.md) · [Índice de TEST](../TEST/README.md)
