# TEST418 — Text Mode → ECM, conservación de fondos y glifos (PASS)

**Fecha:** 22/11/2026 (Argentina) · **Estado:** **PASS informado por el usuario** para la animación **Rico y Brujo**, 24 frames fijas. No equivale a validación universal de todos los modos y combinaciones.

**Motor activo:** [`RICO_ECM_SAFE_ROUTER_TEST350.js`](../TEST/test350-ecm-safe-router/js/RICO_ECM_SAFE_ROUTER_TEST350.js), cargado en [`gh-pages/index.html`](../index.html). Los nombres TEST412–418 de esta secuencia designan revisiones de la ruta **estática multiframe** dentro de TEST350; no sustituyen las carpetas históricas TEST412–414 de *Map Scroll*, cuyos registros se conservan por separado.

## Problema reproducido

El editor previsualizaba correctamente las frames de **Rico y Brujo**, pero algunos PRG mostraban, sobre todo en frames tempranas:

- Tres celdas del personaje izquierdo con **fondo negro en vez de azul**.
- Dos caracteres de barras horizontales en el sombrero derecho incorrectos o invisibles, donde debían conservarse las **barras grises sobre negro**.
- Variantes de caracteres y fondos que se veían bien en frames posteriores, pero no al inicio.

El usuario volvió a guardar el proyecto como **Text Mode** y la vista previa del editor dejó de mostrar esas anomalías, mientras que el exportador anterior continuaba perdiendo colores.

## Causas identificadas y correcciones del motor

1. **Enrutamiento de modo insuficiente (corrección final TEST418):** la ruta ECM estática seleccionaba solo `c64ecm`. Un proyecto `textmode` con **fondos diferentes por celda** pasaba por una ruta de texto estándar que no podía representar esos fondos. TEST418 detecta esta combinación en proyectos estáticos largos y la **codifica a ECM solo al exportar**, sin convertir ni alterar el JSON.
2. **Registros de fondo ECM duplicados (TEST418):** la reutilización de `$D021–$D024` podía conservar el mismo color en varios slots y bloquear un color necesario aunque hubiera como máximo cuatro fondos *visibles*. Se permite sustituir entradas redundantes de la paleta anterior y se conserva la asignación correcta `(slot << 6) | glifo`.
3. **Índices LVLLVL frente a caracteres físicos (TEST414):** un índice de tileset superior a 63 no es automáticamente un glifo ECM inválido. El motor reúne los dibujos utilizados y los remapea por bitmap a **64 posiciones físicas**; formas idénticas pueden compartir posición, sin perder la identidad visual.
4. **Direcciones de saltos entre frames (TEST415–416):** se generan tablas de punteros con **direcciones absolutas calculadas** y se fuerza el opcode 6502 de salto indirecto `JMP ($0008)`, evitando referencias no resueltas y un salto incorrecto a `$0000`.
5. **Glifos transformados por celda (TEST417):** `fh` y `fv` de LVLLVL se materializan en **variantes físicas solo si hacen falta**. La validación de píxeles compara la orientación transformada con los datos que exporta el motor.

**Regla aplicada:** no eliminar barras, ojos, piezas del dibujo o fondos para hacer caber el proyecto. Aprovechar únicamente la deduplicación de bitmaps y los colores que realmente no se ven detrás de caracteres sólidos o vacíos. El JSON de trabajo del usuario **no se publica en el repositorio**.

## Alcance y evidencias

| Comprobación | Resultado |
|---|---|
| Proyecto de referencia | **Rico y Brujo**, 24 frames, Text Mode con fondos por celda |
| Charset después del remapeo | **61 glifos físicos** incluidos los espejados; máximo ECM = 64 |
| Equivalencia simulada de píxeles | **1.536.000 píxeles auditados**, sin diferencias detectadas |
| Transiciones de pantalla / Color RAM | **24 de 24 reconstruidas**, sin diferencias de datos |
| Prueba visual | **PASS del usuario**: “Pass no veo los errores” |
| Alcance del PASS | Esta animación estática, no una matriz completa de modos PRG |

Las verificaciones de código y datos son distintas de una prueba de ejecución general en VICE. El usuario confirmó visualmente el arreglo para su proyecto, no para cualquier combinación de funciones.

## TEST419 — Fondo ECM recuperable mediante glifo inverso (22/11/2026)

Una revisión posterior con **24 frames de un nuevo JSON del mismo diseño** encontró más de cuatro códigos de fondo en las frames **22 (6 fondos)** y **24 (5 fondos)**. No se trataba de colores ocultos: el límite de registros ECM era real, pero las celdas se podían representar sin pérdida utilizando un glifo inverso del mismo charset.

**Corrección generalizada en el motor TEST350 (TEST419):** cuando una frame supera cuatro fondos visibles, se examinan combinaciones de cuatro registros que contengan el fondo global. Para celdas cuyo fondo no cabe se busca un **glifo inverso exacto previamente asignado**; si el color de primer plano original cabe como nuevo fondo, se invierte el bitmap y se **intercambian primer plano y fondo**. Solo se acepta un plan que conserve **cada píxel y sus índices de color** según la auditoría del exportador. Si no existe una representación sin pérdidas se mantiene un error explícito, sin borrar colores.

**Pruebas de código antes de publicar:** el JSON nuevo exigió inversiones en 4 celdas de la frame 22 y 28 celdas de la frame 24 dentro del viewport **40×25**. Ambas quedaron con registros de fondo **6, 0, 2 y 14**; se reutilizó el tile inverso existente (11/26), **62 glifos físicos** totales, sin superar 64. El JSON anterior de cinco fondos y el caso TEST418 original también pasaron el compositor y ensamblador de ASM. El archivo del usuario no se alteró. **VICE de TEST419 aún pendiente de confirmación del usuario.**

**Nota:** esta solución no significa que la C64 acepte seis fondos simultáneos: aprovecha que el VIC-II permite un color de **primer plano individual por celda**, siempre que exista una forma inversa compatible. Tampoco genera nuevas formas ni modifica las originales si falta espacio.

## Selección de la ruta TEST418

- **EBCM nativo:** se conserva el enrutamiento estático ya existente para frames compatibles.
- **Text Mode:** se activa la ruta ECM solamente para proyectos **estáticos de 11 o más frames**, con Screen de al menos **40×25** y **fondos por celda distintos del fondo global** detectados en la ventana visible.
- **Map Scroll:** la nueva ruta no interviene si hay desplazamiento activo; se delega al motor especializado.
- **Límites de esta ruta:** máximo de **64 dibujos físicos únicos** contando variantes espejadas; hasta cuatro fondos visibles por frame; **BANK 1**, sin Group Animate, Character Animate, rotación de celda ni SID en el compositor de frames fijas. Las combinaciones no cubiertas deben usar su motor correspondiente o producir una advertencia explícita.

## Cómo reproducir el PASS y cómo evitar regresiones

1. Abrir [LVLLVL RICO](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/?v=418b) y recargar sin caché.
2. Importar un **JSON propio** con Text Mode, fondos por celda, 24 frames fijas y una ventana exportable 40×25.
3. Exportar PRG; la ruta nativa genera un archivo terminado en `_ECM418.prg`.
4. Revisar en **VICE** fondos azules, barras horizontales grises sobre negro, primeras y últimas frames, y el retorno a la frame inicial.
5. Regresar al editor y verificar que el JSON, sus tiles y los colores no cambiaron.
6. Probar además un Text Mode **sin** fondos independientes, otra geometría, ECM nativo, Map Scroll, Group, BANK2 y SID para confirmar que **no se interceptan rutas incompatibles**. Esas pruebas de regresión adicionales quedan pendientes y no deben marcarse PASS sin resultados.

**Referencia de estado:** [Matriz de modos](MODOS_EXPORTACION_DESBLOQUEADOS.md) · [Features](FEATURES_RICO_2026-11-17.md) · [Historial TEST](../TEST/README.md).
