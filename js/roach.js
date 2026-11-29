/* =========================================================
   ТАРАКАНЬИ БЕГА — анимированная гонка с болельщиками
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('roachScreen');
  if (!screen) return;
  const cv = document.getElementById('roachCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const kickerEl = document.getElementById('roachKicker');
  const titleEl = document.getElementById('roachTitle');
  const betEl = document.getElementById('roachBet');
  const commentEl = document.getElementById('roachComment');
  const nextBtn = document.getElementById('roachNext');
  const leaveBtn = document.getElementById('roachLeave');

  const W = 640, H = 360;
  const CD_STEP = 0.78, CD_TOTAL = CD_STEP * 3;
  const LANE_TOP = i => 124 + i * 54;
  const LANE_MID = i => LANE_TOP(i) + 24;
  const START_X = 100, FINISH_X = 584, TRACK_W = FINISH_X - START_X;

  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const P = (x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const ellipse = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  const shadeHex = (hex, k) => {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * (1 + k))));
    const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * (1 + k))));
    const b = Math.max(0, Math.min(255, Math.round((n & 255) * (1 + k))));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const ALICE = {
    skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', glasses: 'white', eyes: 'almond',
    lips: '#c85a6a', blush: '#e8a0a8', build: 'slim', coat: '#d97a2a', scarf: '#b85f1e',
    hatType: 'none', pants: '#c46a1e', noStar: true
  };
  const FAN_SKIN = ['#e8bb91', '#c98f5e', '#e0b08a', '#dda87e', '#b87a4e', '#f0c9a4'];
  const FAN_HAIR = ['#241a18', '#3b2a20', '#6a2a3a', '#1a1210', '#4a3324', '#2a2018'];
  const FAN_COAT = ['#d97a2a', '#8a8f96', '#b85f1e', '#5f6b78', '#c46a1e', '#7a6a58'];

  const STR = {
    ru: {
      kicker: 'ТЮРЬМА · БЕГА',
      title: 'Тараканьи бега',
      bet: 'Ставка: $50 · Приз: $150',
      next: 'Дальше',
      leave: 'Закрыть',
      names: ['Рыжий', 'Усатый', 'Чёрный'],
      countdown: ['На старт…', 'Внимание…', 'Пошли!'],
      lead: '{name} вырывается вперёд!',
      catch: '{name} догоняет!',
      neck: 'Борьба на финише!',
      win: '{name} побеждает!',
      cheer: 'Давай, {name}!',
      prize: '+$150',
      loss: '−$50',
      footer: 'UFA · COCKROACH DERBY',
      you: 'твоя ставка'
    },
    en: {
      kicker: 'PRISON · RACES',
      title: 'Cockroach races',
      bet: 'Bet: $50 · Prize: $150',
      next: 'Next',
      leave: 'Close',
      names: ['Ginger', 'Whiskers', 'Black'],
      countdown: ['On your marks…', 'Get set…', 'Go!'],
      lead: '{name} takes the lead!',
      catch: '{name} is catching up!',
      neck: 'Neck and neck!',
      win: '{name} wins!',
      cheer: 'Go, {name}!',
      prize: '+$150',
      loss: '−$50',
      footer: 'UFA · COCKROACH DERBY',
      you: 'your bet'
    }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];
  const S = (k, v) => {
    let s = L()[k] || k;
    if (v) for (const key in v) s = s.replace(new RegExp('\\{' + key + '\\}', 'g'), v[key]);
    return s;
  };

  let active = false, phase = 'idle', cb = null, choice = 0, winner = 0;
  let raf = 0, lastNow = 0, cdAt = 0, raceAt = 0, raceElapsed = 0;
  let racers = [], speeds = [], wobble = [], parts = [], commentT = 0, cdIndex = -1;
  let dustT = 0;

  // детерминированные крапинки земли, чтобы фон не мерцал
  const speckles = [];
  (function seed() {
    let s = 20260929;
    const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
    for (let i = 0; i < 260; i++) speckles.push({ x: 6 + rnd() * (W - 12), y: 120 + rnd() * 168, w: rnd() < 0.7 ? 1 : 2, a: 0.05 + rnd() * 0.12 });
  })();

  function open(pick, onDone) {
    choice = clamp(Number(pick) || 0, 0, 2) | 0;
    cb = onDone || null;
    active = true; phase = 'countdown'; winner = Math.floor(Math.random() * 3);
    cdAt = performance.now(); raceAt = 0; raceElapsed = 0; cdIndex = -1;
    parts = []; dustT = 0; commentT = 0;
    speeds = [0, 1, 2].map(() => 0.225 + Math.random() * 0.02);
    speeds[winner] += 0.022;
    wobble = [0, 1, 2].map(() => Math.random() * 6.28);
    racers = [0, 1, 2].map(i => ({
      progress: 0,
      shell: ['#e0812c', '#b0925e', '#5c5c62'][i],
      body: ['#c86a2a', '#8a6a3a', '#3f3f46'][i]
    }));
    screen.hidden = false;
    kickerEl.textContent = S('kicker');
    titleEl.textContent = S('title');
    betEl.textContent = S('bet');
    commentEl.textContent = S('countdown')[0];
    nextBtn.textContent = S('next');
    nextBtn.hidden = true;
    leaveBtn.textContent = S('leave');
    leaveBtn.disabled = true;
    if (raf) cancelAnimationFrame(raf);
    lastNow = 0;
    raf = requestAnimationFrame(loop);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ring');
  }

  function close() {
    if (!active) return;
    active = false; phase = 'idle';
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    screen.hidden = true;
    const f = cb; cb = null;
    if (f) f(winner);
  }
  function abort() {
    active = false; phase = 'idle';
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    screen.hidden = true; cb = null;
  }

  function loop(now) {
    if (!active) return;
    const dt = clamp(lastNow ? (now - lastNow) / 1000 : 0.016, 0.001, 0.1);
    lastNow = now;

    if (phase === 'countdown') {
      const sec = (now - cdAt) / 1000;
      const idx = clamp(Math.floor(sec / CD_STEP), 0, 2);
      if (idx !== cdIndex) {
        cdIndex = idx;
        commentEl.textContent = S('countdown')[idx];
        if (idx === 2 && window.GAME_AUDIO) window.GAME_AUDIO.sfx('click');
      }
      if (sec >= CD_TOTAL) { phase = 'race'; raceAt = now; raceElapsed = 0; }
    }

    if (phase === 'race' || phase === 'done') {
      raceElapsed = Math.max(0, (now - raceAt) / 1000);
      if (phase === 'race') step(dt);
    }

    if (phase === 'race') {
      dustT -= dt;
      if (dustT <= 0) {
        dustT = 0.05;
        for (let i = 0; i < 3; i++) {
          const x = START_X + racers[i].progress * TRACK_W;
          if (racers[i].progress > 0.02) {
            parts.push({ x: x - 14, y: LANE_MID(i) + 8, vx: -25 - Math.random() * 30, vy: -6 - Math.random() * 14, g: 40, life: 0.4, max: 0.4, col: '#7d6a50', size: 2, kind: 'dust' });
          }
        }
      }
    }

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
      if (p.life <= 0) parts.splice(i, 1);
    }

    draw(now);
    raf = requestAnimationFrame(loop);
  }

  function step(dt) {
    for (let i = 0; i < 3; i++) {
      // прогресс считаем и от времени, и от кадров — гонка не «зависает» при троттлинге
      const byTime = raceElapsed * speeds[i] + Math.sin(raceElapsed * 2.4 + wobble[i]) * 0.012;
      const r = racers[i];
      r.progress = Math.max(r.progress, Math.min(1, byTime));
      r.progress = Math.min(r.progress, 1);
      if (i !== winner && racers[winner].progress > 0.72) r.progress = Math.min(r.progress, 0.9);
    }
    const lead = leader();
    commentT -= dt;
    if (commentT <= 0) {
      commentT = 1.15;
      const nm = S('names')[leader()];
      if (racers[winner].progress > 0.86) commentEl.textContent = S('neck');
      else if (lead === choice) commentEl.textContent = S('cheer', { name: nm });
      else if (lead !== winner) commentEl.textContent = S('catch', { name: nm });
      else commentEl.textContent = S('lead', { name: nm });
    }
    if (racers[winner].progress >= 1) finish();
  }

  function finish() {
    phase = 'done';
    racers[winner].progress = 1;
    for (let i = 0; i < 3; i++) if (i !== winner) racers[i].progress = Math.min(racers[i].progress, 0.93);
    commentEl.textContent = S('win', { name: S('names')[winner] });
    nextBtn.hidden = false;
    leaveBtn.disabled = false;
    const cols = ['#ffd98a', '#e0812c', '#9fe0a8', '#9fd8ff', '#e88aa8', '#f4efe2'];
    for (let i = 0; i < 70; i++) {
      parts.push({
        x: 180 + Math.random() * 300, y: 30 + Math.random() * 70,
        vx: (Math.random() - 0.5) * 120, vy: -40 + Math.random() * 80,
        g: 120, life: 1.4 + Math.random() * 1.4, max: 2.8,
        col: cols[(Math.random() * cols.length) | 0], size: Math.random() < 0.5 ? 2 : 3, kind: 'confetti'
      });
    }
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
  }

  function leader() {
    let idx = 0;
    for (let i = 1; i < 3; i++) if (racers[i].progress > racers[idx].progress) idx = i;
    return idx;
  }

  function drawFan(x, footY, i, t, mood, cheer) {
    const s = 1.22;
    const jump = cheer ? Math.abs(Math.sin(t * 6 + i * 1.1)) * 5 : 0;
    c.save();
    c.translate(x, footY);
    c.scale(s, s);
    ellipse(0, 0, 7, 2, 'rgba(0,0,0,.3)');
    c.translate(0, -jump);
    const skin = FAN_SKIN[i % FAN_SKIN.length];
    const hair = FAN_HAIR[i % FAN_HAIR.length];
    const coat = FAN_COAT[i % FAN_COAT.length];
    // ноги
    R(-4, -8, 3, 8, '#2a3442');
    R(1, -8, 3, 8, '#2a3442');
    // туловище
    R(-7, -22, 14, 15, coat);
    R(-7, -22, 3, 15, shadeHex(coat, -0.22));
    // голова
    ellipse(0, -27, 5, 5, skin);
    R(-5, -32, 10, 3, hair);
    R(-6, -30, 1, 4, hair);
    R(5, -30, 1, 4, hair);
    // лицо
    if (mood === 'sad') {
      R(-2, -27, 1, 1, '#3a2418');
      R(2, -27, 1, 1, '#3a2418');
      R(-1, -24, 3, 1, '#7a3a32');
      // слёзы
      R(-3, -25, 1, 3, '#9fd8ff');
      R(3, -24, 1, 2, '#9fd8ff');
    } else {
      R(-2, -28, 1, 1, '#3a2418');
      R(2, -28, 1, 1, '#3a2418');
      if (mood === 'happy') R(-1, -24, 3, 1, '#7a3a32'); else R(-1, -25, 2, 1, '#7a3a32');
    }
    // руки
    c.lineWidth = 2.4;
    c.strokeStyle = skin;
    c.lineCap = 'round';
    if (mood === 'sad') {
      c.beginPath(); c.moveTo(-6, -20); c.lineTo(-8, -10); c.stroke();
      c.beginPath(); c.moveTo(6, -20); c.lineTo(8, -10); c.stroke();
    } else if (cheer) {
      const up = 8 + Math.sin(t * 9 + i) * 2.5;
      const clap = Math.sin(t * 10 + i) > 0;
      const lx = clap ? -1 : -10, rx = clap ? 1 : 10;
      c.beginPath(); c.moveTo(-6, -20); c.lineTo(lx, -20 - up); c.stroke();
      c.beginPath(); c.moveTo(6, -20); c.lineTo(rx, -20 - up); c.stroke();
      if (clap) R(-1, -21 - up, 3, 2, '#ffe8b0');
    } else {
      const sway = Math.sin(t * 3 + i) * 1.5;
      c.beginPath(); c.moveTo(-6, -20); c.lineTo(-9, -12 + sway); c.stroke();
      c.beginPath(); c.moveTo(6, -20); c.lineTo(9, -12 - sway); c.stroke();
    }
    c.restore();
  }

  function drawSilhouette(x, y, i, t, cheer) {
    const jump = cheer ? Math.abs(Math.sin(t * 5 + i * 1.7)) * 3 : 0;
    const yy = y - jump;
    ellipse(x, yy - 13, 5, 5, '#15120e');
    R(x - 8, yy - 10, 16, 12, '#15120e');
    if (cheer) {
      R(x - 11, yy - 17, 3, 8, '#15120e');
      R(x + 8, yy - 17, 3, 8, '#15120e');
    }
  }

  function drawRoach(x, y, shell, body, anim, chosen, done) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(2.15, 2.15);
    const bob = done ? 0 : Math.sin(anim * 1.1) * 0.7;
    ellipse(0, 7, 10, 2.2, 'rgba(0,0,0,.32)');
    // лапы — трипод
    c.strokeStyle = '#241708';
    c.lineWidth = 1.35;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      for (let side = -1; side <= 1; side += 2) {
        const ph = anim + i * 2.1 + (side > 0 ? Math.PI : 0);
        const sw = Math.sin(ph) * 2.1;
        const bx = -6 + i * 4.4;
        c.beginPath();
        c.moveTo(bx, bob);
        c.lineTo(bx - 2 + sw * 0.25, side * (5 + sw * 0.35));
        c.lineTo(bx - 5.5 + sw, side * (8.5 + sw * 0.55));
        c.stroke();
      }
    }
    // усики
    const ant = Math.sin(anim * 1.7) * 1.6;
    c.lineWidth = 1;
    c.strokeStyle = '#2a1a0e';
    c.beginPath(); c.moveTo(8, bob - 1); c.quadraticCurveTo(13, -5 + ant, 17, -9 + ant); c.stroke();
    c.beginPath(); c.moveTo(8, bob + 1); c.quadraticCurveTo(13, 5 - ant, 17, 9 - ant); c.stroke();
    // брюшко
    ellipse(-3, bob, 8.5, 5, shell);
    ellipse(-4, bob - 1, 6.4, 3.1, body);
    for (let i = 0; i < 3; i++) R(-8 + i * 3.6, bob - 4, 1, 8, 'rgba(0,0,0,.16)');
    // грудь и голова
    ellipse(3.5, bob, 4, 3.2, shell);
    ellipse(7.5, bob, 2.8, 2.8, '#33210f');
    P(8, bob - 1, '#ffe8b0');
    P(8, bob + 1, '#ffe8b0');
    // блик крыльев
    c.globalAlpha = 0.22;
    ellipse(-3, bob - 2, 5.5, 1.8, '#fff3dc');
    c.globalAlpha = 1;
    if (chosen) {
      c.fillStyle = '#ffd98a';
      c.font = '700 9px "Golos Text", sans-serif';
      c.textAlign = 'center';
      c.fillText('★', 0, -9);
      c.textAlign = 'left';
    }
    c.restore();
  }

  function draw(now) {
    const t = now / 1000;
    const sadAlice = phase === 'done' && winner !== choice;
    const happyAlice = phase === 'done' && winner === choice;
    const cheering = phase === 'race' || happyAlice;

    // фон
    R(0, 0, W, H, '#100e0b');
    // кирпичная стена
    for (let row = 0; row < 6; row++) {
      const y = row * 16;
      R(0, y, W, 15, row % 2 ? '#241f19' : '#272119');
      R(0, y + 15, W, 1, '#141110');
      for (let bx = (row % 2 ? 0 : 24); bx < W; bx += 48) R(bx, y, 1, 15, '#141110');
    }
    // плакат на стене
    R(266, 8, 108, 40, '#2f2318');
    R(269, 11, 102, 34, '#3a2c1c');
    c.fillStyle = '#8a7a62';
    c.font = '700 11px "Pixelify Sans", "Golos Text", sans-serif';
    c.textAlign = 'center';
    c.fillText('UFA DERBY', 320, 27);
    c.font = '700 7px "Golos Text", sans-serif';
    c.fillStyle = '#6a5a44';
    c.fillText('NO REFUNDS', 320, 39);
    c.textAlign = 'left';

    // лампа над дорожкой
    R(317, 48, 6, 3, '#3a3028');
    c.fillStyle = '#4a3a28';
    c.beginPath(); c.moveTo(304, 60); c.lineTo(336, 60); c.lineTo(330, 51); c.lineTo(310, 51); c.closePath(); c.fill();
    R(299, 60, 42, 4, '#2a2018');
    c.globalAlpha = 0.11 + 0.02 * Math.sin(t * 2);
    c.fillStyle = '#ffe6b0';
    c.beginPath(); c.moveTo(310, 64); c.lineTo(330, 64); c.lineTo(378, 118); c.lineTo(262, 118); c.closePath(); c.fill();
    c.globalAlpha = 1;
    ellipse(320, 62, 7, 3, '#ffe8b0');

    // трибуна
    R(0, 84, W, 12, '#2e2519');
    R(0, 84, W, 1, '#4a3a28');

    // дальний ряд болельщиков
    for (let i = 0; i < 9; i++) drawSilhouette(84 + i * 62, 84, i, t, cheering);

    // болельщики за ограждением
    for (let i = 0; i < 6; i++) {
      drawFan(108 + i * 88, 88, i, t, sadAlice ? 'sad' : happyAlice ? 'happy' : 'neutral', cheering);
    }

    // ограждение
    R(0, 94, W, 2, '#7a5e3c');
    R(0, 100, W, 2, '#5a452c');
    for (let x = 20; x < W; x += 64) R(x, 94, 3, 8, '#4a3a28');

    // Алиса у дорожки
    const aJump = happyAlice ? Math.abs(Math.sin(t * 6)) * 5 : 0;
    const aFeet = 108 - aJump;
    if (window.GAME_ART) {
      window.GAME_ART.drawPerson(c, 56, aFeet, ALICE, 'right', Math.floor(t * 5) % 2, 1.55, {
        punch: cheering ? Math.max(0, Math.sin(t * 7)) : 0,
        expression: sadAlice ? 'sad' : happyAlice ? 'happy' : 'neutral'
      });
    }
    if (sadAlice) {
      R(50, aFeet - 47, 1, 3, '#9fd8ff');
      R(55, aFeet - 46, 1, 2, '#9fd8ff');
    } else if (happyAlice) {
      const clap = Math.sin(t * 10) * 3;
      R(46 + clap, aFeet - 40, 2, 2, '#f0cfb2');
      R(56 - clap, aFeet - 40, 2, 2, '#f0cfb2');
    }

    // пол дорожки
    R(0, 114, W, 182, '#191510');
    R(0, 114, W, 2, '#2b231a');
    for (const s of speckles) {
      c.globalAlpha = s.a;
      R(s.x, s.y, s.w, 1, '#c8b48a');
    }
    c.globalAlpha = 1;

    // дорожки
    for (let i = 0; i < 3; i++) {
      const top = LANE_TOP(i);
      R(6, top, W - 24, 44, i % 2 ? '#302a21' : '#2a251d');
      R(6, top, W - 24, 1, '#4a3d2e');
      R(6, top + 43, W - 24, 1, '#0f0c09');
      // солома и камешки на земле
      for (let sIdx = 0; sIdx < 14; sIdx++) {
        const sx = START_X + ((i * 97 + sIdx * 53) % (TRACK_W - 20));
        const sy = top + 8 + ((sIdx * 13 + i * 7) % 28);
        R(sx, sy, 4, 1, sIdx % 3 ? 'rgba(180,156,110,.10)' : 'rgba(220,200,150,.08)');
        if (sIdx % 4 === 0) R(sx + 2, sy + 3, 2, 1, 'rgba(180,156,110,.07)');
      }
      if (i === choice) {
        c.globalAlpha = 0.13 + 0.05 * Math.sin(t * 5);
        R(6, top, W - 24, 44, '#ffd98a');
        c.globalAlpha = 1;
        R(6, top, 2, 44, '#ffd98a');
      }
      // подпись дорожки
      c.fillStyle = i === choice ? '#ffd98a' : '#9a8a70';
      c.font = '700 10px "Golos Text", sans-serif';
      c.fillText(S('names')[i], 12, top + 16);
      // цветной маркер
      R(12, top + 24, 16, 4, ['#e0812c', '#b0925e', '#5c5c62'][i]);
      R(12, top + 24, 16, 1, 'rgba(255,255,255,.25)');
      if (i === choice) {
        c.fillStyle = '#ffd98a';
        c.font = '700 7px "Golos Text", sans-serif';
        c.fillText('★', 12, top + 38);
      }
    }

    // стартовая линия-шлагбаум
    for (let yy = LANE_TOP(0); yy < LANE_TOP(2) + 44; yy += 8) {
      R(93, yy, 5, 8, (yy / 8) % 2 ? '#d8c24e' : '#2a2318');
    }
    // финишная клетка
    for (let i = 0; i < 3; i++) {
      const top = LANE_TOP(i);
      for (let r = 0; r < 4; r++) {
        for (let q = 0; q < 2; q++) {
          R(FINISH_X - 6 + q * 7, top + r * 11, 7, 11, (r + q) % 2 ? '#e8e2d2' : '#c8443b');
        }
      }
    }
    // флаг
    R(604, 112, 3, 186, '#5a452c');
    c.fillStyle = '#c8443b';
    c.beginPath(); c.moveTo(607, 114); c.lineTo(634, 120 + Math.sin(t * 6) * 2); c.lineTo(607, 128); c.closePath(); c.fill();
    c.fillStyle = '#e8e2d2';
    c.beginPath(); c.moveTo(607, 128); c.lineTo(634, 132 + Math.sin(t * 6 + 1) * 2); c.lineTo(607, 136); c.closePath(); c.fill();

    // пыль
    for (const p of parts) {
      if (p.kind !== 'dust') continue;
      c.globalAlpha = clamp(p.life / p.max, 0, 1) * 0.7;
      R(p.x, p.y, p.size, p.size, p.col);
    }
    c.globalAlpha = 1;

    // тараканы
    for (let i = 0; i < 3; i++) {
      const r = racers[i];
      const x = START_X + r.progress * TRACK_W;
      const y = LANE_MID(i) + 4;
      const anim = r.progress * 26 + t * 11 + i * 2.5;
      drawRoach(x, y, r.shell, r.body, anim, i === choice, phase === 'done' && i === winner);
    }

    // отсчёт
    if (phase === 'countdown') {
      const idx = clamp(Math.floor((now - cdAt) / 1000 / CD_STEP), 0, 2);
      c.textAlign = 'center';
      c.font = '700 30px "Pixelify Sans", "Golos Text", sans-serif';
      c.fillStyle = 'rgba(0,0,0,.55)';
      c.fillText(S('countdown')[idx], 323, 213);
      c.fillStyle = idx === 2 ? '#9fe0a8' : '#ffe8b0';
      c.fillText(S('countdown')[idx], 320, 210);
      c.textAlign = 'left';
    }

    // баннер победителя
    if (phase === 'done') {
      const win = winner === choice;
      R(168, 132, 304, 58, 'rgba(22,18,13,.95)');
      R(168, 132, 304, 2, win ? '#9fe0a8' : '#c8443b');
      R(168, 188, 304, 2, '#3a2f22');
      c.textAlign = 'center';
      c.font = '700 17px "Pixelify Sans", "Golos Text", sans-serif';
      c.fillStyle = win ? '#9fe0a8' : '#ffb0a0';
      c.fillText(S('win', { name: S('names')[winner] }), 320, 157);
      c.font = '700 12px "Golos Text", sans-serif';
      c.fillStyle = win ? '#ffd98a' : '#e88a7a';
      c.fillText(win ? S('prize') : S('loss'), 320, 177);
      c.textAlign = 'left';
    }

    // конфетти
    for (const p of parts) {
      if (p.kind === 'dust') continue;
      c.globalAlpha = clamp(p.life / 0.6, 0, 1);
      R(p.x, p.y, p.size, p.size + 1, p.col);
    }
    c.globalAlpha = 1;

    // подпись
    R(0, 296, W, 64, '#14110d');
    R(0, 296, W, 1, '#2e2519');
    c.textAlign = 'center';
    c.font = '700 10px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(255,232,176,.55)';
    c.fillText(S('footer'), 320, 332);
    c.textAlign = 'left';
    for (let i = 0; i < 6; i++) {
      R(286 + i * 11, 340, 5, 5, i % 2 ? '#c8443b' : '#3a2f22');
    }
  }

  nextBtn.addEventListener('click', close);
  leaveBtn.addEventListener('click', () => { if (phase === 'done') close(); });
  window.addEventListener('keydown', e => {
    if (!active) return;
    if ((e.code === 'Enter' || e.code === 'Space') && phase === 'done') { e.preventDefault(); close(); }
  });
  if (window.UFA_I18N) window.UFA_I18N.onChange(() => {
    if (!active) return;
    kickerEl.textContent = S('kicker');
    titleEl.textContent = S('title');
    betEl.textContent = S('bet');
    nextBtn.textContent = S('next');
    leaveBtn.textContent = S('leave');
    if (phase === 'countdown') commentEl.textContent = S('countdown')[clamp(Math.floor((performance.now() - cdAt) / 1000 / CD_STEP), 0, 2)];
    else if (phase === 'done') commentEl.textContent = S('win', { name: S('names')[winner] });
  });

  window.GAME_ROACH = { open, abort, get active() { return active; }, get winner() { return winner; } };
})();
