/* =========================================================
   ФИНАЛ — пляж, отпуск и поцелуй Элис и Роберта
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('beachScreen');
  const cv = document.getElementById('beachCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const nextBtn = document.getElementById('beachNext');
  const kickerEl = document.getElementById('beachKicker');
  const titleEl = document.getElementById('beachTitle');

  let active = false, cb = null, t = 0, raf = 0, last = 0;
  const STR = {
    ru: { kicker: 'ТАИЛАНД · ГОД СПУСТЯ', title: 'Элис и Роберт', next: 'Дальше', line: 'Море, солнце и квартира мечты.' },
    en: { kicker: 'THAILAND · ONE YEAR LATER', title: 'Alice & Robert', next: 'Next', line: 'Sea, sun and the flat of their dreams.' }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];

  const ALICE = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', glasses: 'white', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', coat: '#e08aa8', scarf: '#fff0d8', hatType: 'none', pants: '#2f3d4d', pin: 'heart', noStar: true };
  const ROBERT = { skin: '#e3b48d', hair: '#3b2a20', coat: '#c8443b', scarf: '#a83232', hatType: 'none', pants: '#315f8f', noStar: true };
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const ellipse = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  const rand = (a, b) => a + Math.random() * (b - a);

  function open(onDone) {
    active = true; cb = onDone || null; t = 0;
    screen.hidden = false;
    kickerEl.textContent = L().kicker;
    titleEl.textContent = L().title;
    nextBtn.textContent = L().next;
    nextBtn.hidden = true;
    if (raf) cancelAnimationFrame(raf);
    last = 0; raf = requestAnimationFrame(loop);
    if (window.GAME_AUDIO) { if (window.GAME_AUDIO.playTheme) window.GAME_AUDIO.playTheme('beach'); else window.GAME_AUDIO.sfx('level'); }
  }
  function close() {
    if (!active) return;
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    if (window.GAME_AUDIO && window.GAME_AUDIO.stopTheme) window.GAME_AUDIO.stopTheme();
    const f = cb; cb = null;
    if (f) f();
  }
  nextBtn.addEventListener('click', close);

  let hearts = [];
  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; t += dt;
    if (t > 4.4) nextBtn.hidden = false;
    if (t > 2.15 && Math.random() < dt * 1.8) {
      hearts.push({ x: rand(205, 275), y: rand(120, 180), vx: rand(-8, 8), vy: rand(-24, -12), life: rand(1.4, 2.4), age: 0, s: rand(1, 2.5) });
    }
    for (const h of hearts) { h.age += dt; h.x += h.vx * dt; h.y += h.vy * dt; }
    hearts = hearts.filter(h => h.age < h.life);
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  }

  function draw(time) {
    // небо
    const sky = c.createLinearGradient(0, 0, 0, 150);
    sky.addColorStop(0, '#5aa7d8');
    sky.addColorStop(0.55, '#a8d8e8');
    sky.addColorStop(1, '#ffe6b0');
    c.fillStyle = sky; c.fillRect(0, 0, 480, 150);
    // солнце
    c.globalAlpha = 0.22;
    ellipse(390, 58, 44, 44, '#ffe8a8');
    c.globalAlpha = 1;
    ellipse(390, 58, 26, 26, '#ffe8b0');
    // облака
    for (let i = 0; i < 4; i++) {
      const x = ((i * 137 + time * 8) % 540) - 40;
      const y = 28 + (i % 2) * 22;
      c.globalAlpha = 0.65;
      ellipse(x, y, 24, 8, '#f8f4e8');
      ellipse(x + 18, y - 5, 17, 8, '#f8f4e8');
      ellipse(x - 17, y + 2, 14, 6, '#f8f4e8');
      c.globalAlpha = 1;
    }
    // море
    const seaTop = 125;
    R(0, seaTop, 480, 78, '#3d8fa8');
    R(0, seaTop, 480, 6, '#7fc6d4');
    for (let i = 0; i < 26; i++) {
      const y = seaTop + 10 + (i % 9) * 7;
      const x = ((i * 47 + time * (12 + i % 3 * 4)) % 520) - 30;
      c.globalAlpha = 0.25 + (i % 3) * 0.08;
      R(x, y, 18, 1, '#d8f4f8');
      c.globalAlpha = 1;
    }
    // пляж
    R(0, 185, 480, 85, '#e8cf9a');
    R(0, 185, 480, 5, '#f4e4bc');
    // пальмы
    palm(48, 198, 1.1, time);
    palm(438, 194, 0.9, time + 1);

    const walk = Math.min(1, t / 1.4);
    const stop = t > 2.1;
    let ax = 105 + walk * 105;
    let rx = 155 + walk * 100;
    if (stop) {
      const k = Math.min(1, (t - 2.1) / 0.7);
      ax += k * 18;
      rx -= k * 18;
    }
    const kiss = t > 3.0 && t < 4.5;
    const hug = t > 2.05 && t < 3.05;
    const bob = Math.sin(time * 3) * 1;
    // тени
    ellipse(ax, 207, 18, 4, 'rgba(90,60,30,.25)');
    ellipse(rx, 207, 20, 4, 'rgba(90,60,30,.25)');
    // герои
    window.GAME_ART.drawPerson(c, ax, 207 + bob, ALICE, 'right', kiss || hug ? 0 : (Math.floor(time * 4) % 2), 2);
    window.GAME_ART.drawPerson(c, rx, 207 - bob, ROBERT, 'left', kiss || hug ? 0 : (Math.floor(time * 4 + 1) % 2), 2);
    if (hug) {
      // руки вокруг друг друга
      R(ax + 2, 176 + bob, 30, 4, '#c8443b');
      R(ax + 28, 178 + bob, 4, 8, '#f0c9a5');
      R(rx - 30, 178 - bob, 28, 4, '#2f5d8a');
      R(rx - 32, 180 - bob, 4, 7, '#e3b48d');
      c.globalAlpha = 0.18 + 0.08 * Math.sin(time * 5);
      ellipse(240, 178, 28, 18, '#ffb0c0');
      c.globalAlpha = 1;
    }
    // поцелуй: сердечки и вспышка
    if (kiss) {
      c.globalAlpha = 0.25 + 0.12 * Math.sin(time * 10);
      ellipse(240, 150, 34, 22, '#ffb0c0');
      c.globalAlpha = 1;
    }
    for (const h of hearts) {
      const a = 1 - h.age / h.life;
      c.globalAlpha = Math.max(0, a);
      heart(h.x, h.y, h.s, '#ff6a8a');
      c.globalAlpha = 1;
    }
    // подпись
    c.textAlign = 'center';
    c.font = '700 11px "Pixelify Sans", "Golos Text", sans-serif';
    c.fillStyle = 'rgba(20,20,30,.75)';
    c.fillText(L().line, 241, 239);
    c.fillStyle = '#fff4d8';
    c.fillText(L().line, 240, 238);
    c.textAlign = 'left';
  }
  function palm(x, y, s, time) {
    c.save(); c.translate(x, y); c.scale(s, s);
    R(-3, -58, 7, 62, '#7a5232');
    R(-2, -58, 3, 62, '#9a6a42');
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI + i * Math.PI / 6 + Math.sin(time + i) * 0.04;
      c.save(); c.translate(0, -58); c.rotate(a);
      c.fillStyle = '#3f7a50';
      c.beginPath(); c.ellipse(18, 0, 22, 6, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#5b9b67';
      c.beginPath(); c.ellipse(15, -1, 16, 3, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    ellipse(0, -55, 8, 4, '#6b4a2e');
    c.restore();
  }
  function heart(x, y, s, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y + 3 * s);
    c.bezierCurveTo(x - 6 * s, y - 2 * s, x - 4 * s, y - 8 * s, x, y - 4 * s);
    c.bezierCurveTo(x + 4 * s, y - 8 * s, x + 6 * s, y - 2 * s, x, y + 3 * s);
    c.fill();
  }

  if (window.UFA_I18N) window.UFA_I18N.onChange(() => {
    if (!active) return;
    kickerEl.textContent = L().kicker;
    titleEl.textContent = L().title;
    nextBtn.textContent = L().next;
  });

  function abort() {
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true; cb = null;
    if (window.GAME_AUDIO && window.GAME_AUDIO.stopTheme) window.GAME_AUDIO.stopTheme();
  }
  window.GAME_BEACH = { open, abort, get active() { return active; } };
})();
