/* =========================================================
   ФИНАЛЬНЫЕ СЦЕНЫ — криминальная Уфа и дорога на свободу
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('finaleScreen');
  const cv = document.getElementById('finaleCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const kickerEl = document.getElementById('finaleKicker');
  const titleEl = document.getElementById('finaleTitle');
  const textEl = document.getElementById('finaleText');
  const nextBtn = document.getElementById('finaleNext');

  const ALICE = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', build: 'slim', coat: '#e08aa8', scarf: '#fff0d8', hatType: 'none', pants: '#2f3d4d', noStar: true };
  const ALICE_DARK = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', build: 'slim', coat: '#5a3f63', scarf: '#2f3d4d', hatType: 'hood', pants: '#24242c', noStar: true };
  const ALICE_ROAD = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', build: 'slim', coat: '#e08aa8', scarf: '#fff0d8', hatType: 'hood', pants: '#2f3d4d', noStar: true, backpack: true };

  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const ellipse = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };

  const STR = {
    ru: {
      crimeK: 'УФА · НОЧЬ',
      crimeT: 'Криминальная Уфа',
      crimeText: 'Деньги собраны. Город знает твоё имя — но не твою совесть.',
      escapeK: 'ТРАССА · РАССВЕТ',
      escapeT: 'Дорога на свободу',
      escapeText: 'Ты выбралась. Впереди — рассвет, трасса и жизнь, которую никто не будет решать за тебя.',
      airportK: 'АЭРОПОРТ · УФА',
      airportT: 'Билет на двоих',
      airportText: 'В конверте — фото. Роберт улыбается кому-то другому. Ты держишь его и плачешь у выхода на посадку.',
      next: 'Дальше'
    },
    en: {
      crimeK: 'UFA · NIGHT',
      crimeT: 'Criminal Ufa',
      crimeText: 'The money is gathered. The city knows your name — but not your conscience.',
      escapeK: 'HIGHWAY · DAWN',
      escapeT: 'Road to Freedom',
      escapeText: 'You got out. Ahead lie dawn, the highway, and a life nobody else gets to decide for you.',
      airportK: 'AIRPORT · UFA',
      airportT: 'A Ticket for Two',
      airportText: 'In the envelope — a photo. Robert is smiling at someone else. You hold it and cry by the departure gate.',
      next: 'Next'
    }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];
  const S = k => (L()[k] || k);

  let active = false, cb = null, kind = 'crime', t = 0, raf = 0, last = 0;

  function open(k, onDone) {
    kind = k === 'escape' ? 'escape' : k === 'airport' ? 'airport' : 'crime';
    cb = onDone || null;
    active = true; t = 0;
    screen.hidden = false;
    kickerEl.textContent = S(kind + 'K');
    titleEl.textContent = S(kind + 'T');
    textEl.textContent = S(kind + 'Text');
    nextBtn.textContent = S('next');
    nextBtn.hidden = true;
    if (raf) cancelAnimationFrame(raf);
    last = 0; raf = requestAnimationFrame(loop);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(kind === 'crime' ? 'stamp' : 'travel');
  }

  function close() {
    if (!active) return;
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    const f = cb; cb = null;
    if (f) f();
  }

  function abort() {
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true; cb = null;
  }

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; t += dt;
    if (t > 2.6) nextBtn.hidden = false;
    if (kind === 'crime') drawCrime(now / 1000);
    else if (kind === 'airport') drawAirport(now / 1000);
    else drawEscape(now / 1000);
    raf = requestAnimationFrame(loop);
  }

  function drawCrime(time) {
    // ночное небо
    for (let i = 0; i < 12; i++) {
      const k = i / 11;
      R(0, i * 18, 480, 19, mix('#0a1020', '#1c2a3c', k));
    }
    // луна
    c.globalAlpha = 0.16;
    ellipse(382, 48, 34, 34, '#dfe8ff');
    c.globalAlpha = 1;
    ellipse(382, 48, 16, 16, '#e8eef4');
    ellipse(376, 44, 13, 13, '#0f1724');
    // силуэты города
    const buildings = [[0, 150, 60, 120], [48, 120, 44, 150], [86, 160, 54, 110], [132, 104, 40, 166], [166, 138, 58, 132], [216, 88, 44, 182], [252, 132, 52, 138], [296, 150, 40, 120], [330, 116, 58, 154], [382, 142, 46, 128], [422, 120, 58, 150]];
    for (const b of buildings) {
      R(b[0], b[1], b[2], b[3], '#101a26');
      R(b[0], b[1], b[2], 2, '#22303e');
      for (let wy = b[1] + 8; wy < b[1] + b[3] - 6; wy += 12) {
        for (let wx = b[0] + 6; wx < b[0] + b[2] - 6; wx += 10) {
          if ((wx * 7 + wy * 13) % 5 < 2) R(wx, wy, 3, 4, (wx + wy) % 3 ? '#e8c46a' : '#8ac8d8');
        }
      }
    }
    // неоновая вывеска
    const glow = 0.55 + 0.2 * Math.sin(time * 3);
    c.globalAlpha = glow * 0.5;
    ellipse(308, 96, 58, 20, '#ff5a7a');
    c.globalAlpha = 1;
    R(270, 88, 76, 18, '#1a1420');
    R(272, 90, 72, 14, '#2a1a2a');
    c.font = '700 12px "Pixelify Sans", "Golos Text", sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#ff8aa0';
    c.fillText(window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'UFA' : 'УФА', 308, 102);
    c.fillStyle = '#8ad8e8';
    c.font = '700 7px "Golos Text", sans-serif';
    c.fillText('24 ЧАСА', 308, 111);
    c.textAlign = 'left';
    // фонари
    for (const lx of [72, 196, 336, 436]) {
      R(lx, 116, 3, 92, '#26323c');
      R(lx - 8, 114, 19, 4, '#37454f');
      c.globalAlpha = 0.14;
      ellipse(lx + 1, 118, 26, 12, '#ffe8b0');
      c.globalAlpha = 1;
      R(lx - 2, 116, 7, 3, '#ffe8b0');
    }
    // мокрый асфальт
    R(0, 208, 480, 62, '#121820');
    R(0, 208, 480, 2, '#2a3440');
    for (let i = 0; i < 20; i++) {
      const rx = (i * 97) % 480;
      R(rx, 220 + (i % 4) * 10, 24 + (i % 5) * 6, 1, 'rgba(160,200,220,.12)');
    }
    // отражение неона
    c.globalAlpha = 0.14 + 0.05 * Math.sin(time * 3);
    R(286, 210, 44, 52, '#ff5a7a');
    c.globalAlpha = 1;
    // полицейские огни вдалеке
    const blink = Math.sin(time * 8) > 0;
    c.globalAlpha = 0.7;
    ellipse(444, 176, 16, 10, blink ? '#ff5a4a' : '#4a8aff');
    c.globalAlpha = 1;
    R(452, 166, 6, 40, '#1c242c');
    // дождь
    c.strokeStyle = 'rgba(180,210,230,.35)';
    c.lineWidth = 1;
    for (let i = 0; i < 70; i++) {
      const x = (i * 53 + time * 120) % 500 - 10;
      const y = (i * 31 + time * 300) % 280;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y + 8); c.stroke();
    }
    // Элис с сумкой
    ellipse(214, 246, 22, 6, 'rgba(0,0,0,.4)');
    window.GAME_ART.drawPerson(c, 214, 242, ALICE_DARK, 'right', 0, 2.0, { expression: 'determined' });
    // сумка с деньгами
    R(244, 224, 22, 20, '#3a3026');
    R(244, 224, 22, 3, '#5a4a38');
    R(250, 218, 10, 7, '#3a3026');
    c.font = '700 10px "Pixelify Sans", "Golos Text", sans-serif';
    c.fillStyle = '#e8c46a';
    c.fillText('$', 251, 239);
    // дым/пар
    c.globalAlpha = 0.08;
    ellipse(250, 210, 40, 14, '#d8e8f0');
    c.globalAlpha = 1;
    // подпись
    c.textAlign = 'center';
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(255,232,176,.7)';
    c.fillText(S('crimeK'), 240, 258);
    c.textAlign = 'left';
  }

  function drawEscape(time) {
    // рассвет
    for (let i = 0; i < 15; i++) {
      const k = i / 14;
      R(0, i * 14, 480, 15, mix('#16223c', '#e8a06a', k));
    }
    // солнце
    const sunY = 150 + Math.sin(time * 0.4) * 2;
    c.globalAlpha = 0.2;
    ellipse(330, sunY, 70, 70, '#ffe8b0');
    c.globalAlpha = 0.35;
    ellipse(330, sunY, 42, 42, '#ffd98a');
    c.globalAlpha = 1;
    ellipse(330, sunY, 22, 22, '#fff0c8');
    // облака
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 130 + time * 8) % 560) - 40;
      const cy = 52 + (i % 3) * 18;
      c.globalAlpha = 0.35;
      ellipse(cx, cy, 36, 8, '#f4d8c0');
      ellipse(cx + 20, cy - 4, 22, 7, '#f4d8c0');
      c.globalAlpha = 1;
    }
    // поля
    R(0, 150, 480, 120, '#3a4a34');
    R(0, 150, 480, 6, '#5a6a44');
    for (let i = 0; i < 18; i++) R((i * 37) % 480, 160 + (i % 5) * 16, 18, 1, 'rgba(20,30,18,.35)');
    // дорога
    c.fillStyle = '#2a2b2e';
    c.beginPath();
    c.moveTo(252, 150); c.lineTo(292, 150); c.lineTo(420, 270); c.lineTo(60, 270); c.closePath(); c.fill();
    c.fillStyle = '#3a3b40';
    c.beginPath();
    c.moveTo(262, 150); c.lineTo(282, 150); c.lineTo(330, 270); c.lineTo(210, 270); c.closePath(); c.fill();
    // разметка
    for (let i = 0; i < 7; i++) {
      const y = 158 + i * 16;
      const h = 4 + i * 1.2;
      const w = 2 + i * 0.8;
      R(270 - w / 2, y, w, h, '#e8e2c8');
    }
    // обочина
    R(0, 214, 480, 56, '#2a3327');
    R(0, 214, 480, 2, '#46523a');
    // указатель
    R(56, 156, 4, 66, '#5a4a38');
    R(28, 150, 62, 18, '#e8e2d2');
    R(28, 150, 62, 2, '#fff8ea');
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillStyle = '#2a2a2a';
    c.fillText(window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'UFA' : 'УФА', 34, 163);
    c.fillStyle = '#c8443b';
    c.fillText('→', 74, 163);
    // машина
    const carX = 306 + Math.sin(time * 0.6) * 2;
    window.GAME_ART.drawCar(c, carX, 206, -Math.PI / 2, true, time, '#c8443b', 'soviet');
    // фары
    c.globalAlpha = 0.18;
    ellipse(carX, 176, 22, 12, '#ffe8b0');
    c.globalAlpha = 1;
    // Элис на обочине
    ellipse(170, 250, 20, 6, 'rgba(0,0,0,.35)');
    window.GAME_ART.drawPerson(c, 170, 246, ALICE_ROAD, 'right', 0, 2.0, { expression: 'happy' });
    // рюкзак
    R(152, 218, 15, 22, '#8a3a3a');
    R(152, 218, 15, 3, '#a85a4a');
    R(155, 226, 9, 6, '#5a2a2a');
    // птицы
    c.strokeStyle = 'rgba(30,30,30,.5)';
    c.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const bx = 80 + i * 26 + Math.sin(time + i) * 4;
      const by = 62 + (i % 2) * 8;
      c.beginPath(); c.moveTo(bx - 4, by); c.lineTo(bx, by - 3); c.lineTo(bx + 4, by); c.stroke();
    }
    // блики на дороге
    c.globalAlpha = 0.12;
    R(260, 200, 4, 60, '#ffe8b0');
    c.globalAlpha = 1;
    // подпись
    c.textAlign = 'center';
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(255,232,176,.8)';
    c.fillText(S('escapeK'), 240, 258);
    c.textAlign = 'left';
  }

  function drawAirport(time) {
    // вечернее небо за окнами
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      R(0, i * 18, 480, 19, mix('#1a2438', '#8a5a6a', k));
    }
    // самолёт за стеклом
    c.globalAlpha = 0.8;
    ellipse(352, 108, 70, 12, '#c8d0dc');
    R(360, 100, 66, 8, '#d8e0ec');
    R(408, 92, 8, 20, '#c8d0dc');
    R(336, 100, 20, 5, '#c8d0dc');
    R(414, 96, 5, 12, '#b8c0cc');
    for (let i = 0; i < 7; i++) ellipse(374 + i * 8, 104, 2, 1, '#5a7088');
    c.globalAlpha = 1;
    // окна терминала
    R(0, 0, 480, 160, 'rgba(0,0,0,0)');
    for (let i = 0; i < 6; i++) {
      R(18 + i * 80, 20, 62, 140, 'rgba(150,190,220,.10)');
      R(18 + i * 80, 20, 2, 140, '#3a4654');
      R(18 + i * 80, 20, 62, 2, '#3a4654');
    }
    R(0, 154, 480, 6, '#3a4654');
    // пол
    R(0, 160, 480, 110, '#2a303a');
    R(0, 160, 480, 2, '#4a5664');
    for (let i = 0; i < 10; i++) R(0, 178 + i * 10, 480, 1, 'rgba(255,255,255,.03)');
    // колонны
    for (const x of [70, 250, 420]) {
      R(x, 80, 10, 150, '#3a424e');
      R(x, 80, 2, 150, '#56606e');
    }
    // табло
    R(24, 26, 150, 64, '#0e1218');
    R(26, 28, 146, 60, '#1a2028');
    c.font = '700 7px "Golos Text", sans-serif';
    c.textAlign = 'left';
    c.fillStyle = '#ffd98a';
    c.fillText('UFA → BANGKOK', 34, 42);
    c.fillStyle = '#8ad8e8';
    c.fillText('GATE 4 · 20:40', 34, 54);
    c.fillStyle = '#e8a05a';
    c.fillText('DEPARTED', 34, 66);
    R(34, 72, 118, 1, '#3a4654');
    c.fillStyle = '#7a8a9a';
    c.fillText('UFA → THAILAND', 34, 82);
    // скамейка
    R(130, 246, 120, 8, '#3a4654');
    R(136, 254, 6, 16, '#2a303a');
    R(238, 254, 6, 16, '#2a303a');
    // чемодан
    R(122, 236, 26, 20, '#8a3a4a');
    R(122, 236, 26, 3, '#b05a6a');
    R(132, 230, 6, 7, '#4a2a34');
    R(126, 242, 18, 2, '#5a2a34');
    // Элис с фото
    ellipse(182, 254, 20, 5, 'rgba(0,0,0,.35)');
    window.GAME_ART.drawPerson(c, 182, 250, ALICE, 'down', 0, 2.0, { expression: 'sad' });
    // слёзы
    c.globalAlpha = 0.8;
    R(174, 216 + (Math.floor(time * 3) % 2), 1, 3, '#9fd8ff');
    R(190, 217 + (Math.floor(time * 3 + 1) % 2), 1, 3, '#9fd8ff');
    c.globalAlpha = 1;
    // маленькое фото в руках
    R(172, 232, 20, 16, '#f4efe2');
    R(174, 234, 16, 10, '#7ac8e8');
    R(175, 240, 14, 4, '#e8d8a0');
    R(177, 236, 3, 4, '#c8443b');
    R(182, 237, 3, 3, '#3d6c99');
    // большое фото-полароид
    c.save();
    c.translate(316, 118);
    c.rotate(-0.04);
    R(0, 0, 126, 106, '#f4efe2');
    R(8, 8, 110, 78, '#7ac8e8');
    R(8, 60, 110, 26, '#e8d8a0');
    R(8, 8, 110, 2, '#ffffff');
    // Роберт и другой парень на фото
    window.GAME_ART.drawPerson(c, 42, 74, { skin: '#e3b48d', hair: '#3b2a20', coat: '#c8443b', scarf: '#e05a5a', hatType: 'none', pants: '#3d6c99', noStar: true }, 'down', 0, 1.5, { expression: 'happy' });
    window.GAME_ART.drawPerson(c, 88, 74, { skin: '#dda87e', hair: '#241a18', hairStyle: 'buzz', coat: '#3d6c99', scarf: '#5ad8ff', hatType: 'none', pants: '#2a3442', noStar: true }, 'down', 0, 1.5, { expression: 'happy' });
    c.font = '700 8px "Pixelify Sans", "Golos Text", sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#8a5a4a';
    c.fillText(window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'ROBERT + ?' : 'РОБЕРТ + ?', 63, 98);
    c.textAlign = 'left';
    c.restore();
    // блик на стекле
    c.globalAlpha = 0.08;
    R(60, 20, 2, 140, '#ffffff');
    R(300, 20, 2, 140, '#ffffff');
    c.globalAlpha = 1;
    // подпись
    c.textAlign = 'center';
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillStyle = 'rgba(255,232,176,.75)';
    c.fillText(S('airportK'), 240, 262);
    c.textAlign = 'left';
  }

  function mix(a, b, k) {
    const pa = hex(a), pb = hex(b);
    const r = Math.round(pa[0] + (pb[0] - pa[0]) * k);
    const g = Math.round(pa[1] + (pb[1] - pa[1]) * k);
    const bl = Math.round(pa[2] + (pb[2] - pa[2]) * k);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function hex(s) {
    return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  }

  nextBtn.addEventListener('click', close);
  if (window.UFA_I18N) window.UFA_I18N.onChange(() => {
    if (!active) return;
    kickerEl.textContent = S(kind + 'K');
    titleEl.textContent = S(kind + 'T');
    textEl.textContent = S(kind + 'Text');
    nextBtn.textContent = S('next');
  });

  window.GAME_FINALE = { open, abort, get active() { return active; } };
})();
