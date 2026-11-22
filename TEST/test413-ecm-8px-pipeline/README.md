# TEST413 — Map Scroll ECM a 8 píxeles: preparación anticipada sin cuadros vacíos

**Estado:** prueba de ensamblado y comparación de datos **PASS**; **fluidez real en VICE pendiente**. Fecha: 22/11/2026 (Argentina).

**Editor:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test413-ecm-8px-pipeline/

**Versiones anteriores:** [TEST412](../test412-ecm-fast-coarse-vertical/README.md) (movimiento correcto pero lento para 8 píxeles), [TEST410](../test410-ecm-export-audit/README.md) (reproductor seguro previo), [TEST406 horizontal PASS](../test406-flexible-ecm-framecount/README.md). TEST409 sigue desactivado (FAIL visual).

## Qué se observó en el video del usuario

Archivo original **2026-11-22 00-24-33.mkv**, grabación de VICE **1920×1080, 50 cuadros/segundo, 8,96 s**. El motivo se desplaza correctamente, pero hay intercalaciones de cuadros con imagen repetida durante los tramos móviles. A 8 píxeles por paso y 1 tick, esto no responde al objetivo de fluidez del motor horizontal.

En el motor TEST379/412, al cruzar el límite de 8 píxeles:
1. Un IRQ solicita el siguiente buffer `prep_request=1`.
2. El bucle principal genera los nuevos 1.000 caracteres y deja `prep_ready=1`.
3. Otro IRQ recién hace `commit_prepared` y muestra la pantalla.
4. Solo **otro IRQ posterior** pide el siguiente buffer. Esa espera desaprovecha interrupciones incluso con copia 6502 acelerada.

En diagonal TEST378/412D ocurre el equivalente: `plan_step` solicita, el main renderiza y el IRQ presenta; para solicitar la siguiente posición se espera otro ciclo.

## TEST413 — Cadencia de una celda por IRQ PAL (objetivo)

**Archivo** `js/RICO_ECM_8PIX_PIPELINE_TEST413.js`.

Solo se activa con Screen **52×25**, modo **c64ecm**, entre **2 y 11 frames**, las primeras sin Map Scroll, última Up/Down o diagonal, BANK1, **exactamente 8 píxeles por paso y 1 tick por paso**, geometría compatible con TEST408.

### Up/Down

- Sobre la ruta rápida y cromáticamente correcta TEST411+412, sustituye el despacho del paso grueso por `fast413_coarse_irq`.
- Cuando el IRQ termina `commit_prepared`, **solicita inmediatamente `request_prepare` para el siguiente bloque**; el bucle principal lo genera entre dos IRQ, aprovechando el doble buffer.
- La primera vez solicita el buffer; después, si el main llega a tiempo, puede completar **un bloque de 8 píxeles por cada IRQ PAL de 50 Hz**.
- Cuando no está listo el nuevo buffer, espera de forma segura, sin saltarse pantallas ni corromper el contenido.
- Mantiene el contador de duración de frame, el contador de ticks, el número de frames, la tabla ECM y la rutina directa de copia vertical de TEST412.
- Para conservar los saltos relativos 6502 válidos al ampliar el planificador, se utilizan trampolines `JMP` en el scheduler de TEST379; no se cambia el significado de las condiciones de transición.

### Diagonales

- Tras presentar un buffer y actualizar Color RAM, antes de salir del IRQ llama a `fast413_diagonal_queue`; si la última frame sigue activa, no hay transición pendiente, Pixels/Step=8 y Ticks/Step=1, hace `jsr plan_step` inmediatamente para que el main prepare el siguiente buffer.
- Conserva el esquema de posiciones y colores C64 de TEST378 y el renderizador rápido de filas introducido en TEST411.
- El código **no** usa el desplazamiento de sombras/buffers que rompió TEST409.
- No encola un paso adicional si `f342_pending` indica un cambio de frame, evitando impedir la transición.

### Dato específico del proyecto real

El JSON original **NINE SCROLL OK.json** utiliza exactamente **16 celdas de primer plano en color 14** en la última frame, en columnas 10–11 y 34–35 y filas 20–23. TEST412D solo habilitaba su compositor directo para **1–12** celdas y por eso **el diseño quedaba fuera**.

**Archivo** `js/RICO_ECM_SPARSE_DIAGONAL_16_TEST413.js`: copia experimental de TEST412D con máximo de **16** celdas especiales (sin alterar la ruta TEST412). Para ese caso permite el render de caracteres por filas y la actualización de únicamente las posiciones antiguas/nuevas de color 14. Con 17 o más celdas vuelve al motor completo seguro de TEST411.

## Pruebas y límites

- **24 exportaciones ASM**: 9/11 frames × 4/8 píxeles × 6 direcciones (Up, Down y cuatro diagonales), con el assembler original de LVLLVL.
- **12 casos a 8 píxeles / 1 tick** activaron el pipeline TEST413. **12 casos a 4 píxeles** no fueron interceptados y conservaron la ruta anterior.
- Las 24 exportaciones conservaron la auditoría de TEST410: exactamente una descarga de la ruta ECM, sin desbordamientos relativos de salto 6502.
- Con **8 píxeles / 2 ticks**, no se activa el pipeline, se preserva el comportamiento anterior.
- En mapas de color de primer plano denso (más de 16 acentos, o mayor complejidad para vertical), el TEST413 no altera la salida anterior.
- Para el patrón **idéntico a las 16 posiciones del proyecto original**, se comprobaron **1.200 posiciones de cámara × cuatro diagonales × 1.000 celdas = 4.800.000 comparaciones** de Color RAM: el mapa resultante coincide.
- **No se realizó ejecución del PRG final TEST413 en VICE desde este entorno.** El objetivo de **8 px/IRQ (50 avances por segundo en PAL)** depende de que el trabajo de renderización esté listo antes del siguiente IRQ. Por ahora es objetivo del planificador, no rendimiento empírico certificado.

## Prueba pendiente del usuario

En TEST413 cargar el mismo diseño, **mantener 8 Pixels/Step y 1 Ticks/Step**, exportar a PRG y probar en VICE **Up**, **Down**, y una diagonal. Confirmar que los desplazamientos de 8 píxeles no sigan alternando con pausas, que los cuatro fondos ECM estén intactos y que el dibujo no pierda filas ni columnas.

Si TEST413 presenta cualquier deformación, debe quedar como FAIL y regresar a TEST412 o TEST410. **No incorporar TEST413 al editor principal sin PASS del usuario.**

**Checkpoint previo aprobado, sin modificaciones:** https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test406-flex-ecm-pass-2026-11-21.
