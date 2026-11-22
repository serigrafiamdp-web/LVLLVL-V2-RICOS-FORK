# TEST405 — Horizontal multiframe ECM: motor incremental de pantalla y colores

**Estado:** PRG/ASM real generado en verificación de laboratorio, **sin PASS del usuario en VICE**. **Fecha:** 21/11/2026 (Argentina).

**Editor experimental:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test405-incremental-horizontal-ecm/

**Editor normal:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/ (sin cambios).

## Problema observado

El usuario informa que con **8 Pixels/Step** el scroll horizontal multiframe sigue igual de lento y que con **4 Pixels/Step** se ve totalmente incorrecto. Adjuntó una grabación de VICE de 10 segundos y el proyecto privado **NINE SCROLL OK.json**. No se publicó la grabación ni el proyecto en GitHub.

En ese proyecto hay **11 frames**; las primeras 10 son estáticas y la última hace scroll **Right**, con Scroll Area **48×25**, Window visible **40×25**, velocidad del archivo enviado **8 px / 1 tick** y duración de la última frame **132 ticks**. Cuatro colores de fondo ECM aparecen en el mapa.

El motor anterior TEST205/206 debe esperar a preparar de nuevo el **buffer de pantalla completo** de 1.000 caracteres y el shadow de color, además de las listas de cambios, después de cada cruce de columna de 8 píxeles. Esta ruta es especialmente costosa para 4–8 Pixels/Step. El prefetch experimental **TEST404** sigue haciendo ese trabajo; el usuario informó que no se aprecia mejora.

## Cambio de motor

TEST405 sustituye **solo para la ruta compatible TEST402 ECM de 11 frames sin SID ni Group Animate** el trabajo de cada cruce horizontal:

1. Copia la pantalla visible a la oculta desplazando exactamente un carácter, usando la rutina directa por páginas de memoria validada anteriormente como principio de **TEST219**.
2. Inserta exclusivamente la nueva columna de **25 caracteres** desde el mapa de la frame activa (con ancho y stride dinámicos).
3. Al exportar, prepara **tablas de Color RAM por posición de cámara**; en la interrupción de intercambio escribe únicamente las celdas cuyo color de primer plano cambió.
4. Mantiene el método completo y probado al cambiar de frame; no se usa un delta de color de una frame sobre otra.
5. Conserva el scheduler **Pixels/Step 1–8**, **Ticks/Step**, duración de frames, cuatro fondos ECM, Ping Pong TEST403 y los buffers originales.
6. Si el proyecto no es compatible, tiene demasiados cambios de color por columna o las tablas no caben en la zona segura de RAM, **delega sin tocarlo** en el exportador anterior.

No se tocan los scripts originales de TEST219, TEST205, TEST206, TEST402 ni TEST403. TEST404 no se carga en la página TEST405.

## Verificaciones efectuadas

- Se estudió el motor **TEST219** (shift directo) frente a la ruta TEST205/206 que actualmente reconstruye pantalla y shadow completo.
- Se validó matemáticamente para **las 48 posiciones de cámara**, en **Left y Right**, que el desplazamiento de una pantalla existente y la inserción de una columna reproducen la misma pantalla que un render completo.
- Se calcularon las diferencias de color de primer plano en la última frame del proyecto NINE SCROLL OK: **8–16 celdas por avance de columna** (promedio aproximado **13,3**). Tablas estimadas: **2.064 bytes**, muy por debajo del tope de 60 cambios por paso.
- Se probó el parche contra fuentes ASM verdaderas generadas mediante los motores JS de TEST186/205/206, con **11 frames sintéticas**, modo ECM parcheado por TEST402 y con o sin Ping Pong TEST403.
- Se obtuvo **ensamblado PASS** de los cuatro casos con el ensamblador real LVLLVL `Assembler` de `src/js/assembler/assembler.js`, sin errores: TEST402; TEST402+403; TEST402+405; TEST402+403+405. El caso combinado con optimización cerró en la dirección aproximadamente `$E1B0` para los datos sintéticos, lejos de `$FF00`.
- La preparación de colores ocupa solo la región de datos libre **$E000–$FEFF** y preserva los datos comprimidos TEST206. La versión de ejemplo probó enlaces de etiquetas de scroll, color y Ping Pong correctamente.
- **No se ejecutó el PRG en VICE desde aquí**. Ensamblar sin errores no demuestra corrección de scroll en la máquina real.

## Prueba pendiente del usuario

Abrir la **página TEST405** enlazada arriba, cargar el **mismo proyecto privado** y exportar el PRG con los ajustes que el usuario prefiera. Comprobar especialmente el scroll a **4 y 8 Pixels/Step**, la secuencia de las once frames, el modo Ping Pong y los cuatro fondos ECM. **No generamos ni pedimos crear proyectos de velocidades separadas**: el usuario hace todas las pruebas.

Si TEST405 pasa en VICE, evaluar integrar su módulo a `gh-pages/index.html` sin afectar otras rutas. Si falla, mantener el código experimental aislado y conservar el checkpoint del TEST403.

**Checkpoint TEST403 aprobado:** https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/release/test403-export-prg-frames-pingpong-pass-2026-11-21
