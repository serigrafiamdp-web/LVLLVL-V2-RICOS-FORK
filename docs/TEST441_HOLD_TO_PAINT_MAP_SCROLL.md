# TEST441 — Hold-to-paint during Map Scroll

Uses the existing preview pump and TEST440 source-cell hit testing to continue the active native pen/block stroke when the physical left mouse button remains down, even with no mouse movement. Paints only on a new underlying cell; reuses native toolMove and the open undo entry. Stops on release, blur, pointer cancellation, mouse leave, frame/layer/tool changes, modifier keys or loss of mouse-down state. Paused scroll does not auto-paint. No exporter or compositor changes. Syntax and mocked hold/release/history/routing checks PASS; real-browser drawing test pending.

**2026-11-25 follow-up:** Maintainer browser PASS for hold-to-paint. The combined TEST439–441 workflow is now named **Rico's PETSCII Lathe**.

[Feature inventory — Rico's PETSCII Lathe](FEATURES_RICO_2026-11-17.md#featured-rico-capability--ricos-petscii-lathe).
