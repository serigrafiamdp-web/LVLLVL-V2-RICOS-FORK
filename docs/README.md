# LVLLVL RICO technical documentation

## Technical onboarding / Bass Cadet — source and test history

- [**START HERE: James original vs RICO AI-assisted code**](START_HERE_BASS_CADET.md) — for Susanna (Bass Cadet) and anyone who wants to read the actual source and follow the execution.
- [**Ordered runtime scripts**](ACTIVE_RUNTIME_MANIFEST.md) — all 140 script tags; locate the function wrappers and effective PRG engine.
- [**How we work TEST by TEST**](TEST_WORKFLOW.md) — reproducible change → original assembler → PRG → VICE PAL → PASS/FAIL.
- [**Retired TEST archive and all original sources**](HISTORIAL_TESTS_ARCHIVADOS.md) — 79 archived folders, completely recoverable.
- [**Cleanup audit (exact SHA and file counts)**](TEST_CLEANUP_AUDIT_2026-11-24.md) — 241 retired files; 140/140 scripts preserved.
- [**James source / our source / deployed site**](CODIGO_FUENTE_Y_RAMAS.md) — branch and ownership map.

## Source access and current state — 2026-11-24

- [Complete source map: main, gh-pages, James and RICO modules](CODIGO_FUENTE_Y_RAMAS.md) — branch roles, build divergence and source links.
- [TEST432 unified engine](../TEST/test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js) · [original assembler diagnostic and test notes](../TEST/test431-unified-map-scroll/README.md): user PASS for PRG export without numeric popups; full direction validation in VICE remains pending.

[Main README](../README.md) · [Public editor](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/)

## Feature and validation records

The navigation below is in English. Original dated technical reports and per-TEST evidence may be in Spanish; their original wording and paths are retained.

- [TEST418 — Text Mode to ECM, background and glyph preservation](TEST418_TEXTMODE_ECM_BUGFIXES_2026-11-22.md): user PASS for Rico y Brujo, 24 static frames. Corrected mode routing and duplicate background slots, mirrored variants retained, original JSON intact. No Map Scroll, SID, BANK2 or Group on this route.
- [Living export-mode matrix](MODOS_EXPORTACION_DESBLOQUEADOS.md): former restrictions, PASS evidence and remaining combinations.
- [TEST402 — ECM, 11 frames plus horizontal scrolling](../TEST/test402-ecm-no-false-sid/README.md): user PASS for NINE OK, checkpoint 7fc4faa; scope and router collision risk documented.
- [TEST403 — PRG frame Ping Pong](../TEST/test403-export-prg-frames-pingpong/README.md): user PASS after horizontal and Group multiframe scheduler integration; per-combination validation remains outstanding. [Checkpoint](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test403-export-prg-frames-pingpong-pass-2026-11-21).
- [RICO feature inventory](FEATURES_RICO_2026-11-17.md): available features, scoped PASS evidence, and experiments.
- [Progress report: TEST364–372, 2026-11-16](PROGRESO_2026-11-16.md): historical validation status and source links.
- [TEST372 — EBCM PRG restoration](../TEST/test372-restore-ebcm-export/README.md): user PASS; wrappers 104/264 had stopped respecting Extended mode.
- [TEST371 — experimental 64tass](../TEST/test371-muzza-live-asm/README.md): captured ASM ZIP; a working rebuilt PRG still needs verification in VICE.
- [TEST370 — missing ASM source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test370-muzza-tass64/README.md): nine ASM modules in the C64 NEW ZIP were HTML 404 responses.
- [TEST369 — startup flicker](../TEST/test369-startup-workspace-flicker/README.md): PASS.
- [TEST366 — C64-only palettes](../TEST/test366-c64-only-palettes/README.md): PASS.

## Architecture and historical technical reports (original notes)

1. [Map Scroll, Group Animate, banks and RAM architecture](ARQUITECTURA_ACTUAL_SCROLL_Y_GROUP_2026-11-14.md).
2. [Historical script order, 2026-11-14](MANIFIESTO_SCRIPTS_ACTIVOS_2026-11-14.md) — use the current runtime manifest and index.html for today's loader.
3. [PASS and regressions through TEST362](PASS_Y_REGRESIONES_2026-11-14.md).
4. [Complete ASM, binaries and 64tass ZIP plan](PLAN_EXPORTACION_COMPLETA_64TASS_ASM_BIN_2026-11-14.md).
5. [C64 NEW source investigation, TEST370](TEST370_INVESTIGACION_MUZZA_EXPORT_TASS64_2026-11-16.md).
6. [TEST330 audit](AUDITORIA_MODOS_Y_EXPORT_TEST330_2026-11-05.md) · [TEST331 export routing map](MAPA_FEATURES_EXPORT_TEST331_2026-11-05.md).
7. [Earlier TEST cleanup and recovery](LIMPIEZA_TESTS_Y_ARCHIVO_2026-11-14.md).

## Historical documents retained

[Earlier architecture and SID](ARQUITECTURA_MOTOR_Y_EXPORT.md) · [Horizontal EBCM TEST326–328](FEATURES_EXPORT_PRG_ECM_TEST326_328.md) · [TEST214–228 chronology](CRONOLOGIA_TEST214_228.md) · [Unified history](HISTORIAL_UNIFICADO_PRUEBAS.md) · [2026-11-04 status](ESTADO_PROYECTO_2026-11-04.md) · [2026-10-22 MASTER](ESTADO_MASTER_22_OCTUBRE_2026.md) · [TEST369 closure](CIERRE_TEST369_PASS_2026-11-16.md).

Dates are original audit dates, not promises of current compatibility. Keep wrapper order, isolate changes, distinguish JS checks, assembly, generated PRG and VICE execution. TEST402 does not prove absence of regressions (see the 52×25 / 11-frame C64 Multicolor case). Do not publish private test projects without permission.

[Main README](../README.md) · [TEST index](../TEST/README.md)
