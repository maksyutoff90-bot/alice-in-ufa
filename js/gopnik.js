/* =========================================================
   СОБЫТИЕ: ГОПНИКИ В ТЁМНОМ УГЛУ
   ========================================================= */
(function () {
  'use strict';

  const W = 384, H = 240;
  const screen = document.getElementById('gopnikScreen');
  const canvas = document.getElementById('gopnikCanvas');
  const ctx = canvas.getContext('2d');
  const textEl = document.getElementById('gopnikText');
  const choicesEl = document.getElementById('gopnikChoices');
  const qteEl = document.getElementById('gopnikQte');
  const barEl = document.querySelector('.gopnik-bar');
  const zoneEl = document.getElementById('gopnikZone');
  const markerEl = document.getElementById('gopnikMarker');
  const tapBtn = document.getElementById('gopnikTap');
  const closeBtn = document.getElementById('gopnikClose');

  const ALICE = {
    skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', glasses: 'white', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8',
    coat: '#d9a64f', scarf: '#c8443b', hatType: 'none',
    pants: '#2f3d4d', pin: 'heart', noStar: true
  };
  const THUGS = [
    { coat: '#3c4a55', pants: '#222a31', hat: '#1b2026', skin: '#e0b08a' },
    { coat: '#4a2f38', pants: '#242026', hat: '#2a201a', skin: '#dda87e' },
    { coat: '#3f4a3a', pants: '#222a22', hat: '#1b241b', skin: '#e8bb91' }
  ];

  let active = false;
  let phase = 'cutscene';
  let api = null;
  let money = 0;
  let raf = 0;
  let started = 0;
  let last = 0;
  let choiceTimer = null;
  let qte = null;
  let marker = 0;
  let markerDir = 1;
  let resolved = false;
  let T = (k, v) => window.I18N ? window.I18N.t(k, v) : k;

  function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function P(x, y, c) { R(x, y, 1, 1, c); }

  function open(options) {
    active = true;
    api = options || {};
    money = api.money || 0;
    phase = 'cutscene';
    resolved = false;
    qte = null;
    started = performance.now();
    last = 0;
    screen.hidden = false;
    choicesEl.innerHTML = '';
    qteEl.hidden = true;
    closeBtn.hidden = true;
    textEl.textContent = T('gopnik.meet');
    draw(0);
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    if (choiceTimer) clearTimeout(choiceTimer);
    choiceTimer = setTimeout(showChoices, 2300);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
  }

  function stop() {
    active = false;
    resolved = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (choiceTimer) { clearTimeout(choiceTimer); choiceTimer = null; }
  }

  function loop(now) {
    if (!active) return;
    const t = (now - started) / 1000;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (phase === 'qte' && qte) {
      marker += markerDir * qte.speed * dt;
      if (marker >= 1) { marker = 1; markerDir = -1; }
      if (marker <= 0) { marker = 0; markerDir = 1; }
      markerEl.style.left = (marker * 100) + '%';
      qte.left -= dt;
      if (qte.left <= 0) resolveQte(false);
    }
    draw(t);
    raf = requestAnimationFrame(loop);
  }

  function showChoices() {
    if (!active) return;
    phase = 'choice';
    textEl.textContent = T('gopnik.meet');
    choicesEl.innerHTML = '';
    if (money >= 50) {
      addChoice(T('gopnik.pay'), () => {
        money -= 50;
        if (api.onMoney) api.onMoney(-50);
        resolved = true;
        showResult(T('gopnik.payResult'), T('gopnik.lose'));
      }, true);
    }
    addChoice(T('gopnik.run'), () => startQte('run'), false);
    addChoice(T('gopnik.fight'), () => startQte('fight'), false);
    if (money < 50) {
      const note = document.createElement('p');
      note.className = 'gopnik-too-poor';
      note.textContent = T('gopnik.tooPoor');
      choicesEl.appendChild(note);
    }
  }

  function addChoice(label, fn, primary) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + (primary ? 'primary' : 'ghost') + ' small';
    b.textContent = label;
    b.addEventListener('click', fn);
    choicesEl.appendChild(b);
  }

  function startQte(kind) {
    phase = 'qte';
    resolved = false;
    qte = {
      kind,
      speed: kind === 'run' ? 0.95 : 1.35,
      left: 5,
      zoneStart: 0.32 + Math.random() * 0.3,
      zoneW: kind === 'run' ? 0.22 : 0.13
    };
    marker = 0;
    markerDir = 1;
    choicesEl.innerHTML = '';
    qteEl.hidden = false;
    closeBtn.hidden = true;
    tapBtn.textContent = kind === 'run' ? (window.I18N && window.I18N.lang === 'en' ? 'Jump!' : 'Прыгнуть!') : T('gopnik.strike');
    textEl.textContent = kind === 'run' ? T('gopnik.runHint') : T('gopnik.fightHint');
    zoneEl.style.left = (qte.zoneStart * 100) + '%';
    zoneEl.style.width = (qte.zoneW * 100) + '%';
    markerEl.style.left = '0%';
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
  }

  function tapQte() {
    if (phase !== 'qte' || !qte) return;
    const hit = marker >= qte.zoneStart && marker <= qte.zoneStart + qte.zoneW;
    resolveQte(hit);
  }

  function resolveQte(hit) {
    if (!qte || resolved) return;
    resolved = true;
    const kind = qte.kind;
    qteEl.hidden = true;
    if (kind === 'run') {
      if (hit) {
        showResult(T('gopnik.runWin'), T('gopnik.escape'));
      } else {
        money = Math.max(0, money - 30);
        if (api.onMoney) api.onMoney(-30);
        showResult(T('gopnik.runLose'), T('gopnik.lose'));
      }
    } else {
      if (hit) {
        money += 30;
        if (api.onMoney) api.onMoney(30);
        if (api.onXp) api.onXp(3);
        showResult(T('gopnik.fightWin'), T('gopnik.escape'));
      } else {
        money = Math.max(0, money - 40);
        if (api.onMoney) api.onMoney(-40);
        showResult(T('gopnik.fightLose'), T('gopnik.lose'));
      }
    }
    qte = null;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(hit ? 'ok' : 'err');
  }

  function showResult(text, sub) {
    phase = 'result';
    textEl.textContent = text;
    choicesEl.innerHTML = '';
    qteEl.hidden = true;
    closeBtn.hidden = false;
    if (sub) {
      const s = document.createElement('p');
      s.className = 'gopnik-sub';
      s.textContent = sub;
      choicesEl.appendChild(s);
    }
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('stamp');
  }

  function finish() {
    if (!active) return;
    stop();
    screen.hidden = true;
    if (api && api.onExit) api.onExit();
  }

  function draw(t) {
    ctx.imageSmoothingEnabled = false;
    // ночное небо и переулок
    R(0, 0, W, H, '#060b12');
    R(0, 0, W, 150, '#0a111b');
    // кирпичная стена
    for (let y = 0; y < 150; y += 10) {
      for (let x = (y % 20 ? 8 : 0); x < W; x += 18) {
        R(x, y, 16, 8, (x + y) % 36 === 0 ? '#1a222c' : '#151c25');
        R(x, y, 16, 1, '#202a35');
      }
    }
    // граффити
    ctx.globalAlpha = 0.5;
    R(56, 58, 42, 12, '#7b3f8c');
    R(60, 62, 30, 4, '#c9a0d8');
    R(278, 40, 50, 18, '#3f7b8c');
    R(284, 46, 12, 6, '#9fd0e8');
    R(300, 46, 22, 6, '#9fd0e8');
    ctx.globalAlpha = 1;
    // мусорный бак
    R(28, 128, 52, 34, '#24312b');
    R(24, 124, 60, 6, '#33443a');
    R(36, 138, 36, 3, '#1a241f');
    R(0, 162, W, 6, '#121a20');
    // фонарь
    R(316, 40, 3, 118, '#2b3a46');
    R(310, 36, 15, 3, '#2b3a46');
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#ffe2a0';
    ctx.beginPath(); ctx.moveTo(317, 42); ctx.lineTo(270, 166); ctx.lineTo(364, 166); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    R(313, 38, 9, 7, '#3a2a20');
    R(315, 40, 5, 4, '#ffd98a');
    // земля
    R(0, 168, W, 72, '#10161c');
    R(0, 168, W, 2, '#1d2933');
    for (let i = 0; i < 28; i++) P((i * 47) % W, 176 + (i * 13) % 50, '#1b242c');
    // лужа
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#24455e';
    ctx.beginPath(); ctx.ellipse(230, 214, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // Элис
    const ax = 140, ay = 220;
    window.GAME_ART.drawPerson(ctx, ax, ay, ALICE, 'right', 0, 1.4, {});
    // тени гопников
    const appear = Math.max(0, Math.min(1, (t - 0.4) / 1.2));
    for (let i = 0; i < 3; i++) {
      const baseX = 222 + i * 46 + (1 - appear) * 190;
      const baseY = 222 - (i === 1 ? 0 : 4);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(baseX, baseY - 1, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      drawGopnik(baseX, baseY, THUGS[i], i, t);
    }
    // заголовок-штамп
    if (phase === 'cutscene') {
      ctx.globalAlpha = 0.9;
      const title = T('gopnik.title').toUpperCase();
      const sub = T('gopnik.kicker').toUpperCase();
      R(12, 12, 162, 30, 'rgba(9,15,22,.8)');
      R(12, 12, 4, 30, '#c8443b');
      text(title, 26, 31, 16, '#e88a7d', 'left');
      text(sub, 26, 41, 6, '#e8b45a', 'left');
      ctx.globalAlpha = 1;
    }
    // вспышка
    if (phase === 'result') { ctx.globalAlpha = 0.12; R(0, 0, W, H, 'rgba(255,226,160,.4)'); ctx.globalAlpha = 1; }
  }

  function drawGopnik(x, y, th, idx, t) {
    const bob = Math.round(Math.sin(t * 3 + idx) * 1);
    if (idx === 2) {
      // на корточках
      R(x - 8, y - 12 + bob, 16, 10, th.coat);
      R(x - 8, y - 12 + bob, 3, 10, '#1b2026');
      R(x + 5, y - 12 + bob, 3, 10, '#1b2026');
      R(x - 6, y - 3, 5, 4, th.pants);
      R(x + 2, y - 3, 5, 4, th.pants);
      R(x - 4, y - 20 + bob, 9, 8, th.skin);
      R(x - 5, y - 22 + bob, 11, 4, th.hat);
      R(x - 1, y - 19 + bob, 1, 1, '#2a201a');
      R(x + 2, y - 19 + bob, 1, 1, '#2a201a');
      // полоски
      R(x - 8, y - 8 + bob, 16, 1, '#f4ead6');
      return;
    }
    // стоящий в спортивках
    R(x - 6, y - 24 + bob, 12, 16, th.coat);
    R(x - 6, y - 24 + bob, 2, 16, '#f4ead6');
    R(x + 4, y - 24 + bob, 2, 16, '#f4ead6');
    R(x - 5, y - 8, 4, 8, th.pants);
    R(x + 1, y - 8, 4, 8, th.pants);
    R(x - 5, y - 1, 4, 2, '#1b2026');
    R(x + 1, y - 1, 4, 2, '#1b2026');
    R(x - 4, y - 32 + bob, 8, 8, th.skin);
    R(x - 5, y - 34 + bob, 10, 4, th.hat);
    R(x - 3, y - 30 + bob, 1, 1, '#2a201a');
    R(x + 2, y - 30 + bob, 1, 1, '#2a201a');
    // сигарета
    if (idx === 0) { R(x + 4, y - 28 + bob, 3, 1, '#f4ead6'); P(x + 7, y - 28 + bob, '#ff7a5e'); }
  }

  function text(str, x, y, size, color, align) {
    ctx.fillStyle = color || '#f4ead6';
    ctx.font = 'bold ' + size + 'px "Pixelify Sans", sans-serif';
    ctx.textAlign = align || 'center';
    ctx.fillText(str, x, y);
  }

  tapBtn.addEventListener('click', tapQte);
  closeBtn.addEventListener('click', finish);
  window.addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.code === 'Space' || e.key === ' ' || e.code === 'Enter' || e.key === 'Enter') {
      if (phase === 'qte') { e.preventDefault(); tapQte(); }
      else if (phase === 'result') { e.preventDefault(); finish(); }
    }
  });

  window.GAME_GOPNIK = {
    open, stop,
    get active() { return active; },
    get phase() { return phase; }
  };

  // iPhone: prevent page scroll while playing the QTE
  tapBtn.addEventListener('pointerdown', (e) => e.preventDefault());
})();
