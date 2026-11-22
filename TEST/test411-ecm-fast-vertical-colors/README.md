# TEST411 — Optimización conservadora Map Scroll ECM Up/Down + diagonales

**Estado:** prueba de exportación/ensamblado y equivalencia de datos **PASS**, pero el usuario informó que el movimiento en VICE **sigue medio trabado**. No hay PASS de fluidez. Fecha del trabajo: 21–22/11/2026 (Argentina).

**Editor aislado:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test411-ecm-fast-vertical-colors/

**Base estable de movimiento (más lenta):** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test410-ecm-export-audit/

## Por qué se preparó

El usuario confirmó que TEST410 recuperó el dibujo y que **Up, Down y las cuatro diagonales exportan y se mueven**, pero siguen **lentos y entrecortados frente al horizontal TEST406 PASS**. TEST409 había roto la imagen y su optimizador experimental fue **retirado**; no se vuelve a usar aquí.

En el proyecto fuente **NINE SCROLL OK.json** previamente aportado hay 11 frames sobre Screen **52×25**, Window **40×25 en X=6**, última Scroll Area **48×25**; la última tiene duración 132 ticks en la copia de referencia y 8 píxeles/tick. El archivo de referencia guarda Right; las pruebas de Up/Down/diagonales corresponden a modificar ese ajuste dentro del editor.

En la capa de la última frame, la mayor parte del **color de primer plano** (Color RAM) es 0 o 14. Si se desplaza verticalmente el área visible circular de 40×25, se producen **exactamente 8 cambios de Color RAM por fila de 8 píxeles**, en las 25 posiciones posibles. TEST379 aun así recorre las 1.000 posiciones DOS veces para crear la lista de diferencias y después actualiza los colores desde el IRQ. Este trabajo sobrante ocasiona pausas incluso cuando casi ningún color cambió.

## 1. Up/Down: cambios de color precalculados y pantalla intacta

Archivo: `js/RICO_ECM_FAST_VERTICAL_COLORS_TEST411.js`.

- **No sustituye el motor de caracteres ni sus tablas de animación**. Sigue usando `prepare_up`/`prepare_down` y el swap de doble buffer de TEST379/408.
- Calcula al exportar las **25 fases** de color de un mapa C64 de 40×25 con envolvimiento vertical. Cada fase contiene solo las posiciones de Color RAM cuyo nibble realmente cambia.
- Genera instrucciones 6502 de escritura directa `LDA #color / STA $D800+offset` para esas posiciones en RAM `$A200+`.
- En la **última frame Up/Down**, suprime únicamente `prepare_colors_requested` y el análisis doble `build_sparse_colors`, que eran redundantes porque los cambios ya están codificados.
- En `commit_prepared`, antes del cambio de pantalla `$D018`, actualiza esos colores. Una variable de fase vuelve a cero en `load_frame_hidden`; no cambia ni el reloj ni la duración.
- Las primeras frames y los proyectos no compatibles conservan la ruta de TEST410 y su tratamiento original.
- **Guardas:** Screen 52×25, modo `c64ecm`, 2–11 frames, primeras frames sin Map Scroll, última Up o Down, BANK1, área proyectada a 40×25; máximo 48 cambios en una fase y 500 en las 25 fases. Escenas de color denso delegan a TEST410, **sin tocar sus PRG**.

El módulo optimizado de ejemplo genera 25 fases × 8 cambios = **200 escrituras en todo el ciclo**, en lugar de recorrer 2.000 celdas para descubrir ocho cambios en cada avance. El programa 6502 termina aproximadamente en `$A6C8` y se carga íntegro con el PRG.

## 2. Diagonales: el renderizador rápido de TEST378 sin cambios de píxel inventados

Archivo: `js/RICO_ECM_FAST_DIAGONAL_ROWS_TEST411.js`.

La versión TEST408 utiliza el render genérico de TEST363, que comprueba el módulo/ancho de mapa para **cada uno** de los 1.000 caracteres renderizados. TEST378 ya tiene `fastRenderer378`, probado en otras combinaciones: 40 celdas contiguas por fila, sin módulo dentro del bucle de 40.

- Se reutiliza **esa rutina original** de TEST378; NO se utiliza `shift409_start` ni el desplazamiento de sombras que rompió TEST409.
- Solo se preexpande la **última frame diagonal** de 48 a **87 bytes por fila**: 48 originales + los primeros **39** repetidos. Así una lectura de 40 caracteres empezando en cualquier cámara X entre 0 y 47 está completamente disponible en esa misma fila.
- Las primeras frames sin scroll conservan **40 bytes por fila**, sin padding ni modificaciones de su imagen; su cámara X es cero.
- Si hay 11 frames, la suma es `10×1.000 + 25×87 = 12.175 bytes` por banco de mapa y de color, **por debajo de 12.288 ($3000)**. El color alcanza como máximo `$9F8E`, sin invadir el bloque siguiente `$A000`.
- TEST408 sigue repaquetando ECM, 4 fondos y colores. El motor nativo TEST363 conserva `Frame Duration`, `Pixels/Step`, `Ticks/Step` y las cuatro direcciones.
- **Guardas:** Screen 52×25, 2–11 frames, últimas diagonales, las anteriores estáticas con Scroll Area 40×25 X=6, última Scroll Area 48×25 X=0, BANK1; si no cumple todo, se delega a TEST410.

## Pruebas de regresión efectuadas

- Se usó el **ensamblador 6502 real LVLLVL** y los motores originales TEST379, TEST196, TEST378, TEST407, TEST408 y el guard TEST410.
- **24 exportaciones completas PASS:** 9 y 11 frames × 4 y 8 píxeles/paso × 6 movimientos (Up, Down y cuatro diagonales); siempre un PRG, una única llamada de descarga y auditoría `CORRECT ECM EXPORT ROUTE`.
- Ninguna de las referencias de saltos relativos 6502 se salió de su alcance legal.
- Verificación de **25 fases** Up y Down: descodificación de todas las instrucciones `LDA # / STA absoluto` de Color RAM en el binario y comparación exacta con los cambios calculados (25×8 escrituras).
- Validación del padding diagonal con **48.000 comparaciones de mapa y Color RAM** para cámaras 0–47, filas 0–24 y columnas 0–39: **idéntico** al mapa sin expandir, con wrap circular correcto.
- Se comprobó que el código ensamblado invoca realmente `fastRenderer378`, con stride de 87 en la última frame, y que sus mapas/colores ocupan como máximo 12.175 bytes.
- Se comprobó el **fallback de Color RAM densa**: no aplica el módulo rápido vertical y se delega al motor de TEST410.
- **No se realizó ejecución real en VICE dentro de este entorno**: ensamblar y auditar no equivale a PASS visual ni demuestra una mejora de FPS.

## Cómo probar

Cargar la misma obra en TEST411, **sin modificar ticks ni fabricar proyectos de velocidad**. Verificar Up y Down, después las cuatro diagonales, en VICE. Comprobar simultáneamente:

1. Que los cuatro fondos ECM y los colores de cada píxel sigan intactos.
2. Que no haya geometría cortada ni filas/columnas contaminadas.
3. Que el scroll haya ganado fluidez frente a TEST410, sin cambiar la velocidad definida en el editor.
4. Que las transiciones entre frames continúen correctas.

Si falla un caso, registrar FAIL y volver a [TEST410](../test410-ecm-export-audit/README.md) sin modificar TEST406 PASS ni producción.

**TEST406 checkpoint protegido:** https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test406-flex-ecm-pass-2026-11-21.

## Continuación TEST412

Por el informe de lentitud persistente de TEST411 se preparó [TEST412](../test412-ecm-fast-coarse-vertical/README.md), que optimiza el copiado de caracteres Up/Down y la ruta diagonal sparse. TEST411 queda intacto como referencia de comparación; TEST409 sigue desactivado.
