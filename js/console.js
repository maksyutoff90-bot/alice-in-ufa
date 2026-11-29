/* =========================================================
   ДОМАШНИЙ ВЕЧЕР — Элис и Роберт играют в приставку
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('consoleScreen');
  const cv = document.getElementById('consoleCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const kickerEl = document.getElementById('consoleKicker');
  const titleEl = document.getElementById('consoleTitle');
  const lineEl = document.getElementById('consoleLine');
  const restartBtn = document.getElementById('consoleRestart');
  const closeBtn = document.getElementById('consoleClose');

  const STR = {
    ru: {
      kicker: 'ДОМАШНИЙ ВЕЧЕР', title: 'Играем в приставку', coopTitle: 'Кооператив', coopLine: '— Два игрока, один диван. Погнали!',
      lines: ['— Ты опять жульничаешь, Роберт!', '— Это не жульничество, это тактика.', '— Ещё одна партия — и спать.', '— Только не выбирай опять эту трассу!'],
      restart: 'Ещё партию', close: 'Закончить', p1: 'ЭЛИС', p2: 'РОБЕРТ', vs: 'СЧЁТ',
      play: 'Играть', again: 'Ещё партию', score: 'Счёт', playHint: 'A/D/W — Элис · ←/→/↑ — Роберт', over: 'ИГРА ОКОНЧЕНА'
    },
    en: {
      kicker: 'A NIGHT AT HOME', title: 'Playing on the console', coopTitle: 'Co-op', coopLine: '— Two players, one couch. Let’s go!',
      lines: ['— You are cheating again, Robert!', '— It is not cheating, it is tactics.', '— One more round — then bed.', '— Just don’t pick that track again!'],
      restart: 'One more round', close: 'Finish', p1: 'ALICE', p2: 'ROBERT', vs: 'SCORE',
      play: 'Play', again: 'Play again', score: 'Score', playHint: 'A/D/W — Alice · ←/→/↑ — Robert', over: 'GAME OVER'
    }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const ellipse = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ALICE = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', glasses: 'white', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', coat: '#e08aa8', scarf: '#fff0d8', hatType: 'none', pants: '#2f3d4d', pin: 'heart', noStar: true };
  const ROBERT = { skin: '#e3b48d', hair: '#3b2a20', coat: '#c8443b', hatType: 'none', scarf: '#a83232', pants: '#315f8f', noStar: true };

  let active = false, cb = null, t = 0, raf = 0, last = 0, round = 0, coopMode = false;
  let scoreA = 2, scoreR = 2;
  let mode = 'room', gameTime = 45, gameScore = 0, items = [], spawnT = 0, gameFlash = 0;
  let p1 = { x: 120, y: 228, vy: 0, onGround: true, dir: 'right', frame: 0 };
  let p2 = { x: 190, y: 228, vy: 0, onGround: true, dir: 'right', frame: 0 };
  let gameKeys = {};

  function open(onDone, coop) {
    active = true; cb = onDone || null; t = 0; round = 0; scoreA = 2; scoreR = 2; coopMode = !!coop;
    mode = 'room'; gameKeys = {};
    screen.hidden = false;
    kickerEl.textContent = L().kicker;
    titleEl.textContent = coopMode ? L().coopTitle : L().title;
    lineEl.textContent = coopMode ? L().coopLine : L().lines[0];
    restartBtn.textContent = L().play;
    closeBtn.textContent = L().close;
    if (raf) cancelAnimationFrame(raf);
    last = 0; raf = requestAnimationFrame(loop);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('open');
  }
  function close() {
    if (!active) return;
    active = false; gameKeys = {};
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    const f = cb; cb = null;
    if (f) f();
  }
  function abort() {
    active = false; gameKeys = {};
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true; cb = null;
  }
  function restart() {
    t = 0; round++;
    if (mode === 'play') { /* restart current round */ }
    startGame();
  }
  function startGame() {
    mode = 'play'; gameTime = 45; gameScore = 0; items = []; spawnT = 0; gameFlash = 0;
    p1 = { x: 110, y: 228, vy: 0, onGround: true, dir: 'right', frame: 0 };
    p2 = { x: 190, y: 228, vy: 0, onGround: true, dir: 'right', frame: 0 };
    titleEl.textContent = coopMode ? L().coopTitle : L().title;
    lineEl.textContent = L().playHint;
    restartBtn.textContent = L().again;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
  }
  function endGame() {
    mode = 'over';
    lineEl.textContent = L().score + ': ' + gameScore;
    restartBtn.textContent = L().again;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
  }
  restartBtn.addEventListener('click', restart);
  closeBtn.addEventListener('click', close);

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; t += dt;
    if (mode === 'play') updateGame(dt);
    if (mode === 'room') {
      if (t > 2.2 && t < 2.25 && round === 0) lineEl.textContent = L().lines[1];
      if (t > 4.2 && t < 4.25 && round === 0) lineEl.textContent = L().lines[2];
      if (t > 6.2 && t < 6.25 && round === 0) lineEl.textContent = L().lines[3];
    }
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  }

  function draw(time) {
    if (mode === 'play' || mode === 'over') { drawGame(time); return; }
    drawRoom(time);
  }
  function drawRoom(time) {
    // комната по референсу: светлая стена, пол, часы, полка с растениями
    R(0, 0, 480, 215, '#a9d3df');
    R(0, 0, 480, 5, '#8db8c5');
    R(0, 215, 480, 55, '#e8d8b0');
    R(0, 215, 480, 3, '#d4c296');
    R(0, 258, 480, 12, '#d8c49a');
    // часы
    ellipse(68, 54, 27, 27, '#f8f4e8');
    ellipse(68, 54, 24, 24, '#fffaf0');
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      R(68 + Math.cos(a) * 18 - 1, 54 + Math.sin(a) * 18 - 1, 2, 2, '#2a2a2a');
    }
    R(67, 38, 2, 16, '#2a2a2a');
    R(68, 53, 12, 2, '#2a2a2a');
    R(68, 54, 2, 2, '#c8443b');
    // полка и растения
    R(286, 46, 170, 7, '#a06a42');
    plant(320, 42, 0.9);
    plant(410, 40, 1.05);
    // телевизор и тумба
    R(246, 78, 218, 122, '#20262a');
    R(252, 84, 206, 100, '#0f1a22');
    drawTVGame(252, 84, 206, 100, time);
    R(252, 188, 206, 8, '#2a3038');
    R(262, 192, 8, 3, '#c8443b');
    R(274, 192, 8, 3, '#5bd1c8');
    R(414, 190, 12, 3, '#8a939c');
    // тумба под ТВ
    R(272, 198, 170, 34, '#7a5a3a');
    R(276, 202, 162, 26, '#8a6a46');
    R(352, 202, 2, 26, '#5e4128');
    R(276, 214, 162, 2, '#5e4128');
    R(282, 204, 44, 8, '#e8d8b0');
    R(286, 206, 36, 4, '#c8443b');
    R(300, 204, 18, 8, '#5b8f6a');
    R(358, 204, 50, 12, '#5e4128');
    R(362, 206, 42, 8, '#e8d8b0');
    c.globalAlpha = 0.05 + 0.03 * Math.sin(time * 4);
    ellipse(356, 150, 126, 70, '#7fd4ff');
    c.globalAlpha = 1;
    // ковёр/тень
    ellipse(200, 244, 165, 20, 'rgba(90,70,40,.16)');
    // напитки
    drink(78, 238);
    drink(234, 238);
    // Элис и Роберт спиной к нам
    window.GAME_ART.drawPerson(c, 118, 248, ALICE, 'up', 0, 2.1);
    window.GAME_ART.drawPerson(c, 190, 248, ROBERT, 'up', 0, 2.2);
    // сложенные ноги
    R(92, 242, 42, 9, '#315f8f');
    R(122, 246, 34, 8, '#264d75');
    R(170, 243, 46, 9, '#33414f');
    R(198, 247, 36, 8, '#2a3442');
    // геймпады
    controller(154, 242 + Math.sin(time * 4) * 1);
    controller(226, 242 - Math.sin(time * 4) * 1);
    // кот
    cat(424, 244, time);
    // сердечко
    if (Math.sin(time * 0.8) > 0.55) {
      c.globalAlpha = 0.45;
      heart(158, 205 + Math.sin(time * 2) * 2, 2.2, '#ff9ab0');
      c.globalAlpha = 1;
    }
    // подписи
    c.textAlign = 'center';
    c.font = '700 7px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(255,232,176,.75)';
    c.fillText(L().p1, 118, 268);
    c.fillText(L().p2, 190, 268);
    c.fillStyle = '#ffd98a';
    c.fillText(scoreA + ' : ' + scoreR, 154, 268);
    c.textAlign = 'left';
  }

  function updateGame(dt) {
    gameTime -= dt;
    if (gameTime <= 0) { gameTime = 0; endGame(); return; }
    const speed = 155;
    // Элис: A/D/W
    if (gameKeys.KeyA) { p1.x -= speed * dt; p1.dir = 'left'; }
    if (gameKeys.KeyD) { p1.x += speed * dt; p1.dir = 'right'; }
    if ((gameKeys.KeyW || gameKeys.Space) && p1.onGround) { p1.vy = -245; p1.onGround = false; }
    // Роберт: стрелки; в соло — простой ИИ
    if (coopMode) {
      if (gameKeys.ArrowLeft) { p2.x -= speed * dt; p2.dir = 'left'; }
      if (gameKeys.ArrowRight) { p2.x += speed * dt; p2.dir = 'right'; }
      if (gameKeys.ArrowUp && p2.onGround) { p2.vy = -245; p2.onGround = false; }
    } else {
      const target = items.reduce((best, it) => it.kind !== 'bomb' && (!best || Math.abs(it.x - p2.x) < Math.abs(best.x - p2.x)) ? it : best, null);
      if (target) {
        if (target.x < p2.x - 6) { p2.x -= speed * 0.55 * dt; p2.dir = 'left'; }
        else if (target.x > p2.x + 6) { p2.x += speed * 0.55 * dt; p2.dir = 'right'; }
      }
    }
    p1.x = clamp(p1.x, 28, 452); p2.x = clamp(p2.x, 28, 452);
    for (const p of [p1, p2]) {
      p.vy += 620 * dt;
      p.y += p.vy * dt;
      if (p.y >= 228) { p.y = 228; p.vy = 0; p.onGround = true; }
      p.frame = p.onGround ? (Math.floor(t * 8) % 2) : 0;
    }
    spawnT -= dt;
    if (spawnT <= 0) {
      spawnT = 0.52 - Math.min(0.22, (45 - gameTime) * 0.004);
      const roll = Math.random();
      const kind = roll < 0.2 ? 'heart' : roll < 0.45 ? 'bomb' : 'coin';
      items.push({ x: 42 + Math.random() * 396, y: 24 + Math.random() * 18, vy: 72 + Math.random() * 38, kind, spin: Math.random() * 6 });
    }
    for (const it of items) {
      it.y += it.vy * dt; it.spin += dt * 3;
      for (const p of [p1, p2]) {
        if (it.got) continue;
        if (Math.abs(it.x - p.x) < 15 && it.y > p.y - 34 && it.y < p.y + 3) {
          it.got = true;
          if (it.kind === 'bomb') { gameScore = Math.max(0, gameScore - 12); gameFlash = 0.35; if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err'); }
          else if (it.kind === 'heart') { gameScore += 25; if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok'); }
          else { gameScore += 10; if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('scan'); }
        }
      }
    }
    items = items.filter(it => !it.got && it.y < 236);
    if (gameFlash > 0) gameFlash -= dt;
  }

  function drawGame(time) {
    // фон консольной игры
    R(0, 0, 480, 270, '#7fc6d4');
    R(0, 0, 480, 8, '#4a6a82');
    for (let i = 0; i < 4; i++) ellipse(60 + i * 130, 44 + (i % 2) * 18, 38, 8, '#f4f4e8');
    R(0, 190, 480, 80, '#5b8f4a');
    R(0, 190, 480, 5, '#7ab86a');
    R(0, 238, 480, 32, '#4a753c');
    for (let i = 0; i < 10; i++) R(i * 52, 212, 22, 3, '#8ac47a');
    // платформы
    R(66, 178, 74, 8, '#8a6a46');
    R(330, 168, 84, 8, '#8a6a46');
    // предметы
    for (const it of items) {
      if (it.kind === 'coin') {
        ellipse(it.x, it.y, 7, 7, '#ffd98a');
        ellipse(it.x, it.y, 5, 5, '#e8b45a');
        R(it.x - 1, it.y - 3, 2, 6, '#fff0b0');
      } else if (it.kind === 'heart') {
        heart(it.x, it.y, 1.4, '#ff6a8a');
      } else {
        ellipse(it.x, it.y, 7, 8, '#1b2026');
        R(it.x - 1, it.y - 10, 2, 4, '#8a5a32');
        R(it.x + 1, it.y - 12, 3, 2, '#ffb040');
        R(it.x - 2, it.y - 2, 2, 2, '#ff5a4a');
      }
    }
    // игроки
    if (mode === 'over') {
      c.globalAlpha = 0.55; R(0, 0, 480, 270, '#0a1119'); c.globalAlpha = 1;
      c.textAlign = 'center';
      c.font = '700 20px "Pixelify Sans", "Golos Text", sans-serif';
      c.fillStyle = '#ffd98a'; c.fillText(L().over, 240, 116);
      c.font = '700 13px "Golos Text", sans-serif';
      c.fillStyle = '#fff4d8'; c.fillText(L().score + ': ' + gameScore, 240, 142);
      c.font = '600 9px "Golos Text", sans-serif';
      c.fillStyle = '#cfe6ff'; c.fillText(L().again, 240, 160);
      c.textAlign = 'left';
      return;
    }
    drawPlayer(p1, ALICE, false);
    drawPlayer(p2, ROBERT, true);
    // HUD
    R(8, 8, 152, 22, 'rgba(8,14,21,.65)');
    R(174, 8, 88, 22, 'rgba(8,14,21,.65)');
    R(288, 8, 88, 22, 'rgba(8,14,21,.65)');
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillStyle = '#9fe0a8'; c.fillText(L().p1 + '  ' + (coopMode ? 'A D W' : 'A D W'), 14, 22);
    c.fillStyle = '#ffd98a'; c.fillText(L().score + ' ' + gameScore, 182, 22);
    c.fillStyle = '#cfe6ff'; c.fillText(Math.ceil(gameTime) + 's', 300, 22);
    c.fillStyle = coopMode ? '#9fd0e8' : '#8a9aa8'; c.fillText(L().p2 + (coopMode ? '  ← → ↑' : '  AI'), 296, 22);
    if (gameFlash > 0) { c.fillStyle = 'rgba(200,68,59,' + gameFlash + ')'; c.fillRect(0, 0, 480, 270); }
  }
  function drawPlayer(p, look, isP2) {
    window.GAME_ART.drawPerson(c, p.x, p.y, look, p.dir, p.frame, 1.25);
    R(p.x - 7, p.y + 2, 14, 2, 'rgba(0,0,0,.18)');
  }

  function plant(x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    R(-9, -3, 18, 7, '#e8d8b0');
    R(-8, 2, 16, 6, '#c8a878');
    R(-2, -20, 4, 20, '#5b8f4a');
    ellipse(-7, -18, 7, 5, '#5b8f4a');
    ellipse(6, -22, 8, 5, '#6aa85a');
    ellipse(0, -28, 7, 5, '#7ab86a');
    ellipse(-8, -27, 5, 4, '#6aa85a');
    ellipse(9, -17, 5, 4, '#5b8f4a');
    c.restore();
  }
  function drink(x, y) {
    R(x - 7, y - 10, 14, 15, '#f4ead6');
    R(x - 6, y - 8, 12, 3, '#c8443b');
    R(x - 1, y - 15, 2, 7, '#c8443b');
    R(x - 4, y - 1, 8, 3, '#8a6242');
  }
  function cat(x, y, time) {
    ellipse(x, y - 4, 12, 9, '#2a2a2e');
    ellipse(x + 4, y - 12, 7, 6, '#2a2a2e');
    R(x - 1, y - 18, 3, 4, '#2a2a2e');
    R(x + 7, y - 18, 3, 4, '#2a2a2e');
    R(x + 5, y - 12, 2, 2, '#ffe8a0');
    R(x + 9, y - 12, 2, 2, '#ffe8a0');
    R(x - 4, y - 2, 3, 5, '#2a2a2e');
    R(x + 6, y - 2, 3, 5, '#2a2a2e');
    c.strokeStyle = '#2a2a2e'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - 10, y - 2); c.quadraticCurveTo(x - 18, y - 14, x - 12, y - 22); c.stroke();
  }

  function controller(x, y) {
    R(x - 7, y, 14, 6, '#2a3038');
    R(x - 5, y + 1, 3, 3, '#5bd1c8');
    R(x + 3, y + 2, 2, 2, '#e8b45a');
    R(x - 2, y + 3, 4, 2, '#1b2026');
  }
  function heart(x, y, s, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y + 3 * s);
    c.bezierCurveTo(x - 6 * s, y - 2 * s, x - 4 * s, y - 8 * s, x, y - 4 * s);
    c.bezierCurveTo(x + 4 * s, y - 8 * s, x + 6 * s, y - 2 * s, x, y + 3 * s);
    c.fill();
  }

  function drawTVGame(x, y, w, h, time) {
    const half = Math.floor(h / 2);
    splitWorld(x, y, w, half, '#9fd0e8', '#5b8f4a', '#c8443b', time, 0);
    splitWorld(x, y + half, w, h - half, '#7fc6d4', '#6a9e58', '#3d6c99', time, 2);
    R(x, y + half, w, 2, '#20262a');
    c.font = '700 6px "Golos Text", sans-serif';
    c.textAlign = 'left';
    c.fillStyle = '#ffe8b0';
    c.fillText(scoreA + ' : ' + scoreR, x + 5, y + 9);
    c.fillStyle = '#ffd98a';
    c.fillText('P1', x + 5, y + 18);
    c.fillStyle = '#cfe6ff';
    c.fillText('P2', x + w - 15, y + 18);
    c.textAlign = 'left';
  }
  function splitWorld(x, y, w, h, sky, ground, avatar, time, offset) {
    R(x, y, w, h, sky);
    const gy = y + Math.round(h * 0.55);
    R(x, gy, w, h - (gy - y), ground);
    R(x, gy - 2, w, 2, '#7ab86a');
    // облака/горы
    for (let i = 0; i < 3; i++) ellipse(x + 30 + i * 64, y + 14 + (i % 2) * 6, 16, 5, '#f4f4e8');
    R(x + 20, gy - 10, 26, 8, '#8a6a46');
    R(x + w - 70, gy - 8, 34, 7, '#7a5a3a');
    // герой
    const ax = x + 20 + ((Math.sin(time * 1.5 + offset) + 1) / 2) * (w - 40);
    R(ax - 5, gy - 12, 10, 8, avatar);
    R(ax - 3, gy - 17, 6, 6, '#f0c9a5');
    R(ax - 4, gy - 18, 8, 2, '#2a201a');
    R(ax - 6, gy - 4, 4, 4, '#1b2026');
    R(ax + 2, gy - 4, 4, 4, '#1b2026');
    // прицел
    const cx = x + w / 2 + Math.sin(time * 0.9 + offset) * 26;
    const cy = y + h / 2 + Math.cos(time * 1.1 + offset) * 8;
    c.strokeStyle = 'rgba(255,80,80,.8)'; c.lineWidth = 1;
    c.beginPath(); c.arc(cx, cy, 5, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(cx - 8, cy); c.lineTo(cx + 8, cy); c.moveTo(cx, cy - 8); c.lineTo(cx, cy + 8); c.stroke();
  }

  window.addEventListener('keydown', e => {
    if (!active || mode !== 'play') return;
    if (['KeyA', 'KeyD', 'KeyW', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(e.code)) {
      e.preventDefault();
      gameKeys[e.code] = true;
    }
  });
  window.addEventListener('keyup', e => {
    if (['KeyA', 'KeyD', 'KeyW', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(e.code)) gameKeys[e.code] = false;
  });
  if (window.UFA_I18N) window.UFA_I18N.onChange(() => {
    if (!active) return;
    kickerEl.textContent = L().kicker;
    titleEl.textContent = coopMode ? L().coopTitle : L().title;
    restartBtn.textContent = mode === 'room' ? L().play : L().again;
    closeBtn.textContent = L().close;
    if (mode === 'play') lineEl.textContent = L().playHint;
  });

  window.GAME_CONSOLE = { open, abort, get active() { return active; } };
})();
