/* =========================================================
   МАКИЯЖ — мини-игра визажиста
   ========================================================= */
(function () {
  'use strict';
  const T = (k, v) => window.UFA_I18N ? window.UFA_I18N.t(k, v) : k;
  const screen = document.getElementById('makeupScreen');
  const canvas = document.getElementById('makeupCanvas');
  const ctx = canvas.getContext('2d');
  const eyebrow = document.getElementById('makeupEyebrow');
  const title = document.getElementById('makeupTitle');
  const clientEl = document.getElementById('makeupClient');
  const briefEl = document.getElementById('makeupBrief');
  const palettesEl = document.getElementById('makeupPalettes');
  const stepEl = document.getElementById('makeupStep');
  const barEl = document.querySelector('.makeup-bar');
  const zoneEl = document.getElementById('makeupZone');
  const markerEl = document.getElementById('makeupMarker');
  const actionBtn = document.getElementById('makeupAction');
  const resultActions = document.getElementById('makeupResultActions');
  const exitBtn = document.getElementById('makeupExit');
  const footEl = document.getElementById('makeupFoot');

  const BASES = [
    { id: 'light', color: '#f5d7bd' },
    { id: 'medium', color: '#e8bb91' },
    { id: 'tan', color: '#c98d63' }
  ];
  const SHADOWS = [
    { id: 'rose', color: '#d98a9a' }, { id: 'peach', color: '#e8a47e' },
    { id: 'plum', color: '#8a4a7a' }, { id: 'gold', color: '#d9b45a' },
    { id: 'blue', color: '#4a7ac0' }
  ];
  const LIPS = [
    { id: 'nude', color: '#c98d7a' }, { id: 'red', color: '#c8283b' },
    { id: 'pink', color: '#e08a9a' }, { id: 'coral', color: '#e8644a' },
    { id: 'berry', color: '#8a2a5a' }
  ];
  const CLIENTS = [
    { id: 'aliya', name: { ru: 'Алия', en: 'Aliya' }, style: { ru: 'вечерний', en: 'evening' }, skin: '#e8bb91', hair: '#2e211b', eye: '#3a2a20', correct: { base: 'medium', shadow: 'plum', lip: 'red' }, brief: { ru: 'Вечерний образ: сливовые тени, красная помада, средний тон.', en: 'Evening look: plum eyeshadow, red lipstick, medium base.' } },
    { id: 'kamila', name: { ru: 'Камила', en: 'Kamila' }, style: { ru: 'естественный', en: 'natural' }, skin: '#f2cba8', hair: '#5a3a26', eye: '#5b4128', correct: { base: 'light', shadow: 'peach', lip: 'nude' }, brief: { ru: 'Дневной образ: персиковые тени, нюдовая помада, светлый тон.', en: 'Day look: peach eyeshadow, nude lipstick, light base.' } },
    { id: 'dinara', name: { ru: 'Динара', en: 'Dinara' }, style: { ru: 'свадебный', en: 'bridal' }, skin: '#f0c9a5', hair: '#241a18', eye: '#3a2a20', correct: { base: 'light', shadow: 'rose', lip: 'pink' }, brief: { ru: 'Свадебный образ: розовые тени, розовая помада, светлый тон.', en: 'Bridal look: rose eyeshadow, pink lipstick, light base.' } },
    { id: 'leila', name: { ru: 'Лейла', en: 'Leila' }, style: { ru: 'фотосъёмка', en: 'photo shoot' }, skin: '#c98d63', hair: '#1b1512', eye: '#2a201a', correct: { base: 'medium', shadow: 'gold', lip: 'coral' }, brief: { ru: 'Фотообраз: золотые тени, коралловая помада, средний тон.', en: 'Photo look: gold eyeshadow, coral lipstick, medium base.' } },
    { id: 'gulnara', name: { ru: 'Гульнара', en: 'Gulnara' }, style: { ru: 'яркий', en: 'bold' }, skin: '#dda87e', hair: '#3b2a20', eye: '#4a3324', correct: { base: 'tan', shadow: 'blue', lip: 'berry' }, brief: { ru: 'Яркий образ: синие тени, ягодная помада, тёплый тон.', en: 'Bold look: blue eyeshadow, berry lipstick, warm base.' } }
  ];

  let active = false, api = null, clients = [], index = 0, phase = 'choose', selected = null, score = 0, hits = 0, totalPay = 0, delay = 0;
  let marker = 0, dir = 1, raf = 0, last = 0, step = 0, timer = 0, results = [];

  function L(o) { return o && (o[window.UFA_I18N.lang] || o.ru) || ''; }
  function swatch(list, id) { return list.find(c => c.id === id) || list[0]; }
  function client() { return clients[index]; }

  function open(opts) {
    active = true; api = opts || {};
    clients = opts.clients && opts.clients.length ? opts.clients : [CLIENTS[0]];
    index = 0; totalPay = 0; results = [];
    screen.hidden = false;
    eyebrow.textContent = T('makeup.eyebrow');
    title.textContent = T('makeup.title');
    footEl.textContent = T('makeup.choose');
    if (raf) cancelAnimationFrame(raf);
    startClient();
    raf = requestAnimationFrame(loop);
  }

  function startClient() {
    phase = 'choose';
    selected = { base: null, shadow: null, lip: null };
    score = 0; hits = 0; marker = 0; dir = 1; step = 0; timer = 0; delay = 0;
    resultActions.hidden = true;
    actionBtn.hidden = false;
    actionBtn.disabled = false;
    actionBtn.textContent = T('makeup.apply');
    barEl.style.display = 'none';
    zoneEl.style.display = 'none';
    markerEl.style.display = 'none';
    const c = client();
    clientEl.textContent = T('makeup.client', { name: L(c.name), style: L(c.style) });
    briefEl.textContent = L(c.brief);
    stepEl.textContent = T('makeup.choose');
    renderPalettes();
    drawFace();
  }

  function renderPalettes() {
    palettesEl.innerHTML = '';
    [['base', T('makeup.base'), BASES], ['shadow', T('makeup.shadow'), SHADOWS], ['lip', T('makeup.lip'), LIPS]].forEach(([key, label, list]) => {
      const row = document.createElement('div');
      row.className = 'makeup-row';
      const name = document.createElement('span');
      name.className = 'makeup-label';
      name.textContent = label;
      row.appendChild(name);
      list.forEach(col => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'makeup-swatch' + (selected[key] === col.id ? ' on' : '');
        b.style.background = col.color;
        b.title = T('makeup.color.' + col.id);
        b.setAttribute('aria-label', T('makeup.color.' + col.id));
        b.addEventListener('click', () => {
          selected[key] = col.id;
          renderPalettes();
          drawFace();
        });
        row.appendChild(b);
      });
      palettesEl.appendChild(row);
    });
  }

  function drawFace() {
    const c = client();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 200, 240);
    // фон
    const g = ctx.createLinearGradient(0, 0, 0, 240);
    g.addColorStop(0, '#2a1f2e'); g.addColorStop(1, '#0d1722');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 200, 240);
    for (let i = 0; i < 24; i++) { ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect((i * 37) % 200, (i * 19) % 240, 1, 1); }
    // волосы
    ctx.fillStyle = c.hair; ctx.beginPath(); ctx.ellipse(100, 92, 60, 70, 0, 0, Math.PI * 2); ctx.fill();
    // шея и плечи
    ctx.fillStyle = shade(c.skin, -0.08); ctx.fillRect(84, 168, 32, 26);
    ctx.fillStyle = '#3d4a5a'; ctx.fillRect(52, 190, 96, 50);
    // лицо
    ctx.fillStyle = selected.base ? swatch(BASES, selected.base).color : c.skin;
    ctx.beginPath(); ctx.ellipse(100, 118, 43, 53, 0, 0, Math.PI * 2); ctx.fill();
    // блик
    ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(70, 84, 12, 8);
    // брови
    ctx.fillStyle = shade(c.hair, 0.08); ctx.fillRect(73, 102, 22, 3); ctx.fillRect(107, 102, 22, 3);
    // глаза
    ctx.fillStyle = '#f4ead6'; ctx.fillRect(74, 111, 20, 8); ctx.fillRect(108, 111, 20, 8);
    ctx.fillStyle = c.eye; ctx.fillRect(81, 112, 7, 6); ctx.fillRect(115, 112, 7, 6);
    ctx.fillStyle = '#1b1512'; ctx.fillRect(83, 114, 3, 3); ctx.fillRect(117, 114, 3, 3);
    ctx.fillStyle = '#fff'; ctx.fillRect(84, 113, 1, 1); ctx.fillRect(118, 113, 1, 1);
    // тени
    if (selected.shadow) {
      const sh = swatch(SHADOWS, selected.shadow).color;
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = sh; ctx.fillRect(70, 106, 26, 9); ctx.fillRect(104, 106, 26, 9);
      ctx.fillRect(72, 103, 22, 4); ctx.fillRect(106, 103, 22, 4);
      ctx.globalAlpha = 1;
    }
    // нос
    ctx.fillStyle = shade(c.skin, -0.14); ctx.fillRect(98, 120, 3, 12); ctx.fillRect(94, 132, 11, 2);
    // губы
    const lip = selected.lip ? swatch(LIPS, selected.lip).color : shade(c.skin, -0.18);
    ctx.fillStyle = lip; ctx.beginPath(); ctx.ellipse(100, 152, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shade(lip, 0.25); ctx.fillRect(96, 150, 8, 1);
    // румяна
    if (selected.shadow) {
      ctx.globalAlpha = 0.18; ctx.fillStyle = swatch(SHADOWS, selected.shadow).color;
      ctx.beginPath(); ctx.ellipse(78, 136, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(122, 136, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // серёжки
    ctx.fillStyle = '#e8b45a'; ctx.fillRect(56, 145, 3, 3); ctx.fillRect(141, 145, 3, 3);
    // водяной знак
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.font = 'bold 7px "Pixelify Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ALICE · UFA', 100, 228);
  }
  function shade(hex, amt) {
    const h = hex.replace('#', ''); const p = h.match(/../g).map(v => parseInt(v, 16));
    const f = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + p.map(v => f(v * (1 + amt))).join('');
  }

  function beginTiming(which) {
    phase = 'timing';
    step = which;
    marker = 0; dir = 1; timer = 0;
    barEl.style.display = 'block';
    zoneEl.style.display = 'block';
    markerEl.style.display = 'block';
    const zone = 0.28 + Math.random() * 0.3;
    const width = which === 0 ? 0.24 : 0.19;
    zoneEl.style.left = (zone * 100) + '%';
    zoneEl.style.width = (width * 100) + '%';
    zoneEl.dataset.left = zone; zoneEl.dataset.width = width;
    markerEl.style.left = '0%';
    stepEl.textContent = which === 0 ? T('makeup.blend') : T('makeup.blend');
    actionBtn.textContent = which === 0 ? T('makeup.apply') : T('makeup.lipStep');
    actionBtn.disabled = false;
    footEl.textContent = T('makeup.blend');
  }

  function stopTiming() {
    if (phase !== 'timing') return;
    const z = parseFloat(zoneEl.dataset.left || 0.5);
    const w = parseFloat(zoneEl.dataset.width || 0.2);
    const hit = marker >= z && marker <= z + w;
    if (hit) { hits++; score += 20; } else { score += 4; }
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(hit ? 'ok' : 'err');
    stepEl.textContent = hit ? T('sidejob.hit') : T('sidejob.miss');
    if (step === 0) {
      setTimeout(() => beginTiming(1), 500);
    } else {
      finishClient();
    }
  }

  function finishClient() {
    phase = 'result';
    barEl.style.display = 'none';
    zoneEl.style.display = 'none';
    markerEl.style.display = 'none';
    actionBtn.hidden = true;
    // цветовые совпадения
    const c = client();
    const colorScore = (selected.base === c.correct.base ? 20 : 0) + (selected.shadow === c.correct.shadow ? 20 : 0) + (selected.lip === c.correct.lip ? 20 : 0);
    score = Math.min(100, score + colorScore);
    const base = 250 + score * 4;
    const tip = score > 85 ? 100 : 0;
    totalPay += base + tip;
    results.push(score);
    const comment = score > 85 ? T('makeup.great') : score >= 60 ? T('makeup.good') : T('makeup.low');
    stepEl.textContent = T('makeup.result');
    const res = document.createElement('div');
    res.className = 'makeup-result-box';
    res.innerHTML = '<p>' + comment + '</p><p>' + T('makeup.score', { n: score }) + '</p><p>' + T('makeup.pay', { n: base }) + (tip ? ' · ' + T('makeup.tip', { n: tip }) : '') + '</p>';
    resultActions.innerHTML = '';
    resultActions.appendChild(res);
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn primary small';
    if (index < clients.length - 1) {
      next.textContent = T('makeup.next');
      next.addEventListener('click', () => { index++; startClient(); resultActions.hidden = true; });
    } else {
      next.textContent = T('makeup.finish');
      next.addEventListener('click', () => {
        const out = { totalPay, clients: clients.length, scores: results.slice(), avg: results.reduce((a, b) => a + b, 0) / results.length };
        active = false;
        if (raf) cancelAnimationFrame(raf);
        screen.hidden = true;
        if (api && api.onDone) api.onDone(out);
      });
    }
    resultActions.appendChild(next);
    resultActions.hidden = false;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(score >= 60 ? 'level' : 'err');
  }

  function loop(now) {
    if (!active) return;
    if (phase === 'timing') {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      marker += dir * dt * 0.9;
      if (marker >= 1) { marker = 1; dir = -1; }
      if (marker <= 0) { marker = 0; dir = 1; }
      markerEl.style.left = (marker * 100) + '%';
      timer += dt;
      if (timer > 6) stopTiming();
    } else last = now;
    raf = requestAnimationFrame(loop);
  }

  actionBtn.addEventListener('click', () => {
    if (phase === 'choose') {
      if (!selected.base || !selected.shadow || !selected.lip) {
        stepEl.textContent = T('makeup.choose');
        return;
      }
      beginTiming(0);
    } else if (phase === 'timing') {
      stopTiming();
    }
  });
  exitBtn.addEventListener('click', () => {
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    if (api && api.onExit) api.onExit();
  });
  window.addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (phase === 'timing') stopTiming();
      else if (phase === 'choose') actionBtn.click();
    }
  });
  function updateLanguage() {
    if (!active) return;
    eyebrow.textContent = T('makeup.eyebrow');
    title.textContent = T('makeup.title');
    if (client()) {
      clientEl.textContent = T('makeup.client', { name: L(client().name), style: L(client().style) });
      briefEl.textContent = L(client().brief);
    }
  }
  if (window.UFA_I18N) window.UFA_I18N.onChange(updateLanguage);
  window.GAME_MAKEUP = { open, clients: CLIENTS, get active() { return active; } };
})();
