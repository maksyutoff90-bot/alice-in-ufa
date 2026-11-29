/* =========================================================
   ЗАГРУЗОЧНЫЕ МИНИ-РОЛИКИ ДЛЯ РАБОТ
   ========================================================= */
(function () {
  'use strict';

  const W = 384, H = 240;
  const screen = document.getElementById('jobScreen');
  const canvas = document.getElementById('jobCanvas');
  const ctx = canvas.getContext('2d');
  const skipBtn = document.getElementById('jobSkip');
  const kickerEl = document.getElementById('jobKicker');
  const titleEl = document.getElementById('jobTitle');
  const subEl = document.getElementById('jobSub');
  const barEl = document.getElementById('jobBar');
  const loadingEl = document.getElementById('jobLoading');

  const NAMES = {
    ru: {
      makeup: ['САЛОН', 'Макияж'], courier: ['ДОСТАВКА', 'Курьер'], hacker: ['ВЗЛОМ', 'Хакерство'],
      cashier: ['МАГАЗИН', 'Касса'], stock: ['МАГАЗИН', 'Мерчендайзер'], bar: ['БАР', 'Смена бармена'],
      mine: ['ШАХТА', 'Добыча руды'], taxi: ['ТАКСИ', 'Пассажиры'], police: ['ПОЛИЦИЯ', 'Патруль'],
      gym: ['СПОРТЗАЛ', 'Тренировка'], photo: ['ФОТОСТУДИЯ', 'Съёмка'], exam: ['ЭКЗАМЕН', 'Проверка'],
      store: ['МАГАЗИН', 'Смена'], bakery: ['ПЕКАРНЯ', 'Кондитер'], default: ['РАБОТА', 'Смена']
    },
    en: {
      makeup: ['SALON', 'Makeup'], courier: ['DELIVERY', 'Courier'], hacker: ['HACK', 'Hacking'],
      cashier: ['STORE', 'Checkout'], stock: ['STORE', 'Merchandiser'], bar: ['BAR', 'Bartender shift'],
      mine: ['MINE', 'Ore mining'], taxi: ['TAXI', 'Passengers'], police: ['POLICE', 'Patrol'],
      gym: ['GYM', 'Workout'], photo: ['PHOTO STUDIO', 'Shoot'], exam: ['EXAM', 'Test'],
      store: ['STORE', 'Shift'], bakery: ['BAKERY', 'Pastry chef'], default: ['WORK', 'Shift']
    }
  };
  const L = () => NAMES[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];

  let active = false, job = 'default', raf = 0, started = 0, cb = null, done = false;
  const DURATION = 1.8;

  function R(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function P(x, y, col) { R(x, y, 1, 1, col); }
  function ellipse(cx, cy, rx, ry, col) {
    ctx.fillStyle = col;
    for (let y = -ry; y <= ry; y++) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))));
      ctx.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2 + 1), 1);
    }
  }
  function text(str, x, y, size, col) {
    ctx.save();
    ctx.font = '700 ' + size + 'px "Pixelify Sans", "Golos Text", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillText(str, Math.round(x) + 1, Math.round(y) + 1);
    ctx.fillStyle = col || '#f4ead6'; ctx.fillText(str, Math.round(x), Math.round(y));
    ctx.restore();
  }
  const mix = (a, b, t) => {
    const pa = a.replace('#', '').match(/../g).map(v => parseInt(v, 16));
    const pb = b.replace('#', '').match(/../g).map(v => parseInt(v, 16));
    return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };

  function scene(t) {
    ctx.clearRect(0, 0, W, H);
    // фон
    const hue = job === 'mine' ? ['#1a1410', '#3a2a20'] : job === 'hacker' ? ['#07120d', '#0f2a1c'] :
      job === 'police' ? ['#0a1428', '#1a2f55'] : job === 'bar' ? ['#1a0f20', '#3a1a3a'] :
      job === 'makeup' ? ['#2a1422', '#503050'] : ['#0d1722', '#1f3548'];
    for (let y = 0; y < H; y += 4) R(0, y, W, 4, mix(hue[0], hue[1], y / H));
    // «пол»
    R(0, 190, W, 50, 'rgba(4,8,12,.55)');
    const bob = Math.sin(t * 3) * 3;

    if (job === 'makeup') {
      R(94, 54, 116, 136, '#7a4a6a');
      ellipse(152, 112, 42, 52, '#cfe0ee');
      ellipse(152, 118, 30, 40, '#f0c9a5');
      R(136, 102, 9, 4, '#2a201a'); R(160, 102, 9, 4, '#2a201a');
      R(146, 128, 12, 3, '#c84858');
      ellipse(152, 86, 34, 24, '#241a18');
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.7 + i * 0.16) % 1;
        P(190 + k * 34, 70 - k * 30, '#ffe2a0');
        P(112 - k * 26, 78 - k * 22, '#ffd98a');
      }
      R(70, 160, 6, 32, '#5e4128');
      R(66, 154, 14, 8, '#c8443b');
    } else if (job === 'courier') {
      for (let i = 0; i < 7; i++) {
        const x = ((i * 64 - t * 80) % (W + 80) + W + 80) % (W + 80) - 40;
        const h = 40 + (i * 19) % 70;
        R(x, 190 - h, 44, h, '#0a1622');
        for (let wy = 190 - h + 8; wy < 182; wy += 10) R(x + 6, wy, 4, 4, (i + wy) % 3 ? '#ffd98a' : '#9fd0e8');
      }
      R(0, 190, W, 8, '#3b3f45');
      for (let i = 0; i < 10; i++) R((i * 47 + t * 120) % W, 193, 12, 2, '#e8ddc8');
      const bx = 150 + Math.sin(t * 2.5) * 10;
      R(bx - 18, 156 + bob, 36, 26, '#c8443b');
      R(bx - 14, 152 + bob, 28, 8, '#e8b45a');
      R(bx - 10, 148 + bob, 20, 6, '#b07a42');
      ellipse(bx - 14, 184, 7, 7, '#1a1a1a'); ellipse(bx + 14, 184, 7, 7, '#1a1a1a');
    } else if (job === 'hacker') {
      R(104, 54, 176, 118, '#0a1119');
      R(108, 58, 168, 110, '#07120d');
      for (let i = 0; i < 12; i++) {
        const len = 20 + (i * 17) % 80;
        R(114, 64 + i * 8, len, 2, i % 3 ? '#3f8b57' : '#5bd1c8');
      }
      const scan = (t * 80) % 190;
      R(108, 58 + scan, 168, 2, 'rgba(91,209,200,.45)');
      text('> access granted', 188, 140, 7, '#7fe0a0');
    } else if (job === 'cashier' || job === 'store') {
      R(58, 148, 230, 10, '#3a3f45');
      for (let i = 0; i < 8; i++) R(64 + i * 26, 150, 16, 4, '#5a6068');
      for (let i = 0; i < 4; i++) {
        const x = 70 + i * 42 + (t * 30 % 42);
        R(x, 132, 18, 16, ['#c8443b', '#e8b45a', '#3d6c99', '#5b8f6a'][i]);
        R(x, 132, 18, 3, '#f4ead6');
      }
      R(250, 92, 58, 44, '#2f3a46');
      R(254, 96, 50, 26, '#9fd0e8');
      R(258, 100, 20, 2, '#5bd1c8'); R(258, 104, 32, 2, '#7fd4ff');
      const beam = (t * 60) % 130;
      R(180 + beam, 126, 3, 22, 'rgba(255,74,74,.55)');
    } else if (job === 'stock') {
      for (let s = 0; s < 3; s++) {
        const y = 110 + s * 26;
        R(50, y, 190, 10, '#6a5a4a');
        for (let i = 0; i < 8; i++) R(56 + i * 23, y - 14, 16, 14, ['#c8443b', '#e8b45a', '#3d6c99', '#5b8f6a'][(i + s) % 4]);
      }
      const bx = 70 + (t * 50 % 120);
      R(bx, 70 + bob, 20, 20, '#b07a42');
      R(bx + 2, 72 + bob, 16, 3, '#f4ead6');
      R(bx + 2, 78 + bob, 16, 2, '#8a5a32');
    } else if (job === 'bar') {
      R(60, 140, 240, 12, '#4a2e22');
      R(66, 152, 228, 26, '#3a2218');
      for (let i = 0; i < 9; i++) {
        R(74 + i * 24, 102 - (i % 3) * 8, 8, 38, ['#3d6c99', '#5b8f6a', '#8a5a3a', '#c8443b'][i % 4]);
        R(76 + i * 24, 98 - (i % 3) * 8, 4, 6, '#f4ead6');
      }
      ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 4);
      R(130, 60, 90, 24, '#e05a8f');
      ctx.globalAlpha = 1;
      text('BAR', 175, 72, 16, '#ffe2f0');
      R(84, 168, 18, 8, '#e8b45a'); R(88, 160, 10, 10, '#d9a64f');
    } else if (job === 'mine') {
      ctx.fillStyle = '#3a2a20'; ctx.fillRect(0, 40, W, 160);
      for (let i = 0; i < 28; i++) {
        const x = (i * 53) % W, y = 50 + (i * 37) % 140;
        ellipse(x, y, 16, 10, i % 3 ? '#4a3528' : '#5a4030');
        if (i % 7 === 0) P(x + 2, y, '#c8783b');
        if (i % 11 === 0) P(x - 3, y + 2, '#c9d0d8');
      }
      const swing = Math.sin(t * 7) * 0.7;
      ctx.save();
      ctx.translate(250, 120);
      ctx.rotate(-0.6 + swing);
      R(-3, -40, 6, 58, '#8a6242');
      R(-12, -42, 26, 8, '#9aa0a8');
      R(-14, -44, 8, 4, '#c8d0d8');
      ctx.restore();
      for (let i = 0; i < 5; i++) {
        const k = (t * 2 + i * 0.2) % 1;
        P(196 + k * 40, 110 - k * 26, '#ffe2a0');
      }
    } else if (job === 'taxi') {
      R(0, 186, W, 10, '#3b3f45');
      for (let i = 0; i < 10; i++) R((i * 47 + t * 60) % W, 190, 12, 2, '#e8ddc8');
      const bx = 170 + Math.sin(t * 2) * 6;
      R(bx - 28, 150, 56, 24, '#e8b45a');
      R(bx - 22, 144, 44, 10, '#f4ead6');
      R(bx - 16, 146, 32, 6, '#9fd0e8');
      ellipse(bx - 18, 176, 8, 8, '#1a1a1a'); ellipse(bx + 18, 176, 8, 8, '#1a1a1a');
      R(bx - 6, 134, 12, 8, '#2a201a');
      text('TAXI', bx, 137, 7, '#ffe8b0');
    } else if (job === 'police') {
      const red = Math.floor(t * 6) % 2;
      ctx.globalAlpha = 0.22;
      R(0, 0, W / 2, H, red ? '#ff4a4a' : '#2a5a8a');
      R(W / 2, 0, W / 2, H, red ? '#2a5a8a' : '#ff4a4a');
      ctx.globalAlpha = 1;
      ellipse(192, 120, 34, 34, '#e8eef4');
      R(178, 104, 28, 10, '#2f4a7a');
      ellipse(192, 120, 12, 12, '#e8b45a');
      R(188, 112, 8, 6, '#2f4a7a');
      R(150, 170, 84, 8, '#0a1119');
      text('POLICE', 192, 188, 10, '#f4ead6');
    } else if (job === 'bakery') {
      R(52, 148, 280, 10, '#8a5a3a');
      R(60, 112, 64, 40, '#8a5a3a');
      R(64, 116, 56, 30, '#c9a06a');
      R(72, 92, 40, 22, '#8a5a3a');
      R(78, 98, 28, 12, '#2a1a12');
      const fire = Math.sin(t * 6) * 2;
      R(82, 104 + fire, 20, 6 - fire, '#c8443b');
      R(85, 103 + fire, 14, 4, '#e8b45a');
      for (let i = 0; i < 5; i++) {
        const px = 160 + i * 28;
        ellipse(px, 126, 14, 8, ['#e05a8f', '#d9a64f', '#c8783b', '#e8b45a', '#b07a42'][i]);
        R(px - 10, 120, 20, 4, '#f4ead6');
        P(px, 108, '#ffe2a0');
      }
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.8 + i * 0.22) % 1;
        P(120 + k * 40, 100 - k * 30, '#ffe2a0');
      }
    } else if (job === 'gym') {
      R(120, 150, 144, 10, '#3a3f45');
      const up = Math.abs(Math.sin(t * 3)) * 18;
      R(180, 100 - up, 6, 50, '#8a939c');
      R(150, 94 - up, 66, 6, '#8a939c');
      R(142, 82 - up, 14, 26, '#2a2a2a'); R(210, 82 - up, 14, 26, '#2a2a2a');
      R(160, 148, 64, 6, '#c8443b');
    } else if (job === 'photo') {
      R(90, 80, 204, 100, '#2a2a34');
      R(100, 90, 184, 80, '#cfe0ee');
      ellipse(192, 128, 34, 34, '#f0c9a5');
      ellipse(192, 108, 30, 20, '#241a18');
      R(176, 118, 8, 4, '#2a201a'); R(200, 118, 8, 4, '#2a201a');
      R(184, 144, 16, 3, '#c84858');
      const flash = Math.max(0, Math.sin(t * 8));
      ctx.globalAlpha = flash * 0.7;
      R(0, 0, W, H, '#ffffff');
      ctx.globalAlpha = 1;
      R(250, 60, 30, 24, '#1b222c'); ellipse(265, 72, 8, 8, '#5bd1c8');
    } else if (job === 'exam') {
      ellipse(192, 124, 62, 62, '#2a2a2a');
      ellipse(192, 124, 50, 50, '#c9c9c9');
      ellipse(192, 124, 16, 16, '#2a2a2a');
      R(188, 72, 8, 30, '#2f3a52'); R(150, 120, 30, 8, '#2f3a52'); R(204, 120, 30, 8, '#2f3a52');
      R(160, 168, 64, 8, '#c8443b');
      text('EXAM', 192, 188, 10, '#ffe8b0');
    } else {
      for (let i = 0; i < 12; i++) {
        const x = 60 + (i * 47 + t * 30) % 260;
        const y = 80 + (i * 31) % 90;
        P(x, y, '#e8b45a');
      }
      R(120, 120, 144, 44, '#1b222c');
      text(L()[job] ? L()[job][1] : 'SHIFT', 192, 142, 12, '#f4ead6');
    }

    // виньетка
    ctx.globalAlpha = 0.22;
    const g = ctx.createRadialGradient(W / 2, H / 2, 90, W / 2, H / 2, 250);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.9)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  function open(opts) {
    if (active) return;
    active = true; done = false;
    job = (opts && opts.job) || 'default';
    cb = opts && opts.onDone ? opts.onDone : null;
    const name = L()[job] || L().default;
    kickerEl.textContent = (opts && opts.kicker) || name[0];
    titleEl.textContent = (opts && opts.title) || name[1];
    subEl.textContent = (opts && opts.sub) || '';
    loadingEl.textContent = window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'Loading…' : 'Загрузка…';
    skipBtn.textContent = window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'Skip' : 'Пропустить';
    screen.hidden = false;
    started = performance.now();
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('open');
    raf = requestAnimationFrame(frame);
  }
  function finish() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(raf);
    screen.hidden = true;
    const fn = cb; cb = null;
    if (fn) fn();
  }
  function frame(now) {
    if (!active) return;
    const t = (now - started) / 1000;
    scene(t);
    const p = Math.min(1, t / DURATION);
    barEl.style.width = (p * 100) + '%';
    if (t >= DURATION) { finish(); return; }
    raf = requestAnimationFrame(frame);
  }

  skipBtn.addEventListener('click', finish);
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      e.stopImmediatePropagation();
      finish();
    }
  });

  window.GAME_JOBINTRO = { play: open, get active() { return active; } };
})();
