/* =========================================================
   СУД И ТЮРЬМА — короткие кинематографичные сцены
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('justiceScreen');
  const cv = document.getElementById('justiceCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const kickerEl = document.getElementById('justiceKicker');
  const titleEl = document.getElementById('justiceTitle');
  const textEl = document.getElementById('justiceText');
  const nextBtn = document.getElementById('justiceNext');

  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const ellipse = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  const ALICE = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', coat: '#e08aa8', scarf: '#fff0d8', hatType: 'none', pants: '#2f3d4d', noStar: true };
  const ALICE_PRISON = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', build: 'slim', coat: '#d97a2a', scarf: '#b85f1e', hatType: 'none', pants: '#c46a1e', noStar: true };
  const GUARD = { skin: '#e8bb91', hair: '#241a18', build: 'stocky', hairStyle: 'buzz', coat: '#2f4a7a', hat: '#2f3a52', hatType: 'cap', pants: '#2a3442', beard: '#3a2a20', noStar: true };
  const JUDGE = { skin: '#dda87e', hair: '#6a6a6a', coat: '#3a2a3a', scarf: '#8a2a2a', hatType: 'none', pants: '#1e1a20', expression: 'angry', noStar: true };

  let active = false, cb = null, type = 'court', t = 0, raf = 0, last = 0, sentence = 1, bail = 500, lastBang = -1, verdictBang = false, startedAt = 0;

  const STR = {
    ru: {
      courtK: 'СУД · УФА', courtT: 'Приговор', courtText: 'Срок: {n} дн. Залог: ${b}.',
      judgeLines: ['Подсудимая, вам слово.', 'Суд рассмотрел все обстоятельства.', 'Приговор окончателен.'],
      verdict: 'ПРИГОВОР',
      intakeK: 'ТЮРЬМА · ПРИЁМ', intakeT: 'Добро пожаловать', intakeText: 'Срок: {n} дн. Вещи сданы, камера назначена.',
      next: 'Дальше'
    },
    en: {
      courtK: 'COURT · UFA', courtT: 'Verdict', courtText: 'Sentence: {n} days. Bail: ${b}.',
      judgeLines: ['The defendant may speak.', 'The court has reviewed everything.', 'The verdict is final.'],
      verdict: 'VERDICT',
      intakeK: 'PRISON · INTAKE', intakeT: 'Welcome', intakeText: 'Sentence: {n} days. Belongings taken, cell assigned.',
      next: 'Next'
    }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];
  const S = (k, v) => {
    let s = L()[k] || k;
    if (v) for (const key in v) s = s.replace(new RegExp('\\{' + key + '\\}', 'g'), v[key]);
    return s;
  };

  function openCourt(opts, onDone) {
    type = 'court'; sentence = opts.sentence || 1; bail = opts.bail || 500; cb = onDone || null;
    start();
  }
  function openIntake(opts, onDone) {
    type = 'intake'; sentence = opts.sentence || 1; cb = onDone || null;
    start();
  }
  function start() {
    active = true; t = 0; lastBang = -1; verdictBang = false; startedAt = performance.now();
    screen.hidden = false;
    kickerEl.textContent = S(type === 'court' ? 'courtK' : 'intakeK');
    titleEl.textContent = S(type === 'court' ? 'courtT' : 'intakeT');
    textEl.textContent = type === 'court' ? S('courtText', { n: sentence, b: bail }) : S('intakeText', { n: sentence });
    nextBtn.textContent = S('next');
    nextBtn.hidden = true;
    if (raf) cancelAnimationFrame(raf);
    last = 0; raf = requestAnimationFrame(loop);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(type === 'court' ? 'stamp' : 'close');
  }
  function close() {
    if (!active) return;
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    const f = cb; cb = null;
    if (f) f();
  }
  nextBtn.addEventListener('click', close);

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    t = Math.max(0, (now - startedAt) / 1000);
    if (type === 'court') {
      const cyc = Math.floor(t / 2.6);
      if (t % 2.6 >= 1.9 && cyc !== lastBang) {
        lastBang = cyc;
        if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('gavel');
      }
      if (t >= 6.2 && !verdictBang) {
        verdictBang = true;
        if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('gavel');
      }
    }
    if (t > 2.6) nextBtn.hidden = false;
    draw(t);
    raf = requestAnimationFrame(loop);
  }

  function draw(time) {
    if (type === 'court') drawCourt(time); else drawIntake(time);
  }

  function drawCourt(time) {
    const ph = time % 2.6;
    let lift = 0, impact = 0;
    if (ph >= 1.35 && ph < 1.9) lift = Math.sin((ph - 1.35) / 0.55 * Math.PI / 2);
    else if (ph >= 1.9 && ph < 2.25) impact = 1 - (ph - 1.9) / 0.35;
    const shake = impact > 0 ? Math.sin(time * 70) * 1.5 * impact : 0;

    // стена зала
    R(0, 0, 480, 270, '#2b241e');
    for (let x = 0; x < 480; x += 32) R(x, 0, 1, 205, 'rgba(0,0,0,.16)');
    R(0, 150, 480, 3, '#5a4432');
    R(0, 153, 480, 52, '#33271f');
    for (let x = 0; x < 480; x += 64) R(x, 153, 1, 52, 'rgba(0,0,0,.2)');
    // колонны
    for (const cx of [8, 456]) {
      R(cx, 14, 16, 198, '#4a3a2c');
      R(cx + 2, 14, 3, 198, '#6a5440');
      R(cx + 12, 14, 2, 198, '#2a2018');
      R(cx - 3, 8, 22, 10, '#6a5440');
      R(cx - 3, 212, 22, 9, '#3a2c22');
      R(cx - 3, 8, 22, 2, '#8a7050');
    }
    // вывеска
    R(152, 10, 176, 24, '#1b1712');
    R(152, 10, 176, 1, '#c8a060');
    R(152, 33, 176, 1, '#8a6242');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 11px "Pixelify Sans", "Golos Text", sans-serif';
    c.fillStyle = '#e8c78a';
    c.fillText(window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'UFA COURT' : 'СУД УФЫ', 240, 22);
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    // лампа
    R(239, 36, 2, 14, '#3a3028');
    R(226, 50, 28, 3, '#4a3a28');
    c.fillStyle = '#4a3a28';
    c.beginPath(); c.moveTo(228, 50); c.lineTo(252, 50); c.lineTo(248, 58); c.lineTo(232, 58); c.closePath(); c.fill();
    R(224, 58, 32, 3, '#2a2018');
    c.globalAlpha = 0.08 + 0.02 * Math.sin(time * 2);
    c.fillStyle = '#ffe6b0';
    c.beginPath(); c.moveTo(232, 62); c.lineTo(248, 62); c.lineTo(300, 150); c.lineTo(180, 150); c.closePath(); c.fill();
    c.globalAlpha = 1;
    ellipse(240, 60, 6, 3, '#ffe8b0');

    // пол
    R(0, 205, 480, 65, '#33251c');
    for (let i = 0; i < 7; i++) R(0, 212 + i * 9, 480, 1, 'rgba(0,0,0,.16)');
    for (let i = 0; i < 9; i++) R(20 + i * 54, 205, 1, 65, 'rgba(0,0,0,.12)');

    // судья за трибуной
    R(220, 80, 40, 16, '#3a2a3a');
    R(220, 80, 40, 1, '#4a3a4a');
    R(236, 80, 8, 16, '#8a2a2a');
    R(238, 82, 4, 12, '#b03a3a');
    window.GAME_ART.drawPerson(c, 240, 124, JUDGE, 'down', 0, 1.9, { expression: 'angry' });
    if (time < 6.4) {
      const lines = S('judgeLines');
      const line = Array.isArray(lines) ? lines[Math.floor(time / 2.2) % lines.length] : '';
      if (line) {
        c.font = '700 7px "Golos Text", sans-serif';
        const bw = Math.min(150, c.measureText(line).width + 12);
        const bx = Math.min(468 - bw, 292);
        const by = 42 + Math.sin(time * 3) * 1.2;
        R(c, bx, by, bw, 16, 'rgba(8,12,16,.9)');
        R(c, bx, by, bw, 1, 'rgba(255,217,138,.6)');
        R(c, bx + 6, by + 16, 4, 3, 'rgba(8,12,16,.9)');
        c.fillStyle = '#ffe8b0';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(line, bx + bw / 2, by + 8);
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
      }
    }

    // трибуна
    R(112, 194, 256, 11, '#4a3524');
    R(117, 190, 246, 5, '#5e4630');
    R(120, 100, 240, 92, '#6a4a2e');
    for (let x = 128; x < 356; x += 24) R(x, 104, 1, 86, 'rgba(0,0,0,.16)');
    R(120, 100, 240, 2, '#8a6242');
    R(120, 188, 240, 4, '#4a3222');
    // верхняя столешница
    R(115, 94, 250, 8, '#a07848');
    R(115, 94, 250, 2, '#c8a060');
    R(115, 101, 250, 2, '#5e4128');
    R(115, 103, 250, 1, '#3a2818');
    // резные панели
    for (const px of [130, 206, 282]) {
      R(px, 110, 68, 58, '#4a3222');
      R(px + 2, 112, 64, 54, '#7a5636');
      R(px + 2, 112, 64, 2, '#96703f');
      R(px + 2, 164, 64, 2, '#5a3e28');
      R(px + 5, 115, 58, 48, 'rgba(0,0,0,.06)');
      R(px + 8, 118, 52, 1, 'rgba(255,240,200,.12)');
      R(px + 6, 158, 56, 1, 'rgba(0,0,0,.18)');
    }
    // латунная табличка
    R(214, 128, 52, 14, '#c8a060');
    R(214, 128, 52, 1, '#f0d090');
    R(214, 141, 52, 1, '#8a6242');
    c.font = '700 6px "Golos Text", sans-serif';
    c.fillStyle = '#3a2818';
    c.textAlign = 'center';
    c.fillText(window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'JUDGE' : 'СУДЬЯ', 240, 137);
    c.textAlign = 'left';
    // ящики с ручками
    for (const dx of [132, 268]) {
      R(dx, 176, 80, 12, '#5a3e28');
      R(dx, 176, 80, 1, '#7a5636');
      R(dx + 34, 181, 12, 2, '#c8a060');
    }
    // бумаги на столе
    R(129, 83, 34, 12, '#e8dcc4');
    R(131, 85, 30, 8, '#f4ead6');
    for (let i = 0; i < 4; i++) R(134, 87 + i * 2, 22, 1, '#b8a888');
    R(158, 86, 18, 9, '#e8dcc4');
    R(160, 88, 14, 5, '#f4ead6');
    // молоток и подставка
    const bx = 302 + Math.round(shake);
    const by = 88 + Math.round(impact * 1.5);
    R(bx - 2, by - 4, 36, 6, '#4a3222');
    R(bx + 2, by - 7, 28, 4, '#8a6242');
    R(bx + 4, by - 7, 24, 1, '#b08a4a');
    const gx = 316 + Math.round(shake);
    const gy = 78 - lift * 20 + impact * 1;
    R(gx + 8, gy + 4, 3, 14, '#5e4128');
    R(gx + 8, gy + 4, 1, 14, '#8a6242');
    R(gx, gy - 3, 20, 7, '#8a5a32');
    R(gx, gy - 3, 20, 2, '#b0804a');
    R(gx + 2, gy + 3, 16, 2, '#5e4128');
    R(gx + 18, gy - 1, 3, 4, '#c8a060');
    if (impact > 0) {
      c.globalAlpha = impact * 0.8;
      R(gx - 8, by - 10 - impact * 4, 2, 2, '#d8c8a8');
      R(gx + 26, by - 12 - impact * 3, 2, 2, '#d8c8a8');
      R(gx + 12, by - 16 - impact * 5, 1, 2, '#d8c8a8');
      R(bx - 6, by - 2, 48, 1, 'rgba(255,240,200,.5)');
      c.globalAlpha = 1;
    }
    // микрофон и стакан
    R(352, 78, 2, 16, '#2a2a2a');
    R(349, 73, 8, 5, '#4a4a4a');
    R(351, 78, 4, 2, '#2a2a2a');
    R(366, 80, 7, 12, 'rgba(180,220,240,.55)');
    R(366, 85, 7, 6, 'rgba(120,190,220,.55)');
    R(366, 80, 7, 1, '#e8f6ff');

    // ограждение перед трибуной
    R(104, 206, 272, 3, '#8a6242');
    R(104, 206, 272, 1, '#b08a4a');
    for (const px of [108, 240, 372]) R(px, 206, 3, 16, '#5e4128');

    // адвокат и прокурор
    const LAW1 = { skin: '#e0b08a', hair: '#241a18', coat: '#2f3a4a', hatType: 'none', pants: '#1e2530', noStar: true };
    const LAW2 = { skin: '#dda87e', hair: '#3b2a20', coat: '#4a2f35', hatType: 'none', pants: '#2a2028', noStar: true };
    R(50, 206, 74, 6, '#5e4128');
    R(54, 212, 3, 16, '#3a2818');
    R(117, 212, 3, 16, '#3a2818');
    R(56, 202, 20, 3, '#f4ead6');
    R(58, 198, 16, 3, '#e8dcc4');
    window.GAME_ART.drawPerson(c, 88, 206, LAW1, 'down', 0, 1.3);
    R(356, 206, 74, 6, '#5e4128');
    R(360, 212, 3, 16, '#3a2818');
    R(423, 212, 3, 16, '#3a2818');
    R(378, 202, 20, 3, '#f4ead6');
    R(380, 198, 16, 3, '#e8dcc4');
    window.GAME_ART.drawPerson(c, 405, 206, LAW2, 'down', 0, 1.3);

    // Элис и конвой
    window.GAME_ART.drawPerson(c, 240, 240, ALICE, 'down', 0, 1.45, { expression: 'sad' });
    window.GAME_ART.drawPerson(c, 203, 242, GUARD, 'right', 0, 1.35);
    window.GAME_ART.drawPerson(c, 277, 242, GUARD, 'left', 0, 1.35);
    R(203, 242, 74, 3, 'rgba(0,0,0,.22)');

    // затемнение по краям и подпись
    const vg = c.createRadialGradient(240, 130, 40, 240, 130, 260);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.38)');
    c.fillStyle = vg;
    c.fillRect(0, 0, 480, 270);
    if (time > 6.2) {
      const vp = Math.min(1, (time - 6.2) / 0.45);
      c.globalAlpha = vp * 0.78;
      R(0, 0, 480, 270, '#05070a');
      c.globalAlpha = vp;
      R(120, 84, 240, 92, 'rgba(12,14,18,.96)');
      R(120, 84, 240, 2, '#c8a060');
      R(120, 174, 240, 2, '#8a6242');
      c.textAlign = 'center';
      c.font = '700 20px "Pixelify Sans", "Golos Text", sans-serif';
      c.fillStyle = '#ffe8b0';
      c.fillText(S('verdict'), 240, 116);
      c.font = '700 9px "Golos Text", sans-serif';
      c.fillStyle = '#ffd9a8';
      c.fillText(S('courtText', { n: sentence, b: bail }), 240, 140);
      c.font = '600 7px "Golos Text", sans-serif';
      c.fillStyle = 'rgba(232,180,90,.75)';
      c.fillText(S('courtK'), 240, 160);
      c.textAlign = 'left';
      c.globalAlpha = 1;
    }
    c.textAlign = 'center';
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(255,232,176,.7)';
    c.fillText(S('courtK'), 240, 262);
    c.textAlign = 'left';
  }

  function drawIntake(time) {
    R(0, 0, 480, 180, '#6a7a82');
    R(0, 0, 480, 8, '#3a464a');
    R(0, 180, 480, 90, '#4a5250');
    R(0, 180, 480, 4, '#5a6260');
    // тюремная стена
    R(40, 30, 400, 110, '#3a4140');
    for (let i = 0; i < 7; i++) R(40 + i * 58, 30, 4, 110, '#24282b');
    R(40, 30, 400, 4, '#24282b');
    // ворота
    R(190, 54, 100, 86, '#1b1f21');
    R(196, 60, 88, 76, '#2f3a3a');
    R(238, 60, 4, 76, '#151a1a');
    R(200, 86, 32, 3, '#8a939c');
    R(248, 86, 32, 3, '#8a939c');
    // автобус
    R(30, 140, 120, 38, '#d9dde2');
    R(34, 144, 112, 20, '#7fc6d4');
    R(38, 146, 30, 16, '#cfe6ff');
    R(74, 146, 30, 16, '#cfe6ff');
    R(110, 146, 30, 16, '#cfe6ff');
    ellipse(50, 180, 12, 8, '#1b2026');
    ellipse(130, 180, 12, 8, '#1b2026');
    R(30, 164, 120, 4, '#8a939c');
    // Элис и конвой
    window.GAME_ART.drawPerson(c, 220, 186, ALICE_PRISON, 'right', Math.floor(time * 4) % 2, 1.35, { cuffed: true, expression: 'sad' });
    window.GAME_ART.drawPerson(c, 195, 188, GUARD, 'right', 0, 1.3);
    window.GAME_ART.drawPerson(c, 246, 188, GUARD, 'left', 0, 1.3);
    R(190, 188, 58, 4, 'rgba(0,0,0,.22)');
    // решётка на переднем плане
    c.globalAlpha = 0.35;
    for (let i = 0; i < 8; i++) R(i * 64, 0, 3, 270, '#0e1212');
    c.globalAlpha = 1;
    c.textAlign = 'center';
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(255,232,176,.7)';
    c.fillText(S('intakeK'), 240, 252);
    c.textAlign = 'left';
  }

  if (window.UFA_I18N) window.UFA_I18N.onChange(() => {
    if (!active) return;
    kickerEl.textContent = S(type === 'court' ? 'courtK' : 'intakeK');
    titleEl.textContent = S(type === 'court' ? 'courtT' : 'intakeT');
    textEl.textContent = type === 'court' ? S('courtText', { n: sentence, b: bail }) : S('intakeText', { n: sentence });
    nextBtn.textContent = S('next');
  });

  window.GAME_JUSTICE = { openCourt, openIntake, get active() { return active; } };
})();
