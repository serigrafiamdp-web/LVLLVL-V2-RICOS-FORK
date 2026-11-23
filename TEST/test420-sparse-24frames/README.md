# TEST420 — Compactación diferencial sin pérdida para 24 frames + Map Scroll

Estado: **publicado para prueba en VICE — PASS visual pendiente**. Fecha local: 22 de noviembre de 2026.

## Problema reproducido

Con 24 frames y Map Scroll horizontal habilitado en la última, el motor TEST206 rechazaba el PRG:

> TEST206 RAM completa: los 24 frames compactos ocupan mas que las zonas disponibles.

El proyecto de referencia `CORRECCION RICO.json` usa 24 frames (principalmente áreas de 40×25; una de 52×25 y la última, con el scroll configurado, de 48×25).

- Almacenamiento original de mapas + colores de 4 bits: **36.750 bytes** estimados.
- Capacidad de los tres pools originales: **30.464 bytes** ($6800–$9fff, $b000–$cfff, $e000–$feff).
- Compactación diferencial de referencia: **~15.363 bytes** estimados, según comparación de mapas y colores de la colección. Requiere validar la salida real del motor en VICE.

## Implementación

- Mantiene **idéntica** la ruta TEST206 si entra en RAM; TEST420 se activa solo ante `TEST206 RAM completa`.
- Agrupa frames por ancho y escoge un mapa base y colores base independientes según la menor diferencia total.
- Reutiliza componentes idénticos; para otros guarda cambios por posición de destino o los datos originales cuando resultan más pequeños.
- Las posiciones se codifican en 3 bytes por cambio, con terminador explícito; el runtime reconstruye directamente el mapa y los colores en los buffers duplicados existentes.
- Admite anchos impares sin modificar el segundo píxel de un par de colores que no existe.
- Mantiene 24/24 frames, cuatro fondos ECM, direcciones horizontales, duración de cada frame, Group Animate, Ping Pong, cambios de color y caracteres; ninguna frame se descarta.
- Verificación del empaquetador: reconstrucción de todos los bytes originales, antes de ensamblar; auditoría de los blobs insertados en el PRG. No se afirma aún validación visual en VICE.
- Consola: `window.RICO_TEST420_RAM` indica bytes usados, bytes libres y número de frames cuando se activa TEST420.

## Prueba de usuario

1. Cargar el JSON con 24 frames.
2. Confirmar que la versión sin Map Scroll conserva su PASS anterior.
3. Habilitar Map Scroll **Left/Right** en la última frame, sin reducir las otras 23.
4. Exportar PRG; verificar que no sale «RAM completa» y que el PRG abre en VICE.
5. Comprobar las 24 frames, el scroll, colores, cuatro fondos y el regreso de la última a la primera.

Nota: los motores verticales/diagonales tienen otras rutas; TEST420 afecta solo el almacén de frames del motor horizontal TEST206/326.
