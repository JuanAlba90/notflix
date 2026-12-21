# Notflix para webOS TV — 0.13.0

Rediseño de interfaz para televisores LG webOS 4.x / Chromium 53.

## Cambios de interfaz
- Portada renovada con contenido destacado y carruseles horizontales.
- La portada puede mostrar catálogos Stremio instalados aunque TMDB no esté configurado.
- Navegación simplificada y búsqueda visible desde la cabecera.
- Carteles grandes y selección directa con el mando.
- Reproductor con superficie de vídeo a pantalla completa y controles superpuestos.
- Iconos de aplicación de 80 × 80 y 130 × 130 px.

## Compatibilidad
La interfaz mantiene CSS Flexbox y JavaScript compatible con Chromium 53. No utiliza CSS Grid ni depende de APIs web modernas. La navegación está preparada para las flechas y OK del mando LG.

## Funciones existentes
Se conserva el servicio BitTorrent nativo ARMv7, QuickJS asm.js, los complementos Stremio, los repositorios Nuvio y el teclado remoto. La reproducción continúa dependiendo de los códecs y formatos admitidos por webOS.

## Complementos y atribución
Notflix no preinstala complementos de terceros. Los manifiestos se añaden desde Ajustes. TMDB no respalda ni certifica este proyecto.

## Publicación 0.12.0

Rediseño de portada, exploración, búsqueda, reproducción e iconografía para webOS 4.x.


## Mejoras de usabilidad 0.13.0

- Portada ampliada con carruseles de tendencias, películas populares, estrenos, mejor valoradas, series y géneros.
- Los catálogos Stremio instalados se muestran en la portada como estanterías independientes.
- El buscador consulta TMDB cuando hay una API key y los catálogos Stremio compatibles; también filtra localmente los catálogos que no implementan búsqueda nativa.
- La tecla Atrás del mando se intercepta en captura y navega entre fichas, resultados, reproductor y vistas de Notflix.
- Se conserva el historial de resultados al volver desde una ficha.
