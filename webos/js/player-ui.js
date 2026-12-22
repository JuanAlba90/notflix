(function (w, d) {
  "use strict";
  var view = null, timer = null, visible = false, initialized = false;
  var HIDE_AFTER = 5000;
  function byId(id) { return d.getElementById(id); }
  function playerIsActive() {
    return !!(view && (view.classList.contains("active") || d.body.classList.contains("player-open")));
  }
  function isPlaying() {
    var video = byId("video-player");
    return !!(video && !video.paused && !video.ended);
  }
  function hideControls() {
    if (!view || !playerIsActive() || !isPlaying()) return;
    visible = false;
    view.classList.remove("controls-visible");
  }
  function reveal() {
    if (!view || !playerIsActive()) return;
    visible = true;
    view.classList.add("controls-visible");
    if (timer) w.clearTimeout(timer);
    timer = null;
    if (isPlaying()) timer = w.setTimeout(hideControls, HIDE_AFTER);
  }
  function onRemoteActivity(e) {
    if (!playerIsActive()) return;
    var key = e && (e.keyCode || e.which);
    if (key === 461 || key === 413 || key === 8 || key === 27) return;
    reveal();
  }
  function syncView() {
    if (!view) return;
    var active = view.classList.contains("active");
    d.body.classList.toggle("player-open", active);
    if (!active && timer) { w.clearTimeout(timer); timer = null; }
    if (!active && visible) {
      visible = false;
      view.classList.remove("controls-visible");
    }
  }
  function init() {
    if (initialized) return;
    view = byId("view-player");
    if (!view) return;
    initialized = true;
    var names = [
      ["player-rewind", "↶", "Retroceder 10 segundos"],
      ["player-play", "▶", "Reproducir o pausar"],
      ["player-forward", "↷", "Avanzar 30 segundos"],
      ["player-fit", "⛶", "Cambiar ajuste de imagen"]
    ];
    for (var i = 0; i < names.length; i++) {
      var button = byId(names[i][0]);
      if (button) {
        button.setAttribute("aria-label", names[i][2]);
        button.setAttribute("title", names[i][2]);
      }
    }
    var close = byId("close-player");
    if (close) { close.setAttribute("aria-label", "Volver al catálogo"); close.setAttribute("title", "Volver al catálogo"); }
    d.addEventListener("keydown", onRemoteActivity, true);
    d.addEventListener("keyup", onRemoteActivity, true);
    d.addEventListener("keypress", onRemoteActivity, true);
    d.addEventListener("focusin", onRemoteActivity, true);
    d.addEventListener("mousedown", onRemoteActivity, true);
    d.addEventListener("touchstart", onRemoteActivity, true);
    d.addEventListener("mousemove", onRemoteActivity, true);
    var video = byId("video-player");
    if (video) {
      video.addEventListener("playing", function () {
        var play = byId("player-play");
        if (play) play.setAttribute("aria-label", "Pausar");
        reveal();
      });
      video.addEventListener("pause", function () {
        var play = byId("player-play");
        if (play) play.setAttribute("aria-label", "Reproducir");
        reveal();
      });
      video.addEventListener("ended", function () {
        var play = byId("player-play");
        if (play) play.setAttribute("aria-label", "Reproducir");
        reveal();
      });
    }
    w.setInterval(syncView, 250);
  }
  w.NotflixPlayerUI = { init: init, reveal: reveal, hide: hideControls };
  if (d.readyState === "complete") init();
  else w.addEventListener("load", init);
}(window, document));
