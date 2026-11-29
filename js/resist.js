/* =========================================================
   СОПРОТИВЛЕНИЕ ПРИ АРЕСТЕ — тайминг, чтобы вырваться
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('resistScreen');
  const bar = document.getElementById('resistBar');
  const zoneEl = document.getElementById('resistZone');
  const markerEl = document.getElementById('resistMarker');
  const hintEl = document.getElementById('resistHint');
  const timeEl = document.getElementById('resistTime');
  const btn = document.getElementById('resistBtn');
  const kickerEl = document.getElementById('resistKicker');
  const titleEl = document.getElementById('resistTitle');

  const STR = {
    ru: { kicker: 'АРЕСТ · СОПРОТИВЛЕНИЕ', title: 'Вырваться из рук', hint: 'Жми кнопку, когда бегунок в зелёной зоне.', button: 'ВЫРВАТЬСЯ', ok: 'Ты вырвалась!', fail: 'Не успела.' },
    en: { kicker: 'ARREST · RESIST', title: 'Break free', hint: 'Press the button when the marker is in the green zone.', button: 'BREAK FREE', ok: 'You broke free!', fail: 'Too late.' }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];

  let active = false, cb = null, successCb = null, failCb = null;
  let marker = 0, dir = 1, zone = 0.42, width = 0.2, t = 0, raf = 0, last = 0;

  function open(opts) {
    active = true;
    successCb = opts && opts.onSuccess || null;
    failCb = opts && opts.onFail || null;
    marker = 0; dir = 1; t = 0; zone = 0.32 + Math.random() * 0.38; width = 0.18 + Math.random() * 0.07;
    screen.hidden = false;
    kickerEl.textContent = L().kicker;
    titleEl.textContent = L().title;
    hintEl.textContent = L().hint;
    btn.textContent = L().button;
    zoneEl.style.left = (zone * 100) + '%';
    zoneEl.style.width = (width * 100) + '%';
    markerEl.style.left = '0%';
    timeEl.textContent = '4.0';
    btn.disabled = false;
    if (raf) cancelAnimationFrame(raf);
    last = 0; raf = requestAnimationFrame(loop);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ring');
  }
  function close(success) {
    if (!active) return;
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(success ? 'ok' : 'err');
    const f = success ? successCb : failCb;
    successCb = null; failCb = null;
    if (f) f();
  }
  function attempt() {
    if (!active) return;
    btn.disabled = true;
    const inZone = marker >= zone && marker <= zone + width;
    close(inZone);
  }
  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; t += dt;
    marker += dir * dt * 0.85;
    if (marker >= 1) { marker = 1; dir = -1; }
    if (marker <= 0) { marker = 0; dir = 1; }
    markerEl.style.left = (marker * 100) + '%';
    timeEl.textContent = Math.max(0, 4 - t).toFixed(1);
    if (t >= 4) { close(false); return; }
    raf = requestAnimationFrame(loop);
  }
  btn.addEventListener('click', attempt);
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); attempt(); }
  });
  if (window.UFA_I18N) window.UFA_I18N.onChange(() => {
    if (!active) return;
    kickerEl.textContent = L().kicker;
    titleEl.textContent = L().title;
    hintEl.textContent = L().hint;
    btn.textContent = L().button;
  });

  window.GAME_RESIST = { open, abort: () => close(false), get active() { return active; } };
})();
