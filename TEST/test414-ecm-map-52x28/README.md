# TEST414 — ECM 52×28 con Scroll Area 48×28 (JSON real)

**Estado:** exportación **PASS de ensamblado y geometría** con el archivo adjunto real `para scroll vertical y horizontal.json`. **VICE pendiente**.

Editor: https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test414-ecm-map-52x28/

## Geometría original del JSON (SIN MODIFICACIONES)

- Screen: **52×28**, modo **c64ecm**, BANK1.
- **9 frames**: las primeras 8 son estáticas, Window y Scroll Area **(x=6,y=0,40×25)**.
- Frame 9: **Up, 4 Pixels/Step, 1 Ticks/Step, duración 133**; Window **(6,0,40×28)**; Scroll Area **(0,0,48×28)**.
- Backgrounds C64 ECM: **6,12,14,15**.

En el hardware C64 únicamente se pueden mostrar **40×25 caracteres a la vez**. El editor **mantiene la Window 40×28** para componer el mapa; el exportador genera una vista física temporal de **40×25 sobre los 48×28 caracteres de datos**, y hace scroll circular por **las 28 filas**. **No se recortan las últimas tres filas del mapa.**

El TEST408 bloqueaba esta geometría con el cartel `Screen 52x28 ... needs a verified ECM route` porque el enrutador cardinal solo aceptaba 25 filas. TEST414 incorpora una ruta alternativa **específica** para el proyecto; no elimina las protecciones generales de TEST408 ni exporta PRG genéricos falsos.

## Implementación

`js/RICO_ECM_MAP_52X28_VERTICAL_TEST414.js` se instala **después de TEST413** y solo captura configuraciones 52×28 ECM con 40×28/48×28 en la última frame Up o Down; 2–11 frames, anteriores estáticas 40×25. Rechaza silenciosa sustitución de efectos combinados no comprobados (BANK2, Group Animate, Individual Animate, SID).

- Crea exclusivamente en memoria un **proxy temporal**: mantiene el Screen y los frames, pero modifica solo la altura visible del último Window a 25 y llama al motor diagonal multiframe **TEST378** para extraer y empaquetar la fuente completa 48×28.
- El ASM conserva el planificador de 9 frames, todos los ticks y duraciones, buffers y geometría circular de Y. Se convierte el algoritmo de cámara diagonal en **vertical puro** eliminando solo las operaciones sobre X, que queda fijo en 6.
- Utiliza el método ECM de **TEST408** para preservar selectores de 4 fondos, formas de caracteres y registros VIC-II `$D011,$D021–$D024`.
- Descarga `RICO_TEST414_ECM_UP_52X28.prg` o `...DOWN_52X28.prg`. Nunca modifica ni vuelve a guardar el JSON original.

## Verificaciones

Probado **sobre los 612.273 caracteres del JSON original** mediante el ensamblador LVLLVL y los motores reales TEST379/196/378/407/408/410/411/412/413/414:

- **PRG original UP exportado correctamente:** 38.916 bytes, archivo `RICO_TEST414_ECM_UP_52X28.prg`; ninguna alerta; auditoría `state.status='ASSEMBLED / VICE PENDING'`.
- 9 frames, 48×28 mapa real, map+color banks **9344 bytes cada uno** (límite disponible: 12.288 por banco).
- **33 glyphs ECM físicos**; 4 backgrounds exactos **6/12/14/15**.
- Código ASM ensamblado sin desbordamientos relativos de saltos 6502.
- Caso adicional DOWN de geometría idéntica ensamblado, tamaño 38.916 bytes.
- **No hay prueba VICE en este entorno**; el rendimiento y geometría visual en emulador quedan pendientes de confirmación del usuario.

El editor principal y los test previos **TEST406 PASS**, TEST410, TEST411, TEST412 y TEST413 no se modificaron.


## TEST414B — Corrección de celda inválida del editor (22/11/2026)

**Incidente real:** el navegador mostraba \`TEST414 ECM 52x28: TEST408: bad glyph F4 15,13\` al exportar, aunque la celda guardada realmente existe en el JSON:

- Frame 4 (índice 3), coordenada absoluta del mapa (21,13) porque la Window empieza en X=6.
- \`t=8\`, \`fc=0\`, \`bc=12\`: no es un glifo incorrecto ni un problema de geometría ECM.
- El problema es que \`layer.getCell()\` puede devolver \`false\` aunque los datos en \`layer.frames[3].data[13][21]\` sean válidos después de dimensionar la escena.

**Arreglo:** el módulo TEST414 usa ahora \`sourceLayer()\`, una lectura directa no destructiva de los datos auténticos de las 9 frames. Tanto el colector TEST378 como el repaquetador ECM TEST408 leen de la misma fuente. Si una celda realmente no existe, devuelve un error concreto y **jamás inventa un carácter vacío**. Se aumentó la versión del script en la página para invalidar el caché.

**Regresión reproducida con el JSON real:**

1. TEST414 anterior + \`getCell()\` forzado a devolver \`false\` exactamente en frame 4 / (21,13): **FAIL reproducido**, mensaje exacto \`TEST408: bad glyph F4 15,13\`.
2. TEST414B nuevo, mismo fallo del getter y mismo JSON: **PASS ensamblado**, PRG ECM UP 38.916 bytes sin alertas.
3. Comparación **byte a byte**: PRG original con todas las celdas accesibles = PRG de TEST414B, incluso cuando falla el getter de (21,13).
4. TEST414B DOWN con el getter defectuoso: **PASS ensamblado** 38.916 bytes.
5. Cuatro fondos ECM **6/12/14/15** y geometría 52×28/48×28 preservados. Ninguna modificación al JSON, frames o editor principal.

**VICE pendiente**: la corrección elimina el fallo de exportación; todavía falta comprobar la ejecución visual en el emulador.
