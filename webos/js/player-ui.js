(function (w, d) {
  "use strict";
  var view, controls, timer = null, lastActivity = 0, visible = true;
  var HIDE_AFTER = 4200, wasPlayerActive = false;
  function byId(id) { return d.getElementById(id); }
  function isPlaying() {
    var video = byId("video-player");
    return !!(video && !video.paused && !video.ended);
  }
  function showControls(focus) {
    if (!view) return;
    visible = true;
    view.classList.add("controls-visible");
    if (timer) w.clearTimeout(timer);
    if (isPlaying()) timer = w.setTimeout(hideControls, HIDE_AFTER);
    if (focus && byId("player-play")) byId("player-play").focus();
  }
  function hideControls() {
    if (!view || !isPlaying()) return;
    var active = d.activeElement;
    if (active && view.contains(active) && active.blur) active.blur();
    visible = false;
    view.classList.remove("controls-visible");
  }
  function activity(e) {
    if (!view || !view.classList.contains("active")) return;
    showControls(false);
  }
  function syncView() {
    var active = d.querySelector(".view.active");
    var playerActive = !!(active && active.id === "view-player");
    if (playerActive) d.body.classList.add("player-open");
    else d.body.classList.remove("player-open");
    if (playerActive && !wasPlayerActive) {
      showControls(false);
      if (isPlaying()) {
        var video = byId("video-player");
        if (video && !video.__notflixUiBound) {
          video.__notflixUiBound = true;
          video.addEventListener("playing", function () { showControls(false); });
          video.addEventListener("pause", function () { showControls(false); });
          video.addEventListener("ended", function () { showControls(false); });
        }
      }
    } else if (!playerActive && wasPlayerActive) {
      if (timer) { w.clearTimeout(timer); timer = null; }
      view.classList.remove("controls-visible");
      visible = false;
    }
    wasPlayerActive = playerActive;
  }
  function keyHandler(e) {
    if (!view || !view.classList.contains("active")) return;
    var key = e.keyCode || e.which;
    if (key === 461 || key === 413 || key === 8 || key === 27) return;
    if (!visible) {
      showControls(false);
      if (key === 13 || key === 23) {
        e.preventDefault(); e.stopPropagation();
      }
    } else {
      showControls(false);
    }
  }
  function init() {
    view = byId("view-player");
    if (!view) return;
    controls = view.querySelector(".player-controls");
    var names = [
      ["player-rewind", "↶", "Retroceder 10 segundos"],
      ["player-play", "▶", "Reproducir o pausar"],
      ["player-forward", "↷", "Avanzar 30 segundos"],
      ["player-fit", "⛶", "Cambiar ajuste de imagen"]
    ];
    for (var i = 0; i < names.length; i++) {
      var button = byId(names[i][0]);
      if (button) {
        button.textContent = names[i][1];
        button.setAttribute("aria-label", names[i][2]);
        button.setAttribute("title", names[i][2]);
      }
    }
    var close = byId("close-player");
    if (close) { close.textContent = "×"; close.setAttribute("aria-label", "Volver al catálogo"); }
    d.addEventListener("keydown", keyHandler, true);
    d.addEventListener("mousemove", activity);
    d.addEventListener("mousedown", activity);
    view.addEventListener("click", activity);
    var video = byId("video-player");
    if (video) {
      video.addEventListener("playing", function () { if (byId("player-play")) byId("player-play").textContent = "Ⅱ"; showControls(false); });
      video.addEventListener("pause", function () { if (byId("player-play")) byId("player-play").textContent = "▶"; showControls(false); });
      video.addEventListener("ended", function () { if (byId("player-play")) byId("player-play").textContent = "▶"; showControls(false); });
    }
    w.setInterval(syncView, 350);
  }
  if (d.readyState === "complete") init();
  else w.addEventListener("load", init);
}(window, document));
