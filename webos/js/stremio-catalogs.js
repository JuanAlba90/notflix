(function (w, d) {
  "use strict";
  var current = null, currentExtra = {}, lastMetas = [], selectedType = "movie", currentBack = null;
  function byId(id) { return d.getElementById(id); }
  function clean(v) { return String(v || "").replace(/^\s+|\s+$/g, ""); }
  function node(tag, cls, value) {
    var el = d.createElement(tag);
    if (cls) el.className = cls;
    if (typeof value !== "undefined") el.textContent = value;
    return el;
  }
  function status(value) { var target = byId("catalog-status"); if (target) target.textContent = value; }
  function mediaLabel(type) { return type === "series" ? "Series" : "Películas"; }
  function translateCatalogName(value) {
    var name = clean(value), key = name.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
    var labels = { "popular movies":"Películas populares", "popular movie":"Películas populares", "trending movies":"Películas en tendencia", "trending":"Tendencias", "trending tv":"Series en tendencia", "popular series":"Series populares", "popular tv":"Series populares", "top rated movies":"Películas mejor valoradas", "top rated tv":"Series mejor valoradas", "top rated":"Mejor valoradas", "upcoming movies":"Próximos estrenos", "now playing":"En cartelera", "anime":"Anime", "action":"Acción", "adventure":"Aventura", "comedy":"Comedia", "drama":"Drama", "documentary":"Documentales", "family":"Familiar", "fantasy":"Fantasía", "horror":"Terror", "romance":"Romance", "science fiction":"Ciencia ficción", "thriller":"Suspense", "western":"Western", "recently updated":"Actualizados recientemente", "continue watching":"Seguir viendo" };
    return labels[key] || name;
  }
  function posterButton(meta, entry, backCallback) {
    var button = node("button", "catalog-poster");
    var img = node("img");
    button.type = "button";
    button.setAttribute("aria-label", meta.name || "Abrir título");
    button.setAttribute("title", meta.name || "");
    if (meta.poster) { img.src = meta.poster; img.alt = ""; }
    else { img.className = "poster-missing"; img.alt = "Sin cartel"; }
    button.appendChild(img);
    var caption = node("span", "catalog-poster-caption", meta.name || "Ver título");
    button.appendChild(caption);
    button.addEventListener("click", function () {
      current = entry;
      currentExtra = {};
      lastMetas = [meta];
      currentBack = backCallback || renderCatalogList;
      if (w.NotflixApp) { w.NotflixApp.showView("search", !!backCallback); w.NotflixApp.pushBack(currentBack); }
      showMeta(meta);
    });
    return button;
  }
  function renderCatalogList() {
    var root = byId("stremio-catalog-list"), all = w.NotflixStremio.getCatalogs();
    var tabs = node("div", "catalog-type-tabs"), movies = node("button", selectedType === "movie" ? "type-button selected" : "type-button", "Películas");
    var series = node("button", selectedType === "series" ? "type-button selected" : "type-button", "Series");
    var entries = [], i, entry;
    root.innerHTML = "";
    root.style.display = "block";
    byId("stremio-catalog-results").innerHTML = "";
    movies.addEventListener("click", function () { if (selectedType !== "movie") { selectedType = "movie"; renderCatalogList(); } });
    series.addEventListener("click", function () { if (selectedType !== "series") { selectedType = "series"; renderCatalogList(); } });
    tabs.appendChild(movies); tabs.appendChild(series); root.appendChild(tabs);
    for (i = 0; i < all.length; i += 1) {
      entry = all[i];
      if (entry.catalog && entry.catalog.type === selectedType) entries.push(entry);
    }
    if (!entries.length) {
      root.appendChild(node("p", "muted", "No hay catálogos de " + mediaLabel(selectedType).toLowerCase() + ". Instala un complemento de catálogo compatible desde Ajustes."));
      status("No hay catálogos disponibles.");
      w.NotflixRemote.refresh();
      return;
    }
    status("Cargando catálogos de " + mediaLabel(selectedType).toLowerCase() + "…");
    entries.slice(0, 10).forEach(function (catalogEntry) {
      var shelf = node("section", "catalog-shelf");
      var heading = node("h2", "catalog-shelf-title", translateCatalogName(catalogEntry.catalog.name || "Catálogo"));
      var rail = node("div", "catalog-rail");
      shelf.appendChild(heading);
      shelf.appendChild(rail);
      root.appendChild(shelf);
      w.NotflixStremio.getCatalog(catalogEntry, {}, function (error, metas) {
        var count = 0;
        if (error) {
          rail.appendChild(node("p", "muted", "No se pudo cargar este catálogo: " + error.message));
          return;
        }
        metas = metas || [];
        for (var j = 0; j < metas.length && count < 24; j += 1) {
          if (!metas[j] || !metas[j].poster) continue;
          rail.appendChild(posterButton(metas[j], catalogEntry));
          count += 1;
        }
        if (!count) rail.appendChild(node("p", "muted", "Este catálogo no tiene carátulas disponibles."));
        if (w.NotflixRemote) w.NotflixRemote.refresh();
      });
    });
    status(entries.length + " catálogos disponibles · mostrando los primeros " + Math.min(entries.length, 10) + ".");
    w.NotflixRemote.refresh();
  }
  function renderHomeRail(id, type) {
    var root = byId(id), all = w.NotflixStremio.getCatalogs(), entry = null, i;
    if (!root) return;
    root.innerHTML = "";
    for (i = 0; i < all.length; i += 1) {
      if (all[i].catalog && all[i].catalog.type === type) { entry = all[i]; break; }
    }
    if (!entry) {
      root.appendChild(node("p", "home-rail-status", "No hay catálogos de " + (type === "series" ? "series" : "películas") + ". Añade un complemento desde Ajustes."));
      return;
    }
    w.NotflixStremio.getCatalog(entry, {}, function (error, metas) {
      if (error) { root.appendChild(node("p", "home-rail-status", "No se pudo cargar el catálogo: " + error.message)); return; }
      var count = 0;
      (metas || []).forEach(function (meta) {
        if (!meta || !meta.poster || count >= 12) return;
        var button = posterButton(meta, entry);
        button.className = "home-poster";
        root.appendChild(button);
        count += 1;
      });
      if (!count) root.appendChild(node("p", "home-rail-status", "Este catálogo no tiene carteles disponibles."));
      if (w.NotflixRemote) w.NotflixRemote.refresh();
    });
  }
  function renderHome() {
    var root = byId("home-addon-shelves"), all = w.NotflixStremio.getCatalogs();
    if (!root) return;
    root.innerHTML = "";
    if (!all.length) {
      root.appendChild(node("p", "home-rail-status", "No hay catálogos Stremio instalados. Añade un complemento desde Ajustes."));
      return;
    }
    all.slice(0, 12).forEach(function (entry) {
      var shelf = node("section", "catalog-shelf");
      var heading = node("h2", "catalog-shelf-title", translateCatalogName(entry.catalog.name || "Catálogo") + " · " + (entry.catalog.type === "series" ? "Series" : "Películas"));
      var rail = node("div", "catalog-rail");
      shelf.appendChild(heading); shelf.appendChild(rail); root.appendChild(shelf);
      w.NotflixStremio.getCatalog(entry, {}, function (error, metas) {
        var count = 0;
        if (error) { rail.appendChild(node("p", "home-rail-status", error.message)); return; }
        (metas || []).forEach(function (meta) {
          if (!meta || !meta.poster || count >= 18) return;
          rail.appendChild(posterButton(meta, entry, function () { if (w.NotflixApp) w.NotflixApp.showView("home", true); })); count += 1;
        });
        if (!count) rail.appendChild(node("p", "home-rail-status", "Este catálogo no tiene carteles disponibles."));
        if (w.NotflixRemote) w.NotflixRemote.refresh();
      });
    });
  }
  function resolveImdb(meta, done) {
    var direct = meta.imdb_id || (/^tt\d+$/.test(meta.id || "") ? meta.id : "");
    if (direct) { done(null, direct); return; }
    var match = /^tmdb:(\d+)$/.exec(meta.id || "");
    var key = "";
    try { key = w.localStorage.getItem("notflix.webos.tmdb.apiKey") || ""; } catch (ignore) {}
    if (!match || !key) { done(new Error("No hay IMDb ID y no se ha configurado una API key TMDB para resolverlo.")); return; }
    var kind = current.catalog.type === "series" ? "tv" : "movie";
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "https://api.themoviedb.org/3/" + kind + "/" + match[1] + "/external_ids?api_key=" + encodeURIComponent(key), true);
    xhr.timeout = 12000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      if (xhr.status >= 200 && xhr.status < 300) {
        try { var data = JSON.parse(xhr.responseText); if (data.imdb_id) done(null, data.imdb_id); else done(new Error("TMDB no devuelve un IMDb ID para este título.")); }
        catch (e) { done(new Error("No se pudo interpretar la respuesta de TMDB.")); }
      } else done(new Error(xhr.status ? "TMDB respondió HTTP " + xhr.status + "." : "No se pudo conectar con TMDB (red/CORS/TLS)."));
    };
    xhr.onerror = function () { done(new Error("Error de red o CORS al resolver el IMDb ID en TMDB.")); };
    xhr.ontimeout = function () { done(new Error("TMDB ha tardado demasiado en resolver el identificador.")); };
    xhr.send(null);
  }
  function isTorrent(stream) {
    return !!(stream.infoHash || stream.info_hash || stream.infohash || (stream.url && /^magnet:/i.test(stream.url)));
  }
  function showMeta(meta) {
    var root = byId("stremio-catalog-results"), card = node("div", "catalog-detail");
    byId("stremio-catalog-list").style.display = "none";
    root.innerHTML = "";
    card.appendChild(node("h2", "", meta.name || "Sin título"));
    var ratingLine = node("p", "catalog-meta", (current.catalog.type === "series" ? "Serie" : "Película") +
      (meta.releaseInfo ? " · " + meta.releaseInfo : "") + (meta.imdbRating ? " · ★ IMDb " + meta.imdbRating : " · IMDb: consultando…"));
    card.appendChild(ratingLine);
    if (!meta.imdbRating) {
      resolveImdb(meta, function (idError, imdb) {
        if (idError) { ratingLine.textContent = ratingLine.textContent.replace("IMDb: consultando…", "IMDb: sin puntuación disponible"); return; }
        var ratingRequest = new XMLHttpRequest();
        ratingRequest.open("GET", "https://v3-cinemeta.strem.io/meta/" + (current.catalog.type === "series" ? "series" : "movie") + "/" + encodeURIComponent(imdb) + ".json", true);
        ratingRequest.timeout = 12000;
        ratingRequest.onreadystatechange = function () {
          if (ratingRequest.readyState !== 4) return;
          try {
            var ratingData = JSON.parse(ratingRequest.responseText), score = ratingData && ratingData.meta && ratingData.meta.imdbRating;
            ratingLine.textContent = ratingRequest.status >= 200 && ratingRequest.status < 300 && score && Number(score) > 0
              ? (current.catalog.type === "series" ? "Serie" : "Película") + (meta.releaseInfo ? " · " + meta.releaseInfo : "") + " · ★ IMDb " + Number(score).toFixed(1) + "/10"
              : (current.catalog.type === "series" ? "Serie" : "Película") + (meta.releaseInfo ? " · " + meta.releaseInfo : "") + " · IMDb: sin puntuación disponible";
          } catch (ignore) { ratingLine.textContent = "IMDb: sin puntuación disponible"; }
        };
        ratingRequest.onerror = function () { ratingLine.textContent = "IMDb: sin puntuación disponible"; };
        ratingRequest.ontimeout = function () { ratingLine.textContent = "IMDb: sin puntuación disponible"; };
        ratingRequest.send(null);
      });
    }
    if (meta.poster) { var poster = node("img", "detail-poster"); poster.src = meta.poster; poster.alt = ""; card.appendChild(poster); }
    card.appendChild(node("p", "catalog-overview", meta.description || meta.plot || "Sin sinopsis disponible."));
    if (meta.genres && meta.genres.length) card.appendChild(node("p", "catalog-meta", "Géneros: " + meta.genres.join(", ")));
    var sourceBox = node("div", "catalog-stream-results");
    var back = node("button", "catalog-select", "Volver al catálogo");
    back.addEventListener("click", function () { if (w.NotflixApp) w.NotflixApp.handleBack(); else if (currentBack) currentBack(); else renderCatalogList(); });
    var seasonSelect = null, episodeSelect = null, selectedSeason = 1, selectedEpisode = 1, tmdbSeriesId = null;
    if (current.catalog.type === "series") {
      var seasonLabel = node("p", "catalog-meta", "Temporada"), episodeLabel = node("p", "catalog-meta", "Episodio");
      seasonSelect = node("select", "catalog-select"); episodeSelect = node("select", "catalog-select");
      card.appendChild(seasonLabel); card.appendChild(seasonSelect); card.appendChild(episodeLabel); card.appendChild(episodeSelect);
      sourceBox.textContent = "Cargando temporadas…";
      function loadEpisodes(seasonNumber) {
        episodeSelect.innerHTML = ""; episodeSelect.disabled = true; sources.disabled = true;
        var key = ""; try { key = w.localStorage.getItem("notflix.webos.tmdb.apiKey") || ""; } catch (ignore) {}
        var xhr = new XMLHttpRequest();
        xhr.open("GET", "https://api.themoviedb.org/3/tv/" + tmdbSeriesId + "/season/" + seasonNumber + "?api_key=" + encodeURIComponent(key) + "&language=es-ES", true);
        xhr.timeout = 12000;
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;
          var episodes = [];
          if (xhr.status >= 200 && xhr.status < 300) { try { episodes = JSON.parse(xhr.responseText).episodes || []; } catch (ignore) {} }
          episodes.forEach(function (ep) { var opt = node("option", "", "E" + ep.episode_number + " · " + (ep.name || "Episodio " + ep.episode_number)); opt.value = String(ep.episode_number); episodeSelect.appendChild(opt); });
          if (!episodes.length) { var opt = node("option", "", "Episodio 1"); opt.value = "1"; episodeSelect.appendChild(opt); }
          episodeSelect.disabled = false; sources.disabled = false; selectedEpisode = Number(episodeSelect.value) || 1;
          sourceBox.textContent = "Selecciona el episodio y pulsa Buscar fuentes.";
          w.NotflixRemote.refresh();
        };
        xhr.onerror = function () { episodeSelect.disabled = false; sources.disabled = false; sourceBox.textContent = "No se pudieron cargar los episodios de TMDB."; };
        xhr.ontimeout = xhr.onerror; xhr.send(null);
      }
      function loadSeasons() {
        var key = ""; try { key = w.localStorage.getItem("notflix.webos.tmdb.apiKey") || ""; } catch (ignore) {}
        var match = /^tmdb:(\d+)$/.exec(meta.id || ""), directId = match ? match[1] : "";
        function gotId(id) {
          if (!id) { sourceBox.textContent = "No se pudo resolver el ID de TMDB para cargar las temporadas. Configura la API key TMDB."; return; }
          tmdbSeriesId = id;
          var xhr = new XMLHttpRequest();
          xhr.open("GET", "https://api.themoviedb.org/3/tv/" + id + "?api_key=" + encodeURIComponent(key) + "&language=es-ES", true);
          xhr.timeout = 12000;
          xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            if (xhr.status < 200 || xhr.status >= 300) { sourceBox.textContent = "TMDB no pudo cargar las temporadas."; return; }
            var seasons = []; try { seasons = JSON.parse(xhr.responseText).seasons || []; } catch (ignore) {}
            seasons.filter(function (season) { return Number(season.season_number) > 0; }).forEach(function (season) {
              var opt = node("option", "", "Temporada " + season.season_number); opt.value = String(season.season_number); seasonSelect.appendChild(opt);
            });
            if (!seasonSelect.options.length) { var opt = node("option", "", "Temporada 1"); opt.value = "1"; seasonSelect.appendChild(opt); }
            selectedSeason = Number(seasonSelect.value) || 1; loadEpisodes(selectedSeason);
          };
          xhr.onerror = function () { sourceBox.textContent = "Error de red al cargar las temporadas."; }; xhr.ontimeout = xhr.onerror; xhr.send(null);
        }
        if (directId) { gotId(directId); return; }
        var imdb = meta.imdb_id || (/^tt\d+$/.test(meta.id || "") ? meta.id : "");
        if (!imdb || !key) { sourceBox.textContent = "Falta el identificador TMDB/IMDb o la API key TMDB para elegir episodio."; return; }
        var find = new XMLHttpRequest(); find.open("GET", "https://api.themoviedb.org/3/find/" + encodeURIComponent(imdb) + "?external_source=imdb_id&api_key=" + encodeURIComponent(key), true);
        find.timeout = 12000; find.onreadystatechange = function () { if (find.readyState !== 4) return; try { var data = JSON.parse(find.responseText); gotId(data.tv_results && data.tv_results[0] && data.tv_results[0].id); } catch (ignore) { sourceBox.textContent = "No se pudo resolver la serie en TMDB."; } };
        find.onerror = function () { sourceBox.textContent = "Error de red al resolver la serie en TMDB."; }; find.ontimeout = find.onerror; find.send(null);
      }
      seasonSelect.addEventListener("change", function () { selectedSeason = Number(seasonSelect.value) || 1; loadEpisodes(selectedSeason); });
      episodeSelect.addEventListener("change", function () { selectedEpisode = Number(episodeSelect.value) || 1; });
      loadSeasons();
    }
    var sources = node("button", "primary-button", current.catalog.type === "series" ? "Buscar fuentes del episodio" : "Buscar fuentes");
    sources.addEventListener("click", function () {
      sources.disabled = true; sourceBox.textContent = "Resolviendo identificador IMDb…";
      resolveImdb(meta, function (idError, imdb) {
        if (idError) { sourceBox.textContent = idError.message; sources.disabled = false; return; }
        if (current.catalog.type === "series") { selectedSeason = Number(seasonSelect.value) || 1; selectedEpisode = Number(episodeSelect.value) || 1; }
        sourceBox.textContent = "Consultando complementos para " + imdb + (current.catalog.type === "series" ? " · T" + selectedSeason + "E" + selectedEpisode : "") + "…";
        var type = current.catalog.type === "series" ? "tv" : "movie";
        var episodeTag = current.catalog.type === "series" ? " · T" + selectedSeason + "E" + selectedEpisode : "";
        var watchMedia = { provider:"stremio", type:type, id:String(meta.id || imdb), imdbId:imdb, season:selectedSeason, episode:selectedEpisode, title:(meta.name || "Sin título") + episodeTag, poster:meta.poster || "", addonId:current.addon.id, catalogId:current.catalog.id, catalogType:current.catalog.type, meta:meta };
        w.NotflixStremio.getStreams(type, imdb, selectedSeason, selectedEpisode, function (error, streams, warnings) {
          sourceBox.innerHTML = "";
          if (error) sourceBox.textContent = error.message;
          else if (!streams.length) sourceBox.textContent = "Los complementos no han devuelto fuentes para este episodio.";
          else {
            sourceBox.appendChild(node("p", "catalog-meta", streams.length + " fuente(s) recibidas" + episodeTag + "."));
            streams.forEach(function (stream) {
              var row = node("div", "catalog-stream");
              row.appendChild(node("p", "catalog-meta", (stream.name || stream._addonName || "Fuente") + (stream.title ? " · " + stream.title : "")));
              var details = [stream.quality, stream.behaviorHints && stream.behaviorHints.notWebReady ? "No preparado para web" : "", isTorrent(stream) ? "BitTorrent" : "HTTP"].filter(Boolean).join(" · ");
              if (details) row.appendChild(node("p", "catalog-overview", details));
              if (stream.url && /^https?:\/\//i.test(stream.url)) { var play = node("button", "catalog-select", "Reproducir"); play.addEventListener("click", function () { w.NotflixPlayer.play(stream.url, undefined, watchMedia); }); row.appendChild(play); }
              else if (isTorrent(stream)) { var torrentPlay = node("button", "catalog-select", "Reproducir torrent"); torrentPlay.addEventListener("click", function () { w.NotflixPlayer.playTorrent(stream, watchMedia); }); row.appendChild(torrentPlay); }
              else row.appendChild(node("p", "catalog-overview", "Esta fuente no contiene una URL reproducible."));
              sourceBox.appendChild(row);
            });
            if (warnings && warnings.length) sourceBox.appendChild(node("p", "catalog-overview", "Avisos: " + warnings.join(" | ")));
          }
          sources.disabled = false; w.NotflixRemote.refresh();
        });
      });
    });
    var favoriteMedia = { provider:"stremio", type:current.catalog.type === "series" ? "tv" : "movie", id:String(meta.id || ""), imdbId:meta.imdb_id || (/^tt\\d+$/.test(meta.id || "") ? meta.id : ""), title:meta.name || "Sin título", poster:meta.poster || "", addonId:current.addon.id, catalogId:current.catalog.id, catalogType:current.catalog.type, meta:meta };
    var favoriteButton = node("button", "catalog-select favorite-toggle");
    function refreshFavoriteButton() { favoriteButton.textContent = w.NotflixFavorites && w.NotflixFavorites.has(favoriteMedia) ? "♥ Quitar de favoritos" : "♡ Añadir a favoritos"; }
    refreshFavoriteButton();
    favoriteButton.addEventListener("click", function () { if (w.NotflixFavorites) w.NotflixFavorites.toggle(favoriteMedia); refreshFavoriteButton(); });
    card.appendChild(favoriteButton); card.appendChild(sources); card.appendChild(sourceBox); card.appendChild(back); root.appendChild(card);
    status("Ficha del catálogo. Buscando fuentes automáticamente…");
    w.NotflixRemote.refresh();
    w.setTimeout(function () { var activeView = byId("view-search"); if (activeView && activeView.classList.contains("active") && current.catalog.type !== "series") sources.click(); }, 1200);
  }
  function openResume(media) {
    var entries = w.NotflixStremio && w.NotflixStremio.getCatalogs ? w.NotflixStremio.getCatalogs() : [], i, entry;
    for (i = 0; i < entries.length; i++) {
      entry = entries[i];
      if (entry.addon && entry.catalog && entry.addon.id === media.addonId && entry.catalog.id === media.catalogId && entry.catalog.type === media.catalogType) {
        var resumeMeta = media.meta || { id:media.id, name:media.title, poster:media.poster };
        if (media.imdbId) resumeMeta.imdb_id = media.imdbId;
        if (w.NotflixApp) w.NotflixApp.showView("search", true);
        var panel = byId("stremio-catalog-panel"), list = byId("stremio-catalog-list"), searchResults = byId("search-results-section");
        if (panel) panel.style.display = "block";
        if (list) list.style.display = "none";
        if (searchResults) searchResults.style.display = "none";
        openMeta(entry, resumeMeta, function () { if (w.NotflixApp) w.NotflixApp.showView("home", true); });
        return;
      }
    }
    if (w.NotflixApp) w.NotflixApp.showView("home");
    status("El complemento que proporcionó este título ya no está instalado. Vuelve a instalarlo para continuar.");
  }
  function openMeta(entry, meta, backCallback) { current = entry; currentExtra = {}; lastMetas = [meta]; byId("stremio-catalog-list").style.display = "none"; currentBack = backCallback || renderCatalogList; if (w.NotflixApp) w.NotflixApp.pushBack(currentBack); showMeta(meta); }
  function init() {
    renderCatalogList();
    byId("stremio-catalog-refresh").addEventListener("click", renderCatalogList);
  }
  function openFavorite(media) {
    var entries = w.NotflixStremio && w.NotflixStremio.getCatalogs ? w.NotflixStremio.getCatalogs() : [];
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      if (entry.addon && entry.catalog && entry.addon.id === media.addonId && entry.catalog.id === media.catalogId && entry.catalog.type === media.catalogType) {
        if (w.NotflixApp) w.NotflixApp.showView("search", true);
        byId("stremio-catalog-panel").style.display = "block"; byId("search-results-section").style.display = "none";
        openMeta(entry, media.meta || { id:media.id, name:media.title, poster:media.poster, imdb_id:media.imdbId }, function () { if (w.NotflixApp) w.NotflixApp.showView("favorites", true); });
        return;
      }
    }
    status("El complemento de este favorito ya no está instalado.");
  }
  w.NotflixStremioCatalogs = { init: init, refresh: renderCatalogList, renderHome: renderHome, openMeta: openMeta, openResume: openResume, openFavorite: openFavorite };
}(window, document));
