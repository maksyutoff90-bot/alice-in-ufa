/* =========================================================
   ПЛОХОЙ ФИНАЛ — тюрьма, фото с пляжа и слёзы
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('prisonScreen');
  const cv = document.getElementById('prisonCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const kickerEl = document.getElementById('prisonKicker');
  const titleEl = document.getElementById('prisonTitle');
  const captionEl = document.getElementById('prisonCaption');
  const nextBtn = document.getElementById('prisonNext');

  const STR = {
    ru: {
      kicker: 'ТЮРЬМА · ГОД СПУСТЯ', title: 'Фото из Таиланда',
      caption1: 'Тебя подставил Макс. Он забрал деньги и исчез.',
      caption2: 'В конверте — фото с пляжа: «С любовью из Таиланда».',
      tears: 'Капли падают на фотографию.', end: 'Конец',
      photo1: 'С ЛЮБОВЬЮ', photo2: 'ИЗ ТАИЛАНДА'
    },
    en: {
      kicker: 'PRISON · ONE YEAR LATER', title: 'A photo from Thailand',
      caption1: 'Max set you up. He took the money and vanished.',
      caption2: 'In the envelope — a photo from the beach: “With love from Thailand.”',
      tears: 'Tears fall on the photo.', end: 'The end',
      photo1: 'WITH LOVE', photo2: 'FROM THAILAND'
    }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const ellipse = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  const ALICE = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', glasses: 'white', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', coat: '#8a8f96', scarf: '#6a6f76', hatType: 'none', pants: '#3a3f46', noStar: true };
  const ROBERT = { skin: '#e3b48d', hair: '#3b2a20', coat: '#c8443b', hatType: 'none', scarf: '#a83232', pants: '#315f8f', noStar: true };

  let active = false, cb = null, t = 0, raf = 0, last = 0;
  let tears = [];

  function open(onDone) {
    active = true; cb = onDone || null; t = 0; tears = [];
    screen.hidden = false;
    kickerEl.textContent = L().kicker;
    titleEl.textContent = L().title;
    nextBtn.textContent = L().end;
    nextBtn.hidden = true;
    captionEl.textContent = L().caption1;
    if (raf) cancelAnimationFrame(raf);
    last = 0; raf = requestAnimationFrame(loop);
    if (window.GAME_AUDIO) { if (window.GAME_AUDIO.playTheme) window.GAME_AUDIO.playTheme('prison'); else window.GAME_AUDIO.sfx('err'); }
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

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; t += dt;
    if (t > 2.2 && t < 2.4) captionEl.textContent = L().caption2;
    if (t > 4.2) captionEl.textContent = L().tears;
    if (t > 5.0) nextBtn.hidden = false;
    if (t > 3.0 && Math.random() < dt * 2.6) {
      tears.push({ x: 184 + Math.random() * 108, y: 88 + Math.random() * 55, vy: 20 + Math.random() * 18, life: 0, age: 0 });
    }
    for (const d of tears) { d.age += dt; d.y += d.vy * dt; }
    tears = tears.filter(d => d.age < 2.4);
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  }

  function draw(time) {
    // камера
    R(0, 0, 480, 270, '#2c3030');
    R(0, 0, 480, 8, '#171b1b');
    R(0, 206, 480, 64, '#202424');
    // стена и окно
    R(0, 8, 480, 198, '#3a4140');
    R(0, 8, 480, 4, '#4a5250');
    R(360, 34, 76, 66, '#151b20');
    R(366, 40, 64, 54, '#4a6a82');
    R(366, 40, 64, 3, '#7fa0b8');
    for (let i = 0; i < 4; i++) R(360, 34 + i * 17, 76, 3, '#20262a');
    for (let i = 0; i < 3; i++) R(382 + i * 20, 34, 3, 66, '#20262a');
    // койка
    R(70, 174, 150, 10, '#4a4a4a');
    R(78, 184, 8, 24, '#333');
    R(204, 184, 8, 24, '#333');
    R(78, 164, 130, 12, '#5a5a52');
    R(80, 160, 126, 6, '#6b6b60');
    // Элис сидит
    window.GAME_ART.drawPerson(c, 135, 202, ALICE, 'down', 0, 1.55);
    R(112, 190, 50, 5, '#5a5a52');
    // охранник с конвертом
    if (t > 0.4 && t < 2.6) {
      const k = Math.min(1, (t - 0.4) / 0.8);
      const gx = 380 - k * 90;
      c.globalAlpha = 0.7;
      R(gx - 12, 120, 26, 60, '#1e2530');
      R(gx - 9, 106, 20, 18, '#3a4650');
      R(gx - 6, 140, 8, 30, '#1e2530');
      ellipse(gx, 114, 10, 10, '#3a4650');
      R(gx + 10, 136, 18, 12, '#f4ead6');
      R(gx + 12, 138, 14, 8, '#e8d8b0');
      c.globalAlpha = 1;
    }
    // фото
    if (t > 1.6) {
      const k = Math.min(1, (t - 1.6) / 0.8);
      const px = 180, py = 70 + (1 - k) * 16, pw = 140, ph = 105;
      c.save();
      c.translate(240, py + ph / 2);
      c.rotate(-0.04);
      c.translate(-240, -(py + ph / 2));
      c.globalAlpha = 0.25;
      ellipse(240, py + ph + 8, 82, 10, '#000');
      c.globalAlpha = 1;
      R(px - 6, py - 6, pw + 12, ph + 12, '#e8dcc8');
      R(px, py, pw, ph, '#5aa7d8');
      // море и пляж
      R(px, py + 44, pw, 26, '#3d8fa8');
      R(px, py + 42, pw, 4, '#7fc6d4');
      R(px, py + 68, pw, ph - 68, '#e8cf9a');
      R(px, py + 68, pw, 3, '#f4e4bc');
      c.globalAlpha = 0.8;
      ellipse(px + 105, py + 26, 13, 13, '#ffe8b0');
      c.globalAlpha = 1;
      // Роберт и Элис на пляже — память
      window.GAME_ART.drawPerson(c, px + 60, py + 94, ROBERT, 'right', 0, 0.82);
      window.GAME_ART.drawPerson(c, px + 79, py + 94, ALICE, 'left', 0, 0.82);
      c.fillStyle = '#c8443b';
      c.beginPath();
      c.moveTo(px + 104, py + 38);
      c.bezierCurveTo(px + 96, py + 29, px + 104, py + 24, px + 109, py + 31);
      c.bezierCurveTo(px + 114, py + 24, px + 122, py + 29, px + 114, py + 38);
      c.fill();
      // подпись на фото
      c.textAlign = 'center';
      c.font = '700 5px "Golos Text", sans-serif';
      c.fillStyle = '#2a201a';
      c.fillText(L().photo1, px + pw / 2, py + ph - 10);
      c.fillText(L().photo2, px + pw / 2, py + ph - 4);
      c.textAlign = 'left';
      c.restore();
      // слёзы
      for (const d of tears) {
        c.globalAlpha = Math.max(0, 1 - d.age / 2.4);
        ellipse(d.x, d.y, 2.2, 4.4, '#9fe0ff');
        c.globalAlpha = 0.3;
        ellipse(d.x, d.y - 7, 1.4, 3, '#d8f8ff');
        c.globalAlpha = 1;
      }
      if (t > 4.4) {
        c.globalAlpha = 0.35 + 0.15 * Math.sin(time * 3);
        ellipse(240, py + ph + 12, 58, 8, '#9fe0ff');
        c.globalAlpha = 1;
      }
    }
    // решётка
    for (let i = 0; i < 7; i++) R(18 + i * 72, 8, 5, 198, '#161a1a');
    R(0, 8, 480, 4, '#121616');
    R(0, 204, 480, 4, '#121616');
    // пыль/свет
    c.globalAlpha = 0.08 + 0.03 * Math.sin(time * 2);
    R(360, 34, 76, 66, '#cfe6ff');
    c.globalAlpha = 1;
  }

  if (window.UFA_I18N) window.UFA_I18N.onChange(() => {
    if (!active) return;
    kickerEl.textContent = L().kicker;
    titleEl.textContent = L().title;
    nextBtn.textContent = L().end;
  });

  function abort() {
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true; cb = null;
    if (window.GAME_AUDIO && window.GAME_AUDIO.stopTheme) window.GAME_AUDIO.stopTheme();
  }
  window.GAME_PRISON = { open, abort, get active() { return active; } };
})();
