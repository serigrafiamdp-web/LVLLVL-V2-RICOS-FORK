# TEST440 — draw into the visible moving map

TEST439 fixed the pencil overlay but retained static hit testing. TEST440 records the exact source placement, viewport, scale, offsets and wrapping used by each editor preview compositor. Pen/block/erase/eyedropper hit tests resolve the source cell under the pointer; stationary preview is preserved separately. Non-wrapped empty background is not writable. Prevents a long accidental stroke across opposite wrapped edges (writes endpoint instead). No automatic painting without mouse events; selection/other tools, scroll-off, document geometry, scrolling and PRG exporters unchanged. JS syntax and mocked geometry/hit/overlay/seam tests PASS; real browser visual and painting PASS pending. Fine scroll uses character cells, not arbitrary pixel positioning.

**2026-11-25 follow-up:** Maintainer browser PASS for corrected drawing coordinates. TEST441 extends this to continuous painting with a stationary held mouse.

[Feature inventory — Rico's PETSCII Lathe](FEATURES_RICO_2026-11-17.md#featured-rico-capability--ricos-petscii-lathe).
