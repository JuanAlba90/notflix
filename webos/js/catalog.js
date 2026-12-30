(function (w, d) {
  "use strict";
  var KEY = "notflix.webos.tmdb.apiKey";
  var type = "movie";
  var request = null;
  var lastResults = [];
  var searchSequence = 0;
  var lastFocusedIndex = 0;
  var MAX_SEARCH_RESULTS = 12;
  var MAX_SEARCH_ADDONS = 6;
  var MAX_BROWSE_ITEMS = 12;
  var browseMode = false;
  function byId(id) { return d.getElementById(id); }
  function clean(value) { return String(value || "").replace(/^\s+|\s+$/g, ""); }
  function status(message) { var a=byId("catalog-status"),b=byId("catalog-browse-status"); if(a)a.textContent=message; if(b)b.textContent=message; }
  function apiKey() { return clean(w.localStorage.getItem(KEY)); }
  function requestJson(url, done) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", url, true);
    xhr.timeout = 15000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) { return; }
      if (xhr.status >= 200 && xhr.status < 300) {
        try { done(null, JSON.parse(xhr.responseText)); }
        catch (e) { done(new Error("La respuesta de TMDB no es JSON válido.")); }
      } else {
        var message = "TMDB respondió HTTP " + xhr.status + ".";
        try {
          var body = JSON.parse(xhr.responseText);
          if (body.status_message) { message += " " + body.status_message; }
        } catch (ignore) {}
        done(new Error(message));
      }
    };
    xhr.onerror = function () { done(new Error("Error de red o CORS al conectar con TMDB.")); };
    xhr.ontimeout = function () { done(new Error("TMDB ha tardado demasiado en responder.")); };
    try { xhr.send(null); } catch (e) { done(e); }
    return xhr;
  }
  function escapeText(value) { return String(value || ""); }
  function render(items) {
    var node = byId(browseMode ? "browse-results" : "catalog-results"), i;
    node.innerHTML = "";
    node.className = "catalog-poster-grid";
    var resultSection = byId(browseMode ? "browse-results-section" : "search-results-section");
    if (resultSection) resultSection.style.display = "block";
    lastResults = items.slice(0);
    if (!items.length) {
      node.textContent = "No se han encontrado resultados. Comprueba el texto o los catálogos instalados.";
      status("Sin resultados.");
      w.NotflixRemote.refresh();
      return;
    }
    for (i = 0; i < items.length; i += 1) {
      (function (item) {
        var button = d.createElement("button"), poster = d.createElement("img");
        var title = item.title || item.name || "Abrir título";
        var posterUrl = item.poster_path ? "https://image.tmdb.org/t/p/w342" + item.poster_path : item.poster || "";
        button.className = "catalog-poster"; button.type = "button";
        button.setAttribute("aria-label", title); button.setAttribute("title", title);
        if (posterUrl) { poster.alt = ""; if (w.NotflixPerformance) w.NotflixPerformance.lazyImage(poster, posterUrl); else poster.src = posterUrl; }
        else { poster.className = "poster-missing"; poster.alt = "Sin cartel"; }
        button.appendChild(poster);
        var caption = d.createElement("span"); caption.className = "catalog-poster-caption"; caption.textContent = title;
        button.appendChild(caption);
        var release = item.release_date || item.first_air_date || "", posterMeta = [];
        if (release) { posterMeta.push(release.substring(0, 4)); }
        if (item.vote_average && Number(item.vote_average) > 0) { posterMeta.push("★ " + Number(item.vote_average).toFixed(1)); }
        if (posterMeta.length) { var metaLabel = d.createElement("span"); metaLabel.className = "catalog-poster-meta"; metaLabel.textContent = posterMeta.join("  ·  "); button.appendChild(metaLabel); }
        button.addEventListener("click", function () {
          lastFocusedIndex = Array.prototype.indexOf.call(node.querySelectorAll(".catalog-poster"), button);
          if (item._stremioEntry) {
            var list = byId("stremio-catalog-list"), panel = byId("stremio-catalog-panel"), resultSection = byId("search-results-section");
            if (list) list.style.display = "none";
            if (panel) panel.style.display = "block";
            if (resultSection) resultSection.style.display = "none";
            w.NotflixStremioCatalogs.openMeta(item._stremioEntry, item, function () {
              if (w.NotflixApp) w.NotflixApp.showView("search", true);
              var listNode = byId("stremio-catalog-list"), panelNode = byId("stremio-catalog-panel"), resultNode = byId("search-results-section");
              if (listNode) listNode.style.display = "none";
              if (panelNode) panelNode.style.display = "none";
              if (resultNode) resultNode.style.display = "block";
              render(lastResults);
              var posters = byId("catalog-results").querySelectorAll(".catalog-poster");
              if (posters.length) posters[Math.min(lastFocusedIndex, posters.length - 1)].focus();
            });
            return;
          }
          var detailType = type;
          var detailUrl = "https://api.themoviedb.org/3/" + detailType + "/" + item.id +
            "?api_key=" + encodeURIComponent(apiKey()) + "&language=es-ES";
          status("Cargando ficha…");
          requestJson(detailUrl, function (error, detail) {
            if (error) { status(error.message); return; }
            showDetail(detail, detailType);
          });
        });
        node.appendChild(button);
      }(items[i]));
    }
    status(items.length + " resultado(s). Selecciona una carátula.");
    w.NotflixRemote.refresh();
  }
  function loadRelated(item, detailType, root) {
    var key = apiKey(), collected = [], pending = 2 + (detailType === "movie" && item.belongs_to_collection && item.belongs_to_collection.id ? 1 : 0), finished = false;
    root.innerHTML = "";
    root.appendChild(d.createElement("p")).textContent = "Buscando títulos relacionados…";
    if (!key) { root.innerHTML = ""; root.appendChild(d.createElement("p")).textContent = "Configura TMDB para ver recomendaciones."; return; }
    function finish(results, priority) {
      var i, candidate, seen = {}, unique = [];
      if (results && results.length) for (i = 0; i < results.length; i++) { candidate = results[i]; if (!candidate || !candidate.id || !candidate.poster_path || String(candidate.id) === String(item.id)) continue; if (!seen[candidate.id]) { seen[candidate.id] = true; unique.push(candidate); } }
      collected = priority ? unique.concat(collected) : collected.concat(unique); pending--; if (pending > 0 || finished) return; finished = true;
      var finalItems = [], ids = {};
      for (i = 0; i < collected.length && finalItems.length < 8; i++) { candidate = collected[i]; if (!ids[candidate.id]) { ids[candidate.id] = true; finalItems.push(candidate); } }
      root.innerHTML = "";
      if (!finalItems.length) { root.appendChild(d.createElement("p")).textContent = "No hay recomendaciones disponibles."; return; }
      finalItems.forEach(function (relatedItem) {
        var button = d.createElement("button"), img = d.createElement("img"), label = d.createElement("span");
        button.className = "related-poster"; button.type = "button"; button.setAttribute("aria-label", relatedItem.title || relatedItem.name || "Abrir título relacionado");
        img.alt = ""; if (w.NotflixPerformance) w.NotflixPerformance.lazyImage(img, "https://image.tmdb.org/t/p/w342" + relatedItem.poster_path); else img.src = "https://image.tmdb.org/t/p/w342" + relatedItem.poster_path; label.textContent = relatedItem.title || relatedItem.name || "Ver título";
        button.appendChild(img); button.appendChild(label);
        button.addEventListener("click", function () { var url = "https://api.themoviedb.org/3/" + detailType + "/" + relatedItem.id + "?api_key=" + encodeURIComponent(apiKey()) + "&language=es-ES"; requestJson(url, function (error, detail) { if (!error) showDetail(detail, detailType); }); });
        root.appendChild(button);
      });
      if (w.NotflixRemote) w.NotflixRemote.refresh();
    }
    function requestList(path) { requestJson("https://api.themoviedb.org/3/" + detailType + "/" + item.id + "/" + path + "?api_key=" + encodeURIComponent(key) + "&language=es-ES&page=1", function (error, data) { finish(!error && data && data.results ? data.results : []); }); }
    if (detailType === "movie" && item.belongs_to_collection && item.belongs_to_collection.id) { requestJson("https://api.themoviedb.org/3/collection/" + item.belongs_to_collection.id + "?api_key=" + encodeURIComponent(key) + "&language=es-ES", function (error, data) { finish(!error && data && data.parts ? data.parts : [], true); }); }
    requestList("recommendations"); requestList("similar");
  }
  function loadRelatedByImdb(imdb, mediaType, root) {
    var key = apiKey(); if (!key || !imdb) { root.innerHTML = ""; root.appendChild(d.createElement("p")).textContent = "No hay recomendaciones disponibles."; return; }
    requestJson("https://api.themoviedb.org/3/find/" + encodeURIComponent(imdb) + "?api_key=" + encodeURIComponent(key) + "&external_source=imdb_id", function (error, data) {
      var matches = !error && data && data[mediaType === "tv" ? "tv_results" : "movie_results"] || [];
      if (!matches.length) { root.innerHTML = ""; root.appendChild(d.createElement("p")).textContent = "No hay recomendaciones disponibles."; return; }
      requestJson("https://api.themoviedb.org/3/" + mediaType + "/" + matches[0].id + "?api_key=" + encodeURIComponent(key) + "&language=es-ES", function (detailError, detail) { if (detailError) { root.innerHTML = ""; root.appendChild(d.createElement("p")).textContent = "No se pudieron cargar recomendaciones."; return; } loadRelated(detail, mediaType, root); });
    });
  }
  function showDetail(item, detailType, onBack) {
    if (w.NotflixApp) w.NotflixApp.showView("detail", true);
    var node = byId("detail-content");
    var layout = d.createElement("div");
    var related = d.createElement("aside");
    var card = d.createElement("div");
    layout.className = "catalog-detail-layout";
    related.className = "catalog-related";
    related.appendChild(d.createElement("h3")).textContent = "Relacionadas";
    var title = d.createElement("h2");
    var overview = d.createElement("p");
    var meta = d.createElement("p");
    var back = d.createElement("button");
    var date = item.release_date || item.first_air_date || "";
    node.innerHTML = "";
    node.className = "catalog-detail-mode";
    card.className = "catalog-detail";
    var hero = d.createElement("section"), heroInfo = d.createElement("div"), actions = d.createElement("div");
    hero.className = "detail-hero"; heroInfo.className = "detail-hero-info"; actions.className = "detail-actions";
    if (item.backdrop_path) hero.style.backgroundImage = "linear-gradient(90deg,rgba(8,10,14,.98) 0%,rgba(8,10,14,.86) 54%,rgba(8,10,14,.25) 100%),linear-gradient(0deg,rgba(8,10,14,.96),rgba(8,10,14,.08)),url(https://image.tmdb.org/t/p/w1280" + item.backdrop_path + ")";
    title.textContent = item.title || item.name || "Sin título";
    meta.className = "catalog-meta";
    meta.textContent = (detailType === "movie" ? "Película" : "Serie") +
      (date ? " · " + date.substring(0, 4) : "") +
      (item.vote_average ? " · Nota TMDB: " + item.vote_average + "/10" : "");
    var imdbRatingNode = d.createElement("span");
    imdbRatingNode.className = "catalog-meta imdb-rating";
    imdbRatingNode.textContent = "IMDb: consultando…";
    overview.textContent = item.overview || "Sin sinopsis disponible.";
    overview.className = "catalog-overview";
    back.className = "catalog-select";
    back.textContent = browseMode ? "Volver al catálogo" : "Volver a resultados";
    function restoreResults() { var resultsNode = byId(browseMode ? "browse-results" : "catalog-results"); if (resultsNode) resultsNode.className = "catalog-poster-grid"; if (w.NotflixApp) w.NotflixApp.showView(browseMode ? "catalog" : "search", true); render(lastResults); var posters = resultsNode ? resultsNode.querySelectorAll(".catalog-poster") : []; if (posters.length) posters[Math.min(lastFocusedIndex, posters.length - 1)].focus(); }
    back.addEventListener("click", function () { if (w.NotflixApp) w.NotflixApp.handleBack(); else restoreResults(); });
    if (w.NotflixApp) w.NotflixApp.pushBack(onBack || restoreResults);
    var favoriteButton = d.createElement("button");
    favoriteButton.className = "catalog-select favorite-toggle";
    function refreshFavoriteButton() {
      var favoriteMedia = { provider:"tmdb", type:detailType, id:String(item.id), tmdbId:String(item.id), title:item.title || item.name || "Sin título", poster:item.poster_path ? "https://image.tmdb.org/t/p/w342" + item.poster_path : "" };
      favoriteButton.textContent = w.NotflixFavorites && w.NotflixFavorites.has(favoriteMedia) ? "♥ Quitar de favoritos" : "♡ Añadir a favoritos";
      favoriteButton.onclick = function () { if (w.NotflixFavorites) w.NotflixFavorites.toggle(favoriteMedia); refreshFavoriteButton(); };
    }
    refreshFavoriteButton();
    heroInfo.appendChild(title); heroInfo.appendChild(meta); heroInfo.appendChild(imdbRatingNode); heroInfo.appendChild(overview);
    if (item.poster_path) {
      var poster = d.createElement("img");
      poster.className = "detail-poster";
      poster.src = "https://image.tmdb.org/t/p/w500" + item.poster_path;
      poster.alt = "";
      hero.appendChild(poster);
    }
    var genreList = d.createElement("div"); genreList.className = "detail-genres";
    (item.genres || []).forEach(function (genre) { var chip = d.createElement("span"); chip.className = "detail-genre"; chip.textContent = genre.name || genre; genreList.appendChild(chip); });
    heroInfo.appendChild(genreList); hero.appendChild(heroInfo);
    actions.appendChild(favoriteButton);
    var trailerPanel = d.createElement("div"); trailerPanel.className = "detail-trailer-panel"; trailerPanel.style.display = "none";
    if (detailType !== "tv" && w.NotflixWatchProgress) {
      var progressMedia = { provider:"tmdb", type:detailType, id:String(item.id), tmdbId:String(item.id), title:item.title || item.name || "Sin título", poster:item.poster_path ? "https://image.tmdb.org/t/p/w342" + item.poster_path : "" };
      if (w.NotflixWatchProgress.get(progressMedia)) {
        var removeResumeButton = d.createElement("button");
        removeResumeButton.className = "catalog-select resume-remove-detail";
        removeResumeButton.type = "button";
        removeResumeButton.textContent = "Quitar de Seguir viendo";
        removeResumeButton.addEventListener("click", function () {
          w.NotflixWatchProgress.remove(progressMedia);
          removeResumeButton.textContent = "Quitada de Seguir viendo";
          removeResumeButton.disabled = true;
        });
        actions.appendChild(removeResumeButton);
      }
    }
    var streamsButton = d.createElement("button");
    var streamsOutput = d.createElement("div");
    var seasonSelect = null, episodeSelect = null, selectedSeason = 1, selectedEpisode = 1;
    streamsButton.className = "catalog-select detail-source-search";
    streamsButton.textContent = "Buscar fuentes en complementos";
    streamsOutput.className = "catalog-stream-results";
    if (detailType === "tv") {
      var seasonLabel = d.createElement("label"), episodeLabel = d.createElement("label");
      seasonSelect = d.createElement("select"); episodeSelect = d.createElement("select");
      seasonLabel.className = "catalog-meta"; seasonLabel.textContent = "Temporada";
      episodeLabel.className = "catalog-meta"; episodeLabel.textContent = "Episodio";
      seasonSelect.className = "catalog-select"; episodeSelect.className = "catalog-select";
      (item.seasons || []).filter(function (season) { return Number(season.season_number) > 0; }).forEach(function (season) {
        var option = d.createElement("option"); option.value = String(season.season_number);
        option.textContent = "Temporada " + season.season_number; seasonSelect.appendChild(option);
      });
      if (!seasonSelect.options.length) {
        var missing = d.createElement("option"); missing.value = "1"; missing.textContent = "Temporada 1"; seasonSelect.appendChild(missing);
      }
      selectedSeason = Number(seasonSelect.value) || 1;
      function loadEpisodes(seasonNumber, chooseFirst) {
        episodeSelect.innerHTML = "";
        if (!apiKey()) {
          var unavailable = d.createElement("option"); unavailable.value = "1"; unavailable.textContent = "Episodios no disponibles sin TMDB"; episodeSelect.appendChild(unavailable);
          episodeSelect.disabled = true; streamsButton.disabled = true;
          streamsOutput.textContent = "Configura TMDB en Ajustes para cargar los episodios de esta serie.";
          return;
        }
        episodeSelect.disabled = true;
        streamsButton.disabled = true;
        requestJson("https://api.themoviedb.org/3/tv/" + item.id + "/season/" + seasonNumber + "?api_key=" + encodeURIComponent(apiKey()) + "&language=es-ES", function (episodeError, seasonData) {
          var episodes = !episodeError && seasonData && seasonData.episodes || [];
          episodes.forEach(function (episode) {
            var option = d.createElement("option"); option.value = String(episode.episode_number);
            option.textContent = "E" + episode.episode_number + " · " + (episode.name || "Episodio " + episode.episode_number);
            episodeSelect.appendChild(option);
          });
          if (!episodes.length) {
            var option = d.createElement("option"); option.value = "1"; option.textContent = episodeError ? "No se pudieron cargar episodios" : "Episodio 1";
            episodeSelect.appendChild(option);
          }
          episodeSelect.disabled = false; streamsButton.disabled = false;
          selectedEpisode = Number(episodeSelect.value) || 1;
          if (chooseFirst) { streamsOutput.textContent = "Buscando fuentes del episodio seleccionado…"; streamsButton.click(); }
          w.NotflixRemote.refresh();
        });
      }
      seasonSelect.addEventListener("change", function () {
        selectedSeason = Number(seasonSelect.value) || 1;
        loadEpisodes(selectedSeason, true);
      });
      episodeSelect.addEventListener("change", function () { selectedEpisode = Number(episodeSelect.value) || 1; });
      card.appendChild(seasonLabel); card.appendChild(seasonSelect);
      card.appendChild(episodeLabel); card.appendChild(episodeSelect);
      loadEpisodes(selectedSeason, true);
      streamsButton.textContent = "Buscar fuentes del episodio";
    }
    streamsButton.addEventListener("click", function () {
      if (!apiKey()) { streamsOutput.textContent = "Configura TMDB en Ajustes para resolver el identificador IMDb y buscar fuentes de este título."; return; }
      var automaticRetry = streamsButton.getAttribute("data-auto-retry") !== "done";
      var resourceType = detailType === "tv" ? "tv" : "movie";
      if (detailType === "tv") { selectedSeason = Number(seasonSelect.value) || 1; selectedEpisode = Number(episodeSelect.value) || 1; }
      streamsButton.disabled = true;
      streamsOutput.textContent = "Obteniendo identificador IMDb…";
      var externalUrl = "https://api.themoviedb.org/3/" + detailType + "/" + item.id +
        "/external_ids?api_key=" + encodeURIComponent(apiKey());
      requestJson(externalUrl, function (externalError, external) {
        if (externalError) { streamsOutput.textContent = externalError.message; streamsButton.disabled = false; return; }
        if (!external || !external.imdb_id) {
          streamsOutput.textContent = "TMDB no proporciona un identificador IMDb para este título.";
          streamsButton.disabled = false; return;
        }
        if (!w.NotflixStremio) {
          streamsOutput.textContent = "El módulo de complementos Stremio no está disponible.";
          streamsButton.disabled = false; return;
        }
        var episodeLabelText = detailType === "tv" ? " · T" + selectedSeason + "E" + selectedEpisode : "";
        streamsOutput.textContent = "Consultando complementos para " + external.imdb_id + episodeLabelText + "…";
        var watchMedia = { provider:"tmdb", type:detailType, id:String(item.id), tmdbId:String(item.id), imdbId:external.imdb_id, season:selectedSeason, episode:selectedEpisode, title:(item.title || item.name || "Sin título") + episodeLabelText, poster:item.poster_path ? "https://image.tmdb.org/t/p/w342" + item.poster_path : "" };
        w.NotflixStremio.getStreams(resourceType, external.imdb_id, selectedSeason, selectedEpisode, function (streamError, streams, warnings) {
          streamsOutput.innerHTML = "";
          if (streamError && automaticRetry) { streamsButton.setAttribute("data-auto-retry", "done"); streamsOutput.textContent = "La primera consulta falló. Reintentando automáticamente…"; w.setTimeout(function () { streamsButton.click(); }, 1800); }
          else if (streamError) streamsOutput.textContent = streamError.message;
          else if (!streams.length) streamsOutput.textContent = "Los complementos no han devuelto fuentes para este episodio.";
          else {
            var buckets = { "4k": [], "1080p": [], "720p": [], "other": [], "unknown": [] };
            var trailers = [];
            var resolutionLabels = { "4k": "4K", "1080p": "1080p", "720p": "720p", "other": "Otras", "unknown": "Sin identificar" };
            function youtubeId(stream) {
              var id = stream && (stream.ytId || stream.yt_id || stream.youtubeId || stream.youtube_id);
              var url = stream && stream.url;
              if (!id && url && /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)/i.test(url)) {
                var match = url.match(/(?:[?&]v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/i);
                if (match) id = match[1];
              }
              return id ? String(id).replace(/[^A-Za-z0-9_-]/g, "") : "";
            }
            streams.forEach(function (stream) {
              var videoId = youtubeId(stream);
              if (videoId) { stream._notflixYoutubeId = videoId; trailers.push(stream); return; }
              var text = [stream.name, stream.title, stream.description, stream.quality, stream.resolution,
                stream.release, stream.filename, stream.height,
                stream.behaviorHints && stream.behaviorHints.filename].join(" ").toLowerCase();
              var resolution = "unknown";
              if (/(^|[^a-z0-9])(4k|2160p?|uhd|ultra[ -]?hd)([^a-z0-9]|$)/i.test(text)) resolution = "4k";
              else if (/(^|[^a-z0-9])(1080p?|1080i|full[ -]?hd|fhd)([^a-z0-9]|$)/i.test(text)) resolution = "1080p";
              else if (/(^|[^a-z0-9])(720p?|720i)([^a-z0-9]|$)/i.test(text)) resolution = "720p";
              else if (/(^|[^a-z0-9])(1440p?|576p?|576i|480p?|480i|360p?|240p?|sd|dvd)([^a-z0-9]|$)/i.test(text)) resolution = "other";
              stream._notflixResolution = resolution;
              buckets[resolution].push(stream);
            });
            var activeTab = buckets["1080p"].length ? "1080p" :
              buckets["4k"].length ? "4k" : buckets["720p"].length ? "720p" :
              buckets.other.length ? "other" : "unknown";
            var tabs = d.createElement("div"), list = d.createElement("div"), summary = d.createElement("p");
            tabs.className = "source-resolution-tabs"; list.className = "source-resolution-list"; summary.className = "catalog-meta";
            if (trailers.length) {
              var trailerHeading = d.createElement("h3"); trailerHeading.className = "detail-section-title";
              trailerHeading.textContent = detailType === "tv" ? "Tráilers y resúmenes" : "Tráiler";
              var trailerButtons = d.createElement("div"); trailerButtons.className = "detail-trailer-buttons";
              trailers.forEach(function (stream, index) {
                var trailerButton = d.createElement("button");
                trailerButton.className = "catalog-select detail-trailer-button";
                trailerButton.textContent = stream.title || stream.name || (detailType === "tv" ? "Tráiler / resumen " + (index + 1) : "Ver tráiler");
                trailerButton.addEventListener("click", function () {
                  trailerPanel.innerHTML = "";
                  var close = d.createElement("button"); close.className = "catalog-select"; close.textContent = "Cerrar tráiler";
                  close.addEventListener("click", function () { trailerPanel.style.display = "none"; trailerPanel.innerHTML = ""; });
                  var frame = d.createElement("iframe"); frame.className = "detail-trailer-frame";
                  frame.setAttribute("allowfullscreen", "allowfullscreen");
                  frame.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture");
                  frame.setAttribute("title", "Reproductor de tráiler");
                  frame.src = "https://www.youtube.com/embed/" + encodeURIComponent(stream._notflixYoutubeId) + "?autoplay=1&playsinline=1&rel=0";
                  trailerPanel.appendChild(close); trailerPanel.appendChild(frame); trailerPanel.style.display = "block";
                  w.NotflixRemote.refresh();
                });
                trailerButtons.appendChild(trailerButton);
              });
              streamsOutput.appendChild(trailerHeading); streamsOutput.appendChild(trailerButtons); streamsOutput.appendChild(trailerPanel);
            }
            function renderSourceTab() {
              list.innerHTML = "";
              var selected = buckets[activeTab];
              summary.textContent = selected.length + " fuente(s) · " + resolutionLabels[activeTab] + (episodeLabelText || "") + ".";
              if (!selected.length) { list.appendChild(d.createElement("p")).textContent = "No se han encontrado fuentes en esta resolución."; return; }
              selected.forEach(function (stream) {
                var row = d.createElement("div"), label = d.createElement("p"), details = d.createElement("p");
                row.className = "catalog-stream"; label.className = "catalog-meta";
                label.textContent = (stream.name || stream._addonName || "Fuente") + (stream.title ? " · " + stream.title : "");
                details.className = "catalog-overview";
                details.textContent = [stream.quality, stream._notflixResolution === "unknown" ? "Resolución no indicada" : "",
                  stream.behaviorHints && stream.behaviorHints.notWebReady ? "No preparado para web" : "",
                  stream.infoHash ? "Torrent BitTorrent" : ""].filter(Boolean).join(" · ");
                row.appendChild(label); if (details.textContent) row.appendChild(details);
                if (stream.url && /^https?:\/\//i.test(stream.url)) {
                  var play = d.createElement("button"); play.className = "catalog-select"; play.textContent = "Reproducir";
                  play.addEventListener("click", function () { w.NotflixPlayer.play(stream.url, undefined, watchMedia); }); row.appendChild(play);
                } else if (stream.infoHash || stream.info_hash || stream.infohash || (stream.url && /^magnet:/i.test(stream.url))) {
                  var torrentPlay = d.createElement("button"); torrentPlay.className = "catalog-select"; torrentPlay.textContent = "Reproducir torrent";
                  torrentPlay.addEventListener("click", function () { w.NotflixPlayer.playTorrent(stream, watchMedia); }); row.appendChild(torrentPlay);
                } else row.appendChild(d.createElement("p")).textContent = "Sin URL HTTP directa: el reproductor webOS no puede abrir esta fuente.";
                list.appendChild(row);
              });
            }
            ["4k", "1080p", "720p", "other", "unknown"].forEach(function (resolution) {
              var tab = d.createElement("button"); tab.type = "button"; tab.className = "source-resolution-tab";
              tab.textContent = resolutionLabels[resolution] + " (" + buckets[resolution].length + ")";
              tab.addEventListener("click", function () {
                activeTab = resolution;
                var all = tabs.querySelectorAll("button"), i;
                for (i = 0; i < all.length; i++) all[i].className = all[i] === tab ? "source-resolution-tab selected" : "source-resolution-tab";
                renderSourceTab();
              });
              if (resolution === activeTab) tab.className += " selected";
              tabs.appendChild(tab);
            });
            streamsOutput.appendChild(tabs); streamsOutput.appendChild(summary); streamsOutput.appendChild(list);
            renderSourceTab();
            if (warnings && warnings.length) { var warning = d.createElement("p"); warning.className = "catalog-overview"; warning.textContent = "Avisos: " + warnings.join(" | "); streamsOutput.appendChild(warning); }
          }
          streamsButton.disabled = false; w.NotflixRemote.refresh();
        });
      });
    });
    var backBar = d.createElement("div");
    backBar.className = "catalog-detail-backbar";
    backBar.appendChild(back);
    card.appendChild(backBar);
    card.appendChild(hero);
    card.appendChild(actions);
    card.appendChild(streamsButton);
    card.appendChild(streamsOutput);
    layout.appendChild(card);
    layout.appendChild(related);
    node.appendChild(layout);
    loadRelated(item, detailType, related);
    if (apiKey()) requestJson("https://api.themoviedb.org/3/" + detailType + "/" + item.id + "/external_ids?api_key=" + encodeURIComponent(apiKey()), function (externalError, external) {
      if (externalError || !external || !external.imdb_id) { imdbRatingNode.textContent = "IMDb: sin puntuación disponible"; return; }
      requestJson("https://v3-cinemeta.strem.io/meta/" + (detailType === "tv" ? "series" : "movie") + "/" + encodeURIComponent(external.imdb_id) + ".json", function (ratingError, payload) {
        var rating = payload && payload.meta && payload.meta.imdbRating;
        imdbRatingNode.textContent = !ratingError && rating && Number(rating) > 0 ? "★ IMDb " + Number(rating).toFixed(1) + "/10" : "IMDb: sin puntuación disponible";
      });
    });
    else imdbRatingNode.textContent = "IMDb: no disponible sin TMDB.";
    status(apiKey() ? "Ficha de TMDB. Buscando fuentes automáticamente…" : "Ficha abierta con los datos disponibles. TMDB es opcional.");
    w.NotflixRemote.refresh();
    if (detailType !== "tv" && apiKey()) streamsButton.click();
  }
  function supportsSearch(entry) {
    var extra = entry.catalog && entry.catalog.extra || [], i;
    for (i = 0; i < extra.length; i += 1) { if (extra[i] && extra[i].name === "search") return true; }
    return false;
  }
  function normalizeSearch(value) {
    return String(value || "").toLowerCase()
      .replace(/[áàäâ]/g, "a").replace(/[éèëê]/g, "e")
      .replace(/[íìïî]/g, "i").replace(/[óòöô]/g, "o")
      .replace(/[úùüû]/g, "u").replace(/ñ/g, "n")
      .replace(/[^a-z0-9]+/g, " ").replace(/^\s+|\s+$/g, "");
  }
  function titleMatches(meta, query) {
    var title = normalizeSearch(meta && (meta.name || meta.title || meta.originalName || meta.original_name));
    var normalized = normalizeSearch(query), parts = normalized.split(/\s+/), i;
    if (!title || !normalized) return false;
    if (title.indexOf(normalized) >= 0) return true;
    for (i = 0; i < parts.length; i++) if (parts[i] && title.indexOf(parts[i]) < 0) return false;
    return true;
  }
  function search() {
    var searchField = byId("search-input"); if (searchField && searchField.blur) searchField.blur(); var query = clean(searchField.value), key = apiKey(), sequence = ++searchSequence;
    lastFocusedIndex = 0;
    var entries = w.NotflixStremio ? w.NotflixStremio.getCatalogs() : [];
    var eligible = [], results = [], errors = [], pending, i;
    var catalogType = type === "tv" ? "series" : "movie";
    if (!query) { byId("catalog-results").innerHTML = ""; byId("detail-content").innerHTML = ""; byId("search-results-section").style.display = "none"; byId("stremio-catalog-panel").style.display = "none"; status("Escribe un título para buscar."); return; }
    if (request && request.abort) request.abort();
    byId("catalog-results").innerHTML = "";
    byId("catalog-results").className = "catalog-poster-grid";
    var resultSection = byId("search-results-section"), panel = byId("stremio-catalog-panel"), list = byId("stremio-catalog-list");
    if (resultSection) resultSection.style.display = "block";
    if (panel) panel.style.display = "none";
    if (list) list.style.display = "none";
    for (i = 0; i < entries.length; i++) {
      if (entries[i].catalog && entries[i].catalog.type === catalogType && supportsSearch(entries[i])) eligible.push(entries[i]);
    }
    eligible = eligible.slice(0, MAX_SEARCH_ADDONS);
    pending = eligible.length + (key ? 1 : 0);
    if (!pending) {
      status("No hay fuentes de búsqueda configuradas. Añade un complemento Stremio desde Ajustes o configura la API key de TMDB.");
      return;
    }
    status("Buscando «" + query + "»…");
    function finish() {
      if (sequence !== searchSequence) return;
      pending -= 1;
      if (pending !== 0) return;
      var unique = [], seen = {}, j, item, id;
      for (j = 0; j < results.length; j++) {
        item = results[j];
        id = item._stremioEntry ? "s:" + item._stremioEntry.addon.id + ":" + item.id : "t:" + item.id;
        if (!seen[id]) { seen[id] = true; unique.push(item); }
      }
      var totalUnique = unique.length;
      if (totalUnique > MAX_SEARCH_RESULTS) unique = unique.slice(0, MAX_SEARCH_RESULTS);
      render(unique);
      if (errors.length) status(unique.length + " resultado(s). Algunos catálogos dieron error: " + errors.slice(0, 3).join(" · "));
      else if (totalUnique > MAX_SEARCH_RESULTS) status("Mostrando los primeros " + MAX_SEARCH_RESULTS + " resultados. Afina la búsqueda para concretar.");
      else if (!unique.length) status("No hay coincidencias para «" + query + "». Prueba con el título original o revisa los catálogos instalados.");
    }
    eligible.forEach(function (entry) {
      var params = supportsSearch(entry) ? { search: query } : {};
      w.NotflixStremio.getCatalog(entry, params, function (error, metas) {
        if (sequence !== searchSequence) return;
        if (error) errors.push((entry.addon && entry.addon.name || "Complemento") + ": " + error.message);
        else (metas || []).forEach(function (meta) {
          if (titleMatches(meta, query)) { meta._stremioEntry = entry; results.push(meta); }
        });
        finish();
      });
    });
    if (key) {
      var url = "https://api.themoviedb.org/3/search/" + type + "?api_key=" +
        encodeURIComponent(key) + "&language=es-ES&include_adult=false&query=" + encodeURIComponent(query);
      request = requestJson(url, function (error, data) {
        if (sequence !== searchSequence) return;
        if (error) errors.push(error.message);
        else results = results.concat(data.results || []);
        finish();
      });
    }
  }
  function setType(nextType) {
    if (nextType !== "movie" && nextType !== "tv") { return; }
    type = nextType;
    byId("search-movies").className = type === "movie" ? "type-button selected" : "type-button";
    byId("search-tv").className = type === "tv" ? "type-button selected" : "type-button";
    byId("browse-title").textContent = type === "movie" ? "Películas" : "Series";
    byId("search-input").placeholder = type === "movie" ? "Buscar películas…" : "Buscar series…";
    status("Escribe un título para buscar " + (type === "movie" ? "películas" : "series") + ".");
  }
  function openSearch() {
    browseMode = false;
    byId("search-results-section").style.display = "none"; byId("stremio-catalog-panel").style.display = "none"; byId("search-input").value = "";
    if (w.NotflixStremioCatalogs) w.NotflixStremioCatalogs.refresh();
    var key = d.querySelector("#tv-keyboard-keys .tv-key"); if (key) key.focus();
  }
  function openBrowse(nextType) {
    browseMode = true; setType(nextType);
    if (!apiKey()) {
      var panel = byId("stremio-catalog-panel"), results = byId("browse-results-section");
      if (panel) panel.style.display = "block";
      if (results) results.style.display = "none";
      if (w.NotflixStremioCatalogs && w.NotflixStremioCatalogs.openBrowse) { w.NotflixStremioCatalogs.openBrowse(nextType); return; }
      status("TMDB no está configurado y no hay un catálogo alternativo disponible."); return;
    }
    if (w.NotflixApp) w.NotflixApp.showView("catalog", true);
    var view = byId("view-catalog"); if (view) view.classList.add("catalog-browse-active");
    byId("catalog-browse-title").textContent = nextType === "movie" ? "Películas" : "Series";
    byId("browse-results-section").style.display = "block";
    byId("browse-results-title").textContent = nextType === "movie" ? "Películas populares" : "Series populares";
    byId("stremio-catalog-panel").style.display = "none"; status("Cargando catálogo…"); loadCatalog(nextType);
  }
  function loadCatalog(nextType) {
    type = nextType === "tv" ? "tv" : "movie"; var key = apiKey(), sequence = ++searchSequence;
    if (request && request.abort) request.abort();
    if (!key) { byId("browse-results").innerHTML = ""; byId("browse-results").appendChild(d.createElement("p")).textContent = "Configura tu API key de TMDB en Ajustes para cargar este catálogo."; status("TMDB necesita una API key válida."); return; }
    var endpoint = type === "tv" ? "tv/popular" : "movie/popular";
    request = requestJson("https://api.themoviedb.org/3/" + endpoint + "?api_key=" + encodeURIComponent(key) + "&language=es-ES&page=1", function (error, data) {
      if (sequence !== searchSequence || !browseMode) return; if (error) { status(error.message); return; }
      var items = (data.results || []).slice(0, MAX_BROWSE_ITEMS); render(items);
      var firstPoster = byId("browse-results").querySelector(".catalog-poster"); if (firstPoster) firstPoster.focus();
      status("Mostrando " + items.length + " títulos. Catálogo limitado a " + MAX_BROWSE_ITEMS + " para mantener ágil la navegación.");
    });
  }
  function openResume(media) {
    var id = media && (media.tmdbId || media.id), mediaType = media && media.type === "tv" ? "tv" : "movie";
    browseMode = false;
    if (!id) { status("No se puede abrir este título: falta su identificador."); return; }
    if (w.NotflixApp) { w.NotflixApp.showView("detail", true); byId("detail-content").textContent = "Cargando ficha…"; }
    setType(mediaType);
    var backHome = function () { if (w.NotflixApp) w.NotflixApp.showView("home", true); };
    if (!apiKey()) {
      var localDetail = { id:String(id), title:media.title || media.name || "Sin título", name:media.name || media.title || "Sin título", overview:media.overview || "", poster_path:media.poster_path || "", release_date:media.release_date || "", first_air_date:media.first_air_date || "", vote_average:media.vote_average || 0, genres:media.genres || [], seasons:media.seasons || [] };
      showDetail(localDetail, mediaType, backHome);
      status("Ficha abierta con los datos disponibles. TMDB es opcional.");
      return;
    }
    status("Recuperando " + (media.title || "título") + "…");
    requestJson("https://api.themoviedb.org/3/" + mediaType + "/" + encodeURIComponent(id) + "?api_key=" + encodeURIComponent(apiKey()) + "&language=es-ES", function (error, detail) {
      if (error) { status("No se pudo recuperar el título: " + error.message); return; }
      showDetail(detail, mediaType, backHome);
    });
  }
  function init() {
    byId("tmdb-key").value = apiKey();
    byId("tmdb-save").addEventListener("click", function () {
      var value = clean(byId("tmdb-key").value);
      if (value) { w.localStorage.setItem(KEY, value); }
      else { w.localStorage.removeItem(KEY); }
      status(value ? "API key guardada en este televisor." : "API key eliminada.");
    });
    byId("search-button").addEventListener("click", search);
    byId("search-input").addEventListener("input", function () {
      searchSequence += 1;
      if (request && request.abort) request.abort();
      request = null;
      var section = byId("search-results-section"), panel = byId("stremio-catalog-panel"), list = byId("stremio-catalog-list");
      if (section) section.style.display = "none";
      if (panel) panel.style.display = "none";
      if (list) list.style.display = "none";
      byId("catalog-results").innerHTML = "";
      byId("detail-content").innerHTML = "";
      status(clean(byId("search-input").value) ? "Pulsa Buscar para ver los resultados." : "Escribe un título para buscar.");
    });
    byId("search-input").addEventListener("keydown", function (event) {
      if ((event.keyCode || event.which) === 13) { search(); event.preventDefault(); }
    });
    byId("search-movies").addEventListener("click", function () {
      type = "movie";
      byId("search-movies").className = "type-button selected";
      byId("search-tv").className = "type-button";
      if (clean(byId("search-input").value)) { search(); }
    });
    byId("search-tv").addEventListener("click", function () {
      type = "tv";
      byId("search-tv").className = "type-button selected";
      byId("search-movies").className = "type-button";
      if (clean(byId("search-input").value)) { search(); }
    });
  }
  function openFavorite(media) {
    var mediaType = media && media.type === "tv" ? "tv" : "movie", id = media && (media.tmdbId || media.id);
    if (!id || !apiKey()) { status("Configura la API key de TMDB para abrir este favorito."); return; }
    type = mediaType; browseMode = false; if (w.NotflixApp) { w.NotflixApp.showView("detail", true); byId("detail-content").textContent = "Cargando ficha…"; }
    requestJson("https://api.themoviedb.org/3/" + mediaType + "/" + encodeURIComponent(id) + "?api_key=" + encodeURIComponent(apiKey()) + "&language=es-ES", function (error, detail) {
      if (error) { status(error.message); return; }
      showDetail(detail, mediaType, function () { if (w.NotflixApp) w.NotflixApp.showView("favorites", true); });
    });
  }
  w.NotflixCatalog = { init: init, search: search, setType: setType, getType: function () { return type; }, openSearch: openSearch, openBrowse: openBrowse, loadRelatedByImdb: loadRelatedByImdb, openResume: openResume, openFavorite: openFavorite };
}(window, document));
