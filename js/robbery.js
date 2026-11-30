/* =========================================================
   ОГРАБЛЕНИЯ — магазин и банк, пистолет, сейф с диском
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('robberyScreen');
  const cv = document.getElementById('robberyCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const titleEl = document.getElementById('robberyTitle');
  const kickerEl = document.getElementById('robberyKicker');
  const alarmEl = document.getElementById('robberyAlarm');
  const phaseEl = document.getElementById('robberyPhase');
  const hintEl = document.getElementById('robberyHint');
  const threatEl = document.getElementById('robberyThreat');
  const alarmBarEl = document.getElementById('robberyAlarmBar');
  const noiseEl = document.getElementById('robberyNoiseBar');
  const lootEl = document.getElementById('robberyLoot');
  const holdBtn = document.getElementById('robberyHold');
  const leaveBtn = document.getElementById('robberyLeave');
  const exitBtn = document.getElementById('robberyExit');

  const STR = {
    ru: {
      store: 'МАГАЗИН · КАССА', bank: 'БАНК · СЕЙФ', final: 'БОЛЬШАЯ РАБОТА · БАНК', robbery: 'ОГРАБЛЕНИЕ',
      threat: 'УГРОЗА', vault: 'ВЗЛОМ СЕЙФА', demand: 'ТРЕБОВАНИЕ', escape: 'ПОБЕГ', failed: 'ПРОВАЛ',
      holdThreat: 'Удерживай — угрожай пистолетом.', demandHint: 'Удерживай — требуй деньги из кассы.',
      vaultHint: 'Крути диск. Когда услышишь щелчок — жми «Зафиксировать».',
      vaultNear: 'ЩЕЛЧОК! Жми!', lock: 'ЗАФИКСИРОВАТЬ', hold: 'УГРОЖАТЬ', take: 'ТРЕБОВАТЬ',
      leave: 'УЙТИ', alarm: 'ТРЕВОГА {n}%', loot: '${n}', done: 'Сейф открыт. Забирай и уходи.',
      wrong: 'Не та цифра! Тревога растёт.', alarmFull: 'Охрана вызвана. Ограбление провалено.',
      vaultOpen: 'Сейф открыт!', bought: 'Деньги в сумке.', drillBtn: 'СВЕРЛИТЬ',
      noise: 'ШУМ', lockDial: 'Кодовый замок', lockPick: 'Замок с отмычкой', lockDrill: 'Бронезамок',
      needPick: 'Нет отмычек — замок сопротивляется.', needDrill: 'Нет дрели — сверлить придётся вручную.',
      drillHint: 'Удерживай кнопку — сверли замок. Тревога растёт.', pickHint: 'Лови щелчок и фиксируй отмычку.',
      guardSee: 'Охрана заметила лицо!', guardMask: 'Маска скрывает лицо.',
      alarmLabel: 'ТРЕВОГА', noiseLabel: 'ШУМ', storeShort: 'МАГАЗИН', bankShort: 'БАНК · СЕЙФ',
      lookout: 'РОБЕРТ НА ШУХЕРЕ',
      assistLookout: 'Роберт предупредил: тревога снижена.',
      assistHacker: 'Роберт ускорил взлом.',
      assistDriver: 'Роберт держит мотор готовым.'
    },
    en: {
      store: 'STORE · TILL', bank: 'BANK · SAFE', final: 'THE BIG JOB · BANK', robbery: 'ROBBERY',
      threat: 'THREAT', vault: 'SAFE CRACKING', demand: 'DEMAND', escape: 'ESCAPE', failed: 'FAILED',
      holdThreat: 'Hold to threaten with the pistol.', demandHint: 'Hold to demand the cash.',
      vaultHint: 'Spin the dial. When you hear a click — press “Lock”.',
      vaultNear: 'CLICK! NOW!', lock: 'LOCK', hold: 'THREATEN', take: 'DEMAND',
      leave: 'LEAVE', alarm: 'ALARM {n}%', loot: '${n}', done: 'The safe is open. Take it and go.',
      wrong: 'Wrong number! The alarm grows.', alarmFull: 'Security called. Robbery failed.',
      vaultOpen: 'Safe open!', bought: 'The money is in the bag.', drillBtn: 'DRILL',
      noise: 'NOISE', lockDial: 'Dial lock', lockPick: 'Pick lock', lockDrill: 'Armoured lock',
      needPick: 'No lockpicks — the lock resists.', needDrill: 'No drill — you must drill by hand.',
      drillHint: 'Hold the button to drill the lock. The alarm grows.', pickHint: 'Catch the click and set the pick.',
      guardSee: 'Security saw your face!', guardMask: 'The mask hides your face.',
      alarmLabel: 'ALARM', noiseLabel: 'NOISE', storeShort: 'STORE', bankShort: 'BANK · SAFE',
      lookout: 'ROBERT IS THE LOOKOUT',
      assistLookout: 'Robert warned you: alarm reduced.',
      assistHacker: 'Robert sped up the breach.',
      assistDriver: 'Robert keeps the engine ready.'
    }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];
  const S = (k, v) => {
    let s = L()[k] || k;
    if (v) for (const key in v) s = s.replace(new RegExp('\\{' + key + '\\}', 'g'), v[key]);
    return s;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = () => Math.random();
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const ellipse = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };

  let active = false, cb = null, exitCb = null, kind = 'store', finalJob = false, phase = 'threat';
  let partner = false;
  let partnerRole = '';
  let threat = 0, alarm = 0, loot = 0, maxLoot = 600, holding = false;
  let t = 0, raf = 0, last = 0, msg = '', msgT = 0, flash = 0;
  let dialAngle = 0, dialTarget = 0, dialStep = 0, dialDir = 1, clickCool = 0, near = false;
  let finished = false, credited = false;
  let getaway = 0;
  let mask = false, lockpick = 0, drill = 0, noise = 0, lockType = 'dial', drillProgress = 0;
  const TARGETS = 3;

  const ALICE = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', coat: '#e08aa8', scarf: '#fff0d8', hatType: 'none', pants: '#2f3d4d', noStar: true };
  const CASHIER = { skin: '#e8bb91', hair: '#3b2a20', coat: '#5b6b4a', hat: '#f4ead6', hatType: 'cap', pants: '#33414f' };
  const TELLER = { skin: '#e3b48d', hair: '#2e211b', coat: '#2f4a7a', hat: '#f4ead6', hatType: 'cap', pants: '#2a3442' };

  function open(opts) {
    active = true; cb = opts && opts.onDone || null; exitCb = opts && opts.onExit || null;
    kind = opts && (opts.kind === 'bank' || opts.kind === 'final') ? 'bank' : 'store';
    finalJob = !!(opts && opts.kind === 'final');
    phase = 'threat'; threat = 0; alarm = 0; loot = 0; holding = false;
    maxLoot = finalJob ? 12000 : kind === 'bank' ? 3800 : 620;
    partner = !!(opts && opts.partner);
    partnerRole = partner ? String((opts && opts.role) || 'lookout') : '';
    if (partner) maxLoot = Math.round(maxLoot * (partnerRole === 'driver' ? 1.35 : partnerRole === 'hacker' ? 1.45 : 1.5));
    mask = !!(opts && opts.mask);
    lockpick = Number(opts && opts.lockpick) || 0;
    drill = Number(opts && opts.drill) || 0;
    noise = 0; drillProgress = 0;
    lockType = kind === 'bank' ? ['dial', 'pick', 'drill'][Math.floor(Math.random() * 3)] : 'dial';
    if (finalJob) lockType = 'drill';
    t = 0; msg = ''; msgT = 0; flash = 0; finished = false; credited = false; getaway = 0;
    dialAngle = 0; dialDir = 1; dialStep = 0; clickCool = 0; near = false;
    dialTarget = Math.floor(rand() * 100);
    alarm = (mask || partner) ? 0 : kind === 'bank' ? 10 : 6;
    if (!mask && !partner) say(S('guardSee'), 2.6);
    screen.hidden = false;
    titleEl.textContent = finalJob ? S('final') : kind === 'bank' ? S('bank') : S('store');
    kickerEl.textContent = S('robbery');
    holdBtn.textContent = S('hold');
    const alarmLabelEl = document.getElementById('robberyAlarmLabel');
    const noiseLabelEl = document.getElementById('robberyNoiseLabel');
    const threatLabelEl = document.getElementById('robberyThreatLabel');
    if (alarmLabelEl) alarmLabelEl.textContent = S('alarmLabel');
    if (noiseLabelEl) noiseLabelEl.textContent = S('noiseLabel');
    if (threatLabelEl) threatLabelEl.textContent = S('threat');
    updateHud();
    if (raf) cancelAnimationFrame(raf);
    last = 0; raf = requestAnimationFrame(loop);
  }
  function close(silent) {
    if (!active) return;
    active = false; finished = true;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    if (!silent && exitCb) exitCb({ loot: 0, failed: false, kind });
  }
  function abort() {
    active = false; finished = true;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true; cb = null; exitCb = null;
  }
  function finish(success) {
    if (finished) return;
    finished = true; active = false;
    if (raf) cancelAnimationFrame(raf);
    const res = { loot: success ? Math.floor(loot) : 0, failed: !success, kind, alarm: Math.floor(alarm), usedDrill: success && lockType === 'drill', partner, role: partnerRole, getaway };
    screen.hidden = true;
    const f = cb; cb = null;
    if (f) f(res);
  }
  function say(text, ms) { msg = text; msgT = ms == null ? 1.8 : ms; }
  function updateHud() {
    const pct = Math.round(alarm);
    alarmEl.textContent = S('alarm', { n: pct });
    alarmEl.classList.toggle('low', alarm > 70);
    threatEl.style.width = Math.round(threat) + '%';
    alarmBarEl.style.width = Math.round(alarm) + '%';
    noiseEl.style.width = Math.round(noise) + '%';
    lootEl.textContent = S('loot', { n: Math.floor(loot) });
    const phaseKey = phase === 'threat' ? 'threat' : phase === 'vault' ? 'vault' : phase === 'loot' ? 'demand' : 'failed';
    phaseEl.textContent = S(phaseKey);
    let h = phase === 'threat' ? S('holdThreat') : phase === 'vault' ? S(near ? 'vaultNear' : 'vaultHint') : phase === 'loot' ? S('demandHint') : S('alarmFull');
    if (phase === 'vault') {
      if (lockType === 'drill') h = S('drillHint');
      else if (lockType === 'pick') h = S('pickHint');
      h += ' · ' + S(lockType === 'drill' ? 'lockDrill' : lockType === 'pick' ? 'lockPick' : 'lockDial');
      if (lockType === 'pick' && !lockpick) h += ' · ' + S('needPick');
      if (lockType === 'drill' && !drill) h += ' · ' + S('needDrill');
    }
    hintEl.textContent = h;
    holdBtn.textContent = phase === 'vault' ? (lockType === 'drill' ? S('drillBtn') : S('lock')) : phase === 'loot' ? S('take') : S('hold');
    holdBtn.disabled = finished;
    leaveBtn.textContent = S('leave');
  }
  function holdStart(e) {
    if (e) e.preventDefault();
    if (!active || finished) return;
    if (phase === 'vault') {
      if (lockType === 'drill') { holding = true; holdBtn.classList.add('pressed'); return; }
      tryVault(); return;
    }
    holding = true;
    try { holdBtn.setPointerCapture(e && e.pointerId); } catch (err) { /* ignore */ }
    holdBtn.classList.add('pressed');
  }
  function holdEnd(e) {
    if (e) e.preventDefault();
    if (!active) return;
    holding = false;
    holdBtn.classList.remove('pressed');
  }
  function tryVault() {
    if (phase !== 'vault' || lockType === 'drill') return;
    if (near) {
      dialStep++;
      sfx('ok');
      if (dialStep >= TARGETS) {
        phase = 'loot';
        loot = 0;
        say(S('vaultOpen'), 2.2);
        sfx('level');
        updateHud();
      } else {
        dialTarget = Math.floor(rand() * 100);
        clickCool = 0;
        say(S('done'), 1.2);
      }
    } else {
      alarm = clamp(alarm + (lockpick ? 10 : 16), 0, 100);
      flash = 0.35;
      say(S('wrong'), 1.4);
      sfx('err');
      if (alarm >= 100) finish(false);
    }
    updateHud();
  }
  function assist(role) {
    if (!active || finished) return false;
    if (role === 'lookout') {
      alarm = clamp(alarm - 14, 0, 100);
      say(S('assistLookout'), 1.6);
    } else if (role === 'hacker') {
      alarm = clamp(alarm - 8, 0, 100);
      if (phase === 'vault' && lockType === 'drill') {
        drillProgress = clamp(drillProgress + 22, 0, 100);
        if (drillProgress >= 100) { holding = false; phase = 'loot'; loot = 0; say(S('vaultOpen'), 2.2); sfx('level'); }
      }
      say(S('assistHacker'), 1.6);
    } else if (role === 'driver') {
      getaway = Math.min(2, getaway + 1);
      say(S('assistDriver'), 1.6);
    } else {
      alarm = clamp(alarm - 10, 0, 100);
      say(S('assistLookout'), 1.6);
    }
    sfx('ok');
    updateHud();
    return true;
  }
  function leave() {
    if (!active || finished) return;
    if (loot > 0) finish(true);
    else close(false);
  }
  function sfx(name) { if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(name); }

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; t += dt;
    const roleK = partnerRole === 'lookout' ? 0.68 : partnerRole === 'driver' ? 0.85 : partnerRole === 'hacker' ? 0.9 : 0.72;
    const maskK = (mask ? 0.62 : 1) * (partner ? roleK : 1);
    const noiseK = 1 + noise / 180;
    if (phase === 'threat') {
      if (holding) {
        threat = clamp(threat + 58 * dt, 0, 100);
        noise = clamp(noise + 25 * dt, 0, 100);
        alarm = clamp(alarm + (kind === 'bank' ? 4.2 : 6.2) * maskK * noiseK * dt, 0, 100);
        if (threat >= 100) {
          holding = false;
          if (kind === 'bank') {
            phase = 'vault'; dialStep = 0; drillProgress = 0; dialTarget = Math.floor(rand() * 100);
            say(lockType === 'drill' ? S('drillHint') : lockType === 'pick' ? S('pickHint') : S('vaultHint'), 3);
          } else {
            phase = 'loot';
            say(S('demandHint'), 3);
          }
          updateHud();
        }
      } else {
        threat = clamp(threat - 9 * dt, 0, 100);
        noise = clamp(noise - 7 * dt, 0, 100);
      }
    } else if (phase === 'loot') {
      const lootRate = kind === 'bank' ? (finalJob ? 8 : 14) : 20;
      if (holding) {
        loot = clamp(loot + (kind === 'bank' ? 950 : 150) * dt, 0, maxLoot);
        noise = clamp(noise + 18 * dt, 0, 100);
        alarm = clamp(alarm + lootRate * maskK * noiseK * dt, 0, 100);
        if (loot >= maxLoot) { holding = false; say(S('done'), 2); }
      } else noise = clamp(noise - 7 * dt, 0, 100);
    } else if (phase === 'vault') {
      if (lockType === 'drill') {
        if (holding) {
          drillProgress += (drill ? 32 : 14) * dt * (partnerRole === 'hacker' ? 1.5 : 1);
          noise = clamp(noise + 35 * dt, 0, 100);
          alarm = clamp(alarm + (drill ? 7 : 12) * maskK * noiseK * dt, 0, 100);
          if (drillProgress >= 100) {
            holding = false; phase = 'loot'; loot = 0;
            say(S('vaultOpen'), 2.2); sfx('level'); updateHud();
          }
        } else noise = clamp(noise - 7 * dt, 0, 100);
        near = false;
      } else {
        alarm = clamp(alarm + (lockType === 'pick' && !lockpick ? 2.0 : 1.1) * maskK * noiseK * dt, 0, 100);
        dialAngle += dialDir * dt * (lockType === 'pick' ? 1.55 : 1.35);
        const deg = ((dialAngle * 180 / Math.PI) % 360 + 360) % 360;
        const val = deg / 3.6;
        const d = Math.min(Math.abs(val - dialTarget), 100 - Math.abs(val - dialTarget));
        near = d < (lockType === 'pick' ? 2.6 : 4.0) + (partnerRole === 'hacker' ? 1.2 : 0);
        if (near) {
          if (clickCool <= 0) { sfx('scan'); clickCool = 0.2; }
        }
        if (clickCool > 0) clickCool -= dt;
        noise = clamp(noise - 7 * dt, 0, 100);
      }
    }
    if (alarm >= 100 && !finished) { finish(false); return; }
    if (msgT > 0) msgT -= dt;
    if (flash > 0) flash -= dt;
    updateHud();
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  }

  function draw(time) {
    R(0, 0, 360, 220, kind === 'bank' ? '#22232a' : '#2a241f');
    R(0, 0, 360, 8, '#3a3a42');
    R(0, 178, 360, 42, '#171614');
    // лампы/тревога
    c.globalAlpha = alarm > 50 ? 0.2 + 0.15 * Math.sin(time * 8) : 0.1;
    ellipse(180, 20, 120, 20, alarm > 50 ? '#ff4a4a' : '#ffe8b0');
    c.globalAlpha = 1;
    R(120, 10, 120, 3, alarm > 50 ? '#ff7868' : '#ffe8b0');

    if (phase === 'vault') {
      drawSafe(time);
    } else {
      drawStore(time);
    }
    // игрок с пистолетом
    const aiming = phase !== 'vault';
    window.GAME_ART.drawPerson(c, 100, 184, ALICE, 'right', 0, 1.45);
    if (partner) {
      const ROBERT = { skin: '#d9a878', hair: '#2a1c16', hairStyle: 'short', coat: '#3a5a7a', scarf: '#c8d8e8', pants: '#2a3442', hatType: 'none', noStar: true };
      window.GAME_ART.drawPerson(c, 48, 184, ROBERT, 'right', 0, 1.35);
      c.font = '700 7px "Golos Text", sans-serif';
      c.fillStyle = 'rgba(255,232,176,.7)';
      c.textAlign = 'center';
      c.fillText(S('lookout'), 48, 202);
      c.textAlign = 'left';
    }
    if (mask) {
      R(c, 96, 157, 14, 4, '#1b2026');
      R(c, 98, 157, 10, 1, '#8a939c');
    }
    if (aiming) {
      R(118, 155, 32, 3, '#2a3038');
      R(148, 154, 10, 5, '#0d1218');
      if (holding) {
        c.globalAlpha = 0.5 + 0.3 * Math.sin(time * 22);
        ellipse(158, 156, 7, 4, '#ffe8a0');
        c.globalAlpha = 1;
      }
    }
    // мешок
    drawBag(140, 190, Math.min(1, loot / maxLoot));
    // сообщение
    if (msgT > 0 && msg) {
      c.font = '700 8px "Golos Text", sans-serif';
      c.textAlign = 'left';
      const w = c.measureText(msg).width + 16;
      R(12, 30, w, 16, 'rgba(8,14,21,.85)');
      c.fillStyle = '#ffe8b0';
      c.fillText(msg, 20, 41);
    }
    if (flash > 0) {
      c.fillStyle = 'rgba(200,68,59,' + (flash * 0.5) + ')';
      c.fillRect(0, 0, 360, 220);
    }
    // подпись
    c.textAlign = 'center';
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(255,232,176,.7)';
    c.fillText(kind === 'bank' ? S('bankShort') : S('storeShort'), 180, 212);
    c.textAlign = 'left';
  }
  function drawStore(time) {
    // прилавок
    R(70, 100, 240, 58, '#5e4128');
    R(74, 104, 232, 50, '#8a6242');
    R(74, 104, 232, 3, '#a88050');
    R(74, 150, 232, 4, '#3a2a20');
    // касса
    R(240, 88, 48, 26, '#3a424c');
    R(244, 92, 40, 10, '#1b2838');
    R(246, 94, 10, 6, '#5bd1c8');
    // охранник
    window.GAME_ART.drawPerson(c, 314, 184, { skin: '#e8bb91', hair: '#241a18', coat: '#2a3442', hat: '#2f3a52', hatType: 'cap', pants: '#1e2530', noStar: true }, 'left', 0, 1.2);
    // кассир за прилавком
    window.GAME_ART.drawPerson(c, 250, 100, CASHIER, 'left', Math.floor(time * 2) % 2, 1.2);
    // товары
    for (let i = 0; i < 5; i++) R(90 + i * 30, 112, 16, 8, ['#d9a64f', '#c8443b', '#5b8f6a', '#e05a8f', '#e8b45a'][i]);
    // тревожная кнопка
    c.globalAlpha = alarm > 50 ? 0.7 : 0.3;
    R(268, 118, 10, 5, alarm > 50 ? '#ff5a4a' : '#5a2a2a');
    c.globalAlpha = 1;
  }
  function drawSafe(time) {
    R(190, 60, 120, 118, '#2f3338');
    R(194, 64, 112, 110, '#4a5058');
    R(198, 68, 104, 102, '#343a40');
    // дверь
    R(202, 72, 96, 94, '#5a626a');
    R(206, 76, 88, 86, '#41474f');
    // петли
    R(204, 80, 5, 10, '#22262a');
    R(204, 140, 5, 10, '#22262a');
    // диск
    const cx = 250, cy = 118, r = 30;
    ellipse(cx, cy, r + 4, r + 4, '#22262a');
    ellipse(cx, cy, r, r, '#788089');
    ellipse(cx, cy, r - 4, r - 4, '#4a5058');
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      R(cx + Math.cos(a) * (r - 8) - 1, cy + Math.sin(a) * (r - 8) - 1, 2, 2, '#c8d0d8');
    }
    const deg = ((dialAngle * 180 / Math.PI) % 360 + 360) % 360;
    c.save();
    c.translate(cx, cy);
    c.rotate(deg * Math.PI / 180);
    R(-2, -r + 5, 4, 16, '#ffd98a');
    R(-1, -r + 2, 2, 5, '#fff0c0');
    c.restore();
    ellipse(cx, cy, 6, 6, '#22262a');
    if (near) {
      c.globalAlpha = 0.4 + 0.3 * Math.sin(time * 18);
      ellipse(cx, cy, r + 9, r + 9, '#ffd98a');
      c.globalAlpha = 1;
    }
    c.font = '700 8px "Golos Text", sans-serif';
    c.textAlign = 'center';
    c.fillStyle = near ? '#ffd98a' : 'rgba(255,232,176,.55)';
    c.fillText(String(Math.floor(deg / 3.6)), cx, 178);
    c.fillText(dialStep + ' / ' + TARGETS, cx, 190);
    c.textAlign = 'left';
    // охранник/кассир
    window.GAME_ART.drawPerson(c, 314, 184, { skin: '#e3b48d', hair: '#241a18', coat: '#2a3442', hat: '#2f3a52', hatType: 'cap', pants: '#1e2530', noStar: true }, 'left', 0, 1.2);
    R(196, 160, 20, 4, '#22262a');
    if (lockType === 'drill') {
      R(238, 106, 24, 6, '#8a5a32');
      R(260, 104, 6, 10, '#2a3038');
      R(238, 104, 4, 10, '#c8443b');
      R(206, 196, 88, 5, 'rgba(0,0,0,.5)');
      R(206, 196, 88 * clamp(drillProgress / 100, 0, 1), 5, '#ffd98a');
    }
  }
  function drawBag(x, y, fill) {
    ellipse(x, y + 3, 14, 4, 'rgba(0,0,0,.3)');
    c.fillStyle = '#8a6242';
    c.beginPath();
    c.moveTo(x - 11, y - 8);
    c.lineTo(x + 11, y - 8);
    c.lineTo(x + 8, y + 6);
    c.lineTo(x - 8, y + 6);
    c.closePath(); c.fill();
    R(x - 6, y - 14, 12, 8, '#a87a4a');
    R(x - 4, y - 17, 8, 4, '#6a4a2a');
    if (fill > 0) {
      c.globalAlpha = Math.min(1, fill * 1.4);
      R(x - 5, y - 12, 10, 5, '#5fbf6a');
      R(x - 4, y - 11, 8, 1, '#bff0b0');
      c.globalAlpha = 1;
    }
  }

  holdBtn.addEventListener('pointerdown', holdStart);
  holdBtn.addEventListener('pointerup', holdEnd);
  holdBtn.addEventListener('pointercancel', holdEnd);
  holdBtn.addEventListener('pointerleave', holdEnd);
  window.addEventListener('pointerup', holdEnd);
  leaveBtn.addEventListener('click', leave);
  exitBtn.addEventListener('click', () => { if (finished) return; close(false); });
  window.addEventListener('keydown', e => {
    if (!active || finished) return;
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    e.preventDefault();
    if (phase === 'vault') {
      if (lockType === 'drill') { holding = true; holdBtn.classList.add('pressed'); }
      else tryVault();
    } else { holding = true; holdBtn.classList.add('pressed'); }
  });
  window.addEventListener('keyup', e => {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    holding = false;
    holdBtn.classList.remove('pressed');
  });
  if (window.UFA_I18N) window.UFA_I18N.onChange(() => { if (active) { titleEl.textContent = kind === 'bank' ? S('bank') : S('store'); kickerEl.textContent = S('robbery'); const al = document.getElementById('robberyAlarmLabel'); const nl = document.getElementById('robberyNoiseLabel'); const tl = document.getElementById('robberyThreatLabel'); if (al) al.textContent = S('alarmLabel'); if (nl) nl.textContent = S('noiseLabel'); if (tl) tl.textContent = S('threat'); updateHud(); } });

  window.GAME_ROBBERY = { open, abort, assist, get active() { return active; }, get debug() { return { phase, threat, alarm, loot, dialStep, near, maxLoot, partner, role: partnerRole, getaway }; } };
})();
