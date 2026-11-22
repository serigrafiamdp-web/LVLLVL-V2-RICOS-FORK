# TEST402 — Horizontal multiframe + 4 fondos ECM (PASS del usuario)

**Fecha del PASS comunicado:** 21/11/2026 (Argentina). **Rama de producción:** `gh-pages`. **Estado:** PASS del usuario para el caso **NINE OK**, no certificación universal de todas las combinaciones.

## Por qué se investigó

Esta prueba forma parte de la auditoría para **desbloquear modos de exportación impedidos por restricciones históricas o selección incorrecta del motor**, no de una campaña para eliminar las restricciones reales de la C64.

El proyecto **NINE OK** se veía bien en el editor, pero exportaba un PRG con apenas negro y azul: el motor horizontal multiframe clásico conservaba mapa y movimiento, pero no preservaba los cuatro **colores de fondo por celda** que el editor mantenía en modo C64 Standard. En texto estándar, el VIC-II solo emplea un color de fondo global. El modo **Extended Background Color Mode (ECM/EBCM)** permite elegir entre `$D021–$D024` con los bits 6–7 de cada código de pantalla, a cambio del límite físico de 64 caracteres distintos.

## Caso concreto aprobado

| Atributo | Valor del caso NINE OK |
|---|---|
| Proyecto | **NINE OK.json**, archivo de prueba privado (no se sube al repositorio) |
| Screen del editor | **52×25** |
| Frames | **11**: primeras 10 estáticas; última con Map Scroll horizontal Left/Right según configuración |
| Window | **40×25 en el PRG**; vista de 41×25 admitida por TEST397, manteniendo el centrado |
| Fondos usados | Índices C64 **6, 12, 14 y 15** |
| Entrada | C64 Standard / representación compatible ECM |
| Vídeo del PRG | ECM: `$D011=$5B`, fondos `$D021–$D024` |
| Charset | BANK 1; glifos físicos 0–63 compatibles |
| SID | **No hay SID** en este caso |
| Resultado | **TEST402 PASS comunicado por el usuario** tras corregir el falso aviso de SID |
| Salida de control | `RICO_TEST402_ECM_11FRAMES.prg` |

La confirmación de PASS corresponde al **caso del usuario**; no se ha ejecutado una matriz completa de exportaciones en VICE desde esta documentación.

## Evolución del diagnóstico

| Test | Resultado / lección |
|---|---|
| **TEST397** | Normaliza solamente la Window de 41 columnas para el exportador C64 de 40 columnas, conservando el proyecto y su centrado |
| **TEST398–399** | Adaptadores ECM iniciales; no solucionaron el PRG monocromático del caso |
| **TEST400** | Ruta directa TEST206; verificaba instrucciones VIC-II y paleta, pero no la integridad de todos los bytes de los mapas empaquetados; sin PASS |
| **TEST401** | Añade auditoría de las 11 frames empaquetadas y repone `$D022–$D024` en los commits de frame; detectó incorrectamente un SID ausente y bloqueó la exportación |
| **TEST402** | Solo corrige esa detección: requiere contenido de cabecera **PSID/RSID** real en los datos provistos, no un valor residual del selector de música. **PASS del usuario** |

TEST402 no convierte permanentemente el JSON ni altera sus tiles, posiciones, frames o tiempos: transforma los datos **temporales de exportación** antes de empaquetar, comprueba que esos datos están en el PRG montado y, si hay inconsistencia, cancela la descarga con un error.

La corrección no debe interpretarse como «ECM multiframe desbloqueado en general». Un mapa distinto podría requerir otro asignador de glifos, más RAM, BANK 2, diferentes áreas, animación individual o Group Animate, o SID integrado.

## Implementación activa y recuperación

- Código: [`RICO_ECM_NO_FALSE_SID_TEST402.js`](js/RICO_ECM_NO_FALSE_SID_TEST402.js).
- La portada carga **TEST402** cerca del final de `gh-pages/index.html` (después de TEST397); TEST398–401 permanecen archivados y desactivados.
- **Checkpoint de código aprobado:** [`release/test402-ecm-11frames-pass-2026-11-21`](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test402-ecm-11frames-pass-2026-11-21), anclado al commit `7fc4faaec1be08b96d2d72d1ff3638eab0164ebb`.
- [Matriz viva de modos recuperados](../../docs/MODOS_EXPORTACION_DESBLOQUEADOS.md).

## Auditoría de regresión de 21/11 (estática, sin VICE)

**Comprobaciones efectuadas sobre el código `gh-pages`:**

- El núcleo de `frameBg`, `effectiveBG`, identificación de frames, planificación ECM, codificación, parche ASM, auditoría del PRG y ensamblado no cambió entre TEST401 y TEST402 (más allá de referencias al número de TEST).
- Solo TEST402 está cargado como el adaptador final de esta familia en `index.html`.
- **7 escenarios simulados** de tamaños, cantidades de frames o direcciones diferentes se delegaron al exportador anterior.
- **5 escenarios simulados** de música (sin SID, selector residual, objeto vacío, PSID y RSID) dieron el resultado esperado.
- Un parche ASM sintético conservó `$D011=$5B` y los tres registros de fondo adicionales.
- Los workflows GitHub Pages del commit `7fc4faa` finalizaron correctamente.

**Riesgo pendiente identificado:** un **otro** proyecto de **52×25**, **11 frames**, primeras diez estáticas y última horizontal, pero en un modo que no sea C64 Standard/ECM, actualmente puede ser rechazado por la guarda «UNSUPPORTED VIDEO MODE» de TEST402, en lugar de delegar al motor histórico. En los mocks ocurrió con C64 Multicolor. No hay caso de usuario afectado confirmado, pero es una posible regresión de enrutamiento: **no declarar todo el exportador libre de regresiones**. Corregir solo en un futuro test aislado, después de resguardar TEST402 PASS.

**Pendiente de validar con PRGs propios y VICE:** ECM 11 frames con otras dimensiones, Side BANK2, Group Animate/Individual Animate, SID real, más de cuatro fondos, más de 64 caracteres físicos, modos multicolor/bitmap y cambios de cámara con diferentes Scroll Area. No convertir este PASS en soporte supuesto para esos escenarios.

## Política de conservación

No cambiar los motores TEST186/205/206, ni los JSON de usuarios, para «arreglar» una exportación sin un caso reproducible. Antes de publicar una nueva ruta, comparar el comportamiento de delegación con el checkpoint y ejecutar el PRG en VICE para los modos afectados. Si una combinación no está implementada, informar el límite real en vez de exportar silenciosamente una animación o color incorrectos.
