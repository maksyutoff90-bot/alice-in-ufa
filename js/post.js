/* =========================================================
   ПОЧТА — упаковка, сканирование, штамп и выдача посылки
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('postScreen');
  const cv = document.getElementById('postGame');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const eyEl = document.getElementById('postEyebrow');
  const titleEl = document.getElementById('postTitle');
  const timerEl = document.getElementById('postTimer');
  const countEl = document.getElementById('postCount');
  const stageEl = document.getElementById('postStage');
  const hintEl = document.getElementById('postHint');
  const payEl = document.getElementById('postPay');
  const errorsEl = document.getElementById('postErrors');
  const msgEl = document.getElementById('postMsg');
  const doneBtn = document.getElementById('postDone');
  const exitBtn = document.getElementById('postExit');

  const STR = {
    ru: {
      eyebrow: 'ПОЧТА · УФА', title: 'Смена на почте', parcel: 'Посылка {n}/{m}',
      pack: 'УПАКОВКА', scan: 'СКАНИРОВАНИЕ', stamp: 'ШТАМП', hand: 'ВЫДАЧА', done: 'СМЕНА ОКОНЧЕНА',
      packLabel: 'УПАКОВКА', client: 'КЛИЕНТ', scanner: 'СКАНЕР', postLabel: 'УФА · ПОЧТА',
      packHint: 'Загни 4 клапана коробки, затем протяни скотч с ролика на коробку.',
      scanHint: 'Кликни по штрихкоду посылки — или нажми пробел в зелёной зоне.',
      stampHint: 'Поставь штамп на бланк — клик или пробел.',
      handHint: 'Перетащи посылку клиенту.',
      folds: 'Клапаны: {n}/4', tape: 'Протяни скотч', scan: 'Сканируй', stamping: 'Штамп', handing: 'Выдай',
      pay: 'Заработок: ${n}', errors: 'Ошибки: {n}', doneMsg: 'Смена окончена. Забери ${n}.',
      timeUp: 'Время вышло.', wrongScan: 'Луч не на штрихкоде!', wrongHand: 'Отдай посылку клиенту.', take: 'Забрать',
      scanOk: 'Код считан.', stampOk: 'Штамп поставлен.', handOk: 'Посылка выдана.', packOk: 'Коробка упакована.'
    },
    en: {
      eyebrow: 'POST · UFA', title: 'Post shift', parcel: 'Parcel {n}/{m}',
      pack: 'PACKING', scan: 'SCANNING', stamp: 'STAMP', hand: 'HANDOVER', done: 'SHIFT OVER',
      packLabel: 'PACKING', client: 'CUSTOMER', scanner: 'SCANNER', postLabel: 'UFA · POST',
      packHint: 'Fold the 4 box flaps, then drag the tape from the roll onto the box.',
      scanHint: 'Click the parcel barcode — or press Space in the green zone.',
      stampHint: 'Stamp the form — click or Space.',
      handHint: 'Drag the parcel to the customer.',
      folds: 'Flaps: {n}/4', tape: 'Apply the tape', scan: 'Scan', stamping: 'Stamp', handing: 'Hand over',
      pay: 'Earnings: ${n}', errors: 'Mistakes: {n}', doneMsg: 'Shift over. Collect ${n}.',
      timeUp: 'Time is up.', wrongScan: 'The beam is not on the barcode!', wrongHand: 'Give the parcel to the customer.', take: 'Collect',
      scanOk: 'Code scanned.', stampOk: 'Form stamped.', handOk: 'Parcel handed over.', packOk: 'Box packed.'
    }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];
  const S = (k, v) => {
    let s = L()[k] || k;
    if (v) for (const key in v) s = s.replace(new RegExp('\\{' + key + '\\}', 'g'), v[key]);
    return s;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const round = Math.round;

  let active = false, cb = null, exitCb = null, finished = false;
  let timer = 90, timerId = 0, parcel = 0, total = 3, pay = 0, errors = 0;
  let stage = 'pack', flaps = [false, false, false, false], tapeOn = false;
  let flapAnim = [0, 0, 0, 0], tapeGlow = 0, scanGlow = 0, handGlow = 0;
  let draggingTape = false, tapeX = 60, tapeY = 68, cursor = { x: -99, y: -99 };
  let scanX = 80, scanDir = 1, scanZone = 165, scanHit = false;
  let stampDrop = 0, stampFlash = 0;
  let parcelDrag = false, parcelPos = { x: 150, y: 128 }, client = { x: 292, y: 112 };
  let msg = '', msgT = 0, flash = 0, raf = 0, last = 0, stageT = 0;

  function open(opts) {
    active = true; cb = opts && opts.onDone || null; exitCb = opts && opts.onExit || null;
    finished = false; timer = 90; timerId = 0; parcel = 0; total = 3; pay = 0; errors = 0;
    screen.hidden = false; doneBtn.hidden = true;
    resetStage();
    eyEl.textContent = S('eyebrow');
    titleEl.textContent = S('title');
    updateHud();
    if (timerId) clearInterval(timerId);
    timerId = setInterval(() => {
      if (!active || finished) return;
      timer--;
      updateHud();
      if (timer <= 0) { timer = 0; finish(); }
    }, 1000);
    if (raf) cancelAnimationFrame(raf);
    last = 0; raf = requestAnimationFrame(loop);
  }
  function close(silent) {
    active = false; finished = true;
    if (timerId) clearInterval(timerId);
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    if (!silent && exitCb) exitCb({ pay, parcels: parcel, errors });
  }
  function resetStage() {
    stage = 'pack'; flaps = [false, false, false, false]; tapeOn = false;
    flapAnim = [0, 0, 0, 0]; tapeGlow = 0; scanGlow = 0; handGlow = 0;
    draggingTape = false; tapeX = 62; tapeY = 72;
    scanX = 80; scanDir = 1; scanHit = false;
    stampDrop = 0; stampFlash = 0; parcelDrag = false;
    parcelPos = { x: 150, y: 128 };
    msg = ''; msgT = 0; flash = 0; stageT = 0;
    updateHud();
  }
  function updateHud() {
    const m = Math.floor(timer / 60), s = timer % 60;
    timerEl.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    timerEl.classList.toggle('low', timer <= 15);
    countEl.textContent = S('parcel', { n: Math.min(parcel + 1, total), m: total });
    const stageKey = stage === 'pack' ? 'pack' : stage === 'tape' ? 'tape' : stage === 'scan' ? 'scan' : stage === 'stamp' ? 'stamp' : stage === 'hand' ? 'hand' : 'done';
    stageEl.textContent = S(stageKey);
    hintEl.textContent = S(stage === 'pack' ? 'packHint' : stage === 'tape' ? 'packHint' : stage === 'scan' ? 'scanHint' : stage === 'stamp' ? 'stampHint' : stage === 'hand' ? 'handHint' : 'doneMsg', { n: pay });
    payEl.textContent = S('pay', { n: pay });
    errorsEl.textContent = S('errors', { n: errors });
    doneBtn.textContent = S('take');
  }
  function say(text, ms) { msg = text; msgT = (ms || 1.8); }
  function finish() {
    if (finished) return;
    finished = true; stage = 'done';
    if (timerId) clearInterval(timerId);
    doneBtn.hidden = false;
    payEl.textContent = S('pay', { n: pay });
    msgEl.textContent = timer <= 0 ? S('timeUp') : S('doneMsg', { n: pay });
    updateHud();
  }
  function nextParcel() {
    parcel++;
    if (parcel >= total) { finish(); return; }
    resetStage();
    say(S('handOk'));
  }

  function pos(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
  }
  function inRect(p, x, y, w, h) { return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h; }
  function boxRect() { return { x: 132, y: 98, w: 86, h: 54 }; }
  function flapRects() {
    const b = boxRect();
    return [
      { x: b.x - 10, y: b.y - 10, w: b.w + 20, h: 10 },
      { x: b.x - 10, y: b.y + b.h, w: b.w + 20, h: 10 },
      { x: b.x - 10, y: b.y, w: 10, h: b.h },
      { x: b.x + b.w, y: b.y, w: 10, h: b.h }
    ];
  }

  function pointerDown(e) {
    if (!active || finished) return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    const p = pos(e); cursor = p;
    if (stage === 'pack') {
      const fr = flapRects();
      for (let i = 0; i < 4; i++) {
        if (flaps[i] || !inRect(p, fr[i].x - 4, fr[i].y - 4, fr[i].w + 8, fr[i].h + 8)) continue;
        flaps[i] = true;
        flapAnim[i] = 0.28;
        sfx('select');
        if (flaps.every(Boolean)) { stage = 'tape'; say(S('packOk')); }
        updateHud();
        return;
      }
    } else if (stage === 'tape') {
      if (Math.hypot(p.x - tapeX, p.y - tapeY) < 28) { draggingTape = true; return; }
      if (inRect(p, boxRect().x, boxRect().y, boxRect().w, boxRect().h)) sealTape();
    } else if (stage === 'scan') {
      tryScan(p);
    } else if (stage === 'stamp') {
      doStamp();
    } else if (stage === 'hand') {
      if (Math.hypot(p.x - parcelPos.x, p.y - parcelPos.y) < 36) parcelDrag = true;
    }
  }
  function pointerMove(e) {
    if (!active || finished) return;
    const p = pos(e); cursor = p;
    if (draggingTape) { tapeX = p.x; tapeY = p.y; }
    if (parcelDrag) { parcelPos.x = p.x; parcelPos.y = p.y; }
  }
  function pointerUp(e) {
    if (!active || finished) return;
    const p = pos(e);
    if (draggingTape) {
      draggingTape = false;
      if (inRect(p, boxRect().x - 4, boxRect().y - 4, boxRect().w + 8, boxRect().h + 8)) sealTape();
      else { tapeX = 62; tapeY = 72; }
    }
    if (parcelDrag) {
      parcelDrag = false;
      if (Math.hypot(p.x - client.x, p.y - client.y) < 42) {
        pay += 70 + Math.max(0, 25 - errors * 4);
        say(S('handOk'));
        sfx('ok');
        nextParcel();
        handGlow = 0.6;
      } else {
        parcelPos = { x: 150, y: 128 };
        say(S('wrongHand'));
        sfx('err');
      }
    }
  }
  function sealTape() {
    if (stage !== 'tape') return;
    tapeOn = true; stage = 'scan'; tapeGlow = 0.45;
    say(S('packOk'));
    sfx('scan');
    updateHud();
  }
  function tryScan(p) {
    if (stage !== 'scan') return;
    const b = boxRect();
    const onCode = p && p.x >= b.x + 36 && p.x <= b.x + 66 && p.y >= b.y + 16 && p.y <= b.y + 38;
    const beamOk = !p && Math.abs(scanX - scanZone) < 30;
    if (onCode || beamOk) {
      scanHit = true; stage = 'stamp'; scanGlow = 0.45;
      say(S('scanOk')); sfx('scan');
    } else {
      errors++; flash = 0.35;
      say(S('wrongScan')); sfx('err');
    }
    updateHud();
  }
  function doStamp() {
    if (stage !== 'stamp') return;
    stampDrop = 1; stampFlash = 0.3; stage = 'hand';
    say(S('stampOk')); sfx('stamp');
    updateHud();
  }
  function key(e) {
    if (!active || finished) return;
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    e.preventDefault();
    if (stage === 'scan') tryScan();
    else if (stage === 'stamp') doStamp();
  }

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (!finished) {
      stageT += dt;
      if (stage === 'scan') {
        scanX += scanDir * 92 * dt;
        if (scanX > 286) { scanX = 286; scanDir = -1; }
        if (scanX < 74) { scanX = 74; scanDir = 1; }
      }
      if (msgT > 0) msgT -= dt;
      if (flash > 0) flash -= dt;
      if (stampFlash > 0) stampFlash -= dt;
      if (stampDrop > 0) stampDrop = Math.max(0, stampDrop - dt * 2.5);
      if (tapeGlow > 0) tapeGlow -= dt;
      if (scanGlow > 0) scanGlow -= dt;
      if (handGlow > 0) handGlow -= dt;
      for (let i = 0; i < 4; i++) if (flapAnim[i] > 0) flapAnim[i] = Math.max(0, flapAnim[i] - dt);
    }
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  }

  function R(x, y, w, h, col) { c.fillStyle = col; c.fillRect(round(x), round(y), round(w), round(h)); }
  function ellipse(x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }

  function drawBox() {
    const b = boxRect();
    // задняя часть и дно
    R(b.x - 2, b.y + 6, b.w + 4, b.h, '#7a4a28');
    R(b.x, b.y + 10, b.w, b.h - 10, '#b07a42');
    R(b.x, b.y + 10, b.w, 3, '#d19a5e');
    R(b.x, b.y + b.h - 1, b.w, 4, '#5e3a20');
    R(b.x + 8, b.y + 20, 2, 22, '#8a5a32');
    R(b.x + b.w - 10, b.y + 20, 2, 22, '#8a5a32');
    if (!tapeOn) {
      const fr = flapRects();
      for (let i = 0; i < 4; i++) {
        if (flaps[i]) {
          if (flapAnim[i] > 0) {
            const k = flapAnim[i] / 0.28;
            const cx = fr[i].x + fr[i].w / 2, cy = fr[i].y + fr[i].h / 2;
            const w = fr[i].w * k, h = fr[i].h * k;
            c.globalAlpha = k;
            R(cx - w / 2, cy - h / 2, w, h, '#c88a4a');
            c.globalAlpha = 1;
          }
          continue;
        }
        R(fr[i].x, fr[i].y, fr[i].w, fr[i].h, i < 2 ? '#c88a4a' : '#a86a38');
        R(fr[i].x, fr[i].y, fr[i].w, 2, '#e0a860');
        c.globalAlpha = 0.35 + 0.25 * Math.sin(performance.now() / 220 + i);
        R(fr[i].x + 2, fr[i].y + 2, fr[i].w - 4, 2, '#ffe8b0');
        c.globalAlpha = 1;
      }
      c.font = '700 8px "Golos Text", sans-serif';
      c.fillStyle = 'rgba(255,232,176,.8)';
      c.textAlign = 'center';
      c.fillText(S('packLabel'), b.x + b.w / 2, b.y - 18);
    } else {
      R(b.x + 5, b.y + 14, b.w - 10, 9, '#e8d8b0');
      R(b.x + 5, b.y + 14, b.w - 10, 2, '#f8f0d8');
      R(b.x + 8, b.y + 24, 28, 16, '#f4ead6');
      for (let i = 0; i < 7; i++) R(b.x + 11 + i * 3, b.y + 27, i % 2 ? 2 : 1, 9, '#2a201a');
      c.font = '700 6px "Golos Text", sans-serif';
      c.fillStyle = '#6a4a28';
      c.textAlign = 'left';
      c.fillText(S('postLabel'), b.x + 11, b.y + 42);
    }
  }

  function draw() {
    // фон
    R(0, 0, 360, 220, '#241a16');
    R(0, 0, 360, 8, '#3a2a20');
    R(0, 172, 360, 48, '#1b1410');
    R(0, 176, 360, 5, '#3a2a20');
    for (let i = 0; i < 9; i++) R(20 + i * 40, 190, 22, 12, i % 2 ? '#31241c' : '#3a2b20');
    // лампа
    c.globalAlpha = 0.18 + 0.04 * Math.sin(performance.now() / 500);
    ellipse(180, 18, 100, 16, '#ffe8b0');
    c.globalAlpha = 1;
    R(130, 8, 100, 3, '#ffe8b0');

    if (stage === 'hand' || stage === 'done') {
      // клиент
      drawClient();
      drawParcel(parcelPos.x, parcelPos.y);
      c.font = '700 8px "Golos Text", sans-serif';
      c.fillStyle = 'rgba(255,232,176,.8)';
      c.textAlign = 'center';
      c.fillText(S('client'), client.x, client.y - 42);
    } else {
      drawBox();
    }

    if (stage === 'pack' || stage === 'tape') {
      // подсказка по клапанам
      const folded = flaps.filter(Boolean).length;
      c.font = '700 7px "Golos Text", sans-serif';
      c.fillStyle = '#ffe8b0';
      c.textAlign = 'center';
      if (stage === 'pack') c.fillText(S('folds', { n: folded }), 180, 190);
      else c.fillText(S('tape'), 180, 190);
      // ролик скотча
      c.save();
      c.globalAlpha = stage === 'tape' ? 1 : 0.4;
      ellipse(tapeX, tapeY, 14, 14, '#8a8f96');
      ellipse(tapeX, tapeY, 7, 7, '#3a3f46');
      R(tapeX - 15, tapeY - 2, 8, 4, '#e8d8b0');
      c.restore();
      if (draggingTape) {
        c.strokeStyle = 'rgba(232,216,176,.8)';
        c.setLineDash([4, 4]);
        c.beginPath(); c.moveTo(tapeX, tapeY); c.lineTo(cursor.x, cursor.y); c.stroke();
        c.setLineDash([]);
      }
    } else if (stage === 'scan') {
      const b = boxRect();
      // штрихкод и луч
      R(b.x + 40, b.y + 20, 20, 14, '#f4ead6');
      for (let i = 0; i < 5; i++) R(b.x + 42 + i * 3, b.y + 22, 1, 10, '#2a201a');
      c.globalAlpha = 0.18;
      R(scanZone - 30, b.y + 4, 60, 44, '#7fe0a0');
      c.globalAlpha = 1;
      c.strokeStyle = 'rgba(127,224,160,.7)';
      c.lineWidth = 1;
      c.strokeRect(round(scanZone - 30) + .5, round(b.y + 4) + .5, 60, 44);
      c.globalAlpha = 0.45;
      ellipse(scanX, b.y + 28, 8, 7, '#ff5a4a');
      c.globalAlpha = 1;
      R(scanX - 1, b.y - 10, 2, 44, '#ff5a4a');
      c.font = '700 7px "Golos Text", sans-serif';
      c.fillStyle = '#ffe8b0';
      c.textAlign = 'center';
      c.fillText(S('scanner'), 180, 190);
    } else if (stage === 'stamp') {
      const b = boxRect();
      R(b.x + 6, b.y + 18, 40, 22, '#f4ead6');
      R(b.x + 10, b.y + 22, 24, 2, '#2a201a');
      R(b.x + 10, b.y + 26, 18, 2, '#2a201a');
      // штамп
      const sd = stampDrop * 18;
      c.save();
      c.translate(b.x + 54, b.y + 18 - 26 + sd);
      R(-2, 0, 4, 18, '#6a4a32');
      R(-12, 16, 24, 8, '#8a5a3a');
      R(-9, 24, 18, 4, '#c8443b');
      c.restore();
      if (stampFlash > 0) {
        c.globalAlpha = stampFlash * 2;
        ellipse(b.x + 54, b.y + 32, 14, 5, '#ffe8b0');
        c.globalAlpha = 1;
      }
    }
    if (flash > 0) {
      c.fillStyle = 'rgba(200,68,59,' + (flash * 0.4) + ')';
      c.fillRect(0, 0, 360, 220);
    }
    if (tapeGlow > 0) {
      c.globalAlpha = Math.min(0.35, tapeGlow);
      ellipse(boxRect().x + boxRect().w / 2, boxRect().y + 24, 56, 26, '#ffe8b0');
      c.globalAlpha = 1;
    }
    if (scanGlow > 0) {
      c.globalAlpha = Math.min(0.4, scanGlow);
      ellipse(180, 120, 52, 32, '#7fe0a0');
      c.globalAlpha = 1;
    }
    if (handGlow > 0) {
      c.globalAlpha = Math.min(0.8, handGlow * 1.4);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + performance.now() / 500;
        R(client.x + Math.cos(a) * 22, client.y - 10 + Math.sin(a) * 16, 2, 2, '#ffe8b0');
      }
      c.globalAlpha = 1;
    }
    // сообщение
    if (msgT > 0 && msg) {
      c.font = '700 8px "Golos Text", sans-serif';
      c.textAlign = 'left';
      c.fillStyle = 'rgba(8,14,21,.8)';
      c.fillRect(12, 12, c.measureText(msg).width + 16, 16);
      c.fillStyle = '#ffe8b0';
      c.fillText(msg, 20, 23);
    }
  }

  function drawParcel(x, y) {
    R(x - 18, y - 12, 36, 24, '#b07a42');
    R(x - 18, y - 12, 36, 2, '#d19a5e');
    R(x - 2, y - 12, 2, 24, '#f4ead6');
    R(x - 18, y - 2, 36, 2, '#8a5a32');
    R(x - 12, y + 4, 10, 6, '#f4ead6');
    c.font = '700 4px "Golos Text", sans-serif';
    c.fillStyle = '#2a201a'; c.textAlign = 'center'; c.fillText(window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'UFA' : 'УФА', x - 7, y + 8);
  }
  function drawClient() {
    const t = performance.now() / 1000;
    const bob = Math.sin(t * 2) * 1;
    ellipse(client.x, client.y + 12, 16, 4, 'rgba(0,0,0,.3)');
    R(client.x - 7, client.y - 18 + bob, 14, 22, '#5b6b4a');
    R(client.x - 7, client.y - 18 + bob, 14, 2, '#73855e');
    R(client.x - 4, client.y - 24 + bob, 8, 8, '#e8bb91');
    R(client.x - 4, client.y - 26 + bob, 8, 3, '#3b2a20');
    R(client.x - 6, client.y - 10 + bob, 2, 12, '#4a5a3a');
    R(client.x + 4, client.y - 10 + bob, 2, 12, '#4a5a3a');
    R(client.x - 10, client.y - 14 + bob, 4, 2, '#e8bb91');
    R(client.x + 6, client.y - 14 + bob, 4, 2, '#e8bb91');
  }
  function sfx(name) { if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(name); }

  cv.addEventListener('pointerdown', pointerDown);
  cv.addEventListener('pointermove', pointerMove);
  cv.addEventListener('pointerup', pointerUp);
  cv.addEventListener('pointercancel', pointerUp);
  window.addEventListener('keydown', key);
  exitBtn.addEventListener('click', () => { if (finished) close(false); else finish(); });
  doneBtn.addEventListener('click', () => close(false));

  if (window.UFA_I18N) {
    window.UFA_I18N.onChange(() => {
      if (!active) return;
      eyEl.textContent = S('eyebrow'); titleEl.textContent = S('title');
      updateHud();
    });
  }

  window.GAME_POST = {
    open,
    abort: () => close(false),
    get active() { return active; },
    get result() { return { pay, parcels: parcel, errors }; },
    get debug() { return { stage, parcel, pay, errors, flaps: flaps.slice(), tapeOn, stageText: stageEl.textContent }; }
  };
})();
