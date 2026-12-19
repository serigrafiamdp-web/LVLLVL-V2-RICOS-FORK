# JAMES'S LVLLVL V2 — RICO'S FORK

**Commodore 64 PETSCII, graphics, animation, native executable creation and Teletext page design**

An experimental creative environment built on [James's original LVLLVL](https://github.com/jaammees/lvllvl), extended by RICO with AI-assisted development. Draw, transform and animate character graphics, recover artwork from running C64 programs and export compatible projects as standalone C64 executables. Design independent Teletext Level 1 pages and export native page data as TTI or RAW BIN.

**[Launch the online editor](https://serigrafiamdp-web.github.io/LVLLVL-V2-RICOS-FORK/)** · **[Live distribution](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/gh-pages)** · **[Previous detailed documentation](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/5261e1048d2a23e116d1f9555ffdb64eab936b57/README.md)**

Updated: December 19, 2026.

## Features at a glance

### Drawing and character design

| Feature | What it lets you do |
| --- | --- |
| **BC MODE** | Use the mouse wheel to select characters without moving the drawing cursor. Disable it to restore normal zoom. |
| **COLOR MODE** | Cycle through 16 C64 or eight Teletext colors with the mouse wheel; recolor foreground and background independently, including mirrored cells, without replacing characters. |
| **BC GROUP** | Browse ordered families of fills, lines, shades and edges. A character may appear in several families without changing its actual code. |
| **Dual Charset Banks** | Work with two independent sets of 256 characters, with a total editing workspace of 512 glyphs and bank selection per frame. |
| **Remix Tileset** | Combine and replace character patterns across banks and different character sets, including shifted variants. |
| **Remix Double Height / 16×16** | Split larger graphic units into two or four native 8×8 C64 characters. |
| **Edit Group Chars** | Edit several characters as one continuous graphic surface, including copying and pasting blocks. |
| **Local Tileset Library** | Save and reuse custom character sets in the browser. |
| **Improved C64 Palettes** | Work with the 16 C64 colors using Colodore, Pepto or VICE palettes while retaining hardware color indices. |
| **Rico's Decolorize** | Experiment with color reduction and remapping in the multicolor bitmap workflow. |

### Teletext page design and export

| Feature | What it lets you do |
| --- | --- |
| **TELETEXT** | Select a ready-to-draw 40×25 page in New Project, with the 12×20 tileset and eight RGB colours. |
| **Teletext preview** | Draw with a 4:3 page display, black border and initial black backgrounds. |
| **Normal / Double Height** | Browse the organised index and paint one-cell or complete two-cell alpha and mosaic glyphs. |
| **FLASH** | Preview native Teletext foreground flashing without changing C64 Blink. |
| **TTI / RAW BIN export** | Encode the current grid layer and frame as a Level 1 page, with native colour, FLASH and double-height controls. |

[Teletext mode: user guide and format limitations](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/TELETEXT_MODE.md).

### Animation and moving artwork

| Feature | What it lets you do |
| --- | --- |
| **Individual Animate** | Animate glyph patterns within the character set. |
| **Group Animate** | Animate a rectangular group of characters as a single continuous image. |
| **Multi-frame Animation** | Build sequences with individual frame durations, colors and bank selection. |
| **Map Scroll** | Move artwork in eight directions, with pixel and tick controls and supported looping and movement variants. |
| **Window / Scroll Area** | Separate the visible viewport from the source region being scrolled. |
| **Four-sided Screen Dimensions** | Extend or adjust the artwork on any side, beyond a single C64 screen. |
| **Rico's PETSCII Lathe** | Paint on a moving map with a stationary cursor, including Char Pixel quadrant drawing and erasing. |
| **Char Pixel PETSCII Symmetry** | Draw and reflect all 16 native quadrant patterns as real C64 screen codes, without virtual flip flags in compatible charsets. |
| **PETSCII Mosaic Line / Oval** | Draw connected figures on the 2×2 quadrant grid (80×50 logical pixels on a 40×25 screen) using native C64 screen codes. |
| **Manual Scroll** | Experiment with directly controlled scrolling and map placement where supported. |

### Import, conversion and workspace

| Feature | What it lets you do |
| --- | --- |
| **Rico's Frame Ripper** | Run a compatible C64 PRG and capture character graphics, colors and tilesets as editable frames. |
| **Image / Video Import** | Convert visual source material to editable character-based graphics using LVLLVL's inherited conversion tools. |
| **Multicolor Bitmap Tools (experimental)** | Draw and preview bitmap graphics with mode-specific color handling. |
| **Right-hand Dock** | Organize the Tile Editor and Tiles panels in an adjustable workspace. |
| **SpotySID** | Open the companion SID music player in a separate tab. |
| **FreeStyle Import (local development)** | A separate import workspace designed to evolve independently of the original image/video importer. Not yet included in the live build. |

### Native Commodore 64 export

| Feature | What it lets you do |
| --- | --- |
| **C64 PRG Export** | Turn supported text, bitmap, frame and animation projects into runnable C64 programs. |
| **ECM / EBCM Export** | Use up to four background colors with the VIC-II's 64-pattern Extended Color Mode limit. |
| **Automatic Text Mode → ECM** | Select native ECM during export for compatible per-cell background artwork without changing the document. |
| **ECM → HI-RES Export** | Preserve eligible static character animations exceeding ECM's glyph capacity using native 320×200 HI-RES bitmap playback. |
| **Frames Ping Pong** | Play compatible frame sequences forward and backward without changing the original artwork. |
| **SID Integration** | Include SID music in supported native export paths. |
| **64tass Export (experimental)** | Produce assembly and supporting assets for inspection and external rebuilding. |
| **Smart Character Allocation (experimental branch)** | Resolve repeated character references in a rectangular animated group using otherwise unused export-only glyph slots. |
| **Map Scroll Color Synchronization (experimental branch)** | Prepare the next viewport and its color data together to reduce color mismatches and motion artifacts on larger maps. |

Features describe creative workflows, not a claim that every possible combination is supported. Some capabilities are inherited from James, some are RICO extensions, and others are under active development. See the scope and validation notes below.

## How the distinctive features work

### BC MODE and BC GROUP

Designed in response to Bass Cadet's (BC / Susanna) drawing workflow: selecting different fill levels and edge characters while keeping the pencil in the same place.

Choose **BC GROUP** in the Tiles ordering selector, or enable **BC MODE** beside Mirror V. Click a character in a family to choose the active row. Scrolling the mouse wheel over the drawing canvas cycles through that row in either direction, wrapping at its ends. The brush changes without moving the cursor or altering the artwork. When BC MODE is enabled the wheel no longer zooms; uncheck it to restore ordinary zoom.

BC GROUP is an ordered visual index, not a rearranged character set. A full block or edge character can occur in multiple families and still point to the same underlying screen code. This preserves compatibility with existing artwork. The native toolbar update removes delayed insertion of the checkbox and supports modified C64-sized standard text charsets, not just exact ROM glyphs. The checkbox remains present in the desktop drawing toolbar; character navigation is currently limited to compatible 8×8, 256-character standard text projects. Visual drag-and-drop editing of group order is not implemented.

The original wheel workflow was confirmed by the maintainer locally and online. Native-toolbar changes have passed isolated lifecycle checks; complete browser verification of this revision is still required.

### COLOR MODE — cell recoloring with symmetry

Enable **COLOR MODE** in the drawing toolbar beside **BC MODE**. The mouse wheel cycles through the 16 C64 color indices (0–15), or eight Teletext colours (0–7) when the Teletext tileset is active, wrapping at both ends. The small color indicator displays the selected index and swatch. Left-click paints the foreground; right-click paints the background. Hold either button and move the pointer to recolor continuously.

Unlike ordinary character drawing, this mode changes only the selected color channel of each existing cell. Character codes, glyph shapes, rotation, orientation and the other color channel remain unchanged. A stroke is recorded in the normal Undo history.

**Mirror H and Mirror V** apply to both foreground and background painting, including custom mirror-axis positions. Enable both to recolor the four reflected positions. Each target retains its own original glyph: symmetry replicates the color, not the character.

COLOR MODE and BC MODE are mutually exclusive. Turning either mode on turns the other off. Selecting a different character automatically exits COLOR MODE; selecting another drawing tool also exits it. With both modes off, the mouse wheel controls normal zoom.

The current scope is a compatible Text Mode or C64 Standard grid with Color Per Cell and Block Mode off, using either the 16-colour C64 palette or the eight-colour Teletext palette. Per-cell backgrounds can be edited in Text Mode without switching the document to native ECM. Hardware export remains subject to the existing C64 display-mode constraints; native ECM editing and export engines are not changed by this feature.

Maintainer PASS for the original recoloring workflow and the subsequent mirror correction (December 7, 2026). Moving the mirror axes while COLOR MODE is active has not been separately verified.

### Teletext — single-page design

Select **TELETEXT** in **New Project → Mode** to start with a 40×25 page, black background and border, and the organised normal/double-height character index. The palette, COLOR MODE, page proportions and Blink preview adapt to the Teletext tileset without altering C64 behaviour. Double-height brushes place complete upper and lower cells with the drawing tools.

Export through **Teletext Level 1 (TTI)...** or **Teletext 40x25 (RAW BIN)...**. The file contains only the selected grid layer and frame. Level 1 controls occupy character cells; leave space for colour, flashing and height changes and reserve the row below double-height characters. TTI reserves the first row for a receiver header. The exporter warns about non-exact ordinary layouts and rejects invalid double-height pairs. The original project is not modified.

See the [Teletext mode guide](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/TELETEXT_MODE.md) for setup, character organisation, FLASH, format details and limitations.

### Rico's Frame Ripper

Go to **Import → Rico's Frame Ripper**, load a compatible PRG into the integrated emulator, navigate to a character-based scene and choose **Capture → New Frame**. Repeat to build a sequence of editable frames.

Rather than converting screenshots, this workflow reads screen codes, Color RAM, character bitmap data and display colors. Shared glyph allocation helps preserve previous frames while adding newly captured patterns. It is not a universal sprite, bitmap or raster-effect reconstruction tool: the captured scene must fit the supported character-based modes and shared charset.

### Rico's PETSCII Lathe

Enable Map Scroll, select the pencil or block brush and hold the left mouse button over the moving artwork. The brush stays attached to the pointer, while the moving source cells are painted as they pass beneath it. Move the mouse to shape the pattern or keep it stationary to produce continuous motifs. Release to stop.

There is no separate Lathe button. Painting uses ordinary editable character cells and the native stroke/Undo workflow. It does not introduce a separate PRG format.

### Char Pixel — moving-map drawing and native PETSCII symmetry

Char Pixel (O) draws using the four 4×4 quadrants of an 8×8 C64 character. The original and shifted C64 character sets contain all 16 binary quadrant patterns. In Map Scroll, the tool now uses the compositor's inverse coordinate transform for both the character cell and the quadrant. Hold the left mouse button to draw or erase passing quadrants without moving the pointer; a small outline identifies the currently sampled quadrant.

In compatible 8×8 Text Mode / C64 Standard grids, the tool verifies the 16 native patterns in the active charset and writes their actual C64 screen codes, including Mirror H, Mirror V and the combined reflection. It clears flip and rotation flags on those written cells instead of relying on virtual transformations. The original glyph bitmaps are not edited. The canonical screen codes for masks 0–15 (top-left, top-right, bottom-left, bottom-right as bits 0–3) are 32, 126, 124, 226, 123, 97, 255, 236, 108, 127, 225, 251, 98, 252, 254, 160. If those patterns are absent or another mode is used, the native drawing behavior remains in place; ROM-only output is not guaranteed in that case.

This makes the affected character codes representable using an unmodified C64 charset. It does not certify all PRG export paths, raster timing, ECM or per-cell background combinations. Coordinate tests and 512 isolated Draw/Erase/mirror combinations passed; interactive browser and VICE regression checks are pending.

### PETSCII mosaic geometry

In compatible 8×8 C64 Standard or Text Mode grids with Color Per Cell and Block Mode off, use **Line** or **Oval** with **Char Pixel** enabled (the default). Selecting either tool automatically selects a native full-block PETSCII tile if necessary. The tools rasterize at 2×2 subcell resolution rather than stamping the same character. The result is assembled from the 16 verified original PETSCII screen codes (normal and shifted sets), including Mirror H/V, outline/filled oval and Shift-expand from the centre. Existing same-foreground mosaics merge; a new foreground replaces the old blocks in that cell, as in Char Pixel. The **Char Pixel** checkbox next to **Filled** is shared by Line, Oval and Rect. Disable it to stamp the selected character, including native mosaic tiles; it stays disabled when switching shape tools. With it enabled, Rect retains the original Smart Rect geometry. Teletext also honors this toggle, preserving its text and double-height selection rules. No character bitmaps are edited and no virtual transform flags are generated. Multicolor, ECM and other incompatible modes retain their previous tools.

TEST480 passed isolated native editor lifecycle and actual C64/shifted ROM-pattern tests, including preview/commit, selection and colour behavior, and original rectangle routes. TEST481 passed native tool selection, both palettes, checkbox and normal stamping tests on the C64 and Teletext. TEST481 was confirmed interactively by the project owner. [Implementation](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/js/RICO_C64_MOSAIC_SHAPES_TEST480.js).

### Bézier Pen

The left Tile Tools toolbar includes **Bezier Pen**, a dedicated native-mosaic path tool for compatible C64 PETSCII and Teletext grids. Click an initial anchor. Move to the next anchor and click-drag to define its tangent while the endpoint remains fixed; release to commit the segment. After release, the segment is committed and the path pauses with no provisional curve or guides. Click precisely on the last endpoint to resume the path, then click or click-drag the next anchor. Clicking elsewhere while paused instead starts a new independent path without drawing a connection. Click without dragging for a corner; after resuming and at least two segments, click the first anchor to close the path. Enter, Escape and **End Path** remain optional ways to finish an open path. A drag on the first anchor sets its initial outgoing tangent.

The preview and commit use the same adaptive cubic Bézier rasterizer, native 2×2 C64 or 2×3 Teletext mosaics, selection, foreground/background rules and mirror axes. Anchor and tangent guides are editing overlays only. Each segment is an ordinary tile operation with its own undo entry; no new charset data is created. TEST485 additionally retains editable path nodes and tangents in memory for the active editor session. Teletext double-height pairs are protected from being split. Compatible mosaic grids only; this tool is independent of the shape-only Char Pixel checkbox.

TEST482 passed isolated native lifecycle, curve continuity, preview/commit, path closure, frame/tool change, symmetry and original shape regression tests. TEST482 was confirmed interactively by the project owner. TEST483 passed click-only preview, idle cursor motion without redraw or history changes, and distinct-anchor tests in both grid modes. TEST483 idle behavior was confirmed interactively. TEST484 passed explicit endpoint re-arming, tangent preservation, separate curves without connectors, path closure, and regression tests in both modes. Visual confirmation of TEST484 is pending. [Implementation](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/js/RICO_BEZIER_PEN_TEST484.js).

### Curve Edit (TEST485)

The original Pen nib and Curve Edit arrow are grouped immediately below Pencil/Eraser. Draw with Bezier Pen, then select Curve Edit and click a curve segment to expose its endpoints and tangent handles. Drag a node to relocate it or a handle to reshape the curve; linked tangents remain linked. Alt-drag a node to create a tangent. Click **All Nodes** or Shift-click a curve to expose the full path; drag the body in this mode to translate the complete path.

The editor retains the original cell contents and per-segment colors, symmetry and clipping. Ordered native-mosaic replay preserves overlaps between tracked curves and restores old underlying tiles when a curve moves. If a cell to be changed was manually modified after drawing, the operation is rejected rather than erasing that artwork. Clear a tile marquee before editing. Each edit is one native undo entry, including node metadata; undo/redo restores both. Artwork/export remains native C64 or Teletext tiles.

Editable geometry is currently session-local and available for curves created with TEST485 onward. Earlier raster-only curves and reopened JSON files do not contain their original Bézier handles; their tile artwork remains intact. The selector does not attempt unreliable vector reconstruction.

TEST485 passed node/handle editing, whole-path translation, native overlap replay, underneath restoration, external raster edit protection, native history undo/redo, and original Pen regressions in both grid modes. Visual confirmation is pending. [Implementation](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/js/RICO_BEZIER_EDIT_TEST485.js).

### Character banks, Remix and Group Animate

The two banks make it possible to edit and organize a larger library of glyphs while still selecting a hardware-compatible active bank for each frame. Remix works with character patterns, not only their screen codes: larger designs can be split into the native 8×8 units used by the C64.

Group Animate treats a group of tiles as a continuous pixel surface. Multiple appearances of the same character code normally share the same glyph bitmap. That is useful for repeated motifs, but becomes a limitation if two appearances need different animation states.

### Smart Character Allocation — experimental

The export-only allocator scans the full project map and reserves occupied and animated codes before selecting an available slot. When a rectangular animation group contains a repeated reference, the exporter can copy the glyph into a free slot and remap only matching map cells. The original JSON, charset and BC GROUP remain unchanged.

The current experimental implementation handles one rectangular group, one frame and one grid layer in BANK 1 Standard Text Mode, with circular cardinal scrolling and no Map Scroll. Pattern matching can recognize reversed layouts; ambiguous matches or insufficient free slots stop the export rather than guessing. This does not yet enable two separate independent animation groups, ECM, multiple frames or simultaneous Map Scroll.

Assembly checks passed for 32 reconstructed cases; actual C64/VICE rendering remains unverified.

### Map Scroll and synchronized colors — experimental

Map Scroll separates the source artwork, Scroll Area and visible Window. The editor can preview different directions, pixel steps and tick timing without changing the source map. Native export requires additional coordination of VIC-II fine scrolling, screen memory and color memory.

The new experimental implementation prepares a complete next screen and its color shadow before committing a coarse scroll step. It uses double-buffered screen data and row-ordered Color RAM updates to avoid showing new character codes with old colors. If preparation is incomplete, it holds the current phase rather than displaying a partially updated screen.

Current scope: single-frame Standard Text Mode, BANK 1, 40×25 Window, larger wrapped Scroll Area, PAL, eight directions and 1–8 pixels per step. No Group Animate, individual glyph animation, SID, ECM or ping-pong in this experimental route. All 64 assemblies passed and 1,200 coarse commits were checked in an instruction-level CPU harness; this is not proof of VIC-II raster timing or smooth playback in VICE. Visual validation is pending.

### ECM and automatic HI-RES playback

Native ECM provides four background colors but only 64 physical glyph patterns. The automatic export routes try to preserve a project's visual appearance within those constraints. When eligible static animation artwork exceeds the glyph limit, the alternative HI-RES route can reproduce it as a 320×200 bitmap sequence without converting the editable source document.

The PS NEWS 30-frame case passed VICE testing for both Loop and Frames Ping Pong. The bitmap route has compressed stream limits and is currently scoped to compatible static 40×25 BANK1 frames without Map Scroll, animated glyphs, Group Animate or SID. See [technical details](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/RICOS_ECM_HIRES_EXPORT.md).

### FreeStyle — local development and roadmap

FreeStyle is intended to provide an independent image/video import workspace, leaving James's original importer available. A local independent import prototype exists; its exact source is not included in the current online distribution. A larger 512-frame workflow, synchronized audio and MP4 export are future goals, not released capabilities.

### Synchronized Map Scroll and Group Animate

The consolidated standard-text Map Scroll router selects the existing optimized whole-character / 4px routes or the synchronized fine-scroll route according to geometry, mode and estimated cycle cost. Missing window and scroll-area rectangles in a 40×25 project are interpreted as full-screen rectangles without modifying the project. Color writes are grouped to reduce the estimated raster cost while retaining the 6,300-cycle guard. The 1, 4 and 8 pixel-per-tick reference cases have maintainer PASS in VICE (December 2026).

An experimental combined path adds a bounded charset worker to the existing synchronized renderers. For a compatible single-frame, 40×25, BANK 1 standard-text map, one rectangular group of up to 16 distinct characters can use precomputed glyph phases. Circular scroll, Ping Pong and Ondas retain their own group direction, pixels per tick and clock. Empty-character protection is respected. Map Screen RAM and Color RAM remain independent of the charset updates. The optimized combined route currently admits cardinal Map Scroll at 1, 4 or 8 pixels per step only, subject to cycle and memory checks; other configurations retain the established export routes. ECM, SID, multiple frames, multiple groups and native animated glyphs are not newly supported by this path.

Validation: 12 non-group reference exports remained byte-for-byte identical to the approved local Map Scroll baseline. The combined path assembled 144 direction/effect combinations on an eight-character reference group; 4,734 isolated group-worker ticks were checked against independently calculated glyph patterns (maximum observed worker cost 572 CPU cycles, excluding the rest of the raster handler). Browser and VICE validation of the combined runtime, including exact raster timing, is still pending. The test is based on the provided unanimated reference JSON and group information inferred from crazy.prg; the exact animated project JSON has not been supplied.

The experimental large-group extension uses the same synchronized 1px Map Scroll renderer with a second charset buffer. For one BANK 1 horizontal Ping Pong/Ondas group of 17–128 distinct glyphs (maximum width 16, at least 6 ticks per group step, bounded table size), the next phase is prepared in the hidden charset between map jobs, then committed by changing the charset pointer at raster time. The 40×25 reference project with 16×6 characters was reconstructed from the supplied JSON and PRG because the JSON did not contain the group metadata. Using the bundled assembler and an instruction-level CPU model with 18,000 available cycles per frame, the reconstructed case completed 762 raster interrupts and 127 group commits with zero recorded stalls and no mismatches in Screen RAM, Color RAM or the expected charset. Actual VIC-II raster timing and browser/VICE validation remain pending. The experimental export is identified by `_RICO467.prg`; unsupported configurations retain the previous route.

## Availability and validation

| Area | Status |
| --- | --- |
| Teletext | Editor features through TEST476 maintainer PASS; Level 1 encoder and TEST477 preset isolated checks passed. New selector browser retest pending. |
| COLOR MODE | Maintainer PASS for recoloring and Mirror H/V; included in the public build. |
| BC MODE / BC GROUP | Original workflow maintainer PASS; native toolbar revision included in the release update, full browser retest pending. |
| Frame Ripper / PETSCII Lathe | Maintainer-confirmed workflows, subject to supported modes. |
| ECM / HI-RES, Loop and Ping Pong | VICE PASS for documented example projects; not every combination. |
| Smart Character Allocation | Available on the [experimental branch](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/experimental/character-allocation-map-sync); assembly checks passed, VICE pending. |
| Map Scroll Color Synchronization | Available on the [experimental branch](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/experimental/character-allocation-map-sync); assembly and CPU checks passed, VIC-II/VICE validation pending. |
| FreeStyle | Local import prototype; not in live distribution. MP4/audio roadmap only. |
| 64tass | Experimental external rebuild path; not universally verified. |

The two experimental export engines are preserved in a [separate development branch](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/tree/experimental/character-allocation-map-sync). They are not enabled on the public GitHub Pages build until visual validation. The native BC toolbar is included in the public distribution.

## Technical documentation and provenance

The public editor runs from **gh-pages**, while **main** preserves the upstream-derived source tree and public project overview. These branches are not interchangeable builds.

- [James's original LVLLVL](https://github.com/jaammees/lvllvl) — credit for the original editor, graphics tools, assembler and architecture.
- [Original and fork source map](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/main/docs/CODIGO_FUENTE_Y_RAMAS.md).
- [Teletext mode — documentation and export formats](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/TELETEXT_MODE.md).
- [Active runtime and script order](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/index.html).
- [Full technical feature inventory](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/FEATURES_RICO_2026-11-17.md).
- [Technical onboarding for Bass Cadet](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/START_HERE_BASS_CADET.md).
- [Map Scroll and Group Animate architecture](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/ARQUITECTURA_ACTUAL_SCROLL_Y_GROUP_2026-11-14.md).
- [Export compatibility matrix](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/MODOS_EXPORTACION_DESBLOQUEADOS.md).
- [Detailed previous README, validation examples and original technical links](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/5261e1048d2a23e116d1f9555ffdb64eab936b57/README.md).
- [Development method and numbered experiments](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/TEST_WORKFLOW.md).
- [Archived experiments and backup history](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/docs/HISTORIAL_TESTS_ARCHIVADOS.md).

Numbered TEST files are development iterations, not user-facing feature names. Many are active runtime components and must not be removed merely because of their names.

When reporting an export issue, include mode, bank, map dimensions, Window, Scroll Area, frame count, direction, pixels/ticks, Group Animate, SID settings and VICE behavior. For Teletext, include the selected frame/layer, dimensions, TTI or RAW BIN format, and any row/column warnings.

**Original architecture: James. Experimental extensions and development: RICO, with AI assistance. BC drawing workflow inspiration and feedback: Bass Cadet / Susanna.**
