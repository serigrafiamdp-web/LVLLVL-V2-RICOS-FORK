# TEST426 — Restaurar scroll cardinal con Color RAM directa

**Estado:** implementado en la única página de producción (gh-pages), **pendiente PASS en VICE**.

## Diagnóstico
El motor `TEST379` almacenaba para casi todos los scrolls de imagen una pantalla de caracteres y otra de color. Tras cada transición, recorría 1000 celdas para construir una cola de cambios de Color RAM y aplicaba solamente **40 cambios por IRQ**; con artwork de numerosos colores, esta espera daba lugar a saltos y pausas. La ruta rápida original estaba limitada a 1 px/tick y a un caso especial de 33x25/8px/tick.

## Solución incorporada
- Utiliza la rutina preexistente `copy_color_front_to_ram`, sin reconstrucción de diferencias ni límite de 40 escrituras por IRQ, para escenas estándar de una sola frame, BANK 1, 40x25, sin SID, sin Group ni animaciones de caracteres.
- Al confirmar el buffer: `swap_screen_ptrs` → `copy_color_front_to_ram` → `update_d018`; la nueva pantalla de caracteres aparece cuando ya se copiaron los colores.
- Se aplica a 2–8 px por paso en las **16 variantes cardinales**: Up/Down/Left/Right, Ping Pong, Move Out, Move In.
- Mantiene los fondos, colores, charset, duración, dirección y el modo original; no modifica el JSON.
- **NO modifica** las rutas ECM/EBCM, multicolor, bitmap, multiframe, SID, dos bancos, Group o animaciones individuales. Mantiene la ruta anterior optimizada para 1px/tick.
- Se retiró la anterior página A/B de TEST424; solo está la página principal.

## Prueba estática
- La generación del ensamblador se comprobó para las 16 direcciones y efectos, todos seleccionaron la ruta directa.
- Los controles negativos ECM, BANK2, SID, modo multicolor, multiframe, 1px/tick y mapas anchos siguen por el camino anterior.
- Se comprobó la sintaxis JavaScript, la modificación está incluida en `gh-pages` y el caché de la página principal fue actualizado.

## Prueba pendiente
Importar `SCROLLS LENTOS Y BUGEADOS MAPA LENTO.json` en https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/, exportar PRG standard, ejecutar en VICE PAL y confirmar:
1. El mapa y sus colores no cambian respecto del original.
2. Ping Pong Right 8px/1T desplaza y cambia de sentido sin pausas indebidas.
3. Probar Right/Left/Up/Down de 8px/1T y un efecto Move para comparar fluidez.
4. Verificar que una exportación ECM ya aprobada se mantenga intacta.

**No marcar PASS hasta comprobarlo en VICE.**
