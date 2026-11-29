/* =========================================================
   РОДЫ — палата, Роберт за руку, ребёнок, объятия
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('birthScreen');
  const cv = document.getElementById('birthCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const doneBtn = document.getElementById('birthDone');
  const kickerEl = document.getElementById('birthKicker');
  const titleEl = document.getElementById('birthTitle');
  const textEl = document.getElementById('birthText');

  const L = () => window.UFA_I18N && window.UFA_I18N.lang === 'en'
    ? {
        kicker: 'MATERNITY WARD', title: 'The birth',
        text: 'Robert holds your hand. The doctor brings your baby over — and the three of you hug.',
        done: 'Hold them close'
      }
    : {
        kicker: 'РОДДОМ', title: 'Рождение',
        text: 'Роберт держит тебя за руку. Врач достаёт ребёнка — и вы обнимаетесь втроём.',
        done: 'Обняться'
      };

  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const P = (x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };

  const ROBERT = { skin: '#e3b48d', hair: '#3b2a20', hairStyle: 'short', coat: '#2f5d8a', scarf: '#d9c9a3', pants: '#33414f', hatType: 'none', noStar: true };
  const DOCTOR = { skin: '#e0b492', hair: '#6a5a4a', hairStyle: 'short', coat: '#eef4f2', scarf: '#dfe8e6', pants: '#8e9c9a', hatType: 'none', noStar: true };

  let active = false, raf = 0, last = 0, t = 0, look = null, cb = null, ready = false;

  function syncLabels() {
    const l = L();
    kickerEl.textContent = l.kicker;
    titleEl.textContent = l.title;
    textEl.textContent = l.text;
    doneBtn.textContent = l.done;
  }

  function open(opts) {
    opts = opts || {};
    look = opts.look || null;
    cb = opts.onDone || null;
    t = 0; ready = false;
    syncLabels();
    doneBtn.hidden = true;
    screen.hidden = false;
    active = true;
    if (raf) cancelAnimationFrame(raf);
    last = 0;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
    raf = requestAnimationFrame(loop);
  }

  function finish() {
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
    screen.hidden = true;
    cb = null;
  }

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    t += dt;
    if (t > 4.4 && !ready) {
      ready = true;
      doneBtn.hidden = false;
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
    }
    draw();
    raf = requestAnimationFrame(loop);
  }

  function ease(k) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 2); }

  function doctorX() {
    if (t < 0.8) return 520;
    if (t < 1.8) return 520 - 90 * ease((t - 0.8) / 1.0);
    if (t < 2.6) return 430;
    if (t < 3.6) return 430 + 90 * ease((t - 2.6) / 1.0);
    return 520;
  }

  function bundlePos() {
    if (t < 2.0) return { x: 430, y: 178, s: 1 };
    if (t < 2.8) {
      const k = ease((t - 2.0) / 0.8);
      return { x: 430 - 160 * k, y: 178 + 16 * k, s: 1 };
    }
    return { x: 270, y: 194, s: 1 };
  }

  function draw() {
    c.save();
    const time = t;
    // стена
    R(0, 0, 480, 186, '#ccd8d2');
    R(0, 0, 480, 9, '#b8c6c0');
    for (let x = 0; x < 480; x += 24) R(x, 9, 1, 177, 'rgba(140,160,154,.25)');
    // окно
    R(332, 34, 108, 84, '#7e9490');
    R(338, 40, 96, 72, '#9fc8e8');
    R(338, 40, 96, 26, '#b6d8ee');
    R(348, 56, 22, 8, '#e8f4fb');
    R(380, 74, 30, 7, '#e8f4fb');
    R(384, 40, 4, 72, '#7e9490');
    R(338, 74, 96, 3, '#7e9490');
    // пол
    R(0, 186, 480, 84, '#a8b4ae');
    for (let y = 192; y < 270; y += 18) R(0, y, 480, 1, '#96a29c');
    for (let x = 0; x < 480; x += 28) R(x, 186, 1, 84, '#9ea89f');

    // монитор
    R(26, 96, 40, 30, '#28343a');
    R(30, 100, 32, 20, '#1a2a24');
    c.strokeStyle = '#7fe0a0';
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < 32; i++) {
      const px = 30 + i, py = 110 - (i % 8 === 0 ? 6 : i % 8 === 1 ? -2 : 0);
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();
    R(40, 126, 12, 4, '#28343a');
    R(28, 120, 36, 4, '#3a4a50');

    // кровать
    R(150, 168, 300, 10, '#d6e2df');
    R(150, 178, 300, 46, '#eef4f2');
    R(150, 178, 300, 3, '#ffffff');
    R(154, 224, 8, 30, '#b8c6c0');
    R(438, 224, 8, 30, '#b8c6c0');
    R(154, 200, 8, 24, '#c8d4cf');
    R(438, 200, 8, 24, '#c8d4cf');
    // подушка
    R(214, 184, 64, 16, '#f6fbfa');
    R(214, 184, 64, 4, '#ffffff');
    R(214, 196, 64, 3, '#e0ebe8');
    // одеяло
    R(248, 182, 190, 38, '#b6cfe0');
    R(248, 182, 190, 4, '#cfe2ee');
    R(248, 214, 190, 6, '#9fc0d4');
    for (let x = 260; x < 430; x += 26) R(x, 190, 2, 22, 'rgba(255,255,255,.18)');

    // Элис лежит
    if (look) {
      c.save();
      c.translate(300, 208);
      c.rotate(-Math.PI / 2);
      window.GAME_ART.drawPerson(c, 0, 0, look, 'down', 0, 2.2, { expression: 'calm' });
      c.restore();
    }
    // рука Элис: предплечье из-под одеяла и ладонь
    const askin = look ? (look.skin || '#f0cfb2') : '#f0cfb2';
    R(260, 210, 8, 5, askin);
    R(254, 208, 8, 5, askin);
    R(249, 205, 7, 5, askin);
    R(244, 201, 8, 6, askin);
    R(244, 201, 8, 1, '#f8dcc4');
    // пальцы
    R(242, 202, 2, 1, askin);
    R(242, 205, 2, 1, askin);

    // Роберт
    const lean = t > 3.2 ? ease((t - 3.2) / 0.9) : 0;
    const rx = 196 + lean * 30;
    c.save();
    c.translate(rx, 240);
    if (lean > 0) c.rotate(0.1 * lean);
    window.GAME_ART.drawPerson(c, 0, 0, ROBERT, 'right', 0, 2.3, {});
    c.restore();
    // рука Роберта: сгиб и ладонь поверх руки Элис
    R(216, 222, 8, 5, '#e3b48d');
    R(224, 220, 7, 5, '#e3b48d');
    R(229, 216, 7, 5, '#e3b48d');
    R(234, 211, 6, 5, '#e3b48d');
    R(237, 203, 9, 8, '#e3b48d');
    R(237, 203, 9, 2, '#f0c6a0');
    R(236, 204, 1, 6, '#d8a67e');
    R(245, 206, 1, 3, '#d8a67e');
    R(247, 206, 1, 3, '#d8a67e');
    // большой палец
    R(238, 210, 5, 2, '#f0c6a0');
    if (lean > 0.3) {
      // объятие: свободная рука поверх одеяла
      R(250, 195, 6, 5, '#2f5d8a');
      R(256, 192, 6, 5, '#2f5d8a');
      R(262, 190, 7, 4, '#2f5d8a');
      R(269, 189, 8, 4, '#e3b48d');
      R(269, 189, 8, 1, '#f0c6a0');
    }

    // врач
    const dx = doctorX();
    if (dx < 500) {
      c.save();
      c.translate(dx, 244);
      window.GAME_ART.drawPerson(c, 0, 0, DOCTOR, 'left', 0, 2.1, {});
      c.restore();
    }

    // ребёнок
    if (t > 1.8) {
      const b = bundlePos();
      const bob = Math.sin(time * 3) * 1.2;
      c.save();
      c.translate(b.x, b.y + bob);
      // одеяльце
      R(-16, -8, 32, 20, '#f6fbfa');
      R(-16, -8, 32, 3, '#e0ebe8');
      R(-13, -6, 26, 12, '#e8f0ee');
      // лицо
      R(-8, -6, 16, 10, '#f0cfb2');
      R(-8, -6, 16, 2, '#f8dcc4');
      P(-4, -3, '#241a18'); P(2, -3, '#241a18');
      P(-3, 1, '#e8a0a8'); P(2, 1, '#e8a0a8');
      R(-1, 3, 4, 1, '#c85a6a');
      // чепчик
      R(-10, -10, 20, 4, '#f4b6c0');
      R(-10, -10, 20, 1, '#f8ccd4');
      c.restore();
    }

    // сердечки при объятии
    if (t > 3.4) {
      for (let i = 0; i < 6; i++) {
        const age = (time - 3.4 - i * 0.12);
        if (age < 0) continue;
        const hx = 250 + Math.sin(i * 1.7 + age * 2) * 22;
        const hy = 176 - age * 26;
        if (hy < 110) continue;
        c.globalAlpha = Math.max(0, 1 - age / 1.4);
        R(hx, hy, 3, 3, '#e87a8a');
        R(hx + 1, hy - 1, 1, 1, '#f4a0ac');
        R(hx, hy + 1, 1, 2, '#e87a8a');
        R(hx + 2, hy + 1, 1, 2, '#e87a8a');
        c.globalAlpha = 1;
      }
    }

    if (t > 4.4) R(0, 0, 480, 270, 'rgba(4,5,8,.14)');
    c.restore();
  }

  doneBtn.addEventListener('click', finish);
  cv.addEventListener('pointerdown', () => { if (ready) finish(); });
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
      e.preventDefault();
      if (ready) finish();
    }
  });

  window.GAME_BIRTH = {
    open, finish, abort,
    get active() { return active; }
  };
})();
