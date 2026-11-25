# Código fuente, ramas y procedencia — LVLLVL RICO

**Auditoría: 24 de noviembre de 2026.** Este documento es un índice del repositorio, no una fusión ni una actualización de los ejecutables. Conserva los PASS previos; los tests de VICE pendientes siguen pendientes.

## For Susanna / Bass Cadet: primero la procedencia y la ruta real

**[START HERE — código original de James versus extensiones RICO desarrolladas con IA](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/START_HERE_BASS_CADET.md)** — explica cómo funciona la cadena de hooks/prototipos sin atribuir los experimentos a James.

**[Carga real de scripts y orden de ejecución](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/ACTIVE_RUNTIME_MANIFEST.md)** · **[Metodología numerada TEST → PRG → VICE → PASS/FAIL](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/TEST_WORKFLOW.md)** · **[Histórico archivado](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/HISTORIAL_TESTS_ARCHIVADOS.md)** · **[Informe de limpieza](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/docs/TEST_CLEANUP_AUDIT_2026-11-24.md)**.

El árbol \`gh-pages\` ahora contiene únicamente los 68 grupos TEST necesarios según el loader activo y conserva **todos** los 140 scripts de ejecución. Los 79 grupos retirados permanecen sin cambios en una rama de archivo; \`main\` y los fuentes originales derivados de James no fueron reorganizados.

## Accesos directos

| Qué querés ver | Enlace |
| --- | --- |
| Editor público actual | [Abrir LVLLVL RICO](https://serigrafiamdp-web.github.io/lvllvl-scummpet-export/) |
| Repositorio propio completo | [serigrafiamdp-web/lvllvl-scummpet-export](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export) |
| **Fuente base editable del editor** | [main/src](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src) |
| **Distribución web y extensiones recientes** | [gh-pages](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages) |
| Orden **real** de scripts del editor publicado | [gh-pages/index.html](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/index.html) |
| James — proyecto original del que se creó el fork | [jaammees/lvllvl](https://github.com/jaammees/lvllvl) |
| Fuente original de James, solo para comparar | [jaammees/lvllvl/src](https://github.com/jaammees/lvllvl/tree/main/src) |

## Respuesta a la pregunta: ¿tenemos todos los fuentes o algo sigue en lo de James?

**Los componentes que nuestra página carga están en nuestro propio repositorio.** El fork de GitHub reconoce a [jaammees/lvllvl](https://github.com/jaammees/lvllvl) como proyecto **parent**, pero NO busca código de ese GitHub cuando se ejecuta el editor.

- En **main** hay 3.019 archivos dentro de **src/** y 624 dentro de **dist/**. El árbol de fuentes de James fue copiado al hacer el fork, junto con módulos RICO anteriores.
- Frente al árbol actual de James: **3.510 archivos del fork son idénticos por SHA de Git; 6 archivos compartidos difieren; 160 archivos existen solo en nuestro main**. James tiene 13 archivos ausentes en main, y los 13 son **.DS_Store**, metadatos de Finder de macOS, **no código fuente**.
- En **gh-pages** existen el editor publicado, la versión compilada de la aplicación y los módulos RICO posteriores. Hay **109 archivos en js/**, **453 archivos en TEST/** (191 JS de experimentos y módulos) y **34 archivos en docs/** al momento de la auditoría.
- En **index.html** están referenciados **140 scripts**: **136 locales y presentes** en gh-pages (0 rutas locales perdidas), más 4 externos: **Firebase App, Firebase Auth, Firebase Firestore** y **Google API**. Esas dependencias son de Google, **no del repositorio original de James**.
- La versión compilada **gh-pages/js/main.js** es idéntica por SHA a **main/dist/js/main.js**. Lo mismo se comprobó para **js/libs.js** y **main/dist/js/libs.js**.

**Advertencia de organización:** el conjunto de fuentes está en **nuestro repositorio**, pero **NO todo en una misma rama ni en un mismo árbol de compilación**. La mayoría de las funciones nuevas activas se mantienen en gh-pages; ejecutar únicamente main/build.php no garantiza reconstruir la versión web actual con todos los módulos RICO. No confundir “código publicado disponible” con “build reproducible desde una sola carpeta”.

## ¿Qué rama es el MASTER?

No existe una rama literal llamada \`master\` en este fork: la **rama por defecto es \`main\`**. También existen ramas históricas \`MASTER_LVLLVL_RICO_...\` que representan versiones congeladas de octubre de 2026; **no son automáticamente la versión actual**.

| Rama | Uso real | Riesgo si se sustituye |
| --- | --- | --- |
| [main](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main) | Fuentes del editor original + fuentes RICO históricos, herramientas PHP de build, \`dist/\` y documentos anteriores | Su estado funcional es anterior a muchos TEST de noviembre |
| [gh-pages](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages) | **Única versión activa**, publicada por GitHub Pages: bundles, recursos, extensiones y pruebas integradas | No contiene \`src/\` ni \`build.php\`: no sustituir main a ciegas |
| [MASTER_LVLLVL_RICO_24_OCTUBRE_2026](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/MASTER_LVLLVL_RICO_24_OCTUBRE_2026) | Checkpoint histórico etiquetado MASTER (octubre) | No incluir automáticamente los cambios posteriores |

**Regla de mantenimiento:** no copiar \`gh-pages\` encima de \`main\`, ni hacer un merge automático en ninguna dirección. Mantener las dos y planificar más adelante una consolidación fuente → build → distribución con pruebas de regresión.

## Código fuente: mapas de acceso por función

| Parte | Código fuente en nuestro GitHub |
| --- | --- |
| Núcleo del editor | [main/src/js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src/js) |
| Editor de texto y gráficos | [main/src/js/textMode](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src/js/textMode) |
| Exportador avanzado original | [toPrgAdvanced.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/src/js/textMode/c64export/toPrgAdvanced.js) |
| Ensamblador 6502 interno | [assembler.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/src/js/assembler/assembler.js) |
| Compilación del original / base | [main/build.php](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/main/build.php) · [main/buildUtils](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/buildUtils) |
| Módulos RICO promovidos al fuente histórico | [main/src/js/rico](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/main/src/js/rico) |
| Núcleo compilado que carga la web | [gh-pages/js/main.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/js/main.js) · [libs.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/js/libs.js) |
| Extensiones RICO históricas activas | [gh-pages/js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages/js) |
| Extensiones TEST activas y experimentales | [gh-pages/TEST](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages/TEST) |
| **TEST432: scroll unificado** | [RICO_TEST431_UNIFIED_MAP_SCROLL.js](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test431-unified-map-scroll/js/RICO_TEST431_UNIFIED_MAP_SCROLL.js) · [ficha técnica y corrección TEST432](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test431-unified-map-scroll/README.md) |
| Motor general de Map Scroll / Group | [TEST379](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test379-group-directions/js/RICO_PRG_MAP_SCROLL_GROUP_TEST379.js) |
| Exportador de frames/ECM y memoria | [TEST326 (núcleo activo)](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test326-horizontal-map-limits/js/RICO_PRG_HORIZ_COMPACT_TEST326.js) |
| Protección y selección de ECM | [TEST350](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test350-ecm-safe-router/js/RICO_ECM_SAFE_ROUTER_TEST350.js) |
| Frames con Ping Pong | [TEST403](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test403-export-prg-frames-pingpong/js/RICO_EXPORT_PRG_FRAMES_PINGPONG_TEST403.js) |
| Exportación 64tass experimental | [TEST371](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/test371-muzza-live-asm/js/RICO_MUZZA_TASS64_TEST371.js) |
| Historial y matrices de exportación | [gh-pages/docs](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/tree/gh-pages/docs) · [TEST/README](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/TEST/README.md) |
| Publicación de la página | [workflow Pages](https://github.com/serigrafiamdp-web/lvllvl-scummpet-export/blob/gh-pages/.github/workflows/pages.yml) |

**IMPORTANTE:** un nombre \`TEST\` no significa que el archivo sea descartable. Verificar primero si lo referencia \`gh-pages/index.html\`. La ruta activa de TEST432 se declara allí; las variantes TEST427/428/429 siguen conservadas para diagnóstico, **pero no se cargan en la página principal**.

## Estado de validación

- **TEST432:** usuario informó PASS después de corregir las ventanas numéricas del ensamblador; el generador y la exportación PRG fueron comprobados además con el ensamblador real. **No se extrapola PASS a todas las direcciones, efectos o combinación con SID/ECM**, todavía sujetas a comprobación en VICE.
- **ECM, multiframe y Group:** conservar los PASS concretos ya registrados en sus fichas; no asumir compatibilidad universal entre modos.
- **Source-only refresh (este documento):** ningún archivo JS, charset, tileset, PRG, HTML ejecutable ni JSON fue modificado.

## Procedencia, atribución y licencias

El repositorio propio es un **fork de [James / jaammees/lvllvl](https://github.com/jaammees/lvllvl)**. Conservar el reconocimiento al autor original y distinguir los módulos nuevos de RICO. La API de GitHub no informa una licencia global reconocida (\`license: null\`) ni para el fork ni para el upstream; **no interpretar que los archivos son automáticamente de dominio público ni que todas las dependencias tengan la misma licencia**. Existen licencias propias de algunas bibliotecas dentro del árbol fuente. Consultar las condiciones de reutilización antes de redistribuir un paquete derivado.

## Próximo paso recomendado (sin ejecutarlo a ciegas)

Si queremos un **master fuente completamente unificado y compilable de forma reproducible**, hay que trasladar los módulos vigentes de \`gh-pages/js\` y \`gh-pages/TEST\` a una estructura fuente en una **rama de integración nueva**, generar la distribución y comparar con la página actual y los PASS de VICE. No hacerlo directamente sobre \`main\` o \`gh-pages\` sin pruebas.
