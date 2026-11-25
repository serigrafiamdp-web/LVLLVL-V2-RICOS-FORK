# Source code, branches and provenance — LVLLVL RICO

**Audit: 2026-11-24.** This is a source index, not a merge or runtime update. Previous PASS records are retained; outstanding VICE tests remain outstanding.

## For Susanna / Bass Cadet: provenance and the actual execution path

[START HERE — James original code versus RICO AI-assisted extensions](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/START_HERE_BASS_CADET.md) explains prototype wrappers and ownership. See also the [actual runtime script order](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/ACTIVE_RUNTIME_MANIFEST.md), [numbered TEST workflow](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/TEST_WORKFLOW.md), [historical archive](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/HISTORIAL_TESTS_ARCHIVADOS.md) and [cleanup audit](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/TEST_CLEANUP_AUDIT_2026-11-24.md).

After cleanup, gh-pages retains 68 numbered TEST groups referenced by the production loader, with all 140 script tags preserved. The 79 retired groups are intact in the archive branch. The original-derived source tree in main was not reorganized.

## Direct access

| What to inspect | Link |
| --- | --- |
| Current public editor | [Launch LVLLVL RICO](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/) |
| Our complete repository | [lvllvl-scummpet-export](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export) |
| Editable base editor source | [main/src](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src) |
| Web distribution and recent extensions | [gh-pages](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages) |
| Actual production script order | [gh-pages/index.html](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/index.html) |
| James original upstream | [jaammees/lvllvl](https://github.com/jaammees/lvllvl) |
| Upstream source for comparison | [jaammees/lvllvl/src](https://github.com/jaammees/lvllvl/tree/main/src) |

## Do we have all the source, or does some remain in James's repository?

**All local scripts referenced by the live HTML are in our own repository.** GitHub recognizes James's project as the fork parent, but the editor does not fetch source from his GitHub repository at runtime.

- The source audit counted **3,019 files under main/src and 624 under main/dist**. The upstream source tree was copied when the fork was created, alongside older RICO modules.
- The upstream comparison found **3,510 identical files by Git blob SHA, six changed shared paths and 160 fork-only paths**. The 13 upstream paths missing from main were all macOS Finder .DS_Store metadata, not source code. These are historical audit counts, not a live inventory.
- Before TEST cleanup, gh-pages had 109 files in js/, 453 in TEST/ (191 experimental/module JS files), and 34 in docs/. After cleanup TEST/ contains 212 files, including its index. See the cleanup audit for the exact baseline and counts.
- **140 script tags: 136 local and present; four external** (Firebase App, Firebase Auth, Firebase Firestore and Google API). These are Google dependencies, not a dependency on James's GitHub.
- The audit found that gh-pages/js/main.js and js/libs.js match their main/dist/js counterparts by Git blob SHA.

**Architectural caveat:** source is spread across two branches. Most new active RICO features are in gh-pages; running main/build.php alone does not reconstruct the current deployed editor. Source availability is not the same as a unified reproducible build.

## Which branch is MASTER?

There is no literal master branch. **main** is the default branch. Historical MASTER_LVLLVL_RICO_... branches are frozen October 2026 checkpoints, not the latest production version.

| Branch | Actual purpose | Risk if replaced |
| --- | --- | --- |
| [main](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main) | Original-derived editor source, older RICO source, PHP build tools, dist/ and documentation | Functionally older than many November TESTs |
| [gh-pages](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages) | **Active web distribution:** bundles, resources, extensions and integrated TEST modules | Does not contain src/ or build.php; do not replace main with it |
| [MASTER_LVLLVL_RICO_24_OCTUBRE_2026](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/MASTER_LVLLVL_RICO_24_OCTUBRE_2026) | Historical October checkpoint | Does not automatically include later work |

Do not overwrite or automatically merge the branches. Plan source → build → distribution consolidation in a separate integration branch with regression checks.

## Source map by function

| Component | Source |
| --- | --- |
| Editor core | [main/src/js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src/js) |
| Text and graphics editor | [main/src/js/textMode](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src/js/textMode) |
| Original advanced PRG exporter | [toPrgAdvanced.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/src/js/textMode/c64export/toPrgAdvanced.js) |
| Original integrated 6502 assembler | [assembler.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/src/js/assembler/assembler.js) |
| Base build tools | [build.php](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/build.php) · [buildUtils](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/buildUtils) |
| Older RICO source modules | [main/src/js/rico](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src/js/rico) |
| Compiled editor loaded by the site | [main.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/js/main.js) · [libs.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/js/libs.js) |
| Active RICO extensions | [gh-pages/js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages/js) |
| Active and experimental TEST modules | [gh-pages/TEST](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages/TEST) |
| TEST432 unified scroll | [TEST431 source](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js) · [TEST432 technical record (original notes)](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test431-unified-map-scroll/README.md) |
| General Map Scroll / Group engine | [TEST379](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test379-group-directions/js/RICO_PRG_MAP_SCROLL_GROUP_TEST379.js) |
| Frame/ECM exporter and memory | [TEST326](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test326-horizontal-map-limits/js/RICO_PRG_HORIZ_COMPACT_TEST326.js) |
| ECM protection and routing | [TEST350](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test350-ecm-safe-router/js/RICO_ECM_SAFE_ROUTER_TEST350.js) |
| Frame Ping Pong | [TEST403](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test403-export-prg-frames-pingpong/js/RICO_EXPORT_PRG_FRAMES_PINGPONG_TEST403.js) |
| Experimental 64tass export | [TEST371](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test371-muzza-live-asm/js/RICO_MUZZA_TASS64_TEST371.js) |
| Export matrices and history | [docs](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages/docs) · [TEST index](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/README.md) |
| Web publication | [Pages workflow](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/.github/workflows/pages.yml) |

A TEST filename does not mean disposable code. Check gh-pages/index.html before removing or renaming a module. TEST427/428/429 are retained for historical diagnosis but are not loaded by the production page.

## Validation status

- **TEST432:** user PASS after fixing numeric assembler popups; the generator and PRG export were also checked using the real integrated assembler. Visual VICE validation across all directions and SID/ECM combinations is not complete.
- **ECM, multiframe and Group:** retain the scope of recorded PASS cases; do not assume universal mode compatibility.
- **Documentation-only refresh:** no JS, charset, tileset, PRG, executable HTML or JSON changes.

## Provenance, credit and licensing

This is a fork of [James / jaammees/lvllvl](https://github.com/jaammees/lvllvl). Credit the original author; identify the later RICO experimental, AI-assisted work separately. GitHub's API reports no recognized repository-wide license (license: null) for either repository in the audit. This does not establish public-domain status or a common license for dependencies. Individual libraries have their own licenses; verify reuse conditions before redistributing a derivative package.

## Recommended next step (not yet implemented)

To create a unified reproducible source master, integrate active gh-pages/js and gh-pages/TEST modules into a source structure in a **new integration branch**, generate the distribution, compare it with the deployed page, and repeat the relevant VICE PASS cases. Do not do this directly on main or gh-pages.
