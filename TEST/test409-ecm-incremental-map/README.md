# TEST409 — Optimización ECM de Map Scroll Up/Down y diagonales

**ESTADO CRÍTICO: FAIL comunicado por el usuario.** La exportación se veía corrupta en VICE. **NO UTILIZAR EL MOTOR EXPERIMENTAL TEST409**: la página TEST409 ahora carga únicamente TEST408 más la auditoría TEST410, sin las optimizaciones ASM de TEST409.

**Ruta segura:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test410-ecm-export-audit/

**Archivo adjunto de la incidencia:** NINE SCROLL OK (2).prg, 15.237 bytes, Basic SYS 2080, contiene la inicialización ECM del exportador nativo genérico y **no** la firma del motor incremental que se pretendía comprobar. Una parte del fallo corresponde a **enrutamiento incorrecto del PRG real**; no se ha aislado con certeza la causa de esa delegación.

**Corrección:** [Informe TEST410](../test410-ecm-export-audit/README.md). Bloquea antes de descargar un PRG procedente del motor ECM incorrecto para el perfil de Screen 52×25 y múltiples frames.

---



**Estado:** código y PRG ensamblados sin errores; optimizaciones verificadas en escenas sintéticas; **rendimiento y resultado visual en VICE pendientes de la prueba del usuario**. Fecha: 21/11/2026 (Argentina).

**Editor experimental:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test409-ecm-incremental-map/

**Motivo:** el usuario confirmó que TEST408 ya mueve **Up, Down y diagonal** con ECM, pero el desplazamiento se ve **entrecortado y algo lento**. TEST408 queda registrado como movimiento funcional con rendimiento insuficiente; esto no constituye PASS de fluidez.

## Dos cuellos de botella distintos

**1. Vertical Up/Down del motor TEST379:** con múltiples frames, el motor reconstruye una lista de colores con **dos recorridos completos** de la pantalla 40×25 (prioriza primero glifos visibles y luego blancos). Después permite solo **40 escrituras a Color RAM por interrupción**. Si 1.000 celdas cambian de color, esas escrituras pueden exigir hasta 25 interrupciones de PAL antes del siguiente movimiento.

**TEST409 cardinal:** en la ruta ECM sin Group/Individual Animate ni SID, elimina exclusivamente la segunda pasada y las comprobaciones redundantes de visibilidad, pero conserva el formato original de los cambios `(offset,color)`. Aumenta el presupuesto limitado a **192 celdas por interrupción** (máximo unos 6 cuadros para 1.000 diferencias, en vez de 25). La lista sigue conservando *cada* cambio de Color RAM. No se modifica la rutina que calcula geometría, scroll, velocidad ni frames.

**2. Diagonal multiframe del motor TEST363/378:** la versión que usa TEST408 llama siempre a `render_to_dst` para **reconstruir 1.000 caracteres más la sombra de 1.000 colores** después de cada cruce de columna/fila.

**TEST409 diagonal:** sobre el motor C64 existente introduce una ruta incremental `shift409_start`:

- Desplaza la pantalla visible al segundo buffer usando exactamente el offset +41, +39, −39 o −41 según la dirección.
- Desplaza en el mismo sentido la única sombra de Color RAM `$0C00`, con orden de copia hacia adelante o atrás para evitar pisar datos.
- Lee del mapa únicamente la **columna expuesta de 25 celdas** y la **fila expuesta de 40 celdas**. El cruce de ambas es redundante pero idéntico.
- Respeta los índices de cámara y hace el módulo correcto para Scroll Area angosta o baja.
- Al cambiar de frame, `f342_switching` hace que vuelva al render completo, evitando aplicar un desplazamiento de un dibujo sobre otro.
- La rutina de comparación de colores y commit de TEST203 sigue siendo la misma; no se fuerzan cambios de paleta ni se saltean posiciones.

## Qué no cambia

- Los **11 frames** del proyecto, su contenido y sus Frame Durations.
- Valores de **Ticks/Step**, **Pixels/Step** y dirección.
- Cuatro fondos de **ECM/EBCM** y los colores de primer plano.
- El scheduler multiframe y la ruta diagonal del TEST408.
- El horizontal **TEST406 PASS**, la versión principal y los archivos originales.
- No se generan archivos de velocidades alternativos: el usuario usa sus proyectos habituales.

## Verificaciones antes de publicar

Con el **assembler original LVLLVL**, las seis rutas de Screen **52×25**, once frames (diez estáticas y la última con scroll), Scroll Area **48×25**, Rico Window **40×25 en X=6**, produjeron PRG:

| Modo | Resultado ASM | Optimización |
|---|---|---|
| Map Scroll Up | PASS | Un solo recorrido de Color RAM y máximo 192 cambios por IRQ |
| Map Scroll Down | PASS | Igual, sin cambiar el motor de movimiento |
| Diag Up-Left | PASS | Desplazamiento incremental + fila/columna |
| Diag Up-Right | PASS | Desplazamiento incremental + fila/columna |
| Diag Down-Left | PASS | Desplazamiento incremental + fila/columna |
| Diag Down-Right | PASS | Desplazamiento incremental + fila/columna |

También se inspeccionaron las referencias de branch relativas de la CPU 6502; **ninguna quedó fuera de −128..127**. La última rutina nueva quedó en torno a `$2812`, con margen antes del charset `$3000`.

Se comprobó por simulación del método incremental que el resultado coincide **celda por celda** con un render completo de carácter y color, en las cuatro diagonales y tamaños de mapa 48×25, 33×16, 52×31, 40×25 y otras geometrías, incluyendo envolvimiento circular. Esto **no reemplaza la ejecución real** del PRG en VICE.

### Qué se debe comprobar en VICE

Cargar el proyecto original en TEST409, **sin cambiar ticks ni píxeles**, exportar PRG y observar si Up, Down y una diagonal se sienten más fluidos respecto a TEST408. Confirmar además que no se pierde ningún fondo ECM, que no aparecen bordes deformados y que las transiciones entre frames siguen funcionando.

**Si hay tearing de Color RAM o pérdida de geometría, no integrar TEST409 en producción.** El código previo sigue disponible en [TEST408](../test408-ecm-router-real-projects/README.md).

**Checkpoint anterior aprobado:** [release/test406-flex-ecm-pass-2026-11-21](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test406-flex-ecm-pass-2026-11-21).
