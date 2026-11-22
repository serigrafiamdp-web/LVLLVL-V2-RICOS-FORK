# TEST407 — ECM/EBCM para otros Map Scroll (experimento aislado)

**Estado:** **FAIL de conexión reportado por el usuario** para sus proyectos Up/Down/diagonal: TEST407 generaba cero descargas y cero alertas. Compilar escenas sintéticas 40×25 no verificaba el routing de Screen 52×25/11 frames. **Corregido en TEST408**; VICE de TEST408 pendiente. 21/11/2026 (Argentina).

**Editor experimental:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test407-ecm-map-scroll-family/

**Editor estable:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/ — no carga ninguno de los tres scripts TEST407.

## Punto de partida y checkpoint

El usuario informó **PASS de TEST406**, que corrige la pérdida de ECM al cambiar la duración o cantidad de frames en el proyecto horizontal. Se creó el checkpoint inmutable:

[release/test406-flex-ecm-pass-2026-11-21](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test406-flex-ecm-pass-2026-11-21)

No se editaron TEST402, TEST403, TEST405 ni TEST406. Esta etapa agrega adaptadores sobre los motores que ya existían en producción.

## Rutas ECM activadas en TEST407

| Motor | Tipos de Map Scroll añadidos en ECM | Dimensiones y frames en esta prueba | Código nuevo |
|---|---|---|---|
| TEST379 (motor de Screen nativo) | Up, Down, Left, Right; Ping Pong Up/Down/Left/Right; Move Up/Down/Left/Right; Move In Up/Down/Left/Right | **Screen 40×25**, **1–32 frames** si caben en RAM | `RICO_ECM_MAP_SCROLL_FAMILY_TEST407.js` |
| TEST196/242 (diagonal optimizado) | Diag Up-Left, Up-Right, Down-Left, Down-Right | **1 frame**, Window 40×25 dentro de Scroll Area de hasta 255×255 sujeta al límite del motor; sin packed-large | `RICO_ECM_DIAGONAL_TEST407.js` |
| TEST168 (mapa vertical grande) | Up, Down | **Screen 40×N**, altura mayor a 25 y hasta el límite real del motor | `RICO_ECM_VERTICAL_LARGE_TEST407.js` |

Los horizontales anchos y multiframe compatibles permanecen bajo las rutas TEST328/402/405/406 previamente comprobadas, sin modificación.

### Qué se conserva

- **Map Scroll Pixels/Step, Ticks/Step**, dirección y tipo de movimiento de la ruta original; el adaptador NO modifica el scheduler.
- **Frame Duration** por frame en TEST379, junto con el orden elegido por el exportador original. El **Ping Pong de mapa** no es el Ping Pong de orden de frames TEST403.
- Caracteres y dibujo fuente sin modificar el JSON: empaquetado físico a hasta **64 glifos C64 ECM**, con duplicación de los patrones en los cuatro cuartos cuando el compositor CPU consulta el código completo.
- Los colores de primer plano se entregan al pipeline Color RAM original; los **cuatro fondos por celda** se expresan con bits altos del screen code.
- Carga de **$D021–$D024** y bit ECM en **$D011**, manteniendo el desplazamiento fino de 0–7 píxeles.

### Restricciones deliberadas

Para evitar una exportación engañosa, en estas rutas nuevas se bloquean explícitamente los casos todavía sin compositor ECM combinado:

- **SID**, **BANK2**, **Group Animate** y animación individual activa.
- Más de **4 fondos C64 efectivos** o más de **64 dibujos físicos** tras fusionar solo patrones idénticos.
- Diagonal multiframe, diagonal 120×120 con mapa empaquetado, vertical multiframe sobre Screen alto, vertical con Screen de más de 40 columnas y geometrías fuera de cada motor.
- No se reemplazan el exportador original de Extended Color con Dual BANK, los modos bitmap ni los módulos de TEST402/406.

No se prometen todas las combinaciones posibles con ECM. Los casos no coincidentes se delegan al motor anterior, pero **los incompatibles expresamente reconocidos dentro de las rutas nuevas no se convierten silenciosamente a monocromo**.

## Verificaciones realizadas

Con el ensamblador `src/js/assembler/assembler.js` y los motores reales del repositorio, mediante escenas sintéticas **solo en memoria** (no archivos del usuario):

1. Las **16 variantes TEST379** (4 cardinales, 4 Map Ping Pong, 4 Move, 4 Move In) ensamblaron sin error para un Screen 40×25 con cuatro fondos.
2. Casos TEST379 de **2 y 4 frames**, incluido `pingpong-up` y mezcla con Move/Move In, produjeron PRG y tablas VIC `d011_base_table` con el bit $40 activado.
3. Una escena nativa de pantalla **c64ecm** de dos frames también exportó con los cuatro registros de fondo.
4. Las **4 diagonales** generaron PRG y la instrucción `ORA #$50 / STA $D011` que permite ECM durante el scroll fino.
5. **Up y Down de 40×35** generaron PRG con el ensamblador real y `ORA #$58 / STA $D011`, conservando el motor vertical.
6. Las pruebas no alteraron velocidades ni generaron archivos con variantes para el usuario.

Estas pruebas **NO** incluyen ejecución en VICE; falta confirmar color, desplazamiento y carga en proyectos reales. Tampoco acreditan compatibilidad con combinaciones adicionales o con cada posición de Scroll Area.

## Prueba pendiente del usuario

Abrir [TEST407](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test407-ecm-map-scroll-family/), cargar el proyecto que quieras comprobar y exportar a PRG con el movimiento configurado, **sin cambiar ticks ni generar archivos especiales para las pruebas**.

Revisar en VICE que conserva los cuatro fondos ECM, que Pixels/Step y Ticks/Step se notan según lo elegido y que el movimiento corresponde a la dirección. Dar PASS o describir la anomalía, indicando qué Map Scroll estaba seleccionado.

Los motores **TEST406 PASS** y los demás anteriores quedan resguardados en la rama de checkpoint indicada arriba.

## Corrección posterior TEST408

El usuario informó **no descarga y no cartel** para Up, Down y diagonal en TEST407. Se verificó que el router 40×25 y el adaptador diagonal de una frame no coincidían con el Screen 52×25/11 frames. La página TEST407 ahora también carga el adaptador [TEST408](../test408-ecm-router-real-projects/README.md). No se consideran PASS las direcciones originales hasta que el usuario las confirme en VICE.
