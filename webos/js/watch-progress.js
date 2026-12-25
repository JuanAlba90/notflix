(function (w, d) {
  "use strict";
  var KEY = "notflix.webos.watchProgress.v1", MAX_ITEMS = 40;
  function read() {
    try {
      var value = JSON.parse(w.localStorage.getItem(KEY) || "[]");
      return Object.prototype.toString.call(value) === "[object Array]" ? value : [];
    } catch (e) { return []; }
  }
  function write(items) {
    try { w.localStorage.setItem(KEY, JSON.stringify(items)); return true; }
    catch (e) { return false; }
  }
  function mediaType(media) {
    var type = String(media && media.type || "movie").toLowerCase();
    return type === "tv" || type === "series" ? "tv" : "movie";
  }
  function identity(media) {
    if (!media) return "";
    var id = media.imdbId || media.imdb_id || media.tmdbId || media.id || "";
    return mediaType(media) + ":" + String(id).toLowerCase();
  }
  function matches(record, media) {
    if (!record || !media) return false;
    var saved = record.media || {}, type = mediaType(media);
    if (mediaType(saved) !== type) return false;
    var currentIds = [media.imdbId, media.imdb_id, media.tmdbId, media.id];
    var savedIds = [saved.imdbId, saved.imdb_id, saved.tmdbId, saved.id];
    if (record.key && record.key === identity(media)) return true;
    for (var a = 0; a < currentIds.length; a++) {
      if (!currentIds[a]) continue;
      for (var b = 0; b < savedIds.length; b++) {
        if (savedIds[b] && String(currentIds[a]).toLowerCase() === String(savedIds[b]).toLowerCase()) return true;
      }
    }
    return false;
  }
  function get(media) {
    var key = identity(media), items = read(), i;
    for (i = 0; i < items.length; i++) if (items[i].key === key || matches(items[i], media)) return items[i];
    return null;
  }
  function update(media, currentTime, duration) {
    var key = identity(media), items = read(), i, record;
    if (!key || !media || !(currentTime > 0) || !(duration > 0)) return false;
    record = { key:key, media:media, currentTime:Math.floor(currentTime), duration:Math.floor(duration), updatedAt:Date.now() };
    for (i = items.length - 1; i >= 0; i--) if (items[i].key === key || matches(items[i], media)) items.splice(i, 1);
    items.unshift(record);
    if (items.length > MAX_ITEMS) items.length = MAX_ITEMS;
    return write(items);
  }
  function remove(media) {
    var key = identity(media), items = read(), changed = false;
    for (var i = items.length - 1; i >= 0; i--) if (items[i].key === key || matches(items[i], media)) { items.splice(i, 1); changed = true; }
    if (changed) write(items);
    renderHome();
  }
  function formatTime(value) {
    var n = Math.max(0, Math.floor(Number(value) || 0)), h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60);
    function pad(v) { return v < 10 ? "0" + v : String(v); }
    return h ? h + ":" + pad(m) + ":" + pad(n % 60) : m + ":" + pad(n % 60);
  }
  function node(tag, cls, value) {
    var el = d.createElement(tag);
    if (cls) el.className = cls;
    if (typeof value !== "undefined") el.textContent = value;
    return el;
  }
  function renderHome() {
    var root = d.getElementById("home-continue-rail"), section = d.getElementById("home-continue-section");
    if (!root || !section) return;
    var items = read(), i, record, media, wrap, button, removeButton, img, caption, bar, fill, remaining, percent;
    root.innerHTML = "";
    section.style.display = items.length ? "block" : "none";
    for (i = 0; i < items.length; i++) {
      record = items[i]; media = record.media || {};
      wrap = node("div", "resume-item");\n      button = node("button", "home-poster resume-poster");
      button.type = "button";
      button.setAttribute("aria-label", "Continuar " + (media.title || "película") + " desde " + formatTime(record.currentTime));
      img = node("img"); img.alt = "";
      img.src = media.poster || "";
      button.appendChild(img);
      caption = node("span", "home-poster-caption", media.title || "Continuar viendo");
      button.appendChild(caption);
      remaining = Math.max(0, record.duration - record.currentTime);
      var detail = node("span", "resume-time", "Continuar · " + formatTime(remaining) + " restantes");
      button.appendChild(detail);
      bar = node("span", "resume-progress");
      fill = node("span", "resume-progress-fill");
      percent = Math.max(0, Math.min(100, record.currentTime / record.duration * 100));
      fill.style.width = percent.toFixed(1) + "%";
      bar.appendChild(fill); button.appendChild(bar);
      button.addEventListener("click", (function (saved) {
        return function () {
          var m = saved.media || {};
          if (m.provider === "stremio" && w.NotflixStremioCatalogs && w.NotflixStremioCatalogs.openResume) w.NotflixStremioCatalogs.openResume(m);
          else if (w.NotflixCatalog && w.NotflixCatalog.openResume) w.NotflixCatalog.openResume(m);
        };
      }(record)));
      wrap.appendChild(button);\n      removeButton = node("button", "resume-remove", "Quitar");\n      removeButton.type = "button";\n      removeButton.setAttribute("aria-label", "Quitar " + (media.title || "título") + " de Seguir viendo");\n      removeButton.addEventListener("click", (function (savedMedia) { return function (event) { if (event && event.stopPropagation) event.stopPropagation(); remove(savedMedia); }; }(media)));\n      wrap.appendChild(removeButton);\n      root.appendChild(wrap);
    }
    if (w.NotflixRemote) w.NotflixRemote.refresh();
  }
  w.NotflixWatchProgress = { get:get, update:update, remove:remove, list:read, renderHome:renderHome, identity:identity };
  w.addEventListener("load", renderHome);
}(window, document));
