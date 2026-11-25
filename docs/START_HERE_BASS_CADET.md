# START HERE — LVLLVL RICO for scene coders
## Source provenance, runtime entry points, and experiment workflow

**For Susanna (Bass Cadet) and anyone who prefers reading the complete code.**
Last checked: 2026-11-25. Documentation only; no runtime patch.

> **Do not treat every file in this repository as one homogeneous codebase.** It is an upstream fork with a sizeable layer of later RICO experiments and live wrappers. This is a **map to the source**, not a claim that all tests are integrated cleanly.

## 1. Two code lineages — read these separately

### A. ORIGINAL LVLLVL — James (upstream / pre-RICO work)

- **Author / upstream:** James, [jaammees/lvllvl](https://github.com/jaammees/lvllvl).
- **Our full upstream-derived sources:** [main/src/](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src); [build.php](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/build.php); [buildUtils/](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/buildUtils).
- **Core editor sources:** [main/src/js/textMode](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src/js/textMode).
- **Original advanced PRG exporter:** [main/src/js/textMode/c64export/toPrgAdvanced.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/src/js/textMode/c64export/toPrgAdvanced.js).
- **Original 6502 assembler:** [main/src/js/assembler/assembler.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/src/js/assembler/assembler.js).
- **Distributed upstream-derived bundles:** [gh-pages/js/main.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/js/main.js), [gh-pages/js/libs.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/js/libs.js).
- A Git blob comparison found **3,510 identical shared files** between current upstream and our main, **6 changed shared paths**, and **160 paths added in our fork**. **Not every file under main is unmodified James code.** To identify ownership of a specific line, compare the relevant blob, diff, and Git history.
- This is the **code before RICO's AI-assisted work**. We do not claim to have audited which tools James personally did or did not use to write every line; “ORIGINAL / NO RICO AI PATCHES” is a provenance label, not a forensic finding about his workflow.

### B. RICO FEATURES — experimental / AI-assisted extensions

- **Maintainer and designer of requested features:** RICO. Implementations, audits and generated ASM have been developed iteratively **with AI assistance**, using real manual VICE PASS/FAIL feedback.
- **Older RICO source modules already in source tree:** [main/src/js/rico](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src/js/rico).
- **Live add-ons layered on the bundled editor:** [gh-pages/js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages/js) and [gh-pages/TEST](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages/TEST).
- **Actual load order / effective runtime:** [gh-pages/index.html](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/index.html).
- **Current confirmed scroll-export code:** [TEST431 source / TEST432 assembler fix](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js).
- **ECM/frames path:** [TEST326 multi-frame/ECM source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test326-horizontal-map-limits/js/RICO_PRG_HORIZ_COMPACT_TEST326.js); [TEST350 ECM router](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test350-ecm-safe-router/js/RICO_ECM_SAFE_ROUTER_TEST350.js).
- **General map scroll/group route:** [TEST379](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test379-group-directions/js/RICO_PRG_MAP_SCROLL_GROUP_TEST379.js).
- **Active script manifest:** [ACTIVE_RUNTIME_MANIFEST.md](ACTIVE_RUNTIME_MANIFEST.md).
- **Archive for inactive prototypes:** [HISTORIAL_TESTS_ARCHIVADOS.md](HISTORIAL_TESTS_ARCHIVADOS.md).

**Caution:** AI-assisted is a development provenance disclosure, **not a maturity or quality label**. Some RICO modules have PASS; others are exploratory or work only under narrow conditions. A descriptive "TEST" filename does NOT prove the module is inactive.

### Featured RICO capability — Rico's Frame Ripper

**Live C64 PRG graphics and tileset capture into editable frames** · **User-confirmed working (2026-11-25).**

**Access (TEST433):** Import → Rico's Frame Ripper... opens the existing C64 Formats dialog. Use **Capture → New Frame** inside it. The original C64 Formats menu entry is retained; this is a temporary discoverability alias. JS menu checks PASS; browser confirmation pending. TEST436 retains the dedicated Frame Ripper view and 75% emulator preview, increases dialog height to expose Capture controls, and places PRG/game/demo/PETSCII instructions above the file chooser. All native C64 import formats remain selectable; non-executable formats use the standard Import action. Both entries share one native dialog and emulator; ordinary C64 Formats retains its original-size layout. Dedicated PETSCII-only multi-PRG capture and automated capture are planned, not implemented in this UI update.

Run a C64 executable in the integrated emulator, navigate to the desired scene, and capture it directly into the editor as an editable character-based frame. Repeat without closing the import dialog to build a sequence from the running program. Unlike a screenshot-to-PETSCII converter, this reads the VIC-II screen codes, Color RAM, complete 2 KB character set and background/multicolor register values directly.

The current TEST271/411 capture module reuses identical glyphs, allocates new patterns to unused shared tiles, remaps the newly captured frame, and preserves previous frames and the existing canvas dimensions. The Oil's Well level/warp controls are a game-specific experimental aid; the **Capture → New Frame** button also supports general PRG character-screen capture.

This is a distinctive graphics-recovery and animation-authoring workflow, not merely an import format. It is not a general reconstruction of sprites, bitmap screens or raster effects; captures must fit the shared charset and compatible layer mode. The maintainer reports successful PRG graphics and tileset capture; no universal compatibility claim is made.

[Active capture source (TEST271/411)](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test271-oils-stable-charset/js/RICO_C64_IMPORT_FRAMES_TEST271.js) · [Original Oil's Well investigation](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test271-oils-stable-charset/README.md).

### Featured RICO capability — Rico's PETSCII Lathe

**Live character painting on a moving map** · **TEST439–441 · Maintainer browser PASS (2026-11-25).**

Like a lathe bringing material past a stationary tool, the running Map Scroll brings editable character cells past the pencil. Select a character and colors, enable Map Scroll for the current frame, and paint directly in the moving preview. Hold the left mouse button without moving the pointer to paint successive cells as they pass beneath it; move the pointer to shape a pattern across the moving surface. Release to stop. **There is no separate button, menu entry or activation switch:** the ordinary pencil (or block brush) becomes the Lathe automatically when drawing on an active Map Scroll.

The preview character remains attached to the pointer while the actual writes target the underlying source map. This makes live stripes, repeating motifs, flowing patterns and interactive drawing in motion possible, without stopping playback. The resulting cells are normal editable project data, not a transient visual effect or a new PRG export mode. Continuous painting uses the existing native stroke/Undo entry; it is not a separate undo step for every scroll update.

**Required implementation changes:**

| Iteration | Technical change |
| --- | --- |
| [TEST439 — stationary pencil overlay](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/TEST439_FIXED_PENCIL_MAP_SCROLL.md) | Prevent the native cursor from entering the offscreen scrolling map surface; draw it after compositing, clipped to the viewport. Both regular and large-map renderers use this separation. |
| [TEST440 — inverse scroll hit test](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/TEST440_SCROLL_DRAW_HIT_TEST.md) | Record the last composited transform (source placement, scale, Scroll Area, Window and wrap flags); map the pointer back to the actual source cell via `xyToCell`. Keep the overlay stationary independently of source coordinates. Guard against accidental long lines across wrap seams. |
| [TEST441 — held-button painting](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/TEST441_HOLD_TO_PAINT_MAP_SCROLL.md) | Extend the existing preview pump to sample the moving map while the physical left mouse button is held. Reuse native `toolMove` inside the existing stroke, paint only when the underlying cell changes, and stop on release or cancellation. |

**Active source:** [TEST79/439–441 — preview, inverse hit test and held painting](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/js/RICO_MAP_SCROLL_PREVIEW_SCROLL_AREA_TEST79.js) · [TEST83/439–440 — large-map transform](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/js/RICO_LARGE_MAP_VIEWPORT_SOURCE_TEST83.js) · [Runtime load order](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/index.html).

**Scope:** the continuous held-button behavior applies to the pencil and block brush; paused scroll does not generate automatic strokes. Empty non-wrapping areas are not writable, and drawing remains character-cell based. The existing scroll timing, project geometry and PRG exporters were not changed. Ordinary editing with Map Scroll disabled is unchanged. Maintainer PASS confirms the interactive workflow; mocked checks cover additional directions and edge cases, not exhaustive browser testing.

**Distinctive feature:** live painting into a moving PETSCII/character map, with a stationary brush preview, inverse-mapped writes and held-button painting in one editor workflow. We have not identified an equivalent documented workflow in the independent PETSCII editors previously reviewed; this is not a claim of a proven worldwide first.

## 2. Runtime structure — where to begin reading

The published site is **not currently built by running main/build.php alone**. The original editor sources are built into \`js/main.js\`; the live HTML then loads additional JS patches in order.

\`\`\`text
                 James upstream LVLLVL
         main/src/ + build.php + buildUtils/
                         |
               compiled base application
           gh-pages/js/libs.js / main.js
                         |
                gh-pages/index.html
             (actual ordered <script> list)
                         |
           RICO JS patches + TEST modules
       (many wrapped/reassigned prototypes)
                         |
                 LVLLVL editor UI
                         |
         ToPRGAdv.prototype.createPRG(args)
          (outermost/last wrapper called FIRST)
                         |
           eligibility test for each patch
             | handles    | delegates
             v            v
          C64 ASM      previous wrapper
             |            |
         g_app.assembler.assemble(...)
             |
        .prg (BASIC SYS8192 + 6502)
             |
        VICE PAL / hardware validation
\`\`\`

**Important mechanism (search for these exact strings):**
\`\`\`js
var previous = ToPRGAdv.prototype.createPRG;
ToPRGAdv.prototype.createPRG = function(args) {
  if (!eligible(this, args)) return previous.apply(this, arguments);
  // Experimental route; generate ASM and export PRG.
};
\`\`\`
This pattern means the **last-loaded wrapper is evaluated first**, and if it rejects an export it delegates to an earlier wrapper. A route can be active without appearing in the same directory as the original source.

**Read order for a new coder:**
1. [main/src/index.html](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/src/index.html) and [main/build.php](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/build.php) — original project and build conventions.
2. [main/src/js/textMode](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src/js/textMode) — original grid, tileset, frames, editor and renderer.
3. [toPrgAdvanced.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/src/js/textMode/c64export/toPrgAdvanced.js) and [assembler.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/src/js/assembler/assembler.js) — original C64 export chain.
4. [gh-pages/index.html](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/index.html) — exactly **which experimental modules override what**, and **in which order**.
5. [TEST379](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test379-group-directions/js/RICO_PRG_MAP_SCROLL_GROUP_TEST379.js), [TEST326](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test326-horizontal-map-limits/js/RICO_PRG_HORIZ_COMPACT_TEST326.js) and [TEST431/432](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js).
6. [docs/CODIGO_FUENTE_Y_RAMAS.md](CODIGO_FUENTE_Y_RAMAS.md) for branches, complete source links and attribution.

## 3. Why so many TEST files?

The development process has been **incremental and empirical**: a tiny narrowly scoped change, a numbered TEST, export, compare in VICE, report PASS/FAIL, and repeat. Many TEST modules are **monkey patches**, not standalone products or coherent reusable packages. A new TEST often supersedes an older experiment but intentionally leaves the source for diagnosis.

Example recent progression: **TEST426** tried a direct Color RAM path; **TEST427–429** explored raster/speedcode alternatives; **TEST431** unified movement logic; **TEST432** corrected numeric popups in the bundled assembler without modifying the ASM bytes. Only the selected wrapper is in the current HTML. The full old files are preserved in an **archive branch**, not deleted from Git history.

See [TEST WORKFLOW](TEST_WORKFLOW.md) for the exact procedure and [TEST ARCHIVE](HISTORIAL_TESTS_ARCHIVADOS.md) for the catalog.

## 4. C64 constraints worth knowing

- Standard screen has **40×25 = 1,000 character cells** and 1,000 Color RAM nibbles; 256 glyph slots in standard character mode, **512 in the dual-bank editing workspace**.
- **VIC-II bitmap vs character modes are distinct**; the editor's format must not silently change during export. ECM uses special background registers and is handled by other routes.
- **Color RAM at $D800 is not VIC-bank-switchable** like the screen matrix; late writes can produce raster color tearing.
- PRGs generally load from **$0801** and start C64 machine code with **BASIC SYS8192**, depending on selected route. Verify each export before generalizing.
- Look for memory regions and IRQ ownership in generated ASM; exact layout varies by exporter. Avoid unconditional assumptions about $D011/$D016/$D018, raster timing, SID, BANK1/2, and interrupt handlers.
- PRG EXPORT MUST be tested in **VICE PAL**, including color fidelity, frame count, durations, fine vs coarse scrolling, group animations, and the expected effect when reversing.

## 5. What is proven, and what is not?

- **TEST432:** user reported PASS after fixing export-time popup numbers. The real LVLLVL assembler generated a PRG without popups across the tested 12 variants. **This does not certify every scroll direction visually in VICE.**
- ECM/multi-frame PASS in historical notes are scoped to the particular PRG/JSON and settings tested. A PASS for ECM is **not a blanket PASS for all modes combined**.
- Not all RICO experiments are production-quality or assembled into a canonical build pipeline.
- **There is no single self-contained build that currently reconstructs every gh-pages script solely from main/src.** Treat that as architectural debt, not an upstream dependency.
- The live editor uses four **external** Google/Firebase JS scripts, but does not download James's GitHub sources at runtime.

## 6. Coder etiquette / safe changes

1. Read **both** \`main\` (upstream-derived sources) and \`gh-pages\` (deployed system), plus the archive, before reorganizing.
2. Start with **a small change isolated to one test**; do not rewrite the base editor, the C64 memory layout or all export routes at once.
3. Before changing the active HTML, **save a branch/tag at current PASS**.
4. Preserve \`main\` as the readable original-based source line; keep experiments labeled **RICO / AI-assisted**, not silently attributed to James.
5. Validate JS syntax, native assembler output, map/frame/colour data, and VICE. Record conditions and observed result.
6. **Do not alter user JSON projects to make the exporter pass.**
7. If a patch fails, roll back only its loader/commit; keep a reproducible regression case and source archive.
8. When proposing structural cleanup, avoid mass-renaming live scripts: HTML load order and previous-function captures are observable behavior.

**License note:** this is a fork, not a blanket public-domain grant. Respect upstream and bundled third-party license/copyright notices; GitHub metadata alone did not indicate a single repository-wide recognized license.
