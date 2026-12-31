(function (w, d) {
  "use strict";
  var current = null, currentExtra = {}, lastMetas = [], selectedType = "movie", currentBack = null, activeCatalogPage = null;
  function byId(id) { return d.getElementById(id); }
  function clean(v) { return String(v || "").replace(/^\s+|\s+$/g, ""); }
  function node(tag, cls, value) {
    var el = d.createElement(tag);
    if (cls) el.className = cls;
    if (typeof value !== "undefined") el.textContent = value;
    return el;
  }
  function status(value) { var target = byId("catalog-status"), browse = byId("catalog-browse-status"); if (target) target.textContent = value; if (browse) browse.textContent = value; }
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
    if (meta.poster) { img.alt = ""; if (w.NotflixPerformance) w.NotflixPerformance.lazyImage(img, meta.poster); else img.src = meta.poster; }
    else { img.className = "poster-missing"; img.alt = "Sin cartel"; }
    button.appendChild(img);
    var caption = node("span", "catalog-poster-caption", meta.name || "Ver título");
    button.appendChild(caption);
    button.addEventListener("click", function () {
      current = entry;
      currentExtra = {};
      lastMetas = [meta];
      var origin = w.NotflixApp && w.NotflixApp.getCurrentView ? w.NotflixApp.getCurrentView() : "home";
      currentBack = backCallback || function () { if (w.NotflixApp) w.NotflixApp.showView(origin, true); };
      if (w.NotflixApp) { w.NotflixApp.showView("detail", true); w.NotflixApp.pushBack(currentBack); }
      showMeta(meta);
    });
    return button;
  }
  function renderCatalogList(force) {
    var root = byId("stremio-catalog-list"), all = w.NotflixStremio.getCatalogs();
    var entries = [], i, entry;
    root.innerHTML = "";
    root.style.display = "block";
    byId("detail-content").innerHTML = "";
    for (i = 0; i < all.length; i++) {
      entry = all[i];
      if (entry.catalog && entry.catalog.type === selectedType) entries.push(entry);
    }
    if (!entries.length) {
      root.appendChild(node("p", "muted", "No hay catálogos de " + mediaLabel(selectedType).toLowerCase() + ". Instala un complemento de catálogo compatible desde Ajustes."));
      status("No hay catálogos disponibles.");
      w.NotflixRemote.refresh();
      return;
    }
    status("Cargando " + entries.length + " catálogos de " + mediaLabel(selectedType).toLowerCase() + "…");
    entries.forEach(function (catalogEntry) {
      var shelf = node("section", "catalog-shelf");
      var heading = node("div", "catalog-home-heading");
      var title = node("h2", "catalog-shelf-title", translateCatalogName(catalogEntry.catalog.name || "Catálogo"));
      var open = node("button", "catalog-open-poster", "Ver catálogo");
      var rail = node("div", "catalog-rail");
      open.type = "button";
      shelf.appendChild(heading);
      heading.appendChild(title);
      heading.appendChild(open);
      shelf.appendChild(rail);
      root.appendChild(shelf);
      open.addEventListener("click", function () {
        openCatalog(catalogEntry, function () {
          if (w.NotflixApp) w.NotflixApp.showView("catalog", true);
          renderCatalogList(false);
        });
      });
      w.NotflixStremio.getCatalog(catalogEntry, {}, function (error, metas) {
        if (error) {
          rail.appendChild(node("p", "muted", "No se pudo cargar este catálogo: " + error.message));
          return;
        }
        var count = 0;
        (metas || []).forEach(function (meta) {
          if (!meta || !meta.poster || count >= 7) return;
          rail.appendChild(posterButton(meta, catalogEntry));
          count++;
        });
        if (!count) rail.appendChild(node("p", "muted", "Este catálogo no tiene carátulas disponibles."));
        if (w.NotflixRemote) w.NotflixRemote.refresh();
      }, !!force);
    });
    status(entries.length + " catálogos disponibles. Se muestran hasta 7 títulos por catálogo.");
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
  function supportsSkip(entry) {
    var extra = entry && entry.catalog && entry.catalog.extra || [], i;
    for (i = 0; i < extra.length; i++) {
      if (extra[i] && extra[i].name === "skip") return true;
    }
    return false;
  }
  function openCatalog(entry, backCallback) {
    var state = { entry: entry, items: [], skip: 0, hasMore: supportsSkip(entry), back: backCallback || function () { if (w.NotflixApp) w.NotflixApp.showView("home", true); } };
    activeCatalogPage = state;
    var panel = byId("stremio-catalog-panel"), resultsSection = byId("browse-results-section");
    if (panel) panel.style.display = "block";
    if (resultsSection) resultsSection.style.display = "none";
    if (w.NotflixApp) {
      w.NotflixApp.showView("catalog", true);
      w.NotflixApp.pushBack(state.back);
    }
    renderCatalogPage(state, true);
  }
  function renderCatalogPage(state, loadFirst) {
    var root = byId("stremio-catalog-list"), results = byId("detail-content");
    var header = node("div", "catalog-page-header"), back = node("button", "catalog-select", "‹ Inicio");
    var title = node("h2", "catalog-page-title", translateCatalogName(state.entry.catalog.name || "Catálogo"));
    var grid = node("div", "catalog-page-grid"), more = node("button", "primary-button catalog-load-more", "Cargar más");
    var panel = byId("stremio-catalog-panel"), resultsSection = byId("browse-results-section");
    if (panel) panel.style.display = "block";
    if (resultsSection) resultsSection.style.display = "none";
    root.innerHTML = "";
    root.style.display = "block";
    results.innerHTML = "";
    back.addEventListener("click", function () { if (w.NotflixApp) w.NotflixApp.handleBack(); else state.back(); });
    header.appendChild(back); header.appendChild(title); root.appendChild(header);
    root.appendChild(grid);
    state.items.forEach(function (meta) { grid.appendChild(posterButton(meta, state.entry, function () { if (w.NotflixApp) w.NotflixApp.showView("catalog", true); renderCatalogPage(state, false); })); });
    if (state.hasMore) {
      more.addEventListener("click", function () {
        if (more.disabled) return;
        more.disabled = true;
        more.textContent = "Cargando…";
        w.NotflixStremio.getCatalog(state.entry, { skip: String(state.skip) }, function (error, metas) {
          if (error) {
            more.disabled = false;
            more.textContent = "Reintentar";
            status("No se pudo cargar la siguiente página: " + error.message);
            return;
          }
          metas = metas || [];
          if (!metas.length) {
            state.hasMore = false;
            more.parentNode.removeChild(more);
            status("No hay más resultados en este catálogo.");
            return;
          }
          state.items = state.items.concat(metas);
          state.skip += metas.length;
          renderCatalogPage(state, false);
          status(state.items.length + " títulos cargados.");
        });
      });
      root.appendChild(more);
    }
    if (loadFirst) {
      status("Cargando catálogo…");
      w.NotflixStremio.getCatalog(state.entry, {}, function (error, metas) {
        if (error) { status("No se pudo cargar el catálogo: " + error.message); grid.appendChild(node("p", "muted", error.message)); return; }
        state.items = metas || [];
        state.skip = state.items.length;
        if (!state.items.length) { grid.appendChild(node("p", "muted", "Este catálogo no tiene resultados.")); state.hasMore = false; }
        renderCatalogPage(state, false);
        status(state.items.length + " títulos cargados.");
      });
    } else {
      w.NotflixRemote.refresh();
    }
  }
  function loadHomeShelf(shelf) {
    if (!shelf || shelf._loaded) return;
    shelf._loaded = true;
    var entry = shelf._entry, rail = shelf._rail;
    w.NotflixStremio.getCatalog(entry, {}, function (error, metas) {
      if (error) { rail.appendChild(node("p", "home-rail-status", error.message)); if (shelf._openButton) rail.appendChild(shelf._openButton); return; }
      var count = 0;
      (metas || []).forEach(function (meta) {
        if (!meta || !meta.poster || count >= 7) return;
        rail.appendChild(posterButton(meta, entry, function () { if (w.NotflixApp) w.NotflixApp.showView("home", true); }));
        count++;
      });
      if (!count) rail.appendChild(node("p", "home-rail-status", "Este catálogo no tiene carteles disponibles."));
      if (shelf._openButton) rail.appendChild(shelf._openButton);
      if (w.NotflixRemote) w.NotflixRemote.refresh();
    });
  }
  function loadVisibleHomeShelves() {
    var view = byId("view-home"), shelves = byId("home-addon-shelves"), nodes, i, rect, limit;
    if (!view || !shelves) return;
    nodes = shelves.querySelectorAll(".catalog-shelf");
    limit = view.clientHeight + 320;
    for (i = 0; i < nodes.length; i++) {
      rect = nodes[i].getBoundingClientRect();
      if (rect.top < limit && rect.bottom > -100) loadHomeShelf(nodes[i]);
    }
  }
  function renderHome(force) {
    var root = byId("home-addon-shelves"), all = w.NotflixStremio.getCatalogs(), view = byId("view-home");
    if (!root) return;
    root.innerHTML = "";
    if (!all.length) {
      root.appendChild(node("p", "home-rail-status", "No hay catálogos Stremio instalados. Añade un complemento desde Ajustes."));
      return;
    }
    all.forEach(function (entry) {
      var shelf = node("section", "catalog-shelf");
      var heading = node("div", "catalog-home-heading");
      var title = node("h2", "catalog-shelf-title", translateCatalogName(entry.catalog.name || "Catálogo") + " · " + (entry.catalog.type === "series" ? "Series" : "Películas"));
      var open = node("button", "catalog-open-poster", "Ver catálogo");
      var rail = node("div", "catalog-rail");
      shelf._entry = entry;
      shelf._rail = rail;
      shelf._loaded = false;
      open.addEventListener("click", function () { openCatalog(entry, function () { if (w.NotflixApp) w.NotflixApp.showView("home", true); }); });
      shelf._openButton = open;
      heading.appendChild(title);
      shelf.appendChild(heading); shelf.appendChild(rail); root.appendChild(shelf);
    });
    if (view && !view._catalogScrollBound) {
      view._catalogScrollBound = true;
      view.addEventListener("scroll", loadVisibleHomeShelves);
    }
    if (force) {
      var shelves = root.querySelectorAll(".catalog-shelf");
      for (var i = 0; i < shelves.length; i++) shelves[i]._loaded = false;
    }
    loadVisibleHomeShelves();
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
  function loadRelatedFromCatalogs(meta, related) {
    var originalEntry = current, originalMeta = meta;
    var mediaType = originalEntry && originalEntry.catalog ? originalEntry.catalog.type : "movie";
    var genres = meta && meta.genres || [], entries = w.NotflixStremio && w.NotflixStremio.getCatalogs ? w.NotflixStremio.getCatalogs() : [];
    var candidates = [], i, j, extras, supportsGenre, genre = genres.length ? String(genres[0]) : "";
    var pending, collected = [], finished = false, seen = {};
    related.innerHTML = "";
    related.appendChild(node("h3", "catalog-related-title", "También te puede interesar"));
    if (!genre) {
      related.appendChild(node("p", "catalog-related-empty", "Este catálogo no ha facilitado géneros para encontrar títulos similares."));
      return;
    }
    for (i = 0; i < entries.length; i++) {
      if (!entries[i].catalog || entries[i].catalog.type !== mediaType) continue;
      extras = entries[i].catalog.extra || [];
      supportsGenre = false;
      for (j = 0; j < extras.length; j++) if (extras[j] && extras[j].name === "genre") { supportsGenre = true; break; }
      if (supportsGenre) candidates.push(entries[i]);
    }
    if (!candidates.length) {
      related.appendChild(node("p", "catalog-related-empty", "Ninguno de los complementos instalados ofrece búsquedas por género para generar recomendaciones."));
      return;
    }
    pending = candidates.length;
    function finishOne(entry, error, metas) {
      var list = metas || [], k, item, id, ownId = String(originalMeta.imdb_id || originalMeta.id || "");
      if (!error) for (k = 0; k < list.length; k++) {
        item = list[k];
        if (!item || !item.poster) continue;
        id = String(item.imdb_id || item.id || "");
        if (id && ownId && id === ownId) continue;
        var title = clean(item.name || item.title).toLowerCase();
        if (title && title === clean(originalMeta.name || originalMeta.title).toLowerCase()) continue;
        var uniqueKey = id || title;
        if (!uniqueKey || seen[uniqueKey]) continue;
        seen[uniqueKey] = true;
        collected.push({meta:item,entry:entry});
      }
      pending--;
      if (pending || finished) return;
      finished = true;
      related.innerHTML = "";
      related.appendChild(node("h3", "catalog-related-title", "También te puede interesar"));
      if (!collected.length) {
        related.appendChild(node("p", "catalog-related-empty", "No se han encontrado títulos similares en los catálogos instalados."));
        return;
      }
      for (var n = 0; n < collected.length && n < 8; n++) {
        (function (candidate) {
          var back = function () {
            current = originalEntry;
            if (w.NotflixApp) w.NotflixApp.showView("detail", true);
            showMeta(originalMeta);
          };
          related.appendChild(posterButton(candidate.meta, candidate.entry, back));
        }(collected[n]));
      }
      if (w.NotflixRemote) w.NotflixRemote.refresh();
    }
    for (i = 0; i < candidates.length; i++) {
      (function (entry) {
        w.NotflixStremio.getCatalog(entry, {genre:genre}, function (error, metas) { finishOne(entry, error, metas); });
      }(candidates[i]));
    }
  }
  function showMeta(meta) {
    var root = byId("detail-content"), layout = node("div", "catalog-detail-layout"), related = node("aside", "catalog-related"), card = node("div", "catalog-detail");
    var hero = node("section", "detail-hero"), heroInfo = node("div", "detail-hero-info"), actions = node("div", "detail-actions");
    var backBar = node("div", "catalog-detail-backbar"), back = node("button", "catalog-select", "Volver al catálogo");
    if (meta.background) hero.style.backgroundImage = "linear-gradient(90deg,rgba(8,10,14,.98) 0%,rgba(8,10,14,.82) 55%,rgba(8,10,14,.20) 100%),linear-gradient(0deg,rgba(8,10,14,.96),rgba(8,10,14,.08)),url(" + meta.background + ")";
    root.className = "catalog-detail-mode";
    root.style.display = "block";
    root.innerHTML = "";
    var title = node("h2", "", meta.name || "Sin título");
    heroInfo.appendChild(title);
    var ratingLine = node("p", "catalog-meta", (current.catalog.type === "series" ? "Serie" : "Película") +
      (meta.releaseInfo ? " · " + meta.releaseInfo : "") + (meta.imdbRating ? " · ★ IMDb " + meta.imdbRating : " · IMDb: consultando…"));
    heroInfo.appendChild(ratingLine);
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
    if (meta.poster) { var poster = node("img", "detail-poster"); poster.src = meta.poster; poster.alt = ""; hero.appendChild(poster); }
    heroInfo.appendChild(node("p", "catalog-overview", meta.description || meta.plot || "Sin sinopsis disponible."));
    var genreList = node("div", "detail-genres");
    (meta.genres || []).forEach(function (genre) { genreList.appendChild(node("span", "detail-genre", genre)); });
    heroInfo.appendChild(genreList); hero.appendChild(heroInfo);
    var sourceBox = node("div", "catalog-stream-results");
    backBar.appendChild(back);
    back.addEventListener("click", function () { if (w.NotflixApp) w.NotflixApp.handleBack(); else if (currentBack) currentBack(); else resetSearch(); });
    var seasonSelect = null, episodeSelect = null, episodeSelectors = null, selectedSeason = 1, selectedEpisode = 1, seriesMeta = meta;
    var sources = node("button", "catalog-select detail-source-search", current.catalog.type === "series" ? "Buscar fuentes del episodio" : "Buscar fuentes");
    sources.disabled = current.catalog.type === "series";
    if (current.catalog.type === "series") {
      var seasonLabel = node("p", "catalog-meta", "Temporada"), episodeLabel = node("p", "catalog-meta", "Episodio");
      seasonSelect = node("select", "catalog-select"); episodeSelect = node("select", "catalog-select");
      seasonSelect.disabled = true; episodeSelect.disabled = true;
      seasonSelect.appendChild(node("option", "", "Cargando temporadas…"));
      episodeSelect.appendChild(node("option", "", "Cargando episodios…"));
      episodeSelectors = node("div", "detail-episode-selectors");
      episodeSelectors.appendChild(seasonLabel); episodeSelectors.appendChild(seasonSelect); episodeSelectors.appendChild(episodeLabel); episodeSelectors.appendChild(episodeSelect);
      sourceBox.textContent = "Obteniendo episodios desde Cinemeta…";
      function populateSeasons(fullMeta) {
        seriesMeta = fullMeta || meta;
        var videos = seriesMeta.videos || [], seasons = {}, seasonNumbers = [], i, video, number;
        for (i = 0; i < videos.length; i++) {
          video = videos[i]; number = Number(video.season);
          if (isFinite(number) && number > 0) seasons[number] = true;
        }
        for (number in seasons) if (Object.prototype.hasOwnProperty.call(seasons, number)) seasonNumbers.push(Number(number));
        seasonNumbers.sort(function (x,y) { return x-y; });
        seasonSelect.innerHTML = "";
        if (!seasonNumbers.length) {
          seasonSelect.appendChild(node("option", "", "Temporadas no disponibles"));
          episodeSelect.innerHTML = ""; episodeSelect.appendChild(node("option", "", "Episodios no disponibles"));
          sourceBox.textContent = "Cinemeta no ha devuelto la lista de episodios para esta serie. No hace falta API de pago: el catálogo debe proporcionar un IMDb ID válido.";
          sources.disabled = true; return;
        }
        seasonNumbers.forEach(function (season) { var opt=node("option","","Temporada "+season); opt.value=String(season); seasonSelect.appendChild(opt); });
        seasonSelect.disabled = false;
        function populateEpisodes(season) {
          episodeSelect.innerHTML = "";
          var episodes = videos.filter(function (v) { return Number(v.season) === Number(season) && Number(v.episode) > 0; });
          episodes.sort(function (x,y) { return Number(x.episode)-Number(y.episode); });
          episodes.forEach(function (ep) { var opt=node("option","","E"+ep.episode+" · "+(ep.name||ep.title||"Episodio "+ep.episode)); opt.value=String(ep.episode); episodeSelect.appendChild(opt); });
          if (!episodes.length) {
            episodeSelect.appendChild(node("option","","Episodios no disponibles"));
            episodeSelect.disabled=true; sources.disabled=true;
            sourceBox.textContent="No hay episodios listados para esta temporada en Cinemeta.";
            return;
          }
          episodeSelect.disabled=false; sources.disabled=false;
          selectedSeason=Number(season); selectedEpisode=Number(episodeSelect.value)||1;
          sourceBox.textContent="Elige el episodio y pulsa Buscar fuentes.";
          if (w.NotflixRemote) w.NotflixRemote.refresh();
        }
        seasonSelect.addEventListener("change",function(){populateEpisodes(Number(seasonSelect.value)||1);});
        episodeSelect.addEventListener("change",function(){selectedEpisode=Number(episodeSelect.value)||1;});
        populateEpisodes(seasonNumbers[0]);
      }
      function loadCinemetaEpisodes(imdb) {
        var xhr = new XMLHttpRequest();
        xhr.open("GET","https://v3-cinemeta.strem.io/meta/series/"+encodeURIComponent(imdb)+".json",true);
        xhr.timeout=12000;
        xhr.onreadystatechange=function(){
          if(xhr.readyState!==4)return;
          if(xhr.status>=200&&xhr.status<300){try{var payload=JSON.parse(xhr.responseText);populateSeasons(payload&&payload.meta);}catch(e){sourceBox.textContent="Cinemeta devolvió metadatos no válidos.";}}
          else sourceBox.textContent="Cinemeta no pudo cargar los episodios (HTTP "+xhr.status+").";
        };
        xhr.onerror=function(){sourceBox.textContent="No se pudo conectar con Cinemeta para cargar episodios.";};
        xhr.ontimeout=function(){sourceBox.textContent="Cinemeta tardó demasiado en responder.";};
        xhr.send(null);
      }
      var directImdb=meta.imdb_id||(/^tt\d+$/.test(meta.id||"")?meta.id:"");
      if (seriesMeta.videos && seriesMeta.videos.length) populateSeasons(seriesMeta);
      else if (directImdb) loadCinemetaEpisodes(directImdb);
      else {
        sourceBox.textContent="Este catálogo no proporciona IMDb ID. Usa un catálogo compatible con IDs IMDb (tt…) o añade ese identificador al metadato; TMDB API Key es gratuita, pero ya no es necesaria cuando el catálogo proporciona IMDb.";
      }
    }
    sources.addEventListener("click", function () {
      sources.disabled = true; sourceBox.textContent = "Resolviendo identificador IMDb…";
      resolveImdb(meta, function (idError, imdb) {
        if (idError) { sourceBox.textContent = idError.message; sources.disabled = false; return; }
        if (current.catalog.type === "series") { selectedSeason=Number(seasonSelect.value)||1; selectedEpisode=Number(episodeSelect.value)||1; }
        var episodeTag=current.catalog.type==="series"?" · T"+selectedSeason+"E"+selectedEpisode:"";
        sourceBox.textContent="Consultando complementos para "+imdb+episodeTag+"…";
        var type=current.catalog.type==="series"?"tv":"movie";
        var watchMedia={provider:"stremio",type:type,id:String(meta.id||imdb),imdbId:imdb,season:selectedSeason,episode:selectedEpisode,title:(meta.name||"Sin título")+episodeTag,poster:meta.poster||"",addonId:current.addon.id,catalogId:current.catalog.id,catalogType:current.catalog.type,meta:meta};
        function renderStreams(error,streams,warnings){
          sourceBox.innerHTML="";
          if(error)sourceBox.textContent=error.message;
          else if(!streams.length)sourceBox.textContent="Los complementos no han devuelto fuentes para este episodio.";
          else{
            var regular=[], trailers=[];
            var trailerWarnings=[];
            function getYoutubeId(stream){
              var id=stream&&(stream.ytId||stream.yt_id||stream.youtubeId||stream.youtube_id), url=stream&&stream.url, match;
              if(!id&&url&&/(youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)/i.test(url)){
                match=url.match(/(?:[?&]v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})(?:[^A-Za-z0-9_-]|$)/i);
                if(match)id=match[1];
              }
              if(!id)return "";
              id=String(id).replace(/^\s+|\s+$/g,"");
              return /^[A-Za-z0-9_-]{11}$/.test(id)?id:"";
            }
            streams.forEach(function(stream){
              var rawId=stream&&(stream.ytId||stream.yt_id||stream.youtubeId||stream.youtube_id), id=getYoutubeId(stream);
              if(id){stream._notflixYoutubeId=id;trailers.push(stream);}
              else if(rawId){trailerWarnings.push("Streailer devolvió un ID de YouTube no válido ("+String(rawId)+") en "+(stream._addonName||"un complemento")+".");}
              else regular.push(stream);
            });
            if(trailers.length){
              sourceBox.appendChild(node("h3","detail-section-title",current.catalog.type==="series"?"Tráilers y resúmenes":"Tráiler"));
              var trailerButtons=node("div","detail-trailer-buttons"), trailerPanel=node("div","detail-trailer-panel");
              trailerPanel.style.display="none";
              trailers.forEach(function(stream,index){
                var button=node("button","catalog-select detail-trailer-button",(stream.title||stream.name||(current.catalog.type==="series"?"Tráiler / resumen "+(index+1):"Ver tráiler"))+" · "+(stream._addonName||"Streailer"));
                button.addEventListener("click",function(){
                  trailerPanel.innerHTML="";
                  trailerPanel.style.display="block";
                  var message=node("p","catalog-meta","Reproduciendo el tráiler dentro de Notflix. Si YouTube no es compatible con el navegador de webOS, usa Abrir en YouTube.");
                  var close=node("button","catalog-select detail-trailer-close","Cerrar tráiler");
                  close.addEventListener("click",function(){trailerPanel.style.display="none";trailerPanel.innerHTML="";});
                  var frame=node("iframe","detail-trailer-frame");
                  frame.setAttribute("title","Tráiler de YouTube");
                  frame.setAttribute("allow","autoplay; encrypted-media; picture-in-picture");
                  frame.setAttribute("allowfullscreen","allowfullscreen");
                  frame.setAttribute("referrerpolicy","no-referrer-when-downgrade");
                  frame.src="https://www.youtube.com/embed/"+encodeURIComponent(stream._notflixYoutubeId)+"?autoplay=1&playsinline=1&rel=0";
                  var fallback=node("button","catalog-select detail-trailer-fallback","Abrir en YouTube");
                  fallback.addEventListener("click",function(){w.open("https://www.youtube.com/watch?v="+encodeURIComponent(stream._notflixYoutubeId),"_blank");});
                  trailerPanel.appendChild(message);
                  trailerPanel.appendChild(frame);
                  trailerPanel.appendChild(fallback);
                  trailerPanel.appendChild(close);
                  if(w.NotflixRemote)w.NotflixRemote.refresh();
                });
                trailerButtons.appendChild(button);
              });
              sourceBox.appendChild(trailerButtons);sourceBox.appendChild(trailerPanel);
            }
            var buckets={"4k":[],"1080p":[],"720p":[],"other":[],"unknown":[]};
            var labels={"4k":"4K","1080p":"1080p","720p":"720p","other":"Otras","unknown":"Sin identificar"};
            regular.forEach(function(stream){
              var text=[stream.name,stream.title,stream.description,stream.quality,stream.resolution,stream.release,stream.filename,stream.height,stream.behaviorHints&&stream.behaviorHints.filename].join(" ").toLowerCase();
              var resolution="unknown";
              if(/(^|[^a-z0-9])(4k|2160p?|uhd|ultra[ -]?hd)([^a-z0-9]|$)/i.test(text))resolution="4k";
              else if(/(^|[^a-z0-9])(1080p?|1080i|full[ -]?hd|fhd)([^a-z0-9]|$)/i.test(text))resolution="1080p";
              else if(/(^|[^a-z0-9])(720p?|720i)([^a-z0-9]|$)/i.test(text))resolution="720p";
              else if(/(^|[^a-z0-9])(1440p?|576p?|576i|480p?|480i|360p?|240p?|sd|dvd)([^a-z0-9]|$)/i.test(text))resolution="other";
              stream._notflixResolution=resolution;buckets[resolution].push(stream);
            });
            sourceBox.appendChild(node("p","catalog-meta",regular.length+" fuente(s) recibidas"+episodeTag+"."));
            var tabs=node("div","source-resolution-tabs"),list=node("div","source-resolution-list"),summary=node("p","catalog-meta");
            var active=buckets["1080p"].length?"1080p":buckets["4k"].length?"4k":buckets["720p"].length?"720p":buckets.other.length?"other":"unknown";
            function renderTab(){
              list.innerHTML="";
              var selected=buckets[active];summary.textContent=selected.length+" fuente(s) · "+labels[active]+episodeTag+".";
              if(!selected.length){list.appendChild(node("p","catalog-overview","No hay fuentes en esta resolución."));return;}
              selected.forEach(function(stream){
                var row=node("div","catalog-stream");
                row.appendChild(node("p","catalog-meta",(stream.name||stream._addonName||"Fuente")+(stream.title?" · "+stream.title:"")));
                var details=[stream.quality,stream._notflixResolution==="unknown"?"Resolución no indicada":"",stream.behaviorHints&&stream.behaviorHints.notWebReady?"No preparado para web":"",isTorrent(stream)?"BitTorrent":"HTTP"].filter(Boolean).join(" · ");
                if(details)row.appendChild(node("p","catalog-overview",details));
                if(stream.url&&/^https?:\/\//i.test(stream.url)){var play=node("button","catalog-select","Reproducir");play.addEventListener("click",function(){w.NotflixPlayer.play(stream.url,undefined,watchMedia);});row.appendChild(play);}
                else if(isTorrent(stream)){var torrentPlay=node("button","catalog-select","Reproducir torrent");torrentPlay.addEventListener("click",function(){w.NotflixPlayer.playTorrent(stream,watchMedia);});row.appendChild(torrentPlay);}
                else row.appendChild(node("p","catalog-overview","Esta fuente no contiene una URL reproducible."));
                list.appendChild(row);
              });
            }
            ["4k","1080p","720p","other","unknown"].forEach(function(key){
              var tab=node("button","source-resolution-tab",labels[key]+" ("+buckets[key].length+")");
              tab.addEventListener("click",function(){
                active=key;
                var all=tabs.querySelectorAll("button"),i;
                for(i=0;i<all.length;i++)all[i].className=all[i]===tab?"source-resolution-tab selected":"source-resolution-tab";
                renderTab();
              });
              if(key===active)tab.className+=" selected";tabs.appendChild(tab);
            });
            sourceBox.appendChild(tabs);sourceBox.appendChild(summary);sourceBox.appendChild(list);renderTab();
            if(trailerWarnings.length)warnings=(warnings||[]).concat(trailerWarnings);
            if(warnings&&warnings.length)sourceBox.appendChild(node("p","catalog-overview","Avisos: "+warnings.join(" | ")));
          }
          sources.disabled=false; if(w.NotflixRemote)w.NotflixRemote.refresh();
        }
        if(current.catalog.type==="series"){
          var pendingQueries=2,combinedStreams=[],queryWarnings=[];
          function mergeQuery(error,streams,warnings){
            if(error)queryWarnings.push(error.message);
            if(streams&&streams.length)combinedStreams=combinedStreams.concat(streams);
            if(warnings&&warnings.length)queryWarnings=queryWarnings.concat(warnings);
            pendingQueries--;
            if(!pendingQueries){
              renderStreams(!combinedStreams.length&&queryWarnings.length?new Error(queryWarnings.join(" | ")):null,combinedStreams,queryWarnings);
            }
          }
          // Streailer only returns trailer/recap items for episode 1 of a season.
          w.NotflixStremio.getStreams(type,imdb,selectedSeason,selectedEpisode,mergeQuery,{exclude:["org.streailer.trailer"]});
          w.NotflixStremio.getStreams(type,imdb,selectedSeason,1,mergeQuery,{only:"org.streailer.trailer"});
        }else{
          w.NotflixStremio.getStreams(type,imdb,selectedSeason,selectedEpisode,renderStreams);
        }
      });
    });
    var favoriteMedia = { provider:"stremio", type:current.catalog.type === "series" ? "tv" : "movie", id:String(meta.id || ""), imdbId:meta.imdb_id || (/^tt\\d+$/.test(meta.id || "") ? meta.id : ""), title:meta.name || "Sin título", poster:meta.poster || "", addonId:current.addon.id, catalogId:current.catalog.id, catalogType:current.catalog.type, meta:meta };
    var favoriteButton = node("button", "catalog-select favorite-toggle");
    function refreshFavoriteButton() { favoriteButton.textContent = w.NotflixFavorites && w.NotflixFavorites.has(favoriteMedia) ? "♥ Quitar de favoritos" : "♡ Añadir a favoritos"; }
    refreshFavoriteButton();
    favoriteButton.addEventListener("click", function () { if (w.NotflixFavorites) w.NotflixFavorites.toggle(favoriteMedia); refreshFavoriteButton(); });
    actions.appendChild(favoriteButton);
    actions.appendChild(sources);
    if (current.catalog.type !== "series" && w.NotflixWatchProgress && w.NotflixWatchProgress.get(favoriteMedia)) {
      var removeResumeButton = node("button", "catalog-select resume-remove-detail", "Quitar de Seguir viendo");
      removeResumeButton.type = "button";
      removeResumeButton.addEventListener("click", function () {
        w.NotflixWatchProgress.remove(favoriteMedia);
        removeResumeButton.textContent = "Quitada de Seguir viendo";
        removeResumeButton.disabled = true;
      });
      actions.appendChild(removeResumeButton);
    }
    card.appendChild(backBar); card.appendChild(hero); card.appendChild(actions);
    if (episodeSelectors) card.appendChild(episodeSelectors);
    card.appendChild(sourceBox);
    layout.appendChild(card); layout.appendChild(related); root.appendChild(layout);
    loadRelatedFromCatalogs(meta, related);
    status("Ficha del catálogo. Buscando fuentes automáticamente…");
    w.NotflixRemote.refresh();
    w.setTimeout(function () { var activeView = byId("view-detail"); if (activeView && activeView.classList.contains("active") && current.catalog.type !== "series") sources.click(); }, 1200);
  }
  function openResume(media) {
    var entries = w.NotflixStremio && w.NotflixStremio.getCatalogs ? w.NotflixStremio.getCatalogs() : [], i, entry;
    for (i = 0; i < entries.length; i++) {
      entry = entries[i];
      if (entry.addon && entry.catalog && entry.addon.id === media.addonId && entry.catalog.id === media.catalogId && entry.catalog.type === media.catalogType) {
        var resumeMeta = media.meta || { id:media.id, name:media.title, poster:media.poster };
        if (media.imdbId) resumeMeta.imdb_id = media.imdbId;
        
        openMeta(entry, resumeMeta, function () { if (w.NotflixApp) w.NotflixApp.showView("home", true); });
        return;
      }
    }
    if (w.NotflixApp) w.NotflixApp.showView("home");
    status("El complemento que proporcionó este título ya no está instalado. Vuelve a instalarlo para continuar.");
  }
  function openBrowse(type) {
    selectedType = type === "tv" || type === "series" ? "series" : "movie";
    var panel = byId("stremio-catalog-panel"), view = byId("view-catalog"), resultsSection = byId("browse-results-section");
    if (w.NotflixApp) w.NotflixApp.showView("catalog", true);
    if (panel) panel.style.display = "block";
    if (resultsSection) resultsSection.style.display = "none";
    if (view) view.classList.add("catalog-browse-active");
    byId("catalog-browse-title").textContent = selectedType === "movie" ? "Películas" : "Series";
    renderCatalogList(false);
  }
  function openMeta(entry, meta, backCallback) { current = entry; currentExtra = {}; lastMetas = [meta]; currentBack = backCallback || function () { if (w.NotflixApp) w.NotflixApp.showView("catalog", true); }; if (w.NotflixApp) { w.NotflixApp.showView("detail", true); w.NotflixApp.pushBack(currentBack); } showMeta(meta); }
  function resetSearch() {
    var panel = byId("stremio-catalog-panel"), list = byId("stremio-catalog-list"), results = byId("detail-content"), section = byId("browse-results-section"), input = byId("search-input");
    if (panel) panel.style.display = "none";
    var catalogView = byId("view-catalog"); if (catalogView) catalogView.classList.remove("catalog-browse-active");
    if (list) { list.innerHTML = ""; list.style.display = "none"; }
    if (results) results.innerHTML = "";
    if (section) section.style.display = "none";
    if (input) input.value = "";
    status("Escribe un título para buscar.");
    if (w.NotflixRemote) w.NotflixRemote.refresh();
  }
  function init() { resetSearch(); }
  function openFavorite(media) {
    var entries = w.NotflixStremio && w.NotflixStremio.getCatalogs ? w.NotflixStremio.getCatalogs() : [];
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      if (entry.addon && entry.catalog && entry.addon.id === media.addonId && entry.catalog.id === media.catalogId && entry.catalog.type === media.catalogType) {
        openMeta(entry, media.meta || { id:media.id, name:media.title, poster:media.poster, imdb_id:media.imdbId }, function () { if (w.NotflixApp) w.NotflixApp.showView("favorites", true); });
        return;
      }
    }
    status("El complemento de este favorito ya no está instalado.");
  }
  w.NotflixStremioCatalogs = { init: init, refresh: resetSearch, renderHome: renderHome, openCatalog: openCatalog, openBrowse: openBrowse, openMeta: openMeta, openResume: openResume, openFavorite: openFavorite };
}(window, document));
