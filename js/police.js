/* =========================================================
   ПОЛИЦИЯ — погоня, оружие по уровню розыска
   1★ дубинки · 2★ пистолеты · 3★ автоматы · 4–5★ базуки
   ========================================================= */
(function () {
  'use strict';

  const TILE = 16;
  let scene = null;
  let units = [];
  let shots = [];
  let active = false;
  let wantedLevel = 1;
  let catchT = 0, heat = 0, caught = false, catchCooldown = 0;
  let sidewalkTiles = [];
  const ROADS = (window.GAME_DATA && window.GAME_DATA.ROADS) || {
    v: [[8, 11], [32, 35], [56, 59], [80, 83], [104, 107]],
    h: [[8, 11], [30, 33], [52, 55], [74, 77]]
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rand = () => Math.random();

  function isSolid(tx, ty) {
    if (!scene || tx < 0 || ty < 0 || tx >= scene.w || ty >= scene.h) return true;
    return !!scene.solids[ty * scene.w + tx];
  }
  function isSidewalk(tx, ty) {
    if (!scene || tx < 0 || ty < 0 || tx >= scene.w || ty >= scene.h) return false;
    return !isSolid(tx, ty) && scene.loc.map[ty][tx] === ',';
  }
  function lineBlocked(x1, y1, x2, y2) {
    const d = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(2, Math.ceil(d / 10));
    for (let i = 1; i < n; i++) {
      const k = i / n;
      if (isSolid(Math.floor((x1 + (x2 - x1) * k) / TILE), Math.floor((y1 + (y2 - y1) * k) / TILE))) return true;
    }
    return false;
  }

  function build(sc) {
    scene = sc || null;
    units = []; shots = []; active = false; wantedLevel = 1;
    catchT = 0; heat = 0; caught = false;
    sidewalkTiles = [];
    if (!scene || !scene.loc || scene.loc.id !== 'street') return;
    for (let y = 0; y < scene.h; y++) {
      for (let x = 0; x < scene.w; x++) {
        if (scene.loc.map[y][x] === ',' && !isSolid(x, y)) sidewalkTiles.push({ x, y });
      }
    }
  }
  function clear() {
    units = []; shots = []; active = false;
    catchT = 0; heat = 0; caught = false; wantedLevel = 1;
  }
  function center(pair) { return (pair[0] + pair[1] + 1) * TILE / 2; }

  function randomRoadPoint(tx, ty, minD, maxD) {
    for (let i = 0; i < 100; i++) {
      const axis = rand() < 0.5 ? 'v' : 'h';
      let x, y;
      if (axis === 'v') {
        const band = pick(ROADS.v);
        x = center(band);
        y = 20 + rand() * (scene.h * TILE - 40);
      } else {
        const band = pick(ROADS.h);
        y = center(band);
        x = 20 + rand() * (scene.w * TILE - 40);
      }
      if (isSolid(Math.floor(x / TILE), Math.floor(y / TILE))) continue;
      const d = Math.hypot(x - tx, y - ty);
      if (d >= minD && d <= maxD) return { x, y };
    }
    return null;
  }
  function randomSidePoint(tx, ty, minD, maxD) {
    if (!sidewalkTiles.length) return null;
    for (let i = 0; i < 100; i++) {
      const t = pick(sidewalkTiles);
      const x = (t.x + 0.5) * TILE, y = (t.y + 0.5) * TILE + 6;
      const d = Math.hypot(x - tx, y - ty);
      if (d >= minD && d <= maxD) return { x, y };
    }
    return null;
  }

  function weaponFor(level, idx) {
    if (level >= 5) return 'rocket';
    if (level === 4) return idx % 2 === 0 ? 'rocket' : 'smg';
    if (level === 3) return 'smg';
    if (level === 2) return 'pistol';
    return 'baton';
  }

  function makeCop(x, y, idx, level) {
    const p = randomSidePoint(x, y, 120, 300);
    if (!p) return null;
    const weapon = weaponFor(level || 1, idx || 0);
    return {
      kind: 'foot', idx: idx || 0, x: p.x, y: p.y, dir: 'down', frame: 0, anim: 0,
      speed: 72, stuck: 0, down: 0, blood: false, hp: 3, hitCool: 0,
      weapon, shootT: 0.8 + rand() * 1.6, muzzle: 0,
      look: {
        skin: pick(['#e8bb91', '#dda87e', '#f0c9a5']),
        hair: pick(['#241a18', '#3b2a20']),
        hairStyle: 'short',
        coat: '#2f4a7a', hat: '#2f3a52', hatType: 'cap',
        pants: '#2a3442', noStar: true
      }
    };
  }
  function makePoliceCar(x, y) {
    const p = randomRoadPoint(x, y, 230, 560);
    if (!p) return null;
    return {
      kind: 'car', x: p.x, y: p.y, angle: Math.atan2(y - p.y, x - p.x),
      speed: 40, stuck: 0, type: 'police'
    };
  }

  function startChase(x, y, wanted) {
    if (!scene || scene.loc.id !== 'street') return;
    wantedLevel = clamp(wanted || 1, 1, 5);
    units = []; shots = []; active = true; catchT = 0; heat = 0; caught = false;
    const cars = Math.min(3, 1 + Math.floor(wantedLevel / 2));
    for (let i = 0; i < cars; i++) {
      const c = makePoliceCar(x, y);
      if (c) units.push(c);
    }
    const cops = Math.min(5, 1 + wantedLevel);
    for (let i = 0; i < cops; i++) {
      const f = makeCop(x, y, i, wantedLevel);
      if (f) units.push(f);
    }
  }
  function setWanted(n) {
    wantedLevel = clamp(n || 1, 1, 5);
    for (const u of units) if (u.kind === 'foot') u.weapon = weaponFor(wantedLevel, u.idx || 0);
  }

  function canCarMove(x, y, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const pts = [
      [x + c * 11, y + s * 11], [x - c * 11, y - s * 11],
      [x + c * 9 - s * 6, y + s * 9 + c * 6], [x + c * 9 + s * 6, y + s * 9 - c * 6]
    ];
    for (const [px, py] of pts) if (isSolid(Math.floor(px / TILE), Math.floor(py / TILE))) return false;
    return true;
  }
  function respawnCar(u, tx, ty) {
    const p = randomRoadPoint(tx, ty, 170, 380);
    if (!p) return;
    u.x = p.x; u.y = p.y; u.angle = Math.atan2(ty - p.y, tx - p.x); u.speed = 30; u.stuck = 0;
  }
  function respawnCop(u, tx, ty) {
    const p = randomSidePoint(tx, ty, 110, 260);
    if (!p) return;
    u.x = p.x; u.y = p.y; u.stuck = 0;
  }
  function updateCar(u, dt, tx, ty) {
    const desired = Math.atan2(ty - u.y, tx - u.x);
    let diff = desired - u.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    u.angle += clamp(diff, -2.6 * dt, 2.6 * dt);
    const targetSpeed = 152;
    u.speed = clamp(u.speed + 165 * dt, 0, targetSpeed);
    const nx = u.x + Math.cos(u.angle) * u.speed * dt;
    const ny = u.y + Math.sin(u.angle) * u.speed * dt;
    if (canCarMove(nx, ny, u.angle)) {
      u.x = nx; u.y = ny; u.stuck = 0;
    } else {
      u.speed *= 0.35;
      u.stuck += dt;
      if (u.stuck > 2.2) respawnCar(u, tx, ty);
    }
    if (Math.hypot(u.x - tx, u.y - ty) > 780) respawnCar(u, tx, ty);
  }
  function updateCop(u, dt, tx, ty) {
    const dx = tx - u.x, dy = ty - u.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = u.x + (dx / d) * u.speed * dt;
    const ny = u.y + (dy / d) * u.speed * dt;
    let moved = false;
    if (!isSolid(Math.floor(nx / TILE), Math.floor(u.y / TILE))) { u.x = nx; moved = true; }
    if (!isSolid(Math.floor(u.x / TILE), Math.floor(ny / TILE))) { u.y = ny; moved = true; }
    if (!moved) {
      u.stuck += dt;
      if (u.stuck > 1.6) respawnCop(u, tx, ty);
    } else u.stuck = 0;
    u.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    u.anim += dt * 10;
    u.frame = Math.floor(u.anim) % 2;
    if (d > 620) respawnCop(u, tx, ty);
  }

  function fire(u, tx, ty) {
    const dx = tx - u.x, dy = ty - u.y;
    const d = Math.hypot(dx, dy) || 1;
    if (u.weapon === 'baton') return;
    const range = u.weapon === 'rocket' ? 350 : u.weapon === 'smg' ? 280 : 240;
    if (d > range || lineBlocked(u.x, u.y - 8, tx, ty)) return;
    const speed = u.weapon === 'rocket' ? 118 : 250;
    const spread = u.weapon === 'smg' ? 0.1 : u.weapon === 'rocket' ? 0.035 : 0.06;
    const ang = Math.atan2(dy, dx) + (rand() - 0.5) * spread;
    const sx = u.x + Math.cos(ang) * 8, sy = u.y - 8 + Math.sin(ang) * 8;
    if (u.weapon === 'rocket') {
      shots.push({ kind: 'rocket', x: sx, y: sy, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, dmg: 22, age: 0, life: 3.2 });
      u.shootT = 4.2 + rand() * 1.6;
    } else {
      shots.push({
        kind: 'bullet', x: sx, y: sy,
        vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
        dmg: u.weapon === 'smg' ? 4 : 7, age: 0, life: 1.5
      });
      u.shootT = u.weapon === 'smg' ? 0.34 + rand() * 0.1 : 1.3 + rand() * 0.7;
    }
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(u.weapon === 'rocket' ? 'rocket' : u.weapon === 'smg' ? 'smg' : 'pistol');
    u.muzzle = 0.09;
  }

  function boom(x, y, radius, dmg, ctx, tx, ty, driving) {
    shots.push({ kind: 'boom', x, y, age: 0, life: 0.5, radius });
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('boom');
    if (ctx && ctx.onDamage && Math.hypot(tx - x, ty - y) < radius + (driving ? 10 : 4)) {
      ctx.onDamage(dmg);
    }
  }

  function updateShots(dt, ctx, tx, ty) {
    const hitR = ctx.driving ? 15 : 9;
    for (const s of shots) {
      s.age += dt;
      if (s.kind === 'boom') continue;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (isSolid(Math.floor(s.x / TILE), Math.floor(s.y / TILE))) {
        if (s.kind === 'rocket') boom(s.x, s.y, 28, s.dmg, ctx, tx, ty, ctx.driving);
        s.age = s.life + 1;
        continue;
      }
      if (Math.hypot(s.x - tx, s.y - ty) < hitR) {
        if (s.kind === 'rocket') boom(s.x, s.y, 30, s.dmg, ctx, tx, ty, ctx.driving);
        else if (ctx.onDamage) ctx.onDamage(s.dmg);
        s.age = s.life + 1;
      }
    }
    shots = shots.filter(s => s.age < s.life);
  }

  function deployCop(carUnit) {
    const foot = units.filter(u => u.kind === 'foot').length;
    if (foot >= 6) return;
    const c = makeCop(carUnit.x, carUnit.y);
    if (!c) return;
    c.x = carUnit.x + (rand() - 0.5) * 18;
    c.y = carUnit.y + (rand() - 0.5) * 18;
    c.shootT = 1.2;
    c.stuck = 0;
    units.push(c);
  }

  function update(dt, ctx) {
    if (!active || !scene) return;
    ctx = ctx || {};
    const tx = ctx.driving ? ctx.car.x : ctx.player.x;
    const ty = ctx.driving ? ctx.car.y : ctx.player.y;
    let nearest = Infinity, close = false;
    for (const u of units) {
      if (u.kind === 'car') {
        updateCar(u, dt, tx, ty);
        u.deployT = Math.max(0, (u.deployT || 0) - dt);
      } else {
        if (u.hitCool > 0) u.hitCool -= dt;
        if (u.muzzle > 0) u.muzzle -= dt;
        if (u.down > 0) {
          u.down -= dt;
          u.frame = 0;
          if (u.down <= 0) { u.down = 0; u.hp = 3; u.shootT = 1.1; u.blood = false; }
          continue;
        }
        updateCop(u, dt, tx, ty);
        u.shootT -= dt;
        if (u.shootT <= 0) fire(u, tx, ty);
      }
      const d = Math.hypot(u.x - tx, u.y - ty);
      nearest = Math.min(nearest, d);
      // Арестовать может только пеший полицейский.
      if (u.kind === 'foot' && d < 22) close = true;
      if (u.kind === 'car' && ctx.driving && d < 64 && (u.deployT || 0) <= 0) {
        u.deployT = 2.1;
        deployCop(u);
      }
      if (u.kind === 'car' && ctx.onCarHit && !ctx.driving && d < 16 && Math.abs(u.speed) > 20) ctx.onCarHit(u);
    }
    updateShots(dt, ctx, tx, ty);
    if (nearest > 300) heat += dt;
    else heat = Math.max(0, heat - dt * 1.8);
    if (catchCooldown > 0) catchCooldown = Math.max(0, catchCooldown - dt);
    if (nearest > 230) catchT = Math.max(0, catchT - dt * 0.6);
    if (close) catchT += dt;
    else catchT = Math.max(0, catchT - dt * 2);
    if (catchT > 0.9 && !caught) {
      if (catchCooldown > 0) {
        catchT = 0;
      } else if (ctx.onResist && ctx.driving && ctx.onResist()) {
        catchT = 0;
      } else {
        caught = true;
        const cb = ctx.onCaught;
        units = []; shots = []; active = false;
        if (cb) cb();
        return;
      }
    }
    if (heat > 8 && !caught) {
      caught = true;
      const cb = ctx.onEscape;
      units = []; shots = []; active = false;
      if (cb) cb();
    }
  }

  function hitCop(u, dmg, fromX, fromY) {
    if (!u || u.kind !== 'foot' || u.down > 0) return 'none';
    u.hp -= dmg || 1;
    u.hitCool = 0.25;
    const dx = u.x - (fromX || u.x), dy = u.y - (fromY || u.y);
    u.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    if (u.hp <= 0) {
      u.down = 11 + rand() * 4;
      u.blood = true;
      u.hp = 3;
      u.muzzle = 0;
      return 'down';
    }
    u.shootT = Math.min(u.shootT, 0.35);
    return 'hit';
  }

  function nearest(x, y) {
    let n = Infinity;
    for (const u of units) n = Math.min(n, Math.hypot(u.x - x, u.y - y));
    return n;
  }
  function stun(seconds) {
    catchCooldown = Math.max(catchCooldown, seconds || 3);
    catchT = 0;
    for (const u of units) {
      if (u.kind === 'foot') { u.x += (rand() - 0.5) * 40; u.y += (rand() - 0.5) * 40; }
    }
  }
  function closestUnit(x, y) {
    let best = null, bd = Infinity;
    for (const u of units) {
      const d = Math.hypot(u.x - x, u.y - y);
      if (d < bd) { bd = d; best = u; }
    }
    return best ? { unit: best, dist: bd } : null;
  }

  function drawShots(c, t) {
    for (const s of shots) {
      if (s.kind === 'bullet') {
        c.fillStyle = '#ffe8a0';
        c.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2);
        c.globalAlpha = 0.6;
        c.fillStyle = '#ffb040';
        c.fillRect(Math.round(s.x - s.vx * 0.012), Math.round(s.y - s.vy * 0.012), 2, 2);
        c.globalAlpha = 1;
      } else if (s.kind === 'rocket') {
        const ang = Math.atan2(s.vy, s.vx);
        c.save();
        c.translate(Math.round(s.x), Math.round(s.y));
        c.rotate(ang);
        c.fillStyle = '#4a5a3a';
        c.fillRect(-5, -2, 9, 4);
        c.fillStyle = '#c8443b';
        c.fillRect(4, -2, 3, 4);
        c.fillStyle = '#ffd98a';
        c.fillRect(-8 - Math.random() * 2, -1, 4, 2);
        c.restore();
      } else if (s.kind === 'boom') {
        const k = s.age / s.life;
        c.globalAlpha = Math.max(0, 1 - k);
        const r = 6 + k * (s.radius || 26);
        c.fillStyle = k < 0.35 ? '#ffe8a0' : '#ff8a4a';
        c.beginPath(); c.arc(s.x, s.y, r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#3a2a20';
        c.lineWidth = 2;
        c.beginPath(); c.arc(s.x, s.y, r + 3, 0, Math.PI * 2); c.stroke();
        c.globalAlpha = 1;
      }
    }
  }

  window.GAME_POLICE = {
    build, clear, startChase, setWanted, update, nearest, closestUnit, hitCop, drawShots, stun,
    get units() { return units; },
    get shots() { return shots; },
    get active() { return active; },
    get wanted() { return wantedLevel; },
    get escape() { return clamp(heat / 8, 0, 1); }
  };
})();
