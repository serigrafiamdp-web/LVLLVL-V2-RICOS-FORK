# TEST422 — salto horizontal en frame 3 (BRUJO)

Estado: **corrección publicada en gh-pages; pendiente validación VICE**.

## Comparación directa entre JSON de referencia y JSON actual

Fuentes: `BRUJO NUEVO CON SCROLL.json` y `BRUJO RICO ULTIMO HOY.json`, ambos de 24 frames, layer 52×25.

- Frames 1–2 y 4–23: Window **X=6, 40×25**; Scroll Area **X=6, 40×25**, sin Map Scroll.
- **Frame 3**: Window **X=0, 52×25**; Scroll Area **X=0, 52×25**, sin Map Scroll (única excepción de dimensión).
- Frame 24: Window **X=6, 40×25**; Scroll Area **X=0, 48×25**; scroll horizontal Right 8px/1tick. Esta diferencia es intencional y no se modificó.
- La anomalía de frame 3 está presente en ambos JSON: no fue creada por la última exportación.
- Comparación de caracteres con la frame 2 dentro del viewport: si frame 3 se visualiza desde **X=0**, se detectan **134 celdas distintas**; visualizada desde **X=6**, solo **35 celdas distintas**. Eso explica el salto momentáneo de **48 píxeles**.
- Frames 19 y 20 tienen dibujos de celdas idénticos en el JSON; la reproducción de ambas puede parecer una sola sin pérdida real de datos.

## Causa en el exportador

El capturador `synthCollect()` del motor `TEST326`, en la rama `gh-pages`, convertía cualquier Window estático distinto de 40×25 a un 40×25 nuevo en X=0. Para frame 3 se perdía el centro visual y el exportador mostraba la izquierda del mapa de 52 columnas.

## Corrección

**TEST422** normaliza únicamente el Window virtual de frame estática **52×25, X=0** sobre un canvas de 52 columnas a **X=6, 40×25**, conservando el Scroll Area original de 52×25, todo el dibujo, el mapa compactado y el resto de las frames. El mapa mantiene su fuente de 52 columnas, pero la cámara inicial queda correctamente situada en X=6. En frame 24 no cambia ni cámara ni scroll.

Se generó además una copia editable del JSON original con **solo** `tileMap.frames[2].ricoWindowDimensionV1.x=6` y `.width=40` modificados, para reproducir aisladamente el cambio sin depender de la normalización en el exportador. Comparación semántica contra el archivo original: cero cambios adicionales.

## Comprobación estática

- 24 frames capturadas sin pérdida; frame 3 captura ancho de fuente 52, cámara inicial 6.
- Frame 24 conserva ancho Scroll Area 48, cámara inicial 6.
- Código JavaScript validado sintácticamente.
- No se alteran decodificación TEST420/421, cuatro fondos ECM, ni tiempos de frames.

**No marcar PASS** hasta verificar en VICE si desaparece el salto en la tercera frame; el problema de fluidez del scroll queda como cuestión independiente.
