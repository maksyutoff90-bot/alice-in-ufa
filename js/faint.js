/* =========================================================
   ОБМОРОК — Элис падает без сил, рука утаскивает деньги
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('faintScreen');
  const cv = document.getElementById('faintCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const doneBtn = document.getElementById('faintDone');
  const kickerEl = document.getElementById('faintKicker');
  const titleEl = document.getElementById('faintTitle');
  const textEl = document.getElementById('faintText');

  const L = () => window.UFA_I18N && window.UFA_I18N.lang === 'en'
    ? {
        kicker: 'UFA · NIGHT', title: 'You passed out',
        text: 'While you were out cold, someone fished the money out of your pocket.',
        done: 'Wake up'
      }
    : {
        kicker: 'УФА · НОЧЬ', title: 'Ты вырубилась',
        text: 'Пока ты лежала без сознания, кто-то вытащил деньги из кармана.',
        done: 'Очнуться'
      };

  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const G = (x, y, w, h, col) => {
    const grd = c.createLinearGradient(x, y, x, y + h);
    grd.addColorStop(0, col[0]); grd.addColorStop(1, col[1]);
    c.fillStyle = grd; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  let active = false, raf = 0, last = 0, t = 0, amount = 0, look = null, cb = null;
  let bills = [], ready = false;

  function syncLabels() {
    const l = L();
    kickerEl.textContent = l.kicker;
    titleEl.textContent = l.title;
    textEl.textContent = l.text;
    doneBtn.textContent = l.done;
  }

  function open(opts) {
    opts = opts || {};
    amount = Math.max(0, Math.round(Number(opts.amount) || 0));
    look = opts.look || null;
    cb = opts.onDone || null;
    t = 0; ready = false; bills = [];
    for (let i = 0; i < 9; i++) {
      bills.push({
        x: 300 + Math.random() * 26,
        y: 212 + Math.random() * 10,
        vx: -18 + Math.random() * 40,
        vy: -30 - Math.random() * 40,
        r: Math.random() * 0.8,
        delay: 1.35 + Math.random() * 0.5
      });
    }
    syncLabels();
    doneBtn.hidden = true;
    screen.hidden = false;
    active = true;
    if (raf) cancelAnimationFrame(raf);
    last = 0;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('fall');
    raf = requestAnimationFrame(loop);
  }

  function finish() {
    if (!active) return;
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('close');
    const f = cb; cb = null;
    if (f) f({ amount });
  }

  function abort() {
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    cb = null;
  }

  function easeOut(k) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 2); }

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    t += dt;
    if (t > 1.25 && !ready) {
      ready = true;
      doneBtn.hidden = false;
    }
    draw();
    raf = requestAnimationFrame(loop);
  }

  function handX() {
    if (t < 0.35) return 560;
    if (t < 1.15) return 560 - 250 * easeOut((t - 0.35) / 0.8);
    if (t < 1.55) return 310;
    if (t < 2.35) return 310 + 250 * easeOut((t - 1.55) / 0.8);
    return 560;
  }

  function draw() {
    c.save();
    // ночная улица
    G(0, 0, 480, 170, ['#0a0d18', '#141a2a']);
    R(0, 0, 480, 12, '#070910');
    // звёзды
    for (let i = 0; i < 18; i++) {
      const sx = (i * 61 + 23) % 470, sy = 14 + (i * 29) % 42;
      c.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t * 0.8 + i));
      R(sx, sy, 1, 1, '#dfe8ff');
    }
    c.globalAlpha = 1;
    // стена
    R(0, 60, 480, 110, '#1d1720');
    for (let y = 64; y < 166; y += 12) {
      for (let x = (y / 12) % 2 ? -10 : 0; x < 480; x += 26) {
        R(x, y, 24, 10, '#241b24');
        R(x, y, 24, 1, '#2c2230');
      }
    }
    // фонарь
    R(60, 30, 3, 122, '#3a3440');
    R(46, 24, 30, 7, '#4a4452');
    ellipse(61, 30, 9, 4, '#ffe6a8');
    c.globalAlpha = 0.12;
    c.fillStyle = '#ffe6a8';
    c.beginPath();
    c.moveTo(52, 32); c.lineTo(70, 32); c.lineTo(126, 230); c.lineTo(-6, 230);
    c.closePath(); c.fill();
    c.globalAlpha = 1;
    // тротуар
    G(0, 170, 480, 100, ['#1a1a20', '#101014']);
    R(0, 214, 480, 3, '#24242c');
    for (let x = 0; x < 480; x += 32) R(x, 168, 2, 60, 'rgba(255,255,255,.03)');
    // лужа
    c.globalAlpha = 0.25;
    ellipse(368, 240, 52, 8, '#4a5a78');
    c.globalAlpha = 1;

    // Элис лежит
    if (look) {
      // тень
      c.globalAlpha = 0.35;
      ellipse(292, 250, 46, 6, '#000');
      c.globalAlpha = 1;
      const drop = t < 0.4 ? 10 * (1 - easeOut(t / 0.4)) : 0;
      c.save();
      c.translate(332, 246 + drop);
      c.rotate(-Math.PI / 2);
      window.GAME_ART.drawPerson(c, 0, 0, look, 'down', 0, 2.0, { expression: 'ko' });
      c.restore();
    }

    // купюры, которые утаскивают
    for (const b of bills) {
      if (t < b.delay) continue;
      const age = t - b.delay;
      const x = b.x + b.vx * age * 60;
      const y = b.y + b.vy * age * 60 + 36 * age * age * 60;
      if (y > 262) continue;
      c.save();
      c.translate(Math.round(x), Math.round(y));
      c.rotate(b.r + age * 2);
      R(-4, -2, 8, 4, '#8fc98a');
      R(-4, -2, 8, 1, '#b9e6b0');
      R(-1, -1, 2, 2, '#4f7a4c');
      c.restore();
    }

    // рука
    const hx = handX();
    if (hx < 545) {
      const grab = t >= 1.15 && t < 1.6;
      const wob = Math.sin(t * 14) * 1.5;
      const hy = 220;
      // рукав
      R(hx + 26, hy + wob, 46, 16, '#2b2f3d');
      R(hx + 26, hy + wob, 46, 3, '#3a4052');
      R(hx + 22, hy + 6 + wob, 8, 10, '#1f232e');
      // ладонь
      R(hx + 12, hy + 2 + wob, 14, 12, '#c98f6e');
      R(hx + 12, hy + 2 + wob, 14, 2, '#e0aa86');
      R(hx + 15, hy + 14 + wob, 3, 4, '#b37c5e');
      R(hx + 20, hy + 14 + wob, 3, 4, '#b37c5e');
      R(hx + 25, hy + 13 + wob, 3, 3, '#b37c5e');
      if (grab) {
        // бумажник
        R(hx + 8, hy - 2 + wob, 12, 7, '#7a4a2a');
        R(hx + 8, hy - 2 + wob, 12, 2, '#a06a3e');
        R(hx + 18, hy + wob, 4, 3, '#e8c06a');
        // вспышка
        c.globalAlpha = Math.max(0, 1 - Math.abs(t - 1.3) * 6);
        R(hx + 4, hy - 8 + wob, 24, 20, 'rgba(255,232,176,.5)');
        c.globalAlpha = 1;
      }
    }

    // −$
    if (amount > 0 && t > 1.3) {
      const k = Math.min(1, (t - 1.3) / 0.3);
      c.globalAlpha = k * Math.max(0, 1 - Math.max(0, t - 2.8) / 0.6);
      c.textAlign = 'center';
      c.font = '700 20px "Pixelify Sans", "Golos Text", sans-serif';
      c.fillStyle = 'rgba(8,10,12,.7)';
      c.fillText('−$' + amount, 312, 176 + (1 - k) * 8 + 1);
      c.fillStyle = '#ffb0a0';
      c.fillText('−$' + amount, 311, 175 + (1 - k) * 8);
      c.textAlign = 'left';
      c.globalAlpha = 1;
    }

    // затемнение + подсказка
    if (t > 2.6) {
      c.fillStyle = 'rgba(4,5,8,.25)';
      R(0, 0, 480, 270, 'rgba(4,5,8,.25)');
    }
    c.restore();
  }

  function ellipse(x, y, rx, ry, col) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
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

  window.GAME_FAINT = {
    open, finish, abort,
    get active() { return active; },
    get amount() { return amount; }
  };
})();
