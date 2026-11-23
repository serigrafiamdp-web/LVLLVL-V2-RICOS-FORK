# LVLLVL RICO — Matriz viva de modos de exportación desbloqueados

**Actualización:** 22/11/2026 (Argentina). **Fuente de verdad del ejecutable:** `gh-pages/index.html`. Esta matriz registra casos recuperados durante las pruebas de **restricciones artificiales, rutas de exportación incorrectas y combinaciones que antes fallaban**, sin inferir que todas las variantes de cada modo están resueltas.

## Estados que utilizamos

- **PASS usuario:** hubo confirmación de funcionamiento para un proyecto concreto; no equivale a cobertura total de esa función.
- **Integrado / sin PASS independiente:** existe el código o se verificó una construcción puntual, pero queda pendiente una ejecución comparable en VICE.
- **Pendiente:** la ruta podría descartar datos, fallar, o no tiene compositor para todos los efectos. No se debe etiquetar como desbloqueada.

## Casos documentados

| Test | Combinación / restricción que se trabajó | Resultado concreto | Alcance y reserva |
|---|---|---|---|
| **326** | Scroll horizontal: retirar techo de 96 columnas basado en una prueba anterior | Límite tratado según RAM; **245 / 102 columnas son máximos calculados por ruta**, no PASS universal | El ancho verificable depende del motor y de los buffers |
| **327–328** | Horizontal de **1 frame** con animación de carácter y fondos ECM en vez de degradar el PRG a texto estándar | **TEST328 PASS usuario** para MEGASOFT 100×25 Left 1 px/2 ticks; se registraron fondos 0/8/14 | No demuestra Group ni todas las combinaciones Individual/BANK2 |
| **363 / 354–355** | Diagonal multiframe y combinaciones Group+frames que algunos routers históricos impedían o sustituían | Rutas integradas y comprobaciones parciales | **No marcar PASS universal en VICE**; chequear efectos y glifos reales |
| **372** | Export C64 PRG nativo: opción **Extended/EBCM** ignorada por wrappers de Dual BANK | **PASS usuario en LILCHEB**, 26 frames, se respeta modo Extended | No certifica BANK2+EBCM en todas las rutas |
| **383** | Scroll cardinal Up/Down con un frame, evitando exportaciones congeladas | Exportador aislado conectado en portada | Estado VICE de cada proyecto pendiente en este registro |
| **397** | Vista de scroll con **41 columnas** rechazaba Window C64 exportable | Se crea Window virtual **40×25** manteniendo área de fuente y centrado | Componente usado en el PASS de NINE OK; no se declara PASS independiente de todas las direcciones |
| **398–401** | Primeras reparaciones de **11 frames + horizontal + cuatro fondos ECM** | Sin PASS; TEST401 además bloqueó erróneamente por falso SID | Versiones sustituidas; conservar como historia de diagnóstico |
| **402** | **11 frames**, diez estáticas y última con scroll horizontal, fondos **6/12/14/15**, editor C64 Standard convertido a ECM **solo al exportar** | **PASS del usuario (NINE OK)**; nombre del PRG `RICO_TEST402_ECM_11FRAMES.prg` | Screen 52×25, Window exportada 40×25, BANK1, hasta 64 glifos, sin SID en este caso. [Ficha técnica](../TEST/test402-ecm-no-false-sid/README.md) |
| **403** | **Export → PRG → Frames Ping Pong:** opción original ignorada por schedulers de multiframe RICO | **PASS comunicado por el usuario** para TEST403; pruebas JS/ASM anteriores también PASS | TEST205/206/402 horizontales y TEST355 Group-only compatibles en código. No se especificó qué combinación concreta aprobó; sin PASS separado por motor, SID o ECM. [Ficha técnica](../TEST/test403-export-prg-frames-pingpong/README.md) |
| **404** | Prefetch anticipado del scroll horizontal a 4–8 px/tick | **FAIL usuario:** no aceleró perceptiblemente a 8 px/tick y provocó fallo visual con 4 px/tick | No integrar; página aislada. Sustituido como hipótesis de optimización por TEST405. [Informe](../TEST/test404-horizontal-scroll-prefetch/README.md) |
| **405** | Scroll horizontal ECM multiframe: motor incremental en vez de copiar siempre 1.000 caracteres + color | **Ensamblado real PASS** con test sintético TEST402+403+405; **pendiente VICE** | Reproduce 48 posiciones de cámara en ambos sentidos por cálculo, conserva cuatro fondos ECM, funciona en una página experimental y deja TEST402/403 productivos sin cambios. [Ficha](../TEST/test405-incremental-horizontal-ecm/README.md) |
| **406** | Proyecto ECM original de 11 frames pasó a PRG de 9 frames luego de editar duraciones; router TEST402 exigía exactamente 11 | **Causa confirmada por binario (9 frames, $D011=$1B, sin $D022–$D024)**. TEST406 genera ECM con cantidad variable (2–32), 5 casos sintéticos ensamblados PASS y **PASS del usuario** en TEST406 (sin alcance universal) | Se preservan frames/ticks, 4 fondos, Ping Pong TEST403 y motor incremental TEST405 en ruta compatible; TEST402/403 de producción no cambian. [Ficha](../TEST/test406-flexible-ecm-framecount/README.md) |
| **407** | Habilitación del resto de Map Scroll ECM por familias de motor (TEST379/196/168) | **22 casos sintéticos compilaban, pero FAIL de conexión del usuario con Up/Down/diagonal en 52×25** con cuatro fondos ECM y sin modificaciones de los schedulers; **VICE pendiente** | 16 modos 40×25, 4 diagonales de 1 frame y 2 verticales de Screen 40×N. No cubre aún diagonales multiframe, Group Animate, SID, BANK2 ni todas las geometrías. [Ficha](../TEST/test407-ecm-map-scroll-family/README.md) |
| **408** | Map Scroll Up/Down o diagonal con Screen ancho + 11 frames salía silenciosamente del router ECM TEST407 | **Causa confirmada:** guards 40×25 / diagonal single-frame. **PRG ensamblado y descarga PASS** en 6 combinaciones de 52×25/11 frames; **usuario confirma movimiento en VICE pero lento y entrecortado**, sin PASS de rendimiento | Adapter proyecta solo la ventana 40-col a TEST379; diagonal multiframe usa TEST363 y conserva las 11 frames; se protege el horizontal TEST406 PASS. [Informe](../TEST/test408-ecm-router-real-projects/README.md) |
| **409** | Up/Down y diagonales TEST408 se mueven en VICE, pero lentos y entrecortados | **FAIL visual del usuario: PRG corrupto, optimizador desactivado y no aprobado** | Vertical: un escaneo de colores en lugar de dos y presupuesto limitado 192/IRQ; diagonal: desplazamiento de ambos buffers y solo 65 celdas de bordes, render completo al cambiar frame. [Ficha](../TEST/test409-ecm-incremental-map/README.md) |
| **410** | PRG aportado de 15.237 bytes y pantalla corrupta tras TEST409; el binario no contiene el motor incremental | **Causa parcial comprobada: salida procedente de ruta nativa genérica y no de TEST408/409.** Se bloquea la descarga incorrecta en 52×25 multiframe. **6 verificaciones reales de exportación y 6 pruebas de guard PASS; VICE pendiente** | Se revierte TEST409, se conserva TEST408 y se audita el origen del PRG antes de descargar. [Ficha](../TEST/test410-ecm-export-audit/README.md) |
| **411** | TEST410 exporta Up/Down/diagonales correctamente pero el usuario informa scroll lento comparado con TEST406 horizontal PASS | **24 exportaciones PRG reales y auditoría ECM PASS; 25 fases de Color RAM decodificadas PASS; 48.000 celdas de mapa/color diagonal equivalentes PASS. VICE pendiente** | Vertical genera cambios de color al exportar y elimina 2×1000 lecturas por salto; diagonal habilita renderer rápido ya existente TEST378 con padding de solo 39 caracteres por fila en la última frame. No se usan cambios corruptos de TEST409. [Informe](../TEST/test411-ecm-fast-vertical-colors/README.md) |
| **412** | TEST411 compila y reproduce Up/Down/diagonales, pero el usuario informa que el scroll continúa medio trabado | **24 exportaciones de pruebas ASM + auditoría ECM PASS; algoritmo de color sparse comprobado con 4.800.000 celdas. Fluidez y dibujo en VICE pendientes** | Para Up/Down elimina la copia indirecta de 1.000 caracteres por paso con código absoluto especializado 6502. Para diagonal sparse (<13 colores distintos del predominante) dibuja solo caracteres y actualiza viejas/nuevas posiciones especiales. Fallback seguro al TEST411. [Ficha](../TEST/test412-ecm-fast-coarse-vertical/README.md) |
| **413** | TEST412 dibuja correctamente y mejora el scroll, pero el video de VICE a 8 Pixels/Step muestra cuadros de espera; el motor anterior solicita el siguiente buffer otro IRQ después de presentarlo. El diseño real tiene 16 celdas de primer plano distinto (TEST412D admite hasta 12). | **24 exportaciones PRG ASM/auditoría ECM PASS, 12 casos 8 px con nuevo pipeline; 12 casos 4 px protegidos; patrón real 16 celdas equivalentes para 4,8 M posiciones de Color RAM. VICE pendiente** | Después de commit, programa en el mismo IRQ la preparación del siguiente bloque. No modifica los ticks ni el método de doble buffer. Extiende compositor diagonal sparse de 12 a 16 celdas, conservando el render completo en transiciones. [Informe](../TEST/test413-ecm-8px-pipeline/README.md) |
| **414** | El usuario necesita usar Screen 52×28, Window 40×28 y Scroll Area 48×28 para hacer coincidir su dibujo, pero TEST408 bloqueaba por exigir 25 filas | **PRG real de 38.916 bytes ensamblado con las 9 frames del JSON adjunto y los 4 fondos ECM 6,12,14,15. VICE pendiente.** | Ruta virtual 40×25 para VIC-II + mapa completo 48×28 y cámara vertical X fija, sin modificar el JSON original. Se preserva el aviso anterior para casos no cubiertos. [Ficha](../TEST/test414-ecm-map-52x28/README.md) |
| **418 (ruta estática TEST350)** | Animación **Text Mode de 24 frames fijas** con fondos por celda; PRG previo perdía fondos azules y barras grises de un sombrero | **PASS visual comunicado por el usuario (Rico y Brujo)**; 61 glifos físicos, 1.536.000 píxeles auditados sin diferencias, 24 transiciones pantalla/color reconstruidas | Enrutamiento automático a ECM cuando corresponde, reparación de slots de fondo duplicados, remapeo de glifos y variantes espejadas. **No** certifica scroll, SID, BANK2, Group o Character Animate. [Bugfixes y límites](TEST418_TEXTMODE_ECM_BUGFIXES_2026-11-22.md) |

## TEST403: Ping Pong del orden de frames del PRG

La UI original crea `args.entries` para el ciclo de ida y vuelta, pero los motores PRG nuevos TEST205/206/402 y TEST355 usan tablas y planificadores propios que no consumen ese patrón. **TEST403 conecta la inversión de dirección del índice de frame**, con el mismo mapa/color/duración y sin cambiar los motores existentes. Tras su publicación, el usuario informó **PASS de TEST403**. El entorno de ejecución y el proyecto exacto no se especificaron; **no equivale a un PASS individual por cada motor o configuración**. Los exportadores estáticos TEST350/352 usan deltas que dependen del sentido; no basta invertir un índice: deben generar cambios inversos antes de declararlos compatibles.

[Informe TEST403](../TEST/test403-export-prg-frames-pingpong/README.md) · [Checkpoint TEST403 PASS](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test403-export-prg-frames-pingpong-pass-2026-11-21).

## TEST402: qué se desbloqueó realmente

El problema no era un límite de la Commodore 64 a «10 frames + scroll» ni la necesidad de convertir destructivamente la imagen del editor: la ruta multiframe elegida preservaba el movimiento y la geometría, pero perdía los fondos por celda. TEST402 usa la ruta compacta **TEST206**, codifica `(slot_de_fondo << 6) | glifo`, activa **ECM** con `$D011=$5B` y carga los cuatro colores mediante `$D021–$D024`. Comprueba también los mapas empaquetados en el PRG final. Un valor residual en las opciones de música ya **no simula la presencia de un SID**.

Este PASS suma **una nueva combinación comprobada** a la matriz, pero no desbloquea automáticamente Group Animate, bancos múltiples, SID ni cualquier ECM multiframe.

## TEST418: Text Mode con fondos por celda exportado como ECM

El proyecto **Rico y Brujo** se previsualizaba correctamente en LVLLVL Text Mode, pero la ruta de exportación anterior no preservaba los fondos de cada celda en PRG. El motor estático de TEST350 exigía `c64ecm` y no reconocía que el JSON `textmode` necesitaba **codificación ECM** para representar esos colores. TEST418 reconoce esa situación (11+ frames, sin Map Scroll, fondos por celda no globales) y exporta en ECM **sin modificar el JSON**. También corrige la reutilización de slots duplicados de los registros $D021–$D024.

En la prueba del usuario se conservaron las **24 frames**, las barras grises, los fondos azules, los caracteres espejados y **61 glifos físicos** (límite: 64). El usuario confirmó **PASS, sin los errores visuales**. Es un PASS para esa combinación, no para otras rutas. [Informe de bugs, validaciones y límites](TEST418_TEXTMODE_ECM_BUGFIXES_2026-11-22.md).

## Riesgo de regresión abierto y regla de pruebas

La auditoría estática de TEST402 encontró un **posible conflicto de enrutamiento**: otro proyecto que comparta su forma exacta (52×25 / 11 frames / 10 estáticas + 1 horizontal), pero use **C64 Multicolor u otro modo diferente**, podría ser interceptado y rechazado en vez de usar su exportador anterior. **Caso hipotético reproducido con mocks, no fallo reportado por un usuario.**

Antes de editar el adaptador que pasó VICE:
1. Tomar como referencia [checkpoint TEST402 PASS](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test402-ecm-11frames-pass-2026-11-21), commit `7fc4faa`.
2. Probar proyecto objetivo NINE OK para verificar que no pierde colores, frames, scroll ni centrado.
3. Probar un proyecto con modo C64 Multicolor y la misma geometría, y uno de otro tamaño para verificar delegación correcta.
4. Repetir al menos una exportación de Group Animate, una de diagonal, una con EBCM nativo (LILCHEB), una de Single Frame, y, cuando sea pertinente, una con SID.
5. Distinguir **test JS / ASM generado / PRG generado / VICE PASS**. Registrar por separado cada resultado.

**No se verificó la matriz completa en VICE el 21/11.** Las pruebas de código confirman que la lógica de datos ECM de TEST401 no cambió en TEST402 y que siete rutas distintas delegaron en simulación; no garantizan la ausencia de regresiones en todas las rutas de producción.

## Documentación relacionada

- [Ficha TEST418 — Text Mode → ECM, PASS Rico y Brujo](TEST418_TEXTMODE_ECM_BUGFIXES_2026-11-22.md)
- [Ficha TEST402 — PASS NINE OK y riesgo conocido](../TEST/test402-ecm-no-false-sid/README.md)
- [Historial de pruebas](../TEST/README.md)
- [Auditoría de restricciones TEST330](AUDITORIA_MODOS_Y_EXPORT_TEST330_2026-11-05.md) (registro histórico)
- [Mapa de exportadores TEST331](MAPA_FEATURES_EXPORT_TEST331_2026-11-05.md) (registro histórico)
- [ECM horizontal TEST326–328](FEATURES_EXPORT_PRG_ECM_TEST326_328.md) (registro histórico)
