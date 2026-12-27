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


## Notflix webOS 0.23.0
- Corrige la contracción de los elementos de «Seguir viendo»: cada tarjeta conserva su ancho y separación, evitando que las carátulas se monten.
- Rediseña el indicador de progreso con una pista visible, barra roja de mayor grosor y marcador de posición.
- Reduce el coste de renderizado en televisores: elimina transiciones de carteles, transformaciones de escala y desplazamiento animado por JavaScript; desactiva filtros de desenfoque costosos.
- Separa más el símbolo de la marca del texto NOTFLIX.
- Sustituye los iconos de Home por un símbolo de película blanco con botón de reproducción rojo, exportado en 80×80 y 130×130.
- Captura BACK del mando LG en la fase de captura de window y cancela su propagación para volver desde el reproductor a la vista anterior en lugar de salir a Home del televisor.
- Sincroniza versión de app y servicio en 0.23.0.


## 0.25.0

- Back del mando LG cierra el reproductor y vuelve a la pantalla anterior.
- Selección de temporada y episodio antes de buscar fuentes en complementos Stremio.
- La consulta de fuentes usa el identificador de episodio `IMDb:temporada:episodio`.


## 0.26.0

- Correcciones de interfaz y carga de episodios de series desde Cinemeta.

## 0.27.0

- Ajusta la presentación de las carátulas de «Seguir viendo».
- Añade teclado de búsqueda alfabético y numérico adaptado al mando, con resultados en un panel independiente.
- Mejora la gestión global de la tecla BACK.
- Muestra todos los catálogos compatibles disponibles.

## 0.27.1

- Oculta el teclado alfabético al entrar en la ficha de una película o serie.
- Mantiene el teclado disponible únicamente en la vista de búsqueda y restaura su estado al volver a ella.
