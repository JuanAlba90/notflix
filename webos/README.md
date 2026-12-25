# Notflix para webOS TV — 0.22.0

Rediseño de interfaz y mejoras de navegación para televisores LG webOS 4.x / Chromium 53.

## Cambios 0.22.0
- Permite quitar individualmente títulos de «Seguir viendo» sin borrar el resto del historial.
- El teclado en pantalla se cierra al confirmar una búsqueda con Enter o con el botón Buscar.
- Retrasa 1,2 segundos la búsqueda automática de fuentes para dejar terminar la transición a la ficha.
- Traduce al español nombres habituales de catálogos y categorías Stremio.
- Retira el acceso rápido a la configuración TMDB de la portada; la API key permanece en Ajustes.
- Unifica la cabecera con el fondo, refina las superficies de cristal y mejora el contraste de los carteles.
- Añade animaciones de foco y desplazamiento horizontal suave para el mando.
- Renueva los iconos de aplicación de webOS.

## Compatibilidad
Se mantiene CSS Flexbox y JavaScript compatible con Chromium 53. No se utiliza CSS Grid ni APIs web modernas obligatorias. La navegación está preparada para las flechas y OK del mando LG.

## Funciones
Se conservan los catálogos TMDB y Stremio, favoritos, progreso de reproducción, servicio BitTorrent nativo ARMv7, QuickJS asm.js, repositorios Nuvio y teclado remoto. La reproducción continúa dependiendo de los códecs y formatos admitidos por webOS.

## Complementos y atribución
Notflix no preinstala complementos de terceros. Los manifiestos se añaden desde Ajustes. TMDB no respalda ni certifica este proyecto.
