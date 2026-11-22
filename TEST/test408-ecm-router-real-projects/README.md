# TEST408 — Reparación real del enrutamiento Map Scroll + ECM

**Estado:** PRG exportados y descarga comprobada con el ensamblador real de LVLLVL para proyectos sintéticos que reproducen Screen **52×25 / 11 frames / ventana X=6**. **El usuario confirmó movimiento en VICE para Up/Down y diagonal**, pero indicó que se ve lento y entrecortado. **Rendimiento FAIL**. Fecha: 21/11/2026, Argentina.

**Editor TEST408:** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test408-ecm-router-real-projects/

**Editor TEST407 (mismo arreglo conectado):** https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/TEST/test407-ecm-map-scroll-family/

## Bug informado

El usuario informó que al exportar **Map Scroll Up, Down o diagonal** desde TEST407, **no se descargaba ningún archivo y no aparecía ningún cartel de error**. TEST407 no había pasado todavía en VICE.

Causa aislada en los predicados:

- Adaptador TEST407A: `Screen.width===40 && Screen.height===25`. Quedaban excluidos Screen 52×25, muy comunes en los proyectos de este usuario.
- Adaptador TEST407C: `Screen.width===40 && Screen.height>25 && frameCount===1`. No corregía Screen 52×25 con 11 frames.
- Adaptador TEST407B: diagonales solamente con `frameCount===1`. No reconocía un proyecto de 11 frames con diez estáticas y una diagonal.
- Cuando ninguno coincidía, `ToPRGAdv.prototype.createPRG` delegaba a los antiguos exportadores, que podían no dar ningún resultado ni mensaje en esta combinación.

## Cambio

Nuevo módulo `RICO_ECM_ROUTER_REAL_PROJECTS_TEST408.js`, cargado **al final de las rutas ECM experimentales**, sin alterar los scripts aprobados.

### Vertical Up/Down y Ping Pong/Move vertical con Screen más ancho que 40

Para un Screen de **ancho mayor de 40 y altura 25**, con hasta 32 frames y movimientos **cardinales**, siempre que exista al menos un efecto vertical:

1. Se usa una copia virtual **40×25** de la Rico Window de cada frame, con la **X original**. Se preserva el JSON, las 11 frames y sus duraciones.
2. Las posiciones de Scroll Area se validan para comprobar que contienen la Window. La ruta vertical usa las cuarenta columnas visibles sin modificar los datos ni la geometría del proyecto almacenado.
3. Se invoca directamente **TEST379**, el motor que ya implementa Up/Down, Map Ping Pong, Move y Move In, y se aplica el mapeo ECM de TEST407A.
4. Se repaquetan exclusivamente los índices C64 de la pantalla exportada, manteniendo colores de primer plano en Color RAM y cuatro fondos en los bits 6–7 de screen code.

La ruta **horizontal sola** se deja en manos de **TEST402/406 PASS**; TEST408 **no la intercepta**.

### Diagonal con múltiples frames

Para **2–32 frames** con una o más diagonales y las restantes estáticas o diagonales:

1. Se reutilizan `collect` y `build` del motor multiframe **TEST363/378**, capaz de manejar fuentes de distinto ancho por frame y todas las cuatro diagonales.
2. Una capa temporal solo para la **lectura de la fuente** permite recopilar el plan C64; a continuación se codifica ECM con los datos auténticos de cada frame, la Scroll Area auténtica y un **banco de glifos físico compartido de hasta 64 dibujos**.
3. Se conserva el planificador original de direcciones, Pixels/Step, Ticks/Step y Frame Duration de cada frame.
4. Se activa el bit ECM durante fine-Y (`$D011`) y se establecen los cuatro fondos (`$D021–$D024`). Los cambios de frame no eliminan estos registros.

No se habilitaron simultáneamente SID, BANK2, Group/Individual Animate, ni diagonales mezcladas con cardinales. Si una ruta nueva coincide con un proyecto incompatible, **muestra un error explícito** en vez de entregar un PRG incorrecto.

## Pruebas verificadas

Usando los módulos originales TEST379, TEST196 y TEST363/378, los adaptadores TEST407, el módulo nuevo TEST408 y el assembler C64 original:

- **Up y Down**: escenas ECM Screen 52×25, 11 frames, Window X=6, última frame con Scroll Area 48×25. **PRG generado + llamada a descarga comprobada**.
- **Diag Up-Left, Up-Right, Down-Left y Down-Right**: misma geometría, 11 frames (diez estáticas y última diagonal), cuatro fondos ECM. **PRG generado + llamada a descarga comprobada**.
- Una diagonal adicional en modo C64 Standard convertido a ECM durante exportación también pasó.
- Exportación horizontal **Right** delegó al motor anterior; el router TEST408 no alteró su resultado.
- Se verificó que el código 6502 contiene la inicialización de los fondos $D022–$D024.

No se generaron archivos de velocidades alternativas. Los proyectos reales del usuario no se modificaron.

**La prueba en VICE está pendiente:** que el enlace de descarga exista no prueba que el scroll sea correcto visualmente. La combinación exacta de la obra del usuario necesita PASS en el emulador.

## Protección de versiones

- **TEST406 PASS**: checkpoint `release/test406-flex-ecm-pass-2026-11-21`.
- TEST402 y TEST403 PASS: fuentes previas intactas.
- TEST407 original quedó **FAIL en conexión de rutas** (Up/Down/diagonal no generaban PRG en los proyectos del usuario); este test lo corrige.
- No se carga TEST408 desde `gh-pages/index.html` (producción). Solo en las páginas de prueba TEST407/TEST408.

## Resultado del usuario y siguiente motor

El usuario confirmó que **Up, Down y diagonal ya se desplazan en VICE**, pero el movimiento sigue **lento y entrecortado**. Se preparó la optimización experimental [TEST409](../test409-ecm-incremental-map/README.md), sin modificar esta versión ni el checkpoint TEST406 PASS. TEST408 no queda aprobado en rendimiento.
