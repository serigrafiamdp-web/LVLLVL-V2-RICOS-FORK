# Teletext mode — LVLLVL V2 / RICO's Fork

Teletext is a separate character-art workflow for creating and exporting a single **World System Teletext Level 1** page. It uses LVLLVL's editable text grid internally, not the Commodore 64 PRG export engine.

## Create a page

1. Open the [online editor](https://serigrafiamdp-web.github.io/LVLLVL-V2-RICOS-FORK/).
2. In **New Project → Mode**, select **TELETEXT**, then **OK**. This preset selects the Teletext 12×20 tileset, the eight-colour Teletext palette and a 40×25 grid. Tile rotation and flipping are disabled for this new page. The preset fixes the page dimensions and palette in the dialog; switch back to another mode to configure a different project.
3. The page starts with a black frame, black border and black drawing background, with white as the initial foreground. The right-hand Tiles index is visible; the Tile Editor is collapsed and can be reopened manually.
4. Select a character or mosaic and draw with the usual LVLLVL tools.

Alternatively, select the **Teletext (12×20)** tileset in an existing Text Mode grid. The palette and preview adapt automatically. Switching away restores the previous palette where available. Existing document content is not converted into Teletext codes just by choosing the preset.

## Display and character index

- **40 columns × 25 rows** with a **4:3** page preview, compensating for the shape of the 12×20 character cells. A Level 1 mosaic has six independently selectable blocks (2×3).
- Eight RGB colours in the editor's native palette order: black, blue, green, cyan, red, magenta, yellow and white. The exporter translates these indices into Teletext colour-control codes.
- The Tiles index defaults to **Teletext – All Heights**: 159 unique normal-height glyphs above 159 double-height glyphs. **Normal Height** and **Double Height** filter the same index. Repeated alphabetic shapes and control-only slots are not repeated in the visual ordering.
- Normal glyphs occupy one cell; double-height glyphs occupy two vertically adjacent cells. Their two bitmap halves are editor-internal data, not independent Teletext character codes.
- For double-height brushes, the Pen, Line, Rectangle, Oval, Bucket and selection-fill tools place complete pairs. Vertical drawing advances in two-row steps; a pair cannot start in the final row. Mirror placement keeps the two halves together and upright.
- **COLOR MODE** cycles through eight Teletext colours using the wheel. Left button recolours foreground; right button recolours background. The C64 palette and its original 16-colour workflow remain separate.

## Native mosaic symmetry and Invert (TEST478)

**Char Pixel (O)** uses the 64 contiguous Teletext mosaics, each divided into two columns and three rows of blocks: an 80×75 logical-pixel page at 40×25 cells. The bitmap's three row bands are 6, 8 and 6 pixels tall. Use **Draw**, **Erase** or **Invert**. Invert complements all six mosaic bits while preserving each affected cell's foreground and background colours. It is not the C64 reverse-video offset and does not edit the tileset; alphabetic characters and generated double-height halves are left untouched. A cell is inverted at most once per stroke.

**Mirror H / V** use the matching native glyph codes for mosaic Char and Char Pixel drawing, including both axes together. This avoids virtual tile-flip flags and keeps the result representable by the native Level 1 glyph repertoire, subject to colour and attribute spacing constraints. The 64 patterns are closed under horizontal/vertical reflection and complement, but not under a per-cell 90-degree rotation. Double-height drawing and C64 modes retain their previous behaviour.

Isolated checks using the actual reference glyph masks passed for all 64 patterns, all 3,072 Draw/Erase and mirror combinations, all inversions, boundary/legacy flip handling, and the Teletext-only Invert selector. Interactive browser validation of TEST478 is pending.

## Pixel-resolution geometric tools (TEST479)

With a normal-height mosaic (or blank brush) selected and Tile enabled, **Line**, **Rectangle**, and **Oval** now rasterize on the same 2×3 subcell grid as Char Pixel (80×75 logical blocks for a standard page). Drag between individual mosaic blocks, even within a single character cell. Each affected cell is assembled from its resulting six-bit mask using an existing native glyph, not a repeated brush character. Filled and outline figures, Shift-expand from centre, Mirror H/V and the selection/Affects controls are supported. Same-foreground mosaics merge with the new blocks; a foreground change replaces the old mosaic within that cell, as in Char Pixel. Existing double-height pairs are protected. Selecting a letter or double-height brush preserves the original character-based shape workflow.

The same raster is used for preview and commit; no new bitmap definitions or virtual flips are generated. Export still follows Level 1 spacing and colour restrictions. Native editor lifecycle tests and 1,250 symmetric connected ellipse cases passed; interactive verification of TEST479 remains pending.

## FLASH (Blink)

Open the Tile Editor when needed and set a character's animation to **Blink**. In Teletext the preview hides the foreground rather than inverting the bitmap; the synchronized cycle is 750 ms visible and 250 ms hidden. The original C64 Blink behaviour is unchanged.

Export uses the base glyph, not a captured animation phase. Native Level 1 FLASH and STEADY are emitted as spacing attributes (`0x08` and `0x09`). Blink is a glyph property in LVLLVL, so every occurrence of that glyph carries the requested effect. A double-height pair must have matching colours and Blink on both halves.

## Export a single page

Choose one of the two Teletext entries in **Export** while the Teletext tileset is active.

| Export option | Format | Use |
| --- | --- | --- |
| **Teletext Level 1 (TTI)...** | `.tti` | MRG-style page file, page 100, subpage 0000, with `DE`, `PN`, `SC`, `PS`, and 24 `OL` records. The control bytes are escaped with the high bit set. Import in a compatible Teletext editor or page system. |
| **Teletext 40x25 (RAW BIN)...** | `.bin` | Exactly 1,000 bytes: 40 seven-bit character/control codes per row, 25 rows, row-major order. Intended for raw-page-aware viewers or custom integrations. |

TTI reserves row 0 for the receiver-generated header. For a 40×25 artwork, row 0 is not transmitted; a warning appears if it contains visible artwork. For artworks of 24 rows or fewer, the art begins at TTI row 1. RAW BIN retains the full 25-row page. It is not a broadcast/VBI packet stream, has no parity or additional transport envelope, and is not a C64 PRG.

Only the **selected grid layer and current frame** are exported. The format does not contain an LVLLVL project, multiple animation frames, layer composites, colour animation or C64 scroll logic. Keep the editable JSON project separately if you need to revise the artwork.

### Design for Level 1 spacing attributes

A Teletext screen is a stream of character codes and attributes, not arbitrary independent colour values per cell. Colour, alpha/graphics selection, background, FLASH and height changes consume character positions. The automatic encoder searches for the closest representable layout; it does not move or modify the original project.

- Leave blank background-coloured cells before text/mosaic groups and around changes of colour, FLASH or height. In particular, leave room at the beginning of every row for controls; graphics red, for example, needs a graphics-colour code.
- Normal height (`0x0C`) and double height (`0x0D`) are **native** Teletext spacing controls. Both alpha and mosaic glyphs can be double height. The receiver produces the lower half from the original glyph on the upper row.
- Reserve the **entire row below** every double-height row. Do not put unrelated artwork there; cells outside pairs must match the background above. The upper and lower cells of a pair must share foreground, background and Blink. Leave enough columns to enter and exit double height. A TTI header row cannot contain a double-height top.
- Arbitrary edited glyph patterns, rotations and inconsistent, transformed or modified double-height halves may not be representable by the Level 1 character generator. This export does not support custom downloadable glyphs or higher-level enhancement packets.

The exporter reports the first affected row/column coordinates if ordinary spacing or FLASH cannot be reproduced exactly, and asks whether to export an approximation. Incompatible double-height rows are rejected rather than silently losing a half. The artwork itself is never changed by export.

## Validation and scope

The Teletext editor features through TEST476 were developed and visually confirmed by the maintainer. Isolated tests cover the eight-colour palette, pair selection and drawing, 4:3 view and FLASH, native alpha/mosaic and height controls, exact raw file size, TTI escapes, independent decoding and incompatible layout warnings. TEST477 adds the New Project preset; desktop/mobile dialog construction and project arguments, restore-on-exit behaviour, and existing project routes passed isolated tests using the native dialog implementation. The maintainer subsequently confirmed the new selector (PASS). Compatibility with every external Teletext receiver has not been established.

## Implementation

The public build is on `gh-pages`. Teletext-specific hooks are isolated from the existing C64 export pipeline:

- [Preset](../js/RICO_TELETEXT_NEW_PROJECT_TEST477.js)
- [Native mosaic symmetry and Invert](../js/RICO_TELETEXT_MOSAIC_TEST478.js)
- [Pixel-resolution geometric tools](../js/RICO_TELETEXT_MOSAIC_SHAPES_TEST479.js)
- [Automatic palette and background](../js/RICO_TELETEXT_PALETTE_TEST474.js)
- [Black border](../js/RICO_TELETEXT_BORDER_TEST469.js)
- [Page proportions and FLASH](../js/RICO_TELETEXT_VIEW_TEST472.js)
- [Normal / double-height index](../js/RICO_TELETEXT_INDEX_TEST474.js)
- [Drawing tools](../js/RICO_TELETEXT_SHAPES_TEST476.js)
- [Right dock](../js/RICO_TELETEXT_DOCK_TEST475.js)
- [TTI / RAW encoder](../js/RICO_TELETEXT_EXPORT_TEST473.js)

Original LVLLVL architecture: James. Teletext extensions: RICO, with AI-assisted development.
