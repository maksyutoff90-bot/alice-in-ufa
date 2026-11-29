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
  const ALICE = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', glasses: 'white', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', coat: '#e08aa8', scarf: '#fff0d8', hatType: 'none', pants: '#2f3d4d', noStar: true };
  const ALICE_PRISON = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', glasses: 'white', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', build: 'slim', coat: '#d97a2a', scarf: '#b85f1e', hatType: 'none', pants: '#c46a1e', noStar: true };
  const GUARD = { skin: '#e8bb91', hair: '#241a18', build: 'stocky', hairStyle: 'buzz', coat: '#2f4a7a', hat: '#2f3a52', hatType: 'cap', pants: '#2a3442', beard: '#3a2a20', noStar: true };
  const JUDGE = { skin: '#dda87e', hair: '#6a6a6a', coat: '#2a2530', hatType: 'none', pants: '#1e1a20', expression: 'angry', noStar: true };

  let active = false, cb = null, type = 'court', t = 0, raf = 0, last = 0, sentence = 1, bail = 500;

  const STR = {
    ru: {
      courtK: 'СУД · УФА', courtT: 'Приговор', courtText: 'Срок: {n} дн. Залог: ${b}.',
      intakeK: 'ТЮРЬМА · ПРИЁМ', intakeT: 'Добро пожаловать', intakeText: 'Срок: {n} дн. Вещи сданы, камера назначена.',
      next: 'Дальше'
    },
    en: {
      courtK: 'COURT · UFA', courtT: 'Verdict', courtText: 'Sentence: {n} days. Bail: ${b}.',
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
    active = true; t = 0;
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
    last = now; t += dt;
    if (t > 2.6) nextBtn.hidden = false;
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  }

  function draw(time) {
    if (type === 'court') drawCourt(time); else drawIntake(time);
  }

  function drawCourt(time) {
    R(0, 0, 480, 270, '#3a2a24');
    R(0, 0, 480, 8, '#241a16');
    // панели
    for (let i = 0; i < 8; i++) R(0, 8 + i * 30, 480, 1, 'rgba(255,255,255,.03)');
    // трибуна судьи
    R(140, 40, 200, 70, '#5e4128');
    R(146, 46, 188, 58, '#7a5636');
    R(150, 50, 180, 6, '#a07848');
    // герб
    ellipse(240, 74, 22, 22, '#8a6242');
    ellipse(240, 74, 17, 17, '#c8a060');
    // судья
    window.GAME_ART.drawPerson(c, 240, 52, JUDGE, 'down', 0, 1.25);
    // молоток
    const gx = 310, gy = 78 + Math.round(Math.sin(time * 2) > 0.7 ? 3 : 0);
    R(gx - 10, gy, 20, 4, '#8a5a32');
    R(gx - 2, gy - 10, 4, 12, '#5e4128');
    // стол
    R(110, 118, 260, 10, '#8a6242');
    R(120, 128, 10, 30, '#6a4a32');
    R(350, 128, 10, 30, '#6a4a32');
    // Элис
    window.GAME_ART.drawPerson(c, 235, 176, ALICE, 'down', 0, 1.45, { expression: 'sad' });
    // охрана
    window.GAME_ART.drawPerson(c, 195, 180, GUARD, 'right', 0, 1.35);
    window.GAME_ART.drawPerson(c, 280, 180, GUARD, 'left', 0, 1.35);
    // скамьи
    R(20, 205, 130, 8, '#5e4128');
    R(20, 220, 130, 4, '#4a3222');
    R(330, 205, 130, 8, '#5e4128');
    R(330, 220, 130, 4, '#4a3222');
    // подпись
    c.textAlign = 'center';
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(255,232,176,.7)';
    c.fillText(S('courtK'), 240, 250);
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
