/* =========================================================
   СОН И ПРОБУЖДЕНИЕ — маленькая пиксельная кат-сцена
   ========================================================= */
(function () {
  'use strict';

  const W = 384, H = 240;
  const screen = document.getElementById('sleepScreen');
  const canvas = document.getElementById('sleepCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const captionEl = document.getElementById('sleepCaption');
  const skipBtn = document.getElementById('sleepSkip');

  const T = (k, v) => window.UFA_I18N ? window.UFA_I18N.t(k, v) : k;
  const ALICE = {
    skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', glasses: 'white', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8',
    coat: '#d9a64f', scarf: '#c8443b', hatType: 'none',
    pants: '#2f3d4d', pin: 'heart', noStar: true, backpack: false
  };

  let active = false, raf = 0, started = 0, doneCb = null, mode = 'sleep';
  let phase = -1, lastCaption = '', ringPlayed = false, wakePlayed = false;
  let stars = [];
  const dreamWord = () => (window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'THAILAND' : 'ТАИЛАНД');

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = t => t * t * (3 - 2 * t);

  function R(x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function P(x, y, col) { R(x, y, 1, 1, col); }
  function ellipse(cx, cy, rx, ry, col) {
    ctx.fillStyle = col;
    for (let y = -ry; y <= ry; y++) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))));
      ctx.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2 + 1), 1);
    }
  }
  function text(str, x, y, size, col, align) {
    ctx.save();
    ctx.font = '700 ' + size + 'px "Pixelify Sans", "Golos Text", sans-serif';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.fillText(str, Math.round(x) + 1, Math.round(y) + 1);
    ctx.fillStyle = col || '#f4ead6';
    ctx.fillText(str, Math.round(x), Math.round(y));
    ctx.restore();
  }
  function mix(a, b, t) {
    const pa = a.replace('#', '').match(/../g).map(v => parseInt(v, 16));
    const pb = b.replace('#', '').match(/../g).map(v => parseInt(v, 16));
    return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }

  function initStars() {
    stars = [];
    for (let i = 0; i < 26; i++) {
      stars.push({ x: 286 + Math.random() * 60, y: 58 + Math.random() * 34, a: 0.2 + Math.random() * 0.7, p: Math.random() * 6 });
    }
  }

  function setCaption(str) {
    if (!captionEl || str === lastCaption) return;
    lastCaption = str;
    captionEl.textContent = str;
    captionEl.classList.remove('show');
    void captionEl.offsetWidth;
    captionEl.classList.add('show');
  }

  function open(opts) {
    if (active) return;
    active = true;
    mode = opts && opts.mode === 'rest' ? 'rest' : 'sleep';
    doneCb = opts && opts.onDone ? opts.onDone : null;
    phase = -1; ringPlayed = false; wakePlayed = false;
    lastCaption = '';
    started = performance.now();
    screen.hidden = false;
    initStars();
    if (skipBtn) skipBtn.textContent = T('sleep.skip');
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('close');
    raf = requestAnimationFrame(frame);
  }

  function finish() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(raf);
    screen.hidden = true;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
    const cb = doneCb;
    doneCb = null;
    if (cb) cb();
  }

  function skip() { finish(); }

  /* ------------------------------- сцена ------------------------------- */
  function drawWindow(t, dawn) {
    const x = 284, y = 52, w = 66, h = 58;
    // рама и подоконник
    R(x - 4, y - 4, w + 8, h + 8, '#3a2a24');
    R(x - 2, y - 2, w + 4, h + 4, '#5e4128');
    R(x, y, w, h, mix('#0b1b33', '#f0b47a', dawn));
    // ночное небо / рассвет
    if (dawn < 0.5) {
      for (const s of stars) {
        const tw = 0.45 + 0.55 * Math.sin(t * 2 + s.p);
        ctx.globalAlpha = s.a * tw * (1 - dawn * 2);
        P(s.x, s.y, '#fff8e8');
      }
      ctx.globalAlpha = 1;
      ellipse(328, 70, 8, 8, '#ffe9b8');
      ellipse(331, 68, 6, 6, mix('#0b1b33', '#f0b47a', dawn));
    } else {
      const sunY = 96 - (dawn - 0.5) * 40;
      ellipse(330, sunY, 11, 11, '#ffe2a0');
    }
    // облака/дальние крыши
    R(x + 2, y + h - 14, w - 4, 12, mix('#16202e', '#7a5a52', dawn));
    R(x + 2, y + h - 16, 12, 3, '#2a3542');
    R(x + 24, y + h - 19, 16, 6, '#22303d');
    // переплёт
    R(x + w / 2 - 1, y, 2, h, '#5e4128');
    R(x, y + h / 2 - 1, w, 2, '#5e4128');
    // занавески
    R(x - 8, y - 6, 7, h + 12, '#5a3a4a');
    R(x - 6, y - 4, 3, h + 8, '#7a4a62');
    R(x + w + 1, y - 6, 7, h + 12, '#5a3a4a');
    R(x + w + 3, y - 4, 3, h + 8, '#7a4a62');
    // рассветные лучи
    if (dawn > 0.15) {
      ctx.globalAlpha = 0.12 * dawn;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#ffe2a0';
        ctx.beginPath();
        ctx.moveTo(x + 8 + i * 14, y + h);
        ctx.lineTo(x + 28 + i * 14, y + h);
        ctx.lineTo(x - 24 + i * 30, H);
        ctx.lineTo(x - 54 + i * 30, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawRoom(t, dawn) {
    const wallTop = mix('#211d2e', '#6a4a4e', dawn);
    const wallBottom = mix('#3a3040', '#9a6a62', dawn);
    const floor = mix('#2a201e', '#6a4a38', dawn);
    // стена
    for (let y = 0; y < 172; y += 8) {
      const k = y / 172;
      R(0, y, W, 8, mix(wallTop, wallBottom, k));
    }
    // обои с ромбами
    ctx.globalAlpha = 0.08;
    for (let y = 16; y < 168; y += 22) {
      for (let x = 10; x < W; x += 26) {
        R(x, y, 2, 2, '#ffe2a0');
        R(x + 1, y + 1, 2, 2, '#ffe2a0');
      }
    }
    ctx.globalAlpha = 1;
    // пол
    R(0, 172, W, H - 172, floor);
    for (let y = 172; y < H; y += 9) R(0, y, W, 1, mix('#1a1210', '#4a3024', dawn));
    for (let x = 0; x < W; x += 42) R(x, 172, 1, H - 172, mix('#1a1210', '#4a3024', dawn));
    // ковёр
    ellipse(170, 210, 92, 16, mix('#2a1e2c', '#5a3a4a', dawn));
    ellipse(170, 208, 76, 11, mix('#3a2a3a', '#7a4a5a', dawn));
    ctx.globalAlpha = 0.2;
    ellipse(170, 208, 60, 7, '#e8b45a');
    ctx.globalAlpha = 1;

    drawWindow(t, dawn);

    // постер с Таиландом
    R(52, 66, 54, 40, '#2a1a12');
    R(55, 69, 48, 34, '#3a7397');
    R(55, 86, 48, 17, '#d9b46a');
    ellipse(92, 76, 7, 7, '#ffe2a0');
    R(62, 82, 2, 12, '#5e4128');
    R(58, 82, 10, 2, '#3f8b57');
    R(56, 79, 6, 2, '#4a9b67');
    R(65, 80, 6, 2, '#4a9b67');
    text(dreamWord(), 79, 100, 5, '#e8ddc8');

    // кровать
    R(62, 114, 18, 78, '#4a2e22');
    R(66, 118, 10, 70, '#6a402c');
    R(78, 170, 184, 20, '#4a2e22');
    R(82, 174, 176, 8, '#6a402c');
    R(84, 146, 172, 28, '#d9c3a8');
    R(84, 146, 172, 4, '#f0dfc8');
    // подушка
    R(88, 134, 40, 16, '#f4ead6');
    R(90, 136, 36, 12, '#fff8ec');
    R(92, 139, 12, 2, '#e0d2bc');
    // одеяло
    R(126, 139, 128, 30, '#7a4a62');
    R(126, 139, 128, 4, '#a06a82');
    for (let i = 0; i < 7; i++) R(132 + i * 17, 146, 2, 20, '#8f556f');
    R(126, 165, 128, 5, '#5e3648');
    // ножки
    R(80, 190, 5, 6, '#2a1a12');
    R(250, 190, 5, 6, '#2a1a12');
    // тумбочка
    R(270, 158, 44, 36, '#4a2e22');
    R(274, 162, 36, 12, '#6a402c');
    R(274, 176, 36, 12, '#5e3828');
    R(290, 166, 6, 2, '#e8b45a');
    R(290, 180, 6, 2, '#e8b45a');
    // лампа
    R(310, 134, 2, 24, '#2a201a');
    R(302, 130, 14, 8, '#e8b45a');
    R(304, 132, 10, 4, '#ffe2a0');
    ctx.globalAlpha = 0.12 + dawn * 0.08;
    ellipse(309, 140, 22, 14, '#ffe2a0');
    ctx.globalAlpha = 1;
    // будильник
    const shake = (t > 0 && mode === 'sleep' && phase === 3) ? Math.sin(t * 40) * 2 : 0;
    R(278 + shake, 144, 14, 12, '#c8443b');
    R(280 + shake, 146, 10, 7, '#f4ead6');
    R(282 + shake, 148, 2, 2, '#2a201a');
    R(286 + shake, 148, 2, 2, '#2a201a');
    R(279 + shake, 142, 3, 2, '#e8b45a');
    R(288 + shake, 142, 3, 2, '#e8b45a');
    // кот у кровати
    ellipse(260, 204, 10, 6, '#e8a05a');
    ellipse(266, 201, 6, 5, '#e8a05a');
    P(268, 200, '#fff8e8'); P(269, 200, '#2a201a');
    R(254, 203, 8, 2, '#c8783b');
  }

  function drawLying(t, wake) {
    const breathe = Math.sin(t * 2.2) * 1;
    // волосы
    ellipse(106, 136, 19, 12, '#241a18');
    R(90, 132, 16, 8, '#2e211b');
    // лицо
    ellipse(113, 137, 10, 9, '#f0c9a5');
    R(108, 133, 12, 4, '#f0c9a5');
    // закрытые глаза / открытые
    if (wake) {
      P(109, 136, '#2a201a'); P(110, 136, '#2a201a');
      P(116, 136, '#2a201a'); P(117, 136, '#2a201a');
      R(109, 133, 3, 1, '#241a18'); R(115, 133, 3, 1, '#241a18');
      R(112, 142, 4, 1, '#c8787a');
      ctx.globalAlpha = 0.5; P(111, 140, '#e8a0a0'); P(116, 140, '#e8a0a0'); ctx.globalAlpha = 1;
    } else {
      R(108, 137, 4, 1, '#7a4a3a');
      R(115, 137, 4, 1, '#7a4a3a');
      R(109, 133, 4, 1, '#241a18'); R(115, 133, 4, 1, '#241a18');
      R(112, 142, 4, 1, '#b06a6a');
    }
    // рука на одеяле
    R(124, 154, 10, 4, '#f0c9a5');
    R(128, 156, 7, 2, '#e3b48d');
    // одеяло с дыханием
    R(128, 140 + breathe, 120, 26 - breathe, '#7a4a62');
    R(128, 140 + breathe, 120, 3, '#a06a82');
    R(128, 162 + breathe, 120, 4, '#5e3648');
    for (let i = 0; i < 6; i++) R(136 + i * 18, 146 + breathe, 2, 16 - breathe, '#8f556f');
    // складка на груди
    R(146, 142 + breathe, 14, 2, '#9a6078');
  }

  function drawWaking(p, dozing) {
    const e = smooth(clamp(p / 0.9, 0, 1));
    const headX = 108 + 10 * e;
    const headY = 137 - 30 * e;
    const torsoTop = headY + 9;
    const torsoBottom = 161;
    // одеяло сползло и собралось у пояса
    R(144, 150, 104, 20, '#7a4a62');
    R(144, 150, 104, 3, '#a06a82');
    R(144, 166, 104, 4, '#5e3648');
    R(headX - 15, 149, 42, 20, '#7a4a62');
    R(headX - 15, 149, 42, 3, '#a06a82');
    R(headX - 15, 165, 42, 4, '#5e3648');
    for (let i = 0; i < 3; i++) R(headX - 9 + i * 11, 154, 2, 11, '#8f556f');
    // руки: тянутся вверх от плеч (или спокойно лежат, когда засыпает)
    if (!dozing) {
      const arm = smooth(clamp((p - 0.35) / 0.8, 0, 1));
      const armUp = 28 * arm;
      const shoulderY = torsoTop + 6;
      const handTop = headY - 14 - armUp * 0.55;
      for (const side of [-1, 1]) {
        // рукав
        R(headX + side * 11 - 2, shoulderY - 5, 5, 13, '#e8d8e8');
        // предплечье
        R(headX + side * 15 - 2, handTop + 6, 4, Math.max(5, shoulderY - (handTop + 6)), '#f0c9a5');
        // ладонь
        R(headX + side * 15 - 3, handTop, 6, 6, '#f0c9a5');
      }
    } else {
      R(headX - 14, 153, 7, 4, '#f0c9a5');
      R(headX + 8, 153, 7, 4, '#f0c9a5');
    }
    // торс в пижаме
    R(headX - 11, torsoTop + 2, 22, 8, '#e8d8e8');
    R(headX - 8, torsoTop + 9, 16, torsoBottom - torsoTop - 9, '#e8d8e8');
    R(headX - 8, torsoTop + 9, 16, 2, '#fff0f8');
    R(headX - 6, torsoTop + 6, 12, 2, '#c8b8d8');
    // шея
    R(headX - 3, torsoTop - 2, 7, 5, '#f0c9a5');
    // голова
    ellipse(headX, headY, 11, 10, '#f0c9a5');
    // волосы
    ellipse(headX - 2, headY - 4, 13, 10, '#241a18');
    R(headX - 13, headY - 2, 5, 16, '#241a18');
    R(headX + 9, headY - 2, 5, 14, '#241a18');
    // лицо
    if (dozing) {
      R(headX - 5, headY, 4, 1, '#7a4a3a');
      R(headX + 2, headY, 4, 1, '#7a4a3a');
      R(headX - 4, headY - 3, 3, 1, '#241a18');
      R(headX + 3, headY - 3, 3, 1, '#241a18');
      R(headX - 3, headY + 5, 7, 1, '#b06a6a');
    } else {
      P(headX - 4, headY, '#2a201a'); P(headX - 3, headY, '#2a201a');
      P(headX + 3, headY, '#2a201a'); P(headX + 4, headY, '#2a201a');
      R(headX - 4, headY - 3, 3, 1, '#241a18');
      R(headX + 3, headY - 3, 3, 1, '#241a18');
      R(headX - 3, headY + 5, 7, 1, '#c8787a');
    }
    ctx.globalAlpha = 0.45; P(headX - 6, headY + 3, '#e8a0a0'); P(headX + 6, headY + 3, '#e8a0a0'); ctx.globalAlpha = 1;
    // потягивание
    if (p > 0.7 && p < 2.1) {
      ctx.globalAlpha = 0.4;
      for (let i = 0; i < 3; i++) {
        R(headX - 24 - i * 4, headY - 20 - i * 5, 5, 1, '#ffe2a0');
        R(headX + 20 + i * 4, headY - 20 - i * 5, 5, 1, '#ffe2a0');
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawZzz(t) {
    ctx.save();
    ctx.font = '700 13px "Pixelify Sans", sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.34 + i * 0.33) % 1;
      ctx.globalAlpha = 0.75 * (1 - k);
      ctx.fillStyle = '#dfe8ff';
      ctx.fillText('Z', 132 + k * 34, 120 - k * 42);
    }
    ctx.restore();
  }

  function drawDream(t) {
    const x = 192, y = 78;
    // облачко мысли
    ctx.globalAlpha = 0.55;
    ellipse(150, 124, 6, 4, '#f4ead6');
    ellipse(160, 116, 4, 3, '#f4ead6');
    ctx.globalAlpha = 1;
    ellipse(x, y, 42, 30, '#1a2430');
    ellipse(x, y, 40, 28, '#f4ead6');
    ellipse(x, y, 37, 25, '#7fd4ff');
    // море и песок
    R(x - 36, y + 4, 72, 20, '#3d8fb8');
    R(x - 36, y + 15, 72, 9, '#2f7397');
    R(x - 36, y + 22, 72, 4, '#d9b46a');
    // солнце
    ellipse(x + 22, y - 13, 7, 7, '#ffe2a0');
    // остров и пальма
    ellipse(x - 12, y + 5, 14, 5, '#e0c078');
    R(x - 17, y - 12, 3, 18, '#8a5a32');
    R(x - 21, y - 15, 12, 3, '#3f8b57');
    R(x - 24, y - 12, 7, 3, '#4a9b67');
    R(x - 16, y - 18, 8, 3, '#4a9b67');
    // чайка
    P(x + 3, y - 8, '#f4ead6'); P(x + 4, y - 9, '#f4ead6'); P(x + 5, y - 8, '#f4ead6');
    text(dreamWord(), x, y + 24, 5, '#6a3a1a');
  }

  function drawAlarmRing(t) {
    ctx.globalAlpha = 0.7;
    R(272, 140, 2, 6, '#ffd98a'); R(270, 142, 6, 2, '#ffd98a');
    R(298, 140, 2, 6, '#ffd98a'); R(296, 142, 6, 2, '#ffd98a');
    ctx.globalAlpha = 1;
  }

  function drawStanding(t, alpha) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    if (window.GAME_ART) {
      window.GAME_ART.drawPerson(ctx, 182, 208, ALICE, 'left', 0, 2);
    } else {
      R(174, 150, 16, 50, '#d9a64f');
    }
    ctx.globalAlpha = 1;
  }

  const TIMELINE = {
    sleep: { lie: 1.3, sleepEnd: 4.4, wakeEnd: 5.6, end: 7.4 },
    rest: { lie: 0.9, sleepEnd: 1.9, wakeEnd: 2.7, end: 3.6 }
  };

  function frame(now) {
    if (!active) return;
    const t = (now - started) / 1000;
    const tl = TIMELINE[mode] || TIMELINE.sleep;
    const dawn = mode === 'sleep'
      ? clamp((t - (tl.sleepEnd - 0.9)) / 1.3, 0, 1)
      : clamp((t - (tl.sleepEnd - 0.5)) / 0.8, 0, 1);
    // фазы
    let ph;
    if (t < tl.lie) ph = 0;
    else if (t < tl.sleepEnd) ph = 1;
    else if (t < tl.wakeEnd) ph = 3;
    else ph = 4;
    if (ph !== phase) {
      phase = ph;
      if (ph === 0) setCaption(T(mode === 'rest' ? 'sleep.resting' : 'sleep.falling'));
      else if (ph === 1) setCaption(T(mode === 'rest' ? 'sleep.resting' : 'sleep.dreaming'));
      else if (ph === 3) {
        setCaption(T('sleep.waking'));
        if (!ringPlayed && window.GAME_AUDIO) { ringPlayed = true; window.GAME_AUDIO.sfx('ring'); }
      } else if (ph === 4) {
        if (!wakePlayed && window.GAME_AUDIO) { wakePlayed = true; window.GAME_AUDIO.sfx('ok'); }
        setCaption(T(mode === 'rest' ? 'sleep.restDone' : 'sleep.morning'));
      }
    }

    ctx.clearRect(0, 0, W, H);
    drawRoom(t, dawn);

    if (ph === 0) {
      // Элис стоит у кровати, садится и ложится
      const sit = clamp(t / 0.38, 0, 1);
      const lie = clamp(t / tl.lie, 0, 1);
      ctx.globalAlpha = sit;
      drawWaking(1.55 * (1 - lie), true);
      ctx.globalAlpha = 1;
      drawStanding(t, 1 - sit);
    } else if (ph === 1) {
      drawLying(t, false);
      drawZzz(t);
      if (mode === 'sleep' && t > tl.lie + 0.8) drawDream(t);
    } else if (ph === 3) {
      drawWaking(t - tl.sleepEnd);
      drawAlarmRing(t);
    } else {
      drawWaking(tl.wakeEnd - tl.sleepEnd + 0.6);
    }

    // лёгкая виньетка
    ctx.globalAlpha = 0.18;
    const g = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 250);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,.9)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;

    if (t >= tl.end) { finish(); return; }
    raf = requestAnimationFrame(frame);
  }

  if (skipBtn) skipBtn.addEventListener('click', skip);
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      e.stopImmediatePropagation();
      skip();
    }
  });
  if (window.UFA_I18N) {
    window.UFA_I18N.onChange(() => {
      if (!active) return;
      if (skipBtn) skipBtn.textContent = T('sleep.skip');
      if (phase === 0) setCaption(T(mode === 'rest' ? 'sleep.resting' : 'sleep.falling'));
      else if (phase === 1) setCaption(T(mode === 'rest' ? 'sleep.resting' : 'sleep.dreaming'));
      else if (phase === 3) setCaption(T('sleep.waking'));
      else if (phase === 4) setCaption(T(mode === 'rest' ? 'sleep.restDone' : 'sleep.morning'));
    });
  }

  window.GAME_SLEEP = { play: open, finish, get active() { return active; } };
})();
