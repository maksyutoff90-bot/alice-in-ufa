/* =========================================================
   АРКАДНЫЕ МИНИ-ИГРЫ В КАЖДОМ ГОРОДЕ
   ========================================================= */
(function () {
  'use strict';

  const W = 320, H = 180;
  const canvas = document.getElementById('arcadeCanvas');
  const ctx = canvas.getContext('2d');
  const screen = document.getElementById('arcadeScreen');
  const cityEl = document.getElementById('arcadeCity');
  const titleEl = document.getElementById('arcadeTitle');
  const howEl = document.getElementById('arcadeHow');
  const controlsEl = document.getElementById('arcadeControls');
  const playBtn = document.getElementById('arcadePlay');
  const startPanel = document.getElementById('arcadeStartPanel');
  const resultPanel = document.getElementById('arcadeResultPanel');
  const resultTitle = document.getElementById('arcadeResultTitle');
  const scoreLine = document.getElementById('arcadeScoreLine');
  const bestLine = document.getElementById('arcadeBestLine');
  const retryBtn = document.getElementById('arcadeRetry');
  const doneBtn = document.getElementById('arcadeDone');
  const exitBtn = document.getElementById('arcadeExit');
  const scoreTop = document.getElementById('arcadeScoreTop');
  const livesTop = document.getElementById('arcadeLivesTop');
  const goalTop = document.getElementById('arcadeGoalTop');

  const GAMES = {
    moscow: { kind: 'runner', variant: 'metro' },
    nsk: { kind: 'runner', variant: 'bridge' },
    spb: { kind: 'bridge' },
    kazan: { kind: 'catcher', variant: 'kazan', good: 'pie', bad: 'boot' },
    ekb: { kind: 'catcher', variant: 'ekb', good: 'gem', bad: 'rock' },
    vlad: { kind: 'catcher', variant: 'vlad', good: 'crab', bad: 'jelly' },
    murmansk: { kind: 'catcher', variant: 'murmansk', good: 'star', bad: 'cloud' },
    sochi: { kind: 'slalom' }
  };

  const ALICE = {
    skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', glasses: 'white', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8',
    coat: '#d9a64f', scarf: '#c8443b', hatType: 'none',
    pants: '#2f3d4d', pin: 'heart', noStar: true
  };

  let active = false;
  let city = null;
  let cfg = null;
  let api = null;
  let mode = 'ready';
  let raf = 0;
  let last = 0;
  let S = null;
  let best = 0;
  let reported = false;
  const keys = { left: false, right: false, down: false };
  const downBtn = document.querySelector('[data-arcade="down"]');
  const actionBtn = document.querySelector('[data-arcade="action"]');
  let actionQueued = false;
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
  function text(str, x, y, size, color, align) {
    ctx.fillStyle = color || '#f4ead6';
    ctx.font = 'bold ' + (size || 8) + 'px "Pixelify Sans", sans-serif';
    ctx.textAlign = align || 'center';
    ctx.fillText(str, x, y);
  }

  function setHud(score, goal) {
    scoreTop.textContent = String(score);
    goalTop.textContent = goal;
    const lives = S ? Math.max(0, S.lives) : 3;
    livesTop.textContent = '♥'.repeat(lives) + '·'.repeat(Math.max(0, 3 - lives));
    livesTop.style.color = lives <= 1 ? '#e88a7d' : '#f3d79e';
  }

  function resetPanels() {
    startPanel.hidden = true;
    resultPanel.hidden = true;
  }

  function open(cityData, options) {
    active = true;
    city = cityData;
    cfg = GAMES[city.id] || GAMES.moscow;
    api = options || {};
    best = api.best || 0;
    reported = false;
    mode = 'ready';
    cityEl.textContent = city.name;
    titleEl.textContent = T('arcade.' + city.id + '.title');
    howEl.textContent = T('arcade.' + city.id + '.how');
    const ctlKey = cfg.kind === 'bridge' ? 'arcade.controls.bridge'
      : cfg.kind === 'slalom' ? 'arcade.controls.slalom'
      : cfg.kind === 'runner' ? 'arcade.controls.runner'
      : 'arcade.controls.catcher';
    controlsEl.textContent = T(ctlKey) + ' · ' + T('arcade.touchHint');
    resultPanel.hidden = true;
    startPanel.hidden = false;
    downBtn.hidden = cfg.kind !== 'runner';
    actionBtn.hidden = cfg.kind === 'catcher' || cfg.kind === 'slalom';
    playBtn.firstChild ? (playBtn.firstChild.textContent = T('arcade.start')) : (playBtn.textContent = T('arcade.start'));
    retryBtn.textContent = T('arcade.again');
    doneBtn.textContent = T('arcade.exit');
    S = null;
    setHud(0, '—');
    drawIdle(performance.now() / 1000);
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function close() {
    active = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    S = null;
    keys.left = keys.right = keys.down = false;
    actionQueued = false;
  }

  function loop(now) {
    if (!active) return;
    const t = now / 1000;
    const dt = Math.min(0.045, last ? t - last : 0.016);
    last = t;
    if (mode === 'playing' && S) {
      update(dt);
      render(t);
    } else if (mode === 'ready') {
      drawIdle(t);
    } else if (mode === 'result') {
      render(t);
    }
    raf = requestAnimationFrame(loop);
  }

  /* ------------------------------ input ------------------------------ */
  function startGame() {
    if (!active || !cfg) return;
    resetPanels();
    mode = 'playing';
    last = 0;
    actionQueued = false;
    keys.left = keys.right = keys.down = false;
    S = null;
    if (cfg.kind === 'runner') initRunner();
    else if (cfg.kind === 'catcher') initCatcher();
    else if (cfg.kind === 'bridge') initBridge();
    else if (cfg.kind === 'slalom') initSlalom();
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
  }

  function finish(win) {
    if (!S) return;
    mode = 'result';
    const score = Math.floor(S.score);
    const isBest = score > best;
    if (isBest) best = score;
    resultTitle.textContent = win ? T('arcade.win') : T('arcade.lose');
    resultTitle.className = 'result-title ' + (win ? 'win' : 'lose');
    scoreLine.textContent = T('arcade.scoreLine', { n: score });
    bestLine.textContent = isBest ? T('arcade.newBest') : T('arcade.bestLine', { n: best });
    resultPanel.hidden = false;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(win ? 'level' : 'err');
    if (!reported && api && api.onFinish) {
      reported = true;
      api.onFinish({ win: win, score: score, best: best });
    }
  }

  playBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', startGame);
  doneBtn.addEventListener('click', () => { if (api && api.onExit) api.onExit(); });
  exitBtn.addEventListener('click', () => { if (api && api.onExit) api.onExit(); });

  window.addEventListener('keydown', (e) => {
    if (!active) return;
    const k = e.key;
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(code)) e.preventDefault();
    if (mode === 'ready' && (code === 'Space' || code === 'Enter' || k === 'Enter')) { startGame(); return; }
    if (mode === 'result' && (code === 'Space' || code === 'Enter')) { startGame(); return; }
    if (mode !== 'playing') return;
    if (code === 'ArrowLeft' || code === 'KeyA' || k === 'a' || k === 'ф') keys.left = true;
    if (code === 'ArrowRight' || code === 'KeyD' || k === 'd' || k === 'в') keys.right = true;
    if (code === 'ArrowDown' || code === 'KeyS' || k === 's' || k === 'ы') {
      e.preventDefault();
      keys.down = true;
    }
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || k === ' ' || k === 'w' || k === 'ц') {
      actionQueued = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (!active) return;
    const code = e.code; const k = e.key;
    if (code === 'ArrowLeft' || code === 'KeyA' || k === 'a' || k === 'ф') keys.left = false;
    if (code === 'ArrowRight' || code === 'KeyD' || k === 'd' || k === 'в') keys.right = false;
    if (code === 'ArrowDown' || code === 'KeyS' || k === 's' || k === 'ы') keys.down = false;
  });

  function bindTouchButton(btn) {
    const a = btn.getAttribute('data-arcade');
    const on = (e) => {
      e.preventDefault();
      if (a === 'left') keys.left = true;
      else if (a === 'right') keys.right = true;
      else if (a === 'down') keys.down = true;
      else actionQueued = true;
      btn.classList.add('pressed');
    };
    const off = (e) => {
      if (e) e.preventDefault();
      if (a === 'left') keys.left = false;
      else if (a === 'right') keys.right = false;
      else if (a === 'down') keys.down = false;
      btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointercancel', off);
    btn.addEventListener('pointerleave', off);
  }
  document.querySelectorAll('[data-arcade]').forEach(bindTouchButton);

  /* ------------------------------ runner ------------------------------ */
  const GROUND = 148;

  const RUNNER_TYPES = {
    turnstile: { w: 16, h: 13 },
    suitcase: { w: 14, h: 12 },
    matryoshka: { w: 12, h: 19 },
    samovar: { w: 14, h: 19 },
    bear: { w: 24, h: 19 },
    babushka: { w: 14, h: 18 },
    syringe: { w: 20, h: 12, flying: true },
    balalaika: { w: 16, h: 12, flying: true }
  };

  function initRunner() {
    S = {
      kind: 'runner', x: 55, y: GROUND, vy: 0, onGround: true, ducking: false,
      speed: 84, dist: 0, score: 0, lives: 3, obstacles: [], spawn: 0.9,
      t: 0, goal: 700, invuln: 0, variant: cfg.variant, hitFlash: 0
    };
    setHud(0, '0 / 700');
  }

  function updateRunner(dt) {
    S.t += dt;
    S.speed = 84 + Math.min(88, S.dist * 0.07);
    S.dist += S.speed * dt;
    S.score = Math.floor(S.dist);
    S.invuln = Math.max(0, S.invuln - dt);
    S.hitFlash = Math.max(0, S.hitFlash - dt);
    S.ducking = !!keys.down && S.onGround;
    if (actionQueued) {
      actionQueued = false;
      if (S.onGround && !keys.down) {
        S.vy = -146;
        S.onGround = false;
        if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
      }
    }
    S.vy += 440 * dt;
    S.y += S.vy * dt;
    if (S.y >= GROUND) { S.y = GROUND; S.vy = 0; S.onGround = true; }

    S.spawn -= dt;
    if (S.spawn <= 0) {
      S.spawn = Math.max(0.58, 1.08 - S.dist * 0.00055) + Math.random() * 0.32;
      const names = Object.keys(RUNNER_TYPES);
      const type = names[Math.floor(Math.random() * names.length)];
      const def = RUNNER_TYPES[type];
      S.obstacles.push({
        x: 330, w: def.w, h: def.h, type,
        flying: !!def.flying, phase: Math.random() * Math.PI * 2
      });
    }
    for (const o of S.obstacles) o.x -= S.speed * dt;
    S.obstacles = S.obstacles.filter(o => o.x > -40);

    const px1 = S.x - 7, px2 = S.x + 7;
    const py1 = S.y - (S.ducking ? 11 : 22), py2 = S.y;
    for (const o of S.obstacles) {
      const oy1 = o.flying ? GROUND - 37 : GROUND - o.h;
      const oy2 = o.flying ? GROUND - 19 : GROUND;
      const hit = px2 > o.x && px1 < o.x + o.w && py2 > oy1 && py1 < oy2;
      if (hit && S.invuln <= 0) {
        S.lives--;
        S.invuln = 1.2;
        S.hitFlash = 0.3;
        if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
        o.x = -60;
        if (S.lives <= 0) { finish(false); return; }
      }
    }
    setHud(S.score, Math.min(700, Math.floor(S.dist)) + ' / 700');
    if (S.dist >= S.goal) { finish(true); return; }
  }

  function renderRunner(t) {
    if (S.variant === 'metro') drawMetroBg(t, S.dist);
    else drawBridgeBg(t, S.dist);
    if (S.variant === 'metro') {
      R(0, GROUND, W, H - GROUND, '#2a2f36');
      R(0, GROUND, W, 2, '#6b7681');
      for (let i = 0; i < 22; i++) R((i * 38 - S.dist * 1.6) % 440 - 40, GROUND + 9, 24, 2, '#1b2026');
      R(0, GROUND + 20, W, 1, '#1b2026');
      for (let i = 0; i < 10; i++) R((i * 80 - S.dist * 1.2) % 400 - 40, GROUND + 4, 2, 14, '#4a5560');
    } else {
      R(0, GROUND, W, 7, '#274d66');
      R(0, GROUND, W, 5, '#b8a171');
      R(0, GROUND + 5, W, 2, '#8a7350');
      for (let i = 0; i < 8; i++) R((i * 55 - S.dist * 0.8) % 440 - 60, GROUND + 9, 30, 1, 'rgba(127,192,217,.45)');
    }
    for (const o of S.obstacles) drawRunnerObstacle(o, t);
    if (!(S.invuln > 0 && Math.floor(t * 14) % 2 === 0)) {
      const frame = Math.floor(t * 12) % 2;
      if (S.ducking) {
        ctx.save();
        ctx.translate(0, S.y);
        ctx.scale(1, 0.62);
        ctx.translate(0, -S.y);
        window.GAME_ART.drawPerson(ctx, S.x, S.y, ALICE, 'right', frame, 0.95, {});
        ctx.restore();
      } else {
        window.GAME_ART.drawPerson(ctx, S.x, S.y, ALICE, 'right', frame, 0.95, {});
      }
    }
    if (S.hitFlash > 0) { ctx.globalAlpha = 0.2; R(0, 0, W, H, '#c8443b'); ctx.globalAlpha = 1; }
  }

  function drawRunnerObstacle(o, t) {
    const y = GROUND;
    if (o.type === 'turnstile') {
      R(o.x, y - 13, 3, 13, '#8a939c');
      R(o.x + o.w - 3, y - 13, 3, 13, '#8a939c');
      R(o.x, y - 13, o.w, 2, '#c8443b');
      R(o.x + 2, y - 8, o.w - 4, 2, '#e8b45a');
      P(o.x + o.w - 2, y - 6, '#5b9b67');
    } else if (o.type === 'suitcase') {
      R(o.x, y - o.h, o.w, o.h, '#8a6242');
      R(o.x, y - o.h, o.w, 1, '#b08a5a');
      R(o.x + 2, y - o.h + 3, 1, o.h - 6, '#5e4128');
      R(o.x + o.w - 3, y - o.h + 3, 1, o.h - 6, '#5e4128');
      R(o.x + 4, y - o.h - 2, o.w - 8, 2, '#3a2a20');
    } else if (o.type === 'matryoshka') {
      ellipse(o.x + o.w / 2, y - 8, 6, 8, '#c8443b');
      ellipse(o.x + o.w / 2, y - 10, 4, 5, '#f4ead6');
      R(o.x + o.w / 2 - 4, y - 16, 8, 4, '#e8b45a');
      P(o.x + o.w / 2 - 2, y - 10, '#2a201a');
      P(o.x + o.w / 2 + 1, y - 10, '#2a201a');
      R(o.x + o.w / 2 - 2, y - 6, 4, 2, '#f3d79e');
    } else if (o.type === 'samovar') {
      R(o.x + 2, y - 14, o.w - 4, 12, '#e8b45a');
      R(o.x + 4, y - 17, o.w - 8, 4, '#d9a64f');
      R(o.x + o.w - 3, y - 12, 4, 3, '#c99a66');
      R(o.x, y - 10, 3, 3, '#c99a66');
      R(o.x + 4, y - 2, o.w - 8, 2, '#8a6242');
      P(o.x + 3, y - 15, '#fff3c4');
    } else if (o.type === 'bear') {
      // медведь на задних лапах
      ellipse(o.x + 12, y - 9, 11, 9, '#7b5236');
      ellipse(o.x + 12, y - 17, 7, 6, '#8a5f3f');
      ellipse(o.x + 7, y - 21, 3, 3, '#7b5236');
      ellipse(o.x + 17, y - 21, 3, 3, '#7b5236');
      ellipse(o.x + 12, y - 19, 3, 2, '#d9a64f');
      P(o.x + 9, y - 18, '#2a201a'); P(o.x + 15, y - 18, '#2a201a');
      R(o.x + 4, y - 3, 5, 3, '#5e4128');
      R(o.x + 16, y - 3, 5, 3, '#5e4128');
      P(o.x + 10, y - 13, '#c99a66');
      P(o.x + 14, y - 13, '#c99a66');
    } else if (o.type === 'babushka') {
      // бабушка с авоськой
      R(o.x + 3, y - 16, 8, 12, '#5b8f6a');
      R(o.x + 4, y - 22, 6, 6, '#eec39a');
      R(o.x + 2, y - 25, 10, 4, '#c8443b');
      R(o.x + 1, y - 21, 2, 4, '#c8443b');
      R(o.x + 11, y - 21, 2, 4, '#c8443b');
      R(o.x, y - 10, 3, 8, '#e8b45a');
      R(o.x + 1, y - 4, 3, 2, '#8a6242');
      R(o.x + 5, y - 3, 3, 3, '#3a2a20');
      R(o.x + 9, y - 3, 3, 3, '#3a2a20');
      P(o.x + 5, y - 20, '#2a201a'); P(o.x + 9, y - 20, '#2a201a');
    } else if (o.type === 'syringe') {
      const bob = Math.sin(t * 6 + o.phase) * 1.5;
      const yy = GROUND - 30 + bob;
      // крылья
      ctx.globalAlpha = 0.85;
      R(o.x + 3, yy - 5, 5, 1, '#dfe8ef');
      R(o.x + 2, yy - 4, 3, 1, '#dfe8ef');
      R(o.x + 12, yy - 5, 5, 1, '#dfe8ef');
      R(o.x + 15, yy - 4, 3, 1, '#dfe8ef');
      ctx.globalAlpha = 1;
      // корпус
      R(o.x, yy, 15, 5, '#e8eef2');
      R(o.x + 2, yy + 1, 9, 3, '#e05a63');
      R(o.x + 15, yy + 2, 5, 1, '#b8c4cc');
      R(o.x - 3, yy + 1, 3, 3, '#9fd0e8');
      R(o.x + 2, yy - 1, 4, 2, '#b8c4cc');
      // блик
      P(o.x + 4, yy + 1, '#fff8ea');
      // линии движения
      ctx.globalAlpha = 0.4;
      R(o.x - 10, yy + 2, 6, 1, '#9fd0e8');
      R(o.x - 14, yy + 4, 4, 1, '#9fd0e8');
      ctx.globalAlpha = 1;
    } else if (o.type === 'balalaika') {
      const bob = Math.sin(t * 5 + o.phase) * 2;
      const yy = GROUND - 30 + bob;
      ctx.fillStyle = '#c99a66';
      ctx.beginPath(); ctx.moveTo(o.x, yy - 5); ctx.lineTo(o.x + 12, yy + 7); ctx.lineTo(o.x - 2, yy + 9); ctx.closePath(); ctx.fill();
      R(o.x + 9, yy - 8, 3, 9, '#8a6242');
      R(o.x + 1, yy - 3, 8, 1, '#f4ead6');
      R(o.x + 1, yy, 8, 1, '#f4ead6');
      P(o.x + 10, yy - 7, '#e8b45a');
      // крылышки
      R(o.x - 6, yy - 2, 5, 1, '#dfe8ef');
      R(o.x + 13, yy - 2, 5, 1, '#dfe8ef');
    }
  }

  function drawMetroBg(t, dist) {
    R(0, 0, W, H, '#0d151d');
    // потолок и балки
    R(0, 0, W, 18, '#1a2530');
    R(0, 17, W, 2, '#2a3a48');
    for (let i = 0; i < 12; i++) {
      const x = ((i * 34 - dist * 0.18) % 408) - 44;
      R(x, 0, 4, 18, '#22303c');
    }
    // люстры
    for (let i = 0; i < 5; i++) {
      const x = ((i * 86 - dist * 0.32) % 430) - 60;
      R(x - 6, 18, 12, 2, '#3a2a20');
      R(x - 8, 20, 16, 1, '#e8b45a');
      for (let k = 0; k < 3; k++) P(x - 5 + k * 5, 21, '#ffe2a0');
      ctx.globalAlpha = 0.08;
      circle(x, 22, 16, '#ffe2a0');
      ctx.globalAlpha = 1;
    }
    // стены с арками
    for (let i = 0; i < 6; i++) {
      const x = ((i * 92 - dist * 0.42) % 550) - 50;
      R(x, 20, 54, 98, '#1a2835');
      R(x + 6, 26, 42, 84, '#253646');
      // мозаика
      for (let my = 32; my < 80; my += 8) {
        for (let mx = x + 12; mx < x + 46; mx += 8) {
          const c = ['#3d6c99', '#c8443b', '#e8b45a', '#5b9b67'][Math.floor((mx + my + i) / 8) % 4];
          R(mx, my, 5, 5, c);
        }
      }
      // колонны
      R(x + 42, 26, 6, 90, '#2f4354');
      R(x + 42, 26, 2, 90, '#3f5a70');
      R(x + 4, 26, 2, 90, '#3f5a70');
    }
    // вывеска станции
    const sx = ((0 - dist * 0.42) % 550 + 550) % 550 - 50;
    R(sx + 70, 24, 80, 13, '#0a1119');
    R(sx + 71, 25, 78, 11, '#2a1f3d');
    text(window.I18N && window.I18N.lang === 'en' ? 'MOSCOW' : 'МОСКВА', sx + 110, 34, 8, '#f4ead6');
    // поезд
    const tx = 420 - (dist * 0.25) % 620;
    R(tx, 88, 96, 28, '#2f5d8a');
    R(tx, 88, 96, 2, '#5b8fbf');
    R(tx, 100, 96, 8, '#f4ead6');
    R(tx + 6, 93, 14, 8, '#9fd0e8');
    R(tx + 28, 93, 14, 8, '#9fd0e8');
    R(tx + 50, 93, 14, 8, '#9fd0e8');
    R(tx + 72, 93, 14, 8, '#9fd0e8');
    R(tx + 2, 116, 4, 4, '#1b2026');
    R(tx + 88, 116, 4, 4, '#1b2026');
    // пассажиры у стены
    for (let i = 0; i < 4; i++) {
      const bx = ((i * 96 - dist * 0.5) % 480) - 60;
      ellipse(bx + 30, 116, 4, 5, '#1b2630');
      R(bx + 27, 120, 7, 12, '#1b2630');
    }
    // реклама
    for (let i = 0; i < 3; i++) {
      const px = ((i * 140 - dist * 0.55) % 480) - 50;
      R(px, 52, 26, 34, '#f4ead6');
      R(px + 3, 56, 20, 12, i % 2 ? '#c8443b' : '#3d6c99');
      R(px + 3, 71, 18, 2, '#8a7a60');
      R(px + 3, 75, 14, 2, '#8a7a60');
      R(px + 3, 79, 16, 2, '#8a7a60');
    }
  }

  function drawBridgeBg(t, dist) {
    R(0, 0, W, 130, '#081527');
    for (let i = 0; i < 34; i++) { const x = (i * 37 + 11) % W; const y = (i * 17) % 92; P(x, y, 'rgba(244,234,214,.55)'); }
    circle(272, 32, 13, '#ffe9b8');
    // город слева и справа
    for (let i = 0; i < 5; i++) {
      const bx = i * 34 - (dist * 0.1) % 34;
      R(bx, 88 - (i % 3) * 8, 28, 44, '#0f2032');
      for (let w = 0; w < 3; w++) R(bx + 5 + w * 7, 94 + (i % 2) * 4, 2, 3, '#ffd98a');
    }
    for (let i = 0; i < 5; i++) {
      const bx = 210 + i * 34 + (dist * 0.07) % 34;
      R(bx, 82 - (i % 4) * 7, 28, 50, '#102338');
      for (let w = 0; w < 3; w++) R(bx + 5 + w * 7, 90 + (i % 2) * 4, 2, 3, '#9fd0e8');
    }
    // вода
    R(0, 130, W, 50, '#163a52');
    for (let i = 0; i < 14; i++) R((i * 39 + t * 8) % W, 138 + (i % 4) * 7, 13, 1, 'rgba(127,192,217,.28)');
    for (let i = 0; i < 6; i++) R((i * 55 + 20) % W, 134, 2, 22, 'rgba(255,217,138,.12)');
    // кораблик
    const sx = (t * 14) % (W + 80) - 40;
    R(sx, 150, 24, 6, '#2a3f52');
    R(sx + 4, 144, 14, 6, '#3f5a70');
    P(sx + 22, 148, '#ffd98a');
    // мост
    R(0, 126, W, 4, '#b8a171');
    R(0, 126, W, 1, '#e8d8b8');
    R(18, 54, 4, 74, '#b25a49');
    R(298, 54, 4, 74, '#b25a49');
    R(14, 48, 12, 3, '#e8b45a');
    R(294, 48, 12, 3, '#e8b45a');
    ctx.strokeStyle = 'rgba(232,180,90,.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(22, 52); ctx.quadraticCurveTo(160, 88, 298, 52);
    ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const x = 26 + i * 30;
      R(x, 64 + Math.sin(i * 0.8) * 6, 1, 56, 'rgba(232,180,90,.18)');
    }
  }

  /* ------------------------------ catcher ------------------------------ */
  function initCatcher() {
    S = {
      kind: 'catcher', px: 160, caught: 0, lives: 3, items: [], spawn: 0.5,
      t: 0, speed: 0, flash: 0, goal: 10, variant: cfg.variant,
      good: cfg.good, bad: cfg.bad, score: 0
    };
    setHud(0, '0 / 10');
  }

  function spawnItem() {
    const good = Math.random() < 0.7;
    S.items.push({
      x: 22 + Math.random() * (W - 44),
      y: -12,
      vy: 46 + Math.random() * 26 + S.caught * 3,
      good,
      badType: !good && Math.random() < 0.22 ? 'syringe' : null,
      rot: Math.random() * 6
    });
  }

  function updateCatcher(dt) {
    S.t += dt;
    S.flash = Math.max(0, S.flash - dt);
    S.px += (keys.right ? 1 : 0) * 128 * dt - (keys.left ? 1 : 0) * 128 * dt;
    S.px = Math.max(20, Math.min(W - 20, S.px));
    S.spawn -= dt;
    if (S.spawn <= 0) {
      S.spawn = Math.max(0.32, 0.62 - S.caught * 0.02);
      spawnItem();
    }
    for (const it of S.items) it.y += it.vy * dt;
    for (const it of S.items) {
      if (!it.done && it.y > 142 && it.y < 170 && Math.abs(it.x - S.px) < 20) {
        it.done = true;
        if (it.good) {
          S.caught++;
          S.score = S.caught * 10;
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok');
        } else {
          S.lives--;
          S.flash = 0.3;
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
          if (S.lives <= 0) { finish(false); return; }
        }
        setHud(S.caught * 10, S.caught + ' / 10');
      }
    }
    S.items = S.items.filter(it => !it.done && it.y < 190);
    if (S.caught >= S.goal) { finish(true); return; }
  }

  function renderCatcher(t) {
    drawCatcherBg(t);
    for (const it of S.items) {
      if (it.good) drawGood(it.x, it.y, S.good, t);
      else drawBad(it.x, it.y, it.badType || S.bad, t);
    }
    drawBasket(S.px, 152, S.variant);
    if (S.flash > 0) { ctx.globalAlpha = 0.18; R(0, 0, W, H, '#c8443b'); ctx.globalAlpha = 1; }
  }

  function drawCatcherBg(t) {
    if (S.variant === 'kazan') {
      // закатное небо
      for (let i = 0; i < 12; i++) {
        const c = ['#2b4b63', '#3d5d70', '#6b6d73', '#a4776b', '#d98a6a'][Math.min(4, Math.floor(i / 3))];
        R(0, i * 9, W, 10, c);
      }
      circle(256, 38, 12, '#ffd9a0');
      // Кремль и Кул-Шариф
      R(0, 88, W, 22, '#e7e0cf');
      for (let i = 0; i < 22; i++) R(i * 15 + 2, 84, 7, 5, '#e7e0cf');
      for (const mx of [38, 68, 222, 252]) {
        R(mx, 38, 5, 50, '#e7e0cf');
        R(mx - 2, 54, 9, 2, '#cbbf9f');
        ellipse(mx + 2, 35, 7, 6, '#2e7c96');
        R(mx + 1, 26, 1, 8, '#e8b45a');
      }
      ellipse(145, 62, 24, 18, '#2e7c96');
      ellipse(145, 58, 18, 12, '#4aa0b8');
      R(119, 66, 52, 18, '#e7e0cf');
      R(119, 66, 52, 2, '#f7f2e6');
      for (let i = 0; i < 3; i++) {
        R(128 + i * 14, 72, 7, 12, '#2e7c96');
        ellipse(131 + i * 14, 72, 4, 3, '#2e7c96');
      }
      // ярмарка по краям
      for (const sx of [4, 246]) {
        R(sx, 100, 68, 38, '#8a6242');
        for (let i = 0; i < 5; i++) R(sx + i * 13, 96, 13, 7, i % 2 ? '#f4ead6' : '#c8443b');
        R(sx + 8, 108, 48, 6, '#b08a5a');
        R(sx + 12, 116, 8, 8, '#e8b45a');
        R(sx + 28, 116, 8, 8, '#5b9b67');
      }
      // гирлянда
      ctx.strokeStyle = 'rgba(58,42,32,.7)';
      ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(160, 44, 320, 26); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const x = 8 + i * 26;
        const y = 26 + Math.sin((i / 12) * Math.PI) * 14;
        R(x, y, 4, 2, ['#c8443b', '#e8b45a', '#3d6c99', '#f4ead6'][i % 4]);
      }
      R(0, 126, W, 54, '#d8c7a1');
      for (let i = 0; i < 18; i++) R((i * 23) % W, 134 + (i * 11) % 40, 3, 1, '#c6b48e');
    } else if (S.variant === 'ekb') {
      R(0, 0, W, H, '#243b4a');
      for (let i = 0; i < 3; i++) { R(0, 0, W, 30, 'rgba(61,108,153,.25)'); }
      ctx.fillStyle = '#2f4a4f';
      ctx.beginPath(); ctx.moveTo(0, 100); ctx.lineTo(60, 54); ctx.lineTo(120, 96); ctx.lineTo(190, 46); ctx.lineTo(260, 94); ctx.lineTo(320, 62); ctx.lineTo(320, 100); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d9e4e8';
      ctx.beginPath(); ctx.moveTo(60, 54); ctx.lineTo(72, 66); ctx.lineTo(64, 63); ctx.lineTo(56, 69); ctx.lineTo(50, 64); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(190, 46); ctx.lineTo(203, 60); ctx.lineTo(194, 56); ctx.lineTo(186, 63); ctx.lineTo(178, 57); ctx.closePath(); ctx.fill();
      // город
      for (let i = 0; i < 8; i++) {
        const bx = i * 42;
        R(bx, 78 - (i % 3) * 8, 30, 26 + (i % 3) * 8, '#162836');
        for (let w = 0; w < 3; w++) P(bx + 6 + w * 8, 84 - (i % 3) * 8, '#ffd98a');
      }
      R(0, 102, W, 78, '#7c9560');
      R(0, 102, W, 3, '#9bae7c');
      // кристаллы
      for (const [cx, cy, col] of [[40, 128, '#5bd1c8'], [274, 136, '#b56bff'], [130, 124, '#e8b45a']]) {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(cx, cy - 12); ctx.lineTo(cx + 7, cy); ctx.lineTo(cx, cy + 10); ctx.lineTo(cx - 7, cy); ctx.closePath(); ctx.fill();
        P(cx - 2, cy - 6, '#fff8ea');
      }
    } else if (S.variant === 'vlad') {
      for (let i = 0; i < 10; i++) {
        R(0, i * 9, W, 10, ['#1d2f46', '#2a3f55', '#4a5064', '#8a6260', '#c47a63'][Math.min(4, Math.floor(i / 3))]);
      }
      circle(268, 34, 13, '#ffe9b8');
      R(0, 90, W, 90, '#2c6f96');
      for (let i = 0; i < 16; i++) R((i * 29 + t * 9) % W, 104 + (i % 5) * 12, 11, 1, 'rgba(127,192,217,.4)');
      // Золотой мост
      ctx.strokeStyle = 'rgba(232,180,90,.75)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 70); ctx.quadraticCurveTo(160, 96, 320, 66); ctx.stroke();
      R(26, 54, 5, 34, '#b25a49');
      R(290, 50, 5, 38, '#b25a49');
      R(20, 48, 16, 3, '#e8b45a');
      R(284, 44, 16, 3, '#e8b45a');
      // корабль
      const sx = (t * 12) % 400 - 50;
      R(sx, 116, 30, 7, '#e8eef2');
      R(sx + 6, 109, 14, 7, '#dfe8ef');
      R(sx + 28, 119, 5, 4, '#c8443b');
      // чайки
      for (let i = 0; i < 4; i++) {
        const gx = (i * 73 + t * 15) % W;
        const gy = 50 + (i % 3) * 12;
        R(gx, gy, 3, 1, '#f4ead6'); R(gx + 4, gy, 3, 1, '#f4ead6');
      }
    } else {
      R(0, 0, W, H, '#081525');
      for (let i = 0; i < 40; i++) P((i * 43 + 7) % W, (i * 19) % 100, 'rgba(244,234,214,.55)');
      // сияние
      for (let i = 0; i < 3; i++) {
        for (let x = 0; x < W; x += 4) {
          const v = Math.sin(x * 0.025 + t * 0.5 + i * 2);
          if (v > 0.35) {
            ctx.globalAlpha = 0.07;
            R(x, 18 + i * 14 + Math.sin(x * 0.05 + t) * 7, 4, 4, i === 0 ? '#7dffbe' : i === 1 ? '#7fd4ff' : '#c38bff');
            ctx.globalAlpha = 1;
          }
        }
      }
      // порт
      R(0, 90, W, 30, '#102130');
      R(36, 62, 3, 32, '#2a3a46');
      R(30, 58, 15, 4, '#2a3a46');
      R(250, 54, 3, 40, '#2a3a46');
      R(240, 50, 22, 4, '#2a3a46');
      R(84, 74, 110, 18, '#26394a');
      R(98, 64, 82, 12, '#dfe8ef');
      R(110, 56, 10, 8, '#c8443b');
      R(88, 92, 110, 3, '#1b2a36');
      R(0, 112, W, 68, '#dfeaf2');
      R(0, 112, W, 3, '#f4f9fc');
      for (let i = 0; i < 20; i++) P((i * 31 + 9) % W, 124 + (i * 13) % 44, i % 2 ? '#ffffff' : '#cfdde8');
    }
    R(0, 0, W, H, 'rgba(4,8,14,.14)');
  }

  function drawBasket(x, y, variant) {
    if (variant === 'vlad') {
      // сеть
      R(x - 18, y - 12, 36, 3, '#8a6242');
      for (let i = 0; i < 5; i++) R(x - 16 + i * 8, y - 10, 1, 12, '#cbb999');
      R(x - 16, y - 1, 32, 2, '#8a6242');
      ctx.globalAlpha = 0.25; circle(x, y - 4, 16, '#7fc0d9'); ctx.globalAlpha = 1;
    } else if (variant === 'murmansk') {
      // фонарь
      R(x - 9, y - 18, 18, 18, '#3a2a20');
      R(x - 7, y - 16, 14, 14, '#ffd98a');
      R(x - 10, y - 20, 20, 2, '#3a2a20');
      R(x - 2, y - 20, 4, 3, '#8a6242');
      ctx.globalAlpha = 0.25; circle(x, y - 10, 20, '#ffe2a0'); ctx.globalAlpha = 1;
    } else {
      // корзина
      R(x - 17, y - 12, 34, 4, '#b08a5a');
      R(x - 15, y - 8, 30, 12, '#8a6242');
      for (let i = 0; i < 5; i++) R(x - 13 + i * 6, y - 7, 1, 10, '#5e4128');
      R(x - 15, y + 2, 30, 2, '#5e4128');
      R(x - 2, y - 14, 4, 2, '#d1a978');
    }
  }

  function drawGood(x, y, type, t) {
    if (type === 'pie') {
      ctx.fillStyle = '#e8c07a';
      ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 8, y + 5); ctx.lineTo(x - 8, y + 5); ctx.closePath(); ctx.fill();
      R(x - 6, y + 2, 12, 2, '#b07c3c');
      P(x, y - 4, '#f4ead6');
    } else if (type === 'gem') {
      ctx.fillStyle = '#5bd1c8';
      ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 8); ctx.lineTo(x - 7, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b9f7f0';
      ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 8); ctx.closePath(); ctx.fill();
    } else if (type === 'crab') {
      R(x - 6, y - 3, 12, 7, '#d96156');
      R(x - 8, y - 5, 3, 3, '#d96156');
      R(x + 5, y - 5, 3, 3, '#d96156');
      R(x - 10, y - 1, 3, 2, '#c8443b');
      R(x + 7, y - 1, 3, 2, '#c8443b');
      P(x - 2, y - 1, '#2a201a'); P(x + 2, y - 1, '#2a201a');
      R(x - 5, y + 4, 2, 3, '#c8443b'); R(x + 3, y + 4, 2, 3, '#c8443b');
    } else if (type === 'star') {
      ctx.fillStyle = '#ffe2a0';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 3 : 8;
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      P(x, y, '#fff8ea');
    }
  }

  function drawBad(x, y, type, t) {
    if (type === 'boot') {
      R(x - 4, y - 8, 8, 10, '#5e4128');
      R(x - 4, y + 1, 13, 4, '#3a2a20');
      R(x - 4, y - 8, 8, 2, '#7c5a3c');
      R(x + 2, y - 7, 2, 1, '#e8b45a');
    } else if (type === 'rock') {
      ellipse(x, y, 9, 7, '#77776f');
      ellipse(x - 2, y - 2, 5, 4, '#a0a09a');
      P(x + 3, y + 1, '#55554f');
    } else if (type === 'jelly') {
      ctx.fillStyle = '#b56bff';
      ctx.beginPath(); ctx.arc(x, y - 2, 8, Math.PI, 0); ctx.fill();
      R(x - 8, y - 2, 16, 2, '#d3aaff');
      for (let i = 0; i < 4; i++) R(x - 6 + i * 4, y + 1, 1, 7 + Math.sin(t * 3 + i) * 2, '#b56bff');
      P(x - 3, y - 4, '#f4ead6'); P(x + 2, y - 4, '#f4ead6');
    } else if (type === 'cloud') {
      circle(x, y, 6, '#6f7f8e');
      circle(x - 6, y + 2, 5, '#8494a3');
      circle(x + 6, y + 1, 5, '#8494a3');
      R(x - 2, y + 5, 1, 4, '#9fd0e8'); R(x + 3, y + 6, 1, 3, '#9fd0e8');
    } else if (type === 'syringe') {
      // маленькие крылья и шприц
      R(x - 8, y - 3, 5, 1, '#dfe8ef');
      R(x + 3, y - 3, 5, 1, '#dfe8ef');
      R(x - 6, y - 1, 12, 4, '#e8eef2');
      R(x - 4, y, 7, 2, '#e05a63');
      R(x + 6, y, 5, 1, '#b8c4cc');
      R(x - 10, y, 4, 3, '#9fd0e8');
      P(x - 2, y, '#fff8ea');
    }
  }

  /* ------------------------------ bridge ------------------------------ */
  function initBridge() {
    S = {
      kind: 'bridge', score: 0, lives: 3, successes: 0, round: 1,
      angle: 0, dir: 1, target: 0.5, targetW: 0.2, phase: 'aim',
      raise: 0, shipX: 350, timer: 0, flash: 0, t: 0
    };
    newBridgeRound();
    setHud(0, '0 / 3');
  }

  function newBridgeRound() {
    S.target = 0.28 + Math.random() * 0.4;
    S.targetW = Math.max(0.12, 0.22 - S.successes * 0.025);
    S.angle = 0;
    S.dir = Math.random() > 0.5 ? 1 : -1;
    S.phase = 'aim';
    S.raise = 0;
    S.shipX = 350;
    S.timer = 0;
  }

  function updateBridge(dt) {
    S.t += dt;
    S.flash = Math.max(0, S.flash - dt);
    if (S.phase === 'aim') {
      S.angle += S.dir * dt * (0.9 + S.successes * 0.12);
      if (S.angle >= 1) { S.angle = 1; S.dir = -1; }
      if (S.angle <= 0) { S.angle = 0; S.dir = 1; }
      if (actionQueued) {
        actionQueued = false;
        if (Math.abs(S.angle - S.target) <= S.targetW / 2) {
          S.successes++;
          S.score += 100;
          S.phase = 'open';
          S.raise = 0;
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok');
          setHud(S.score, S.successes + ' / 3');
        } else {
          S.lives--;
          S.phase = 'miss';
          S.flash = 0.4;
          S.timer = 0;
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
          setHud(S.score, S.successes + ' / 3');
        }
      }
    } else if (S.phase === 'open') {
      S.raise = Math.min(1, S.raise + dt * 2.6);
      if (S.raise >= 1) S.phase = 'ship';
    } else if (S.phase === 'ship') {
      S.shipX -= 80 * dt;
      if (S.shipX < -50) {
        if (S.successes >= 3) { finish(true); return; }
        S.round++;
        newBridgeRound();
      }
    } else if (S.phase === 'miss') {
      S.timer += dt;
      S.raise = Math.max(0, S.raise - dt * 2);
      if (S.timer > 0.9) {
        if (S.lives <= 0) { finish(false); return; }
        S.round++;
        newBridgeRound();
      }
    }
  }

  function renderBridge(t) {
    R(0, 0, W, H, '#0b1a2b');
    for (let i = 0; i < 34; i++) { const x = (i * 43 + 7) % W; const y = (i * 19 + 3) % 96; P(x, y, 'rgba(244,234,214,.5)'); }
    circle(278, 32, 12, '#ffe9b8');
    // дворцы и город
    for (let i = 0; i < 8; i++) {
      const bx = i * 44 - 8;
      const bh = 26 + (i % 3) * 10;
      R(bx, 104 - bh, 38, bh + 18, '#112233');
      R(bx, 104 - bh, 38, 2, '#1d3346');
      for (let w = 0; w < 3; w++) for (let h = 0; h < 2; h++) {
        R(bx + 6 + w * 10, 110 - bh + h * 11, 3, 4, (i + w + h) % 3 ? '#ffd98a' : '#9fd0e8');
      }
    }
    // набережная
    R(0, 112, W, 12, '#5e5550');
    R(0, 112, W, 2, '#8a7d72');
    for (let i = 0; i < 20; i++) R(i * 17, 116, 14, 1, '#4a443f');
    // вода
    R(0, 124, W, 56, '#173a50');
    for (let i = 0; i < 18; i++) R((i * 31 + t * 10) % W, 130 + (i % 5) * 9, 11, 1, 'rgba(127,192,217,.32)');
    for (let i = 0; i < 7; i++) R((i * 47 + 9) % W, 126, 2, 26, 'rgba(255,217,138,.1)');
    // пролёты моста
    const gapL = 130, gapR = 190, deckY = 112;
    R(0, deckY, gapL, 5, '#7a5230');
    R(0, deckY, gapL, 1, '#c99a66');
    R(gapR, deckY, W - gapR, 5, '#7a5230');
    R(gapR, deckY, W - gapR, 1, '#c99a66');
    // решётки и фонари
    for (let i = 0; i < 12; i++) R(i * 12 + 2, deckY - 7, 1, 7, '#3a2a20');
    R(0, deckY - 7, gapL, 1, '#3a2a20');
    R(gapR, deckY - 7, W - gapR, 1, '#3a2a20');
    for (const lx of [24, 78, 226, 286]) {
      R(lx, deckY - 16, 2, 9, '#3a2a20');
      R(lx - 2, deckY - 18, 6, 4, '#ffe2a0');
      ctx.globalAlpha = 0.15; circle(lx + 1, deckY - 16, 9, '#ffe2a0'); ctx.globalAlpha = 1;
    }
    // башни разводного моста
    for (const tx of [gapL - 12, gapR + 2]) {
      R(tx, 78, 10, 42, '#6e5a4a');
      R(tx + 2, 72, 6, 8, '#8a7350');
      R(tx + 1, 70, 8, 2, '#e8b45a');
      R(tx + 4, 68, 2, 3, '#f3d79e');
    }
    // створки
    const a = S.raise * 1.1;
    ctx.save();
    ctx.translate(gapL, deckY + 2);
    ctx.rotate(-a);
    R(-30, -3, 30, 6, '#d7a65a');
    R(-30, -3, 30, 1, '#f0c775');
    R(-30, -3, 1, 6, '#8a6242');
    ctx.restore();
    ctx.save();
    ctx.translate(gapR, deckY + 2);
    ctx.rotate(a);
    R(0, -3, 30, 6, '#d7a65a');
    R(0, -3, 30, 1, '#f0c775');
    R(29, -3, 1, 6, '#8a6242');
    ctx.restore();
    // корабль
    const shipX = S.phase === 'ship' ? S.shipX : 292;
    R(shipX, 126, 34, 9, '#e8eef2');
    R(shipX, 126, 34, 2, '#fff');
    R(shipX + 7, 116, 20, 10, '#dfe8ef');
    R(shipX + 11, 111, 8, 5, '#c8443b');
    R(shipX + 2, 132, 30, 2, '#c8443b');
    R(shipX - 2, 128, 4, 5, '#1b2026');
    for (let i = 0; i < 3; i++) R(shipX + 10 + i * 6, 119, 3, 3, '#33546b');
    R(shipX + 34, 130, 6, 4, '#c8443b');
    // шкала
    R(38, 18, 244, 10, '#0a1119');
    R(39, 19, 242, 8, '#1d3140');
    const zx = 39 + (S.target - S.targetW / 2) * 242;
    const zw = S.targetW * 242;
    R(zx, 19, zw, 8, 'rgba(91,155,103,.85)');
    R(zx, 19, zw, 1, '#9fe0a8');
    const mx = 39 + S.angle * 242;
    R(mx - 1, 16, 3, 14, '#f4ead6');
    R(mx - 2, 16, 5, 2, '#f4ead6');
    if (S.flash > 0) { ctx.globalAlpha = 0.18; R(0, 0, W, H, '#c8443b'); ctx.globalAlpha = 1; }
  }

  /* ------------------------------ slalom ------------------------------ */
  const LANES = [64, 160, 256];

  function initSlalom() {
    S = {
      kind: 'slalom', lane: 1, x: LANES[1], rows: [], spawn: 0.8, passed: 0,
      lives: 3, score: 0, speed: 64, t: 0, goal: 18, flash: 0, laneCd: 0,
      playerY: 148
    };
    setHud(0, '0 / 18');
  }

  function updateSlalom(dt) {
    S.t += dt;
    S.flash = Math.max(0, S.flash - dt);
    S.laneCd = Math.max(0, S.laneCd - dt);
    if (S.laneCd <= 0) {
      if (keys.left) { S.lane = Math.max(0, S.lane - 1); S.laneCd = 0.16; keys.left = false; }
      if (keys.right) { S.lane = Math.min(2, S.lane + 1); S.laneCd = 0.16; keys.right = false; }
    }
    S.x += (LANES[S.lane] - S.x) * Math.min(1, dt * 14);
    S.speed = 64 + S.passed * 2.4;
    S.spawn -= dt;
    if (S.spawn <= 0) {
      S.spawn = Math.max(0.72, 1.15 - S.passed * 0.012) + Math.random() * 0.2;
      S.rows.push({ y: -22, open: Math.floor(Math.random() * 3), passed: false });
    }
    for (const r of S.rows) r.y += S.speed * dt;
    for (const r of S.rows) {
      if (!r.passed && r.y > S.playerY - 4 && r.y < S.playerY + 18) {
        r.passed = true;
        if (S.lane !== r.open) {
          S.lives--;
          S.flash = 0.35;
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
          if (S.lives <= 0) { finish(false); return; }
        } else {
          S.passed++;
          S.score = S.passed * 10;
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok');
          setHud(S.score, S.passed + ' / 18');
        }
      }
    }
    S.rows = S.rows.filter(r => r.y < 210);
    if (S.passed >= S.goal) { finish(true); return; }
  }

  function renderSlalom(t) {
    // небо
    for (let i = 0; i < 8; i++) R(0, i * 14, W, 15, ['#cfe3ef', '#c9dfec', '#c3dae8', '#bdd5e4'][i % 4]);
    circle(276, 24, 12, '#fff3c4');
    // олимпийские кольца на склоне
    for (let i = 0; i < 5; i++) {
      const rx = 22 + (i < 3 ? i * 14 : 7 + (i - 3) * 14);
      const ry = i < 3 ? 42 : 50;
      ctx.strokeStyle = ['#3d6c99', '#2a201a', '#c8443b', '#e8b45a', '#5b9b67'][i];
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rx, ry, 6, 0, Math.PI * 2); ctx.stroke();
    }
    // горы
    ctx.fillStyle = '#9fb8c9';
    ctx.beginPath(); ctx.moveTo(0, 96); ctx.lineTo(70, 36); ctx.lineTo(130, 88); ctx.lineTo(190, 28); ctx.lineTo(260, 84); ctx.lineTo(320, 46); ctx.lineTo(320, 110); ctx.lineTo(0, 110); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8f2f8';
    ctx.beginPath(); ctx.moveTo(70, 36); ctx.lineTo(88, 52); ctx.lineTo(76, 48); ctx.lineTo(66, 56); ctx.lineTo(56, 50); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(190, 28); ctx.lineTo(208, 46); ctx.lineTo(196, 42); ctx.lineTo(186, 50); ctx.lineTo(176, 44); ctx.closePath(); ctx.fill();
    // домик
    R(6, 70, 34, 24, '#7c5a3c');
    for (let i = 0; i < 7; i++) R(4 + i, 69 - i, 38 - i * 2, 1, '#a64a3c');
    R(4, 66, 40, 3, '#f4f9fc');
    R(15, 80, 8, 8, '#ffd98a');
    R(27, 82, 6, 12, '#5b4128');
    // снег
    R(0, 100, W, 80, '#f4f9fc');
    for (let i = 0; i < 30; i++) { const x = (i * 43 + 13) % W; const y = 108 + (i * 17) % 62; P(x, y, i % 2 ? '#dfeaf2' : '#ffffff'); }
    // трасса
    ctx.fillStyle = 'rgba(174,197,214,.55)';
    ctx.beginPath(); ctx.moveTo(30, 100); ctx.lineTo(290, 100); ctx.lineTo(320, 180); ctx.lineTo(0, 180); ctx.closePath(); ctx.fill();
    // ели и болельщики по краям
    for (let i = 0; i < 5; i++) {
      drawPine(12 + i * 14, 120 + (i % 2) * 18, 0.8);
      drawPine(290 + (i % 3) * 10, 116 + (i % 3) * 22, 0.7);
    }
    for (let i = 0; i < 7; i++) {
      const x = i < 4 ? 12 + i * 8 : 282 + (i - 4) * 9;
      const y = 148 + (i % 3) * 6;
      R(x, y, 4, 7, ['#c8443b', '#3d6c99', '#5b9b67', '#e8b45a'][i % 4]);
      circle(x + 2, y - 2, 2, '#eec39a');
    }
    // гирлянда флажков
    ctx.strokeStyle = 'rgba(58,42,32,.55)';
    ctx.beginPath(); ctx.moveTo(0, 70); ctx.quadraticCurveTo(160, 86, 320, 66); ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const x = 16 + i * 32;
      const y = 70 + Math.sin((i / 10) * Math.PI) * 8;
      R(x, y, 4, 2, ['#c8443b', '#f4ead6', '#3d6c99', '#e8b45a'][i % 4]);
    }
    // ворота
    for (const r of S.rows) {
      const y = r.y;
      for (let i = 0; i < 3; i++) {
        if (i === r.open) continue;
        const x = LANES[i];
        R(x - 20, y, 3, 16, '#c8443b');
        R(x - 20, y, 40, 2, '#c8443b');
        R(x + 17, y, 3, 16, '#c8443b');
        R(x - 20, y + 2, 40, 1, 'rgba(244,234,214,.75)');
        R(x - 20, y - 4, 8, 4, '#f4ead6');
        R(x + 12, y - 4, 8, 4, '#f4ead6');
      }
      const ox = LANES[r.open];
      R(ox - 18, y, 2, 14, '#5b9b67');
      R(ox + 16, y, 2, 14, '#5b9b67');
      R(ox - 18, y - 3, 6, 3, '#9fe0a8');
      R(ox + 12, y - 3, 6, 3, '#9fe0a8');
    }
    // лыжник
    ctx.globalAlpha = 0.18;
    ellipse(S.x, S.playerY + 12, 10, 3, '#2a201a');
    ctx.globalAlpha = 1;
    window.GAME_ART.drawPerson(ctx, S.x, S.playerY + 8, ALICE, 'down', 0, 0.85, {});
    R(S.x - 6, S.playerY + 9, 12, 1, '#3a2a20');
    R(S.x - 8, S.playerY + 10, 16, 1, '#8a6242');
    if (S.flash > 0) { ctx.globalAlpha = 0.18; R(0, 0, W, H, '#c8443b'); ctx.globalAlpha = 1; }
  }

  function drawPine(x, y, s) {
    R(x - 1, y, 2, 10 * s, '#5b4128');
    for (let i = 0; i < 3; i++) {
      const w = (10 - i * 3) * s;
      ctx.fillStyle = '#3f6b4a';
      ctx.beginPath(); ctx.moveTo(x, y - (14 - i * 5) * s); ctx.lineTo(x + w, y + (2 - i * 3) * s); ctx.lineTo(x - w, y + (2 - i * 3) * s); ctx.closePath(); ctx.fill();
    }
  }

  /* ------------------------------ dispatch ------------------------------ */
  function update(dt) {
    if (S.kind === 'runner') updateRunner(dt);
    else if (S.kind === 'catcher') updateCatcher(dt);
    else if (S.kind === 'bridge') updateBridge(dt);
    else if (S.kind === 'slalom') updateSlalom(dt);
  }
  function render(t) {
    if (!S) { drawIdle(t); return; }
    if (S.kind === 'runner') renderRunner(t);
    else if (S.kind === 'catcher') renderCatcher(t);
    else if (S.kind === 'bridge') renderBridge(t);
    else if (S.kind === 'slalom') renderSlalom(t);
  }

  let idleT = 0;
  function drawIdle(t) {
    idleT = t;
    ctx.imageSmoothingEnabled = false;
    if (!city) { R(0, 0, W, H, '#0a1119'); return; }
    if (city.id === 'moscow') drawMetroBg(t, 0);
    else if (city.id === 'spb') {
      initBridgePreview();
      renderBridge(t);
    } else if (city.id === 'nsk') drawBridgeBg(t, 0);
    else if (city.id === 'sochi') {
      if (!S) { S = { lanes: LANES, rows: [], x: 160, playerY: 148, raise: 0, phase: 'aim', angle: 0, target: 0.5, targetW: 0.2, lives: 3, passed: 0, score: 0, flash: 0, t: 0 }; }
      renderSlalom(t);
    } else {
      if (!S) { S = { variant: (GAMES[city.id] || {}).variant || 'kazan', items: [], px: 160, flash: 0 }; }
      drawCatcherBg(t);
      drawBasket(160, 152, S.variant);
    }
  }
  function initBridgePreview() {
    if (!S || S.kind !== 'bridge') {
      S = { kind: 'bridge', score: 0, lives: 3, successes: 0, round: 1, angle: 0.45, dir: 1, target: 0.5, targetW: 0.2, phase: 'aim', raise: 0, shipX: 350, timer: 0, flash: 0, t: 0 };
    }
  }

  window.GAME_ARCADE = {
    open,
    close,
    get active() { return active; },
    get mode() { return mode; }
  };
})();
