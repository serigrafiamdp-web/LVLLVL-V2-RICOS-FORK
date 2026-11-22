# TEST412 — Map Scroll ECM: reducir las pausas de reconstrucción

**Estado:** PRG y ensamblado 6502 verificados, pero el usuario confirmó en VICE que **el dibujo mejora y todavía es lento para 8 píxeles por paso**. No se aprueba aún como PASS de velocidad.

**Editor experimental:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test412-ecm-fast-coarse-vertical/

**Versión anterior:** [TEST411](../test411-ecm-fast-vertical-colors/index.html). **Motor que dio FAIL visual y quedó retirado:** TEST409.

## Diagnóstico posterior a TEST411

El usuario señaló que **TEST411 sigue medio trabado** comparado con el scroll horizontal. El problema restante en la ruta TEST379 (Up/Down) era la copia indirecta de 40×25 caracteres de pantalla al segundo buffer cada vez que se atravesaba un límite de 8 píxeles. Aunque TEST411 había eliminado el escaneo doble de Color RAM, la rutina de copia de pantalla seguía consumiendo mucho tiempo de CPU y `main_busy` podía hacer que el IRQ omitiera el avance.

En diagonal, aun con las filas previamente expandidas por TEST411D, el motor TEST378 copiaba 1.000 caracteres y 1.000 colores, además de escanear diferencias de Color RAM en cada avance grueso.

## Cambio 1 — Up / Down, copia directa de pantalla

`js/RICO_ECM_FAST_COARSE_VERTICAL_TEST412.js`

- Interviene **solo** en el código ensamblador que ya pasó por el plan validado de **TEST411**: 52×25 de Screen, Window 40×25 y última frame Up o Down, colores de primer plano dispersos, 2–11 frames y BANK1.
- Sustituye las subrutinas `prepare_up` / `prepare_down` por **cuatro copias especializadas**, según dirección y cuál pantalla esté activa: de `$0400→$0800` o de `$0800→$0400`.
- Utiliza `LDA absoluta,X / STA absoluta,X` para las tres primeras páginas de 256 bytes, los siguientes 192 bytes y la fila circular de 40 bytes. Se copian los **mismos 1.000 caracteres** que el código original.
- **No reemplaza** el desplazamiento fino del VIC-II, la rotación del buffer, el cálculo de duración, los colores directos precalculados de TEST411, los fondos ECM, los ticks ni Pixels/Step.
- La nueva rutina se coloca en `$B000+`, sin invadir `$3000`/ `$3800` (charsets) ni el bloque `$A200+` de fases de color.

## Cambio 2 — Diagonal, solo para mapas con colores de primer plano dispersos

`js/RICO_ECM_SPARSE_DIAGONAL_TEST412.js`

- Mantiene el renderizador completo original de TEST378 **al iniciar y durante cualquier cambio de frame**.
- En los pasos normales de la última frame diagonal, para **Scroll Area 48×25**, usa la expansión de filas comprobada en TEST411D.
- Dibuja solo los 1.000 caracteres de pantalla mediante **40 lecturas/escrituras en secuencia por fila, sin la comparación del índice de columna**.
- En vez de copiar y comparar todos los colores, actualiza los puntos de color especiales del mapa: limpia su posición anterior y escribe su posición nueva en `$D800–$DBE7`. El programa calcula la posición de cámara circular en 48×25 con una tabla de direcciones de filas.
- Se activa únicamente si hay un color de primer plano mayoritario y entre **1 y 12 celdas** distintas de ese color en toda la última área 48×25. Para imágenes más densas se conserva automáticamente **TEST411D**, sin aplicar estas optimizaciones.
- No se usa ningún desplazamiento de buffers heredado del defectuoso TEST409.

## Verificaciones realizadas

Con el assembler auténtico de LVLLVL y las rutas reales TEST379, TEST378, TEST408, TEST410 y TEST411:

- **24 exportaciones**: 9/11 frames × 4/8 píxeles por paso × Up, Down y cuatro diagonales. Los PRG de las seis direcciones en todas las combinaciones se ensamblaron, pasaron la auditoría ECM TEST410 y ejecutaron una descarga única cuando correspondía.
- Los **saltos 6502** ensamblados quedaron dentro de sus límites (ningún desbordamiento relativo).
- La rutina vertical se ubica en **$B000**, y la ruta diagonal optimizada registra `c412_sparse_commit` a partir de **$A318** para el proyecto sintético de cuatro celdas especiales.
- En la ruta de color disperso se comprobó el algoritmo de actualizar los puntos anteriores/nuevos para **1.200 posiciones de cámara × cuatro direcciones × 1.000 celdas = 4.800.000 comparaciones de Color RAM**, sin diferencias.
- Un proyecto de color denso **no activa** el optimizador diagonal: sigue delegando al renderer TEST411D.
- **No se comprobó la fluidez ni el aspecto de los PRG en VICE**, y estas pruebas NO equivalen a PASS visual.

## Qué conservar y qué probar

El editor principal, TEST406 PASS horizontal, TEST410 base y TEST411 no se modificaron. TEST412 es una prueba aislada.

Cargar la obra habitual sin cambiar velocidades y probar Up/Down primero; luego una diagonal. Comprobar fluidez, cuatro fondos ECM, continuidad de la figura al pasar por los bordes, y transición de frames. Si aparece cualquier corrupción, **usar TEST411/TEST410**, dejar TEST412 como FAIL y no integrar a producción.

## El siguiente paso: TEST413

El video del usuario demostró que persisten cuadros de espera a 8px/1tick. En TEST412 el IRQ termina el buffer actual y no solicita el siguiente hasta una interrupción posterior. [TEST413](../test413-ecm-8px-pipeline/README.md) añade preparación anticipada después del commit y extiende la ruta diagonal sparse para las 16 celdas especiales reales del diseño. El código TEST412 permanece sin cambios.
