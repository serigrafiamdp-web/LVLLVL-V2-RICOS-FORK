# LVLLVL RICO — reviewed feature inventory

**Original inventory: 2026-11-17. Updated for TEST418 on 2026-11-22; English navigation refresh 2026-11-24; live PRG capture and PETSCII Lathe highlights added 2026-11-25; ECM → HI-RES added 2026-11-26.**

[Public editor](https://serigrafiamdp-web.github.io/LVLLVL-V2-RICOS-FORK/) · [Actual runtime manifest](ACTIVE_RUNTIME_MANIFEST.md). The original 17 November snapshot counted 133 script tags and 120 RICO/SCUMM extensions/tests; the 24 November manifest lists 140 tags (127 RICO, 9 upstream-derived, 4 external). Availability is not a guarantee that every combination exports a working PRG. PASS remains case-specific.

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

## 1. Banks, tilesets and characters

| Feature / exporter | Verification and scope |
| --- | --- |
| BANK 1 and BANK 2, 256 8×8 characters per bank | `RICO_FRAME_CHARSET_BANK_TEST15`, `RICO_SIDE_TILE_BANKS_TEST17`, `RICO_BANK2_TILE_EDITOR_TEST26`; editing support |
| BANK 2 initially C64 Shifted | `RICO_C64_DEFAULT_SHIFTED_BANK2_TEST18`; editable initialization |
| Per-frame bank selection and preview | `RICO_ACTIVE_FRAME_BANK_RENDER_TEST19`, `RICO_DUAL_BANK_ANIMATION_TEST25` |
| Remix Tileset: standard C64, Swedish and Japanese fonts and Shifted variants | `RICO_REMIX_TILESET_TEST14`; editor selection/import |
| Remix Double Height 8×16 → two C64 8×8 characters | `RICO_REMIX_DOUBLE_HEIGHT_TEST30`; 128 pairs per bank |
| Remix 16×16 → four C64 8×8 characters | `RICO_REMIX_16X16_TEST31`; 64 modules per bank |
| **[Rico's Frame Ripper](#featured-rico-capability--ricos-frame-ripper)** | TEST271/411 and TEST433–438; capture editable graphics, tilesets and multiple frames from running PRGs. Maintainer browser PASS. |
| Local tileset library, personal font load/save | `RICO_LOCAL_TILESET_LIBRARY_TEST32`; browser local storage |
| Multi-character block copy/paste | `RICO_MULTI_CHAR_CLIPBOARD_TEST174` |
| Edit Group Chars and multi-tile animation | `RICO_EDIT_GROUP_CHARS_TEST28`, `RICO_GROUP_ANIMATE_TEST34` |
| ECM remapping and character selection | `SCUMM_ECM_*_TEST01/04/05/06` |
| C64-only palette selector, 16 colors; Colodore/Pepto/VICE | TEST364, TEST365, TEST366; reported PASS for TEST364/366 |

## 2. Animation and Map Scroll

| Feature / exporter | Verification and scope |
| --- | --- |
| Individual character animation per bank | `RICO_DUAL_BANK_ANIMATION_TEST25` and original editor; export depends on engine |
| Group Animate, movement and ping-pong modes | `RICO_GROUP_ANIMATE_TEST34`; editor and dedicated engines |
| Group speed in ticks/pixels, up to 8 pixels on supporting scroll routes | `RICO_GROUP_ANIMATE_TEST34`; do not generalize across engines |
| Map in eight directions (4 cardinal, 4 diagonal) | `RICO_MAP_SCROLL_PREVIEW_SCROLL_AREA_TEST79` |
| **[Rico's PETSCII Lathe](#featured-rico-capability--ricos-petscii-lathe)** | TEST439–441; draw on a moving Map Scroll, including continuous painting with held left button; maintainer browser PASS. No dedicated control. |
| Ping Pong Left/Right/Up/Down | Map Scroll dialog; export depends on route |
| Move Out / Move In, four cardinal directions | Map Scroll dialog; UI availability does not prove PRG support |
| Pixels/Step 1–8 and Ticks/Step | `RICO_MAP_SCROLL_PREVIEW_SCROLL_AREA_TEST79` |
| Per-frame Window and Scroll Area, separate viewport | `RICO_WINDOW_DIMENSION_SCROLL_AREA_TEST75` |
| Dimensions: Left, Right, Top and Bottom resizing | `RICO_DIMENSIONS_FOUR_SIDES_TEST79` |
| Fine vertical, horizontal and diagonal scroll, dedicated PRG engines | TEST168, TEST221–232, TEST326/327, TEST196 |
| Multiframe diagonal and multiframe Group | TEST363 / TEST355 integrated; VICE coverage pending |

## 3. Color, bitmap and SID

| Feature / exporter | Verification and scope |
| --- | --- |
| Standard text, C64 Multicolor, ECM/EBCM | Mode adapters, including TEST372 restoration |
| EBCM with four backgrounds ($D024 retained) | TEST372 user PASS for LILCHEB; EBCM+BANK2 not certified |
| Text Mode per-cell backgrounds → static multiframe ECM PRG | TEST418 user PASS for Rico y Brujo (24 frames, 61 physical glyphs including mirror); automatic ECM routing only at export, JSON intact. [Original bug report and limits](TEST418_TEXTMODE_ECM_BUGFIXES_2026-11-22.md) |
| Multicolor Bitmap, painting, remapping and decolorizing | TEST279–289, including  (`RICO_DECOLORIZE_TEST287`) |
| Experimental bitmap engines with LUT, double buffering and distributed speedcode | TEST290–297; historical TEST297 PASS within its scope |
| SID integration in selected PRG routes; independent music clock where implemented | `RICO_PRG_EIGHT_FRAMES_ORIGINAL_SID_TEST207`; not universal |
| SID AUTO/CIA/50/100 Hz and PSID handling | Documented in TEST207–229 history; confirm each PRG in VICE |

## 4. Interface

| Feature / exporter | Verification and scope |
| --- | --- |
| Right Dock, tiles/editors, adjustable panels and 50/50 layout | TEST358 C17, TEST359 |
| Optimized startup resizing, no workspace flicker | TEST369 user PASS |
| Tiles, banks, frames and viewport previews | TEST33, TEST38, TEST81/83/84, TEST169/178, TEST339/353 |
| SpotySID shortcut beside HELP in a new tab | TEST368 |
| C64-only palettes and retained selection | TEST364–366 |

## 5. Exporters: distinguish their validation status

| Feature / exporter | Verification and scope |
| --- | --- |
| Rico's ECM → HI-RES Export (TEST443–447) | PS NEWS Loop444 and reversible Ping Pong447: maintainer VICE PASS. Exact character pixels/colors reconstructed into HI-RES bitmap, with bounded compressed streams and compatible static Text Mode only. [Technical guide](RICOS_ECM_HIRES_EXPORT.md). |
| James's classic PRG exporter | Integrated; Extended mode repaired by TEST372, PASS for LILCHEB |
| Text Mode → ECM (TEST418, static TEST350 route) | User PASS for Rico y Brujo: 24 static frames; 61 physical glyphs including mirrors, per-cell backgrounds, corrected $D021–$D024 palette, Text Mode detection and _ECM418.prg suffix. No Map Scroll, SID, BANK2, Group/Character Animate or rotation on this route; other modes delegated. |
| Map Scroll and Group | Dedicated engines; not every frame/BANK/SID/ECM combination has PASS. |
| Export C64 (NEW) | Inherited; example ZIP contained nine asm/*.asm files that were HTML 404 documents. Do not assume recompilation works. |
| Export C64 Assembly → TASS | Data format, not a complete PRG engine for all features. |
| Interface → 64tass Export (renamed in TEST373) | TEST371 captures ASM, BIN and reference PRG. Experimental: rebuilt test animation returned to BASIC; no verified 64tass/VICE rebuild PASS. |
| Multicolor Bitmap | Routes through TEST297; historical case-specific PASS, not universal. |

## 6. Historical figures are not current guarantees

The earlier main README listed 62 features and dated its status to 2026-11-02 / TEST297. It remains in Git history and in main/docs/historico/README_MAIN_2026-11-02.md (original language). Old maximum frame duration, exportable group count and FPS figures depend on the route and version; do not relabel them as current guarantees without specific verification.

## 7. Sources and versions

- gh-pages/index.html is authoritative; TEST418 has been active since 2026-11-22 in TEST/test350-ecm-safe-router/js/RICO_ECM_SAFE_ROUTER_TEST350.js.
- [TEST432 unified scroll source](../TEST/test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js) and [original diagnostic](../TEST/test431-unified-map-scroll/README.md): user PASS for popup-free export, all-direction VICE checks outstanding.
- [TEST418 bugfix and Rico y Brujo PASS](TEST418_TEXTMODE_ECM_BUGFIXES_2026-11-22.md).
- [Historical TEST364–372 progress](PROGRESO_2026-11-16.md).
- [TEST372 EBCM regression and repair](../TEST/test372-restore-ebcm-export/README.md).
- [TEST371 64tass experiment](../TEST/test371-muzza-live-asm/README.md).
- [TEST index](../TEST/README.md).
- [Map Scroll / Group architecture, original notes](ARQUITECTURA_ACTUAL_SCROLL_Y_GROUP_2026-11-14.md).

A script loaded by the main page is available code, not automatic PASS. Verify each PRG combination in VICE and record actual constraints without imposing artificial global restrictions.
