# TEST cleanup audit — 2026-11-24

**Intent:** make RICO's active fork readable to original-school C64 programmers (including Susanna / Bass Cadet) without rewriting executable code or deleting experiment history.

## Final commit and baseline

- **Baseline gh-pages head:** [64e80a6231f5aefa2e0ac7bb2c77d30faf5f301b](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/commit/64e80a6231f5aefa2e0ac7bb2c77d30faf5f301b)
- **Cleanup commit:** [5d9aff55363fe9e593a11c9d1fbd2ad93e5104fc](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/commit/5d9aff55363fe9e593a11c9d1fbd2ad93e5104fc)
- **Reviewed on:** [review/bass-cadet-test-prune-2026-11-24](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/review/bass-cadet-test-prune-2026-11-24) before publishing.
- **Immutable pre-cleanup snapshot branch:** [archive/gh-pages-before-test-cleanup-2026-11-24](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/archive/gh-pages-before-test-cleanup-2026-11-24). This is **not a Git history rewrite** and still contains the original experiment code.

## Scope of changes

| Metric | Before | After |
| --- | ---: | ---: |
| Files in gh-pages | 1,140 | 899 |
| Files under TEST/ (including TEST/README) | 453 | 212 |
| Numbered TEST groups | 147 | 68 |
| Groups archived | — | 79 |
| Files archived (deleted only from current gh-pages tree) | — | 241 |
| Scripts in runtime index.html | 140 | 140 |
| Missing local runtime JS dependencies | 0 | 0 |
| Modified runtime scripts / program code | 0 | 0 |
| Historical Markdown links redirected to backup | — | 39 |

The **241 removed files** comprised old prototypes, demo pages, auxiliary scripts and historical test documentation **not referenced by active script tags in production index.html**. They are intact in the archive branch and indexed at [HISTORIAL_TESTS_ARCHIVADOS.md](HISTORIAL_TESTS_ARCHIVADOS.md).

**Only five existing Markdown files were changed during the archive commit** to redirect hyperlinks:
- \`TEST/README.md\`
- \`TEST/test271-oils-stable-charset/README.md\`
- \`docs/README.md\`
- \`docs/MAPA_FEATURES_EXPORT_TEST331_2026-11-05.md\`
- \`docs/MODOS_EXPORTACION_DESBLOQUEADOS.md\`

The README and new documentation guides were published before this cleanup commit on both \`main\` and \`gh-pages\`. Core JS, C64 ASM output routines, JSON data, the shipped \`index.html\`, fonts, graphics, CSS and all 140 runtime script references were left unchanged.

## Validation performed

1. Compared every path in the GitHub tree before/after: **241 removals**, all under archived \`TEST/\` folders; no additions/removals of runtime JS.
2. Confirmed **140/140** script tags from \`gh-pages/index.html\` are unchanged and resolve to existing JS (or four original Google/Firebase external URLs).
3. Confirmed every local HTML asset path in \`src\` / \`href\` resolves after deletion.
4. Confirmed byte-identical Git blob SHA for the runtime \`index.html\`, TEST431/432, TEST326, TEST379 and the other executable files.
5. Confirmed a historical README from the deleted \`TEST/test304-bgfont-wasd-hardscroll\` group still fetches from the archive branch.
6. **No PRG was re-exported or run in VICE by the cleanup**. TEST432's previous user PASS remains the last recorded evidence, and visual PASS for all directions still requires explicit testing.

## How to restore a removed experiment

See [historical archive catalog](HISTORIAL_TESTS_ARCHIVADOS.md). In a local clone of our repository you can inspect or recover a particular file without overwriting production:

\`\`\`sh
git fetch origin
git show origin/archive/gh-pages-before-test-cleanup-2026-11-24:TEST/test427-fast-8px-pingpong/js/RICO_FAST_HORIZ_PINGPONG_TEST427.js
\`\`\`

Never assume that the latest numbered TEST is the only active or working one. For production inspect [ordered scripts](ACTIVE_RUNTIME_MANIFEST.md); for a test's original rationale inspect the archived README and its exact Git revision.

## Contribution and provenance

Read [START_HERE_BASS_CADET.md](START_HERE_BASS_CADET.md) to separate James's original LVLLVL sources from RICO's AI-assisted experiments; then [TEST_WORKFLOW.md](TEST_WORKFLOW.md) for VICE/PRG PASS/FAIL discipline. This cleanup is **organization only**; no claim of improved runtime performance or expanded mode support is made.
