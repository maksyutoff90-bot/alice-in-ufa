/* =========================================================
   ВСТУПЛЕНИЕ: аэропорт → полёт → Уфа
   Пиксельная заставка с оригинальной 8-битной темой.
   ========================================================= */
(function () {
  'use strict';

  const W = 384, H = 240;
  const canvas = document.getElementById('introCanvas');
  const ctx = canvas.getContext('2d');
  const screen = document.getElementById('introScreen');
  const caption = document.getElementById('introCaption');
  const kickerEl = document.getElementById('introKicker');
  const lineEl = document.getElementById('introLine');
  const skipBtn = document.getElementById('introSkip');
  const langBtn = document.getElementById('introLang');
  const card = document.getElementById('introCard');
  const cardKicker = document.getElementById('introCardKicker');
  const cardTitle = document.getElementById('introCardTitle');
  const cardSub = document.getElementById('introCardSub');
  const startBtn = document.getElementById('introStart');

  // Инструментальная тема вступления: тот же мотив, без вокала.
  // offset — с какой секунды начинать трек (0: файл уже нарезан под сцену прилёта).
  const INTRO_TRACK = 'assets/audio/intro-hongkong.mp3';
  const INTRO_TRACK_OFFSET = 0;

  const MEI = {
    skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8',
    coat: '#e08aa8', scarf: '#fff0d8', hat: '#e8b45a', hatType: 'none',
    pants: '#2f3d4d', backpack: true, pin: 'heart', noStar: true
  };
  const ROBERT = {
    skin: '#e3b48d', hair: '#3b2a20', coat: '#c8443b',
    hat: '#c8443b', hatType: 'none', scarf: '#a83232',
    pants: '#315f8f', noStar: true
  };

  let active = false;
  let raf = 0;
  let started = 0;
  let cb = null;
  let currentScene = -1;
  let cardShown = false;
  let snow = [];
  let stars = [];
  let hkLights = [];

  // у вступления свой язык: по умолчанию английский, переключается кнопкой EN/RU
  const LANG_KEY = 'alice-ufa-intro-lang';
  let introLang = 'en';
  try {
    const savedLang = localStorage.getItem(LANG_KEY);
    if (savedLang === 'ru' || savedLang === 'en') introLang = savedLang;
    else if (window.UFA_I18N && window.UFA_I18N.lang === 'ru') introLang = 'ru';
  } catch (e) {
    if (window.UFA_I18N && window.UFA_I18N.lang === 'ru') introLang = 'ru';
  }

  function T(key) {
    if (window.UFA_I18N) return window.UFA_I18N.tIn(introLang, key);
    return window.I18N ? window.I18N.t(key) : key;
  }
  function updateLangBtn() {
    if (!langBtn) return;
    langBtn.textContent = introLang.toUpperCase();
    langBtn.title = introLang === 'en' ? 'Переключить на русский' : 'Switch to English';
  }
  function applyIntroLang() {
    try { localStorage.setItem(LANG_KEY, introLang); } catch (e) { /* ignore */ }
    updateLangBtn();
    const span = skipBtn.querySelector('span');
    if (span) span.textContent = T('intro.skip');
    if (cardShown) {
      cardKicker.textContent = T('intro.subtitle');
      cardTitle.textContent = T('intro.title');
      cardSub.textContent = T('intro.cardSub') || T('title.sub');
      startBtn.textContent = T('intro.start');
    } else {
      drawCaptionScene(currentScene < 0 ? 0 : Math.min(3, currentScene));
    }
  }
  function setIntroLang(next) {
    const target = next === 'ru' ? 'ru' : 'en';
    if (window.UFA_I18N && window.UFA_I18N.ensureLang && !window.UFA_I18N.hasLang(target)) {
      window.UFA_I18N.ensureLang(target).then(ok => {
        if (!ok) return;
        introLang = target;
        applyIntroLang();
      });
      return;
    }
    introLang = target;
    applyIntroLang();
  }

  function initParticles() {
    stars = [];
    for (let i = 0; i < 70; i++) {
      stars.push({ x: Math.random() * W, y: Math.random() * 130, a: 0.15 + Math.random() * 0.65, p: Math.random() * 6 });
    }
    snow = [];
    for (let i = 0; i < 80; i++) {
      snow.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() > 0.7 ? 2 : 1, sp: 0.5 + Math.random(), a: 0.4 + Math.random() * 0.5 });
    }
    hkLights = [];
    for (let i = 0; i < 120; i++) {
      hkLights.push({ x: Math.random(), y: Math.random(), w: Math.random() > 0.7 ? 2 : 1, c: Math.random() > 0.6 ? '#ffd98a' : (Math.random() > 0.5 ? '#9fd0e8' : '#f4ead6') });
    }
  }

  function R(x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function P(x, y, col) { R(x, y, 1, 1, col); }

  function drawStars(t, maxY) {
    for (const s of stars) {
      if (s.y > (maxY || H)) continue;
      const tw = 0.55 + 0.45 * Math.sin(t * 2 + s.p);
      ctx.globalAlpha = s.a * tw;
      P(s.x, s.y, '#f4ead6');
    }
    ctx.globalAlpha = 1;
  }

  function drawSky(c1, c2) {
    const bands = 22;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      ctx.fillStyle = mixHex(c1, c2, t);
      ctx.fillRect(0, Math.floor(H * i / bands), W, Math.ceil(H / bands) + 1);
    }
  }

  function mixHex(a, b, t) {
    const pa = a.match(/\w\w/g).map(x => parseInt(x, 16));
    const pb = b.match(/\w\w/g).map(x => parseInt(x, 16));
    const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  }

  function drawMoon(x, y, r) {
    ctx.globalAlpha = 0.14;
    for (let i = 3; i >= 1; i--) {
      ctx.fillStyle = '#ffe2a0';
      ctx.beginPath();
      ctx.arc(x, y, r + i * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4d49a';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.2, r * 0.18, 0, Math.PI * 2);
    ctx.arc(x + r * 0.3, y + r * 0.3, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlane(x, y, s, blink) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // хвост
    R(-4, -9, 4, 9, '#c8443b');
    R(-4, -9, 4, 2, '#e0675c');
    R(-6, -3, 7, 2, '#f4f9fc');
    // дальнее крыло
    R(5, -5, 9, 2, '#cfdbe4');
    // фюзеляж
    R(0, -4, 35, 8, '#f4f9fc');
    R(0, 3, 35, 2, '#c4d2dc');
    R(31, -3, 6, 6, '#f4f9fc');
    R(35, -2, 2, 4, '#e8eef2');
    // красная полоса
    R(1, 1, 33, 1, '#c8443b');
    // кабина
    R(29, -2, 4, 3, '#33546b');
    P(30, -2, '#9fd0e8');
    // иллюминаторы
    for (let i = 0; i < 7; i++) P(5 + i * 3, -1, '#33546b');
    // ближнее крыло
    R(8, 4, 15, 3, '#dfe8ef');
    R(10, 7, 10, 2, '#b8c4cc');
    // двигатель
    R(14, 5, 7, 2, '#9fb0bd');
    R(15, 7, 5, 1, '#6f7f8a');
    // огни
    if (blink) {
      P(-5, -4, '#ff6b5e');
      P(37, -1, '#ffd98a');
    }
    ctx.restore();
    // след
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#dfe8ef';
    ctx.fillRect(x - 26 * s, y + 2, 20 * s, 1);
    ctx.globalAlpha = 1;
  }

  function drawAirport(t) {
    // стены терминала
    R(0, 0, W, H, '#1b2733');
    R(0, 0, W, 26, '#141e28');
    R(0, 26, W, 4, '#2c3d4b');
    for (let i = 0; i < 8; i++) R(18 + i * 48, 7, 30, 3, '#2f4a5e');

    // окно на лётное поле
    const wx = 10, wy = 32, ww = 240, wh = 116;
    R(wx - 4, wy - 4, ww + 8, wh + 8, '#2c3d4b');
    ctx.save();
    ctx.beginPath();
    ctx.rect(wx, wy, ww, wh);
    ctx.clip();
    // небо
    const bands = 14;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = mixHex('#081422', '#2f5878', i / (bands - 1));
      ctx.fillRect(wx, Math.floor(wy + wh * i / bands), ww, Math.ceil(wh / bands) + 1);
    }
    drawStars(t, wy + 70);
    drawMoon(wx + 236, wy + 24, 10);
    // полоса и рулёжка
    R(wx, wy + 84, ww, wh - 84, '#0d1a24');
    R(wx, wy + 84, ww, 2, '#3a5a70');
    ctx.globalAlpha = 1;
    for (let i = 0; i < 14; i++) {
      const lx = wx + 8 + i * 21;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i);
      R(lx, wy + 100, 2, 1, '#ffd98a');
      R(lx, wy + 106, 1, 1, '#5bd1c8');
    }
    ctx.globalAlpha = 1;
    // здание терминала вдали
    R(wx, wy + 62, 70, 22, '#10202c');
    for (let i = 0; i < 10; i++) R(wx + 4 + i * 7, wy + 66, 3, 3, i % 3 ? '#ffd98a' : '#7fc0d9');
    // самолёт у гейта
    drawPlane(wx + 30, wy + 78, 1.1, Math.sin(t * 5) > 0);
    // взлетающий самолёт
    if (t > 1.4) drawPlane(wx + 120 + (t - 1.4) * 30, wy + 58 - (t - 1.4) * 9, 0.85, Math.sin(t * 6) > 0);
    ctx.restore();

    // рама окна и стойки
    R(wx - 4, wy - 4, ww + 8, 4, '#3a4f5e');
    R(wx - 4, wy + wh, ww + 8, 4, '#3a4f5e');
    R(wx - 4, wy - 4, 4, wh + 8, '#3a4f5e');
    R(wx + ww, wy - 4, 4, wh + 8, '#3a4f5e');
    for (let i = 1; i < 5; i++) R(wx + i * (ww / 5), wy, 2, wh, '#33485a');

    // табло рейсов справа
    const bx = 262, by = 34, bw = 60, bh = 66;
    R(bx - 2, by - 2, bw + 4, bh + 4, '#0c141c');
    R(bx, by, bw, bh, '#0a1018');
    for (let i = 0; i < 6; i++) {
      const yy = by + 5 + i * 10;
      R(bx + 4, yy, 18, 3, i === 0 ? '#ffd98a' : 'rgba(155,220,180,.5)');
      R(bx + 26, yy, 12, 3, i === 0 ? '#9fe0a8' : 'rgba(159,224,168,.35)');
      R(bx + 42, yy, 15, 3, i === 0 ? '#ffd98a' : 'rgba(255,217,138,.3)');
    }
    ctx.globalAlpha = 0.16 + 0.05 * Math.sin(t * 3);
    R(bx, by, bw, bh, '#5bd1c8');
    ctx.globalAlpha = 1;

    // стойка регистрации
    R(0, 150, 118, 8, '#2f4250');
    R(0, 158, 118, 44, '#243440');
    R(4, 154, 110, 4, '#3a5266');
    R(20, 132, 26, 18, '#16222c');
    R(22, 134, 22, 12, '#1f3848');
    R(24, 136, 18, 8, '#5bd1c8');
    R(48, 138, 6, 12, '#16222c');

    // кресла ожидания
    for (let i = 0; i < 4; i++) {
      const sx = 132 + i * 30;
      R(sx, 196, 22, 6, '#2a3b48');
      R(sx + 2, 202, 3, 12, '#1d2b36');
      R(sx + 17, 202, 3, 12, '#1d2b36');
      R(sx, 188, 22, 8, '#33485a');
    }

    // пол
    R(0, 214, W, 26, '#33434f');
    for (let i = 0; i < 13; i++) R(i * 30, 214, 1, 26, 'rgba(20,30,40,.35)');
    R(0, 214, W, 2, '#4a6274');

    // Элис с чемоданом
    window.GAME_ART.drawPerson(ctx, 244, 226, MEI, 'right', 0, 1.9, {});
    R(261, 210, 13, 11, '#7b4b3a');
    R(261, 210, 13, 2, '#a06a50');
    R(264, 212, 2, 8, '#5e382c');
    R(270, 213, 2, 6, '#5e382c');
    R(261, 221, 3, 2, '#2a201a');
    R(271, 221, 3, 2, '#2a201a');

    // сердечко
    const hx = 224, hy = 200 + Math.sin(t * 2) * 2;
    P(hx, hy, '#e05a63'); P(hx + 2, hy, '#e05a63');
    P(hx, hy + 1, '#e05a63'); P(hx + 1, hy + 1, '#e05a63'); P(hx + 2, hy + 1, '#e05a63');
    P(hx + 1, hy + 2, '#e05a63');
  }

  function drawFlight(t) {
    drawSky('#050b15', '#1b3a57');
    drawStars(t, H);
    drawMoon(70, 52, 17);
    // облака
    for (let i = 0; i < 7; i++) {
      const cy = 190 + (i % 3) * 15;
      const cx = ((i * 61 + t * 8) % (W + 80)) - 40;
      ellipse(cx, cy, 34, 8, i % 2 ? '#16293a' : '#1d3448');
      ellipse(cx - 12, cy - 5, 16, 5, i % 2 ? '#1a3042' : '#203a50');
    }
    // маршрут
    ctx.strokeStyle = 'rgba(232,180,90,.4)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(20, 190);
    ctx.quadraticCurveTo(180, 70, 360, 130);
    ctx.stroke();
    ctx.setLineDash([]);
    // самолёт
    const p = Math.min(1, t / 5.2);
    const px = 24 + p * 280;
    const py = 190 + p * (130 - 190) + Math.sin(p * Math.PI) * -60;
    drawPlane(px, py, 1.05, Math.sin(t * 6) > 0);
    // сердечки
    for (let i = 0; i < 3; i++) {
      const ht = (t * 0.35 + i * 0.33) % 1;
      const hx = px - 10 - ht * 60;
      const hy = py + 12 + ht * 26;
      ctx.globalAlpha = 1 - ht;
      P(hx, hy, '#e05a63'); P(hx + 2, hy, '#e05a63');
      P(hx, hy + 1, '#e05a63'); P(hx + 1, hy + 1, '#e05a63'); P(hx + 2, hy + 1, '#e05a63');
      P(hx + 1, hy + 2, '#e05a63');
      ctx.globalAlpha = 1;
    }
  }

  function ellipse(cx, cy, rx, ry, col) {
    ctx.fillStyle = col;
    for (let y = -ry; y <= ry; y++) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.001))));
      ctx.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2 + 1), 1);
    }
  }

  function drawUfa(t) {
    drawSky('#091527', '#3a5675');
    drawStars(t, 96);
    drawMoon(316, 38, 12);

    // далёкие холмы и река Белая
    ctx.fillStyle = '#0a1a26';
    ctx.beginPath();
    ctx.moveTo(0, 132); ctx.lineTo(52, 108); ctx.lineTo(104, 126);
    ctx.lineTo(168, 104); ctx.lineTo(232, 124); ctx.lineTo(300, 106);
    ctx.lineTo(384, 126); ctx.lineTo(384, 160); ctx.lineTo(0, 160);
    ctx.closePath(); ctx.fill();
    R(0, 152, W, 10, '#0b1c29');
    for (let i = 0; i < 20; i++) {
      const wx = (i * 37 + t * 6 * (i % 3 + 1)) % (W + 16) - 8;
      R(wx, 155 + (i % 3) * 2, 9, 1, 'rgba(127,192,217,.18)');
    }

    // панельные девятиэтажки
    const blocks = [
      [4, 118, 34, 46], [42, 126, 26, 38], [250, 120, 30, 44],
      [284, 128, 26, 36], [314, 114, 34, 50], [352, 126, 32, 38]
    ];
    for (const [bx, by, bw, bh] of blocks) {
      R(bx, by, bw, bh, '#0d1d2b');
      R(bx, by, bw, 1, '#1b3448');
      for (let wy = by + 4; wy < by + bh - 3; wy += 5) {
        for (let wx = bx + 2; wx < bx + bw - 3; wx += 4) {
          if ((wx * 5 + wy * 11) % 13 < 6) R(wx, wy, 2, 2, (wx + wy) % 4 ? '#ffd98a' : '#9fd0e8');
        }
      }
    }

    // мечеть Ляля-Тюльпан
    R(230, 128, 14, 36, '#102232');
    R(233, 120, 8, 9, '#102232');
    ellipse(237, 120, 7, 5, '#173148');
    R(218, 106, 2, 58, '#122536');
    R(216, 104, 6, 3, '#173148');
    P(218, 101, '#e8d9a8'); P(216, 102, '#e8d9a8'); P(220, 102, '#e8d9a8'); P(218, 103, '#e8d9a8');
    R(217, 112, 4, 3, '#ffd98a'); R(217, 128, 4, 3, '#ffd98a'); R(217, 144, 4, 3, '#ffd98a');

    // памятник Салавату Юлаеву на холме
    ctx.globalAlpha = 0.06;
    ellipse(98, 132, 42, 34, '#e8b45a');
    ctx.globalAlpha = 1;
    ellipse(96, 178, 84, 20, '#0d1c29');
    R(18, 172, 156, 9, '#0e1e2c');
    R(72, 150, 52, 22, '#10202e');
    R(68, 168, 60, 7, '#0c1925');
    R(78, 148, 40, 3, '#173148');
    const HORSE = '#081420';
    // корпус и круп
    R(80, 122, 32, 15, HORSE);
    R(76, 124, 8, 13, HORSE);
    // шея и голова
    R(108, 114, 9, 12, HORSE);
    R(112, 107, 8, 9, HORSE);
    R(117, 102, 9, 7, HORSE);
    R(124, 104, 6, 4, HORSE);
    R(119, 100, 2, 3, HORSE);
    // ноги: задние стоят, передние вскинуты
    R(84, 136, 4, 14, HORSE);
    R(92, 136, 4, 12, HORSE);
    R(101, 136, 4, 14, HORSE);
    R(110, 135, 4, 9, HORSE);
    R(114, 132, 4, 8, HORSE);
    R(117, 136, 10, 3, HORSE);
    R(113, 141, 8, 3, HORSE);
    // хвост
    R(72, 120, 9, 4, HORSE);
    R(69, 124, 5, 9, HORSE);
    R(67, 131, 4, 9, HORSE);
    // всадник и поднятая рука с мечом
    R(92, 116, 5, 9, HORSE);
    R(96, 105, 10, 13, HORSE);
    R(98, 96, 7, 8, HORSE);
    R(104, 101, 4, 8, HORSE);
    R(107, 97, 3, 6, HORSE);
    R(109, 91, 3, 8, HORSE);
    R(111, 86, 3, 7, HORSE);
    R(113, 84, 2, 3, HORSE);
    // контур подсветки
    ctx.globalAlpha = 0.55;
    R(80, 122, 32, 1, '#c99a4e');
    R(76, 124, 8, 1, '#c99a4e');
    R(117, 102, 9, 1, '#c99a4e');
    R(124, 104, 6, 1, '#c99a4e');
    R(98, 96, 7, 1, '#c99a4e');
    R(113, 84, 2, 1, '#c99a4e');
    ctx.globalAlpha = 1;

    // снежная земля
    R(0, 160, W, H - 160, '#dfeaf2');
    R(0, 160, W, 4, '#f4f9fc');
    for (let i = 0; i < 44; i++) {
      const x = (i * 53) % W;
      const y = 170 + (i * 17) % 62;
      P(x, y, i % 2 ? '#ffffff' : '#c9d9e4');
    }
    // дорожка к аэропорту
    R(0, 208, W, 20, '#aebbc7');
    R(0, 208, W, 2, '#c8d4de');
    for (let i = 0; i < 12; i++) R(6 + i * 34, 218, 16, 1, '#e4edf4');

    // фонарь
    R(276, 156, 2, 54, '#2b3a46');
    R(272, 152, 10, 2, '#2b3a46');
    ctx.globalAlpha = 0.22;
    ellipse(277, 156, 20, 16, '#ffe2a0');
    ctx.globalAlpha = 1;
    R(274, 150, 6, 7, '#3a2a20');
    R(275, 151, 4, 5, '#ffd98a');

    // Роберт и Элис с чемоданом
    window.GAME_ART.drawPerson(ctx, 208, 226, ROBERT, 'left', 0, 1.7, {});
    window.GAME_ART.drawPerson(ctx, 160, 226, MEI, 'right', 0, 1.7, {});
    R(181, 212, 11, 9, '#7b4b3a');
    R(181, 212, 11, 2, '#a06a50');
    R(185, 214, 2, 6, '#5e382c');
    // сердечко
    const hx = 184, hy = 190 + Math.sin(t * 2.4) * 2;
    P(hx, hy, '#e05a63'); P(hx + 2, hy, '#e05a63'); P(hx + 4, hy, '#e05a63');
    P(hx, hy + 1, '#e05a63'); P(hx + 1, hy + 1, '#e05a63'); P(hx + 2, hy + 1, '#e05a63'); P(hx + 3, hy + 1, '#e05a63'); P(hx + 4, hy + 1, '#e05a63');
    P(hx + 1, hy + 2, '#e05a63'); P(hx + 3, hy + 2, '#e05a63');
    P(hx + 2, hy + 3, '#e05a63');

    // снег
    for (const s of snow) {
      s.y += s.sp * 0.6;
      s.x += Math.sin(t + s.y * 0.03) * 0.2;
      if (s.y > H) { s.y = -3; s.x = Math.random() * W; }
      ctx.globalAlpha = s.a;
      R(s.x, s.y, s.s, s.s, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }

  function drawCaptionScene(index) {
    const k = document.getElementById('introKicker');
    const l = document.getElementById('introLine');
    const map = [
      ['intro.kicker1', 'intro.line1'],
      ['intro.kicker2', 'intro.line2'],
      ['intro.kicker3', 'intro.line3'],
      ['intro.kicker4', 'intro.line4']
    ];
    const pair = map[index];
    if (!pair) return;
    caption.classList.remove('show');
    // перезапуск анимации
    void caption.offsetWidth;
    k.textContent = T(pair[0]);
    l.textContent = T(pair[1]);
    caption.classList.add('show');
  }

  function showCard() {
    if (cardShown) return;
    cardShown = true;
    card.hidden = false;
    cardKicker.textContent = T('intro.subtitle');
    cardTitle.textContent = T('intro.title');
    cardSub.textContent = T('intro.cardSub') || T('title.sub');
    startBtn.textContent = T('intro.start');
    skipBtn.hidden = true;
    caption.classList.remove('show');
    caption.style.display = 'none';
    caption.style.visibility = 'hidden';
  }

  function frame(now) {
    if (!active) return;
    const t = (now - started) / 1000;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    if (t < 4.6) {
      if (currentScene !== 0) { currentScene = 0; drawCaptionScene(0); }
      drawAirport(t);
    } else if (t < 9.4) {
      if (currentScene !== 1) { currentScene = 1; drawCaptionScene(1); }
      drawFlight(t - 4.6);
    } else {
      if (currentScene !== 2) { currentScene = 2; drawCaptionScene(2); }
      drawUfa(t);
      if (t > 14.6 && currentScene === 2) {
        currentScene = 3;
        drawCaptionScene(3);
      }
      if (t > 17.4) showCard();
    }
    raf = requestAnimationFrame(frame);
  }

  function start(onDone) {
    if (active) return;
    if (window.UFA_I18N && window.UFA_I18N.ensureLang && !window.UFA_I18N.hasLang(introLang)) {
      window.UFA_I18N.ensureLang(introLang).then(() => start(onDone));
      return;
    }
    active = true;
    cb = onDone;
    started = performance.now();
    currentScene = -1;
    cardShown = false;
    caption.classList.remove('show');
    caption.style.display = '';
    caption.style.visibility = '';
    card.hidden = true;
    skipBtn.hidden = false;
    updateLangBtn();
    const skipSpan = skipBtn.querySelector('span');
    if (skipSpan) skipSpan.textContent = T('intro.skip');
    screen.hidden = false;
    initParticles();
    if (window.GAME_AUDIO) {
      const track = window.GAME_AUDIO.playIntroTrack(INTRO_TRACK, INTRO_TRACK_OFFSET);
      if (!track) window.GAME_AUDIO.startIntroMusic();
    }
    raf = requestAnimationFrame(frame);
    setTimeout(() => { if (active) drawCaptionScene(0); }, 350);
  }

  function finish() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(raf);
    if (window.GAME_AUDIO) {
      window.GAME_AUDIO.stopIntroTrack(1.1);
      window.GAME_AUDIO.stopIntroMusic();
    }
    screen.hidden = true;
    card.hidden = true;
    caption.classList.remove('show');
    const done = cb;
    cb = null;
    if (done) done();
  }

  skipBtn.addEventListener('click', finish);
  startBtn.addEventListener('click', finish);
  if (langBtn) langBtn.addEventListener('click', () => setIntroLang(introLang === 'en' ? 'ru' : 'en'));
  window.addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.code === 'Escape' || e.key === 'Escape') { e.preventDefault(); finish(); }
    if ((e.code === 'Enter' || e.key === 'Enter') && cardShown) { e.preventDefault(); finish(); }
  });

  window.I18N.onChange(() => {
    if (!active) return;
    if (cardShown) {
      cardKicker.textContent = T('intro.subtitle');
      cardTitle.textContent = T('intro.title');
      cardSub.textContent = T('intro.cardSub') || T('title.sub');
      startBtn.textContent = T('intro.start');
      skipBtn.querySelector('span').textContent = T('intro.skip');
    } else {
      drawCaptionScene(currentScene < 0 ? 0 : Math.min(3, currentScene));
    }
  });

  window.GAME_INTRO = { start, finish, get active() { return active; } };
})();
