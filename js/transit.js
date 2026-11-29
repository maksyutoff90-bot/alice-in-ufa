/* =========================================================
   АВТОБУСЫ И МЕТРО — быстрый проезд по Уфе
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('transitScreen');
  if (!screen) return;
  const card = screen.querySelector('.transit-card');
  const kickerEl = document.getElementById('transitKicker');
  const titleEl = document.getElementById('transitTitle');
  const moneyEl = document.getElementById('transitMoney');
  const listEl = document.getElementById('transitList');
  const canvas = document.getElementById('transitCanvas');
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  const hintEl = document.getElementById('transitHint');
  const skipBtn = document.getElementById('transitSkip');
  const closeBtn = document.getElementById('transitClose');
  const tabBtns = Array.from(document.querySelectorAll('.transit-tab'));
  const W = 560, H = 180;

  const STR = {
    ru: {
      kicker: 'ТРАНСПОРТ · УФА',
      title: 'Куда поедем?',
      bus: 'Автобус · $20',
      metro: 'Метро · $15',
      hint: 'Выбери остановку — оплата при посадке.',
      empty: 'Нет остановок на этой линии.',
      eta: '~{n} мин',
      ride: 'В пути…',
      arriving: 'Прибываем: {name}',
      noMoney: 'Не хватает денег на билет.',
      skip: 'Пропустить',
      busWord: 'АВТОБУС',
      metroWord: 'МЕТРО',
      stop: 'ОСТАНОВКА'
    },
    en: {
      kicker: 'TRANSIT · UFA',
      title: 'Where to?',
      bus: 'Bus · $20',
      metro: 'Metro · $15',
      hint: 'Pick a stop — pay on boarding.',
      empty: 'No stops on this line.',
      eta: '~{n} min',
      ride: 'On the way…',
      arriving: 'Arriving: {name}',
      noMoney: 'Not enough money for a ticket.',
      skip: 'Skip',
      busWord: 'BUS',
      metroWord: 'METRO',
      stop: 'STOP'
    }
  };
  const lang = () => (window.UFA_I18N && window.UFA_I18N.lang === 'en') ? 'en' : 'ru';
  const L = () => STR[lang()];
  const S = (k, v) => {
    let s = L()[k] || k;
    if (v) for (const key in v) s = s.replace(new RegExp('\\{' + key + '\\}', 'g'), v[key]);
    return s;
  };
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  let active = false, mode = 'bus', opts = null, phase = 'choose', sel = null;
  let raf = 0, started = 0, progress = 0, t = 0, hintT = 0;

  const FARE = { bus: 20, metro: 15 };

  function open(options) {
    opts = options || {};
    active = true;
    mode = options.mode === 'metro' ? 'metro' : 'bus';
    phase = 'choose'; sel = null; progress = 0; t = 0; hintT = 0;
    screen.hidden = false;
    syncTabs();
    render();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('open');
  }

  function close(silent) {
    if (!active) return;
    active = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    screen.hidden = true;
    const f = opts && opts.onClose;
    opts = null;
    if (f && !silent) f();
  }
  function abort() { close(true); }

  function syncTabs() {
    for (const b of tabBtns) b.classList.toggle('active', b.dataset.mode === mode);
    kickerEl.textContent = S('kicker');
    titleEl.textContent = S('title');
    tabBtns[0].textContent = S('bus');
    tabBtns[1].textContent = S('metro');
    skipBtn.textContent = S('skip');
    refreshMoney();
  }
  function refreshMoney() {
    const m = opts && opts.getMoney ? opts.getMoney() : 0;
    moneyEl.textContent = '$' + Math.round(m);
  }
  function points() {
    return (opts && opts.points && opts.points[mode]) || [];
  }
  function render() {
    hintEl.textContent = hintT > 0 ? hintEl.dataset.msg || '' : S('hint');
    refreshMoney();
    listEl.innerHTML = '';
    if (phase === 'ride') {
      listEl.hidden = true;
      listEl.dataset.hidden = '1';
      skipBtn.hidden = false;
      closeBtn.disabled = true;
      return;
    }
    listEl.hidden = false;
    skipBtn.hidden = true;
    closeBtn.disabled = false;
    const list = points();
    if (!list.length) {
      const p = document.createElement('p');
      p.className = 'transit-empty';
      p.textContent = S('empty');
      listEl.appendChild(p);
      return;
    }
    const fare = FARE[mode];
    for (const p of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'transit-stop';
      b.innerHTML = '<span><strong>' + p.name + '</strong><small>' + (p.sub || '') + '</small></span>' +
        '<em>' + S('eta', { n: p.eta || 3 }) + ' · $' + fare + '</em>';
      b.addEventListener('click', () => choose(p));
      listEl.appendChild(b);
    }
  }
  function setHint(msg) {
    hintEl.textContent = msg;
    hintEl.dataset.msg = msg;
    hintT = 2.4;
  }
  function choose(p) {
    if (phase !== 'choose') return;
    const fare = FARE[mode];
    if (opts.getMoney && opts.getMoney() < fare) { setHint(S('noMoney')); return; }
    if (opts.onPay && !opts.onPay(fare)) { setHint(S('noMoney')); return; }
    sel = p; phase = 'ride'; progress = 0; started = performance.now();
    refreshMoney();
    render();
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('travel');
  }
  function arrive() {
    if (phase !== 'ride') return;
    const p = sel;
    phase = 'choose';
    const done = opts && opts.onArrive;
    if (done && p) done(p);
    close(false);
    if (opts) { /* already null */ }
    if (done) { /* callback handled close state in ufa-game */ }
  }

  skipBtn.addEventListener('click', () => { if (phase === 'ride') arrive(); });
  closeBtn.addEventListener('click', () => { if (phase !== 'ride') close(); });
  for (const b of tabBtns) {
    b.addEventListener('click', () => {
      if (phase === 'ride') return;
      mode = b.dataset.mode === 'metro' ? 'metro' : 'bus';
      syncTabs(); render();
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
    });
  }
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape') { e.preventDefault(); if (phase !== 'ride') close(); }
    if (e.code === 'Space' && phase === 'ride') { e.preventDefault(); arrive(); }
  });
  if (window.UFA_I18N) window.UFA_I18N.onChange(() => { if (active) { syncTabs(); render(); } });

  /* ------------------------------ рисовка ------------------------------ */
  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, t ? (now - t) / 1000 : 0.016);
    t = now;
    if (hintT > 0) { hintT -= dt; if (hintT <= 0) hintEl.textContent = S('hint'); }
    if (phase === 'ride') {
      progress = Math.min(1, (now - started) / 2800);
      if (progress >= 1) { arrive(); return; }
    }
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  }

  function draw(time) {
    if (mode === 'metro') drawMetro(time); else drawBus(time);
    // нижняя полоса с прогрессом
    R(0, H - 22, W, 22, '#0c0b09');
    R(0, H - 22, W, 1, '#3a3020');
    const pct = phase === 'ride' ? progress : 0;
    const lx = 28, lw = W - 56;
    R(lx, H - 11, lw, 2, '#2a2318');
    R(lx, H - 11, lw * pct, 2, '#d8a64f');
    for (let i = 0; i < 6; i++) R(lx + lw * i / 5 - 1, H - 13, 3, 6, i / 5 <= pct ? '#ffd98a' : '#4a3e2c');
    c.textAlign = 'center';
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(255,232,176,.7)';
    if (phase === 'ride' && sel) c.fillText(S('arriving', { name: sel.name }), W / 2, H - 27);
    else c.fillText(mode === 'metro' ? S('metroWord') : S('busWord'), W / 2, H - 27);
    c.textAlign = 'left';
  }

  function drawBus(time) {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1d2b3a');
    sky.addColorStop(0.65, '#24384a');
    sky.addColorStop(1, '#1a242e');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    // дальние дома
    for (let i = 0; i < 9; i++) {
      const bh = 34 + ((i * 37) % 46);
      const bx = (i * 68 + 10) % W;
      R(bx, 96 - bh, 44, bh, '#131b23');
      for (let wy = 0; wy < 4; wy++) for (let wx = 0; wx < 3; wx++) {
        if ((i + wx + wy) % 3 === 0) continue;
        R(bx + 6 + wx * 12, 96 - bh + 6 + wy * 11, 5, 6, 'rgba(255,214,140,.35)');
      }
    }
    // дорога
    R(0, 104, W, 54, '#242a30');
    R(0, 104, W, 2, '#3c454d');
    for (let i = 0; i < 12; i++) R(((i * 52 + (time * 18) % 52) % W), 130, 22, 2, '#5a646e');
    R(0, 146, W, 12, '#2e353c');
    R(0, 146, W, 1, '#454f58');
    // остановка
    const sx = 26;
    R(sx, 74, 2, 40, '#5a6470');
    R(sx - 4, 74, 26, 12, '#2f6a8a');
    R(sx - 2, 76, 22, 8, '#3d86ad');
    c.fillStyle = '#e8f4ff';
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillText('A', sx + 7, 84);
    c.font = '700 6px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(232,244,255,.7)';
    c.fillText(S('stop'), sx - 6, 96);
    // автобус
    const rideP = phase === 'ride' ? progress : 0;
    const bx = phase === 'ride' ? -120 + rideP * (W + 240) : 150 + Math.sin(time * 0.7) * 3;
    drawBusBody(bx, 108, time, phase === 'ride' ? 1 : 0);
    // табличка маршрута
    if (phase === 'ride' && sel) {
      R(W / 2 - 74, 12, 148, 22, 'rgba(10,14,18,.8)');
      R(W / 2 - 74, 12, 148, 1, '#d8a64f');
      c.textAlign = 'center';
      c.font = '700 10px "Golos Text", sans-serif';
      c.fillStyle = '#ffe8b0';
      c.fillText(sel.name, W / 2, 27);
      c.textAlign = 'left';
    }
  }

  function drawBusBody(x, y, time, moving) {
    R(x - 4, y + 32, 84, 4, 'rgba(0,0,0,.35)');
    R(x, y, 78, 34, '#c8443b');
    R(x + 2, y + 2, 74, 12, '#e8d9b8');
    R(x + 4, y + 4, 14, 8, '#9fd0e8');
    R(x + 21, y + 4, 14, 8, '#9fd0e8');
    R(x + 38, y + 4, 14, 8, '#9fd0e8');
    R(x + 55, y + 4, 14, 8, '#9fd0e8');
    R(x, y + 16, 78, 3, '#8a2a2a');
    R(x + 58, y + 19, 12, 9, '#9fd0e8');
    R(x + 2, y + 28, 74, 4, '#3a1a18');
    // колёса
    for (const wx of [14, 60]) {
      ellipsePx(x + wx, y + 35, 7, 7, '#0c0c0c');
      ellipsePx(x + wx, y + 35, 3, 3, '#4a5058');
    }
    // фары и выхлоп
    R(x + 76, y + 22, 4, 4, '#ffe08a');
    if (moving) {
      c.globalAlpha = 0.2 + 0.1 * Math.sin(time * 18);
      R(x - 10, y + 30, 10, 3, 'rgba(200,220,255,.7)');
      c.globalAlpha = 1;
    }
    c.fillStyle = '#1a1410';
    c.font = '700 7px "Golos Text", sans-serif';
    c.textAlign = 'center';
    c.fillText('UFA', x + 38, y + 14);
    c.textAlign = 'left';
  }

  function drawMetro(time) {
    R(0, 0, W, H, '#0b0d10');
    // туннель
    R(0, 0, W, 18, '#14171c');
    R(0, 18, W, 4, '#2a2f36');
    for (let i = 0; i < 7; i++) {
      const x = (i * 86 + (time * 40) % 86);
      R(x, 22, 54, 3, '#20262c');
      R(x - 6, 18, 2, 8, '#3a424a');
    }
    // пути
    R(0, 120, W, 30, '#15181c');
    R(0, 120, W, 2, '#2f353c');
    R(0, 136, W, 2, '#3a424a');
    for (let i = 0; i < 26; i++) R((i * 24 + (time * 30) % 24), 126, 12, 3, '#262c33');
    // платформа
    R(0, 150, W, 8, '#242a30');
    R(0, 150, W, 1, '#3d454d');
    R(0, 158, W, 22, '#101317');
    // схема
    const rideP = phase === 'ride' ? progress : 0;
    const tx = phase === 'ride' ? -160 + rideP * (W + 300) : 150 + Math.sin(time * 0.6) * 4;
    drawTrain(tx, 70, time, phase === 'ride' ? 1 : 0);
    // указатель
    R(28, 26, 3, 90, '#3a424a');
    R(18, 24, 88, 16, '#1f5a7a');
    c.fillStyle = '#cfeaff';
    c.font = '700 9px "Golos Text", sans-serif';
    c.fillText(window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'M' : 'М', 24, 36);
    c.font = '700 6px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(207,234,255,.7)';
    c.fillText(S('metroWord'), 38, 36);
    if (phase === 'ride' && sel) {
      R(W / 2 - 74, 12, 148, 22, 'rgba(6,10,14,.85)');
      R(W / 2 - 74, 12, 148, 1, '#5ad8ff');
      c.textAlign = 'center';
      c.font = '700 10px "Golos Text", sans-serif';
      c.fillStyle = '#cfeaff';
      c.fillText(sel.name, W / 2, 27);
      c.textAlign = 'left';
    }
  }

  function drawTrain(x, y, time, moving) {
    R(x, y + 48, 120, 4, 'rgba(0,0,0,.4)');
    R(x, y, 120, 48, '#2f6a8a');
    R(x + 2, y + 2, 116, 10, '#1f4a63');
    R(x + 5, y + 5, 108, 6, '#0d2433');
    for (let i = 0; i < 4; i++) {
      R(x + 8 + i * 28, y + 16, 20, 14, '#9fd8f0');
      R(x + 10 + i * 28, y + 18, 16, 10, '#cfeaff');
      R(x + 10 + i * 28, y + 18, 16, 3, 'rgba(255,255,255,.55)');
    }
    R(x, y + 34, 120, 6, '#1f4a63');
    R(x + 8, y + 40, 104, 4, '#0e1a22');
    for (const wx of [22, 96]) {
      ellipsePx(x + wx, y + 50, 5, 5, '#0a0c10');
      ellipsePx(x + wx, y + 50, 2, 2, '#3a424a');
    }
    R(x + 116, y + 22, 5, 5, '#ffe08a');
    if (moving) {
      c.globalAlpha = 0.25 + 0.15 * Math.sin(time * 20);
      R(x - 22, y + 20, 20, 2, 'rgba(160,220,255,.8)');
      R(x - 14, y + 30, 14, 2, 'rgba(160,220,255,.6)');
      c.globalAlpha = 1;
    }
    c.fillStyle = '#dfefff';
    c.font = '700 7px "Golos Text", sans-serif';
    c.textAlign = 'center';
    c.fillText('UFA METRO', x + 60, y - 4);
    c.textAlign = 'left';
  }

  function ellipsePx(x, y, rx, ry, col) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }

  window.GAME_TRANSIT = { open, close, abort, get active() { return active; }, get mode() { return mode; }, get phase() { return phase; }, FARE };
})();
