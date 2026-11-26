# Rico's ECM → HI-RES Export
## Lossless character-animation playback on the Commodore 64

**RICO AI-assisted extension to James's LVLLVL · November 26, 2026**

**Purpose: reproduce the editor's animation faithfully on the C64.** The VIC-II display mode is an implementation choice, not the visual goal; the export handles that choice automatically.

**Status: maintainer VICE PASS for PS NEWS, both Loop (TEST444) and Frames Ping Pong (TEST447).** TEST443 image/color fidelity also received PASS; its single-buffer playback showed tearing. This document records a verified project, not a universal compatibility or real-hardware claim.

## 1. Problem and design

Hardware ECM combines a six-bit character index with a two-bit background selector. A single ECM charset therefore exposes 64 glyph patterns and four background registers. The native LVLLVL Extended export can approximate artwork when its glyph set exceeds 64. In PS NEWS, the native import produced a Text Mode project with 30 static 40×25 frames, 245 distinct used glyph patterns, a 256-character PETSCII charset, and four background colors. Both the original exporter and the restored TEST442 compatibility path showed similar graphical and color defects in VICE. The underlying artwork was not invalid.

RICO's new route changes the **export representation**, not the source project: reconstruct the eight bitmap bytes of every cell from its original character and encode foreground/background in the high/low nibbles of HI-RES screen RAM. Pixel-equivalent glyphs and inverted glyph/color pairs may be canonicalized without losing visual data. The result uses 320×200 VIC-II HI-RES bitmap mode and can preserve patterns beyond the ECM limit. Two colors per 8×8 cell are supported, independently selected from the C64's 16 colors; this is not arbitrary 16-color-per-pixel bitmap.

## 2. How to export

1. Open an eligible character-based video or frame animation in the [online editor](https://serigrafiamdp-web.github.io/LVLLVL-V2-RICOS-FORK/).
2. Choose Export C64 PRG, type PRG, Extended Background Colour Mode, the desired frame range, and No Music.
3. Choose Loop or Ping Pong in Export Frames.
4. Export and test in VICE. A compatible double-buffer Loop PRG ends in `_HIRES444.prg`; reversible Ping Pong ends in `_HIRES447_PINGPONG.prg`.
5. A `_HIRES443.prg` file uses the older single-buffer path. Legacy Extended compatibility can still be lossy; it is not the new lossless feature.

No separate editor mode or project conversion is required. The exact ECM exporter is attempted first. The new path is selected through the tagged base-glyph overflow fallback for eligible Text Mode projects. Native importer/editor code and actual ECM exports are preserved.

## 3. Implementation history

| TEST | Method | Validation |
| --- | --- | --- |
| [442](TEST442_LEGACY_EXTENDED_VIDEO_EXPORT.md) | Recover original Extended compatibility when exact ECM cannot fit | Maintainer observed the same defects as James's original |
| [443](TEST443_HIRES_VIDEO.md) | Original glyph/color reconstruction, compressed changed-cell data, one bitmap | PS NEWS graphics/colors PASS; visible tearing remained |
| [444](TEST444_HIRES_DOUBLE_BUFFER.md) | Two VIC banks, compressed changes against frame n−2, raster-252 completed-buffer swap | PS NEWS Loop PASS |
| [447](TEST447_HIRES_FRAME_PINGPONG.md) | Reversible XOR transitions, direct indexed edge records and no-op turnaround | PS NEWS Frames Ping Pong PASS |

## 4. Memory and playback

TEST444 and TEST447 each use two complete visible representations:

| VIC bank | Screen RAM | Bitmap RAM |
| --- | --- | --- |
| 0 | $0400–$07E7 | $2000–$3F3F |
| 3 | $C000–$C3E7 | $E000–$FF3F |

A raster IRQ at line 252 swaps the completed hidden frame only after the displayed duration has elapsed. If decoding has not finished, the current image remains visible longer. This prioritizes complete frames over strict timing when the CPU cannot keep up.

TEST444 stores glyph-only, color-only, both-changed and skipped cell runs, with a common pair dictionary. Its compressed stream occupies $1000–$1FFF and $4000–$BFFF (36,864 bytes total). Glyph planes are at $C400–$CBFF; the dictionary is at $CC00–$CDFF.

TEST447 uses the same two-screen concept but encodes XOR differences between frame n and n−2, making each transition its own inverse. At an endpoint, the next image is already in the hidden buffer: swap it without decoding an extra copy. Playback proceeds 1, 2, …, N, N−1, …, 2, 1, 2, … without duplicate endpoint holds. Two shadow glyph-index arrays under I/O ($D000 and $D400) preserve the indices needed for the XOR decoder; IRQ temporarily makes I/O accessible. Stream regions are $0C00–$1FFF, $4000–$BFFF and $CE00–$CFFF (38,400 bytes). The $CD80–$CDFF table holds up to 32 frame pointers, durations and border colors. The direct 6510 byte generator does not require the native assembler.

## 5. Verification and limits

PS NEWS: 30 frames, 245 distinct patterns, four backgrounds. Independent compression estimates/measurements for this case: 34,608 bytes for Loop444 and 38,092 bytes for Ping Pong447. These are stream sizes, not full PRG sizes. The documented 6510 stress test of the 704-byte TEST447 runtime reconstructed 175 displayed frames over three round trips; all 1,000 color cells and 8,000 bitmap bytes per frame matched, with no visible-buffer writes. The instruction harness was not cycle-accurate VIC-II emulation. The maintainer subsequently reported both exported playback modes PASS in VICE on November 26.

Supported route: 40×25, 8×8, static BANK1 Text Mode frames, compatible C64 palette and cell colors, no transforms, Map Scroll, Group/Character animation or SID. Ping Pong has 2–32 frames and a 38,400-byte compressed-data ceiling. Over-capacity reversible streams fail explicitly. The Loop path may fall back to TEST443 or legacy Extended if incompatible with the double-buffer engine. Debug URL `?single443=1` requests the older Loop single-buffer path; `?legacy442=1` bypasses the HI-RES conversion. No universal guarantee of speed, real-hardware compatibility, other export modes, 64tass rebuild or all possible artwork combinations.

## 6. Source map

This is RICO's AI-assisted export feature, separate from the original James importer and advanced exporter.

- [Original James-derived exporter](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/main/src/js/textMode/c64export/toPrgAdvanced.js)
- [ECM overflow routing (TEST350/442)](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test350-ecm-safe-router/js/RICO_ECM_SAFE_ROUTER_TEST350.js)
- [Pixel collector, canonicalization and single-buffer player (TEST443)](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test443-hires-video/js/RICO_HIRES_VIDEO_TEST443.js)
- [Double-buffer Loop (TEST444)](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test444-hires-double-buffer/js/RICO_HIRES_DOUBLE_BUFFER_TEST444.js)
- [Reversible Ping Pong (TEST447)](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/TEST/test447-hires-frame-pingpong/js/RICO_HIRES_PINGPONG_TEST447.js)
- [Actual live script order](https://github.com/serigrafiamdp-web/LVLLVL-V2-RICOS-FORK/blob/gh-pages/index.html)

The name ECM → HI-RES describes the technical export transition. The source remains editable characters; the generated C64 executable displays HI-RES Bitmap. For the artist, the result is what matters: the animation, its original pixels and colors, and clean playback.
