# TEST427 — Ping Pong Right 8 px/tick en C64 Standard, sin tocar JSON

Estado: **publicado en `gh-pages`, VICE real pendiente**. La única URL de producción es https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/

## Caso probado
JSON original: `SCROLLS LENTOS Y BUGEADOS MAPA LENTO.json`
- 1 frame, C64 Standard, 40x25, BANK1
- `pingpong-right`, `pixelsPerStep=8`, `ticksPerStep=1`
- 1000 caracteres, 1000 colores, charset original
- No se modificó el JSON, el modo, los colores ni el efecto

## Diagnóstico
El motor TEST379 de 1 píxel por iteración utiliza preparación diferida de pantallas, reconstrucción de Color RAM y varios pasos de 1 píxel para cumplir un solo `8px/1T`. TEST426 quitó una de esas esperas, pero mantuvo la reconstrucción completa y por eso el PRG seguía lento.

## Motor restaurado
Nuevo código 6502 **generado al exportar**: `RICO_FAST_HORIZ_PINGPONG_TEST427.js`
- Mantiene el charset en `$3000` y la pantalla en `$0400`.
- Da exactamente un paso de 8 píxeles por cada IRQ PAL (`$D012=$FA`).
- Compila los bordes que cambian entre columnas para ejecutar `LDA #byte / STA $xxxx,X`; no recopia 1000 caracteres + 1000 colores por movimiento.
- Actualiza directamente los caracteres y Color RAM cambiados y respeta la inversión del Ping Pong sin introducir cuadros extra.
- Conserva el color de cada celda y usa un código de carácter no ocupado para representar el fondo vacío.
- Se ejecuta solamente para el caso exacto de 1 frame, 40x25 C64 Standard, BANK1, `pingpong-right`, `8px/1T`, sin SID, Group Animate ni animaciones individuales. Todos los demás modos se delegan a los motores que ya existían. ECM no se intercepta.

## Comprobaciones
- JSON REAL: las 40 posiciones de ida + las 40 posiciones de vuelta se compararon celda por celda: **80 pasos sin diferencias de caracteres ni colores**.
- En ese JSON el speedcode aplica **592 transiciones de caracteres y 273 de colores** entre columnas; presupuesto conservador **6525 ciclos máximos por tick**. La región de speedcode estimada ocupa unos 9.2 KB en `$A000`, por debajo de `$D000`.
- Se verificó sintaxis JS y un mock del exportador: exportación correcta para el caso objetivo y delegación sin cambios para ECM, 1 px/tick y otros tipos.
- No se ha ejecutado el PRG real en VICE en esta sesión y no hay PASS visual.

## Prueba a realizar
Abrir la página principal, Ctrl+F5, importar **el mismo JSON original**, exportar PRG C64 Standard y reproducir en VICE PAL. Debe completar el recorrido de ida y vuelta mucho más rápidamente, sin pestañeos, desorden ni pérdida de colores. Reportar PASS/FAIL y video si aún aparece un fallo.
