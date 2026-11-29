/* =========================================================
   ФРУКТОВЫЙ АВТОМАТ — ночной клуб «Неон»
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('slotsScreen');
  const cv = document.getElementById('slotsCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const moneyEl = document.getElementById('slotsMoney');
  const resultEl = document.getElementById('slotsResult');
  const spinBtn = document.getElementById('slotsSpin');
  const leaveBtn = document.getElementById('slotsLeave');
  const closeBtn = document.getElementById('slotsClose');
  const hintEl = document.getElementById('slotsHint');
  const kickerEl = document.getElementById('slotsKicker');
  const titleEl = document.getElementById('slotsTitle');

  const T = (k, v) => window.UFA_I18N ? window.UFA_I18N.t(k, v) : k;
  const BET = 100;
  const SYMS = ['cherry', 'lemon', 'grape', 'melon', 'bell', 'seven', 'banana'];
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const P = (x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const ellipse = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };

  let active = false, spinning = false, opts = null;
  let t = 0, spinT = 0, stopAt = [0, 0, 0], reels = ['cherry', 'lemon', 'grape'];
  let target = ['cherry', 'lemon', 'grape'];
  let payout = 0, jackpot = false, flash = 0, winFlash = 0;
  let coins = [];
  let raf = 0, last = 0;

  function open(o) {
    active = true; opts = o || {};
    spinning = false; t = 0; spinT = 0; payout = 0; jackpot = false;
    flash = 0; winFlash = 0; coins = [];
    reels = [randSym(), randSym(), randSym()];
    target = reels.slice();
    resultEl.textContent = '';
    resultEl.className = 'slots-result';
    screen.hidden = false;
    kickerEl.textContent = T('slot.kicker');
    titleEl.textContent = T('slot.title');
    leaveBtn.textContent = T('slot.leave');
    updateButtons();
    updateMoney();
    hintEl.textContent = T('slot.jackpotChance') + ' · ' + T('slot.bet');
    if (raf) cancelAnimationFrame(raf);
    last = 0; raf = requestAnimationFrame(loop);
  }
  function close() {
    if (!active) return;
    if (spinning) return;
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    const f = opts && opts.onExit; opts = null;
    if (f) f();
  }
  function abort() {
    active = false; spinning = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true; opts = null;
  }
  function updateMoney() {
    if (opts && opts.getMoney) moneyEl.textContent = '$' + Math.floor(opts.getMoney());
  }
  function updateButtons() {
    const money = opts && opts.getMoney ? opts.getMoney() : 0;
    spinBtn.textContent = spinning ? T('slot.spinning') : T('slot.spin');
    spinBtn.disabled = spinning || money < BET;
    leaveBtn.disabled = spinning;
    closeBtn.disabled = spinning;
  }
  function say(text, cls) {
    resultEl.textContent = text;
    resultEl.className = 'slots-result' + (cls ? ' ' + cls : '');
  }
  function randSym() {
    return SYMS[Math.floor(Math.random() * (SYMS.length - 1))];
  }
  function roll() {
    const r = Math.random();
    if (r < 0.05) return { syms: ['banana', 'banana', 'banana'], payout: 5000, jackpot: true };
    if (r < 0.30) {
      const f = randSym();
      return { syms: [f, f, f], payout: 250, jackpot: false };
    }
    let a = randSym(), b = randSym(), d = randSym();
    if (a === b && b === d) b = randSym();
    return { syms: [a, b, d], payout: 0, jackpot: false };
  }
  function spin() {
    if (!active || spinning) return;
    if (!opts || !opts.spend || !opts.spend(BET)) {
      say(T('slot.noMoney'), '');
      updateButtons();
      return;
    }
    const res = roll();
    target = res.syms;
    payout = res.payout;
    jackpot = res.jackpot;
    spinning = true; spinT = 0; winFlash = 0;
    stopAt = [0.75, 1.15, 1.55];
    reels = [randSym(), randSym(), randSym()];
    coins = [{ x: 180, y: 10, vy: 0, phase: 'drop', life: 1, max: 1 }];
    say(T('slot.spinning'), '');
    updateButtons();
    updateMoney();
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('reel');
  }
  function finishSpin() {
    spinning = false;
    reels = target.slice();
    if (payout > 0 && opts && opts.win) opts.win(payout);
    if (jackpot) {
      say(T('slot.jackpot'), 'jackpot');
      flash = 1.4; winFlash = 2.2;
      spawnBurst(30);
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('jackpot');
    } else if (payout > 0) {
      say(T('slot.win', { n: payout }), 'win');
      winFlash = 1.2;
      spawnBurst(16);
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
    } else {
      say(T('slot.lose'), '');
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
    }
    updateMoney();
    updateButtons();
  }
  function spawnBurst(n) {
    for (let i = 0; i < n; i++) {
      coins.push({
        x: 180 + (Math.random() - 0.5) * 20,
        y: 60,
        vx: (Math.random() - 0.5) * 260,
        vy: -120 - Math.random() * 180,
        life: 1.1 + Math.random() * 0.5,
        max: 1.6,
        phase: 'burst'
      });
    }
  }

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; t += dt;
    if (spinning) {
      spinT += dt;
      for (let i = 0; i < 3; i++) {
        if (spinT < stopAt[i]) {
          reels[i] = SYMS[Math.floor(t * 18 + i * 2) % (SYMS.length - 1)];
        } else {
          reels[i] = target[i];
        }
      }
      if (spinT >= stopAt[2] + 0.12) finishSpin();
    }
    if (flash > 0) flash -= dt;
    if (winFlash > 0) winFlash -= dt;
    for (let i = coins.length - 1; i >= 0; i--) {
      const co = coins[i];
      if (co.phase === 'drop') {
        co.vy += 520 * dt;
        co.y += co.vy * dt;
        if (co.y >= 174) {
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('coin');
          coins.splice(i, 1);
          continue;
        }
      } else {
        co.life -= dt;
        co.vy += 620 * dt;
        co.x += co.vx * dt;
        co.y += co.vy * dt;
        if (co.life <= 0 || co.y > 230) coins.splice(i, 1);
      }
    }
    if (spinning) updateButtons();
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  }

  function fruit(x, y, type, s) {
    s = s || 1;
    const u = 3 * s;
    if (type === 'cherry') {
      ellipse(x - u * 1.2, y + u * 0.6, u * 0.9, u * 0.9, '#e05a5a');
      ellipse(x + u * 1.2, y + u * 0.8, u * 0.9, u * 0.9, '#c8443b');
      R(x - u * 1.3, y - u * 1.4, u * 0.4, u * 1.8, '#4a7a3a');
      R(x + u * 0.9, y - u * 1.2, u * 0.4, u * 1.6, '#4a7a3a');
      R(x - u * 1.4, y - u * 1.6, u * 2.6, u * 0.4, '#4a7a3a');
    } else if (type === 'lemon') {
      ellipse(x, y, u * 1.4, u * 0.95, '#e8d05a');
      ellipse(x, y, u * 1.0, u * 0.6, '#f4e08a');
      R(x - u * 1.5, y - u * 0.15, u * 0.4, u * 0.3, '#8a7a2a');
      R(x + u * 1.1, y - u * 0.15, u * 0.4, u * 0.3, '#8a7a2a');
    } else if (type === 'grape') {
      for (let i = 0; i < 5; i++) {
        const gx = x + ((i % 3) - 1) * u * 0.9;
        const gy = y + (Math.floor(i / 3) - 0.4) * u * 0.9;
        ellipse(gx, gy, u * 0.6, u * 0.6, i % 2 ? '#8a5ad8' : '#7a4ac8');
      }
      R(x - u * 0.2, y - u * 1.5, u * 0.4, u * 0.8, '#4a7a3a');
    } else if (type === 'melon') {
      ellipse(x, y, u * 1.35, u * 1.0, '#5ad88a');
      for (let i = -1; i <= 1; i++) {
        c.strokeStyle = '#2a8a4a'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(x + i * u * 0.7, y - u * 0.8); c.lineTo(x + i * u * 0.7, y + u * 0.8); c.stroke();
      }
    } else if (type === 'bell') {
      c.fillStyle = '#e8c45a';
      c.beginPath();
      c.moveTo(x - u, y + u * 0.7);
      c.lineTo(x - u * 0.7, y - u * 0.8);
      c.lineTo(x + u * 0.7, y - u * 0.8);
      c.lineTo(x + u, y + u * 0.7);
      c.closePath(); c.fill();
      R(x - u * 1.2, y + u * 0.7, u * 2.4, u * 0.35, '#b8942a');
      P(x, y + u * 1.0, '#b8942a');
    } else if (type === 'seven') {
      c.fillStyle = '#e05a5a';
      R(x - u * 1.1, y - u * 1.1, u * 2.2, u * 0.5, '#e05a5a');
      R(x + u * 0.4, y - u * 0.8, u * 0.5, u * 2.0, '#e05a5a');
      R(x - u * 0.3, y - u * 0.2, u * 0.6, u * 0.5, '#e05a5a');
    } else if (type === 'banana') {
      c.strokeStyle = '#ffd85a';
      c.lineWidth = Math.max(2, 2.4 * s);
      c.beginPath();
      c.arc(x, y - u * 0.4, u * 1.3, 0.25 * Math.PI, 0.8 * Math.PI);
      c.stroke();
      c.strokeStyle = '#fff0a0';
      c.lineWidth = Math.max(1, 1 * s);
      c.beginPath();
      c.arc(x, y - u * 0.5, u * 1.3, 0.3 * Math.PI, 0.75 * Math.PI);
      c.stroke();
      P(x + u * 1.2, y + u * 0.9, '#8a6a2a');
    }
  }

  function draw(time) {
    R(0, 0, 360, 220, '#0c0914');
    // стена клуба
    for (let i = 0; i < 12; i++) R(0, i * 18, 360, 1, 'rgba(90,216,255,.035)');
    // корпус автомата
    R(56, 16, 248, 190, '#120a1e');
    R(58, 18, 244, 186, '#2a1238');
    R(58, 18, 244, 3, '#8a3a9a');
    R(58, 200, 244, 4, '#1a0a14');
    // верхняя вывеска
    c.fillStyle = '#ff9ad8';
    c.font = '700 15px "Pixelify Sans", "Golos Text", sans-serif';
    c.textAlign = 'center';
    c.fillText('FRUIT JACKPOT', 180, 38);
    // рамка экрана
    R(78, 48, 204, 86, '#0a0612');
    R(80, 50, 200, 82, '#1a0e24');
    // барабаны
    for (let i = 0; i < 3; i++) {
      const rx = 92 + i * 64;
      R(rx, 56, 52, 70, '#2a1238');
      R(rx + 2, 58, 48, 66, '#1a1020');
      R(rx + 2, 58, 48, 2, '#4a2058');
      R(rx + 2, 122, 48, 2, '#0c0612');
      const sym = reels[i];
      const shake = spinning && spinT < stopAt[i] ? Math.sin(time * 60 + i) * 2 : 0;
      fruit(rx + 26, 94 + shake, sym, 2.8);
      if (spinning && spinT < stopAt[i]) {
        c.globalAlpha = 0.2;
        R(rx + 2, 58, 48, 66, '#5ad8ff');
        c.globalAlpha = 1;
      }
      R(rx, 56, 52, 2, '#8a3a9a');
      R(rx, 124, 52, 2, '#8a3a9a');
    }
    // линия выигрыша
    const lineOn = !spinning && payout > 0;
    c.fillStyle = lineOn ? (jackpot ? '#ffd85a' : '#8affc8') : 'rgba(224,90,143,.35)';
    R(84, 90, 192, 2, c.fillStyle);
    if (lineOn && Math.sin(time * 10) > 0) {
      c.globalAlpha = 0.3; R(84, 86, 192, 10, c.fillStyle); c.globalAlpha = 1;
    }
    // панель
    R(78, 140, 204, 48, '#3a1a4a');
    R(80, 142, 200, 44, '#4a2058');
    c.fillStyle = '#ffd98a';
    c.font = '700 10px "Golos Text", sans-serif';
    c.fillText(T('slot.bet'), 130, 158);
    c.fillStyle = '#8affc8';
    c.font = '700 12px "Pixelify Sans", "Golos Text", sans-serif';
    c.fillText('$' + payout, 130, 174);
    // монетоприёмник
    R(196, 150, 54, 24, '#1a0a14');
    R(200, 154, 46, 16, '#e8c45a');
    R(210, 160, 26, 5, '#2a1a10');
    R(206, 154, 4, 16, '#b8942a');
    // рычаг
    R(304, 58, 6, 74, '#8a939c');
    R(304, 58, 2, 74, '#d8e0e8');
    ellipse(308, 54, 7, 7, '#e05a5a');
    ellipse(306, 52, 4, 4, '#ff9a8a');
    // лампы
    for (let i = 0; i < 8; i++) {
      const on = (Math.floor(time * 6) + i) % 3 === 0;
      const col = jackpot && winFlash > 0 ? '#ffd85a' : (i % 2 ? '#5ad8ff' : '#e05a8f');
      R(64 + i * 29, 204, 5, 3, on ? col : '#3a1a4a');
    }
    // монеты
    for (const co of coins) {
      if (co.phase === 'drop') {
        ellipse(co.x, co.y, 4, 4, '#e8c45a');
        ellipse(co.x, co.y, 2, 2, '#fff0a0');
      } else {
        c.globalAlpha = Math.max(0, co.life / co.max);
        ellipse(co.x, co.y, 3, 3, '#e8c45a');
        ellipse(co.x, co.y, 1, 1, '#fff0a0');
        c.globalAlpha = 1;
      }
    }
    // вспышка джекпота
    if (flash > 0) {
      c.globalAlpha = Math.min(0.5, flash * 0.4);
      R(0, 0, 360, 220, '#ffe8a0');
      c.globalAlpha = 1;
      c.fillStyle = '#ff4a8a';
      c.font = '700 26px "Pixelify Sans", "Golos Text", sans-serif';
      c.fillText('JACKPOT!', 180 + Math.sin(time * 30) * 2, 82);
    }
    c.textAlign = 'left';
  }

  spinBtn.addEventListener('click', spin);
  leaveBtn.addEventListener('click', close);
  closeBtn.addEventListener('click', close);
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (!spinning) spin();
    } else if (e.code === 'Escape') {
      e.preventDefault();
      close();
    }
  });
  if (window.UFA_I18N) window.UFA_I18N.onChange(() => {
    if (!active) return;
    kickerEl.textContent = T('slot.kicker');
    titleEl.textContent = T('slot.title');
    leaveBtn.textContent = T('slot.leave');
    spinBtn.textContent = spinning ? T('slot.spinning') : T('slot.spin');
    hintEl.textContent = T('slot.jackpotChance') + ' · ' + T('slot.bet');
  });

  window.GAME_SLOTS = { open, abort, get active() { return active; }, get spinning() { return spinning; } };
})();
