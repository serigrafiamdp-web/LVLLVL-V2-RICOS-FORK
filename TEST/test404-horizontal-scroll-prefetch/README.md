# TEST404 — Scroll horizontal multiframe: pre-render anticipado (experimental)

**Estado:** **FAIL del usuario**: 8 px/tick no aceleró perceptiblemente y 4 px/tick produjo una imagen defectuosa. **No integrar en producción**. **Fecha:** 21/11/2026 (Argentina).

**Página de pruebas (NO es la portada de producción):** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test404-horizontal-scroll-prefetch/

## Observación del usuario

El scroll horizontal no aparenta saltar fotogramas, pero entre **1 y 8 Pixels/Step** percibe menos aceleración de la esperada en el PRG exportado.

La opción Pixels/Step se conserva en las tablas del motor TEST205/206: `frame205_pixels` → `speed205` → suma/resta en `irq_tick_fire`. Sin embargo, al pasar un límite de 8 píxeles, se necesita preparar otra pantalla de 40×25 caracteres con información de colores. El motor usa `prep_request`/`prep_ready`, de forma que los cambios de columna pueden esperar el renderizado de la pantalla oculta. Esta arquitectura puede **limitar la aceleración efectiva** a velocidades altas.

**Caso NINE OK original:** 11 frames; las primeras diez son estáticas, duración 12 ticks cada una. La undécima tiene Map Scroll **Right**, `pixelsPerStep=4`, `ticksPerStep=1` y **duración 12 ticks**. A 50 Hz, esa animación tiene apenas 0,24 segundos antes de volver a las otras diez frames; sin ampliar su duración es difícil comparar 1 y 8 px/tick observando el ciclo completo.

## Cambio propuesto

TEST404 prueba un pre-render del **siguiente desplazamiento de una columna** en el bucle principal, mientras la pantalla actual sigue visible; cuando la IRQ alcanza el límite de carácter, reutiliza el buffer anticipado y su lista de cambios de colores, en lugar de esperar a iniciar el trabajo.

- No cambia la fórmula de Pixels/Step ni altera el ritmo elegido por el usuario.
- No modifica el archivo JSON ni reordena frames.
- Preserva los registros de color ECM, el frame scheduler TEST403 de Ping Pong y el sistema de doble buffer existente.
- Solo se activa en **motor horizontal multiframe TEST205/206**, sin música, con un único sentido horizontal entre las frames móviles y al menos una frame con `pixelsPerStep>=4`. Requiere la versión inerte del Group scheduler.
- Rutas de Group Animate activo, SID, diagonal, estáticos de deltas y single-frame **no se parchean**.
- Conserva el cálculo por frame de `area_width205`, `direction205` y `camera_x`, incluso cuando las primeras frames son estáticas y la última mueve un mapa de distinto ancho.
- Añade `prefetch_ready404` y un byte para preservar la cámara; invalida la preparación anticipada cuando cambia una frame.

**Precaución:** esto sigue utilizando el mismo renderizado completo de 40×25 más preparación de colores. Se puede reducir el tiempo de espera **después** de un cruce de columna, pero no eliminar el coste total ni garantizar 8× velocidad. Como el trabajo anticipado usa `main_busy`, debe comprobarse en VICE que el resultado sea mejor y no afecte al ritmo de IRQ; la mejora no puede darse por demostrada con pruebas de JavaScript.

## Comprobaciones de código ejecutadas (sin VICE)

- La rutina fue añadida como archivo nuevo; no se modificaron los motores TEST186, TEST205, TEST206, TEST402 o TEST403.
- Los ensambladores ASM **reales** creados por las funciones `TEST205.build` y `TEST206.build` con 11 frames sintéticas aceptaron los anclajes exactos del parche.
- La combinación **TEST403 Ping Pong + TEST404 prefetch** conservó ambas modificaciones en la fuente.
- Un exportador de deltas estáticos diferente no fue interceptado.
- Las configuraciones con SID, ancho 40 sin scroll grande, o menos de 4 px/tick son delegadas sin cambios.
- El nuevo bloque de fuente ocupa aproximadamente **124 bytes de instrucciones y datos 6502 adicionales** según estimación estática; hay margen aproximado de 1,9 KiB antes de la zona `$3000` en el ejemplo sintetizado. **No se hizo ensamblado ACME ni prueba de VICE**.

## Prueba A/B sin publicar datos privados

Usar la **misma copia** de NINE OK en el editor y comparar primero:

1. `1 px/tick`, `Ticks/Step=1`, duración de la última frame **120 ticks**.
2. `8 px/tick`, `Ticks/Step=1`, misma duración de **120 ticks**.

Para aislar el efecto de TEST404, **exportar el archivo de 8 px/tick tanto en la portada normal como en la página experimental**. Comparar ambos PRG en VICE con los mismos ajustes, observando velocidad real, uniformidad del scroll, color ECM 6/12/14/15, timing de frames y efecto Ping Pong. Si la versión experimental es peor o no mejora, no integrarla en producción.

Los JSON de prueba son copias locales creadas para descargar en la conversación y **no se almacenan en GitHub**.

## Estado de publicación y recuperación

- [Portada productiva con TEST403 PASS](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/): **sin cambios**, no carga TEST404.
- [Página experimental TEST404](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test404-horizontal-scroll-prefetch/): clona el `index.html` de producción, con `<base href="../../">`, y carga el nuevo módulo después de TEST403.
- [Checkpoint TEST403 PASS](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test403-export-prg-frames-pingpong-pass-2026-11-21), no sobrescrito.

**Estado final:** pendiente de que el usuario compare PRG exportados realmente en VICE. No se modifica el motor principal hasta un PASS con mejora perceptible.
