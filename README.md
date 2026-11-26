# JAMES'S LVLLVL V2 — RICO'S FORK

**Commodore 64 Graphics, Animation & Export Tools**

**Last updated: November 26, 2026** · Based on [James's LVLLVL](https://github.com/jaammees/lvllvl), extended and developed by **RICO**.

**[Launch LVLLVL RICO](https://serigrafiamdp-web.github.io/LVLLVL-V2-RICOS-FORK/)** · **[Explore the live code (gh-pages)](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/gh-pages)** · **[Full feature and module inventory](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/FEATURES_RICO_2026-11-17.md)**

> **For developers:** GitHub displays this README from `main`, but the live editor and its active export engines are maintained on **`gh-pages`**. The `main` branch retains older code; its README is kept in sync to present the current features. The two branches are not a unified reproducible build. Always use the online editor linked above when testing changes.

## LAST FEATURES — November 26, 2026

### Featured RICO capability — Rico's ECM → HI-RES Export

**Lossless character-based animation to C64 HI-RES bitmap PRG** · **TEST443–447 · Maintainer VICE PASS for PS NEWS, Loop and Frames Ping Pong (2026-11-26).**

A character-based video can use far more than the 64 distinct patterns permitted by the VIC-II's Extended Background Colour Mode (ECM). Instead of substituting glyphs or sacrificing colors, this RICO export route reconstructs the original 8×8 character pixels at 320×200 resolution, using the two independent color nibbles of each HI-RES bitmap cell. The editable Text Mode document and James's original video importer remain unchanged.

**Access:** Export C64 PRG → Extended Background Colour Mode → choose the frame range → Loop or Ping Pong → No Music. The automatic HI-RES route is intended for eligible static 40×25 BANK1 Text Mode animations whose glyph count exceeds ECM capacity. Ordinary exact ECM remains the first choice; no new hardware ECM mode is claimed.

- **TEST443:** lossless pixel conversion and compressed frame playback, initially single-buffered.
- **TEST444:** two real VIC-II bitmap buffers with raster-synchronized swaps; Loop confirmed PASS.
- **TEST447:** reversible XOR deltas between frames two positions apart, reuse of the prepared buffer at each turnaround, no duplicated endpoints; Frames Ping Pong confirmed PASS.

The 30-frame PS NEWS case uses 245 distinct glyph patterns and four backgrounds. The maintainer confirmed faithful graphics and colors in VICE and successful Loop/Ping Pong playback. An independent instruction-level 6510 stress test of TEST447 verified 175 displayed frames over three round trips, including pixel/color data and hidden-buffer writes. Real hardware timing and other project combinations are not universally certified.

**Scope:** 8×8 characters, 40×25, compatible static frames, BANK1, no Map Scroll, animated glyphs, Group Animate or SID in this route. Ping Pong is limited to 2–32 selected frames and 38,400 bytes of compressed stream data. Loop's double-buffer stream limit is 36,864 bytes; larger eligible Loop projects may use the older single-buffer or legacy compatibility route, so check the export filename and report. The exported program is HI-RES Bitmap, not hardware ECM; it is a PRG-specific feature, not a 64tass/ASM rebuild guarantee.

[Full technical documentation](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/RICOS_ECM_HIRES_EXPORT.md) · [TEST443 conversion](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test443-hires-video/js/RICO_HIRES_VIDEO_TEST443.js) · [TEST444 double buffer](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test444-hires-double-buffer/js/RICO_HIRES_DOUBLE_BUFFER_TEST444.js) · [TEST447 reversible player](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test447-hires-frame-pingpong/js/RICO_HIRES_PINGPONG_TEST447.js).

### Featured RICO capability — Rico's Frame Ripper

**Live C64 PRG graphics and tileset capture into editable frames** · **User-confirmed working (2026-11-25).**

**Access (TEST433–438):** Import → Rico's Frame Ripper... opens its dedicated capture view, sharing the native C64 Formats importer and emulator. Load a PRG, navigate to a character-based scene and click **Capture → New Frame** in the upper-right toolbar. The compact 75% preview, aligned capture controls and fitted dialog received maintainer browser PASS (TEST438). The original C64 Formats entry and all native file formats remain available. Dedicated PETSCII-only multi-PRG capture and automated capture remain planned.

Run a C64 executable in the integrated emulator, navigate to the desired scene, and capture it directly into the editor as an editable character-based frame. Repeat without closing the import dialog to build a sequence from the running program. Unlike a screenshot-to-PETSCII converter, this reads the VIC-II screen codes, Color RAM, complete 2 KB character set and background/multicolor register values directly.

The current TEST271/411 capture module reuses identical glyphs, allocates new patterns to unused shared tiles, remaps the newly captured frame, and preserves previous frames and the existing canvas dimensions. The Oil's Well level/warp controls are a game-specific experimental aid; the **Capture → New Frame** button also supports general PRG character-screen capture.

This is a distinctive graphics-recovery and animation-authoring workflow, not merely an import format. It is not a general reconstruction of sprites, bitmap screens or raster effects; captures must fit the shared charset and compatible layer mode. The maintainer reports successful PRG graphics and tileset capture; no universal compatibility claim is made.

[Active capture source (TEST271/411)](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test271-oils-stable-charset/js/RICO_C64_IMPORT_FRAMES_TEST271.js) · [Original Oil's Well investigation](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test271-oils-stable-charset/README.md).

### Featured RICO capability — Rico's PETSCII Lathe

**Live character painting on a moving map** · **TEST439–441 · Maintainer browser PASS (2026-11-25).**

Like a lathe bringing material past a stationary tool, the running Map Scroll brings editable character cells past the pencil. Select a character and colors, enable Map Scroll for the current frame, and paint directly in the moving preview. Hold the left mouse button without moving the pointer to paint successive cells as they pass beneath it; move the pointer to shape a pattern across the moving surface. Release to stop. **There is no separate button, menu entry or activation switch:** the ordinary pencil (or block brush) becomes the Lathe automatically when drawing on an active Map Scroll.

The preview character remains attached to the pointer while the actual writes target the underlying source map. This makes live stripes, repeating motifs, flowing patterns and interactive drawing in motion possible, without stopping playback. The resulting cells are normal editable project data, not a transient visual effect or a new PRG export mode. Continuous painting uses the existing native stroke/Undo entry; it is not a separate undo step for every scroll update.

**Required implementation changes:**

| Iteration | Technical change |
| --- | --- |
| [TEST439 — stationary pencil overlay](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/TEST439_FIXED_PENCIL_MAP_SCROLL.md) | Prevent the native cursor from entering the offscreen scrolling map surface; draw it after compositing, clipped to the viewport. Both regular and large-map renderers use this separation. |
| [TEST440 — inverse scroll hit test](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/TEST440_SCROLL_DRAW_HIT_TEST.md) | Record the last composited transform (source placement, scale, Scroll Area, Window and wrap flags); map the pointer back to the actual source cell via `xyToCell`. Keep the overlay stationary independently of source coordinates. Guard against accidental long lines across wrap seams. |
| [TEST441 — held-button painting](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/TEST441_HOLD_TO_PAINT_MAP_SCROLL.md) | Extend the existing preview pump to sample the moving map while the physical left mouse button is held. Reuse native `toolMove` inside the existing stroke, paint only when the underlying cell changes, and stop on release or cancellation. |

**Active source:** [TEST79/439–441 — preview, inverse hit test and held painting](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/js/RICO_MAP_SCROLL_PREVIEW_SCROLL_AREA_TEST79.js) · [TEST83/439–440 — large-map transform](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/js/RICO_LARGE_MAP_VIEWPORT_SOURCE_TEST83.js) · [Runtime load order](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/index.html).

**Scope:** the continuous held-button behavior applies to the pencil and block brush; paused scroll does not generate automatic strokes. Empty non-wrapping areas are not writable, and drawing remains character-cell based. The existing scroll timing, project geometry and PRG exporters were not changed. Ordinary editing with Map Scroll disabled is unchanged. Maintainer PASS confirms the interactive workflow; mocked checks cover additional directions and edge cases, not exhaustive browser testing.

**Distinctive feature:** live painting into a moving PETSCII/character map, with a stationary brush preview, inverse-mapped writes and held-button painting in one editor workflow. We have not identified an equivalent documented workflow in the independent PETSCII editors previously reviewed; this is not a claim of a proven worldwide first.

## For Susanna / Bass Cadet — start here before reading source

**This fork is two different code lineages. They are deliberately labeled and kept separate.**

| Code lineage | What it contains | Where to read |
| --- | --- | --- |
| **JAMES — ORIGINAL LVLLVL (pre-RICO; no RICO AI modifications)** | Original editor, graphics engine, original C64 advanced exporter, 6502 assembler and build scripts; individual fork changes must be checked against upstream | [James upstream](https://github.com/jaammees/lvllvl) · [our main/src](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/main/src) · [base PRG exporter](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/main/src/js/textMode/c64export/toPrgAdvanced.js) |
| **RICO — AI-ASSISTED FEATURES & EXPERIMENTS** | New features, animated charset banks, ECM, map/group scroll, Bitmap, PRG/SID experiments and successive TEST code. Some are PASS, some experimental, and some superseded | [live RICO modules](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/gh-pages/js) · [active TEST modules](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/gh-pages/TEST) |
| **ARCHIVE — superseded RICO TESTs** | Removed from the production tree for clarity, **still fully preserved**, including code and original notes | [archived TEST index](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/HISTORIAL_TESTS_ARCHIVADOS.md) · [complete backup branch](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/archive/gh-pages-before-test-cleanup-2026-11-24) |

**Suggested reading order for an old-school C64 coder:**

1. **[START HERE — Bass Cadet's technical map](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/START_HERE_BASS_CADET.md):** authorship/provenance, entry points, C64 memory, function-wrapping and limitations.
2. **[Exact runtime script load order (140 entries)](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/ACTIVE_RUNTIME_MANIFEST.md):** what is **actually loaded**; order matters because late `createPRG` overrides capture earlier implementations.
3. **[How we develop by numbered TESTs](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/TEST_WORKFLOW.md):** baseline → isolated hypothesis → compile ASM → export PRG → VICE PAL → **PASS/FAIL** → keep/rollback/archive.
4. **[Archived experiments and links to full source](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/HISTORIAL_TESTS_ARCHIVADOS.md):** no history destroyed. **ARCHIVED does not mean FAILED**.
5. **[Current TEST432 scroll source](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js):** demonstrates generated 6510 ASM and a late `ToPRGAdv.prototype.createPRG` wrapper; user-reported PASS is scoped to the verified export case, **not every direction in VICE**.

**How a RICO TEST is performed:** (1) keep the JSON untouched; (2) capture a known-good commit; (3) implement one small TEST; (4) check syntax, assembler, memory and color data; (5) export a PRG; (6) run it on VICE PAL; (7) record precise PASS/FAIL and next fix; (8) archive superseded variants. Every numbered TEST is **a research iteration, not a guarantee of stability**.

**Cleanup audit:** [79 historical TEST groups archived, 241 files retired, 140/140 scripts preserved](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/TEST_CLEANUP_AUDIT_2026-11-24.md). All original experiment sources remain accessible through the backup branch.

**Do not “clean up” active `TEST/*.js` files by filename.** This web editor loads many from `gh-pages/index.html`, and the original James tree in `main` does not rebuild every live RICO modification by itself. Treat these as distinct build/runtime layers until a reviewed source integration exists.

## Complete source code and branch organization

**[SOURCE CODE, BRANCHES AND PROVENANCE INDEX](docs/CODIGO_FUENTE_Y_RAMAS.md)** — verified source links; separates the original James editor from later RICO code.

| Access | Purpose |
| --- | --- |
| [Complete base source — main/src](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/main/src) | Editable upstream-derived LVLLVL source and older RICO source modules |
| [Active RICO code — gh-pages/js](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/gh-pages/js) | Editor extensions and distributed bundles |
| [Engines and tests — gh-pages/TEST](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/gh-pages/TEST) | Export, scrolling, ECM and animation code, including modules that are actually active |
| [TEST432 — current unified engine](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js) | JS/ASM source generating standard scroll in the published version |
| [Live index: script load order](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/index.html) | Authoritative list of modules loaded at runtime |
| [James — original repository](https://github.com/jaammees/lvllvl) | Upstream project from which this fork derives; not a runtime GitHub dependency |

**Status as of 2026-11-24:** Our fork contains the base source code; **main** is the primary source branch and **gh-pages** is the current web distribution. All 136 local scripts referenced by the page are present. TEST432 received user PASS for the export correction; **VICE validation of every direction remains pending**. Do not merge main and gh-pages without a tested consolidation process.

**Documentation language:** English is used for the current README, onboarding, source map, feature inventory and TEST navigation. Original dated reports and experiment notes may remain in Spanish to preserve the historical evidence. Links retain their existing filenames and destinations.

## RICO Features — New Tools and Improvements

### 1. Dual Charset, Tilesets & Drawing Tools

- **BANK 1 + BANK 2:** two independent sets of **256 characters at 8×8 pixels each** (512 characters to work with). Edit and preview either bank and select the active bank per frame.
- **Shifted BANK 2:** initialize the second bank with the C64 Shifted character set, then customize it without replacing BANK 1.
- **Rico's Remix Tileset:** replace and mix characters between banks, including **C64, Swedish and Japanese** character sets and their Shifted variants.
- **Remix Double Height:** split an **8×16** character into two C64 8×8 characters. **Remix 16×16:** split a design into four 8×8 characters.
- **[Rico's Frame Ripper](#featured-rico-capability--ricos-frame-ripper):** capture editable graphics, tilesets and successive frames from a running C64 PRG in the integrated emulator. TEST438 browser PASS (2026-11-25).
- **Local Tileset Library:** save, import and reuse custom tilesets in the browser.
- **Edit Group Chars:** edit several characters as a single canvas; select, copy and paste multi-character blocks.
- **Improved C64 Palettes:** Colodore, Pepto and VICE, with all **16 color indices** read correctly and palette selection preserved. A C64-only palette selector keeps the interface focused.
- **ECM / EBCM:** tools for character selection and reorganization, multiple background colors, and a repaired Extended-mode export path preserving all four backgrounds.
- **Text Mode → native ECM export (TEST418):** long static animations with per-cell background colors can use the ECM renderer automatically **at export time**, without changing the original document; 64 physical glyphs (including mirrored variants) and up to four visible backgrounds per frame.

### 2. Character & Group Animation

- **Individual Animate:** animate characters within each bank, with shifts and effects available according to the active mode.
- **Group Animate:** animate multiple characters as one continuous canvas, with movement, ping-pong variants and visual editing.
- **Speed controls:** tick timing and movements of **1–8 pixels per step** on supported paths.
- **Multiple frames:** frame durations, sequence, colors and character-bank selection, with animated previews inside the editor.
- **Animation + Scroll:** specialized engines aim to combine map movement and character animation without silently replacing animated elements with static images.

### 3. Rico's Map Scroll, Window & Dimensions

- **Eight scrolling directions:** Left, Right, Up, Down and all four diagonals.
- **Ping Pong**, **Move In** and **Move Out** for the movements available in the dialog.
- **Pixels/Step (1–8)** and **Ticks/Step** controls for displacement and speed.
- **Window Dimensions:** define the visible viewport independently of the full map size.
- **Scroll Area:** select the source region to scroll, independently of the Window and the full artwork.
- **Four-sided Dimensions controls:** extend or adjust Left, Right, Top and Bottom without restricting a project to a single C64 screen.
- **[Rico's PETSCII Lathe](#featured-rico-capability--ricos-petscii-lathe):** paint directly on a moving map; hold the left mouse button to continuously paint passing cells, even with the mouse stationary. No separate button. TEST441 browser PASS (2026-11-25).
- **Per-frame configurations**, previews and viewport guides for maps larger than the visible area.

### 4. Multicolor, Bitmap & Music

- **C64 Text Multicolor** and **Extended Background Color Mode**, with mode-specific color tools.
- **Multicolor Bitmap (experimental):** drawing, color remapping, live previews and **Rico's Decolorize**.
- **Bitmap optimization:** alternate buffers, tile grouping, lookup tables and specialized speedcode on supported paths.
- **Integrated SID music** in selected PRG engines, with audio/video synchronization options. Not every scroll, group-animation and SID combination has been verified.

### 5. C64 Program Export

- **Rico's ECM → HI-RES Export (TEST443–447):** lossless character-animation conversion to HI-RES bitmap with double-buffer Loop and reversible Frames Ping Pong; PS NEWS VICE PASS for both. [Technical documentation](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/RICOS_ECM_HIRES_EXPORT.md).
- **Export PRG:** specialized paths for text, multicolor, EBCM, horizontal/vertical/diagonal scrolling, banks, frames and some SID-assisted animations.
- **Fine scrolling and Color RAM optimizations:** incremental updates, direction-specific processing and double buffering in compatible engines.
- **Restored EBCM export:** Extended mode is honored again in the reproducible LILCHEB case; BANK switching must not overwrite the four EBCM background colors.
- **TEST418 Text Mode/ECM static multiframe — user PASS (Rico y Brujo):** 24 static frames, 61 physical glyphs including one mirrored variant, and per-character backgrounds preserved. The export router now detects eligible Text Mode documents that need multiple backgrounds; it also fixes duplicate ECM palette-slot allocation. The user's JSON remains unchanged. [Bugfix and verification report](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/TEST418_TEXTMODE_ECM_BUGFIXES_2026-11-22.md).
- **New unlocked export combination (TEST402, user PASS):** 52×25 C64 Standard scene with **11 frames** (10 still + 1 horizontal scroll), **four C64 backgrounds (6/12/14/15)** and an effective **40×25** PRG viewport is exported as **ECM without changing the document**. This PASS is for the NINE OK scenario, not universal ECM+frames+Group+SID support. [Detailed mode matrix](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/MODOS_EXPORTACION_DESBLOQUEADOS.md).
- The original editor's **Export C64 (NEW)** and **Export C64 Assembly** options remain available.
- **Interface → 64tass Export (experimental):** generates a ZIP containing ASM captured from the active PRG path, binary assets and a reference PRG for developers to inspect and rebuild. **This is not yet a universally verified exporter**: one rebuilt animation returned to BASIC, and byte-for-byte equivalence plus execution in 64tass/VICE still require validation.

### 6. Workspace & Interface

- **Right-hand Dock** with adjustable Tile Editor / Tiles panels and a default **50/50** layout.
- Improved previews for banks, character sets, frames, visible regions and tile controls.
- **Optimized startup:** removed the initial workspace flicker observed when loading the editor.
- **SpotySID** button next to HELP, opening the SID player in a new tab.

## Recent Improvements You Can Try

| Improvement | Observed result / What to test |
|---|---|
| **Rico's ECM → HI-RES Export** | **User PASS (TEST444/447):** 30-frame PS NEWS Loop and Ping Pong, faithful graphics/colors and double-buffer playback. [Details](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/RICOS_ECM_HIRES_EXPORT.md). |
| **Rico's Frame Ripper** | **User-confirmed:** recover editable graphics and tilesets from a running C64 PRG, capture successive scenes, and preserve previous frames using shared glyph remapping. [Source](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test271-oils-stable-charset/js/RICO_C64_IMPORT_FRAMES_TEST271.js). |
| **Rico's PETSCII Lathe** | **User PASS (TEST441):** live painting on a moving map, fixed pencil preview and continuous held-button painting. [Details](#featured-rico-capability--ricos-petscii-lathe). |
| **C64 Palettes** | Correct 16-color handling for Colodore/Pepto/VICE and a dedicated C64 selector; confirmed in the editor. |
| **Editor stability** | Startup workspace flicker fixed and confirmed by the user. |
| **EBCM Export** | Restored Extended mode and background colors in LILCHEB; confirmed for that project. |
| **TEST418 — Text Mode → ECM** | **User PASS for Rico y Brujo:** 24 fixed frames, blue/black/gray background combinations and mirrored glyphs restored in the exported PRG; other routes still need independent VICE checks. |
| **TEST402 11-frame ECM / horizontal** | **PASS reported for NINE OK**: 6/12/14/15 backgrounds retained with 10 still frames + one horizontal scrolling frame, maintaining centered 40-column export; other combinations not yet proven. |
| **TEST403 Export PRG → Frames Ping Pong** | **User-reported PASS** after wiring the frame scheduler for horizontal multi-frame PRGs (205/206/402) and compatible Group-only multiframe PRGs (355). Exact project/emulator configuration not supplied; per-route verification is still needed. Standard Loop is unchanged. |
| **64tass Export** | Available under Interface with its final name; **producing a working rebuilt executable is still in progress**. |
| **Dock & Banks** | Updated panel proportions and dual-bank presentation while retaining existing editing tools. |

## How to Test the Features

| Feature | Suggested steps | Expected behavior |
|---|---|---|
| **Rico's Frame Ripper** | Import → Rico's Frame Ripper..., load a compatible PRG, run to a character-based screen, click **Capture → New Frame**, then repeat for another scene. | Editable screen and tileset data are recovered; previous frames remain intact when subsequent glyphs fit the shared charset and layer mode. |
| **Rico's PETSCII Lathe** | Enable Map Scroll, select a character and hold the left mouse button over the moving map. Keep the mouse still or move it to shape a pattern. | The pencil stays fixed, cells passing beneath it are painted continuously, and releasing the button stops the stroke. |
| **Dual BANK & Remix** | Open a C64 project, switch between BANK 1 and BANK 2, and try Remix Tileset with a Shifted, Swedish or Japanese charset. | Edits affect the selected bank; BANK 1 stays intact when editing BANK 2. |
| **Double Height / 16×16** | Use Remix to load a double-height character or 16×16 tile module into the charset. | The result consists of two or four C64 8×8 characters. |
| **Group Animate** | Select several tiles, configure a group animation and preview it. | Group motion, timing and effects remain coherent across the selected characters. |
| **Map Scroll** | Build a map larger than the Window, define the Scroll Area, and change scrolling direction and Pixels/Step. | The map moves within the preview without changing artwork outside the selected region. |
| **Extended / EBCM** | Configure per-cell background colors, choose **Extended** in Export PRG and run the resulting PRG in VICE. | All four background colors are preserved across frames in compatible paths. |
| **TEST418 — Static Text Mode with per-cell backgrounds** | Create or import an **11+ frame** Text Mode project, no Map Scroll, at least 40×25, with per-cell backgrounds different from the frame's global color; export PRG and inspect in VICE. | Export automatically uses native ECM (`_ECM418.prg`), retains the original JSON, supports up to **64 distinct physical glyphs** including mirrors and four visible backgrounds per frame. **User PASS for the 24-frame Rico y Brujo case only.** |
| **TEST402 ECM + horizontal multiframe** | Reproduce the **NINE OK** case: 52×25 Screen, 11 frames (10 still + final Left/Right horizontal scroll), four BG values 6/12/14/15, BANK1, no SID. Export via PRG and open in VICE. | Output `RICO_TEST402_ECM_11FRAMES.prg`, backgrounds remain visible, frames/scroll/centering preserved. **User PASS for this exact scenario.** |
| **Multicolor Bitmap** | Switch to the experimental bitmap mode, paint and test Decolorize. | Editing and previews remain consistent; test the exported PRG separately. |
| **SID + Animation** | Choose a supported export path, build the PRG and run it in VICE. | Music and frames run with the intended timing; document the exact combination used. |
| **64tass Export** | Open **Interface → 64tass Export**, generate a ZIP and try to rebuild it using 64tass. | Compare the result with `reference.prg`; if it returns to BASIC, record the load address and startup behavior. **Do not mark it as passing without execution.** |

**Not every option available in the UI has an equivalent, fully working PRG export path.** When reporting an issue, include the C64 mode, dimensions, Window/Scroll Area, direction, pixel/tick settings, bank, frame count, groups, SID settings and the observed behavior in VICE.

## Work in Progress

- Combine **Map Scroll + Group Animate + Individual Animate + frames + BANK + SID** without losing effects.
- Extend **ECM/EBCM with BANK 2 and additional combinations**, respecting C64 memory layout and VIC-II registers.
- Make **64tass Export** produce reproducible, working PRGs and verify them in VICE.
- Expand the export compatibility matrix without reintroducing arbitrary restrictions or disabling previously supported workflows.

## For Developers: Where Everything Lives

The script order in **[`gh-pages/index.html`](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/index.html)** is essential. The original bundled application is in `js/main.js`; extensions live in `js/RICO_*.js` and `TEST/.../js/`. Many files named TEST are **active production code**, not disposable experiments.

```text
JSON / TileSet / Layer / Frames / BANK 1 + BANK 2
          ↓
Individual Animate / Group Animate / Map Scroll / SID
          ↓
ToPRGAdv.prototype.createPRG(args)  ← export-engine and wrapper chain
          ↓
6502 ASM → integrated assembler → PRG → VICE
```

**Further documentation:**
- [Technical feature inventory, modules and limitations](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/FEATURES_RICO_2026-11-17.md).
- [TEST418 Text Mode → ECM: user PASS, supported cases, fixed bugs and regression checklist](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/TEST418_TEXTMODE_ECM_BUGFIXES_2026-11-22.md).
- [Map Scroll + Group Animate architecture](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/ARQUITECTURA_ACTUAL_SCROLL_Y_GROUP_2026-11-14.md).
- [Export status and remaining work](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/PROGRESO_2026-11-16.md).
- [Technical index and development notes](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/README.md).
- [Test history and PASS/FAIL records](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/README.md).
- [Living matrix of previously blocked or incorrectly routed export modes](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/MODOS_EXPORTACION_DESBLOQUEADOS.md) — TEST402 NINE OK PASS and regression risks.
- [TEST402 technical record and checkpoint](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test402-ecm-no-false-sid/README.md).
- [TEST403 PRG Frames Ping Pong PASS record and remaining test matrix](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test403-export-prg-frames-pingpong/README.md); [code checkpoint](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/release/test403-export-prg-frames-pingpong-pass-2026-11-21).
- [Recovery checkpoint TEST402 PASS (21/11/2026)](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/release/test402-ecm-11frames-pass-2026-11-21); [previous TEST372 PASS](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/release/test372-pass-2026-11-16).

**Development approach:** test against the same public editor URL, preserve existing paths, and compare generated ASM, PRGs and actual VICE execution. Do not publish private JSON, SID or PRG files without permission. Credit for the original editor belongs to [James and the LVLLVL project](https://github.com/jaammees/lvllvl).

---

**[Launch the online editor](https://serigrafiamdp-web.github.io/LVLLVL-V2-RICOS-FORK/)** · **[Explore features and source code](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/FEATURES_RICO_2026-11-17.md)**
