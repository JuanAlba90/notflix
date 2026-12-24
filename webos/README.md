# Notflix para webOS TV — 0.19.0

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


## Mejoras de reproductor y portada 0.14.0

- Controles de reproducción grandes, diseñados para navegación con las flechas y OK del mando LG.
- Acciones directas de reproducir/pausar, retroceder 10 segundos, avanzar 30 segundos y ajuste de imagen. El volumen se controla con las teclas físicas del mando, porque webOS 4.x no implementa `HTMLMediaElement.volume` ni `muted`.
- Barra de progreso ampliada y reloj de reproducción.
- Selector de pista de audio basado en `HTMLMediaElement.audioTracks`; intenta priorizar español si el motor expone metadatos de idioma. En webOS 4.x los nombres e idiomas de pista no están expuestos por la API documentada, así que las opciones pueden aparecer como «Pista de audio 1», «Pista de audio 2», etc. La selección manual se recuerda.
- Si webOS no expone las pistas de una fuente, el selector lo indica en lugar de simular un cambio de idioma.
- Portada simplificada a estanterías más seleccionadas, carteles con título y scroll sin barras visibles.

Nota: la disponibilidad real de idiomas depende de que la fuente contenga varias pistas y de que el motor multimedia las exponga. La documentación de LG para webOS TV v4.0 confirma soporte de `AudioTrackList.length` y `AudioTrack.enabled`, pero no de `AudioTrack.language` ni `AudioTrack.label`. La plataforma no admite cambios de velocidad de reproducción distintos de 1×, por lo que no se ofrece ese control.


## Rediseño de portada 0.15.0

- Portada basada en estanterías temáticas: tendencias, mejor valoradas, series, anime y géneros.
- Navegación superior directa a Películas y Series, con el tipo de catálogo preseleccionado.
- Carteles con año y valoración cuando TMDB proporciona esos datos.
- Se elimina el hero de bienvenida de la portada para mostrar contenido desde el primer vistazo.
- Se mantiene el diseño con Flexbox y APIs compatibles con Chromium 53; no se añade una sección de TV en directo porque Notflix aún no dispone de reproducción de canales.


## Mejoras de interfaz 0.16.2

- Controles del reproductor con iconos SVG vectoriales en lugar de etiquetas de texto, compatibles con Chromium 53.
- Se preservan los iconos al mostrar y ocultar la superposición de controles.
- Portada con contenido destacado, imagen de fondo y degradados cinematográficos.
- Foco de carátulas refinado: ampliación suave y realce rojo discreto, sin el marco blanco anterior.


## Continuar viendo 0.17.0

- Guarda automáticamente la posición de reproducción de películas y títulos de catálogos Stremio en el almacenamiento local del televisor.
- Restaura la posición al volver a abrir la ficha y seleccionar una fuente nueva; no reutiliza URLs temporales o enlaces torrent locales que pueden caducar al cerrar la app.
- Añade una estantería «Seguir viendo» a la portada con carátula, tiempo restante y barra de progreso.
- Elimina el registro al completar la reproducción.
- Los datos permanecen en localStorage del televisor y se conservan al cerrar la aplicación o apagar el televisor.


## Correcciones de navegación y reanudación 0.18.0

- «Seguir viendo» abre directamente la ficha del título en su catálogo original y conserva el IMDb ID para que el progreso coincida al seleccionar una fuente nueva.
- La posición guardada se restaura al disponer de metadatos de la nueva fuente; el guardado queda bloqueado hasta resolver la restauración para evitar sobrescribir el punto anterior con cero.
- Volver desde una ficha o desde el reproductor conserva el estado de búsqueda y el catálogo, sin recargar la exploración desde el principio.
- La búsqueda Stremio consulta únicamente catálogos que declaran soporte de búsqueda y descarta resultados cuyo título no coincide con la consulta; se elimina la mezcla con catálogos aleatorios.
- Interfaz de cristal oscuro, botones y paneles translúcidos, foco rojo sin marcos blancos, carátulas y tipografía ampliadas.


## Correcciones de reanudación, búsqueda e interfaz 0.19.0

- La reanudación ahora mantiene una búsqueda pendiente del punto guardado y la verifica mediante los eventos de seek de HTMLMediaElement antes de permitir que se sobrescriba el progreso.
- La identidad del progreso admite alias IMDb, TMDB y Stremio, y normaliza película/serie entre proveedores.
- La búsqueda consulta catálogos Stremio con búsqueda nativa y también recorre localmente los catálogos que no implementan ese extra, filtrando por título normalizado y palabras coincidentes.
- Se elimina la cabecera promocional de portada y se unifican superficies y estados de foco para evitar bordes repetidos y recuadros blancos, también en el reproductor.
- Se verifica que los iconos PNG de 80×80 y 130×130 estén incluidos dentro del IPK.
