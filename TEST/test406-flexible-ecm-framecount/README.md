# TEST406 — ECM al cambiar duración o cantidad de frames

**Estado:** **PASS comunicado por el usuario** (21/11/2026). Cinco verificaciones de ensamblado/auditoría anteriores también PASS. El PASS del usuario no certifica cada modo y combinación de exportación.

**Editor de prueba:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test406-flexible-ecm-framecount/

## Qué pasó

El usuario cambió los ticks de animación de las frames y adjuntó el archivo privado NINE SCROLL OK (1).prg para revisar la pérdida del modo Extended Color Mode (ECM/EBCM).

En el binario de 38.916 bytes, cargado en $0801:
- La comparación en $2553 es CMP #$09: el motor exportado tiene **nueve frames**, no las once que tenía el JSON original.
- En $219C aparece LDA #$1B / STA $D011 (C64 Standard), NO ECM ($5B).
- No aparecen los comandos de inicialización de los fondos adicionales $D022, $D023 y $D024.

**Conclusión:** el PRG fue generado sin ECM. La ruta anterior TEST402 solo reconocía exactamente 11 frames; con nueve frames se desvió a una ruta horizontal estándar. No se ha confirmado por qué la cantidad de frames quedó en nueve; modificar solo los valores de duración no debería causar una reducción de la lista.

## Corrección aislada

TEST406 reconoce de 2 a 32 frames en el mismo formato 52×25 con todas las frames estáticas salvo la última horizontal Left/Right; mantiene TEST402 intacto para el caso original de 11 frames.

- Reutiliza TEST206 para recopilar y compactar todas las frames conservando las duraciones realmente configuradas.
- Reutiliza la codificación de fondos de TEST402; activa $D011=$5B e inicializa los cuatro fondos en $D021–$D024.
- Audita el PRG final, incluidos los datos empaquetados de cada frame y los bytes de modo ECM.
- Si el usuario seleccionó Ping Pong de Frames en Export PRG, aplica explícitamente el scheduler TEST403 previamente aprobado.
- Cuando sus tablas caben en memoria y el trabajo de Color RAM es seguro, reutiliza el motor incremental TEST405: shift de pantalla, solo 25 caracteres nuevos por columna y cambios puntuales de Color RAM.
- Cuando no se puede utilizar esa optimización, se mantiene ECM con el render anterior; nunca se degrada silenciosamente por la optimización.
- No se incorporaron rutas con SID, Group Animate ni BANK2; se mantienen las restricciones comprobadas de 64 caracteres físicos y cuatro fondos ECM.

**Nombre del PRG generado por esta nueva ruta:** RICO_TEST406_ECM_FLEX_FRAMES.prg.

## Verificaciones con el assembler real LVLLVL

Cinco escenas sintéticas en memoria, todas con cuatro fondos ECM y la última frame en desplazamiento horizontal, se ensamblaron y pasaron auditoría binaria:

1. Nueve frames, duraciones modificadas, última duración 132 ticks.
2. Nueve frames con Ping Pong de Frames.
3. Ocho frames, última duración 200 ticks.
4. Nueve frames con scroll 4 px/tick.
5. Nueve frames con scroll 8 px/tick.

En los cinco casos se ensambló el motor incremental TEST405 y la auditoría verificó $D011=$5B, $D022–$D024 y los datos de frames. No se guardaron archivos privados ni se crearon variantes del proyecto del usuario.

**Pendiente:** comprobar los PRG en VICE. El ensamblado correcto no demuestra aún la ausencia de errores gráficos.

## Probar

Abrir https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test406-flexible-ecm-framecount/ y cargar el proyecto actual, sin modificar sus velocidades. Exportar PRG y verificar en VICE los cuatro colores ECM, el movimiento, la duración de las frames y Ping Pong si está habilitado.

El editor habitual, TEST402 y TEST403 siguen sin modificaciones. Checkpoint aprobado TEST403: https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test403-export-prg-frames-pingpong-pass-2026-11-21.

## PASS del usuario y checkpoint

El usuario indicó **PASS** después de probar TEST406. Código congelado en la rama [release/test406-flex-ecm-pass-2026-11-21](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test406-flex-ecm-pass-2026-11-21). No se agregan direcciones nuevas al mismo motor: TEST407 evoluciona aisladamente.
