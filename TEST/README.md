# LVLLVL RICO — TEST records and active modules

## Current runtime TESTs versus historical archive (24/11/2026)

**Read this before selecting an old TEST:** [Bass Cadet / source ownership](../docs/START_HERE_BASS_CADET.md) · [exact live script list](../docs/ACTIVE_RUNTIME_MANIFEST.md) · [test-by-test methodology](../docs/TEST_WORKFLOW.md) · [archive index](../docs/HISTORIAL_TESTS_ARCHIVADOS.md) · [cleanup report](../docs/TEST_CLEANUP_AUDIT_2026-11-24.md).

There are **68 TEST folders still present in production**, because their scripts are loaded by `gh-pages/index.html`; these are **not automatically PASS**. Another **79 superseded/inactive TEST folders (241 files)** have been removed only from the current production tree and preserved fully in the [backup branch](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/archive/gh-pages-before-test-cleanup-2026-11-24). Historical links in this document now go directly to archived source where appropriate.

## Current source and latest confirmed export — 2026-11-24

- [Source index, branch roles and original LVLLVL provenance](../docs/CODIGO_FUENTE_Y_RAMAS.md).
- **TEST432:** correction of assembler numeric popups (e.g. 152); user PASS for export without popups. [Unified engine source](test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js) · [Original test/diagnostic notes](test431-unified-map-scroll/README.md). VICE validation of every direction remains open.
- TEST427, TEST428 and TEST429 remain in the historical archive and are not loaded by the main page.

[Feature overview](../README.md) · [Public editor](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/) · [Historical progress](../docs/PROGRESO_2026-11-16.md) · [Feature inventory](../docs/FEATURES_RICO_2026-11-17.md)

## PASS, regressions and recent experiments

English index of original records. Linked dated reports may remain in Spanish. PASS is scoped to the evidence recorded; it does not imply universal VICE compatibility.

| TEST | Status |
| --- | --- |
| 364 | **PASS:** 16 C64 color indices |
| 365 | Selected palette retained; integrated |
| 366 | **PASS:** C64-only selector |
| 367 | FAIL; initial SpotySID shortcut superseded |
| 368 | SpotySID shortcut integrated beside HELP |
| 369 | **PASS:** startup flicker fixed |
| 370 | Confirmed missing ASM (HTML 404) in original ZIP; route replaced |
| 371 | Muzza TASS **experimental**; rebuilt PRG execution not yet verified |
| 372 | **User PASS:** restored EBCM export with LILCHEB |
| 373 | Menu renamed **Interface → 64tass Export**; integrated; independent visual PASS pending |
| 380 | **Remix Tileset:** select CUSTOM destination on the right, then copy any SOURCE glyph there; cursor advances within the same BANK. **8 JS checks PASS**; browser visual PASS pending. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test380-remix-target-cursor/README.md) |
| 397 | **41×25 preview**, virtual C64 Window **40×25** for horizontal export; centering preserved in TEST402. |
| 398–400 | Attempts to restore ECM color for 11 horizontal frames; **no PASS**. |
| 401 | PRG packed ECM map audit; **FAIL due to false SID detection**. |
| **402** | **User PASS (NINE OK):** 11 frames (10 static + 1 horizontal Map Scroll), four ECM backgrounds 6/12/14/15, no SID. [Original record / source](test402-ecm-no-false-sid/README.md) · [Additional record](../docs/MODOS_EXPORTACION_DESBLOQUEADOS.md) |
| **403** | **User PASS** for **Export → PRG → Frames Ping Pong**, connected to TEST205/206/402 and TEST355. Individual route confirmation and attached PRG absent; JS/ASM checks performed. [Original record / source](test403-export-prg-frames-pingpong/README.md) |
| **404** | **User FAIL:** prefetch did not improve 8 px/tick speed, and 4 px/tick produced a defective image. Do not integrate. Isolated; production unchanged. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test404-horizontal-scroll-prefetch/README.md) |
| **405** | **Incremental horizontal ECM engine:** adapts direct shift from TEST219, inserts a 25-character column, and uses precomputed Color RAM deltas. Actual assembler PASS with 11 synthetic frames and ECM+Ping Pong; VICE pending. Isolated. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test405-incremental-horizontal-ecm/index.html) · [Additional record](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test405-incremental-horizontal-ecm/README.md) |
| **406** | **Variable ECM frame count:** fixes colors after editing duration/count. Supplied 9-frame PRG used C64 Standard, not ECM. New 2–32 frame exporter compatible with TEST405 incremental scroll and TEST403 Ping Pong. Five ECM assemblies PASS; user PASS for TEST406. Other Map Scroll routes unverified. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test406-flexible-ecm-framecount/index.html) · [Additional record](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test406-flexible-ecm-framecount/README.md) |
| **407** | **Additional ECM Map Scroll:** 16 40×25 modes (cardinal, Map Ping Pong, Move, Move In), four single-frame diagonals and Up/Down on tall 40×N maps. User FAIL for real-screen Up/Down/diagonal routing: no PRG download or error. Synthetic assembly missed the geometry. Isolated; TEST406 PASS unchanged. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test407-ecm-map-scroll-family/index.html) · [Additional record](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test407-ecm-map-scroll-family/README.md) |
| **408** | **Real ECM routing fix:** 52×25 Screen, 11 frames, Rico Window X=6, Up/Down and four diagonals (10 static + 1 scroll); routes to cardinal TEST379 or multiframe diagonal TEST363/378. User confirmed movement in VICE but slow/stuttering. Compilation and download PASS; performance not approved. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test408-ecm-router-real-projects/index.html) · [Additional record](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test408-ecm-router-real-projects/README.md) |
| **409** | **Experimental ECM optimization:** Up/Down single Color RAM pass, up to 192 colors/IRQ; diagonals incremental screen/shadow-color shift with 25 column + 40 row updates. **VICE FAIL: corrupted image.** Disabled on TEST409 page. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test409-ecm-incremental-map/index.html) · [Additional record](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test409-ecm-incremental-map/README.md) |
| **410** | **ECM route recovery/audit:** supplied 15,237-byte PRG came from native route, not optimized player. TEST409 disabled. ECM 52×25 multiframe downloads only if correct TEST402/406/408 built it. Six ASM/export integrations and six audit tests PASS; VICE pending. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test410-ecm-export-audit/index.html) · [Additional record](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test410-ecm-export-audit/README.md) |
| **411** | **ECM Up/Down and diagonal optimization without TEST409:** vertical Color RAM changes computed during export (8 writes per phase for NINE SCROLL OK); diagonal fast TEST378 renderer, rows 48+39, positions unchanged. 24 PRGs assembled/audited PASS and map/color equivalence PASS; VICE and smoothness pending. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test411-ecm-fast-vertical-colors/index.html) · [Additional record](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test411-ecm-fast-vertical-colors/README.md) |
| **412** | **ECM wait optimization:** Up/Down uses four direct 6502 screen copies (40×25); sparse-color diagonals use unrolled character loop and targeted Color RAM updates. Dense-color fallback to TEST411. 24 PRGs assembled/audited PASS, 4.8 million color comparisons PASS; VICE pending. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test412-ecm-fast-coarse-vertical/index.html) · [Additional record](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test412-ecm-fast-coarse-vertical/README.md) |
| **413** | **ECM 8 px / 1 tick:** IRQ immediately prepares next block for Up/Down and diagonals, removing one waiting frame; supports 16 real special cells excluded by TEST412D. 24 ASM exports/audits PASS, 4.8M color cells checked; VICE pending. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test413-ecm-8px-pipeline/index.html) · [Additional record](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test413-ecm-8px-pipeline/README.md) |
| **414** | **Real 52×28 / 48×28 ECM:** accepts supplied 9-frame JSON (last Window 40×28, Scroll Area 48×28, Up 4px/1tick) with VIC 40×25 viewport and 28 circularly visible rows. 38,916-byte PRG generated from exact JSON, 33 ECM glyphs, four backgrounds preserved. ASM PASS; VICE pending. [Original record / source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test414-ecm-map-52x28/index.html) · [Additional record](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/archive/gh-pages-before-test-cleanup-2026-11-24/TEST/test414-ecm-map-52x28/README.md) |
| **418 (engine TEST350)** | **User PASS:** Rico y Brujo, Text Mode, 24 static frames → ECM preserving blue backgrounds, gray bars and mirrored glyphs. 61 physical glyphs, 1,536,000 pixels audited and 24 equivalent color/screen transitions. Do not confuse with historical TEST414 scroll folder; other combinations pending. [Original record / source](../docs/TEST418_TEXTMODE_ECM_BUGFIXES_2026-11-22.md) |

## TEST folders involved in production

A TEST filename does not mean disposable. Always consult gh-pages/index.html and the [current 140-script manifest](../docs/ACTIVE_RUNTIME_MANIFEST.md) for the complete load order.

- test242-ondas-pingpong/ and test243..247-*/: Group Animate engines and optimizations.
- test326-horizontal-map-limits/, test327-horizontal-animated-map/, test328-ecm-preserve-4-backgrounds/: horizontal and EBCM.
- test350-ecm-safe-router/, test351-ecm-frames-sid/, test352-standard-frames-sid/: modes and audio. TEST418 extends TEST350's static Text Mode → ECM routing without overriding other engines.
- test354-calaca-diagonal-frames/, test355-export-combinations/, test363-diagonal-multiframe-unlocked/: frames, Group and diagonals; newer VICE routes pending.
- test358-native-right-dock/, test359-full-height-right-sidebar/, test369-startup-workspace-flicker/: Dock and layout.
- test364-c64-palette-reader/, test365-c64-palette-selection/, test366-c64-only-palettes/: C64 palettes.
- test368-spotysid-link-fix/, test371-muzza-live-asm/, test372-restore-ebcm-export/: SpotySID menu, experimental ZIP, EBCM restoration.
- test379-group-directions/ and test431-unified-map-scroll/: general Map Scroll/Group and TEST431/432 unified scroll.

The [2026-11-14 manifest](../docs/MANIFIESTO_SCRIPTS_ACTIVOS_2026-11-14.md) is a historical snapshot, not the current loader.

## Backups and testing rules

- [TEST403 frame Ping Pong PASS checkpoint](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test403-export-prg-frames-pingpong-pass-2026-11-21) — 54c8d873.
- [TEST402 PASS checkpoint](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test402-ecm-11frames-pass-2026-11-21) — 7fc4faa.
- [TEST372 PASS checkpoint](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test372-pass-2026-11-16).
- [TEST369 PASS checkpoint](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test369-pass-2026-11-16).
- [Earlier archive of 39 folders](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/archive/tests-pre-audit-2026-11-14-test362-pass) · [Original report](../docs/LIMPIEZA_TESTS_Y_ARCHIVO_2026-11-14.md).

**Known TEST402 risk:** an unrelated 52×25 / 11-frame C64 Multicolor scene may be intercepted by its mode guard instead of delegated. Mock testing confirmed interception; no user-confirmed failure exists. Retain the checkpoint and retest before changing it.

**Rule:** isolate fixes, preserve existing routes and distinguish JS checks, assembly, PRG generation, executable PRG and VICE PASS. Do not publish private user projects.
