# TEST421 — 24 frames + salida ECM + Map Scroll horizontal

Estado: **publicado para test de usuario en VICE; no marcar PASS aún.**

Caso: `BRUJO NUEVO CON SCROLL.json` (24 frames) y `BRUJO TEXTMODE (1).prg` (regresión reproducida).

## Diagnóstico concreto

- El JSON mantiene 24 frames originales. Las frames 19–23 duran **2 ticks**; la frame 24 dura 120 ticks y activa **Right, 8 px por paso, 1 tick** con Scroll Area de **48×25**, Window 40×25; la frame 3 mantiene **52×25**.
- El archivo JSON usa `screenMode: textmode` para edición, pero los 24 frames contienen 61 glifos físicos (0–63) y exactamente cuatro fondos C64: **6, 0, 2 y 14**. Son aptos para **exportación ECM** sin perder píxeles.
- Se analizó el PRG suministrado: se identificó el descompresor 6502 TEST420, se ejecutó sobre la RAM del PRG para cada índice de frame y se compararon caracteres y colores contra el JSON: **0 diferencias en las 24 frames**. El almacén de compresión conserva bien los datos.
- El PRG suministrado escribía **$1B** a $D011, y no configuraba $D022–$D024. **No estaba saliendo en modo ECM**. La ruta ECM de TEST326/408 elegía usando el modo de edición en lugar de la opción **Extended Background Colour Mode** del diálogo PRG.
- El descompresor completo consume ~39k–50k instrucciones emuladas por frame; es costoso para una cadencia de 2 ticks. Además, el plan incremental anterior rechazaba ~74 cambios de Color RAM por paso porque tenía un umbral de 60 y una sola zona de memoria a partir de $E000.

## Cambios TEST421

1. Si el usuario selecciona **Extended Background Colour Mode**, permitir salida ECM desde el editor **Text Mode**, usando los cuatro fondos reales y las codificaciones de glifo existentes; no cambiar el modo del documento.
2. Mantener la frame estática de origen **52×25** en la ruta ECM en lugar de rechazarla por no ser 40/41; el C64 muestra el Window visible.
3. Para frames estáticas consecutivas de **2 ticks**, mismas dimensiones y banco, aplicar un delta de caracteres y color directamente sobre los buffers compartidos. El primer frame, cambios de ancho y scroll siguen usando la carga completa protegida. No saltar frames.
4. Mantener los datos originales de TEST420 como respaldo verificable; la ruta nueva solo se habilita cuando entra en memoria segura. Los bloques rápidos están después de los datos empaquetados, fuera de charset, RAM de pantalla, grupo e I/O.
5. Para el último scroll **8 px/1 tick**, generar tablas incrementales de Color RAM de hasta 128 cambios por cámara, repartidas en las zonas RAM libres $B000–$CFFF y $E000–$FEFF. Si no encajan, conservar el renderer anterior en vez de romper exportación.
6. Conservar los verificadores: reconstrucción byte por byte de datos empaquetados y auditorías del PRG. Consola `window.RICO_TEST421_RAM` y `window.RICO_TEST206_LAST_ECM`.

## Cómo probar

- Recargar la web con Ctrl+F5.
- Importar `BRUJO NUEVO CON SCROLL.json`.
- En Export > PRG, elegir **Extended Background Colour Mode**.
- Exportar 24 frames, abrir PRG en VICE, comprobar 24/24 orden, transiciones 19–23 (2 ticks), paleta ECM en todas, y scroll Right de la frame 24 a 8 px/1T, más regreso a la primera.
- Confirmar también que el proyecto sin Map Scroll conserva el PASS anterior.

Backup de rama antes de TEST421: `backup/gh-pages-before-test421-ecm-scheduler-scroll-2026-11-22`.

**Pendiente:** prueba real de reproducción y colores en VICE. No se certifica PASS sin esa comprobación.