# TEST429 — C64 Standard 8px/1tick: speedcode de delta de 2 cuadros + sincronización raster

**Estado:** integrado en la única página `gh-pages`; prueba con VICE real **PENDIENTE**.

## Problema anterior
TEST379 procesa ocho pasos finos y reconstruye pantallas y Color RAM con esperas. TEST426 reduce una espera sin corregir la cantidad de caracteres movidos. TEST427 escribe caracteres en la pantalla visible, produciendo tearing. TEST428 usa doble pantalla, pero copia unas 1.000 celdas por tick, lo que consume demasiados ciclos del C64.

## Arquitectura TEST429
- No modifica ni guarda el JSON.
- Soporta proyectos de una frame, `c64standard`, 40x25, BANK1, sin SID, Group Animate ni animaciones de caracteres: `right`, `left`, `pingpong-right`, **8 px/step, 1 tick/step**.
- Dos pantallas VIC: $0400 y $0800; charset $3000; imagen original $4000, colores originales $4400; primer estado preparado $4800.
- La CPU prepara en contexto principal *únicamente las posiciones que difieren entre la pantalla oculta y el siguiente cuadro*. Como la pantalla oculta tiene un retraso de dos cuadros, genera de antemano un delta de **dos columnas**. No necesita copiar 1000 caracteres en cada tick.
- IRQ PAL al final de la pantalla ($D012=$FA): escribe cambios de Color RAM de una sola columna de avance, luego cambia $D018 para mostrar la pantalla recién preparada.
- Para la ida/vuelta de Ping Pong, al cambiar la dirección aprovecha la pantalla oculta que ya está preparada. Respeta los 40 pasos hacia fuera y 40 hacia dentro.
- Las variaciones de color siguen el arte original *por celda*; no elimina, fusiona ni reordena colores o glifos.
- Genera speedcode en $8000..$CFFF. Right/Left normales generan solo su dirección para entrar en la memoria física de C64.
- Si la complejidad de colores o caracteres supera el presupuesto seguro del raster, delega al motor anterior y lo indica en `window.RICO_TEST429_RASTER_DELTA.state.route`. ECM, Multicolor, Bitmap, multiframe, SID, BANK2, Group y otros pasos/tiempos siguen con sus exportadores anteriores.

## Comprobaciones realizadas
- El JSON original `SCROLLS LENTOS Y BUGEADOS MAPA LENTO.json` no se tocó.
- Se simularon **240 pasos completos por variante** con las 1000 celdas originales (Right, Left y Ping Pong Right); en cada paso se compararon todos los caracteres y colores contra la imagen matemática esperada: **cero diferencias**.
- En ese JSON hay 67 caracteres utilizados, y para el motor Ping Pong existen glifos no usados. Las métricas de la escena: 624 transiciones de caracteres por delta de dos columnas (incluido blanco), 273 transiciones de color por columna; coste conservador calculado de ~5.838 ciclos para preparar caracteres y ~2.881 ciclos en la IRQ del color. Son estimaciones de código 6502, no mediciones del emulador.
- Se validó sintaxis JavaScript, rutas elegibles y fallback mediante un `ToPRGAdv` simulado.
- Se revisaron etiquetas de 6502, referencias, distancias de branches y límites de RAM del código generado para tres ejemplos sintéticos. **Aún no se ha ensamblado ni medido en VICE real el PRG de este código.**

## Cómo probar
1. Abrir https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/ y presionar Ctrl+F5.
2. Importar el JSON original sin cambiarlo.
3. Exportar como C64 Standard a PRG.
4. Verificar en la consola del navegador `window.RICO_TEST429_RASTER_DELTA.state`: debe indicar `TEST429 pingpong-right 8px/1tick / VICE pending`.
5. Reproducir con VICE PAL y comprobar el desplazamiento (50 pasos/s objetivo), inversión, cortes superiores y fidelidad de colores.
6. Reportar PASS o FAIL y adjuntar el PRG si falla, para cotejar el ejecutable real con el origen.

**No afirmar 50 FPS reales ni PASS antes de VICE.**
