/* =========================================================
   REELS ОТ РОБЕРТА — короткие пиксельные видео
   ========================================================= */
(function () {
  'use strict';

  const W = 180, H = 320;
  const canvas = document.getElementById('reelsCanvas');
  const ctx = canvas.getContext('2d');
  const screen = document.getElementById('reelsScreen');
  const progressEl = document.getElementById('reelProgress');
  const captionEl = document.getElementById('reelCaption');
  const categoryEl = document.getElementById('reelCategory');
  const metaEl = document.getElementById('reelMeta');
  const likeBtn = document.getElementById('reelsLike');
  const likeCount = document.getElementById('reelsLikes');
  const nextBtn = document.getElementById('reelsNext');
  const closeBtn = document.getElementById('reelsClose');

  const ROBERT = {
    skin: '#e3b48d', hair: '#3b2a20', coat: '#2f5d8a', hat: '#2b3a4a',
    hatType: 'ushanka', scarf: '#d9c9a3', pants: '#33414f', noStar: true
  };
  const ROBERT_WINTER = Object.assign({}, ROBERT, { coat: '#315b7a', scarf: '#c8443b' });
  const ROBERT_ROBE = {
    skin: '#e3b48d', hair: '#3b2a20', coat: '#7c3b4a', hatType: 'none',
    scarf: '#7c3b4a', pants: '#7c3b4a', noStar: true
  };

  const REELS = [
    { id: 0, dur: 8, cat: 'cute', draw: drawSnowLove },
    { id: 1, dur: 9, cat: 'funny', draw: drawBorscht },
    { id: 2, dur: 9, cat: 'crazy', draw: drawMatryoshka },
    { id: 3, dur: 8, cat: 'crazy', draw: drawBearTaxi },
    { id: 4, dur: 8, cat: 'spicy', draw: drawRobe },
    { id: 5, dur: 9, cat: 'cute', draw: drawSnowman },
    { id: 6, dur: 8, cat: 'funny', draw: drawTongueTwister },
    { id: 7, dur: 8, cat: 'cute', draw: drawCat }
  ];

  let active = false;
  let list = [];
  let pos = 0;
  let raf = 0;
  let started = 0;
  let last = 0;
  let onExit = null;
  let liked = false;
  let T = (k, v) => window.I18N ? window.I18N.t(k, v) : k;

  function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function P(x, y, c) { R(x, y, 1, 1, c); }
  function circle(cx, cy, r, c) {
    ctx.fillStyle = c;
    for (let y = -r; y <= r; y++) {
      const w = Math.floor(r * Math.sqrt(Math.max(0, 1 - (y * y) / (r * r + 0.001))));
      ctx.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2 + 1), 1);
    }
  }
  function ellipse(cx, cy, rx, ry, c) {
    ctx.fillStyle = c;
    for (let y = -ry; y <= ry; y++) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.001))));
      ctx.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2 + 1), 1);
    }
  }
  function heart(x, y, s, col) {
    const k = s || 1;
    R(x - 2 * k, y - 1 * k, 2 * k, 1 * k, col || '#e05a63');
    R(x + 1 * k, y - 1 * k, 2 * k, 1 * k, col || '#e05a63');
    R(x - 3 * k, y, 7 * k, 2 * k, col || '#e05a63');
    R(x - 2 * k, y + 2 * k, 5 * k, 1 * k, col || '#e05a63');
    R(x - 1 * k, y + 3 * k, 3 * k, 1 * k, col || '#e05a63');
  }
  function snow(count, t, alpha) {
    for (let i = 0; i < count; i++) {
      const drift = Math.sin(t * 0.8 + i) * 2;
      const x = ((i * 37 + drift) % W + W) % W;
      const y = (i * 23 + t * (12 + (i % 5) * 4)) % H;
      ctx.globalAlpha = alpha || 0.7;
      if (i % 4 === 0) { R(x, y, 2, 2, '#f4f9fc'); } else { P(x, y, '#f4f9fc'); }
    }
    ctx.globalAlpha = 1;
  }
  function sky(c1, c2) {
    const bands = 18;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const A = c1.match(/\w\w/g).map(h => parseInt(h, 16));
      const B = c2.match(/\w\w/g).map(h => parseInt(h, 16));
      const c = A.map((v, j) => Math.round(v + (B[j] - v) * t));
      R(0, Math.floor(H * i / bands), W, Math.ceil(H / bands) + 1, '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''));
    }
  }
  function bob(t, amp) { return Math.round(Math.sin(t * 2) * (amp || 1)); }

  function drawSnowLove(t) {
    sky('#0a1729', '#24445e');
    for (let i = 0; i < 40; i++) P((i * 43 + 7) % W, (i * 19) % 150, 'rgba(244,234,214,.6)');
    circle(145, 42, 12, '#ffe9b8');
    circle(142, 39, 9, '#fff3c4');
    // город
    R(0, 165, W, 65, '#0d1a24');
    for (let i = 0; i < 7; i++) {
      const bx = i * 26 - 4;
      R(bx, 150 - (i % 3) * 12, 22, 58 + (i % 3) * 12, '#112330');
      for (let w = 0; w < 2; w++) P(bx + 5 + w * 9, 158 - (i % 3) * 10, '#ffd98a');
    }
    // ёлки
    for (let i = 0; i < 5; i++) drawPine(12 + i * 38, 216 + (i % 2) * 6, 0.9);
    R(0, 228, W, 92, '#e4eef5');
    R(0, 228, W, 3, '#f8fcfe');
    snow(50, t, 0.8);
    const by = 196 + bob(t, 3);
    // шарик-сердце
    heart(124, by, 2, '#e05a63');
    R(124, by + 4, 1, 28, 'rgba(244,234,214,.75)');
    ctx.globalAlpha = 0.18; circle(124, by, 14, '#ffb0b8'); ctx.globalAlpha = 1;
    window.GAME_ART.drawPerson(ctx, 82, 252, ROBERT_WINTER, 'down', 0, 2.15, {});
    // сердечки
    for (let i = 0; i < 3; i++) {
      const ht = ((t * 0.35 + i * 0.33) % 1);
      ctx.globalAlpha = 1 - ht;
      heart(44 + i * 8 + Math.sin(t + i) * 4, 210 - ht * 60, 1, '#e05a63');
      ctx.globalAlpha = 1;
    }
    snow(15, t * 1.4, 0.9);
  }

  function drawPine(x, y, s) {
    R(x - 1, y, 2, 10 * s, '#5b4128');
    for (let i = 0; i < 3; i++) {
      const w = (9 - i * 3) * s;
      ctx.fillStyle = '#3f6b4a';
      ctx.beginPath();
      ctx.moveTo(x, y - (12 - i * 4) * s);
      ctx.lineTo(x + w, y + (2 - i * 3) * s);
      ctx.lineTo(x - w, y + (2 - i * 3) * s);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawBorscht(t) {
    const local = t % 9;
    R(0, 0, W, H, '#e8dcc4');
    R(0, 190, W, 130, '#b08a5a');
    // плитка
    for (let y = 0; y < 120; y += 20) {
      for (let x = 0; x < W; x += 20) {
        R(x + 1, y + 1, 18, 18, (x + y) % 40 ? '#efe6d2' : '#e2d6bd');
      }
    }
    // окно
    R(108, 28, 54, 54, '#f4ead6');
    R(112, 32, 46, 46, '#34566b');
    R(134, 32, 2, 46, '#f4ead6');
    R(112, 54, 46, 2, '#f4ead6');
    // полка с банками
    R(12, 52, 58, 3, '#8a6242');
    for (let i = 0; i < 3; i++) {
      R(16 + i * 17, 34, 12, 18, ['#c8443b', '#5b9b67', '#e8b45a'][i]);
      R(17 + i * 17, 31, 10, 3, '#8a6242');
      R(19 + i * 17, 38, 6, 8, 'rgba(255,255,255,.25)');
    }
    // плита
    R(54, 184, 78, 52, '#4a4a48');
    R(58, 188, 70, 6, '#5e5e5a');
    R(64, 202, 58, 30, '#353533');
    // кастрюля
    const px = 93, py = 196 + bob(t * 2, 1);
    R(px - 20, py - 20, 40, 28, '#59636e');
    R(px - 22, py - 22, 44, 4, '#8a939c');
    R(px - 20, py - 18, 40, 2, '#7f8994');
    R(px - 10, py - 28, 20, 8, '#7f8994');
    R(px - 8, py - 28, 16, 2, '#c8443b');
    // пар/пузыри
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.5 + i * 0.25) % 1);
      ctx.globalAlpha = 0.4 * (1 - u);
      circle(px - 12 + i * 8, py - 30 - u * 26, 2 + u * 3, '#f4ead6');
      ctx.globalAlpha = 1;
    }
    // Роберт в фартуке
    window.GAME_ART.drawPerson(ctx, 60, 254, ROBERT, 'right', 0, 2.1, {});
    // взрыв борща
    if (local > 2.6 && local < 5.2) {
      const e = Math.min(1, (local - 2.6) / 0.55);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const d = e * (24 + (i % 4) * 9);
        circle(px + Math.cos(a) * d, py - 20 + Math.sin(a) * d * 0.7, 2 + (i % 3), i % 2 ? '#d96156' : '#e88a7d');
      }
      ctx.globalAlpha = Math.max(0, 1 - (local - 3.6) / 1.4);
      R(0, 0, W, H, 'rgba(200,68,59,.25)');
      ctx.globalAlpha = 1;
    }
    if (local > 3.2) {
      // лицо в борще
      R(56, 212, 10, 8, '#d96156');
      R(58, 214, 2, 2, '#fff3c4');
      R(64, 214, 2, 2, '#fff3c4');
      // палец вверх
      R(98, 218, 6, 3, '#e3b48d');
      R(100, 212, 3, 8, '#e3b48d');
    }
  }

  function drawMatryoshka(t) {
    R(0, 0, W, H, '#3a2a20');
    R(0, 0, W, 200, '#4a3528');
    for (let i = 0; i < 6; i++) R(0, 30 + i * 30, W, 1, '#5b4128');
    R(0, 210, W, 110, '#8a6242');
    R(0, 210, W, 4, '#b08a5a');
    // стол
    R(18, 218, 144, 8, '#a07c50');
    R(28, 226, 6, 40, '#5e4128');
    R(146, 226, 6, 40, '#5e4128');
    // матрёшки
    const n = 5;
    for (let i = 0; i < n; i++) {
      const x = 30 + i * 30;
      const opened = t > 1.2 + i * 0.9;
      drawDoll(x, 228, 1.1, opened, i);
    }
    // Роберт с цветами появляется
    if (t > 5.6) {
      window.GAME_ART.drawPerson(ctx, 90, 252, ROBERT, 'down', 0, 1.8, {});
      for (let i = 0; i < 5; i++) drawFlower(54 + i * 16, 218 + (i % 2) * 4, i);
      heart(160, 210 + bob(t, 3), 1, '#e05a63');
    }
  }

  function drawDoll(x, y, s, open, idx) {
    ellipse(x, y, 11 * s, 15 * s, '#c8443b');
    ellipse(x, y + 2, 8 * s, 10 * s, '#e8b45a');
    ellipse(x, y - 12 * s, 6 * s, 5 * s, '#f4ead6');
    R(x - 5 * s, y - 18 * s, 10 * s, 3 * s, '#e8b45a');
    P(x - 2 * s, y - 12 * s, '#2a201a');
    P(x + 2 * s, y - 12 * s, '#2a201a');
    R(x - 1 * s, y - 8 * s, 2 * s, 2 * s, '#c8443b');
    if (open) {
      R(x - 7 * s, y - 24 * s, 14 * s, 6 * s, '#8a9b4a');
      heart(x, y - 30 * s, 1, '#f4ead6');
    }
  }
  function drawFlower(x, y, i) {
    R(x, y, 1, 9, '#5b9b67');
    circle(x, y - 2, 3, ['#e05a63', '#e8b45a', '#f4ead6'][i % 3]);
    P(x, y - 2, '#7c5a3c');
  }

  function drawBearTaxi(t) {
    sky('#081426', '#2c4a6b');
    for (let i = 0; i < 40; i++) P((i * 41 + 3) % W, (i * 17) % 120, 'rgba(244,234,214,.55)');
    circle(150, 34, 11, '#ffe9b8');
    // Кремль и собор
    R(0, 164, W, 50, '#0d1a24');
    R(14, 132, 10, 34, '#142636');
    R(17, 124, 4, 8, '#142636');
    P(18, 120, '#ffd98a');
    R(150, 128, 12, 36, '#142636');
    R(154, 118, 5, 10, '#142636');
    R(72, 146, 30, 18, '#142636');
    ellipse(87, 144, 10, 9, '#20344a');
    R(87, 126, 2, 10, '#e8b45a');
    // снег
    R(0, 182, W, 138, '#e4eef5');
    R(0, 182, W, 3, '#f8fcfe');
    // медведь с Робертом
    const bx = -40 + (t * 34) % 250;
    drawBear(bx, 240, 0.9);
    window.GAME_ART.drawPerson(ctx, bx, 220, ROBERT_WINTER, 'right', 0, 1.35, {});
    // дискотечные огни
    for (let i = 0; i < 8; i++) {
      ctx.globalAlpha = 0.6;
      P((i * 23 + t * 30) % W, 220 + (i * 13) % 50, ['#ff7a5e', '#5bd1c8', '#ffd36a', '#b56bff'][i % 4]);
      ctx.globalAlpha = 1;
    }
    // фейерверк
    const ft = (t * 2) % 1;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = 60 + Math.cos(a) * ft * 22;
      const y = 60 + Math.sin(a) * ft * 16;
      ctx.globalAlpha = 1 - ft;
      P(x, y, i % 2 ? '#ffd36a' : '#ff7a5e');
      ctx.globalAlpha = 1;
    }
    snow(35, t, 0.7);
  }

  function drawBear(x, y, s) {
    ellipse(x, y - 14 * s, 22 * s, 16 * s, '#7b5236');
    ellipse(x, y - 30 * s, 11 * s, 10 * s, '#8a5f3f');
    circle(x - 15 * s, y - 36 * s, 5 * s, '#7b5236');
    circle(x + 15 * s, y - 36 * s, 5 * s, '#7b5236');
    ellipse(x, y - 31 * s, 4 * s, 3 * s, '#d9a64f');
    P(x - 4 * s, y - 32 * s, '#2a201a');
    P(x + 4 * s, y - 32 * s, '#2a201a');
    R(x - 16 * s, y - 4 * s, 7 * s, 4 * s, '#5e4128');
    R(x + 9 * s, y - 4 * s, 7 * s, 4 * s, '#5e4128');
    R(x - 4 * s, y - 26 * s, 8 * s, 5 * s, '#c99a66');
  }

  function drawRobe(t) {
    R(0, 0, W, H, '#2a1f2e');
    R(0, 0, W, 210, '#33243a');
    for (let i = 0; i < 8; i++) R(0, 24 + i * 26, W, 1, '#3f2f48');
    R(0, 210, W, 110, '#4a2f38');
    // гирлянда из сердец
    for (let i = 0; i < 7; i++) {
      heart(14 + i * 26, 34 + Math.sin(i) * 6, 0.7, i % 2 ? '#ffd36a' : '#e05a63');
    }
    // свечи
    for (const cx of [18, 160]) {
      R(cx, 176, 5, 26, '#f4ead6');
      R(cx - 2, 202, 9, 3, '#e8b45a');
      ctx.globalAlpha = 0.25; circle(cx + 2, 168, 16, '#ffe2a0'); ctx.globalAlpha = 1;
      R(cx + 1, 166, 2, 8, '#ffd98a');
      P(cx + 1, 164, '#ff7a5e');
    }
    // кровать
    R(24, 214, 132, 40, '#5b3b4a');
    R(24, 206, 132, 12, '#7c5060');
    R(34, 196, 40, 14, '#e8dcc4');
    // Роберт в халате
    window.GAME_ART.drawPerson(ctx, 96, 258, ROBERT_ROBE, 'down', 0, 2.2, {});
    // подмигивание: закрываем один глаз
    R(104, 232, 3, 1, '#e3b48d');
    // поцелуй
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.35 + i * 0.25) % 1);
      ctx.globalAlpha = 1 - u;
      heart(128, 220 - u * 55, 1, '#ff7f8a');
      ctx.globalAlpha = 1;
    }
    // лепестки
    for (let i = 0; i < 12; i++) {
      const x = (i * 31 + t * 6) % W;
      const y = (i * 19 + t * 8) % H;
      ctx.globalAlpha = 0.55;
      P(x, y, i % 2 ? '#e05a63' : '#ffb0b8');
      ctx.globalAlpha = 1;
    }
  }

  function drawSnowman(t) {
    sky('#0b1a2d', '#35536b');
    for (let i = 0; i < 30; i++) P((i * 47 + 5) % W, (i * 21) % 140, 'rgba(244,234,214,.5)');
    R(0, 196, W, 124, '#e4eef5');
    R(0, 196, W, 3, '#f8fcfe');
    // дом
    R(10, 128, 40, 52, '#7c5a3c');
    for (let i = 0; i < 8; i++) R(8 + i, 126 - i, 44 - i * 2, 1, '#a64a3c');
    R(18, 146, 9, 9, '#ffd98a');
    R(34, 158, 8, 22, '#5b4128');
    R(30, 118, 4, 10, '#5e4128');
    // снеговик
    const grow = Math.min(1, t / 3.2);
    const sy = 238;
    if (grow > 0.25) circle(120, sy, 18, '#f4f9fc');
    if (grow > 0.6) circle(120, sy - 24, 13, '#f4f9fc');
    if (grow > 0.9) {
      circle(120, sy - 42, 9, '#f4f9fc');
      R(114, sy - 46, 12, 4, '#4a3524');
      R(116, sy - 50, 8, 5, '#2a201a');
      P(117, sy - 42, '#2a201a');
      P(123, sy - 42, '#2a201a');
      R(120, sy - 40, 3, 2, '#e8b45a');
      R(110, sy - 36, 20, 4, '#c8443b');
      R(114, sy - 34, 2, 8, '#c8443b');
      R(108, sy - 30, 7, 2, '#5e4128');
      R(125, sy - 30, 7, 2, '#5e4128');
    }
    // Роберт
    const rx = t > 4.5 ? 88 : 44;
    window.GAME_ART.drawPerson(ctx, rx, 252, ROBERT_WINTER, 'right', 0, 2.1, {});
    if (t > 4.5) heart(104, 220, 1.2, '#e05a63');
    snow(50, t, 0.75);
  }

  function drawTongueTwister(t) {
    R(0, 0, W, H, '#3a4a5a');
    for (let i = 0; i < 8; i++) R(0, 30 + i * 30, W, 1, '#44576a');
    // плакат
    R(12, 20, 40, 26, '#f4ead6');
    R(16, 24, 32, 3, '#c8443b');
    R(16, 30, 26, 2, '#8a7a60');
    R(16, 34, 20, 2, '#8a7a60');
    // Роберт крупным планом
    window.GAME_ART.drawPerson(ctx, 90, 262, ROBERT, 'down', 0, 2.75, {});
    // облачко с запутанными буквами
    ellipse(92, 86, 54, 30, '#f4ead6');
    R(70, 108, 30, 8, '#f4ead6');
    const letters = window.I18N && window.I18N.lang === 'en'
      ? ['S', 'A', 'S', 'H', 'A', 'W', 'A', 'L', 'K', 'S', '…', '?']
      : ['Ш', 'Л', 'А', 'С', 'А', 'Ш', 'А', 'П', 'О', 'Ш', 'О', 'С', 'С', 'Е'];
    for (let i = 0; i < letters.length; i++) {
      const a = (i / letters.length) * Math.PI * 2 + t * 0.6;
      const x = 92 + Math.cos(a) * (20 + (i % 3) * 8);
      const y = 86 + Math.sin(a) * (12 + (i % 2) * 7);
      ctx.fillStyle = i % 2 ? '#3d6c99' : '#c8443b';
      ctx.font = 'bold 9px "Pixelify Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(letters[i], x, y);
    }
    // капли пота
    ctx.globalAlpha = 0.8;
    R(122, 250, 2, 5, '#9fd0e8');
    R(126, 258, 2, 4, '#9fd0e8');
    ctx.globalAlpha = 1;
    if (t > 3.5) {
      ctx.fillStyle = '#f4ead6';
      ctx.font = 'bold 26px "Pixelify Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', 142, 250);
    }
  }

  function drawCat(t) {
    R(0, 0, W, H, '#2f3d4a');
    R(0, 0, W, 180, '#3a4a56');
    R(20, 34, 50, 34, '#20303a');
    R(24, 38, 42, 26, '#4a6b7a');
    R(44, 38, 2, 26, '#20303a');
    // шкаф
    R(118, 60, 44, 120, '#5b4128');
    R(121, 64, 38, 50, '#7c5a3c');
    R(121, 117, 38, 58, '#7c5a3c');
    P(139, 92, '#e8b45a');
    P(139, 142, '#e8b45a');
    // стол
    R(22, 170, 100, 8, '#8a6242');
    R(30, 178, 6, 60, '#5e4128');
    R(108, 178, 6, 60, '#5e4128');
    R(0, 232, W, 88, '#25323c');
    // чашка
    const cupTilt = t > 2.6 ? Math.min(1, (t - 2.6) / 0.5) : 0;
    ctx.save();
    ctx.translate(84, 160);
    ctx.rotate(cupTilt * 1.3);
    R(-6, -8, 12, 8, '#f4ead6');
    R(-4, -6, 8, 4, '#5b3b2a');
    R(6, -6, 3, 3, '#f4ead6');
    ctx.restore();
    if (t > 3) {
      ctx.globalAlpha = 0.7;
      ellipse(84, 230, 12 + (t - 3) * 2, 3, '#5b3b2a');
      ctx.globalAlpha = 1;
    }
    // кот
    drawCatSprite(54, 156, t);
    // Роберт на фоне
    window.GAME_ART.drawPerson(ctx, 140, 218, ROBERT, 'down', 0, 1.4, {});
    // восклицание
    if (t > 3) {
      circle(54, 130, 10, '#f4ead6');
      ctx.fillStyle = '#c8443b';
      ctx.font = 'bold 13px "Pixelify Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 54, 135);
    }
    for (let i = 0; i < 4; i++) {
      const u = (t * 0.3 + i * 0.25) % 1;
      ctx.globalAlpha = 1 - u;
      heart(30 + i * 12, 210 - u * 50, 0.8, '#e05a63');
      ctx.globalAlpha = 1;
    }
  }

  function drawCatSprite(x, y, t) {
    const tail = Math.round(Math.sin(t * 3) * 3);
    ellipse(x, y + 10, 13, 7, '#e0a45a');
    circle(x - 9, y + 4, 7, '#e0a45a');
    R(x - 15, y - 2, 3, 5, '#e0a45a');
    R(x - 8, y - 2, 3, 5, '#e0a45a');
    R(x - 14, y, 2, 2, '#e8a0b8');
    R(x - 7, y, 2, 2, '#e8a0b8');
    P(x - 11, y + 4, '#2a201a');
    P(x - 5, y + 4, '#2a201a');
    R(x + 3, y + 5, 8, 2, '#e0a45a');
    R(x + 10 + tail, y + 1, 2, 5, '#e0a45a');
    R(x - 4, y - 2, 8, 2, '#b07c3c');
    R(x + 1, y + 8, 6, 2, '#f4ead6');
  }

  /* ------------------------------ UI ------------------------------ */
  function currentReel() {
    return REELS.find(r => r.id === list[pos]) || REELS[0];
  }

  function setCaption() {
    const reel = currentReel();
    categoryEl.textContent = T('reels.cat.' + reel.cat);
    captionEl.textContent = T('reel.' + reel.id + '.caption');
    metaEl.textContent = T('reels.meta', { n: reel.dur });
    liked = false;
    likeBtn.classList.remove('on');
    likeCount.textContent = '0';
  }

  function render(t) {
    const reel = currentReel();
    const local = (t - started) % reel.dur;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    reel.draw(local, t - started);
    progressEl.style.width = Math.min(100, (local / reel.dur) * 100) + '%';
  }

  function loop(now) {
    if (!active) return;
    const t = now / 1000;
    render(t);
    raf = requestAnimationFrame(loop);
  }

  function open(options) {
    active = true;
    list = (options && options.reels) ? options.reels.slice() : [];
    if (!list.length) list = [0];
    pos = Math.max(0, Math.min(list.length - 1, (options && options.index) || 0));
    onExit = options && options.onExit;
    started = performance.now();
    screen.hidden = false;
    setCaption();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('message');
  }

  function stop() {
    active = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function next() {
    if (!list.length) return;
    pos = (pos + 1) % list.length;
    setCaption();
    started = performance.now();
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
  }

  likeBtn.addEventListener('click', () => {
    liked = !liked;
    likeBtn.classList.toggle('on', liked);
    likeCount.textContent = liked ? '1' : '0';
    if (liked && window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok');
  });
  nextBtn.addEventListener('click', next);
  closeBtn.addEventListener('click', () => { if (onExit) onExit(); });
  window.addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); next(); }
  });

  window.GAME_REELS = {
    open, stop, total: REELS.length,
    get active() { return active; },
    get index() { return pos; }
  };
})();
