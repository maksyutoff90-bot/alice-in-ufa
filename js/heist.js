/* =========================================================
   ПОМОЩНИК ОГРАБЛЕНИЯ — роли, общий экран и погоня
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('heistScreen');
  const cv = document.getElementById('heistCanvas');
  const c = cv && cv.getContext('2d');
  const titleEl = document.getElementById('heistTitle');
  const roleEl = document.getElementById('heistRole');
  const hintEl = document.getElementById('heistHint');
  const statusEl = document.getElementById('heistStatus');
  const zoneEl = document.getElementById('heistZone');
  const markerEl = document.getElementById('heistMarker');
  const barEl = document.querySelector('.heist-bar');
  const controlsEl = document.getElementById('heistControls');
  const helpBtn = document.getElementById('heistHelp');
  const closeBtn = document.getElementById('heistClose');
  const leftBtn = document.getElementById('heistLeft');
  const rightBtn = document.getElementById('heistRight');
  if (!screen || !helpBtn || !cv || !c) return;
  c.imageSmoothingEnabled = false;

  const T = k => window.UFA_I18N ? window.UFA_I18N.t(k) : k;
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  let active = false, role = 'lookout', kind = 'store', onHelp = null, onClose = null;
  let marker = 0, dir = 1, zone = 40, zoneW = 24, timer = 0, last = 0, speed = 48, cool = 0, hits = 0;
  let view = { phase: '', alarm: 0, threat: 0, loot: 0 };
  let chase = null, chaseDir = 0;

  function pickZone() {
    zoneW = role === 'lookout' ? 28 : role === 'hacker' ? 20 : 24;
    zone = 18 + Math.random() * (100 - 36 - zoneW) + zoneW / 2;
    zoneEl.style.left = (zone - zoneW / 2) + '%';
    zoneEl.style.width = zoneW + '%';
  }
  function paint() { markerEl.style.left = clamp(marker, 0, 100) + '%'; }

  function open(opts) {
    if (active) return;
    active = true;
    role = (opts && opts.role) || 'lookout';
    kind = (opts && opts.kind) || 'store';
    onHelp = opts && opts.onHelp || null;
    onClose = opts && opts.onClose || null;
    marker = 0; dir = 1; speed = role === 'hacker' ? 58 : 46;
    hits = 0; cool = 0; view = { phase: '', alarm: 0, threat: 0, loot: 0 };
    chase = role === 'driver' ? { x: 150, dist: 0, t: 0, hits: 0, obstacles: [], spawn: 0 } : null;
    pickZone();
    titleEl.textContent = T('heist.title');
    roleEl.textContent = T('heist.role_' + role);
    hintEl.textContent = T('heist.hint_' + role);
    statusEl.textContent = T('heist.ready');
    if (barEl) barEl.hidden = role === 'driver';
    if (controlsEl) controlsEl.hidden = role !== 'driver';
    helpBtn.hidden = role === 'driver';
    helpBtn.disabled = false;
    screen.hidden = false;
    document.body.classList.add('modal-open');
    last = 0;
    if (timer) clearInterval(timer);
    paint();
    timer = setInterval(loop, 50);
  }
  function close() {
    if (!active) return;
    active = false;
    if (timer) { clearInterval(timer); timer = 0; }
    screen.hidden = true;
    document.body.classList.remove('modal-open');
    const f = onClose; onHelp = null; onClose = null; chase = null;
    if (f) f();
  }
  function help() {
    if (!active || cool > 0 || role === 'driver') return;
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
  function updateState(s) {
    if (!s || typeof s !== 'object') return;
    view.phase = String(s.phase || '');
    view.alarm = clamp(Number(s.alarm) || 0, 0, 100);
    view.threat = clamp(Number(s.threat) || 0, 0, 100);
    view.loot = Math.max(0, Number(s.loot) || 0);
    if (!chase) drawScene();
  }

  function loop() {
    if (!active) return;
    const now = performance.now();
    const dt = Math.min(.05, last ? (now - last) / 1000 : .05);
    last = now;
    if (chase) updateChase(dt); else {
      marker += dir * speed * dt;
      if (marker > 100) { marker = 100; dir = -1; }
      if (marker < 0) { marker = 0; dir = 1; }
      paint();
      if (cool > 0) cool -= dt;
      drawScene();
    }
  }

  function drawScene() {
    R(0, 0, 300, 150, '#1d1a1c');
    R(0, 0, 300, 6, '#3a3a42');
    // лампа
    c.globalAlpha = .12 + .05 * Math.sin(Date.now() / 220);
    c.fillStyle = view.alarm > 60 ? '#ff4a4a' : '#ffe8b0';
    c.beginPath(); c.arc(150, 12, 60, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
    // прилавок/сейф
    if (kind === 'bank') {
      R(190, 38, 76, 74, '#2f3338');
      R(194, 42, 68, 66, '#4a5058');
      R(198, 46, 60, 58, '#343a40');
      ell(258, 75, 17, '#788089');
      ell(258, 75, 12, '#4a5058');
      ell(258, 75, 4, '#22262a');
    } else {
      R(58, 62, 184, 38, '#5e4128');
      R(62, 66, 176, 30, '#8a6242');
      R(190, 52, 34, 18, '#3a424c');
      R(193, 55, 28, 7, '#1b2838');
    }
    // Элис
    if (window.GAME_ART) {
      const A = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', coat: '#e08aa8', scarf: '#fff0d8', hatType: 'none', pants: '#2f3d4d', noStar: true };
      window.GAME_ART.drawPerson(c, 82, 126, A, 'right', 0, 1.5, {});
    }
    // полосы
    R(12, 118, 80, 4, 'rgba(255,255,255,.12)');
    R(12, 118, Math.round(80 * view.alarm / 100), 4, view.alarm > 65 ? '#ff5a4a' : '#ffd98a');
    R(12, 126, 80, 4, 'rgba(255,255,255,.12)');
    R(12, 126, Math.round(80 * view.threat / 100), 4, '#9fe0a8');
    c.font = '700 7px "Golos Text", sans-serif';
    c.fillStyle = '#ffe8b0';
    c.fillText(T('heist.syncAlarm', { n: Math.round(view.alarm) }), 12, 113);
    c.fillStyle = '#bff0c8';
    c.fillText('$' + Math.round(view.loot), 250, 113);
    // рамка
    c.strokeStyle = 'rgba(232,180,90,.25)';
    c.strokeRect(.5, .5, 299, 149);
  }
  function ell(x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }

  function updateChase(dt) {
    chase.t += dt;
    chase.x = clamp(chase.x + chaseDir * 135 * dt, 22, 278);
    chase.dist = Math.min(100, chase.t * 14);
    chase.spawn -= dt;
    if (chase.spawn <= 0) {
      chase.spawn = .55;
      chase.obstacles.push({ x: 30 + Math.random() * 240, y: -12, w: 20, h: 12 });
    }
    for (const o of chase.obstacles) {
      o.y += (110 + chase.dist) * dt;
      if (o.y > 124 && o.y < 142 && Math.abs(o.x - chase.x) < 18) {
        if (!o.hit) { o.hit = true; chase.hits++; statusEl.textContent = T('heist.crash'); }
      }
    }
    chase.obstacles = chase.obstacles.filter(o => o.y < 160);
    drawChase();
    if (chase.t >= 7.2) {
      const ok = chase.hits < 3;
      statusEl.textContent = ok ? T('heist.escapeOk') : T('heist.escapeFail');
      if (onHelp) onHelp(ok);
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(ok ? 'level' : 'err');
      chase = { x: 150, dist: 0, t: 0, hits: 0, obstacles: [], spawn: 0 };
    }
  }
  function drawChase() {
    R(0, 0, 300, 150, '#101820');
    R(0, 0, 300, 34, '#182a3a');
    R(0, 34, 300, 3, '#2f4d5e');
    R(0, 128, 300, 22, '#1e2a34');
    for (let i = 0; i < 10; i++) R(i * 32, 122, 18, 2, 'rgba(255,232,176,.35)');
    R(16, 40, 3, 96, '#5b6b4a');
    R(281, 40, 3, 96, '#5b6b4a');
    // машина
    R(chase.x - 13, 118, 26, 12, '#c8443b');
    R(chase.x - 9, 112, 18, 7, '#e0675c');
    R(chase.x - 6, 114, 12, 4, '#33546b');
    // препятствия
    for (const o of chase.obstacles) {
      R(o.x, o.y, o.w, o.h, o.hit ? '#6a3a3a' : '#e8b45a');
      R(o.x + 3, o.y + 2, o.w - 6, 3, '#2a201a');
    }
    R(10, 8, 100, 5, 'rgba(255,255,255,.12)');
    R(10, 8, chase.dist, 5, '#9fe0a8');
    c.font = '700 7px "Golos Text", sans-serif';
    c.fillStyle = '#ffe8b0';
    c.fillText(T('heist.chase', { n: Math.round(chase.dist) }), 10, 24);
    c.fillStyle = '#ff9a8a';
    c.fillText(T('heist.crashes', { n: chase.hits }), 220, 24);
  }

  function move(d) { chaseDir = d; }
  helpBtn.addEventListener('click', help);
  if (closeBtn) closeBtn.addEventListener('click', close);
  if (leftBtn) {
    leftBtn.addEventListener('pointerdown', e => { e.preventDefault(); move(-1); });
    leftBtn.addEventListener('pointerup', () => move(0));
    leftBtn.addEventListener('pointerleave', () => move(0));
  }
  if (rightBtn) {
    rightBtn.addEventListener('pointerdown', e => { e.preventDefault(); move(1); });
    rightBtn.addEventListener('pointerup', () => move(0));
    rightBtn.addEventListener('pointerleave', () => move(0));
  }
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); move(-1); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); move(1); }
    else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); help(); }
    else if (e.code === 'Escape') { e.preventDefault(); close(); }
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') move(0);
  });
  if (window.UFA_I18N && window.UFA_I18N.onChange) window.UFA_I18N.onChange(() => {
    if (!active) return;
    titleEl.textContent = T('heist.title');
    roleEl.textContent = T('heist.role_' + role);
    hintEl.textContent = T('heist.hint_' + role);
  });

  window.GAME_HEIST = { open, close, updateState, get active() { return active; }, get hits() { return hits; } };
})();
