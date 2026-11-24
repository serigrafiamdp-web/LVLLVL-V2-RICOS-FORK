# TEST424 — Prueba A/B del compositor de Color RAM (C64 Standard, Ping Pong horizontal)

**Estado:** publicado como prueba aislada, **VICE pendiente**. No altera `gh-pages/index.html` ni el motor TEST379 de la página principal.

## Proyecto de referencia
`SCROLLS LENTOS Y BUGEADOS MAPA LENTO.json` + `bass cader scoll horizontal lento.prg`.

Datos observados:
- **1 frame**, C64 Standard (`c64standard`), **40×25**, BANK 1.
- Map Scroll **pingpong-right, 8 píxeles / tick, 1 tick / paso**.
- Color RAM con múltiples colores, sin grupo ni animaciones individuales en el JSON.
- Se comparó el PRG original: pantalla y colores conservados, pero el desplazamiento es lento en VICE.

## A/B
- **BASE:** misma cadena de exportación original de `gh-pages`, TEST379 (40 cambios de Color RAM por IRQ).
- **FAST:** la misma cadena, sustituyendo **una única instrucción ensamblador** del motor TEST379: `LDA #$28` por `LDA #$60` al iniciar `commit_sparse_colors`. Máximo **96** actualizaciones de Color RAM por IRQ en vez de **40**.
- Los **caracteres, colores, frames, efectos, velocidad configurada, lógica de Ping Pong, datos y modo de vídeo** no cambian.
- La mejora es una hipótesis de rendimiento, no un PASS confirmado. El número de celdas cambiadas y las interrupciones disponibles limitan la velocidad real.

## Restricciones deliberadas
- El parche experimental se aplica **solo** a un proyecto de **1 frame, 40×25, C64 Standard, BANK 1, Ping Pong Right, 8px/1T**, sin SID, Group Animate ni animaciones individuales.
- Otros proyectos se delegan al exportador original, sin cambios.
- Si no aparece exactamente el bloque ensamblador TEST379 esperado, se avisa que FAST no se aplicó.
- El hook del ensamblador se restaura en `finally` para evitar contaminar exportaciones siguientes.
- Las rutas ECM, multicolor, diagonal, multiframe y proyectos ya aprobados no se modifican.

## Prueba VICE
1. Abrir versión **BASE**: [TEST424 BASE](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test424-scroll-ab/index.html?test424=base)
2. Importar el mismo JSON y Export > PRG, con C64 Standard. Guardar `BASS_BASE.prg`.
3. Abrir versión **FAST**: [TEST424 FAST](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test424-scroll-ab/index.html?test424=fast)
4. Importar el mismo JSON, exportar C64 Standard y guardar `BASS_FAST.prg`.
5. Ejecutar ambos en VICE con el **mismo modelo PAL**, mismas opciones. Comparar fluidez, velocidad efectiva, puntos donde pausa, retorno Ping Pong y fidelidad visual.
6. Confirmar si FAST mejora, empeora o no cambia. Si aparece un error de exportación, mirar `window.RICO_TEST424_SCROLL_AB.state` en la consola.

## Auditoría de encaminamiento (TEST424 siguiente fase)
Se identificó que los exportadores especializados TEST383, TEST378 y TEST354 no reconocen el valor real `c64standard` en sus predicados. **No se ha activado esa corrección aquí**, para que el A/B mida **solo** la mejora de Color RAM de TEST379 y no mezcle dos cambios independientes.

## Prueba de código realizada
- JavaScript sintácticamente válido.
- La fuente ensamblador creada por TEST379 contiene el bloque de parche.
- La transformación se aplicó una vez y modificó exclusivamente `#$28` por `#$60`.
- Simulación de `createPRG` con editor mock: BASE sin cambio; FAST aplicado; ensamblador original restaurado.
- **VICE real aún no comprobado.**
