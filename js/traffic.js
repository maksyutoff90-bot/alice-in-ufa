/* =========================================================
   ЖИВОЙ ГОРОД — трафик, пешеходы и светофоры
   ========================================================= */
(function () {
  'use strict';

  const TILE = 16;
  const BUS_STOPS = [[12, 45], [44, 51], [100, 51]];
  const ROADS = (window.GAME_DATA && window.GAME_DATA.ROADS) || {
    v: [[8, 11], [32, 35], [56, 59], [80, 83], [104, 107]],
    h: [[8, 11], [30, 33], [52, 55], [74, 77]]
  };

  let scene = null;
  let cars = [];
  let walkers = [];
  let nodes = [];
  let edges = [];
  let walkableTiles = [];
  let lightTime = 0;
  let crime = null;
  let remote = false;
  let crimeTimer = 45;
  const CAR_TYPES = (window.GAME_DATA && window.GAME_DATA.CAR_TYPES) || {};

  const CAR_COLORS = ['#c8443b', '#3d6c99', '#5b8f6a', '#e8b45a', '#8a5a9a', '#c9c9c9', '#4a6b8a'];
  const COATS = ['#3d6c99', '#8a5a4a', '#5b6b4a', '#7a4a62', '#c8443b', '#d9a64f', '#5b8f6a', '#8a6a4a'];
  const HAIRS = ['#241a18', '#3b2a20', '#5a3a26', '#8c5a33', '#2e211b', '#6a4a2a'];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rand = () => Math.random();

  function center(pair) {
    return (pair[0] + pair[1] + 1) * TILE / 2;
  }
  function isSolid(tx, ty) {
    if (!scene || tx < 0 || ty < 0 || tx >= scene.w || ty >= scene.h) return true;
    return !!scene.solids[ty * scene.w + tx];
  }
  function isSidewalk(tx, ty) {
    if (!scene || tx < 0 || ty < 0 || tx >= scene.w || ty >= scene.h) return false;
    if (isSolid(tx, ty)) return false;
    return scene.loc.map[ty][tx] === ',';
  }

  /* ------------------------------ граф дорог ------------------------------ */
  function addEdge(a, b, axis) {
    const e = { a, b, axis, length: Math.hypot(b.x - a.x, b.y - a.y) };
    a.edges.push(e);
    b.edges.push(e);
    edges.push(e);
  }
  function buildGraph() {
    nodes = []; edges = [];
    const xs = ROADS.v.map(center);
    const ys = ROADS.h.map(center);
    const grid = [];
    for (let j = 0; j < ys.length; j++) {
      for (let i = 0; i < xs.length; i++) {
        const n = { i, j, x: xs[i], y: ys[j], edges: [] };
        grid[j * xs.length + i] = n;
        nodes.push(n);
      }
    }
    for (let j = 0; j < ys.length; j++) {
      for (let i = 0; i < xs.length; i++) {
        const n = grid[j * xs.length + i];
        if (i + 1 < xs.length) addEdge(n, grid[j * xs.length + i + 1], 'h');
        if (j + 1 < ys.length) addEdge(n, grid[(j + 1) * xs.length + i], 'v');
      }
    }
  }

  function axisGreen(axis) {
    const t = lightTime % 18;
    if (axis === 'v') return t < 8;
    return t >= 9 && t < 17;
  }
  function chooseNext(car) {
    const node = car.to;
    let options = node.edges.filter(e => e !== car.edge);
    if (!options.length) options = node.edges.slice();
    const inx = node.x - car.from.x;
    const iny = node.y - car.from.y;
    const inl = Math.hypot(inx, iny) || 1;
    const scored = options.map(e => {
      const other = e.a === node ? e.b : e.a;
      const ox = other.x - node.x, oy = other.y - node.y;
      const ol = Math.hypot(ox, oy) || 1;
      return { e, other, dot: (ox * inx + oy * iny) / (ol * inl) };
    });
    scored.sort((a, b) => b.dot - a.dot);
    const chosen = (rand() < 0.64 ? scored[0] : pick(scored));
    car.nextEdge = chosen.e;
    car.nextTo = chosen.other;
    car.nextAxis = chosen.e.axis;
    car.checked = true;
  }
  function placeCar(car) {
    const a = car.from, b = car.to;
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const rx = -dy / len, ry = dx / len;
    car.x = a.x + dx * car.t + rx * 5;
    car.y = a.y + dy * car.t + ry * 5;
    car.angle = Math.atan2(dy, dx);
  }
  function makeCar() {
    const e = pick(edges);
    const forward = rand() < 0.5;
    const from = forward ? e.a : e.b;
    const to = forward ? e.b : e.a;
    const type = rand() < 0.09 ? 'bus' : pick(['soviet', 'soviet', 'soviet', 'soviet', 'foreign', 'foreign', 'foreign', 'sport', 'suv']);
    const colors = CAR_TYPES[type] && CAR_TYPES[type].colors;
    const car = {
      edge: e, from, to,
      t: 0.08 + rand() * 0.75,
      speed: type === 'bus' ? (26 + rand() * 10) : (44 + rand() * 28),
      type,
      stopPause: 0, atStop: false, lastStop: -1,
      color: type === 'bus' ? pick(['#e8c24a', '#d9a64f', '#e8e2d2']) : (colors ? pick(colors) : pick(CAR_COLORS)),
      angle: 0, x: 0, y: 0,
      waiting: false, checked: false,
      nextEdge: null, nextTo: null, nextAxis: 'h'
    };
    placeCar(car);
    return car;
  }

  /* ------------------------------ пешеходы ------------------------------ */
  function makeLook() {
    return {
      skin: pick(['#f0c9a5', '#e8bb91', '#dda87e', '#c98d63', '#f2cba8']),
      hair: pick(HAIRS),
      hairStyle: pick(['short', 'long', 'short', 'bob']),
      coat: pick(COATS),
      hat: pick(['#e8b45a', '#f4ead6', '#3d6c99', '#c8443b']),
      hatType: rand() < 0.3 ? pick(['cap', 'beanie', 'scarf', 'none']) : 'none',
      pants: pick(['#2f3d4d', '#33414f', '#3c4a55', '#5e4128']),
      item: rand() < 0.18 ? 'bag' : null,
      noStar: true
    };
  }
  function walkerDirs() {
    return [['down', 0, 1], ['up', 0, -1], ['left', -1, 0], ['right', 1, 0]];
  }
  function chooseWalk(w, allowReverse) {
    const dirs = walkerDirs();
    let opts = dirs.filter(d => isSidewalk(w.tx + d[1], w.ty + d[2]) &&
      (allowReverse || !(d[1] === -w.dx && d[2] === -w.dy)));
    if (!opts.length) {
      opts = dirs.filter(d => isSidewalk(w.tx + d[1], w.ty + d[2]));
    }
    if (!opts.length) {
      w.ntx = w.tx; w.nty = w.ty; w.dir = w.dir || 'down';
      return;
    }
    // чуть чаще идём прямо
    let choice = pick(opts);
    const straight = opts.find(d => d[1] === w.dx && d[2] === w.dy);
    if (straight && rand() < 0.5) choice = straight;
    w.ntx = w.tx + choice[1];
    w.nty = w.ty + choice[2];
    w.dir = choice[0];
    w.dx = choice[1];
    w.dy = choice[2];
  }
  function makeWalker() {
    const t = pick(walkableTiles);
    const enemyType = rand() < 0.08 ? 'knife' : rand() < 0.06 ? 'heavy' : 'brawler';
    const w = {
      tx: t.x, ty: t.y, ntx: t.x, nty: t.y, t: 0,
      x: 0, y: 0, dir: 'down', dx: 0, dy: 0,
      speed: 20 + rand() * 16,
      anim: rand() * 3, frame: 0,
      idle: rand() < 0.18 ? 0.8 + rand() * 2 : 0,
      look: makeLook(),
      enemyType,
      dmg: enemyType === 'knife' ? 9 : enemyType === 'heavy' ? 13 : 6,
      atkRate: enemyType === 'knife' ? 0.9 : enemyType === 'heavy' ? 1.5 : 1.2,
      windupTime: enemyType === 'knife' ? 0.32 : enemyType === 'heavy' ? 0.6 : 0.42,
      nightOwl: rand() < 0.35,
      visible: true,
      line: 1 + Math.floor(rand() * 16),
      hp: enemyType === 'heavy' ? 4 : 2, money: 10 + Math.floor(rand() * 51),
      down: 0, flee: 0, hitCool: 0, dead: false, blood: false,
      angry: false, attack: 0, atkCool: 0, windup: 0, kvx: 0, kvy: 0,
      robber: false, cower: false, hold: false
    };
    if (enemyType === 'knife') w.look.item = 'knife';
    if (enemyType === 'heavy') { w.look.build = 'stocky'; w.look.hairStyle = 'buzz'; }
    chooseWalk(w, false);
    w.x = (w.tx + 0.5) * TILE;
    w.y = (w.ty + 0.5) * TILE + 6;
    return w;
  }

  function hitWalker(w, dmg, fromX, fromY) {
    if (!w || w.down > 0 || w.dead) return 'none';
    const amount = dmg || 1;
    w.hp -= amount;
    w.hitCool = 0.35;
    const dx = w.x - (fromX || w.x - 1), dy = w.y - (fromY || w.y);
    const d = Math.hypot(dx, dy) || 1;
    w.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    w.flee = 0;
    w.hold = false;
    w.cower = false;
    if (w.hp <= 0) {
      w.dead = true;
      w.blood = true;
      w.down = 999;
      w.attack = 0;
      w.windup = 0;
      w.kvx = (dx / d) * 74;
      w.kvy = (dy / d) * 42;
      return 'dead';
    }
    if (amount < 2) {
      w.stagger = 0.3;
      w.angry = true;
      w.attack = Math.max(w.attack || 0, 2.5);
      w.windup = 0;
      w.atkCool = Math.min(w.atkCool || 0, 0.55);
      w.kvx = (dx / d) * 26;
      w.kvy = (dy / d) * 12;
      return 'stagger';
    }
    w.down = 1.5 + rand() * 1.5;
    w.angry = rand() < 0.55;
    w.attack = 0;
    w.windup = 0;
    w.atkCool = 0.8;
    w.kvx = (dx / d) * (44 + amount * 8);
    w.kvy = (dy / d) * (22 + amount * 4);
    return 'knock';
  }
  function finishWalker(w) {
    if (!w || w.dead || w.down <= 0) return false;
    w.dead = true;
    w.blood = true;
    w.down = 999;
    w.hp = 0;
    w.kvx = 0;
    w.kvy = 0;
    w.attack = 0;
    w.windup = 0;
    w.frame = 0;
    return true;
  }
  function lootWalker(w) {
    if (!w || w.down <= 0 || w.money <= 0) return 0;
    const m = w.money;
    w.money = 0;
    return m;
  }
  function findRobberSpot(v) {
    for (const d of walkerDirs()) {
      const tx = v.tx + d[1], ty = v.ty + d[2];
      if (isSidewalk(tx, ty)) return { tx, ty, dir: d[0] };
    }
    return null;
  }
  function spawnCrime(px, py, wanted) {
    if (crime || wanted) return;
    const candidates = walkers.filter(w => w.visible && !w.down && !w.hold && !w.robber &&
      Math.hypot(w.x - px, w.y - py) > 70 && Math.hypot(w.x - px, w.y - py) < 320);
    if (!candidates.length) return;
    const victim = pick(candidates);
    const spot = findRobberSpot(victim);
    if (!spot) return;
    const robber = makeWalker();
    robber.tx = spot.tx; robber.ty = spot.ty;
    robber.x = (spot.tx + 0.5) * TILE;
    robber.y = (spot.ty + 0.5) * TILE + 6;
    robber.dir = 'down';
    robber.ntx = spot.tx; robber.nty = spot.ty;
    robber.robber = true;
    robber.hold = true;
    robber.hp = 2;
    robber.enemyType = 'knife';
    robber.dmg = 9;
    robber.look.item = 'knife';
    robber.money = 60 + Math.floor(rand() * 90);
    robber.look = {
      skin: '#e3b48d', hair: '#1b1512', hairStyle: 'short',
      coat: '#3a2a3a', hat: '#2a201a', hatType: 'beanie',
      pants: '#2a2a32', item: null, noStar: true
    };
    victim.cower = true;
    victim.flee = 0;
    victim.idle = 0;
    walkers.push(robber);
    crime = { victim, robber, timer: 22, stage: 'active', announced: false };
    victim.dir = 'right';
  }
  function resolveCrime(kind) {
    if (!crime) return;
    if (kind === 'saved') {
      crime.stage = 'saved';
      crime.timer = 4;
      crime.victim.cower = false;
      crime.victim.flee = 2;
      crime.robber.hold = false;
      crime.robber.flee = 2;
    } else if (kind === 'bad') {
      crime.victim.cower = false;
      crime.victim.flee = 4;
      crime.robber.hold = false;
      crime.robber.flee = 6;
      crime.timer = 1;
    }
  }

  /* ------------------------------ сборка ------------------------------ */
  function build(sc) {
    scene = sc || null;
    cars = []; walkers = []; nodes = []; edges = []; walkableTiles = [];
    lightTime = 0; crime = null; crimeTimer = 45;
    remote = false;
    API.cars = cars; API.walkers = walkers;
    if (!scene || !scene.loc || scene.loc.id !== 'street') return;
    buildGraph();

    // машины
    for (let i = 0; i < 26; i++) {
      let c = null;
      for (let tries = 0; tries < 20; tries++) {
        c = makeCar();
        if (cars.every(o => Math.hypot(o.x - c.x, o.y - c.y) > 34)) break;
      }
      if (c) cars.push(c);
    }
    if (cars.length && !cars.some(c => c.type === 'bus')) {
      const c = cars[0];
      c.type = 'bus';
      c.color = '#e8c24a';
      c.speed = 28;
      c.stopPause = 0;
      c.atStop = false;
    }

    // тротуары
    for (let y = 0; y < scene.h; y++) {
      for (let x = 0; x < scene.w; x++) {
        if (scene.loc.map[y][x] === ',' && !isSolid(x, y)) walkableTiles.push({ x, y });
      }
    }
    if (walkableTiles.length) {
      for (let i = 0; i < 30; i++) walkers.push(makeWalker());
    }
  }
  function clear() {
    scene = null; cars = []; walkers = []; nodes = []; edges = []; walkableTiles = [];
    lightTime = 0; crime = null; crimeTimer = 45;
    API.cars = cars; API.walkers = walkers;
  }

  /* ------------------------------ обновление ------------------------------ */
  function carBlocked(car, ctx) {
    // Машины не толкаются друг в друга — иначе на перекрёстках образуется пробка.
    // Уступаем только игроку и его машине.
    if (ctx.car) {
      const dx = ctx.car.x - car.x, dy = ctx.car.y - car.y;
      if (Math.hypot(dx, dy) < 34) return true;
    }
    return false;
  }
  function update(dt, ctx) {
    if (!scene || scene.loc.id !== 'street') return;
    ctx = ctx || {};
    lightTime = (lightTime + dt) % 18;
    if (remote) return;

    for (const car of cars) {
      const blocked = carBlocked(car, ctx);
      if (!car.checked && car.t >= 0.93) {
        chooseNext(car);
      }
      // На красный машина ждёт перед перекрёстком. Смотрим свет по своей полосе.
      if (car.checked) {
        car.waiting = !axisGreen(car.edge.axis);
      }
      if (car.type === 'bus') {
        let nearAny = false;
        for (let si = 0; si < BUS_STOPS.length; si++) {
          const sx = BUS_STOPS[si][0] * TILE + 8, sy = BUS_STOPS[si][1] * TILE + 8;
          if (Math.hypot(car.x - sx, car.y - sy) < 60) {
            nearAny = true;
            if (car.lastStop !== si) { car.lastStop = si; car.stopPause = 2.4; }
          }
        }
        if (!nearAny) car.lastStop = -1;
        if (car.stopPause > 0) car.stopPause -= dt;
      }
      if (!car.waiting && !blocked && !(car.stopPause > 0)) {
        car.t += car.speed * dt / car.edge.length;
      }
      if (car.t >= 1) {
        if (!car.nextEdge) chooseNext(car);
        car.from = car.to;
        car.to = car.nextTo;
        car.edge = car.nextEdge;
        car.t = 0;
        car.checked = false;
        car.waiting = false;
      }
      placeCar(car);
      if (!ctx.driving && ctx.player && ctx.onCarHit &&
          Math.hypot(car.x - ctx.player.x, car.y - ctx.player.y) < 14 &&
          Math.abs(car.speed) > 20) {
        ctx.onCarHit(car);
      }
    }

    if (crime) {
      crime.timer -= dt;
      if (crime.timer <= 0) {
        if (crime.stage === 'active') {
          crime.victim.cower = false;
          crime.victim.flee = 3;
          crime.robber.hold = false;
          crime.robber.flee = 7;
        }
        crime = null;
      }
    } else {
      crimeTimer -= dt;
      if (crimeTimer <= 0) {
        if (ctx.crimeEnabled && ctx.player && !ctx.wanted) spawnCrime(ctx.player.x, ctx.player.y, false);
        crimeTimer = 48 + rand() * 45;
      }
    }

    const night = !!ctx.night;
    for (const w of walkers) {
      w.visible = w.dead || !night || w.nightOwl;
      if (w.hitCool > 0) w.hitCool -= dt;
      if (w.atkCool > 0) w.atkCool -= dt;
      if (w.dead) {
        w.x += w.kvx * dt;
        w.y += w.kvy * dt;
        w.kvx *= Math.max(0, 1 - dt * 5);
        w.kvy *= Math.max(0, 1 - dt * 5);
        w.frame = 0;
        continue;
      }
      if (w.down > 0) {
        w.down -= dt;
        w.x += w.kvx * dt;
        w.y += w.kvy * dt;
        w.kvx *= Math.max(0, 1 - dt * 4);
        w.kvy *= Math.max(0, 1 - dt * 4);
        w.frame = 0;
        if (w.down <= 0) {
          w.down = 0;
          w.hp = 1;
          w.tx = Math.floor(w.x / TILE);
          w.ty = Math.floor(w.y / TILE);
          w.ntx = w.tx; w.nty = w.ty; w.t = 0;
          w.attack = w.angry ? 4 + rand() * 4 : 0;
          w.flee = w.angry ? 0 : 1.6;
          w.atkCool = 0.5;
        }
        continue;
      }
      if (w.attack > 0 && ctx.player && !ctx.driving) {
        const dx = ctx.player.x - w.x, dy = ctx.player.y - w.y;
        const d = Math.hypot(dx, dy) || 1;
        w.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        if (w.windup > 0) {
          w.windup -= dt;
          w.frame = 0;
          if (w.windup <= 0 && d < 22) {
            w.atkCool = w.atkRate || 1.2;
            if (ctx.onWalkerHit) ctx.onWalkerHit(w);
          }
        } else if (d > 13) {
          const sp = w.enemyType === 'knife' ? 76 : w.enemyType === 'heavy' ? 48 : 62;
          w.x += (dx / d) * sp * dt;
          w.y += (dy / d) * sp * dt;
        } else if (w.atkCool <= 0) {
          w.windup = w.windupTime || 0.42;
          w.atkCool = w.atkRate || 1.2;
          w.frame = 0;
        }
        w.anim += dt * 12;
        if (w.windup <= 0) w.frame = Math.floor(w.anim) % 2;
        w.attack -= dt;
        if (w.attack <= 0) { w.flee = 1.6; w.angry = false; w.windup = 0; }
        continue;
      }
      if (w.hold || w.cower) { w.frame = 0; continue; }
      if (ctx.player && !ctx.driving && w.flee <= 0 &&
          Math.hypot(w.x - ctx.player.x, w.y - ctx.player.y) < 15) {
        w.frame = 0;
        continue;
      }
      if (w.idle > 0) {
        w.idle -= dt;
        w.frame = 0;
        // иногда оглядывается
        continue;
      }
      if (w.flee > 0) w.flee -= dt;
      const sp = w.flee > 0 ? 102 : w.speed;
      w.t += sp * dt / TILE;
      if (w.t >= 1) {
        w.tx = w.ntx; w.ty = w.nty; w.t = 0;
        if (w.flee > 0 && ctx.player) chooseFlee(w, ctx.player.x, ctx.player.y);
        else chooseWalk(w, false);
        if (rand() < 0.07 && w.flee <= 0) w.idle = 0.8 + rand() * 2.2;
      }
      w.x = (w.tx + 0.5 + (w.ntx - w.tx) * w.t) * TILE;
      w.y = (w.ty + 0.5 + (w.nty - w.ty) * w.t) * TILE + 6;
      w.anim += dt * (w.flee > 0 ? 10 : 6);
      w.frame = Math.floor(w.anim) % 2;
    }
  }

  function chooseFlee(w, px, py) {
    const dirs = walkerDirs();
    let best = null, bestScore = -1;
    for (const d of dirs) {
      const nx = w.tx + d[1], ny = w.ty + d[2];
      if (!isSidewalk(nx, ny)) continue;
      const score = (nx * TILE - px) * (nx * TILE - px) + (ny * TILE - py) * (ny * TILE - py);
      if (score > bestScore) { bestScore = score; best = d; }
    }
    if (!best) return;
    w.ntx = w.tx + best[1];
    w.nty = w.ty + best[2];
    w.dir = best[0];
    w.dx = best[1];
    w.dy = best[2];
  }

  /* ------------------------------ светофоры ------------------------------ */
  function drawLights(c, t, cam, W, H) {
    if (!scene || scene.loc.id !== 'street') return;
    const view = { x: cam.x, y: cam.y, w: W, h: H };
    const vGreen = axisGreen('v');
    for (const n of nodes) {
      if (n.x + 30 < view.x || n.x - 30 > view.x + view.w ||
          n.y + 30 < view.y || n.y - 30 > view.y + view.h) continue;
      const x = n.x + 10, y = n.y - 20;
      R(c, x + 1, y + 8, 2, 12, '#2a3038');
      R(c, x - 3, y, 12, 9, '#0a1119');
      R(c, x - 2, y + 1, 10, 7, '#1b222c');
      // два направления
      R(c, x - 1, y + 2, 3, 3, vGreen ? '#7fe0a0' : '#5a2a2a');
      R(c, x + 4, y + 2, 3, 3, vGreen ? '#5a2a2a' : '#ff7868');
      c.globalAlpha = 0.12 + 0.06 * Math.abs(Math.sin(t * 2 + n.i));
      R(c, x - 3, y, 12, 9, vGreen ? '#7fe0a0' : '#ff7868');
      c.globalAlpha = 1;
    }
  }

  function carNear(x, y, r) {
    for (const c of cars) {
      if (Math.hypot(c.x - x, c.y - y) < (r || 24)) return true;
    }
    return false;
  }

  function R(c, x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function setRemote(v) { remote = !!v; }
  function applyRemote(data) {
    if (!data) return;
    remote = true;
    const fallback = { skin: '#e3b48d', hair: '#3b2a20', coat: '#3d6c99', pants: '#33414f', hatType: 'none' };
    const wl = Array.isArray(data.walkers) ? data.walkers.slice(0, 50) : [];
    const cl = Array.isArray(data.cars) ? data.cars.slice(0, 16) : [];
    walkers = wl.map(w => ({
      remote: true, visible: true, down: w.down ? 1 : 0, dead: false,
      x: Number(w.x) || 0, y: Number(w.y) || 0, dir: w.dir || 'down',
      frame: w.frame ? 1 : 0, look: w.look || fallback,
      windup: 0, hp: 1, hitCool: 0, atkCool: 0, kvx: 0, kvy: 0
    }));
    cars = cl.map(c => ({
      remote: true, x: Number(c.x) || 0, y: Number(c.y) || 0,
      angle: Number(c.angle) || 0, color: c.color || '#c9a06a',
      type: c.type || 'soviet', stopPause: 0
    }));
    API.cars = cars; API.walkers = walkers;
  }

  const API = {
    build, clear, update, drawLights, carNear, hitWalker, finishWalker, lootWalker, resolveCrime,
    setRemote, applyRemote,
    cars, walkers,
    get crime() { return crime; },
    get lightTime() { return lightTime; },
    axisGreen
  };
  window.GAME_TRAFFIC = API;
})();
