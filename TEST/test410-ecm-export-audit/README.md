# TEST410 — Recuperación segura tras TEST409 FAIL

**Estado: exportación y ruta verificadas; VICE pendiente.** Fecha: 21/11/2026 (Argentina).

**Editor TEST410 protegido:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test410-ecm-export-audit/

## Problema reproducido

El usuario informó que **TEST409 exporta, pero en VICE la pantalla se ve completamente corrupta**, y adjuntó `NINE SCROLL OK (2).prg`.

Análisis directo del archivo aportado:
- **15.237 bytes**, con encabezado PRG BASIC SYS 2080, dirección de carga **$0801** y último byte **$4383**.
- Código en torno a **$085F** que lee `$D011`, aplica `ORA #$40` y escribe `$D011`: activación ECM por la ruta nativa genérica.
- Código posterior que limpia el bit 7 de `$D011`; fondo adicional `$D022–$D024` configurado, pero **no incluye el nuevo compositor incremental de TEST409**.
- Los PRG del compositor ECM TEST408/409 para el perfil simulado Screen 52×25 / 11 frames medían **36.337 bytes (vertical)** y **38.916 bytes (diagonal)** y utilizaban rutinas y tablas distintas.
- Por lo tanto, el PRG aportado **no siguió la ruta 6502 que optimizamos y comprobamos por ensamblado**. No está identificado todavía el motivo exacto por el cual el editor real delegó la exportación a la ruta nativa genérica: se necesitaría observar la configuración exacta y las decisiones de enrutamiento durante esa exportación. La copia previa del proyecto `NINE SCROLL OK.json` tiene 11 frames y Map Scroll Right en el último; el estado de edición real al generar el archivo corrupto no está adjunto.

**Advertencia:** el motor incremental de TEST409 tampoco obtuvo PASS de VICE y no debe tratarse como correcto; su algoritmo de reemplazo de buffers puede ser incompatible con combinaciones reales no cubiertas por las pruebas sintéticas.

## Acciones realizadas

1. **TEST409 desactivado / aislado:** la página antigua TEST409 ya **no carga** `RICO_ECM_INCREMENTAL_MAP_TEST409.js`; vuelve a usar el motor TEST408 conocido. El módulo experimental queda preservado para investigación, sin ejecutar.
2. **Nuevo TEST410**: la página carga los motores antiguos TEST402/406/408, sin ninguna modificación ASM. Añade `RICO_ECM_EXPORT_AUDIT_TEST410.js` al final para asegurar que los proyectos ECM multiframe coincidentes usan la ruta adecuada.
3. En concreto, para Screen **52×25**, 2–32 frames con **todas estáticas salvo la última**, modo c64ecm / c64standard:
   - Right/Left, exactamente 11 frames → exportador TEST402.
   - Right/Left, otra cantidad de 2–32 frames → TEST406.
   - Up/Down o las cuatro diagonales → TEST408.
4. Antes de descargar, intercepta temporalmente la descarga y verifica:
   - Que el contador de exportaciones exitosas del motor esperado aumentó exactamente una vez.
   - Que el PRG retornado es `Uint8Array`, que coincide exactamente con el único PRG de la descarga y que el nombre del archivo es el del exportador reconocido.
   - Para 11 frames, rechaza una salida nativa de aproximadamente **15 KB** aunque su extensión sea PRG.
5. Si falla, **no se descarga un archivo corrupto**; aparece un cartel con la ruta esperada y el diagnóstico queda en `window.RICO_TEST410_ECM_AUDIT.state.last`. No modifica ninguna frame, ticks, speed ni color.
6. Para otros tamaños, efectos o combinaciones no reconocidas, TEST410 no pretende certificar el resultado; deja esa ruta original intacta.

## Pruebas

**Seis casos de prueba del guard de descargas (mock del botón):** 
- 11 frames diagonal / TEST408: descarga permitida.
- Nativo genérico de 15.237 bytes en diagonal / ruta equivocada: **descarga bloqueada**.
- 11 frames Up / TEST408: descarga permitida.
- 11 frames horizontal / TEST402: descarga permitida.
- 9 frames horizontal / TEST406: descarga permitida.
- 11 frames horizontal con salida nativa 15.237 bytes: **descarga bloqueada**.

**Seis pruebas integradas con exportadores y assembler reales de LVLLVL:** Screen 52×25, 11 frames (10 estáticas + última Map Scroll), ventana 40×25, último Scroll Area 48×25, cuatro fondos ECM:
- Up / Down: PRG **36.337 bytes** cada uno, descarga verificada.
- Las cuatro diagonales: PRG **38.916 bytes**, descarga verificada.
- Todas seis verificadas con `state.status === 'CORRECT ECM EXPORT ROUTE'`, sin errores ASM.

**No se ha ejecutado el PRG del usuario ni TEST410 en VICE en este entorno.** En TEST408 el usuario ya había observado Up/Down/diagonales funcionando, aunque lentos y entrecortados. TEST410 conserva ese motor, pero todavía no garantiza mejor rendimiento.

## Guía de prueba

Abrir TEST410, cargar el proyecto actual, exportar sin modificar ticks ni velocidades. Si el sistema detecta la misma ruta nativa de 15 KB, debe aparecer el cartel **TEST410 — Exportación ECM detenida** y **no** debe descargar un PRG erróneo. Si coincide la ruta, se descargará un archivo `RICO_TEST408_ECM_...prg` o `RICO_TEST402/406...`. Confirmar colores y movimiento en VICE.

No se modifica el editor principal. Checkpoint anterior **TEST406 PASS** intacto: https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test406-flex-ecm-pass-2026-11-21.

**Próximo paso después de confirmar ruta y dibujo correcto:** una optimización gradual (color y buffer), una dirección por vez, basada en un PRG que realmente demuestre la ejecución del motor esperado en VICE.

## Optimización posterior aislada TEST411

TEST410 queda como la versión de movimiento anterior, más lenta pero sin las modificaciones arriesgadas de TEST409. Para probar una optimización conservadora y separada de Up/Down/diagonales se creó [TEST411](../test411-ecm-fast-vertical-colors/README.md): colores verticales precalculados por fase y compositor de filas rápido TEST378 en diagonal, con 24 exportaciones de pruebas PASS. VICE pendiente. La página TEST410 no carga estos módulos nuevos.
