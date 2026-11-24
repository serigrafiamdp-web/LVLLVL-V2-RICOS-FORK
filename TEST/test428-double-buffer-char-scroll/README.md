# TEST428 — Scroll horizontal 8px/tick con doble buffer y Color RAM sincronizada

**Publicado en la URL principal:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/

## Diagnóstico del video de 2026-11-24 19-10-58.mkv

VICE muestra 50 cuadros/s pero los cambios gráficos grandes aparecen en 24–26 cuadros/s. Algunos desplazamientos se reparten entre dos cuadros, señal de actualización de pantalla visible durante el barrido. TEST426 recortó la cola de colores; TEST427 solo actúa si es Ping Pong Right y no resuelve el scroll horizontal Right/Left normal.

## Corrección

- **No modifica el JSON.** Se selecciona automáticamente para C64 Standard de 1 frame, 40x25, BANK1, `right` o `left`, 8 píxeles por paso y 1 tick por paso, sin SID, Group Animate ni animaciones de caracteres.
- Crea dos pantallas VIC ($0400, $0800). El hilo principal desplaza una pantalla oculta un carácter mediante copias optimizadas y conservación de los 25 extremos de fila (wrap).
- La IRQ PAL ($FA) solamente actualiza los colores que realmente cambiaron y conmuta $D018 al finalizar. **Nunca escribe caracteres de la pantalla visible durante el barrido.**
- El código de Color RAM agrupa por columna para compartir las comprobaciones de posición, reduce cada actualización individual a `LDA #color / STA $D8xx,X`, y permite escenas complejas en los límites de raster seguro.
- Preserva la paleta, los 1000 caracteres, los 1000 colores, el modo, los parámetros y los tipos de pantalla originales.
- En casos con demasiadas transiciones de color para el tiempo seguro del borde PAL, delega en el motor anterior (y registra la razón en `window.RICO_TEST428_DOUBLE_BUFFER.state`). No exporta una imagen rota.
- Ping Pong Right sigue en TEST427, y ECM, multicolor, bitmap, mapas anchos, múltiples frames, Group Animate, BANK2, SID y 1px/tick siguen por sus exportadores anteriores.

## Verificaciones

- 100 desplazamientos consecutivos (incluyendo wrap 40 columnas) comparados celda por celda, para ambos sentidos, sin diferencias de caracteres o colores.
- Generación ASM verificada con patrones sintéticos de 180–736 cambios de color; memoria del código principal en $2000..$3000 y generador raster en $9000..$D000 sin solapamientos.
- JavaScript sintácticamente válido y exporter mock devuelve PRG para escenas standard Right/Left, delegando las demás.
- **VICE real pendiente**: velocidad visual, color exacto y ausencia de corte superior todavía deben confirmarse con un PRG exportado desde la página.

## Verificación del usuario
Abrir la página principal, Ctrl+F5, reimportar el mismo JSON, exportar PRG C64 Standard, comprobar Right/Left de 8px/1T en VICE PAL. Si no se activa, revisar `window.RICO_TEST428_DOUBLE_BUFFER.state`; no cambiar el JSON.
