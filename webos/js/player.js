(function (w, d) {
  "use strict";
  var video, label, lastView = "home", torrentActive = false, activeMedia = null, lastProgressSave = 0, restoreDone = false;
  var resumeTarget = null, resumeAttempts = 0;
  var statsTimer = null, waitingTimer = null, preparingTorrent = false;
  var progress, timeLabel, playButton, audioSelect, audioHint, audioPickerButton, audioPickerCurrent, audioPickerMenu;
  var audioList = null, audioRefreshTimer = null, fitMode = 0;
  var AUDIO_PREF = "notflix.webos.preferredAudioLanguage";
  var AUDIO_INDEX_PREF = "notflix.webos.preferredAudioTrackIndex";
  function byId(id) { return d.getElementById(id); }
  function status(value) { if (label) label.textContent = value; }
  function activeView() {
    var active = d.querySelector(".view.active");
    return active && active.id ? active.id.replace(/^view-/, "") : "home";
  }
  function clearTimers() {
    if (statsTimer) { clearInterval(statsTimer); statsTimer = null; }
    if (waitingTimer) { clearTimeout(waitingTimer); waitingTimer = null; }
    if (audioRefreshTimer) { clearTimeout(audioRefreshTimer); audioRefreshTimer = null; }
    preparingTorrent = false;
  }
  function stopTorrent() {
    if (torrentActive && w.NotflixTorrent) {
      torrentActive = false;
      w.NotflixTorrent.stop();
    }
  }
  function formatTime(value) {
    var seconds = Math.max(0, Math.floor(Number(value) || 0));
    var hours = Math.floor(seconds / 3600), minutes = Math.floor((seconds % 3600) / 60);
    var rest = seconds % 60;
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    return hours ? hours + ":" + pad(minutes) + ":" + pad(rest) : minutes + ":" + pad(rest);
  }
  function saveWatchProgress(force) {
    if (!activeMedia || !restoreDone || resumeTarget !== null || !video || !w.NotflixWatchProgress || !isFinite(video.duration) || video.duration <= 0) return;
    var now = Date.now();
    var mediaKind = String(activeMedia.type || "movie").toLowerCase();
    if (mediaKind !== "tv" && mediaKind !== "series" && mediaKind !== "episode" && video.currentTime / video.duration >= 0.95) {
      lastProgressSave = now;
      w.NotflixWatchProgress.complete(activeMedia, video.currentTime, video.duration);
      return;
    }
    if (!force && now - lastProgressSave < 4000) return;
    if (video.currentTime < 5 || video.currentTime >= video.duration - 15) return;
    lastProgressSave = now;
    w.NotflixWatchProgress.update(activeMedia, video.currentTime, video.duration);
  }
  function finishRestore() {
    if (resumeTarget === null || !video || Math.abs(video.currentTime - resumeTarget) > 4) return false;
    var restored = resumeTarget;
    resumeTarget = null;
    restoreDone = true;
    lastProgressSave = Date.now();
    status("Continuando desde " + formatTime(restored) + ".");
    updateClock();
    return true;
  }
  function restoreWatchProgress() {
    if (!activeMedia || restoreDone || !w.NotflixWatchProgress || !video || !isFinite(video.duration) || video.duration <= 0) return;
    if (resumeTarget === null) {
      var saved = w.NotflixWatchProgress.get(activeMedia);
      if (!saved || !(Number(saved.currentTime) > 5)) {
        restoreDone = true;
        return;
      }
      resumeTarget = Math.min(Number(saved.currentTime), Math.max(0, video.duration - 5));
      if (resumeTarget <= 5) {
        resumeTarget = null;
        restoreDone = true;
        return;
      }
      status("Recuperando posición guardada: " + formatTime(resumeTarget) + "…");
    }
    if (finishRestore()) return;
    if (video.readyState < 1 || video.seeking || resumeAttempts >= 8) return;
    try {
      resumeAttempts += 1;
      video.currentTime = resumeTarget;
      finishRestore();
    } catch (ignore) {}
  }
  function resetResume(media) {
    activeMedia = media || null;
    lastProgressSave = 0;
    restoreDone = !activeMedia;
    resumeTarget = null;
    resumeAttempts = 0;
  }
  function updateClock() {
    if (!video || !progress) return;
    var duration = isFinite(video.duration) ? video.duration : 0;
    var current = isFinite(video.currentTime) ? video.currentTime : 0;
    progress.max = duration > 0 ? String(Math.floor(duration)) : "0";
    if (d.activeElement !== progress) progress.value = String(Math.floor(current));
    if (timeLabel) timeLabel.textContent = formatTime(current) + " / " + (duration ? formatTime(duration) : "--:--");
  }
  var PLAYER_ICONS = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM14 5h4v14h-4z" fill="currentColor" stroke="none"/></svg>',
    rewind: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 3 12l8 7v-4.2c4.2-.5 7 1.1 9 4.2-.4-6.2-3.1-9.2-9-9.7V5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><text x="12" y="14.8" font-size="5.5" text-anchor="middle" fill="currentColor">10</text></svg>',
    forward: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m13 5 8 7-8 7v-4.2c-4.2-.5-7 1.1-9 4.2.4-6.2 3.1-9.2 9-9.7V5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><text x="12" y="14.8" font-size="5.5" text-anchor="middle" fill="currentColor">30</text></svg>',
    expand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4H4v4M16 4h4v4M4 16v4h4M20 16v4h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 4-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function setPlayerIcon(button, icon, labelText) {
    if (!button) return;
    button.innerHTML = PLAYER_ICONS[icon] || "";
    button.setAttribute("aria-label", labelText);
    button.setAttribute("title", labelText);
  }
  function updatePlayButton() {
    if (playButton) setPlayerIcon(playButton, video && !video.paused && !video.ended ? "pause" : "play",
      video && !video.paused && !video.ended ? "Pausar" : "Reproducir");
  }
  function togglePlay() {
    if (!video) return;
    if (video.paused || video.ended) {
      var result = video.play();
      if (result && result.catch) result.catch(function () { status("No se pudo iniciar. Comprueba la fuente y pulsa Reproducir."); });
    } else video.pause();
    updatePlayButton();
  }
  function audioTracks() { if (!video) return null; return video.audioTracks || video.webkitAudioTracks || null; }
  function preferredLanguage() {
    try { return String(w.localStorage.getItem(AUDIO_PREF) || "es").toLowerCase(); }
    catch (e) { return "es"; }
  }
  function trackLanguage(track) { return String((track && (track.language || track.lang || track.label)) || "").toLowerCase(); }
  function isSpanish(track) {
    var language = trackLanguage(track);
    return language === "es" || language.indexOf("es-") === 0 || language.indexOf("spa") === 0 ||
      language.indexOf("spanish") >= 0 || language.indexOf("español") >= 0 || language.indexOf("castellano") >= 0;
  }
  function displayTrackName(track, index) {
    var language = trackLanguage(track), name = track && (track.label || track.language);
    if (language === "es" || language.indexOf("spa") === 0 || language.indexOf("spanish") >= 0 || language.indexOf("español") >= 0) return "Español";
    if (language === "en" || language.indexOf("eng") === 0 || language.indexOf("english") >= 0) return "English";
    if (language === "fr" || language.indexOf("fra") === 0 || language.indexOf("french") >= 0) return "Français";
    if (language === "de" || language.indexOf("deu") === 0 || language.indexOf("german") >= 0) return "Deutsch";
    if (language === "it" || language.indexOf("ita") === 0 || language.indexOf("italian") >= 0) return "Italiano";
    if (language === "pt" || language.indexOf("por") === 0 || language.indexOf("portuguese") >= 0) return "Português";
    return name || ("Pista de audio " + (index + 1));
  }
  function renderAudioPicker() {
    if (!audioPickerButton || !audioPickerCurrent || !audioPickerMenu) return;
    var tracks = audioTracks(), count = tracks ? tracks.length : 0, selected = audioSelect ? Number(audioSelect.value) : -1;
    audioPickerMenu.innerHTML = "";
    if (!count) {
      audioPickerCurrent.textContent = "Audio integrado";
      audioPickerButton.disabled = true;
      return;
    }
    if (selected < 0 || selected >= count) selected = 0;
    audioPickerCurrent.textContent = displayTrackName(tracks[selected], selected);
    audioPickerButton.disabled = count < 2;
    for (var i = 0; i < count; i++) {
      var option = d.createElement("button");
      option.type = "button";
      option.className = "player-audio-option" + (i === selected ? " selected" : "");
      option.setAttribute("data-audio-index", String(i));
      option.setAttribute("aria-pressed", i === selected ? "true" : "false");
      option.textContent = displayTrackName(tracks[i], i);
      audioPickerMenu.appendChild(option);
    }
  }
  function closeAudioPicker(returnFocus) {
    if (!audioPickerMenu || !audioPickerButton) return;
    audioPickerMenu.hidden = true;
    audioPickerMenu.classList.remove("open");
    audioPickerButton.setAttribute("aria-expanded", "false");
    if (returnFocus) audioPickerButton.focus();
    if (w.NotflixRemote) w.NotflixRemote.refresh();
  }
  function toggleAudioPicker() {
    if (!audioPickerMenu || !audioPickerButton || audioPickerButton.disabled) return;
    var opening = audioPickerMenu.hidden;
    audioPickerMenu.hidden = !opening;
    audioPickerMenu.classList.toggle("open", opening);
    audioPickerButton.setAttribute("aria-expanded", opening ? "true" : "false");
    if (opening) {
      var selected = audioPickerMenu.querySelector(".player-audio-option.selected") || audioPickerMenu.querySelector(".player-audio-option");
      if (selected) selected.focus();
    } else audioPickerButton.focus();
    if (w.NotflixRemote) w.NotflixRemote.refresh();
  }
  function refreshAudioTracks() {
    var tracks = audioTracks(), i, track, option, selected = -1, count = tracks ? tracks.length : 0;
    if (!audioSelect) return;
    if (!tracks || !count) {
      audioList = tracks; audioSelect.innerHTML = "";
      option = d.createElement("option"); option.value = "-1"; option.textContent = "Audio integrado en la fuente";
      audioSelect.appendChild(option); audioSelect.disabled = true; renderAudioPicker();
      if (audioHint) audioHint.textContent = "El navegador del televisor no ha expuesto pistas de audio seleccionables para esta fuente.";
      if (w.NotflixRemote) w.NotflixRemote.refresh();
      return;
    }
    audioList = tracks; audioSelect.innerHTML = "";
    for (i = 0; i < count; i++) {
      track = tracks[i]; option = d.createElement("option"); option.value = String(i);
      option.textContent = displayTrackName(track, i); audioSelect.appendChild(option);
    }
    audioSelect.disabled = count < 2;
    for (i = 0; i < count; i++) if (tracks[i].enabled) { selected = i; break; }
    var preferred = preferredLanguage(), preferredIndex = -1;
    for (i = 0; i < count; i++) {
      var language = trackLanguage(tracks[i]);
      if (language === preferred || language.indexOf(preferred + "-") === 0 || (preferred === "es" && isSpanish(tracks[i]))) { preferredIndex = i; break; }
    }
    if (preferredIndex < 0) {
      try { var savedIndex = parseInt(w.localStorage.getItem(AUDIO_INDEX_PREF), 10); if (!isNaN(savedIndex) && savedIndex >= 0 && savedIndex < count) preferredIndex = savedIndex; } catch (ignore3) {}
    }
    if (preferredIndex >= 0 && (selected < 0 || selected !== preferredIndex)) { selected = preferredIndex; selectAudioTrack(selected, false); }
    else if (selected < 0) {
      for (i = 0; i < count; i++) if (isSpanish(tracks[i])) { selected = i; break; }
      if (selected < 0) selected = 0;
      if (selected >= 0) selectAudioTrack(selected, false);
    }
    if (selected >= 0) audioSelect.value = String(selected);
    renderAudioPicker();
    var hasLanguageMetadata = false;
    for (i = 0; i < count; i++) if (trackLanguage(tracks[i]) && trackLanguage(tracks[i]) !== "und") { hasLanguageMetadata = true; break; }
    if (audioHint) audioHint.textContent = count < 2
      ? "Esta fuente solo expone una pista de audio; no hay otro idioma que seleccionar."
      : (hasLanguageMetadata ? count + " pistas detectadas. Se prioriza español cuando está disponible."
        : count + " pistas detectadas. webOS 4.x no informa del idioma: prueba las pistas numeradas. Tu selección se recordará.");
    if (w.NotflixRemote) w.NotflixRemote.refresh();
  }
  function selectAudioTrack(index, remember) {
    var tracks = audioTracks(), i, track;
    if (!tracks || index < 0 || index >= tracks.length) return;
    for (i = 0; i < tracks.length; i++) { track = tracks[i]; try { track.enabled = i === index; } catch (ignore) {} }
    if (remember) {
      var language = trackLanguage(tracks[index]);
      try { w.localStorage.setItem(AUDIO_INDEX_PREF, String(index)); if (language) w.localStorage.setItem(AUDIO_PREF, language); } catch (ignore2) {}
    }
    audioSelect.value = String(index);
    renderAudioPicker();
    status("Pista de audio: " + (tracks[index].label || tracks[index].language || ("Pista " + (index + 1))) + ".");
  }
  function showStats() {
    if (!w.NotflixTorrent || !w.NotflixTorrent.getStats) return;
    w.NotflixTorrent.getStats(function (error, data) {
      if (error || !data || (!torrentActive && !preparingTorrent)) return;
      if (!data.stats) { if (preparingTorrent) status("Preparando torrent · esperando la primera respuesta del motor…"); return; }
      var stats = data.stats || {}, rate = Number(stats.downBps || 0), peers = Number(stats.peers || 0), seeds = Number(stats.seeds || 0);
      var mbps = (rate * 8 / 1000000).toFixed(2);
      if (preparingTorrent) status("Preparando torrent · " + mbps + " Mb/s · " + peers + " pares · " + seeds + " semillas.");
      else if (torrentActive && video && video.paused && rate > 0) status("Recibiendo datos · " + mbps + " Mb/s · " + peers + " pares.");
    });
  }
  function startStats() { if (statsTimer) clearInterval(statsTimer); statsTimer = setInterval(showStats, 5000); showStats(); }
  function play(url, returnView, media) {
    url = String(url || "").replace(/^\s+|\s+$/g, "");
    if (!/^https?:\/\//i.test(url)) { status("La fuente no contiene una URL HTTP/HTTPS reproducible."); return; }
    saveWatchProgress(true);
    var isLocalTorrent = /^http:\/\/127\.0\.0\.1:11472\//i.test(url);
    if (torrentActive && !isLocalTorrent) stopTorrent();
    clearTimers(); torrentActive = isLocalTorrent;
    lastView = returnView || activeView();
    if (lastView === "player") lastView = "home";
    w.NotflixApp.showView("player", true);
    if (w.NotflixPlayerUI) w.NotflixPlayerUI.reveal();
    video.pause(); video.removeAttribute("src"); video.load();
    resetResume(media);
    video.src = url; video.load();
    if (audioSelect) { audioSelect.disabled = true; audioSelect.innerHTML = ""; }
     closeAudioPicker(false); renderAudioPicker();
    status("Abriendo fuente de vídeo…");
    if (torrentActive) startStats();
    var promise = video.play();
    if (promise && promise.then) promise.then(function () { status("Reproduciendo."); }, function () { status("La fuente está preparada. Pulsa Reproducir en los controles."); });
    updatePlayButton(); updateClock(); refreshAudioTracks();
    var playFocus = byId("player-play"); if (playFocus) playFocus.focus();
  }
  function playTorrent(stream, media) {
    if (!w.NotflixTorrent) { w.NotflixApp.showView("player"); status("El módulo del motor BitTorrent no está disponible en esta instalación."); return; }
    lastView = activeView(); if (lastView === "player") lastView = "home";
    saveWatchProgress(true); clearTimers(); stopTorrent();
    w.NotflixApp.showView("player");
    if (w.NotflixPlayerUI) w.NotflixPlayerUI.reveal();
    video.pause(); video.removeAttribute("src"); video.load();
    resetResume(null);
    preparingTorrent = true; status("Iniciando servicio BitTorrent del televisor…"); startStats();
    w.NotflixTorrent.open(stream, function (error, url) {
      preparingTorrent = false;
      if (error) {
        if (statsTimer) { clearInterval(statsTimer); statsTimer = null; }
        w.NotflixTorrent.stop(); status("No se pudo preparar esta fuente torrent: " + error.message); return;
      }
      play(url, lastView, media);
    }, function (message) { status(message); });
  }
  function armWaitingWatchdog() {
    if (waitingTimer) clearTimeout(waitingTimer);
    waitingTimer = setTimeout(function () {
      if (!video || video.paused || video.ended) return;
      status(torrentActive ? "El reproductor sigue esperando datos del torrent. Comprueba pares, semillas y compatibilidad del archivo."
        : "El vídeo lleva 30 segundos sin recibir datos. La fuente puede estar bloqueada o no responder.");
      showStats();
    }, 30000);
  }
  function close() {
    clearTimers(); saveWatchProgress(true); activeMedia = null; resumeTarget = null;
    video.pause(); video.removeAttribute("src"); video.load(); stopTorrent();
    w.NotflixApp.showView(lastView, true);
    if (w.NotflixWatchProgress) w.NotflixWatchProgress.renderHome();
  }
  function handlePlayerKey(event) {
    if (activeView() !== "player") return;
    if (w.NotflixPlayerUI) w.NotflixPlayerUI.reveal();
    var key = event.keyCode || event.which, target = event.target || d.activeElement;
    if (target && target.closest && target.closest(".player-audio-picker")) return;
    if ((key === 37 || key === 39) && video && !video.paused && !video.ended) {
      var durationForSeek = isFinite(video.duration) ? video.duration : 0;
      video.currentTime = Math.max(0, Math.min(durationForSeek || Infinity, video.currentTime + (key === 37 ? -10 : 10)));
      updateClock(); event.preventDefault(); event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      return;
    }
    if (key === 415 || key === 10252 || key === 179 || key === 32) { togglePlay(); event.preventDefault(); event.stopPropagation(); return; }
    if (key === 19) { video.pause(); event.preventDefault(); event.stopPropagation(); return; }
    if (key === 412 || key === 417) {
      var jump = key === 412 ? -10 : 30;
      video.currentTime = Math.max(0, Math.min(isFinite(video.duration) ? video.duration : video.currentTime + 30, video.currentTime + jump));
      updateClock(); event.preventDefault(); event.stopPropagation(); return;
    }
    if (key === 413) { close(); event.preventDefault(); event.stopPropagation(); return; }
    if (target === audioSelect && (key === 38 || key === 40)) {
      var audioIndex = audioSelect.selectedIndex + (key === 38 ? -1 : 1);
      if (audioIndex >= 0 && audioIndex < audioSelect.options.length) { audioSelect.selectedIndex = audioIndex; selectAudioTrack(audioIndex, true); }
      event.preventDefault(); event.stopPropagation(); return;
    }
    if (target === progress && (key === 37 || key === 39)) {
      var duration = isFinite(video.duration) ? video.duration : 0;
      video.currentTime = Math.max(0, Math.min(duration || video.currentTime + 10, video.currentTime + (key === 37 ? -10 : 10)));
      progress.value = String(Math.floor(video.currentTime)); updateClock(); event.preventDefault(); event.stopPropagation(); return;
    }
    if (target === progress && key === 13) { video.currentTime = Number(progress.value); updateClock(); event.preventDefault(); event.stopPropagation(); return; }
  }
  function init() {
    video = byId("video-player"); label = byId("player-status"); progress = byId("player-progress");
    timeLabel = byId("player-time"); playButton = byId("player-play"); audioSelect = byId("player-audio"); audioHint = byId("player-audio-hint");
     audioPickerButton = byId("player-audio-button"); audioPickerCurrent = byId("player-audio-current"); audioPickerMenu = byId("player-audio-menu");
     if (audioPickerButton) audioPickerButton.addEventListener("click", toggleAudioPicker);
     if (audioPickerMenu) audioPickerMenu.addEventListener("click", function (event) {
       var option = event.target && event.target.closest ? event.target.closest("[data-audio-index]") : null;
       if (!option) return;
       selectAudioTrack(Number(option.getAttribute("data-audio-index")), true);
       closeAudioPicker(true);
     });
     if (audioPickerMenu) audioPickerMenu.addEventListener("keydown", function (event) {
       var key = event.keyCode || event.which, options = audioPickerMenu.querySelectorAll(".player-audio-option"), i, active = d.activeElement;
       if (key === 27 || key === 461 || key === 413) { closeAudioPicker(true); event.preventDefault(); event.stopPropagation(); return; }
       if (key === 38 || key === 40) {
         for (i = 0; i < options.length; i++) if (options[i] === active) break;
         i = Math.max(0, Math.min(options.length - 1, i + (key === 38 ? -1 : 1)));
         if (options[i]) options[i].focus();
         event.preventDefault(); event.stopPropagation();
       }
     });
    byId("play-url").addEventListener("click", function () { play(byId("media-url").value, "settings"); });
    byId("player-play").addEventListener("click", togglePlay);
    byId("player-rewind").addEventListener("click", function () { video.currentTime = Math.max(0, video.currentTime - 10); updateClock(); });
    byId("player-forward").addEventListener("click", function () { video.currentTime = Math.min(video.duration || video.currentTime + 30, video.currentTime + 30); updateClock(); });
    progress.addEventListener("input", function () { if (timeLabel) timeLabel.textContent = formatTime(progress.value) + " / " + (isFinite(video.duration) ? formatTime(video.duration) : "--:--"); });
    progress.addEventListener("change", function () { video.currentTime = Number(progress.value); updateClock(); });
    audioSelect.addEventListener("change", function () { selectAudioTrack(Number(audioSelect.value), true); });
    setPlayerIcon(byId("player-rewind"), "rewind", "Retroceder 10 segundos");
    setPlayerIcon(byId("player-forward"), "forward", "Avanzar 30 segundos");
    setPlayerIcon(byId("player-fit"), "expand", "Ajustar a pantalla");
    setPlayerIcon(byId("close-player"), "back", "Volver al catálogo");
    byId("player-fit").addEventListener("click", function () {
      fitMode = (fitMode + 1) % 3;
      video.style.objectFit = fitMode === 0 ? "contain" : fitMode === 1 ? "cover" : "fill";
      setPlayerIcon(byId("player-fit"), "expand", fitMode === 0 ? "Ajustar a pantalla" : fitMode === 1 ? "Ampliar imagen" : "Estirar imagen");
    });
    byId("close-player").addEventListener("click", close);
    d.addEventListener("keydown", handlePlayerKey, true);
    video.addEventListener("loadstart", function () { status("Conectando con la fuente…"); updatePlayButton(); });
    w.addEventListener("pagehide", function () { saveWatchProgress(true); });
    video.addEventListener("loadedmetadata", function () {
      if (waitingTimer) { clearTimeout(waitingTimer); waitingTimer = null; }
      refreshAudioTracks(); updateClock(); restoreWatchProgress();
      if (audioRefreshTimer) clearTimeout(audioRefreshTimer);
      audioRefreshTimer = setTimeout(refreshAudioTracks, 1200);
    });
    video.addEventListener("loadeddata", restoreWatchProgress);
    video.addEventListener("canplay", restoreWatchProgress);
    video.addEventListener("seeked", function () { if (!finishRestore()) restoreWatchProgress(); });
    video.addEventListener("progress", restoreWatchProgress);
    video.addEventListener("durationchange", function () { updateClock(); restoreWatchProgress(); });
    video.addEventListener("timeupdate", function () { restoreWatchProgress(); updateClock(); saveWatchProgress(false); });
    video.addEventListener("play", updatePlayButton);
    video.addEventListener("pause", function () { saveWatchProgress(true); updatePlayButton(); if (video && !video.ended && torrentActive) showStats(); });
    video.addEventListener("ended", function () {
      saveWatchProgress(true);
      clearTimers(); stopTorrent(); if (activeMedia && w.NotflixWatchProgress) w.NotflixWatchProgress.remove(activeMedia);
      activeMedia = null; resumeTarget = null; restoreDone = true; updatePlayButton(); status("Reproducción finalizada.");
    });
    video.addEventListener("error", function () {
      var error = video.error, code = error ? error.code : 0;
      var messages = {1:"La reproducción se ha cancelado.",2:"Error de red al recibir el vídeo.",3:"Error de decodificación: el códec, perfil o pista de audio no es compatible con webOS.",4:"Formato o fuente no compatible con el reproductor del televisor."};
      clearTimers(); stopTorrent();
      status((messages[code] || "No se pudo reproducir la fuente.") + " (código " + code + ", red " + video.networkState + ", estado " + video.readyState + ").");
    });
    video.addEventListener("playing", function () {
      restoreWatchProgress();
      if (waitingTimer) { clearTimeout(waitingTimer); waitingTimer = null; }
      if (resumeTarget !== null) status("Aplicando el punto de reanudación…");
      else status("Reproduciendo.");
      if (statsTimer) { clearInterval(statsTimer); statsTimer = null; }
      updatePlayButton();
    });
    video.addEventListener("waiting", armWaitingWatchdog); video.addEventListener("stalled", armWaitingWatchdog);
    var tracks = audioTracks();
    if (tracks && tracks.addEventListener) {
      tracks.addEventListener("addtrack", refreshAudioTracks); tracks.addEventListener("removetrack", refreshAudioTracks); tracks.addEventListener("change", refreshAudioTracks);
    }
    refreshAudioTracks(); updateClock();
  }
  w.NotflixPlayer = { init:init, play:play, playTorrent:playTorrent };
}(window, document));
