/* =========================================================
   СВАДЬБА — короткая кат-сцена с гостями, кольцами и тортом
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('weddingScreen');
  const cv = document.getElementById('weddingCanvas');
  const c = cv && cv.getContext('2d');
  const lineEl = document.getElementById('weddingLine');
  const nextBtn = document.getElementById('weddingNext');
  if (!screen || !cv || !c) return;
  c.imageSmoothingEnabled = false;

  const T = k => window.UFA_I18N ? window.UFA_I18N.t(k) : k;
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const ellipse = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };

  const ALICE = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', coat: '#f2e8f4', scarf: '#fff0d8', hatType: 'none', pants: '#e8dbe8', noStar: true };
  const ROBERT = { skin: '#d9a878', hair: '#2a1c16', hairStyle: 'short', coat: '#2a2a34', scarf: '#c8443b', pants: '#1e1e28', hatType: 'none', noStar: true };

  let active = false, cb = null, raf = 0, last = 0, t = 0, stage = -1;
  const confetti = [];

  function say() {
    const s = t < 2.4 ? 0 : t < 5.2 ? 1 : 2;
    if (s === stage) return;
    stage = s;
    if (lineEl) lineEl.textContent = T('wedding.line' + (s + 1));
  }

  function open(onDone) {
    if (active) return;
    active = true; cb = onDone || null; t = 0; stage = -1;
    confetti.length = 0;
    for (let i = 0; i < 46; i++) {
      confetti.push({ x: Math.random() * 384, y: -Math.random() * 240, s: Math.random() > .7 ? 2 : 1, v: .3 + Math.random() * .7, c: ['#ffd98a', '#e05a8f', '#9fe0a8', '#8ad4ff', '#fff0d8'][i % 5] });
    }
    screen.hidden = false;
    document.body.classList.add('modal-open');
    say();
    last = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
  }
  function close() {
    if (!active) return;
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    document.body.classList.remove('modal-open');
    const f = cb; cb = null;
    if (f) f();
  }
  function loop(now) {
    if (!active) return;
    const dt = Math.min(.05, last ? (now - last) / 1000 : .016);
    last = now; t += dt;
    say();
    draw();
    raf = requestAnimationFrame(loop);
  }
  function draw() {
    R(0, 0, 384, 240, '#160f1c');
    // арка
    c.fillStyle = '#241a2a';
    c.beginPath(); c.arc(192, 112, 84, Math.PI, 0); c.fill();
    R(108, 110, 168, 84, '#241a2a');
    c.fillStyle = '#0b1626';
    c.beginPath(); c.arc(192, 112, 72, Math.PI, 0); c.fill();
    R(120, 110, 144, 72, '#0b1626');
    for (let i = 0; i < 18; i++) {
      const x = 126 + (i * 37) % 132, y = 32 + (i * 23) % 72;
      c.globalAlpha = .4 + .4 * Math.sin(t * 2 + i);
      R(x, y, 1, 1, '#ffe8b0');
    }
    c.globalAlpha = 1;
    ellipse(192, 54, 14, 14, '#ffe8b0');
    // гирлянды
    for (let i = 0; i < 12; i++) {
      const x = 20 + i * 30;
      ellipse(x, 26 + Math.sin(i) * 4, 3, 3, i % 2 ? '#ffd98a' : '#e05a8f');
    }
    // гости
    for (let i = 0; i < 14; i++) {
      const gx = 18 + i * 26, gy = 152 + (i % 3) * 6;
      R(gx, gy, 8, 14, ['#2a2430', '#332a3a', '#241e2c'][i % 3]);
      ellipse(gx + 4, gy - 3, 3, 3, ['#e8bb91', '#c99672', '#8a5a3a'][i % 3]);
      if (Math.sin(t * 4 + i) > .3) R(gx - 2, gy + 2, 2, 7, '#2a2430');
    }
    // пол
    R(0, 176, 384, 64, '#2a2030');
    R(0, 176, 384, 3, '#4a3550');
    for (let i = 0; i < 10; i++) R(i * 42, 180, 1, 60, 'rgba(0,0,0,.18)');
    // цветы
    for (let i = 0; i < 8; i++) {
      ellipse(18 + i * 50, 172, 5, 4, i % 2 ? '#e05a8f' : '#ffd98a');
      R(17 + i * 50, 174, 2, 8, '#3a6a4a');
    }
    // Элис и Роберт
    const bob = Math.sin(t * 2) * 1.2;
    window.GAME_ART.drawPerson(c, 166, 196 + bob, ALICE, 'right', 0, 2.1, {});
    window.GAME_ART.drawPerson(c, 212, 196 + bob, ROBERT, 'left', 0, 2.1, {});
    // руки/кольца
    if (t > 2.2) {
      const k = Math.min(1, (t - 2.2) / .5);
      c.globalAlpha = k;
      ellipse(190, 176, 4, 3, '#ffd98a');
      ellipse(194, 176, 4, 3, '#fff0d8');
      c.globalAlpha = 1;
    }
    // сердечки
    for (let i = 0; i < 4; i++) {
      const ht = (t * .35 + i * .25) % 1;
      const hx = 190 + Math.sin(t * 2 + i) * 20;
      const hy = 150 - ht * 70;
      c.globalAlpha = 1 - ht;
      R(hx, hy, 2, 2, '#e05a63'); R(hx + 3, hy, 2, 2, '#e05a63');
      R(hx, hy + 1, 5, 2, '#e05a63'); R(hx + 1, hy + 3, 3, 1, '#e05a63');
      c.globalAlpha = 1;
    }
    // конфетти
    for (const p of confetti) {
      p.y += p.v;
      p.x += Math.sin(t + p.y * .05) * .3;
      if (p.y > 244) { p.y = -4; p.x = Math.random() * 384; }
      c.globalAlpha = .85;
      R(p.x, p.y, p.s, p.s, p.c);
    }
    c.globalAlpha = 1;
    // торт
    R(286, 190, 22, 12, '#f4ead6');
    R(288, 186, 18, 5, '#e08aa8');
    R(296, 180, 2, 6, '#ffd98a');
    R(295, 178, 4, 2, '#ffb0c0');
  }

  if (nextBtn) nextBtn.addEventListener('click', close);
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape' || e.code === 'Enter') { e.preventDefault(); close(); }
  });
  if (window.UFA_I18N && window.UFA_I18N.onChange) window.UFA_I18N.onChange(() => { if (active) { stage = -1; say(); } });

  window.GAME_WEDDING = { open, abort: close, get active() { return active; } };
})();
