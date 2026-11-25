# TEST439 — fixed pencil preview during Map Scroll

The native cursor was rendered into the offscreen map source and then moved by the scroll compositor. For the main editor backbuffer, defer the native cursor call while building that source, then draw it exactly once after compositing, clipped to the actual Window (and diagonal edge mask). Uses the original GridView2d hit-test origin and current brush canvas. Standard and large-map preview paths are covered. Scroll timing, mouse-to-cell mapping, actual writes, tilesets, and PRG exporters are unchanged. Other render targets and scroll-OFF rendering retain their previous paths. Syntax and mocked render-order, stationary coordinates, clipping, fallback and restore checks PASS. Browser visual/drawing PASS pending; this patch fixes the cursor preview, not inverse mapping of visible scrolled pixels to source cells.

**2026-11-25 follow-up:** Maintainer confirmed the stationary pencil preview in the browser; the remaining write-position issue was corrected in TEST440.

[Feature inventory — Rico's PETSCII Lathe](FEATURES_RICO_2026-11-17.md#featured-rico-capability--ricos-petscii-lathe).
