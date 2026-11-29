/* =========================================================
   ТЮРЕМНЫЙ РИНГ — драка с ударами, блоком и нокдаунами
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('ringScreen');
  const cv = document.getElementById('ringCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const timerEl = document.getElementById('ringTimer');
  const p1Bar = document.getElementById('ringP1');
  const p2Bar = document.getElementById('ringP2');
  const closeBtn = document.getElementById('ringClose');
  const leftBtn = document.getElementById('ringLeft');
  const rightBtn = document.getElementById('ringRight');
  const punchBtn = document.getElementById('ringPunch');
  const blockBtn = document.getElementById('ringBlock');
  const kickerEl = document.getElementById('ringKicker');
  const titleEl = document.getElementById('ringTitle');
  const aliceEl = document.getElementById('ringAlice');
  const enemyEl = document.getElementById('ringEnemy');

  const ALICE = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', build: 'slim', coat: '#d97a2a', scarf: '#b85f1e', hatType: 'none', pants: '#c46a1e', noStar: true };
  const ENEMY = { skin: '#a8703f', hair: '#1a1210', hairStyle: 'buzz', build: 'hulk', coat: '#d97a2a', scarf: '#a04a1e', hatType: 'scarf', hat: '#8a2a2a', pants: '#c46a1e', beard: '#2e211a', sleeveless: true, tattoo: 'spider', scar: 'brow', noStar: true };
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const ellipse = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  const rnd = (a, b) => a + Math.random() * (b - a);

  let active = false, cb = null, t = 0, timer = 30, over = false, raf = 0, last = 0;
  let round = 1, rounds = 1, wins = 0, result = false, power = 0, boss = false;
  let labelsOverride = null;
  let looksOverride = null;
  let bossLook = null;
  let bossName = '';
  let arenaStage = 0, arenaName = '';
  let p1 = null, p2 = null;
  let keys = {};
  let hitstop = 0, shake = 0, flash = 0;
  let popups = [], sparks = [];
  let announcement = 0;

  const L = () => window.UFA_I18N && window.UFA_I18N.lang === 'en'
    ? { win: 'YOU WIN', lose: 'YOU LOSE', hit: 'HIT', block: 'BLOCK', down: 'DOWN', getup: 'GET UP', ko: 'KO', kicker: 'PRISON GYM', title: 'The Ring', punch: 'PUNCH (F)', blockBtn: 'BLOCK (S)', alice: 'ALICE', enemy: 'OPPONENT', boss: 'BOSS' }
    : { win: 'ПОБЕДА', lose: 'ПОРАЖЕНИЕ', hit: 'УДАР', block: 'БЛОК', down: 'В НОКДАУНЕ', getup: 'ВСТАЁТ', ko: 'НОКАУТ', kicker: 'ТЮРЕМНЫЙ СПОРТЗАЛ', title: 'Ринг', punch: 'УДАР (F)', blockBtn: 'БЛОК (S)', alice: 'ЭЛИС', enemy: 'СОПЕРНИК', boss: 'БОСС' };
  function syncEnemyLabel() {
    enemyEl.textContent = p2 && p2.boss ? (bossName || L().boss) : L().enemy;
  }
  function syncLabels() {
    kickerEl.textContent = (labelsOverride && labelsOverride.kicker ? labelsOverride.kicker : L().kicker) + (arenaName ? ' · ' + arenaName : '');
    titleEl.textContent = labelsOverride && labelsOverride.title ? labelsOverride.title : L().title;
    aliceEl.textContent = L().alice;
    syncEnemyLabel();
    punchBtn.textContent = L().punch;
    blockBtn.textContent = L().blockBtn;
    syncRoundTitle();
  }

  function makeFighters() {
    p1 = { x: 180, hp: 100, blocking: false, punch: 0, cool: 0, dir: 'right', kb: 0, angle: 0, hurt: 0 };
    makeEnemy();
  }
  function makeEnemy() {
    const diff = Math.max(0, round - 1);
    const isBoss = boss && round >= rounds;
    const hp = 100 + diff * 35 + (isBoss ? 160 : 0);
    p2 = { x: 300, hp, hpMax: hp, punch: 0, cool: 0, atk: 0.9 + diff * 0.25 + (isBoss ? 0.15 : 0), dir: 'left', kb: 0, angle: 0, down: 0, downMax: 1.5, fallDir: 1, hurt: 0, boss: isBoss };
  }
  function syncRoundTitle() {
    const base = labelsOverride && labelsOverride.title ? labelsOverride.title : L().title;
    titleEl.textContent = rounds > 1 ? base + ' · ' + round + '/' + rounds : base;
  }

  function open(onDone, opts) {
    active = true; cb = onDone || null; t = 0; timer = 30; over = false; keys = {};
    labelsOverride = (opts && opts.labels) || null;
    looksOverride = (opts && opts.looks) || null;
    bossLook = (opts && opts.looks && opts.looks.boss) || null;
    bossName = String((opts && opts.bossName) || '');
    arenaStage = Math.max(0, Math.min(2, Number(opts && opts.stage) || 0));
    arenaName = String((opts && opts.arenaName) || '');
    boss = !!(opts && opts.boss);
    rounds = Math.max(1, Math.min(5, Number(opts && opts.rounds) || 1));
    power = Math.max(0, Math.min(4, Number(opts && opts.power) || 0));
    round = 1; wins = 0; result = false;
    makeFighters();
    hitstop = 0; shake = 0; flash = 0; popups = []; sparks = []; announcement = 0;
    screen.hidden = false;
    syncLabels();
    timerEl.textContent = '30';
    updateBars();
    if (raf) cancelAnimationFrame(raf);
    last = 0; raf = requestAnimationFrame(loop);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ring');
  }
  function close() {
    if (!active) return;
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    const f = cb; cb = null;
    if (f) f({ win: result, p1: p1.hp, p2: p2.hp, wins, rounds, boss: !!(p2 && p2.boss) });
  }
  function abort() {
    active = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true; cb = null;
  }
  function updateBars() {
    p1Bar.style.width = Math.max(0, Math.min(100, p1.hp)) + '%';
    const p2max = p2.hpMax || 100;
    p2Bar.style.width = Math.max(0, Math.min(100, p2.hp / p2max * 100)) + '%';
    timerEl.textContent = String(Math.max(0, Math.ceil(timer)));
  }

  function popup(x, y, text, col) {
    popups.push({ x, y, text, col: col || '#ffe8b0', life: 0.7, max: 0.7 });
    if (popups.length > 14) popups.shift();
  }
  function burst(x, y, n, col) {
    for (let i = 0; i < n; i++) {
      sparks.push({
        x, y,
        vx: rnd(-130, 130),
        vy: rnd(-150, -20),
        life: rnd(0.25, 0.55),
        max: 0.55,
        col: col || (Math.random() < 0.5 ? '#fff4d8' : '#ffd98a'),
        size: rnd(1, 3)
      });
    }
  }

  function punch() {
    if (!active || over || p1.cool > 0) return;
    p1.cool = 0.34; p1.punch = 0.18;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('punch');
    const dx = p2.x - p1.x;
    const inRange = Math.abs(dx) < 58 && p2.down < 0.35;
    if (inRange) {
      const dmg = 7 + Math.floor(Math.random() * 7) + power;
      p2.hp = Math.max(0, p2.hp - dmg);
      const dir = dx >= 0 ? 1 : -1;
      p2.kb = dir * (150 + dmg * 6);
      p2.hurt = 0.22;
      shake = Math.max(shake, 7);
      hitstop = 0.055;
      flash = 0.1;
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('bodyHit');
      burst(p2.x, 202, 9);
      popup(p2.x + rnd(-6, 6), 196, '-' + dmg, '#ffd0a8');
      if (dmg >= 11 || p2.hp <= 0) knockDown(p2, dir);
    } else {
      popup(p1.x, 196, L().hit + '!', 'rgba(255,255,255,.45)');
    }
    updateBars();
  }

  function knockDown(who, dir) {
    if (who.down > 0) return;
    who.down = who.downMax;
    who.fallDir = dir >= 0 ? 1 : -1;
    who.kb = dir * 40;
    who.punch = 0;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('fall');
    burst(who.x, 232, 8, '#c8b89a');
    popup(who.x, 172, L().down, '#ff9a8a');
    shake = Math.max(shake, 5);
  }

  function hurtAlice(dmg, dir) {
    p1.hp = Math.max(0, p1.hp - dmg);
    p1.kb = -dir * (60 + dmg * 4);
    p1.hurt = 0.2;
    shake = Math.max(shake, 4);
    hitstop = 0.03;
    burst(p1.x, 204, 6);
    popup(p1.x, 198, '-' + dmg, '#ffb0b0');
    updateBars();
  }

  function setBlock(v) {
    if (!active || !p1) return;
    p1.blocking = v;
    blockBtn.classList.toggle('pressed', v);
  }

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;

    if (hitstop > 0) {
      hitstop = Math.max(0, hitstop - dt);
      draw();
      raf = requestAnimationFrame(loop);
      return;
    }

    t += dt;
    shake = Math.max(0, shake - dt * 26);
    flash = Math.max(0, flash - dt);
    announcement = Math.max(0, announcement - dt);
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.life -= dt; p.y -= dt * 34;
      if (p.life <= 0) popups.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.vy += 420 * dt;
      if (s.life <= 0 || s.y > 250) sparks.splice(i, 1);
    }

    if (!over) {
      timer -= dt;
      p1.cool = Math.max(0, p1.cool - dt);
      p2.cool = Math.max(0, p2.cool - dt);
      p1.punch = Math.max(0, p1.punch - dt);
      p2.punch = Math.max(0, p2.punch - dt);
      p1.hurt = Math.max(0, p1.hurt - dt);
      p2.hurt = Math.max(0, p2.hurt - dt);

      // отталкивание
      p1.x += p1.kb * dt;
      p2.x += p2.kb * dt;
      p1.kb *= Math.pow(0.02, dt);
      p2.kb *= Math.pow(0.02, dt);
      if (Math.abs(p1.kb) < 2) p1.kb = 0;
      if (Math.abs(p2.kb) < 2) p2.kb = 0;

      // управление Элис
      if (p1.down <= 0) {
        const speed = 138;
        if (keys.KeyA || keys.ArrowLeft) { p1.x -= speed * dt; p1.dir = 'left'; }
        if (keys.KeyD || keys.ArrowRight) { p1.x += speed * dt; p1.dir = 'right'; }
      }
      p1.x = Math.max(70, Math.min(390, p1.x));

      // соперник
      if (p2.down > 0) {
        p2.down = Math.max(0, p2.down - dt);
        const k = p2.down;
        let a;
        if (k > p2.downMax - 0.3) a = (p2.downMax - k) / 0.3;
        else if (k > 0.45) a = 1;
        else a = k / 0.45;
        p2.angle = 1.38 * a * p2.fallDir;
        if (k > 0.45 && k < p2.downMax - 0.3) {
          // лежит, отдыхает
        }
        if (k <= 0) {
          p2.angle = 0;
          p2.atk = 0.55;
          popup(p2.x, 180, L().getup, '#9fe0a8');
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('step');
        }
      } else {
        const d = Math.abs(p1.x - p2.x);
        if (d > 48) {
          const dir = p1.x < p2.x ? -1 : 1;
          p2.x += dir * 68 * dt;
          p2.dir = dir > 0 ? 'right' : 'left';
        }
        p2.x = Math.max(70, Math.min(390, p2.x));
        p2.atk -= dt;
        if (p2.atk <= 0) {
          if (d < 56) {
            p2.atk = 0.85 + Math.random() * 0.7;
            p2.punch = 0.2;
            if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('punch');
            const dir = p1.x < p2.x ? -1 : 1;
            const dmg = p1.blocking ? 1 + Math.floor(Math.random() * 2) : 6 + Math.floor(Math.random() * 7);
            if (p1.blocking) {
              p1.kb = -dir * 30;
              if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('guard');
              burst(p1.x, 204, 5, '#cfe6ff');
              popup(p1.x, 190, L().block, '#9fd8ff');
            } else {
              hurtAlice(dmg, dir);
            }
          } else {
            p2.atk = 0.3;
          }
        }
      }

      if (p1.hp <= 0 || p2.hp <= 0 || timer <= 0) {
        over = true;
        const won = p2.hp <= 0 || (timer <= 0 && p1.hp > p2.hp);
        if (won) wins++;
        result = won;
        if (p1.hp <= 0) p1.angle = -1.2;
        if (p2.hp <= 0) { p2.down = p2.downMax; p2.angle = 1.38 * p2.fallDir; }
        announcement = 2;
        if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(won ? 'level' : 'err');
        const lastRound = !won || round >= rounds;
        const nextRound = round + 1;
        setTimeout(() => {
          if (!active) return;
          if (lastRound) { close(); return; }
          round = nextRound;
          timer = 30; over = false; t = 0;
          makeEnemy();
          p1.hp = Math.min(100, p1.hp + 22);
          p1.angle = 0; p1.kb = 0; p1.punch = 0; p1.cool = 0; p1.x = 180;
          p1.dir = 'right';
          popups = []; sparks = []; announcement = 0;
          syncRoundTitle();
          syncEnemyLabel();
          updateBars();
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ring');
        }, 1500);
      }
      updateBars();
    }

    draw();
    raf = requestAnimationFrame(loop);
  }

  function fighter(x, y, look, dir, scale, opts, angle) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(angle || 0);
    window.GAME_ART.drawPerson(c, 0, 0, look, dir, 0, scale, opts);
    c.restore();
  }

  function draw() {
    c.save();
    if (shake > 0.2) c.translate(rnd(-shake, shake), rnd(-shake * 0.6, shake * 0.6));

    const time = t;
    const palette = [
      { bg: '#17120f', hall: '#1e1713', crowd: ['#2e2119', '#38281e', '#251a14'], seat: '#1b1310', floor: '#8a6a4a', edge: '#a88058', trim: '#6a4a32' },
      { bg: '#0e1420', hall: '#141c2a', crowd: ['#1e2a3a', '#26344a', '#172234'], seat: '#101826', floor: '#5a6a7a', edge: '#7a8a9a', trim: '#3a4a5a' },
      { bg: '#1a0e20', hall: '#241430', crowd: ['#33203e', '#3e2850', '#281a34'], seat: '#1c1026', floor: '#7a4a6a', edge: '#9a6a8a', trim: '#4a2a3a' }
    ][arenaStage];
    const rope1 = ['#c8443b', '#4a8ac8', '#e05a8f'][arenaStage];
    const rope2 = ['#f4ead6', '#dfe8f0', '#ffe0f0'][arenaStage];
    const lightCol = ['#ffe8b0', '#bfe0ff', '#ff9ad0'][arenaStage];
    const logoCol = ['#3a2418', '#1a2a3a', '#3a1a2a'][arenaStage];
    R(0, 0, 480, 270, palette.bg);

    // зал
    R(0, 0, 480, 70, palette.hall);
    for (let i = 0; i < 30; i++) {
      const x = 6 + i * 16, y = 14 + (i * 7) % 34;
      ellipse(x, y, 4, 5, palette.crowd[i % 3]);
      R(x - 5, y + 5, 10, 10, palette.seat);
    }
    // прожекторы
    c.globalAlpha = 0.13 + 0.03 * Math.sin(time * 2.1);
    ellipse(240, 60, 180, 26, lightCol);
    ellipse(140, 58, 70, 18, lightCol);
    ellipse(340, 58, 70, 18, lightCol);
    c.globalAlpha = 1;

    // зрители
    const cheer = shake > 2 || flash > 0;
    for (let i = 0; i < 22; i++) {
      const sx = 14 + i * 21 + (i % 2 ? 6 : 0);
      const sy = 34 + (i % 2) * 15 + Math.sin(time * 2 + i) * 1.2;
      const body = ['#2a211c', '#33261f', '#241c18'][i % 3];
      R(sx, sy, 7, 7, body);
      R(sx + 1, sy - 5, 5, 5, i % 4 === 0 ? '#c99a7a' : '#8a6248');
      R(sx + 1, sy - 6, 5, 1, '#3a2a20');
      if (cheer) {
        R(sx - 1, sy - 9, 2, 6, body);
        R(sx + 6, sy - 9, 2, 6, body);
      }
    }

    // настил ринга
    R(36, 66, 408, 8, '#5e4128');
    R(44, 74, 392, 178, palette.floor);
    R(44, 74, 392, 5, palette.edge);
    R(44, 240, 392, 12, palette.trim);
    R(44, 240, 392, 3, '#40291c');
    for (let i = 0; i < 6; i++) R(56, 92 + i * 26, 368, 1, 'rgba(60,40,24,.25)');
    // логотип на полу
    c.globalAlpha = 0.18;
    c.fillStyle = logoCol;
    c.font = '700 30px "Pixelify Sans", "Golos Text", sans-serif';
    c.textAlign = 'center';
    c.fillText(arenaStage === 1 ? 'UFA TOP' : arenaStage === 2 ? 'NEON' : 'UFA', 240, 175);
    c.globalAlpha = 1;
    c.textAlign = 'left';

    // канаты
    R(34, 92, 412, 3, rope1);
    R(34, 142, 412, 3, rope2);
    R(34, 66, 5, 190, '#5e4128');
    R(441, 66, 5, 190, '#5e4128');
    R(34, 66, 5, 6, '#a88058');
    R(441, 66, 5, 6, '#a88058');
    R(34, 88, 10, 10, '#c8443b');
    R(436, 88, 10, 10, '#c8443b');
    R(34, 138, 10, 10, '#e8e2d2');
    R(436, 138, 10, 10, '#e8e2d2');
    ellipse(36, 258, 7, 4, '#3a2a20');
    ellipse(444, 258, 7, 4, '#3a2a20');

    // тени
    ellipse(p1.x, 244, 14, 4, 'rgba(0,0,0,.32)');
    ellipse(p2.x, 244, 14, 4, 'rgba(0,0,0,.32)');

    // бойцы
    const bob = Math.sin(time * 3) * 1;
    const e1 = over && p1.hp <= 0 ? 'ko' : p1.hurt > 0 ? 'hurt' : 'determined';
    const e2 = p2.hp <= 0 ? 'ko' : (p2.down > 0 || p2.hurt > 0) ? 'hurt' : 'angry';
    const aliceLook = (looksOverride && looksOverride.alice) || ALICE;
    const enemyLook = (p2.boss && bossLook) ? bossLook : ((looksOverride && looksOverride.enemy) || ENEMY);
    fighter(p1.x, 242 + bob, aliceLook, p1.dir, 2.0, { punch: p1.punch > 0 ? 1 - p1.punch / 0.2 : 0, expression: e1 }, p1.angle);
    fighter(p2.x, 242 - bob, enemyLook, p2.down > 0 ? 'up' : p2.dir, p2.boss ? 2.6 : 2.18, { punch: p2.punch > 0 ? 1 - p2.punch / 0.2 : 0, expression: e2 }, p2.angle);

    if (p1.blocking && p1.down <= 0) {
      const bx = p1.x + (p1.dir === 'right' ? 4 : -22);
      R(bx, 200, 18, 4, '#fff0d8');
      R(bx, 206, 18, 3, '#f0c9a5');
      R(bx + 2, 203, 14, 1, '#8fd8ff');
    }

    // искры
    for (const s of sparks) {
      c.globalAlpha = Math.max(0, s.life / s.max);
      R(s.x, s.y, s.size, s.size, s.col);
    }
    c.globalAlpha = 1;

    // всплывающие цифры
    c.textAlign = 'center';
    c.font = '700 12px "Pixelify Sans", "Golos Text", sans-serif';
    for (const p of popups) {
      c.globalAlpha = Math.max(0, p.life / p.max);
      c.fillStyle = 'rgba(8,10,12,.6)';
      c.fillText(p.text, p.x + 1, p.y + 1);
      c.fillStyle = p.col;
      c.fillText(p.text, p.x, p.y);
    }
    c.globalAlpha = 1;

    // здоровье и имена уже показаны в HTML-HUD под ареной

    if (flash > 0) {
      c.globalAlpha = flash * 3.2;
      R(0, 0, 480, 270, '#fff4d8');
      c.globalAlpha = 1;
    }

    if (over) {
      c.globalAlpha = 0.66; R(0, 88, 480, 76, '#0a1119'); c.globalAlpha = 1;
      const win = p2.hp <= 0;
      c.font = '700 26px "Pixelify Sans", "Golos Text", sans-serif';
      c.fillStyle = win ? '#ffd98a' : '#ff6a5a';
      c.fillText(win ? L().win : L().lose, 240, 124);
      if (rounds > 1) {
        c.font = '700 11px "Golos Text", sans-serif';
        c.fillStyle = '#fff4d8';
        c.fillText(round + ' / ' + rounds, 240, 148);
      }
    }
    c.textAlign = 'left';
    c.restore();
  }

  function keyDown(e) {
    if (!active) return;
    if (['KeyA', 'KeyD', 'KeyF', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyF' || e.code === 'Space') { if (!e.repeat) punch(); return; }
    if (e.code === 'KeyS' || e.code === 'ArrowDown') { setBlock(true); return; }
    keys[e.code] = true;
  }
  function keyUp(e) {
    if (!active) return;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') setBlock(false);
    keys[e.code] = false;
  }
  leftBtn.addEventListener('pointerdown', () => { keys.KeyA = true; });
  leftBtn.addEventListener('pointerup', () => { keys.KeyA = false; });
  leftBtn.addEventListener('pointerleave', () => { keys.KeyA = false; });
  rightBtn.addEventListener('pointerdown', () => { keys.KeyD = true; });
  rightBtn.addEventListener('pointerup', () => { keys.KeyD = false; });
  rightBtn.addEventListener('pointerleave', () => { keys.KeyD = false; });
  blockBtn.addEventListener('pointerdown', () => setBlock(true));
  blockBtn.addEventListener('pointerup', () => setBlock(false));
  blockBtn.addEventListener('pointercancel', () => setBlock(false));
  blockBtn.addEventListener('pointerleave', () => setBlock(false));
  punchBtn.addEventListener('click', punch);
  closeBtn.addEventListener('click', () => { if (!active) return; if (over) close(); else abort(); });

  // тач-свайпы по канвасу
  let touchStart = null;
  cv.addEventListener('pointerdown', e => { touchStart = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointerup', e => {
    if (!touchStart) return;
    const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) keys[dx > 0 ? 'KeyD' : 'KeyA'] = true, setTimeout(() => { keys.KeyD = keys.KeyA = false; }, 200);
    else if (Math.abs(dy) > 30 && dy < 0) punch();
    else setBlock(true), setTimeout(() => setBlock(false), 220);
  });

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  if (window.UFA_I18N) window.UFA_I18N.onChange(() => { if (active) syncLabels(); });

  window.GAME_RING = { open, abort, get active() { return active; } };
})();
