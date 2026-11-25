# TEST431 — Motor unificado de Map Scroll C64 Standard (8 px por paso)

**Estado:** integrado en la única página principal de `gh-pages`, **pendiente de PASS visual en VICE**. El JSON no se modifica.

## Cambio arquitectónico
- **Un solo generador** para Right/Left/Up/Down, Ping Pong cardinal en ambas direcciones y las cuatro diagonales.
- Usa el valor **`ticksPerStep`** de 1 a 255; un desplazamiento completo de 8 píxeles se compromete solo en el raster correspondiente.
- **Pantalla de caracteres:** dos buffers VIC $0400/$0800. La nueva pantalla oculta se prepara leyendo siempre la pantalla **actualmente visible**. No existen los deltas de dos cuadros atrasados que ocasionaban saltos al invertir o completar una vuelta.
- **Color RAM:** no se copian los 1.000 valores por interrupción. El exportador compara cada celda con la vecina en la dirección solicitada y genera **solo las escrituras necesarias**; los registros de punteros a filas cambian con la posición del mapa. Las escrituras se ejecutan durante la interrupción PAL del borde inferior ($D012=$FA), y luego se conmuta $D018 para mostrar la pantalla preparada.
- La actualización de Color RAM y el cambio de pantalla forman **una confirmación conjunta**. Si aún no hay buffer oculto preparado, no cambia la pantalla.
- Controles de memoria: charset a $3000, imagen original a $4000, colores originales a $4400, speedcode desde $4800, límite antes de I/O $D000; el ensamblador se valida antes de descargar.
- Identificador dentro del PRG: `RICO431`, para comprobar en caso de fallo qué ruta produjo el binario.

## Matriz de enrutamiento
`TEST431` solo asume proyectos **1 frame**, **40×25**, BANK1, **C64 Standard / Text Mode exportado como Standard**, fuente 8×8, sin SID, sin Group Animate, sin glifos animados, con Map Scroll **8px/tick**.

Direcciones soportadas en la misma arquitectura: `right`, `left`, `up`, `down`, `pingpong-right`, `pingpong-left`, `pingpong-up`, `pingpong-down`, `diag-up-left`, `diag-up-right`, `diag-down-left`, `diag-down-right` (también alias cardinal/diagonal si los hay).

Otros proyectos **siguen por sus exportadores anteriores**: ECM, Multicolor, Bitmap, proyectos multiframe, mapas grandes, BANK2, SID, Group Animate, scrolls de 1–7 px, Move / Move In. Los antiguos interceptores experimentales TEST427/428/429 se quitaron de la página principal para evitar conflicto, pero sus archivos permanecen en el repositorio.

## Validaciones realizadas (sin VICE real)
1. 155 posiciones seguidas para cada una de 12 direcciones; las 1.000 celdas y sus colores se compararon con el estado matemático original en cada paso: **12/12 PASS en la simulación**.
2. Control del código 6502 para las 12 variantes: etiquetas únicas, operandos soportados, referencias resueltas, ramas relativas dentro de ±127 bytes, código por debajo de $3000 y speedcode por debajo de $D000: **12/12 PASS estático**.
3. Con los colores reales del JSON de referencia `SCROLLS LENTOS Y BUGEADOS MAPA LENTO.json`: **248 cambios de color** horizontal wrap, **489** vertical, **525–555** diagonal, y **298 + 273** para ida/vuelta de Ping Pong Right. Los presupuestos conservadores estimados entran en el rango admitido.
4. Exportador simulado: selecciona TEST431 para Standard 40×25 8px, y no intercepta ECM, mapa de 52 columnas, animaciones multiframe, 1px ni efectos Move sin implementar.
5. No se modificó `SCROLLS LENTOS Y BUGEADOS MAPA LENTO.json`.

## Verificación pendiente en VICE
- Abrir https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/ y Ctrl+F5.
- Importar el **JSON original**, sin cambios, Export > PRG > Standard.
- Comprobar que `window.RICO_TEST431_UNIFIED.state.route` comienza por `TEST431`.
- Probar Right, Left, Up, Down, diagonales y Ping Pong al ritmo fijado por ticks, sin pérdida de glifos, colores o desfases arriba/abajo.
- Si existe un fallo, adjuntar el **PRG recién exportado** para validar la firma `RICO431` e inspeccionar el código 6510. La prueba interna no sustituye VICE real.

## Técnicas estudiadas
- Cadaver / Codebase64: https://codebase.c64.org/doku.php?id=base:rant4
- Cadaver framework multidireccional: https://github.com/cadaver/c64gameframework
- Raster y Color RAM: https://codebase64.net/doku.php?id=base:color_ram_double_buffer

## TEST432 — Corrección de exportación (2026-11-24)

**Síntoma confirmado por el usuario:** ventanas consecutivas de navegador con números como `152`, y exportación bloqueada en TEST431.

**Causa precisa:** `src/js/assembler/assembler.js`, rutina `opcodeLine`, contiene `alert(value)` dentro del reconocimiento de direccionamiento indexado indirecto literal `STA ($98),Y`; `$98` se convierte en el número decimal 152. El motor TEST431 generaba más de mil operandos de este tipo. No es un error en el JSON ni en VICE.

**Arreglo:** sustituir direcciones indirectas literales `($NN),Y` por aliases definidos en el propio programa `ZP431_NN=$NN`, usando `(ZP431_NN),Y`. El compilador real reconoce el alias como modo indirecto-Y y produce los **mismos bytes 6502**, sin los `alert()`. No se modifica el compilador global ni los otros modos.

**Prueba con el ensamblador verdadero** `Assembler` de `src/js/assembler/assembler.js`:

- 12/12 modos: Right/Left/Up/Down, Ping Pong cardinal, diagonales: `success=true`, **0 errores**, **0 alertas**, código por debajo de `$D000`.
- Comparación binaria con una escena Ping Pong: antigua sintaxis **903 alertas**, nueva sintaxis **0 alertas**, **0 diferencias entre bytes**, idénticas direcciones de carga y final.
- Exportación integral con `ToPRGAdv.prototype.createPRG` y el compilador real: **PRG de 44.737 bytes creado**, nombre `SCROLL_PRUEBA.prg`, encabezado BASIC de `SYS8192`, método de descarga invocado.
- Página principal reactivada con caché `test432-real-asm-symbolic-zp-no-popups-a1`. **La ejecución en VICE y la velocidad real siguen pendientes de PASS**, y no se alteró el JSON.
