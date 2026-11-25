# RICO TEST workflow — How this project was developed

*For Bass Cadet and other programmers auditing the C64 code.*
Documented 2026-11-24. The test process is not the original James build system.

## Why numbered TESTs exist

RICO develops features by giving a concrete goal and an existing JSON/PRG reference, making an isolated code change with AI assistance, exporting a PRG, and manually checking it in **VICE**, reporting **PASS / FAIL**. The next TEST changes only the part found to be wrong.

**A numbered TEST denotes a development iteration — not a released version, successful test, or regression guarantee.** Later tests can be experiments, failures, superseded versions or active dependencies. Never select “highest TEST number” as a substitute for inspecting the actual HTML loader order.

## Test-by-test procedure (expected discipline)

1. **Define baseline.** Save the user's unmodified JSON, existing PRG, mode (Standard / ECM / Multicolor / Bitmap), map dimensions, palette/banks, frame count, scroll direction, \`pixelsPerStep\`, \`ticksPerStep\`, SID/groups and expected image or timing. Record the previously working TEST and its **PASS conditions**.
2. **Freeze the working code.** Create a backup branch/tag from the exact \`gh-pages\` SHA. Do not overwrite a known-good checkpoint or replace the whole \`main\` tree.
3. **State one hypothesis.** Example: “Color RAM is written after the beam has reached the upper rows.” The test must distinguish that hypothesis from an unrelated parsing, routing or charset bug.
4. **Implement one narrow TEST.** Keep it in a named experimental module and give it a unique status/logging marker. Identify exactly which original or previous \`ToPRGAdv.prototype.createPRG\` is wrapped. Guard unsupported combinations, then delegate cleanly to the prior route.
5. **Perform static checks.** JavaScript parses; bytes survive save/load; required C64 mode and frame data are preserved. Verify generated ASM with the **actual bundled** \`Assembler\` (\`main/src/js/assembler/assembler.js\`) — not only a hand-counted source estimate. Check branches, code/RAM bounds, raster costs, generated PRG header and binary signature.
6. **Test in VICE PAL.** Export the *same JSON without editing it*. Compare image, palette, flicker, first/last frame, reverse direction, scroll speed and looping. Where possible, capture a video, PRG and configuration. Check exact 8 pixels per tick against the raster frame cadence.
7. **Write PASS or FAIL with scope.** \`PASS: Standard, 40×25, BANK1, 1 frame, right, 8px/1T\` is meaningful. \`PASS: scroll fixed everywhere\` is not. Distinguish **syntactic PASS**, **assembler PASS**, **emulated/visual PASS**, and **user PASS**.
8. **If FAIL:** preserve logs/video and PRG, identify the actual engine in the binary, inspect cycle counts, fix the same module or roll back. Do not destroy the working JSON or introduce parallel “A/B production” pages.
9. **If PASS:** update the code, doc, export-mode matrix and relevant historical notes, record commit SHA and mark whether this TEST is loaded by \`gh-pages/index.html\`. Do not delete an active dependency just because it has a TEST-style name.
10. **Archive superseded experiments.** Move non-runtime TESTs out of the production *tree*, not Git history; retain an immutable snapshot branch and a browsable index. Delete no referenced files or undocumented PASS evidence.

## How to diagnose the active exporter

\`\`\`text
index.html: script tags execute top → bottom
          │
          ▼
James's ToPRGAdv.createPRG
          │  wrapped by RICO experimental scripts
          ▼
last eligible createPRG override receives call first
          │   ├─ eligible → compile ASM → download PRG
          │   └─ not eligible → previous.apply(...)
          ▼
g_app.assembler.assemble(ASM, $0801)
          │
          ▼
C64 PRG → VICE PAL → pass/fail report
\`\`\`

- **Source truth:** [active runtime manifest](ACTIVE_RUNTIME_MANIFEST.md), auto-enumerated from [gh-pages/index.html](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/index.html).
- **Base:** [original advanced PRG exporter](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/src/js/textMode/c64export/toPrgAdvanced.js).
- **Current unifying scroll path:** [TEST431 JS, finalized in TEST432](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js).
- **Assembler quirk corrected in TEST432:** the legacy assembler displayed numeric \`alert(value)\` popups for literal \`STA ($98),Y\`/similar operands. Named zero-page aliases suppress the UI popup while preserving **identical machine code**. Tests with actual assembler passed; this alone is not visual verification of every scroll direction.
- **Past tests:** [historical archive index](HISTORIAL_TESTS_ARCHIVADOS.md).

## Naming and provenance conventions

- **JAMES / ORIGINAL (pre-RICO):** upstream-derived \`main/src\` and \`buildUtils\` unless specifically modified by this fork. Compare upstream SHA for exact attribution. This is **not an assertion about James's personal tooling**.
- **RICO / AI-ASSISTED:** \`RICO_*.js\`, \`SCUMM_*.js\` extensions and \`TEST/testNNN-*\` are modifications and integrations in the fork; ask who wrote a specific section when provenance matters.
- **PASS / FAIL / EXPERIMENTAL / ARCHIVED:** independent of the filename. **ARCHIVED ≠ FAILED**, and “included in the page” ≠ PASS.
- **\`main\`:** readable source roots and upstream-derived build system. **\`gh-pages\`:** static site currently deployed. These do not form one clean, reproducible build yet.

## Minimum regression matrix before replacing an active exporter

| Scenario | Check |
| --- | --- |
| Standard Text Mode, 1 frame | Colors, charset, 40×25 pixels/tiles, no tearing |
| Map scroll cardinal + diagonal | Direction, wrap, smooth/coarse motion, all ticks |
| Ping Pong | Reversal without lost frames or false wrapped columns |
| ECM/EBCM | Four background color registers, glyph indexing, no mode drop |
| Multiple frames | Frame count and durations intact, correct first/last frame |
| BANK1/BANK2, Group Animate | Charset bank, Group direction and timing |
| Multicolor / Bitmap | Correct mode selection and pixel/color layout |
| SID | ABI, file size and audio unchanged when graphics export is updated |

The user has reported **PASS for TEST432's no-popup export** and prior scoped ECM features. Do not broaden the PASS to the entire matrix without an explicit VICE run.

## Archiving: what it means technically

A branch such as [archive/gh-pages-before-test-cleanup-2026-11-24](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/archive/gh-pages-before-test-cleanup-2026-11-24) **retains original experimental files, README documentation, binary references and every commit reachable from that snapshot**. Removing a historical file from the current gh-pages **does not delete Git history or the archive branch**.

Preserve **active TEST scripts** present in \`index.html\` and their supporting directories. The main site must always keep all its local script references resolvable. The archived-index table explicitly names what was retired.

## For future contributors

Prefer a small, reviewable branch with an issue/test case, a reproducible JSON example (shared only with permission), the exact PRG ASM/binary outcome, a precise change set, and a PASS/FAIL note. A new README paragraph is not a replacement for verified assembly and emulator evidence.
