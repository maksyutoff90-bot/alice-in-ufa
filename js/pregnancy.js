/* =========================================================
   ТЕСТ НА БЕРЕМЕННОСТЬ — ванная, две полоски
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('pregnancyScreen');
  const cv = document.getElementById('pregnancyCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const doneBtn = document.getElementById('pregnancyDone');
  const kickerEl = document.getElementById('pregnancyKicker');
  const titleEl = document.getElementById('pregnancyTitle');
  const textEl = document.getElementById('pregnancyText');

  const L = () => window.UFA_I18N && window.UFA_I18N.lang === 'en'
    ? {
        kicker: 'APARTMENT · BATHROOM', title: 'Two lines',
        text: 'The pregnancy test shows two lines. You are pregnant.',
        done: 'Step out'
      }
    : {
        kicker: 'КВАРТИРА · ВАННАЯ', title: 'Две полоски',
        text: 'Тест на беременность показал две полоски. Ты беременна.',
        done: 'Выйти'
      };

  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const P = (x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };

  let active = false, raf = 0, last = 0, t = 0, look = null, cb = null, ready = false;

  function syncLabels() {
    const l = L();
    kickerEl.textContent = l.kicker;
    titleEl.textContent = l.title;
    textEl.textContent = l.text;
    doneBtn.textContent = l.done;
  }

  function open(opts) {
    opts = opts || {};
    look = opts.look || null;
    cb = opts.onDone || null;
    t = 0; ready = false;
    syncLabels();
    doneBtn.hidden = true;
    screen.hidden = false;
    active = true;
    if (raf) cancelAnimationFrame(raf);
    last = 0;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('open');
    raf = requestAnimationFrame(loop);
  }

  function finish() {
    if (!active) return;
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok');
    const f = cb; cb = null;
    if (f) f();
  }

  function abort() {
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    cb = null;
  }

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    t += dt;
    if (t > 2.6 && !ready) {
      ready = true;
      doneBtn.hidden = false;
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('message');
    }
    draw();
    raf = requestAnimationFrame(loop);
  }

  function ease(k) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 2); }

  function draw() {
    c.save();
    // стены и пол
    R(0, 0, 480, 186, '#cfd9d6');
    R(0, 0, 480, 10, '#b9c6c2');
    for (let y = 10; y < 186; y += 22) {
      R(0, y, 480, 1, '#b9c6c2');
      for (let x = (y / 22) % 2 ? -11 : 0; x < 480; x += 22) R(x, y, 1, 22, '#bdcac6');
    }
    R(0, 186, 480, 84, '#98a6a4');
    for (let y = 192; y < 270; y += 16) R(0, y, 480, 1, '#889694');
    for (let x = 0; x < 480; x += 24) R(x, 186, 1, 84, '#8e9c9a');

    // зеркало и раковина
    R(56, 44, 76, 62, '#7c8f96');
    R(60, 48, 68, 54, '#cfe3e6');
    c.globalAlpha = 0.5;
    R(63, 51, 20, 40, '#e8f4f4');
    c.globalAlpha = 1;
    R(56, 44, 76, 3, '#5e7078');
    R(52, 112, 84, 8, '#e6ecea');
    R(60, 120, 68, 26, '#d8e2df');
    R(64, 126, 60, 14, '#b8c6c3');
    R(90, 104, 8, 8, '#b8c6c3');
    // кран
    R(92, 100, 4, 6, '#8e9c9a');
    R(92, 100, 10, 3, '#a8b6b3');
    // полотенце
    R(420, 58, 34, 52, '#e8b0b8');
    R(420, 58, 34, 4, '#d89aa4');
    R(420, 84, 34, 3, '#d89aa4');

    // унитаз
    R(374, 150, 44, 34, '#eef4f2');
    R(374, 150, 44, 5, '#d6e2df');
    R(382, 118, 30, 34, '#eef4f2');
    R(382, 118, 30, 5, '#d6e2df');
    R(388, 124, 18, 24, '#cfe0dd');
    R(370, 182, 52, 8, '#d6e2df');
    // ершик
    R(444, 170, 3, 30, '#8e9c9a');
    R(440, 162, 11, 10, '#a8b6b3');

    // Элис
    if (look) {
      const bob = Math.sin(t * 2.4) * 0.8;
      const lift = t < 0.4 ? 0 : Math.min(1, (t - 0.4) / 0.8);
      c.save();
      c.translate(240, 252 + bob);
      window.GAME_ART.drawPerson(c, 0, 0, look, 'left', 0, 2.8, {});
      c.restore();
      // поднятая рука с тестом
      const tx = 204, ty = 214 - lift * 24;
      const skin = look.skin || '#f0cfb2';
      for (let i = 0; i <= 4; i++) {
        const k = i / 4;
        R(222 + (tx + 4 - 222) * k, 226 + (ty + 16 - 226) * k, 4, 4, i % 2 ? skin : '#f8dcc4');
      }
      c.save();
      c.translate(tx, ty + bob);
      c.rotate(-0.16);
      R(-6, -12, 12, 18, '#f4f8f6');
      R(-6, -12, 12, 2, '#d6e2df');
      R(-5, -9, 10, 10, '#e6eeeb');
      R(-2, 6, 4, 4, '#9fd8ff');
      R(-2, 6, 4, 1, '#c8ecff');
      if (t > 1.4) {
        const a = Math.min(1, (t - 1.4) / 0.25);
        c.globalAlpha = a;
        R(-4, -6, 8, 1, '#d8657a');
        R(-4, -3, 8, 1, '#d8657a');
        c.globalAlpha = 1;
      }
      c.restore();
    }

    // мысленный пузырь с ребёнком
    if (t > 1.9) {
      const a = Math.min(1, (t - 1.9) / 0.3);
      c.globalAlpha = a;
      R(292, 78, 92, 66, '#f6fbfa');
      R(292, 78, 92, 3, '#d6e2df');
      R(296, 142, 8, 6, '#f6fbfa');
      R(310, 148, 6, 7, '#f6fbfa');
      R(336, 96, 6, 6, '#f0cfb2');
      R(346, 96, 6, 6, '#f0cfb2');
      R(350, 94, 10, 12, '#f0cfb2');
      R(338, 108, 22, 18, '#f0cfb2');
      R(338, 108, 22, 3, '#f8dcc4');
      P(352, 102, '#241a18'); P(356, 102, '#241a18');
      P(351, 106, '#e8a0a8'); P(357, 106, '#e8a0a8');
      R(352, 109, 4, 1, '#c85a6a');
      R(344, 96, 12, 3, '#8a5a3a');
      R(330, 120, 30, 10, '#f6fbfa');
      R(332, 130, 26, 8, '#f6fbfa');
      R(332, 130, 26, 2, '#d6e2df');
      c.globalAlpha = 1;
      // искорки
      c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 6);
      R(300, 90, 2, 2, '#ffd98a');
      R(376, 86, 2, 2, '#ffd98a');
      R(384, 132, 2, 2, '#ffd98a');
      c.globalAlpha = 1;
    }

    // затемнение в конце
    if (t > 2.6) R(0, 0, 480, 270, 'rgba(4,5,8,.16)');
    c.restore();
  }

  doneBtn.addEventListener('click', finish);
  cv.addEventListener('pointerdown', () => { if (ready) finish(); });
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
      e.preventDefault();
      if (ready) finish();
    }
  });

  window.GAME_PREGNANCY = {
    open, finish, abort,
    get active() { return active; }
  };
})();
