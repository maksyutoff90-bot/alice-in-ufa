/* =========================================================
   ПОМОЩНИК ОГРАБЛЕНИЯ — ролевая мини-игра второго игрока
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('heistScreen');
  const titleEl = document.getElementById('heistTitle');
  const roleEl = document.getElementById('heistRole');
  const hintEl = document.getElementById('heistHint');
  const statusEl = document.getElementById('heistStatus');
  const zoneEl = document.getElementById('heistZone');
  const markerEl = document.getElementById('heistMarker');
  const helpBtn = document.getElementById('heistHelp');
  const closeBtn = document.getElementById('heistClose');
  if (!screen || !helpBtn) return;

  const T = k => window.UFA_I18N ? window.UFA_I18N.t(k) : k;
  let active = false, role = 'lookout', kind = 'store', onHelp = null, onClose = null;
  let marker = 0, dir = 1, zone = 40, zoneW = 24, raf = 0, last = 0, speed = 48, cool = 0, hits = 0;

  function pickZone() {
    zoneW = role === 'lookout' ? 28 : role === 'hacker' ? 20 : 24;
    zone = 18 + Math.random() * (100 - 36 - zoneW) + zoneW / 2;
    zoneEl.style.left = (zone - zoneW / 2) + '%';
    zoneEl.style.width = zoneW + '%';
  }
  function paint() {
    markerEl.style.left = Math.max(0, Math.min(100, marker)) + '%';
  }
  function loop(now) {
    if (!active) return;
    const dt = Math.min(.05, last ? (now - last) / 1000 : .016);
    last = now;
    marker += dir * speed * dt;
    if (marker > 100) { marker = 100; dir = -1; }
    if (marker < 0) { marker = 0; dir = 1; }
    if (cool > 0) cool -= dt;
    paint();
    raf = requestAnimationFrame(loop);
  }
  function open(opts) {
    if (active) return;
    active = true;
    role = (opts && opts.role) || 'lookout';
    kind = (opts && opts.kind) || 'store';
    onHelp = opts && opts.onHelp || null;
    onClose = opts && opts.onClose || null;
    marker = 0; dir = 1; speed = role === 'hacker' ? 58 : role === 'driver' ? 52 : 46;
    hits = 0; cool = 0;
    pickZone();
    titleEl.textContent = T('heist.title');
    roleEl.textContent = T('heist.role_' + role);
    hintEl.textContent = T('heist.hint_' + role);
    statusEl.textContent = T('heist.ready');
    helpBtn.disabled = false;
    screen.hidden = false;
    document.body.classList.add('modal-open');
    last = 0;
    if (raf) cancelAnimationFrame(raf);
    paint();
    raf = requestAnimationFrame(loop);
  }
  function close() {
    if (!active) return;
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    document.body.classList.remove('modal-open');
    const f = onClose; onHelp = null; onClose = null;
    if (f) f();
  }
  function help() {
    if (!active || cool > 0) return;
    cool = .45;
    const ok = Math.abs(marker - zone) <= zoneW / 2;
    if (ok) {
      hits++;
      statusEl.textContent = T('heist.ok');
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok');
      if (onHelp) onHelp(true);
      pickZone();
    } else {
      statusEl.textContent = T('heist.miss');
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
      if (onHelp) onHelp(false);
    }
  }

  helpBtn.addEventListener('click', help);
  if (closeBtn) closeBtn.addEventListener('click', close);
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); help(); }
    if (e.code === 'Escape') { e.preventDefault(); close(); }
  });
  if (window.UFA_I18N && window.UFA_I18N.onChange) window.UFA_I18N.onChange(() => {
    if (!active) return;
    titleEl.textContent = T('heist.title');
    roleEl.textContent = T('heist.role_' + role);
    hintEl.textContent = T('heist.hint_' + role);
  });

  window.GAME_HEIST = { open, close, get active() { return active; }, get hits() { return hits; } };
})();
