# TEST403 — Export → PRG → Frames: Ping Pong

**Estado:** **PASS del usuario** para la prueba de Export → PRG → Frames Ping Pong. **Fecha:** 21/11/2026 (Argentina). Alcance: confirmación del usuario, sin declarar como validadas todas las rutas y combinaciones ni atribuir una ejecución VICE concreta que no se haya documentado.

## Problema

La opción **Ping Pong** de **Export → PRG** ya construye en el editor original una lista con el rango de frames en sentido ascendente, el regreso en sentido descendente y un salto para repetir el ciclo.

El exportador nativo `ToPRGAdv` procesa esta lista mediante `args.entries`, pero varios motores RICO de PRG manejan su propia tabla de frames y avanzan siempre `0 → 1 → 2 → … → 0`, sin consultar `args.entries`. Eso puede hacer que el menú aparente soportar Ping Pong aunque el PRG use un loop normal.

**Esto no es Ping Pong de Map Scroll ni Ping Pong de Group Animate.** El objetivo es invertir el **orden temporal de los frames de pantalla**.

## Solución de prueba

`RICO_EXPORT_PRG_FRAMES_PINGPONG_TEST403.js` se carga **después de TEST402**, sin cambiar ni sobrescribir los motores antiguos.

- Reconoce el patrón exacto emitido por **Export PRG → Ping Pong**: `frameRange(from,to)`, `frameRange(to-1,from+1)`, `frameJump(1)`.
- Intercepta **solo durante esa exportación** el ensamblado 6502 y parchea el planificador del motor conocido, restaurando siempre el ensamblador anterior en `finally`.
- En TEST205/206 y TEST402, reutiliza las **mismas tablas de mapas, colores, duraciones y buffers**. Un byte de dirección adicional lleva el índice de frame hacia adelante, luego hacia atrás, sin repetir los extremos.
- En **TEST355 Group multiframe con pantallas diferentes**, puede invertir la secuencia de frames sin alterar las escrituras Group (si `From Frame = 1`).
- Para la opción normal `Loop`, o para una exportación que no use el patrón Ping Pong del diálogo, **no toca absolutamente nada**.
- No modifica el JSON, la Preview, Map Scroll, Group Animate, individual animations, o los charsets; tampoco aplica un parche ECM nuevo.

La secuencia pretendida para 4 frames es **1 → 2 → 3 → 4 → 3 → 2 → 1 → …** (en el ciclo, la siguiente frame es 2). No se duplica la última frame ni la primera consecutivamente.

## Rutas y límites

| Ruta | Ping Pong Frames en TEST403 | Observaciones |
|---|---|---|
| PRG nativo ToPRGAdv | Ya dispone del manejo original de `entries`; TEST403 delega | Comprobar el resultado real por proyecto |
| TEST205 horizontal multiframe (Left/Right) | **Nuevo parche de scheduler** | Permite rango de frames contiguo `From..To` |
| TEST206 / TEST326 horizontal compacto | **Nuevo parche de scheduler** | Reutiliza mapas empaquetados, sin duplicarlos |
| TEST402 ECM 11 frames / horizontal | **Nuevo parche al scheduler** sobre exportador existente | **TEST403 tiene PASS general del usuario para Ping Pong de Frames**, pero no se especificó si el PASS fue precisamente con NINE OK; mantener este caso individual pendiente |
| TEST355 Group-only + multiframe | **Nuevo parche de scheduler** con `From=1` y pantallas distintas | No modifica la animación grupal |
| TEST350/352 static delta-renderer | **No implementado:** el parche entre pantallas es direccional; el inverso requiere generar deltas de retorno | Ante ASM identificado se cancela en vez de producir un PRG con pantallas incorrectas |
| TEST351 estático ECM con SID, rutas de audio, diagonal o otras composiciones | **Pendiente** | Sin afirmación de soporte ni regresión certificada |

## PASS recibido y verificaciones anteriores

El usuario respondió **«pass»** al probar TEST403 tras su publicación. Se incorpora como **PASS comunicado por el usuario** para la opción **Export → PRG → Frames Ping Pong**. No se aportó un PRG concreto, número de frames, proyecto ni evidencia separada de VICE; por eso se conserva la limitación de alcance y no se transforma automáticamente en PASS para las variantes enumeradas más abajo.

### Verificaciones anteriores de código (no VICE)

1. Se leyó `src/js/textMode/c64export/toPrg.js`: la UI original sí genera `args.entries` para Ping Pong.
2. Se leyeron los motores conectados en `gh-pages/index.html`; se confirmó que TEST205 y TEST355 tienen planificadores lineales propios.
3. Se ejecutaron tests JS simulados del parser de la opción `entries`, con controles de selección y reversiones, restauración del ensamblador, exportación `Loop` inalterada, caso Group con origen incompatible y rechazo de un delta-renderer sin retorno.
4. La inyección se probó contra el **ASM real generado** mediante los módulos JS de TEST186, TEST205 y TEST206 con datos sintéticos de 11 frames: el parche encontró las etiquetas correctas `duration_next205`, `frame205_map_lo`, `unpack_frame206`, etc., conservando la generación de datos original.
5. **Estas pruebas de desarrollo no incluyeron ensamblado ni ejecución del PRG final en VICE.** Posteriormente el usuario comunicó PASS de TEST403, sin especificar el proyecto concreto ni adjuntar el PRG. Registrar las validaciones adicionales por separado.

## Casos mínimos de prueba recomendados

- A. Un proyecto C64 Standard con tres frames diferentes, `From=1`, `To=3`, **Ping Pong**; debe verse `1,2,3,2,1,2…`.
- B. Repetir con **Loop**; debe verse `1,2,3,1,2,3…`. El resultado previo de Loop no debe variar.
- C. Con NINE OK (TEST402), elegir Ping Pong y verificar en VICE frames, cuatro colores ECM 6/12/14/15, scroll horizontal y centrado. El PASS TEST402 registrado previamente permanece intacto; **TEST403 todavía no tiene PASS**.
- D. Group-only multiframe con pantallas realmente diferentes, sin SID, para comprobar también el retorno.
- E. Probar el modo ECM estático que usa TEST350 solo cuando exista compositor de deltas inversos. No ampliar la declaración de compatibilidad por aprobar los casos A–D.

## Recuperación segura

- **Checkpoint TEST403 PASS (código exacto aprobado):** [`release/test403-export-prg-frames-pingpong-pass-2026-11-21`](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test403-export-prg-frames-pingpong-pass-2026-11-21), commit `54c8d8738c1443cb2b0c5571246b03d5328c6785`.

- Checkpoint TEST402 PASS: [`release/test402-pass-documented-2026-11-21`](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test402-pass-documented-2026-11-21).
- [TEST402](../test402-ecm-no-false-sid/README.md) no fue modificado.
- [Matriz de desbloqueos](../../docs/MODOS_EXPORTACION_DESBLOQUEADOS.md): mantener separados los PASS reales y los casos solo verificados por JavaScript.
