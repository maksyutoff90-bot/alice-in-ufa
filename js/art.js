/* =========================================================
   ПИКСЕЛЬНАЯ ГРАФИКА: тайлы, персонажи, достопримечательности
   ========================================================= */
(function () {
  'use strict';

  const TILE = 16;

  /* ----------------------------- helpers ----------------------------- */
  function R(c, x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function P(c, x, y, col) { R(c, x, y, 1, 1, col); }

  function hash(x, y, s) {
    let n = (x * 374761393 + y * 668265263 + (s || 0) * 144269504 + 1013904223) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function hex2rgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgb2hex(r, g, b) {
    const f = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + f(r) + f(g) + f(b);
  }
  function shade(hex, amt) {
    const [r, g, b] = hex2rgb(hex);
    if (amt >= 0) return rgb2hex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
    return rgb2hex(r * (1 + amt), g * (1 + amt), b * (1 + amt));
  }
  function mix(a, b, t) {
    const A = hex2rgb(a), B = hex2rgb(b);
    return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  }

  function ellipsePx(c, cx, cy, rx, ry, col) {
    c.fillStyle = col;
    for (let y = -ry; y <= ry; y++) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))));
      c.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2 + 1), 1);
    }
  }
  function ringPx(c, cx, cy, r, thick, col) {
    c.strokeStyle = col;
    c.lineWidth = thick;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.stroke();
  }
  function onionDome(c, cx, baseY, w, h, col, trim) {
    // bulbous dome: stacked rows
    const rows = [
      [0.55, 0.0], [0.85, 0.12], [1.0, 0.3], [1.0, 0.48], [0.9, 0.62],
      [0.7, 0.74], [0.45, 0.84], [0.22, 0.92], [0.12, 1.0]
    ];
    for (let i = 0; i < rows.length; i++) {
      const rw = rows[i][0] * w;
      const y = baseY - h + rows[i][1] * h;
      R(c, cx - rw / 2, y, rw, Math.max(1, h / rows.length + 1), col);
    }
    if (trim) {
      R(c, cx - w * 0.36, baseY - h * 0.44, w * 0.72, 1, trim);
      P(c, cx, baseY - h * 0.6, trim);
    }
    // spire + cross
    R(c, cx - 0.5, baseY - h - 4, 1, 4, trim || '#e8b45a');
    R(c, cx - 2, baseY - h - 3, 4, 1, trim || '#e8b45a');
  }

  /* ------------------------------ ground ------------------------------ */
  function baseChar(ch) {
    if (ch === '~') return 'water';
    if (ch === ',') return 'path';
    if (ch === 's') return 'snow';
    if (ch === 'B') return 'bridge';
    if (ch === '#' || ch === 'D' || ch === 'H' || ch === 'K') return 'wall';
    if (ch === 'w') return 'wallpaper';
    if (ch === 'r' || ch === 'v' || ch === 'h' || ch === 'R') return 'road';
    return 'ground';
  }

  const groundTextures = {};
  function setGroundTexture(name, img) { if (img) groundTextures[name] = img; }

  function paintGroundTile(c, ch, tx, ty, theme) {
    const x = tx * TILE, y = ty * TILE;
    let kind = baseChar(ch);
    if (kind === 'wallpaper' && theme.texturedWall && groundTextures.wallpaper) {
      const t = groundTextures.wallpaper;
      c.drawImage(t, x % t.width, y % t.height, TILE, TILE, x, y, TILE, TILE);
      R(c, x, y + 11, TILE, 5, 'rgba(92,62,36,.34)');
      R(c, x, y + 11, TILE, 1, 'rgba(255,246,224,.4)');
      R(c, x, y + 15, TILE, 1, 'rgba(92,62,36,.5)');
      return;
    }
    if (ch === 'b' || ch === 'l' || ch === 'x') kind = 'path';
    if (kind === 'water') {
      R(c, x, y, TILE, TILE, theme.water);
      R(c, x, y + TILE - 3, TILE, 3, shade(theme.water, -0.12));
      for (let i = 0; i < 3; i++) {
        const hx = hash(tx, ty, i + 3);
        const hy = hash(ty, tx, i + 8);
        R(c, x + 2 + hx * 11, y + 2 + hy * 9, 3 + hx * 3, 1, shade(theme.water, 0.18));
      }
      return;
    }
    if (kind === 'path') {
      R(c, x, y, TILE, TILE, theme.path);
      for (let i = 0; i < 5; i++) {
        const hx = hash(tx, ty, i + 20), hy = hash(ty, tx, i + 40);
        const cc = hx > 0.5 ? theme.path2 : theme.path3;
        R(c, x + 1 + hx * 13, y + 1 + hy * 13, 1 + Math.floor(hx * 2), 1, cc);
      }
      if (hash(tx, ty, 99) > 0.8) R(c, x + 2, y + 10, 3, 1, theme.path2);
      return;
    }
    if (kind === 'bridge') {
      R(c, x, y, TILE, TILE, '#8a6242');
      for (let i = 0; i < 4; i++) R(c, x, y + i * 4, TILE, 1, i % 2 ? '#755136' : '#9a7250');
      R(c, x, y, 1, TILE, '#5e4128');
      R(c, x + TILE - 1, y, 1, TILE, '#5e4128');
      return;
    }
    if (kind === 'wall') {
      const wallCol = ch === 'D' ? '#7d8894' : ch === 'H' ? '#a0604e' : ch === 'K' ? '#b0a08a' : theme.wall;
      const roofCol = ch === 'D' ? '#4f5a66' : ch === 'H' ? '#6f312b' : ch === 'K' ? '#6f6454' : theme.roof;
      R(c, x, y, TILE, TILE, wallCol);
      if (ty === 0) {
        R(c, x, y, TILE, 5, roofCol);
        R(c, x, y + 5, TILE, 1, shade(roofCol, -0.2));
      } else {
        for (let i = 0; i < 3; i++) R(c, x, y + 3 + i * 5, TILE, 1, shade(wallCol, -0.1));
        R(c, x + 4, y + 5, 8, 7, '#33546b');
        R(c, x + 5, y + 6, 6, 5, '#9fd0e8');
        R(c, x + 8, y + 6, 1, 5, '#33546b');
        R(c, x + 4, y + 12, 8, 1, '#f4ead6');
      }
      return;
    }
    if (kind === 'road') {
      const roadCol = theme.road || '#3b3f45';
      R(c, x, y, TILE, TILE, roadCol);
      for (let i = 0; i < 6; i++) {
        const hx = hash(tx, ty, i + 300), hy = hash(ty, tx, i + 320);
        R(c, x + 1 + hx * 13, y + 1 + hy * 13, 1, 1, hx > 0.5 ? shade(roadCol, 0.06) : shade(roadCol, -0.05));
      }
      if (ch === 'v') {
        if (ty % 2 === 0) R(c, x + 7, y + 2, 2, 9, 'rgba(232,215,160,.55)');
      } else if (ch === 'h') {
        if (tx % 2 === 0) R(c, x + 2, y + 7, 9, 2, 'rgba(232,215,160,.55)');
      } else if (ch === 'R') {
        for (let i = 0; i < 4; i++) R(c, x + 2 + i * 4, y + 2, 2, 12, 'rgba(244,234,214,.55)');
      } else if (hash(tx, ty, 777) > 0.86) {
        ellipsePx(c, x + 8, y + 8, 4, 3, shade(roadCol, -0.16));
        ellipsePx(c, x + 8, y + 8, 3, 2, shade(roadCol, 0.02));
      }
      return;
    }
    if (kind === 'wallpaper') {
      R(c, x, y, TILE, TILE, theme.wall);
      R(c, x, y, TILE, 1, shade(theme.wall, 0.1));
      // вертикальные полосы обоев
      for (let i = 0; i < 4; i++) R(c, x + 1 + i * 4, y + 1, 1, 10, shade(theme.wall, -0.04));
      // мелкий узор
      for (let i = 0; i < 2; i++) {
        P(c, x + 3 + i * 8, y + 3, shade(theme.wall, -0.09));
        P(c, x + 4 + i * 8, y + 4, shade(theme.wall, -0.09));
        P(c, x + 3 + i * 8, y + 5, shade(theme.wall, -0.09));
        P(c, x + 2 + i * 8, y + 4, shade(theme.wall, -0.09));
      }
      // плинтус и панель
      R(c, x, y + 11, TILE, 5, shade(theme.wall, -0.2));
      R(c, x, y + 11, TILE, 1, shade(theme.wall, -0.02));
      R(c, x, y + 15, TILE, 1, shade(theme.wall, -0.3));
      if (hash(tx, ty, 131) > 0.88) {
        // картина на стене
        R(c, x + 4, y + 2, 8, 7, '#6b4a2e');
        R(c, x + 5, y + 3, 6, 5, hash(tx, ty, 132) > 0.5 ? '#8fb8d0' : '#c88a6a');
        R(c, x + 5, y + 3, 6, 1, 'rgba(255,255,255,.35)');
      }
      return;
    }
    if (kind === 'snow') {
      R(c, x, y, TILE, TILE, theme.snow || '#eef4f2');
      for (let i = 0; i < 5; i++) {
        const hx = hash(tx, ty, i + 60), hy = hash(ty, tx, i + 61);
        R(c, x + 1 + hx * 13, y + 1 + hy * 13, 1, 1, hx > 0.6 ? '#ffffff' : '#cfdde8');
      }
      return;
    }
    if (kind === 'ground' && theme.parquet) {
      const plank = 6;
      const tones = ['#c78c54', '#bf824a', '#cf955c', '#b97c46'];
      for (let py = 0; py < TILE; py += plank) {
        const gy = y + py;
        const row = Math.floor(gy / plank);
        const base = tones[Math.floor(hash(row, 3, 9) * 4)];
        R(c, x, gy, TILE, plank, base);
        R(c, x, gy, TILE, 1, 'rgba(96,56,26,.2)');
        R(c, x, gy + 1, TILE, 1, 'rgba(255,224,180,.08)');
        // прожилки дерева
        const gx = hash(row, tx, 1) * (TILE - 8);
        R(c, x + gx, gy + 2, 5 + hash(row, tx, 4) * 4, 1, 'rgba(96,56,26,.1)');
        if (hash(row, tx, 9) > 0.9) R(c, x + 4 + hash(row, tx, 8) * 8, gy + 3, 2, 1, 'rgba(80,44,20,.3)');
        // вертикальный стык досок
        const phase = (row * 23) % 96;
        const jx = (x + 96 - phase) % 96;
        if (jx < TILE) R(c, x + jx, gy, 1, plank, 'rgba(88,50,24,.26)');
      }
      return;
    }
    // grass / earth
    R(c, x, y, TILE, TILE, theme.ground);
    for (let i = 0; i < 6; i++) {
      const hx = hash(tx, ty, i + 1), hy = hash(ty, tx, i + 7);
      R(c, x + 1 + hx * 13, y + 1 + hy * 13, 1, 1, hx > 0.45 ? theme.ground2 : theme.ground3);
    }
    if (hash(tx, ty, 5) > 0.72) {
      const gx = x + 3 + hash(tx, ty, 6) * 9;
      const gy = y + 4 + hash(tx, ty, 7) * 8;
      R(c, gx, gy, 1, 2, theme.ground2);
      R(c, gx + 1, gy + 1, 1, 1, theme.ground3);
    }
    if (ch === 'f') {
      // деревянный забор
      R(c, x, y + 8, TILE, 1, '#8a6a48');
      R(c, x, y + 12, TILE, 1, '#8a6a48');
      R(c, x + 2, y + 4, 2, 11, '#b08a5a');
      R(c, x + 11, y + 4, 2, 11, '#b08a5a');
      R(c, x + 2, y + 4, 2, 1, '#d1a978');
      R(c, x + 11, y + 4, 2, 1, '#d1a978');
    }
    if (ch === 'g') {
      for (let i = 0; i < 5; i++) {
        const fx = x + 3 + hash(tx, ty, i + 30) * 10;
        const fy = y + 4 + hash(ty, tx, i + 31) * 8;
        P(c, fx, fy, i % 2 ? '#f3d79e' : '#d96156');
        P(c, fx + 1, fy + 1, '#3f6b39');
      }
    }
  }

  function paintParquet2x(c, px, py, det) {
    const plank = Math.max(4, Math.round(TILE * det / 4));
    for (let i = 0; i < TILE * det; i += plank) {
      const gy = py + i;
      const row = Math.floor(gy / plank);
      const tones = ['#94613c', '#8a5834', '#9d6a42', '#815030'];
      const base = tones[Math.floor(hash(row, 3, 9) * 4)];
      R(c, px, gy, TILE * det, plank, base);
      R(c, px, gy, TILE * det, 1, 'rgba(96,56,26,.28)');
      R(c, px, gy + 1, TILE * det, 1, 'rgba(255,224,180,.1)');
      for (let g = 0; g < 3; g++) {
        const gx = px + hash(row, g, 2) * (TILE * det - 10);
        R(c, gx, gy + 2 + Math.floor(hash(g, row, 4) * (plank - 4)), 4 + hash(row, g, 5) * 6, 1, 'rgba(96,56,26,.13)');
      }
      const phase = (row * 37) % (120 * det);
      const jx = (px + 120 * det - phase) % (120 * det);
      if (jx < TILE * det) R(c, px + jx, gy, 1, plank, 'rgba(88,50,24,.32)');
    }
  }

  function paintWall2x(c, px, py, det, theme) {
    const tex = theme.parquet ? groundTextures.wallpaper : null;
    const S = TILE * det;
    if (tex) {
      c.drawImage(tex, (px / det) % tex.width, (py / det) % tex.height, S / det, S / det, px, py, S, S);
    } else {
      const wall = (theme && theme.wall) || '#e6d3ac';
      R(c, px, py, S, S, wall);
      R(c, px, py, S, 1, shade(wall, 0.1));
      for (let i = 0; i < 6; i++) R(c, px + 2 + i * 5, py + 2, 1, S - 12, shade(wall, -0.05));
      for (let i = 0; i < 2; i++) {
        P(c, px + 6 + i * 12, py + 8, shade(wall, -0.09));
        P(c, px + 7 + i * 12, py + 9, shade(wall, -0.09));
      }
    }
    R(c, px, py + S * 0.72, S, S * 0.28, shade((theme && theme.wall) || '#e6d3ac', -0.24));
    R(c, px, py + S * 0.72, S, 1, 'rgba(255,246,224,.35)');
    R(c, px, py + S - 1, S, 1, 'rgba(92,62,36,.45)');
  }

  function paintTile2x(c, ch, px, py, det, theme) {
    const S = TILE * det;
    let kind = baseChar(ch);
    if (ch === 'b' || ch === 'l' || ch === 'x') kind = 'path';
    if (kind === 'wallpaper' || kind === 'wall') { paintWall2x(c, px, py, det, theme); return; }
    if (kind === 'ground' && theme.parquet) { paintParquet2x(c, px, py, det); return; }
    const col = {
      ground: theme.ground, path: theme.path, road: theme.road || '#3b3f45',
      water: theme.water, snow: theme.snow || '#eef4f2', bridge: '#8a6242'
    }[kind] || theme.ground;
    R(c, px, py, S, S, col);
    if (kind === 'ground') {
      for (let i = 0; i < 16; i++) {
        const hx = hash(px + i, py, i + 1), hy = hash(py + i, px, i + 7);
        R(c, px + hx * (S - 2), py + hy * (S - 3), 1, 1 + Math.floor(hx * 2), shade(col, hx > 0.5 ? 0.08 : -0.06));
      }
      if (hash(px, py, 5) > 0.7) R(c, px + hash(px, py, 6) * (S - 4), py + hash(py, px, 7) * (S - 4), 2, 1, shade(col, -0.1));
    } else if (kind === 'path') {
      R(c, px, py, S, 1, shade(col, -0.1));
      R(c, px, py, 1, S, shade(col, -0.1));
      R(c, px + S / 2, py, 1, S, shade(col, -0.06));
      R(c, px, py + S / 2, S, 1, shade(col, -0.06));
      for (let i = 0; i < 8; i++) {
        const hx = hash(px + i, py, i + 11), hy = hash(py + i, px, i + 13);
        P(c, px + hx * (S - 1), py + hy * (S - 1), shade(col, hx > 0.5 ? 0.07 : -0.05));
      }
    } else if (kind === 'road') {
      for (let i = 0; i < 20; i++) {
        const hx = hash(px + i, py, i + 21), hy = hash(py + i, px, i + 23);
        P(c, px + hx * (S - 1), py + hy * (S - 1), shade(col, hx > 0.5 ? 0.06 : -0.06));
      }
      if (ch === 'v' && py % (S * 2) === 0) R(c, px + S / 2 - 1, py + 3, 2, S - 6, 'rgba(232,215,160,.6)');
      if (ch === 'h' && px % (S * 2) === 0) R(c, px + 3, py + S / 2 - 1, S - 6, 2, 'rgba(232,215,160,.6)');
      if (ch === 'R') for (let i = 0; i < 6; i++) R(c, px + 3 + i * 5, py + 4, 3, S - 8, 'rgba(244,234,214,.6)');
    } else if (kind === 'water') {
      R(c, px, py + S - 4, S, 4, shade(col, -0.12));
      for (let i = 0; i < 6; i++) {
        const hx = hash(px + i, py, i + 31), hy = hash(py + i, px, i + 37);
        R(c, px + hx * (S - 8), py + hy * (S - 3), 4 + hx * 4, 1, shade(col, 0.18));
      }
    } else if (kind === 'bridge') {
      for (let i = 0; i < S; i += 4) R(c, px, py + i, S, 1, i % 8 ? '#755136' : '#9a7250');
      R(c, px, py, 1, S, '#5e4128');
      R(c, px + S - 1, py, 1, S, '#5e4128');
    } else if (kind === 'snow') {
      for (let i = 0; i < 10; i++) {
        const hx = hash(px + i, py, i + 41), hy = hash(py + i, px, i + 43);
        P(c, px + hx * (S - 1), py + hy * (S - 1), hx > 0.5 ? '#ffffff' : '#cfdde8');
      }
    }
  }

  function paintFloor2x(c, px, py, det, theme) {
    if (theme.parquet) { paintParquet2x(c, px, py, det); return; }
    const S = TILE * det;
    const base = (theme && theme.ground) || '#b08050';
    R(c, px, py, S, S, base);
    // мелкая плитка/текстура
    for (let i = 0; i < 10; i++) {
      const hx = hash(px + i, py, i + 3), hy = hash(py + i, px, i + 7);
      R(c, px + hx * (S - 3), py + hy * (S - 3), 2, 1, shade(base, hx > 0.5 ? 0.06 : -0.05));
    }
    R(c, px, py, S, 1, shade(base, -0.08));
    R(c, px, py, 1, S, shade(base, -0.08));
  }

  function buildGround(city) {
    const mw = city.map[0].length, mh = city.map.length;
    let simple = true;
    for (let y = 0; y < mh && simple; y++) {
      for (let x = 0; x < mw; x++) {
        const ch = city.map[y][x];
        if (ch !== '.' && ch !== 'w') { simple = false; break; }
      }
    }
    const det = ((!city.outdoor && simple) || (city.outdoor && mw * mh <= 12000)) ? 2 : 1;
    const cv = document.createElement('canvas');
    cv.width = mw * TILE * det;
    cv.height = mh * TILE * det;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        const ch = city.map[y][x];
        if (det > 1) {
          paintTile2x(c, ch, x * TILE * det, y * TILE * det, det, city.theme);
        } else {
          paintGroundTile(c, ch, x, y, city.theme);
        }
      }
    }
    cv._det = det;
    if (city.theme && city.theme.parquet) {
      const g = c.createLinearGradient(0, 0, cv.width * 0.85, cv.height);
      g.addColorStop(0, 'rgba(255,232,180,.16)');
      g.addColorStop(0.45, 'rgba(255,232,180,.05)');
      g.addColorStop(1, 'rgba(60,30,10,.06)');
      c.fillStyle = g;
      c.fillRect(0, 0, cv.width, cv.height);
      // солнечные лучи из окна
      const w = cv.width, h = cv.height;
      c.save();
      c.globalAlpha = 0.055;
      c.fillStyle = '#ffe9bd';
      const beams = [[0.13, 0.2], [0.26, 0.28], [0.39, 0.16]];
      for (const [sx, sw] of beams) {
        c.beginPath();
        c.moveTo(w * sx, TILE);
        c.lineTo(w * (sx + sw), TILE);
        c.lineTo(w * (sx + sw) + w * 0.5, h);
        c.lineTo(w * sx + w * 0.5, h);
        c.closePath();
        c.fill();
      }
      c.restore();
    }
    return cv;
  }

  /* --------------------------- map entities --------------------------- */
  function mapEntities(city) {
    const out = [];
    for (let y = 0; y < city.map.length; y++) {
      for (let x = 0; x < city.map[y].length; x++) {
        const ch = city.map[y][x];
        if ('tpPlbx m'.indexOf(ch) === -1) continue;
        out.push({ type: ch === ' ' ? 'rock' : ch, x, y, seed: hash(x, y, 3) });
      }
    }
    return out;
  }

  function drawTree(c, px, py, theme, seed, time) {
    const sway = Math.round(Math.sin(time * 1.3 + seed * 9) * 1.2);
    ellipsePx(c, px + 8, py + 14, 6, 2, 'rgba(0,0,0,.22)');
    R(c, px + 7, py + 8, 3, 7, '#5b4128');
    R(c, px + 7, py + 8, 1, 7, '#6f5135');
    const cx = px + 8 + sway, cy = py + 8;
    const col = theme.foliage;
    ellipsePx(c, cx, cy - 3, 7, 6, shade(col, -0.18));
    ellipsePx(c, cx - 2, cy - 6, 5, 4, col);
    ellipsePx(c, cx + 3, cy - 5, 4, 4, shade(col, 0.06));
    R(c, cx - 4, cy - 8, 3, 2, shade(col, 0.16));
    for (let i = 0; i < 4; i++) P(c, cx - 5 + i * 3, cy - 2 + (i % 2), shade(col, -0.1));
  }

  function drawPine(c, px, py, theme, seed, time) {
    const sway = Math.round(Math.sin(time * 1.1 + seed * 7) * 0.8);
    ellipsePx(c, px + 8, py + 14, 5, 2, 'rgba(0,0,0,.22)');
    R(c, px + 7, py + 10, 2, 5, '#4a3524');
    const col = mix(theme.foliage, '#1d3a2a', 0.35);
    const cx = px + 8 + sway;
    R(c, cx - 5, py + 9, 10, 2, col);
    R(c, cx - 4, py + 6, 8, 3, shade(col, 0.06));
    R(c, cx - 3, py + 3, 6, 4, shade(col, 0.1));
    R(c, cx - 2, py + 1, 4, 3, shade(col, 0.14));
    R(c, cx - 1, py, 2, 2, shade(col, 0.2));
    P(c, cx, py + 8, '#d9e4ea');
  }

  function drawPalm(c, px, py, theme, seed, time) {
    const sway = Math.sin(time * 1.4 + seed * 8) * 1.5;
    ellipsePx(c, px + 8, py + 14, 5, 2, 'rgba(0,0,0,.22)');
    R(c, px + 7, py + 4, 3, 10, '#8a6840');
    R(c, px + 7, py + 4, 1, 10, '#a07c50');
    for (let i = 0; i < 3; i++) R(c, px + 6, py + 6 + i * 3, 5, 1, '#6f5130');
    const cx = px + 8 + sway, cy = py + 4;
    const col = theme.foliage;
    R(c, cx - 7, cy - 1, 7, 2, shade(col, -0.08));
    R(c, cx + 1, cy - 1, 7, 2, shade(col, -0.08));
    R(c, cx - 5, cy - 4, 4, 3, shade(col, 0.1));
    R(c, cx + 2, cy - 4, 4, 3, shade(col, 0.1));
    R(c, cx - 2, cy - 5, 4, 2, shade(col, 0.16));
    P(c, cx, cy + 1, '#8a5a34');
    P(c, cx - 1, cy + 2, '#8a5a34');
  }

  function drawLamp(c, px, py, theme) {
    ellipsePx(c, px + 8, py + 14, 4, 2, 'rgba(0,0,0,.25)');
    R(c, px + 7, py + 2, 2, 12, '#333b44');
    R(c, px + 7, py + 13, 4, 1, '#333b44');
    R(c, px + 5, py + 1, 6, 1, '#333b44');
    // glow
    c.globalAlpha = 0.14;
    ellipsePx(c, px + 8, py + 4, 7, 6, '#ffe2a0');
    c.globalAlpha = 1;
    R(c, px + 6, py + 0, 4, 5, '#2a2017');
    R(c, px + 7, py + 1, 2, 3, '#ffd98a');
    R(c, px + 7, py - 1, 2, 1, '#333b44');
  }

  function drawBench(c, px, py) {
    ellipsePx(c, px + 8, py + 14, 6, 2, 'rgba(0,0,0,.22)');
    R(c, px + 2, py + 3, 12, 2, '#b08a5a');
    R(c, px + 2, py + 6, 12, 2, '#9a7548');
    R(c, px + 3, py + 8, 2, 4, '#4a3524');
    R(c, px + 11, py + 8, 2, 4, '#4a3524');
    R(c, px + 2, py + 2, 12, 1, '#d1a978');
  }
  function drawMetroPlatform(c, px, py, w, h) {
    const W = w * 16, H = h * 16;
    R(c, px, py, W, H, '#4a525c');
    for (let x = 0; x < W; x += 16) R(c, px + x, py, 1, H, 'rgba(0,0,0,.18)');
    R(c, px, py, W, 2, '#68717c');
    R(c, px, py + H - 3, W, 3, '#2a3036');
    for (let x = 0; x < W; x += 12) R(c, px + x, py + H - 7, 6, 2, '#d8c24e');
    R(c, px, py + H - 10, W, 1, 'rgba(0,0,0,.25)');
  }
  function drawMetroTrain(c, px, py, w, h, time) {
    const W = w * 16;
    c.globalAlpha = 0.25;
    ellipsePx(c, px + W / 2, py + 48, W / 2, 5, '#000');
    c.globalAlpha = 1;
    R(c, px, py + 8, W, 40, '#2f6a8a');
    R(c, px, py + 8, W, 2, '#5aa8c8');
    R(c, px, py + 46, W, 2, '#1a3a4a');
    R(c, px, py + 30, W, 3, '#1f4a63');
    const open = (time % 9) < 2.2;
    for (let x = 18; x < W - 20; x += 34) {
      R(c, px + x, py + 14, 24, 14, '#9fd8f0');
      R(c, px + x + 2, py + 16, 20, 8, '#dff2ff');
      R(c, px + x + 2, py + 16, 20, 2, 'rgba(255,255,255,.6)');
    }
    for (let x = 6; x < W - 20; x += 96) {
      R(c, px + x, py + 20, 16, 26, open ? '#10242e' : '#3d86ad');
      R(c, px + x + 1, py + 21, 14, 24, open ? '#08141a' : '#5aa8c8');
      R(c, px + x + 7, py + 27, 2, 10, '#c8d8e0');
    }
    c.font = '700 6px "Golos Text", sans-serif';
    c.fillStyle = '#dff2ff';
    c.textAlign = 'center';
    c.fillText('UFA METRO', px + W / 2, py + 5);
    c.textAlign = 'left';
    R(c, px + W - 10, py + 24, 4, 4, '#ffe08a');
  }
  function drawMetroSign(c, px, py, w, h) {
    const W = w * 16;
    R(c, px + 2, py + 2, W - 4, 12, '#1f4a63');
    R(c, px + 2, py + 2, W - 4, 1, '#5ad8ff');
    c.font = '700 8px "Golos Text", sans-serif';
    c.fillStyle = '#dff6ff';
    c.textAlign = 'center';
    c.fillText(window.UFA_I18N && UFA_I18N.lang === 'en' ? 'METRO' : 'МЕТРО', px + W / 2, py + 11);
    c.textAlign = 'left';
  }
  function drawMetroGate(c, px, py, w, h) {
    for (let i = 0; i < w; i++) {
      const gx = px + i * 16;
      R(c, gx + 2, py + 2, 3, 14, '#8a939c');
      R(c, gx + 11, py + 2, 3, 14, '#8a939c');
      R(c, gx + 5, py + 5, 6, 8, 'rgba(159,216,255,.35)');
      R(c, gx + 6, py + 6, 4, 1, '#9fe0a8');
    }
    R(c, px + 2, py, w * 16 - 4, 2, '#c8d0d8');
  }

  function drawCrate(c, px, py) {
    R(c, px + 2, py + 4, 12, 10, '#8a6242');
    R(c, px + 2, py + 4, 12, 1, '#b08a5a');
    R(c, px + 2, py + 13, 12, 1, '#5e4128');
    R(c, px + 2, py + 4, 1, 10, '#5e4128');
    R(c, px + 13, py + 4, 1, 10, '#5e4128');
    R(c, px + 4, py + 6, 8, 1, '#b08a5a');
    R(c, px + 7, py + 6, 2, 8, '#755136');
    R(c, px + 2, py + 8, 12, 1, '#755136');
  }

  function drawRock(c, px, py, theme) {
    ellipsePx(c, px + 8, py + 14, 6, 2, 'rgba(0,0,0,.2)');
    R(c, px + 3, py + 8, 10, 6, '#8b8b86');
    R(c, px + 4, py + 6, 8, 3, '#a0a09a');
    R(c, px + 5, py + 5, 6, 2, '#b3b3ad');
    R(c, px + 3, py + 12, 10, 2, '#6f6f6b');
    P(c, px + 6, py + 8, '#c4c4bd');
    P(c, px + 10, py + 7, '#77776f');
  }

  function drawEntity(c, e, theme, time) {
    const px = e.x * TILE, py = e.y * TILE;
    switch (e.type) {
      case 't': drawTree(c, px, py, theme, e.seed, time); break;
      case 'p': drawPine(c, px, py, theme, e.seed, time); break;
      case 'P': drawPalm(c, px, py, theme, e.seed, time); break;
      case 'l': drawLamp(c, px, py, theme); break;
      case 'b': drawBench(c, px, py); break;
      case 'x': drawCrate(c, px, py); break;
      case 'm': drawRock(c, px, py, theme); break;
    }
  }

  /* ------------------------------ people ------------------------------ */
  function drawInk(c, dir, bob, kind, ink) {
    const spots = (dir === 'left' || dir === 'right')
      ? [[dir === 'left' ? 3 : -7, -13]]
      : [[-8, -12], [6, -12]];
    for (const s of spots) {
      const ox = s[0], oy = s[1] + bob;
      switch (kind) {
        case 'star':
          R(c, ox + 1, oy - 1, 1, 4, ink);
          R(c, ox, oy + 1, 3, 1, ink);
          break;
        case 'spider':
          R(c, ox + 1, oy, 1, 2, ink);
          R(c, ox, oy, 1, 1, ink);
          R(c, ox + 2, oy, 1, 1, ink);
          R(c, ox, oy + 2, 1, 1, ink);
          R(c, ox + 2, oy + 2, 1, 1, ink);
          break;
        case 'snake':
          R(c, ox, oy, 1, 1, ink);
          R(c, ox + 1, oy + 1, 1, 1, ink);
          R(c, ox, oy + 2, 1, 1, ink);
          R(c, ox + 1, oy + 3, 1, 1, ink);
          break;
        case 'bars':
          R(c, ox, oy, 1, 3, ink);
          R(c, ox + 2, oy, 1, 3, ink);
          break;
        case 'cross':
          R(c, ox + 1, oy - 1, 1, 4, ink);
          R(c, ox, oy, 3, 1, ink);
          break;
        case 'dots':
          P(c, ox, oy, ink);
          P(c, ox + 2, oy, ink);
          P(c, ox + 1, oy + 1, ink);
          P(c, ox, oy + 2, ink);
          P(c, ox + 2, oy + 2, ink);
          break;
        case 'skull':
          R(c, ox, oy, 3, 2, ink);
          R(c, ox + 1, oy + 2, 1, 1, ink);
          break;
        default:
          break;
      }
    }
  }

  /* ------------------ герои-спрайты (64x64, 4 направления) ------------------ */
  const heroSheets = {};
  const heroCache = {};
  /* мебель и предметы интерьера, нарисованные в PixelLab (PNG на 2x) */
  const propSprites = {};
  const propSpriteLift = { plant: 32, pendant: 16 };
  /* у AI-ковра внутри бывают прозрачные дыры — заливаем их цветом ворса */
  function sealHoles(img) {
    const cv = document.createElement('canvas');
    cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const cx = cv.getContext('2d');
    cx.imageSmoothingEnabled = false;
    cx.drawImage(img, 0, 0);
    const id = cx.getImageData(0, 0, cv.width, cv.height);
    const d = id.data, W = cv.width, H = cv.height;
    let fr = 239, fg = 232, fb = 214;
    const cIdx = ((H >> 1) * W + (W >> 1)) * 4;
    if (d[cIdx + 3] > 200) { fr = d[cIdx]; fg = d[cIdx + 1]; fb = d[cIdx + 2]; }
    const outside = new Uint8Array(W * H);
    const stack = [];
    const push = (x, y) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const i = y * W + x;
      if (outside[i] || d[i * 4 + 3] > 120) return;
      outside[i] = 1; stack.push(i);
    };
    for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
    for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
    while (stack.length) {
      const i = stack.pop(); const x = i % W, y = (i - x) / W;
      push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
    }
    for (let i = 0; i < W * H; i++) {
      if (d[i * 4 + 3] <= 120 && !outside[i]) {
        d[i * 4] = fr; d[i * 4 + 1] = fg; d[i * 4 + 2] = fb; d[i * 4 + 3] = 255;
      }
    }
    cx.putImageData(id, 0, 0);
    return cv;
  }
  function setPropSprite(name, img) {
    if (!img) return;
    propSprites[name] = name === 'rug' ? sealHoles(img) : img;
  }
  function setHeroSheet(name, img) {
    heroSheets[name] = img;
    for (const k in heroCache) delete heroCache[k];
  }
  function heroSheetFor(look, name) {
    const src = heroSheets[name];
    if (!src) return null;
    if (name !== 'alice') return src;
    const key = name + '|' + (look.coat || '') + '|' + (look.pants || '');
    if (heroCache[key]) return heroCache[key];
    const cv = document.createElement('canvas');
    cv.width = src.width; cv.height = src.height;
    const cx = cv.getContext('2d');
    cx.imageSmoothingEnabled = false;
    cx.drawImage(src, 0, 0);
    const img = cx.getImageData(0, 0, cv.width, cv.height);
    const d = img.data;
    const coat = look.coat || '#f3e6c5';
    const pants = look.pants || '#232733';
    const map = {};
    const add = (hex, to) => { const c2 = hex2rgb(hex); map[(c2[0] << 16) | (c2[1] << 8) | c2[2]] = hex2rgb(to); };
    add('#f3e6c5', coat);
    add('#f9f5e0', shade(coat, 0.18));
    add('#c1a58e', shade(coat, -0.22));
    add('#dcc6a9', shade(coat, -0.12));
    add('#ccb198', shade(coat, -0.3));
    add('#ba9c84', shade(coat, -0.2));
    add('#14141d', pants);
    add('#272c32', shade(pants, 0.22));
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const t = map[(d[i] << 16) | (d[i + 1] << 8) | d[i + 2]];
      if (t) { d[i] = t[0]; d[i + 1] = t[1]; d[i + 2] = t[2]; }
    }
    cx.putImageData(img, 0, 0);
    heroCache[key] = cv;
    return cv;
  }
  const heroStates = {};
  const heroDebug = { phase: 0, col: 0, moving: false, moved: 0 };
  function drawHeroSprite(c, px, py, look, dir, frame, name) {
    const sheet = heroSheetFor(look, name);
    if (!sheet) return;
    const key = ((c.canvas && c.canvas.id) || 'canvas') + '|' + name;
    const st = heroStates[key] || (heroStates[key] = { prevX: null, prevY: null, phase: 0, idle: 0, lastT: 0 });
    const ix = px, iy = py;
    const moved = st.prevX !== null ? Math.hypot(ix - st.prevX, iy - st.prevY) : 0;
    /* лист: 4 ряда направлений, клетки квадратные; колонка 0 — стойка, дальше кадры ходьбы */
    const CH = Math.max(1, Math.floor(sheet.height / 4));
    const CW = CH;
    const walkFrames = Math.max(1, Math.round(sheet.width / CW) - 1);
    if (moved > 0.02 && moved < 40) {
      st.idle = 0;
      let step = Math.min(1.5, moved / 16);
      /* Роберт-НПС ходит медленно (0.75 тайла/с), поэтому шаг по пройденному
         пути почти не двигал кадры. Даём ему минимальные ~5 кадров/с. */
      if (name === 'robert') {
        const now = performance.now();
        const dt = st.lastT ? Math.min(0.1, Math.max(0, (now - st.lastT) / 1000)) : 0;
        st.lastT = now;
        step = Math.max(step, Math.min(0.2, dt * 5));
      }
      st.phase = (st.phase + step) % walkFrames;
    } else {
      st.lastT = 0;
      st.idle++;
      if (st.idle > 3) st.phase = 0;
    }
    const moving = st.idle < 3;
    st.prevX = ix; st.prevY = iy;
    const row = dir === 'right' ? 1 : dir === 'up' ? 2 : dir === 'left' ? 3 : 0;
    const col = moving ? 1 + Math.floor(st.phase) : 0;
    heroDebug.phase = st.phase; heroDebug.col = col; heroDebug.moving = moving; heroDebug.moved = moved;
    const DW = Math.round(CW / 2);
    const DH = Math.round(CH / 2);
    const dx = Math.round(px) - DW / 2;
    const dy = Math.round(py) - (DH - 1);
    c.save();
    c.fillStyle = 'rgba(0,0,0,.25)';
    c.beginPath();
    c.ellipse(Math.round(px), Math.round(py) - 1, Math.max(9, Math.round(DW * 0.14)), Math.max(3, Math.round(DW * 0.045)), 0, 0, Math.PI * 2);
    c.fill();
    c.imageSmoothingEnabled = false;
    c.drawImage(sheet, col * CW, row * CH, CW, CH, dx, dy, DW, DH);
    c.restore();
  }

  function drawPerson(c, px, py, look, dir, frame, scale, opts) {
    opts = opts || {};
    const hs = look && look.hero && heroSheets[look.hero];
    if (hs && hs.complete && hs.naturalWidth) {
      drawHeroSprite(c, px, py, look, dir, frame, look.hero);
      return;
    }
    const s = scale || 1;
    c.save();
    c.translate(Math.round(px), Math.round(py));
    c.scale(s, s);
    const punch = Math.max(0, Math.min(1, opts.punch || 0));
    const punchK = punch > 0 ? Math.sin(punch * Math.PI) : 0;
    if (punchK > 0) {
      const lx = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
      const ly = dir === 'down' ? 0.6 : dir === 'up' ? -0.6 : 0;
      c.translate(lx * punchK * 2, ly * punchK * 2);
    }

    const L = look;
    const coat = L.coat || '#3d6c99';
    const coatDark = shade(coat, -0.22);
    const skin = L.skin || '#eec39a';
    const pants = L.pants || '#2f3d4d';
    const boot = L.boot || '#241c17';
    const hat = L.hat || '#f4ead6';
    const step = frame === 1 ? 1 : 0;
    const bob = frame === 1 ? -1 : 0;
    const build = L.build || 'normal';
    const slimB = build === 'slim';
    const wideB = build === 'stocky' ? 1 : build === 'hulk' ? 2 : 0;
    const sleeve = L.sleeveless ? 'none' : L.rolled ? 'rolled' : 'long';
    const ink = L.tattooColor || '#2e3a44';

    /* shadow */
    ellipsePx(c, 0, -1, 7, 2, 'rgba(0,0,0,.28)');

    /* backpack (behind) */
    if (L.backpack && dir === 'up') {
      R(c, -4, -16, 8, 10, '#8a6242');
      R(c, -4, -16, 8, 2, '#a07c50');
      R(c, -3, -13, 6, 1, '#6f5130');
      R(c, -1, -10, 2, 3, '#e8b45a');
    }

    /* legs */
    if (L.towel) {
      R(c, -4, -6 + step, 3, 5 - step, skin);
      R(c, 1, -6 + (1 - step), 3, 5 - (1 - step), skin);
      R(c, -4, -2 + step, 3, 2, '#d8d8d8');
      R(c, 1, -2 + (1 - step), 3, 2, '#d8d8d8');
    } else if (L.lingerie) {
      const stocking = L.bareLegs ? skin : (L.stockings || '#1a1a22');
      R(c, -4, -6 + step, 3, 2, skin);
      R(c, 1, -6 + (1 - step), 3, 2, skin);
      R(c, -4, -4 + step, 3, 3, stocking);
      R(c, 1, -4 + (1 - step), 3, 3, stocking);
      if (!L.bareLegs) {
        R(c, -4, -4 + step, 3, 1, shade(stocking, 0.35));
        R(c, 1, -4 + (1 - step), 3, 1, shade(stocking, 0.35));
        P(c, -4, -4 + step, '#f4d8e8');
        P(c, -2, -4 + step, '#f4d8e8');
        P(c, 1, -4 + (1 - step), '#f4d8e8');
        P(c, 3, -4 + (1 - step), '#f4d8e8');
      }
      R(c, -4, -2 + step, 3, 2, boot);
      R(c, 1, -2 + (1 - step), 3, 2, boot);
      R(c, -4, -1 + step, 1, 1, shade(boot, -0.3));
      R(c, 4, -1 + (1 - step), 1, 1, shade(boot, -0.3));
    } else if (slimB) {
      R(c, -3, -6 + step, 2, 5 - step, pants);
      R(c, 1, -6 + (1 - step), 2, 5 - (1 - step), pants);
      R(c, -3, -2 + step, 2, 2, boot);
      R(c, 1, -2 + (1 - step), 2, 2, boot);
    } else if (wideB) {
      R(c, -5, -6 + step, 4, 5 - step, pants);
      R(c, 1, -6 + (1 - step), 4, 5 - (1 - step), pants);
      R(c, -5, -2 + step, 4, 2, boot);
      R(c, 1, -2 + (1 - step), 4, 2, boot);
    } else {
      R(c, -4, -6 + step, 3, 5 - step, pants);
      R(c, 1, -6 + (1 - step), 3, 5 - (1 - step), pants);
      R(c, -4, -2 + step, 3, 2, boot);
      R(c, 1, -2 + (1 - step), 3, 2, boot);
    }

    /* coat */
    const cw = wideB ? 12 + wideB * 2 : slimB ? 10 : 12;
    const cx = -Math.round(cw / 2);
    R(c, cx, -17 + bob, cw, 12, coat);
    R(c, cx, -17 + bob, 2, 12, coatDark);
    R(c, cx + cw - 2, -17 + bob, 2, 12, coatDark);
    R(c, cx, -17 + bob, cw, 1, shade(coat, 0.12));
    if (wideB) {
      R(c, cx - 1, -17 + bob, 1, 12, coatDark);
      R(c, cx + cw, -17 + bob, 1, 12, coatDark);
      R(c, cx - 1, -17 + bob, 3, 2, shade(coat, 0.02));
      R(c, cx + cw - 2, -17 + bob, 3, 2, shade(coat, 0.02));
    }
    /* belt */
    R(c, cx, -9 + bob, cw, 2, L.belt || '#3a2a20');
    R(c, -1, -9 + bob, 2, 2, '#e8b45a');
    /* живот */
    if (L.pregnant) {
      const bx = dir === 'left' ? cx - 2 : cx + cw - 3;
      const bump = dir === 'up' ? 0 : 3;
      if (bump) {
        R(c, bx, -13 + bob, 4, 8, coat);
        R(c, bx, -13 + bob, 4, 1, shade(coat, 0.14));
        R(c, dir === 'left' ? bx : bx + 3, -11 + bob, 1, 5, coatDark);
        R(c, bx - (dir === 'left' ? 1 : 0), -8 + bob, 5, 3, shade(coat, 0.04));
      }
    }
    /* buttons */
    if (dir !== 'up') {
      P(c, 0, -14 + bob, '#e8b45a');
      P(c, 0, -12 + bob, '#e8b45a');
    }
    if (L.apron) {
      R(c, -4, -16 + bob, 8, 10, '#f4efe2');
      R(c, -4, -16 + bob, 8, 1, '#fff8ea');
      R(c, -1, -17 + bob, 2, 4, '#f4efe2');
      R(c, -4, -7 + bob, 8, 1, '#d9cfba');
      R(c, -4, -12 + bob, 8, 1, '#e6ddc9');
      R(c, 3, -16 + bob, 1, 9, '#d9cfba');
    }
    if (L.number) {
      R(c, 2, -15 + bob, 4, 5, '#e8e2d2');
      R(c, 3, -14 + bob, 2, 1, '#3a3a3a');
      R(c, 3, -12 + bob, 2, 1, '#3a3a3a');
      R(c, 4, -14 + bob, 1, 3, '#3a3a3a');
    }
    if (L.backpack && dir !== 'up') {
      R(c, -4, -17 + bob, 1, 8, '#755136');
      R(c, 2, -17 + bob, 1, 8, '#755136');
    }
    if (L.lingerie) {
      const lin = L.lingerieColor || '#c8443b';
      const braH = L.stripLevel >= 3 ? 2 : 3;
      const pantyH = L.stripLevel >= 3 ? 2 : 3;
      R(c, cx, -17 + bob, cw, 12, skin);
      R(c, cx, -17 + bob, 1, 12, shade(skin, -0.14));
      R(c, cx + cw - 1, -17 + bob, 1, 12, shade(skin, -0.14));
      // бюстгальтер
      R(c, cx + 1, -16 + bob, cw - 2, braH, lin);
      R(c, cx + 2, -15 + bob, 2, 1, shade(lin, 0.22));
      R(c, cx + cw - 4, -15 + bob, 2, 1, shade(lin, 0.22));
      R(c, cx + 2, -17 + bob, 1, 2, lin);
      R(c, cx + cw - 3, -17 + bob, 1, 2, lin);
      P(c, cx + 1, -16 + braH + bob - 1, '#f4d8e8');
      P(c, cx + cw - 2, -16 + braH + bob - 1, '#f4d8e8');
      // трусики
      R(c, cx + 1, -9 + bob, cw - 2, pantyH, lin);
      R(c, cx + 2, -9 + bob, cw - 4, 1, shade(lin, 0.18));
      P(c, cx + 2, -9 + pantyH + bob - 1, '#f4d8e8');
      P(c, cx + cw - 3, -9 + pantyH + bob - 1, '#f4d8e8');
      // подвязки
      R(c, cx + 2, -8 + bob, 1, 2, '#2a1a20');
      R(c, cx + cw - 3, -8 + bob, 1, 2, '#2a1a20');
      P(c, 0, -11 + bob, shade(skin, -0.16));
      // чокер
      R(c, -3, -18 + bob, 6, 1, '#1a1a22');
      P(c, 0, -18 + bob, '#f4d8e8');
    }

    /* arms */
    const arm = sleeve === 'none' ? skin : coatDark;
    if (opts.cuffed) {
      R(c, -5, -13 + bob, 10, 2, arm);
      R(c, -6, -11 + bob, 2, 2, skin);
      R(c, 4, -11 + bob, 2, 2, skin);
      R(c, -1, -12 + bob, 4, 1, '#aab4c0');
      R(c, -1, -12 + bob, 1, 1, '#5a6674');
      R(c, 2, -12 + bob, 1, 1, '#5a6674');
    } else if (punchK > 0 && dir === 'right') {
      R(c, -8, -16 + bob, 2, 9, arm);
      if (sleeve === 'none') R(c, -8, -16 + bob, 1, 9, shade(skin, -0.12));
      R(c, -8, -8 + bob, 2, 2, skin);
      R(c, 4, -16 + bob, 8, 3, arm);
      R(c, 12, -16 + bob, 4, 3, skin);
      R(c, 15, -17 + bob, 2, 5, shade(skin, 0.12));
      if (sleeve === 'rolled') R(c, -8, -9 + bob, 2, 1, shade(coat, -0.35));
    } else if (punchK > 0 && dir === 'left') {
      R(c, 6, -16 + bob, 2, 9, arm);
      if (sleeve === 'none') R(c, 6, -16 + bob, 1, 9, shade(skin, -0.12));
      R(c, 6, -8 + bob, 2, 2, skin);
      R(c, -12, -16 + bob, 8, 3, arm);
      R(c, -16, -16 + bob, 4, 3, skin);
      R(c, -17, -17 + bob, 2, 5, shade(skin, 0.12));
      if (sleeve === 'rolled') R(c, 6, -9 + bob, 2, 1, shade(coat, -0.35));
    } else if (punchK > 0 && dir === 'down') {
      R(c, -8, -16 + bob, 2, 9, arm);
      R(c, -7, -8 + bob, 2, 2, skin);
      R(c, 2, -14 + bob, 4, 9, arm);
      R(c, 3, -6 + bob, 2, 2, skin);
      R(c, 2, -5 + bob, 4, 4, shade(skin, 0.1));
      if (sleeve === 'rolled') R(c, 2, -10 + bob, 4, 1, shade(coat, -0.35));
    } else if (punchK > 0 && dir === 'up') {
      R(c, 6, -16 + bob, 2, 9, arm);
      R(c, 6, -8 + bob, 2, 2, skin);
      R(c, -1, -33 + bob, 4, 8, arm);
      R(c, -1, -35 + bob, 4, 4, shade(skin, 0.1));
      if (sleeve === 'rolled') R(c, 6, -9 + bob, 2, 1, shade(coat, -0.35));
    } else if (dir === 'left' || dir === 'right') {
      const ax = dir === 'left' ? 3 : -7;
      R(c, ax, -16 + bob, 2, 9, arm);
      if (sleeve === 'none') R(c, ax, -16 + bob, 1, 9, shade(skin, -0.12));
      R(c, ax, -8 + bob, 2, 2, skin);
      if (sleeve === 'rolled') R(c, ax, -9 + bob, 2, 1, shade(coat, -0.35));
    } else {
      R(c, -8, -16 + bob, 2, 9, arm);
      R(c, 6, -16 + bob, 2, 9, arm);
      if (sleeve === 'none') {
        R(c, -8, -16 + bob, 1, 9, shade(skin, -0.12));
        R(c, 7, -16 + bob, 1, 9, shade(skin, -0.12));
      }
      R(c, -8, -8 + bob, 2, 2, skin);
      R(c, 6, -8 + bob, 2, 2, skin);
      if (sleeve === 'rolled') {
        R(c, -8, -9 + bob, 2, 1, shade(coat, -0.35));
        R(c, 6, -9 + bob, 2, 1, shade(coat, -0.35));
      }
    }
    if (L.tattoo) drawInk(c, dir, bob, L.tattoo, ink);

    if (L.towel) {
      R(c, cx, -17 + bob, cw, 12, skin);
      R(c, cx, -17 + bob, 1, 12, shade(skin, -0.14));
      R(c, cx + cw - 1, -17 + bob, 1, 12, shade(skin, -0.14));
      R(c, cx, -17 + bob, cw, 5, '#ececec');
      R(c, cx, -9 + bob, cw, 4, '#ececec');
      R(c, cx, -17 + bob, cw, 1, '#ffffff');
      R(c, cx, -9 + bob, cw, 1, '#ffffff');
      R(c, cx + 1, -12 + bob, 1, 3, '#d0d0d0');
      R(c, cx + cw - 2, -12 + bob, 1, 3, '#d0d0d0');
      P(c, cx + 2, -13 + bob, '#c8c8c8');
      P(c, cx + cw - 3, -6 + bob, '#c8c8c8');
    }
    /* scarf */
    if (!L.lingerie && !L.towel) {
      R(c, -5, -18 + bob, 10, 2, L.scarf || '#d9c9a3');
      if (dir === 'down') R(c, 2, -18 + bob, 2, 4, L.scarf || '#d9c9a3');
      if (dir === 'left') R(c, -6, -18 + bob, 6, 1, L.scarf || '#d9c9a3');
    }

    /* head */
    R(c, -4, -25 + bob, 8, 7, skin);
    R(c, -4, -25 + bob, 8, 1, shade(skin, -0.08));
    P(c, -5, -21 + bob, skin);
    P(c, 5, -21 + bob, skin);
    /* hair under hat */
    if (L.hatType === 'none' || L.hatType === 'cap') {
      if (L.hairStyle === 'bald') {
        if (dir !== 'up') P(c, -1, -25 + bob, shade(skin, 0.16));
      } else if (L.hairStyle === 'mohawk') {
        R(c, -4, -26 + bob, 8, 1, L.hair || '#5a3a26');
        R(c, -1, -31 + bob, 2, 6, L.hair || '#5a3a26');
        R(c, 0, -31 + bob, 1, 6, shade(L.hair || '#5a3a26', 0.18));
        if (dir === 'left' || dir === 'right') { R(c, -1, -28 + bob, 2, 3, L.hair || '#5a3a26'); }
      } else if (L.hairStyle === 'buzz') {
        R(c, -4, -26 + bob, 8, 1, L.hair || '#5a3a26');
        R(c, -5, -25 + bob, 1, 1, L.hair || '#5a3a26');
        R(c, 4, -25 + bob, 1, 1, L.hair || '#5a3a26');
      } else if (L.hairStyle === 'braids') {
        R(c, -4, -26 + bob, 8, 2, L.hair || '#5a3a26');
        R(c, -6, -24 + bob, 2, 7, L.hair || '#5a3a26');
        R(c, 4, -24 + bob, 2, 7, L.hair || '#5a3a26');
        P(c, -6, -18 + bob, '#e8b45a');
        P(c, 5, -18 + bob, '#e8b45a');
      } else {
        R(c, -4, -26 + bob, 8, 2, L.hair || '#5a3a26');
        R(c, -5, -24 + bob, 1, 3, L.hair || '#5a3a26');
        R(c, 4, -24 + bob, 1, 3, L.hair || '#5a3a26');
      }
    }
    if (L.hairStyle === 'long') {
      R(c, -5, -24 + bob, 1, 8, L.hair || '#2a201a');
      R(c, 4, -24 + bob, 1, 8, L.hair || '#2a201a');
      R(c, -6, -20 + bob, 1, 3, L.hair || '#2a201a');
      R(c, 5, -20 + bob, 1, 3, L.hair || '#2a201a');
    } else if (L.hairStyle === 'ponytail') {
      R(c, -5, -24 + bob, 1, 4, L.hair || '#2a201a');
      R(c, 4, -24 + bob, 1, 4, L.hair || '#2a201a');
      if (dir === 'left') R(c, 4, -24 + bob, 2, 8, L.hair || '#2a201a');
      else if (dir === 'right') R(c, -6, -24 + bob, 2, 8, L.hair || '#2a201a');
      else R(c, 4, -23 + bob, 2, 8, L.hair || '#2a201a');
    } else if (L.hairStyle === 'undercut') {
      R(c, -5, -24 + bob, 1, 2, shade(L.hair || '#2a201a', -0.2));
      R(c, 4, -24 + bob, 1, 2, shade(L.hair || '#2a201a', -0.2));
    }

    /* hats */
    switch (L.hatType) {
      case 'ushanka':
        R(c, -5, -28 + bob, 10, 3, hat);
        R(c, -5, -26 + bob, 10, 2, shade(hat, -0.1));
        R(c, -6, -25 + bob, 2, 4, shade(hat, -0.14));
        R(c, 4, -25 + bob, 2, 4, shade(hat, -0.14));
        R(c, -5, -28 + bob, 10, 1, '#f9f4e8');
        if (!L.noStar) R(c, -1, -27 + bob, 2, 2, '#c8443b');
        break;
      case 'cap':
        R(c, -5, -27 + bob, 10, 3, hat);
        R(c, -6, -24 + bob, 12, 1, shade(hat, -0.3));
        R(c, 2, -24 + bob, 4, 2, shade(hat, -0.2));
        break;
      case 'beanie':
        R(c, -5, -28 + bob, 10, 4, hat);
        R(c, -5, -25 + bob, 10, 1, shade(hat, -0.18));
        R(c, -5, -28 + bob, 10, 1, shade(hat, 0.16));
        R(c, -1, -30 + bob, 2, 2, shade(hat, 0.25));
        break;
      case 'towel':
        R(c, -5, -29 + bob, 10, 6, '#ececec');
        R(c, -6, -24 + bob, 12, 2, '#d8d8d8');
        R(c, -5, -29 + bob, 10, 1, '#ffffff');
        R(c, -2, -28 + bob, 4, 1, '#f8f8f8');
        break;
      case 'scarf':
        R(c, -5, -28 + bob, 10, 4, hat);
        R(c, -6, -25 + bob, 2, 5, shade(hat, -0.12));
        R(c, 4, -25 + bob, 2, 5, shade(hat, -0.12));
        R(c, -5, -25 + bob, 10, 1, shade(hat, 0.15));
        R(c, 4, -21 + bob, 3, 2, shade(hat, -0.2));
        break;
      case 'beret':
        R(c, -6, -27 + bob, 12, 3, hat);
        R(c, -2, -29 + bob, 6, 2, hat);
        R(c, -6, -24 + bob, 7, 1, shade(hat, -0.22));
        break;
      case 'hood':
        R(c, -6, -28 + bob, 12, 8, shade(coat, -0.12));
        R(c, -4, -25 + bob, 8, 6, shade(coat, -0.25));
        R(c, -3, -24 + bob, 6, 5, skin);
        break;
      default:
        break;
    }

    /* face */
    const expr = opts.expression || L.expression || 'neutral';
    const eyeCol = '#2a201a';
    const sclera = '#f4efe2';
    const mouthCol = '#6a3a32';
    if (dir === 'down') {
      if (expr === 'hurt' || expr === 'sad') {
        R(c, -4, -22 + bob, 2, 1, eyeCol);
        R(c, 2, -22 + bob, 2, 1, eyeCol);
        if (expr === 'sad') {
          R(c, -4, -24 + bob, 2, 1, L.hair || '#5a3a26');
          R(c, 2, -24 + bob, 2, 1, L.hair || '#5a3a26');
        }
      } else if (expr === 'ko') {
        R(c, -4, -23 + bob, 2, 2, sclera);
        R(c, 2, -23 + bob, 2, 2, sclera);
        R(c, -4, -23 + bob, 1, 1, eyeCol);
        R(c, -3, -22 + bob, 1, 1, eyeCol);
        R(c, 2, -23 + bob, 1, 1, eyeCol);
        R(c, 3, -22 + bob, 1, 1, eyeCol);
      } else if (L.eyes === 'almond') {
        R(c, -4, -22 + bob, 3, 1, eyeCol);
        P(c, -4, -23 + bob, eyeCol);
        R(c, 2, -22 + bob, 3, 1, eyeCol);
        P(c, 4, -23 + bob, eyeCol);
        P(c, -3, -22 + bob, '#f4efe2');
        P(c, 3, -22 + bob, '#f4efe2');
      } else {
        R(c, -4, -23 + bob, 2, 2, sclera);
        R(c, 2, -23 + bob, 2, 2, sclera);
        P(c, -3, -22 + bob, eyeCol);
        P(c, 3, -22 + bob, eyeCol);
      }
      if (L.blush) {
        P(c, -4, -21 + bob, L.blush);
        P(c, 3, -21 + bob, L.blush);
      }
      if (expr === 'angry') {
        R(c, -4, -24 + bob, 3, 1, L.hair || '#2a201a');
        R(c, 1, -24 + bob, 3, 1, L.hair || '#2a201a');
      } else if (expr === 'determined') {
        R(c, -4, -23 + bob, 2, 1, shade(skin, -0.35));
        R(c, 2, -23 + bob, 2, 1, shade(skin, -0.35));
      }
      if (L.beard) {
        R(c, -3, -20 + bob, 6, 2, L.beard);
        R(c, -2, -21 + bob, 4, 1, L.beard);
      }
      if (expr === 'ko') R(c, -1, -20 + bob, 3, 2, '#5a2a2a');
      else if (expr === 'hurt') R(c, -1, -20 + bob, 2, 1, '#5a2a2a');
      else if (expr === 'angry' || expr === 'sad') R(c, -1, -19 + bob, 3, 1, mouthCol);
      else if (expr === 'happy') { R(c, -2, -20 + bob, 1, 1, mouthCol); R(c, -1, -19 + bob, 2, 1, mouthCol); R(c, 1, -20 + bob, 1, 1, mouthCol); }
      if (L.lips && expr !== 'ko' && expr !== 'hurt') {
        R(c, -1, -19 + bob, 2, 1, L.lips);
        P(c, -2, -19 + bob, L.lips);
        P(c, 1, -19 + bob, L.lips);
        P(c, 0, -18 + bob, shade(L.lips, 0.3));
      }
      if (L.glasses) {
        const g = L.glasses === 'white' ? '#eef4fc' : '#2a2a2a';
        const gd = L.glasses === 'white' ? '#9aa8b8' : '#101014';
        R(c, -5, -23 + bob, 5, 1, g);
        R(c, -5, -20 + bob, 5, 1, g);
        R(c, -5, -23 + bob, 1, 4, g);
        R(c, -1, -23 + bob, 1, 4, g);
        R(c, 1, -23 + bob, 5, 1, g);
        R(c, 1, -20 + bob, 5, 1, g);
        R(c, 1, -23 + bob, 1, 4, g);
        R(c, 5, -23 + bob, 1, 4, g);
        R(c, -1, -22 + bob, 3, 1, gd);
        R(c, -6, -22 + bob, 1, 1, gd);
        R(c, 6, -22 + bob, 1, 1, gd);
      }
    } else if (dir === 'left') {
      R(c, -4, -23 + bob, 1, 2, sclera);
      P(c, -4, -22 + bob, eyeCol);
      if (expr === 'angry') R(c, -5, -24 + bob, 3, 1, L.hair || '#2a201a');
      if (expr === 'hurt') { R(c, -5, -22 + bob, 2, 1, eyeCol); }
      if (L.beard) R(c, -4, -20 + bob, 4, 2, L.beard);
      if (expr === 'angry' || expr === 'sad') R(c, -4, -19 + bob, 2, 1, mouthCol);
      if (expr === 'happy') R(c, -4, -19 + bob, 2, 1, mouthCol);
      if (L.glasses) {
        const g = L.glasses === 'white' ? '#eef4fc' : '#2a2a2a';
        const gd = L.glasses === 'white' ? '#9aa8b8' : '#101014';
        R(c, -6, -23 + bob, 4, 1, g);
        R(c, -6, -20 + bob, 4, 1, g);
        R(c, -6, -23 + bob, 1, 4, g);
        R(c, -3, -23 + bob, 1, 4, g);
        R(c, -7, -22 + bob, 1, 1, gd);
      }
    } else if (dir === 'right') {
      R(c, 3, -23 + bob, 1, 2, sclera);
      P(c, 3, -22 + bob, eyeCol);
      if (expr === 'angry') R(c, 2, -24 + bob, 3, 1, L.hair || '#2a201a');
      if (expr === 'hurt') { R(c, 3, -22 + bob, 2, 1, eyeCol); }
      if (L.beard) R(c, 0, -20 + bob, 4, 2, L.beard);
      if (expr === 'angry' || expr === 'sad') R(c, 2, -19 + bob, 2, 1, mouthCol);
      if (expr === 'happy') R(c, 2, -19 + bob, 2, 1, mouthCol);
      if (L.glasses) {
        const g = L.glasses === 'white' ? '#eef4fc' : '#2a2a2a';
        const gd = L.glasses === 'white' ? '#9aa8b8' : '#101014';
        R(c, 2, -23 + bob, 4, 1, g);
        R(c, 2, -20 + bob, 4, 1, g);
        R(c, 2, -23 + bob, 1, 4, g);
        R(c, 5, -23 + bob, 1, 4, g);
        R(c, 6, -22 + bob, 1, 1, gd);
      }
    }

    if (L.scar === 'face') {
      const sc = '#a85a5a';
      if (dir === 'down') { R(c, 2, -24 + bob, 1, 3, sc); R(c, 1, -23 + bob, 1, 1, sc); }
      else if (dir === 'left') R(c, -5, -24 + bob, 1, 3, sc);
      else if (dir === 'right') R(c, 3, -24 + bob, 1, 3, sc);
    } else if (L.scar === 'brow') {
      const sc = '#a85a5a';
      if (dir === 'down') R(c, -4, -24 + bob, 4, 1, sc);
      else if (dir === 'left') R(c, -5, -24 + bob, 3, 1, sc);
      else R(c, 1, -24 + bob, 3, 1, sc);
    }

    if (L.pin === 'heart') {
      R(c, 2, -14 + bob, 1, 1, '#e05a63');
      R(c, 4, -14 + bob, 1, 1, '#e05a63');
      R(c, 2, -13 + bob, 3, 1, '#e05a63');
      R(c, 3, -12 + bob, 1, 1, '#e05a63');
    }

    /* item in hands */
    switch (L.item) {
      case 'flag':
        R(c, 8, -22 + bob, 1, 18, '#5b4128');
        R(c, 9, -22 + bob, 7, 5, '#c8443b');
        R(c, 9, -22 + bob, 7, 1, '#e8b45a');
        P(c, 12, -20 + bob, '#f3d79e');
        break;
      case 'brush':
        R(c, 7, -16 + bob, 1, 9, '#8a6242');
        R(c, 6, -18 + bob, 3, 2, '#e8b45a');
        P(c, 6, -19 + bob, '#f4ead6');
        break;
      case 'book':
        R(c, 5, -13 + bob, 4, 6, '#f4ead6');
        R(c, 5, -13 + bob, 1, 6, '#c8443b');
        R(c, 6, -11 + bob, 2, 1, '#9b8f7a');
        break;
      case 'books':
        R(c, 5, -12 + bob, 5, 2, '#2f5d8a');
        R(c, 5, -10 + bob, 5, 2, '#c8443b');
        R(c, 5, -8 + bob, 5, 1, '#e8b45a');
        break;
      case 'bag':
        R(c, 5, -11 + bob, 4, 5, '#8a6242');
        R(c, 5, -11 + bob, 4, 1, '#b08a5a');
        R(c, 4, -16 + bob, 1, 6, '#6f5130');
        break;
      case 'cup':
        R(c, 5, -12 + bob, 4, 5, '#f4ead6');
        R(c, 5, -12 + bob, 4, 1, '#fff8ea');
        R(c, 6, -13 + bob, 2, 1, '#8a6242');
        R(c, 5, -13 + bob, 1, 1, '#c8443b');
        break;
      case 'glass':
        R(c, 5, -13 + bob, 4, 6, 'rgba(214,236,255,.75)');
        R(c, 5, -13 + bob, 4, 1, 'rgba(255,255,255,.9)');
        R(c, 6, -11 + bob, 2, 3, '#e8b45a');
        break;
      case 'tray':
        R(c, 2, -12 + bob, 11, 1, '#c9a86a');
        R(c, 3, -10 + bob, 1, 2, '#a8874f');
        R(c, 11, -10 + bob, 1, 2, '#a8874f');
        R(c, 4, -16 + bob, 2, 3, '#f4ead6');
        R(c, 4, -16 + bob, 2, 1, '#b06a4a');
        R(c, 8, -16 + bob, 2, 3, 'rgba(180,220,240,.85)');
        break;
      case 'knife':
        R(c, 6, -13 + bob, 1, 7, '#c8d0d8');
        R(c, 6, -13 + bob, 1, 1, '#eef4ff');
        R(c, 5, -6 + bob, 3, 1, '#8a939c');
        R(c, 6, -5 + bob, 1, 2, '#5e4128');
        break;
      case 'bat':
        R(c, 6, -14 + bob, 2, 13, '#8a6242');
        R(c, 7, -14 + bob, 1, 13, '#a87a4a');
        R(c, 5, -18 + bob, 4, 5, '#a87a4a');
        R(c, 5, -18 + bob, 4, 1, '#c8a06a');
        R(c, 6, -3 + bob, 3, 2, '#5e4128');
        break;
      case 'shell':
        R(c, 6, -11 + bob, 4, 3, '#e8c9c1');
        P(c, 6, -10 + bob, '#c99a92');
        P(c, 8, -9 + bob, '#c99a92');
        break;
      case 'medal':
        R(c, -1, -15 + bob, 2, 3, '#c8443b');
        ellipsePx(c, 0, -11 + bob, 2, 2, '#e8b45a');
        break;
      case 'lantern':
        R(c, 7, -12 + bob, 4, 6, '#3a2a20');
        c.globalAlpha = 0.2;
        ellipsePx(c, 9, -9 + bob, 6, 5, '#ffd98a');
        c.globalAlpha = 1;
        R(c, 8, -11 + bob, 2, 3, '#ffd98a');
        break;
      case 'camera':
        R(c, 5, -11 + bob, 6, 4, '#2a2f36');
        R(c, 6, -12 + bob, 4, 1, '#4a5058');
        R(c, 7, -10 + bob, 2, 2, '#9fd0e8');
        R(c, 7, -10 + bob, 1, 1, '#f4ead6');
        R(c, 4, -15 + bob, 1, 5, '#5b4128');
        break;
    }

    c.restore();
  }

  /* ------------------------------ portrait ------------------------------ */
  function drawPortrait(canvas, look, accent) {
    const c = canvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 32, 32);
    R(c, 0, 0, 32, 32, '#0d1722');
    // backdrop pattern
    for (let y = 0; y < 32; y += 3) for (let x = (y % 6); x < 32; x += 6) P(c, x, y, '#16222f');
    R(c, 0, 26, 32, 6, '#0a1119');
    R(c, 3, 27, 26, 1, accent || '#e8b45a');

    const coat = look.coat || '#3d6c99';
    const skin = look.skin || '#eec39a';
    const hat = look.hat || '#f4ead6';
    const build = look.build || 'normal';
    const sw = build === 'slim' ? 20 : build === 'stocky' ? 26 : build === 'hulk' ? 28 : 24;
    const sx = Math.round(16 - sw / 2);
    // shoulders
    R(c, sx, 27, sw, 5, coat);
    R(c, sx, 27, sw, 1, shade(coat, 0.14));
    R(c, 13, 24, 6, 3, shade(coat, -0.15));
    if (look.sleeveless) {
      R(c, sx, 27, 3, 5, skin);
      R(c, sx + sw - 3, 27, 3, 5, skin);
      R(c, sx, 27, 1, 5, shade(skin, -0.12));
      R(c, sx + sw - 1, 27, 1, 5, shade(skin, -0.12));
    }
    // scarf
    R(c, 10, 23, 12, 2, look.scarf || '#d9c9a3');
    if (look.apron) {
      R(c, 10, 25, 12, 6, '#f4efe2');
      R(c, 10, 25, 12, 1, '#fff8ea');
      R(c, 9, 26, 2, 5, '#f4efe2');
      R(c, 21, 26, 2, 5, '#f4efe2');
      R(c, 15, 24, 2, 3, '#f4efe2');
      R(c, 10, 29, 12, 1, '#d9cfba');
    }
    // head
    R(c, 10, 12, 12, 12, skin);
    R(c, 10, 12, 12, 1, shade(skin, -0.06));
    // ears
    R(c, 8, 17, 2, 3, skin);
    R(c, 22, 17, 2, 3, skin);
    // hair sides
    const hs = look.hairStyle || 'short';
    if ((!look.hatType || look.hatType === 'none' || look.hatType === 'cap') && hs !== 'bald' && hs !== 'mohawk') {
      R(c, 8, 14, 2, 6, look.hair || '#5a3a26');
      R(c, 22, 14, 2, 6, look.hair || '#5a3a26');
    }
    // hats
    switch (look.hatType) {
      case 'ushanka':
        R(c, 8, 7, 16, 5, hat);
        R(c, 8, 11, 16, 2, shade(hat, -0.12));
        R(c, 6, 12, 3, 7, shade(hat, -0.16));
        R(c, 23, 12, 3, 7, shade(hat, -0.16));
        R(c, 14, 8, 4, 4, '#c8443b');
        break;
      case 'cap':
        R(c, 8, 9, 16, 4, hat);
        R(c, 7, 13, 18, 1, shade(hat, -0.35));
        R(c, 17, 13, 8, 1, shade(hat, -0.25));
        break;
      case 'beanie':
        R(c, 8, 7, 16, 6, hat);
        R(c, 8, 11, 16, 2, shade(hat, -0.18));
        R(c, 14, 4, 4, 3, shade(hat, 0.2));
        break;
      case 'towel':
        R(c, 8, 6, 16, 7, '#ececec');
        R(c, 8, 11, 16, 2, '#d8d8d8');
        R(c, 8, 6, 16, 1, '#ffffff');
        R(c, 12, 8, 8, 1, '#f8f8f8');
        break;
      case 'scarf':
        R(c, 8, 7, 16, 6, hat);
        R(c, 6, 11, 3, 8, shade(hat, -0.12));
        R(c, 23, 11, 3, 8, shade(hat, -0.12));
        R(c, 8, 11, 16, 1, shade(hat, 0.18));
        break;
      case 'beret':
        R(c, 8, 8, 17, 4, hat);
        R(c, 11, 6, 10, 3, hat);
        R(c, 8, 11, 9, 1, shade(hat, -0.25));
        break;
      case 'hood':
        R(c, 7, 7, 18, 12, shade(coat, -0.15));
        R(c, 10, 11, 12, 10, shade(coat, -0.3));
        R(c, 11, 14, 10, 8, skin);
        break;
      default:
        if (hs === 'bald') {
          if (look.hatType !== 'cap') R(c, 13, 9, 3, 1, shade(skin, 0.16));
        } else if (hs === 'mohawk') {
          R(c, 10, 10, 12, 2, look.hair || '#5a3a26');
          R(c, 14, 3, 4, 8, look.hair || '#5a3a26');
          R(c, 15, 2, 2, 2, look.hair || '#5a3a26');
          R(c, 15, 3, 1, 7, shade(look.hair || '#5a3a26', 0.2));
        } else if (hs === 'buzz') {
          R(c, 9, 9, 14, 3, look.hair || '#5a3a26');
          R(c, 8, 12, 2, 2, look.hair || '#5a3a26');
          R(c, 22, 12, 2, 2, look.hair || '#5a3a26');
        } else if (hs === 'ponytail') {
          R(c, 8, 9, 16, 4, look.hair || '#5a3a26');
          R(c, 5, 12, 3, 9, look.hair || '#5a3a26');
        } else if (hs === 'braids') {
          R(c, 8, 9, 16, 4, look.hair || '#5a3a26');
          R(c, 6, 13, 2, 9, look.hair || '#5a3a26');
          R(c, 24, 13, 2, 9, look.hair || '#5a3a26');
          R(c, 6, 20, 2, 2, '#e8b45a');
          R(c, 24, 20, 2, 2, '#e8b45a');
        } else {
          R(c, 8, 9, 16, 4, look.hair || '#5a3a26');
        }
        break;
    }
    if (look.lingerie) {
      const lin = look.lingerieColor || '#c8443b';
      R(c, 10, 24, 12, 7, skin);
      R(c, 10, 25, 12, 2, lin);
      R(c, 10, 29, 12, 2, lin);
      P(c, 15, 28, shade(skin, -0.16));
      R(c, 8, 25, 2, 5, skin);
      R(c, 22, 25, 2, 5, skin);
    }
    if (look.towel) {
      R(c, 9, 24, 14, 8, skin);
      R(c, 9, 24, 14, 3, '#ececec');
      R(c, 9, 29, 14, 3, '#ececec');
      R(c, 9, 24, 14, 1, '#ffffff');
      R(c, 9, 29, 14, 1, '#ffffff');
      R(c, 8, 25, 2, 5, skin);
      R(c, 22, 25, 2, 5, skin);
    }
    // eyes + mouth
    const expr = look.expression || 'neutral';
    const eye = '#211810';
    const sclera = '#f4efe2';
    if (look.eyes === 'almond' && expr !== 'ko' && expr !== 'hurt' && expr !== 'sad') {
      // миндалевидные глаза: стрелка, радужка, блик
      R(c, 11, 17, 4, 1, eye);
      R(c, 17, 17, 4, 1, eye);
      P(c, 10, 16, eye);
      P(c, 21, 16, eye);
      R(c, 12, 18, 2, 1, '#6a4a34');
      R(c, 18, 18, 2, 1, '#6a4a34');
      P(c, 13, 18, '#1a1008');
      P(c, 19, 18, '#1a1008');
      P(c, 12, 18, '#f8f2e6');
      P(c, 18, 18, '#f8f2e6');
      R(c, 11, 16, 4, 1, 'rgba(30,20,16,.35)');
      R(c, 17, 16, 4, 1, 'rgba(30,20,16,.35)');
    } else if (expr === 'ko') {
      R(c, 12, 17, 2, 2, sclera);
      R(c, 18, 17, 2, 2, sclera);
      R(c, 12, 17, 1, 1, eye); R(c, 13, 18, 1, 1, eye);
      R(c, 18, 17, 1, 1, eye); R(c, 19, 18, 1, 1, eye);
    } else if (expr === 'hurt' || expr === 'sad') {
      R(c, 12, 18, 2, 1, eye);
      R(c, 18, 18, 2, 1, eye);
      if (expr === 'sad') { R(c, 11, 15, 3, 1, shade(skin, -0.3)); R(c, 18, 15, 3, 1, shade(skin, -0.3)); }
    } else {
      R(c, 12, 17, 2, 2, sclera);
      R(c, 18, 17, 2, 2, sclera);
      R(c, 13, 18, 1, 1, eye);
      R(c, 19, 18, 1, 1, eye);
    }
    if (look.blush) {
      R(c, 9, 19, 2, 1, look.blush);
      R(c, 21, 19, 2, 1, look.blush);
    }
    if (expr === 'angry') {
      R(c, 11, 15, 4, 1, look.hair || '#2a201a');
      R(c, 17, 15, 4, 1, look.hair || '#2a201a');
      R(c, 14, 16, 4, 1, shade(skin, -0.22));
    } else if (expr === 'determined') {
      R(c, 11, 16, 4, 1, shade(skin, -0.3));
      R(c, 17, 16, 4, 1, shade(skin, -0.3));
    }
    if (look.glasses) {
      const g = look.glasses === 'white' ? '#eef4fc' : '#2a2a2a';
      const gd = look.glasses === 'white' ? '#9aa8b8' : '#101014';
      R(c, 10, 16, 5, 1, g);
      R(c, 10, 19, 5, 1, g);
      R(c, 10, 16, 1, 4, g);
      R(c, 14, 16, 1, 4, g);
      R(c, 17, 16, 5, 1, g);
      R(c, 17, 19, 5, 1, g);
      R(c, 17, 16, 1, 4, g);
      R(c, 21, 16, 1, 4, g);
      R(c, 15, 17, 2, 1, gd);
      R(c, 9, 17, 1, 1, gd);
      R(c, 22, 17, 1, 1, gd);
    }
    if (look.beard) {
      R(c, 11, 21, 10, 3, look.beard);
      R(c, 13, 20, 6, 1, look.beard);
    }
    if (expr === 'ko') {
      R(c, 14, 20, 4, 3, '#4a2222');
      R(c, 15, 20, 2, 1, '#7a3a3a');
    } else if (expr === 'hurt') {
      R(c, 14, 20, 4, 2, '#4a2222');
    } else if (expr === 'angry' || expr === 'sad') {
      R(c, 14, 21, 4, 1, '#6a3a32');
    } else if (expr === 'happy') {
      R(c, 13, 20, 1, 1, '#6a3a32');
      R(c, 14, 21, 4, 1, '#6a3a32');
      R(c, 18, 20, 1, 1, '#6a3a32');
    } else if (look.lips) {
      R(c, 14, 20, 4, 1, look.lips);
      P(c, 13, 20, shade(look.lips, -0.28));
      P(c, 18, 20, shade(look.lips, -0.28));
      P(c, 15, 20, shade(look.lips, 0.35));
      P(c, 16, 21, shade(look.lips, -0.4));
    } else {
      R(c, 15, 20, 2, 1, '#6a3a32');
    }
    if (look.scar === 'face') {
      R(c, 19, 18, 1, 3, '#b05a5a');
      R(c, 20, 21, 1, 1, '#b05a5a');
    } else if (look.scar === 'brow') {
      R(c, 17, 15, 4, 1, '#b05a5a');
    }
    if (look.tattoo) {
      const ink = look.tattooColor || '#2e3a44';
      if (look.tattoo === 'star') {
        R(c, 5, 25, 1, 3, ink); R(c, 4, 26, 3, 1, ink);
      } else if (look.tattoo === 'bars') {
        R(c, 4, 25, 1, 3, ink); R(c, 6, 25, 1, 3, ink); R(c, 8, 25, 1, 3, ink);
      } else if (look.tattoo === 'spider') {
        R(c, 5, 25, 1, 2, ink); R(c, 4, 26, 3, 1, ink); R(c, 3, 27, 1, 1, ink); R(c, 7, 27, 1, 1, ink);
      } else {
        R(c, 5, 25, 1, 1, ink); R(c, 6, 26, 1, 1, ink); R(c, 5, 27, 1, 1, ink);
      }
      if (look.tattoo === 'snake' || look.tattoo === 'bars') {
        R(c, 23, 25, 1, 3, ink); R(c, 25, 25, 1, 3, ink);
      }
    }
    // shoulders highlight
    R(c, sx, 27, 2, 5, shade(coat, -0.2));
    R(c, sx + sw - 2, 27, 2, 5, shade(coat, -0.2));
  }

  function drawFactPortrait(canvas) {
    const c = canvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 32, 32);
    R(c, 0, 0, 32, 32, '#0d1722');
    for (let y = 0; y < 32; y += 3) for (let x = (y % 6); x < 32; x += 6) P(c, x, y, '#16222f');
    // scroll
    R(c, 6, 8, 20, 17, '#f4ead6');
    R(c, 6, 8, 20, 2, '#d9c9a3');
    R(c, 6, 23, 20, 2, '#cbb999');
    R(c, 4, 7, 4, 20, '#e6d8bb');
    R(c, 24, 7, 4, 20, '#e6d8bb');
    R(c, 4, 7, 4, 1, '#fff8ea');
    R(c, 24, 7, 4, 1, '#fff8ea');
    // star
    const star = [[16, 11], [17, 15], [21, 15], [18, 17], [19, 21], [16, 19], [13, 21], [14, 17], [11, 15], [15, 15]];
    c.fillStyle = '#c8443b';
    c.beginPath();
    c.moveTo(16, 10);
    for (let i = 0; i < star.length; i++) {
      const p = star[i];
      if (i === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]);
    }
    c.closePath();
    c.fill();
    P(c, 16, 15, '#e8b45a');
  }

  /* ------------------------------ landmarks ------------------------------ */
  function drawStation(c, x, y, w, h, theme) {
    const W = w * 16, H = h * 16;
    // платформа
    R(c, x + 2, y + H - 6, W - 4, 6, '#7c7a70');
    R(c, x + 2, y + H - 6, W - 4, 1, '#98958a');
    // корпус
    R(c, x + 5, y + 16, W - 10, H - 22, theme.wall);
    R(c, x + 5, y + 16, W - 10, 2, shade(theme.wall, 0.12));
    // крыша
    R(c, x + 2, y + 10, W - 4, 7, theme.roof);
    R(c, x + 2, y + 10, W - 4, 2, shade(theme.roof, 0.18));
    R(c, x + 2, y + 17, W - 4, 1, shade(theme.roof, -0.25));
    // фронтон
    R(c, x + W / 2 - 8, y + 4, 16, 7, theme.roof);
    R(c, x + W / 2 - 8, y + 4, 16, 1, shade(theme.roof, 0.2));
    R(c, x + W / 2 - 2, y + 1, 4, 4, '#e8b45a');
    // вывеска
    R(c, x + 12, y + 21, W - 24, 7, '#f4ead6');
    R(c, x + 12, y + 21, W - 24, 1, '#fffaf0');
    for (let i = 0; i < 5; i++) R(c, x + 15 + i * 6, y + 23, 4, 2, '#4a3524');
    // окна
    const wy = y + 32;
    R(c, x + 9, wy, 8, 8, '#33546b');
    R(c, x + 10, wy + 1, 6, 6, '#9fd0e8');
    R(c, x + W - 17, wy, 8, 8, '#33546b');
    R(c, x + W - 16, wy + 1, 6, 6, '#9fd0e8');
    // дверь
    R(c, x + W / 2 - 6, y + H - 18, 12, 12, '#3a2a20');
    R(c, x + W / 2 - 6, y + H - 18, 12, 1, '#e8b45a');
    R(c, x + W / 2 - 5, y + H - 16, 10, 10, '#5b4128');
    R(c, x + W / 2 + 2, y + H - 12, 1, 2, '#e8b45a');
    // флажки
    R(c, x + 3, y + 2, 1, 10, '#4a3524');
    R(c, x + 4, y + 2, 5, 3, '#c8443b');
    R(c, x + W - 4, y + 2, 1, 10, '#4a3524');
    R(c, x + W - 9, y + 2, 5, 3, '#3d6c99');
  }

  function drawCathedral(c, x, y) {
    // 48 x 48
    R(c, x + 3, y + 43, 42, 5, '#6f6a60');
    R(c, x + 3, y + 43, 42, 1, '#8a8579');
    // основания приделов
    R(c, x + 5, y + 30, 10, 14, '#e8dcc4');
    R(c, x + 16, y + 32, 7, 12, '#e8dcc4');
    R(c, x + 26, y + 32, 7, 12, '#e8dcc4');
    R(c, x + 33, y + 30, 10, 14, '#e8dcc4');
    R(c, x + 13, y + 36, 22, 8, '#e8dcc4');
    // красные пилястры
    for (const bx of [6, 12, 34, 40]) R(c, x + bx, y + 32, 2, 11, '#b25a49');
    R(c, x + 13, y + 38, 22, 1, '#b25a49');
    // окна-арки
    R(c, x + 8, y + 35, 4, 5, '#33546b');
    R(c, x + 36, y + 35, 4, 5, '#33546b');
    R(c, x + 18, y + 39, 3, 4, '#33546b');
    R(c, x + 27, y + 39, 3, 4, '#33546b');
    // боковые купола
    onionDome(c, x + 10, y + 30, 12, 12, '#4f8b5c', '#e8b45a');
    onionDome(c, x + 38, y + 30, 12, 12, '#3d6c99', '#e8b45a');
    onionDome(c, x + 19, y + 32, 9, 9, '#c8443b', '#f3d79e');
    onionDome(c, x + 29, y + 32, 9, 9, '#e8b45a', '#a5322b');
    // центральная башня с шатровой крышей
    R(c, x + 21, y + 20, 6, 12, '#b25a49');
    R(c, x + 21, y + 20, 1, 12, '#d97a63');
    for (let i = 0; i < 4; i++) R(c, x + 22, y + 22 + i * 3, 4, 1, '#e8b45a');
    for (let i = 0; i < 6; i++) R(c, x + 24 - (3 + i * 0.5), y + 20 - i, 2 * (3 + i * 0.5), 1, i % 2 ? '#6f312b' : '#8a3d32');
    onionDome(c, x + 24, y + 15, 10, 9, '#e8b45a', '#c8443b');
  }

  function drawClocktower(c, x, y) {
    // 32 x 64
    R(c, x + 4, y + 56, 24, 8, '#7c7a70');
    R(c, x + 7, y + 18, 18, 40, '#b25a49');
    R(c, x + 7, y + 18, 18, 1, '#d97a63');
    for (let i = 0; i < 8; i++) R(c, x + 7, y + 22 + i * 4, 18, 1, '#93463a');
    // окна
    R(c, x + 13, y + 42, 6, 10, '#33546b');
    R(c, x + 14, y + 43, 4, 8, '#9fd0e8');
    R(c, x + 14, y + 36, 4, 4, '#33546b');
    // часы
    ellipsePx(c, x + 16, y + 30, 7, 7, '#f4ead6');
    ellipsePx(c, x + 16, y + 30, 6, 6, '#e8dcc4');
    R(c, x + 16, y + 26, 1, 5, '#3a2a20');
    R(c, x + 16, y + 30, 4, 1, '#3a2a20');
    // крыша-шатёр
    for (let i = 0; i < 12; i++) R(c, x + 16 - (12 - i), y + 18 - i, (12 - i) * 2, 1, i % 2 ? '#2f5d3a' : '#3f7a4a');
    R(c, x + 15, y + 0, 2, 6, '#e8b45a');
    P(c, x + 16, y + 0, '#f3d79e');
    R(c, x + 15, y + 2, 3, 1, '#e8b45a');
  }

  function drawHermitage(c, x, y) {
    // 96 x 48
    R(c, x + 2, y + 40, 92, 8, '#6f6a60');
    R(c, x + 4, y + 14, 88, 28, '#2f7f7e');
    R(c, x + 4, y + 14, 88, 2, '#4a9b98');
    // окна
    for (let i = 0; i < 8; i++) {
      const wx = x + 10 + i * 10;
      R(c, wx, y + 20, 5, 8, '#33546b');
      R(c, wx + 1, y + 21, 3, 6, '#9fd0e8');
      R(c, wx, y + 30, 5, 2, '#e8b45a');
    }
    // колонны
    for (let i = 0; i < 8; i++) {
      const cx = x + 7 + i * 10;
      R(c, cx, y + 18, 1, 22, '#f4ead6');
      R(c, cx - 1, y + 17, 3, 1, '#f4ead6');
      R(c, cx - 1, y + 39, 3, 1, '#d9c9a3');
    }
    // крыша
    R(c, x + 2, y + 8, 92, 7, '#3e8b62');
    R(c, x + 2, y + 8, 92, 2, '#57a877');
    R(c, x + 2, y + 15, 92, 1, '#2a5f43');
    // центральный фронтон
    R(c, x + 36, y + 2, 24, 7, '#e8dcc4');
    R(c, x + 39, y + 4, 18, 1, '#a5937a');
    R(c, x + 38, y + 5, 20, 1, '#a5937a');
    // арка входа
    R(c, x + 44, y + 34, 8, 8, '#3a2a20');
    ellipsePx(c, x + 48, y + 34, 4, 3, '#3a2a20');
    // флаги
    for (const fx of [x + 6, x + 88]) {
      R(c, fx, y + 0, 1, 9, '#4a3524');
      R(c, fx + 1, y + 1, 4, 3, '#c8443b');
    }
    // тень
    R(c, x + 2, y + 44, 92, 2, 'rgba(0,0,0,.18)');
  }

  function drawKulSharif(c, x, y) {
    // 64 x 64
    R(c, x + 6, y + 58, 52, 6, '#6f6a60');
    R(c, x + 11, y + 36, 42, 22, '#e7e0cf');
    R(c, x + 11, y + 36, 42, 1, '#f7f2e6');
    // арки
    for (let i = 0; i < 3; i++) {
      const ax = x + 18 + i * 10;
      R(c, ax, y + 44, 6, 10, '#2e7c96');
      ellipsePx(c, ax + 3, y + 44, 3, 2, '#2e7c96');
    }
    R(c, x + 11, y + 40, 42, 1, '#cbbf9f');
    // минареты
    for (const mx of [x + 6, x + 54]) {
      R(c, mx, y + 22, 4, 34, '#e7e0cf');
      R(c, mx, y + 22, 1, 34, '#f7f2e6');
      for (let i = 0; i < 3; i++) R(c, mx - 1, y + 28 + i * 8, 6, 1, '#cbbf9f');
      // балкончик
      R(c, mx - 2, y + 34, 8, 2, '#2e7c96');
      onionDome(c, mx + 2, y + 22, 10, 9, '#2e7c96', '#e8b45a');
    }
    // большой купол
    onionDome(c, x + 32, y + 38, 30, 22, '#2e7c96', '#e8b45a');
    R(c, x + 19, y + 30, 26, 3, '#e7e0cf');
    R(c, x + 19, y + 33, 26, 2, '#cbbf9f');
    // золотые полумесяцы на шпилях
    for (const cx of [x + 32, x + 8, x + 56]) {
      R(c, cx - 1, y + 12, 3, 1, '#e8b45a');
      R(c, cx, y + 11, 1, 3, '#e8b45a');
    }
  }

  function drawObeliskFunc(c, x, y) {
    // 32 x 64
    R(c, x + 2, y + 58, 28, 6, '#6f6a60');
    R(c, x + 5, y + 52, 22, 7, '#8b8b86');
    R(c, x + 5, y + 52, 22, 1, '#a5a5a0');
    // обелиск
    for (let i = 0; i < 44; i++) {
      const w = 12 - Math.floor(i / 7);
      R(c, x + 16 - w / 2, y + 52 - i, w, 1, i > 22 ? '#b0afa6' : '#8b8b86');
      R(c, x + 16 - w / 2, y + 52 - i, Math.max(1, w * 0.35), 1, '#d0cfc5');
      R(c, x + 16 + w / 2 - 1, y + 52 - i, 1, 1, '#6f6f6b');
    }
    // надпись-полосы: Европа / Азия
    R(c, x + 13, y + 42, 3, 4, '#2f5d8a');
    R(c, x + 17, y + 42, 3, 4, '#c8443b');
    // золотая вершина
    R(c, x + 14, y + 4, 5, 3, '#e8b45a');
    R(c, x + 15, y + 2, 2, 2, '#f3d79e');
  }

  function drawOpera(c, x, y) {
    // 96 x 48
    R(c, x + 2, y + 42, 92, 6, '#6f6a60');
    // купол
    ellipsePx(c, x + 48, y + 12, 22, 10, '#8fa3a0');
    ellipsePx(c, x + 48, y + 11, 18, 8, '#a7bbb7');
    R(c, x + 46, y + 0, 4, 4, '#e8b45a');
    R(c, x + 47, y - 2, 2, 4, '#e8b45a');
    // корпус
    R(c, x + 6, y + 18, 84, 24, '#d7c0a1');
    R(c, x + 6, y + 18, 84, 2, '#eddcc2');
    R(c, x + 6, y + 18, 84, 1, '#fff0d6');
    // портик
    R(c, x + 28, y + 20, 40, 22, '#e8dcc4');
    for (let i = 0; i < 6; i++) {
      const cx = x + 30 + i * 7;
      R(c, cx, y + 24, 2, 18, '#f8f0dd');
      R(c, cx - 1, y + 23, 4, 1, '#f8f0dd');
      R(c, cx - 1, y + 42, 4, 1, '#cbb999');
    }
    // фронтон
    for (let i = 0; i < 8; i++) R(c, x + 27 + i, y + 20 - i, 42 - i * 2, 1, '#e8dcc4');
    R(c, x + 46, y + 12, 4, 4, '#c8443b');
    // окна
    for (let i = 0; i < 3; i++) {
      R(c, x + 10 + i * 5, y + 26, 3, 8, '#33546b');
      R(c, x + 73 + i * 5, y + 26, 3, 8, '#33546b');
    }
    // двери
    R(c, x + 43, y + 36, 10, 6, '#3a2a20');
    R(c, x + 45, y + 36, 6, 6, '#5b4128');
    // ступени
    R(c, x + 34, y + 42, 28, 2, '#b9a888');
    R(c, x + 31, y + 44, 34, 2, '#a5937a');
  }

  function drawGoldenBridge(c, x, y) {
    // 96 x 48, прозрачный фон (море под ним)
    const deckY = y + 34;
    // пилоны
    for (const px of [x + 16, x + 68]) {
      R(c, px, y + 6, 2, 30, '#b25a49');
      R(c, px + 8, y + 6, 2, 30, '#b25a49');
      R(c, px, y + 6, 10, 2, '#e8b45a');
      R(c, px - 1, y + 14, 12, 1, '#d97a63');
      R(c, px + 1, y + 2, 1, 6, '#e8b45a');
      R(c, px + 8, y + 2, 1, 6, '#e8b45a');
      R(c, px - 1, y + 0, 12, 1, '#e8b45a');
    }
    // тросы
    c.strokeStyle = 'rgba(232,180,90,.75)';
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i <= 8; i++) {
      const xx = x + 6 + i * 11;
      const t = Math.abs(xx - (x + 21)) / 60;
      const sag = 8 * t + 2;
      c.moveTo(xx, deckY);
      c.lineTo(xx, y + 6 + sag);
    }
    c.stroke();
    // основной трос
    c.strokeStyle = '#e8b45a';
    c.beginPath();
    c.moveTo(x + 2, deckY - 8);
    c.quadraticCurveTo(x + 21, y + 2, x + 40, deckY - 12);
    c.quadraticCurveTo(x + 60, deckY - 12, x + 77, y + 2);
    c.quadraticCurveTo(x + 86, y + 4, x + 94, deckY - 8);
    c.stroke();
    // настил
    R(c, x, deckY, 96, 4, '#d7a65a');
    R(c, x, deckY, 96, 1, '#f0c775');
    R(c, x, deckY + 3, 96, 1, '#8a6242');
    R(c, x, deckY + 4, 96, 2, 'rgba(0,0,0,.15)');
    // огни
    for (let i = 0; i < 9; i++) P(c, x + 5 + i * 11, deckY - 1, i % 2 ? '#fff3c4' : '#e8b45a');
  }

  function drawOlympicRings(c, x, y) {
    // 64 x 32
    R(c, x + 4, y + 25, 56, 6, '#6f6a60');
    R(c, x + 4, y + 25, 56, 1, '#8a8579');
    R(c, x + 8, y + 27, 48, 2, '#4f8b8a');
    const cy1 = y + 10, cy2 = y + 16, r = 5;
    ringPx(c, x + 17, cy1, r, 2, '#3d6c99');
    ringPx(c, x + 30, cy1, r, 2, '#2a201a');
    ringPx(c, x + 43, cy1, r, 2, '#c8443b');
    ringPx(c, x + 23, cy2, r, 2, '#e8b45a');
    ringPx(c, x + 36, cy2, r, 2, '#4f8b5c');
    // блики
    for (let i = 0; i < 5; i++) {
      const cx = [x + 17, x + 30, x + 43, x + 23, x + 36][i];
      const cy = i < 3 ? cy1 : cy2;
      P(c, cx - 2, cy - 2, 'rgba(255,255,255,.7)');
    }
    R(c, x + 16, y + 28, 32, 1, '#e8b45a');
  }

  function drawIcebreaker(c, x, y) {
    // 96 x 32
    // корпус
    R(c, x + 4, y + 20, 88, 8, '#2f3d4d');
    R(c, x + 4, y + 24, 88, 3, '#c8443b');
    R(c, x + 4, y + 27, 88, 1, '#1d2731');
    // нос
    R(c, x + 0, y + 22, 5, 5, '#2f3d4d');
    R(c, x + 0, y + 24, 4, 3, '#c8443b');
    // палуба и надстройка
    R(c, x + 16, y + 10, 50, 10, '#e8eef2');
    R(c, x + 16, y + 10, 50, 1, '#ffffff');
    R(c, x + 16, y + 19, 50, 1, '#b8c4cc');
    for (let i = 0; i < 6; i++) {
      R(c, x + 20 + i * 8, y + 13, 4, 3, '#33546b');
      P(c, x + 21 + i * 8, y + 13, '#ffd98a');
    }
    R(c, x + 70, y + 6, 8, 14, '#e8eef2');
    R(c, x + 68, y + 4, 12, 2, '#b8c4cc');
    // труба
    R(c, x + 60, y + 0, 7, 10, '#c8443b');
    R(c, x + 60, y + 0, 7, 2, '#2a201a');
    R(c, x + 62, y + 2, 3, 6, '#e8b45a');
    // мачта
    R(c, x + 33, y + 1, 1, 9, '#8a9aa8');
    R(c, x + 30, y + 2, 7, 1, '#8a9aa8');
    R(c, x + 31, y + 3, 1, 3, '#c8443b');
    R(c, x + 35, y + 3, 1, 3, '#3d6c99');
    // название-полоски
    for (let i = 0; i < 4; i++) R(c, x + 70 + i * 4, y + 23, 2, 1, '#f4ead6');
    // отражение
    c.globalAlpha = 0.12;
    R(c, x + 8, y + 29, 80, 3, '#9fd0e8');
    c.globalAlpha = 1;
  }

  function drawLighthouse(c, x, y, time) {
    // 32 x 64
    ellipsePx(c, x + 16, y + 59, 13, 5, '#6f6a60');
    R(c, x + 5, y + 56, 22, 4, '#7c7a70');
    // башня
    for (let i = 0; i < 34; i++) {
      const w = 12 - Math.floor(i / 12);
      const col = Math.floor(i / 6) % 2 ? '#c8443b' : '#f4ead6';
      R(c, x + 16 - w / 2, y + 56 - i, w, 1, col);
    }
    // фонарь
    R(c, x + 9, y + 16, 14, 7, '#2a201a');
    R(c, x + 11, y + 17, 10, 5, '#ffd98a');
    R(c, x + 8, y + 15, 16, 1, '#3a2a20');
    R(c, x + 11, y + 11, 10, 4, '#c8443b');
    R(c, x + 15, y + 8, 2, 4, '#2a201a');
    R(c, x + 12, y + 20, 3, 2, '#f3d79e');
    // луч
    const a = time * 0.9;
    c.save();
    c.globalAlpha = 0.07;
    c.fillStyle = '#ffe2a0';
    c.beginPath();
    c.moveTo(x + 16, y + 19);
    c.lineTo(x + 16 + Math.cos(a) * 90, y + 19 + Math.sin(a) * 34);
    c.lineTo(x + 16 + Math.cos(a + 0.22) * 90, y + 19 + Math.sin(a + 0.22) * 34);
    c.closePath();
    c.fill();
    c.restore();
    // дверь
    R(c, x + 14, y + 44, 4, 9, '#3a2a20');
  }

  function isSnowy(theme) {
    const [r, g, b] = hex2rgb(theme.ground || '#5c8c4a');
    return (r + g + b) / 3 > 185;
  }

  function drawHouse(c, x, y, theme, time) {
    const snowy = isSnowy(theme);
    R(c, x + 2, y + 28, 28, 3, 'rgba(0,0,0,.18)');
    // стены-брёвна
    R(c, x + 4, y + 13, 24, 15, '#b08a5a');
    for (let i = 0; i < 4; i++) R(c, x + 4, y + 15 + i * 3, 24, 1, '#8f6a40');
    R(c, x + 4, y + 13, 24, 1, '#d1a978');
    // крыша
    for (let i = 0; i < 10; i++) {
      const w = 6 + i * 2.2;
      R(c, x + 16 - w / 2, y + 12 - i, w, 1, i % 3 === 0 ? '#8a3d32' : '#a64a3c');
    }
    if (snowy) {
      for (let i = 0; i < 10; i++) {
        const w = 6 + i * 2.2;
        if (i % 2 === 0) R(c, x + 16 - w / 2, y + 12 - i, w, 1, '#f4f9fc');
      }
    }
    // труба и дым
    R(c, x + 21, y + 1, 4, 8, '#7c5a3c');
    R(c, x + 21, y + 1, 4, 1, '#5e4128');
    for (let i = 0; i < 3; i++) {
      const p = ((time * 0.55 + i * 0.33) % 1);
      c.globalAlpha = 0.35 * (1 - p) + 0.05;
      ellipsePx(c, x + 23 + Math.sin(time + i) * 2, y + 1 - p * 14, 2 + p * 2, 1.5 + p * 2, '#e8eef2');
    }
    c.globalAlpha = 1;
    // окна и дверь
    R(c, x + 8, y + 18, 6, 6, '#3a2a20');
    R(c, x + 9, y + 19, 4, 4, '#ffd98a');
    R(c, x + 10, y + 19, 1, 4, '#3a2a20');
    R(c, x + 21, y + 18, 5, 6, '#3a2a20');
    R(c, x + 22, y + 19, 3, 4, '#ffd98a');
    // цветочный ящик
    R(c, x + 7, y + 24, 8, 2, '#5e4128');
    for (let i = 0; i < 4; i++) P(c, x + 8 + i * 2, y + 23, i % 2 ? '#d96156' : '#f3d79e');
    // дверь
    R(c, x + 15, y + 20, 5, 8, '#5b4128');
    R(c, x + 16, y + 21, 3, 7, '#7c5a3c');
    P(c, x + 19, y + 24, '#e8b45a');
  }

  function drawShop(c, x, y, time) {
    R(c, x + 2, y + 29, 28, 3, 'rgba(0,0,0,.18)');
    // прилавок
    R(c, x + 3, y + 20, 26, 9, '#a07c50');
    R(c, x + 3, y + 20, 26, 2, '#c99a66');
    R(c, x + 3, y + 27, 26, 2, '#7c5a3c');
    // навес в полоску
    for (let i = 0; i < 7; i++) R(c, x + 2 + i * 4, y + 10, 4, 7, i % 2 ? '#f4ead6' : '#c8443b');
    R(c, x + 2, y + 17, 28, 2, '#8a3d32');
    for (let i = 0; i < 7; i++) {
      const fx = x + 3 + i * 4;
      R(c, fx, y + 19, 2, 2, i % 2 ? '#f4ead6' : '#c8443b');
    }
    // ящики с товаром
    R(c, x + 5, y + 22, 7, 5, '#8a6242');
    R(c, x + 6, y + 23, 2, 2, '#d96156');
    R(c, x + 9, y + 23, 2, 2, '#e8b45a');
    R(c, x + 14, y + 22, 7, 5, '#8a6242');
    R(c, x + 15, y + 23, 2, 2, '#5b9b67');
    R(c, x + 18, y + 23, 2, 2, '#e8b45a');
    // вывеска
    R(c, x + 7, y + 6, 18, 6, '#f4ead6');
    for (let i = 0; i < 4; i++) R(c, x + 9 + i * 4, y + 8, 3, 2, '#4a3524');
    // гирлянда
    for (let i = 0; i < 6; i++) {
      const lx = x + 4 + i * 5;
      const ly = y + 4 + Math.round(Math.sin(time * 2 + i) * 0.5);
      c.globalAlpha = 0.7;
      P(c, lx, ly + 1, i % 2 ? '#ffd98a' : '#e87d6d');
      c.globalAlpha = 1;
    }
  }

  function drawFountain(c, x, y, time) {
    // 32 x 32
    ellipsePx(c, x + 16, y + 28, 14, 4, 'rgba(0,0,0,.18)');
    ellipsePx(c, x + 16, y + 24, 13, 5, '#8a8a82');
    ellipsePx(c, x + 16, y + 23, 11, 4, '#3d8db0');
    ellipsePx(c, x + 16, y + 22, 9, 3, '#5bb3cf');
    R(c, x + 15, y + 16, 3, 8, '#8a8a82');
    R(c, x + 14, y + 14, 5, 3, '#a0a09a');
    // струи
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + time * 0.5;
      const px = x + 16 + Math.cos(a) * (2 + (Math.sin(time * 2 + i) + 1) * 2);
      const py = y + 13 + Math.sin(a * 2) * 2 - ((time * 12 + i * 3) % 8);
      c.globalAlpha = 0.75;
      P(c, px, py, '#cdeef5');
      c.globalAlpha = 1;
    }
    // блики на воде
    c.globalAlpha = 0.6;
    for (let i = 0; i < 4; i++) {
      const rx = x + 9 + ((time * 6 + i * 5) % 14);
      P(c, rx, y + 22 + (i % 2), '#dff6fb');
    }
    c.globalAlpha = 1;
    // уточка
    R(c, x + 7, y + 21, 4, 2, '#f4ead6');
    R(c, x + 10, y + 20, 2, 2, '#f4ead6');
    P(c, x + 11, y + 20, '#e8b45a');
    P(c, x + 8, y + 21, '#4a3524');
  }

  function drawStatue(c, x, y) {
    // 16 x 32
    R(c, x + 2, y + 29, 12, 3, 'rgba(0,0,0,.2)');
    R(c, x + 3, y + 24, 10, 6, '#8a8579');
    R(c, x + 4, y + 22, 8, 3, '#a5a099');
    R(c, x + 5, y + 15, 6, 8, '#6d8a72');
    R(c, x + 4, y + 17, 2, 4, '#6d8a72');
    R(c, x + 10, y + 13, 2, 8, '#6d8a72');
    ellipsePx(c, x + 8, y + 10, 3, 3, '#78957c');
    R(c, x + 7, y + 6, 3, 2, '#78957c');
    R(c, x + 6, y + 3, 5, 4, '#78957c');
    R(c, x + 8, y + 1, 1, 3, '#78957c');
    R(c, x + 5, y + 26, 6, 1, '#e8b45a');
    // голубь на голове
    P(c, x + 9, y + 0, '#f4ead6');
    P(c, x + 10, y + 0, '#f4ead6');
    P(c, x + 11, y + 0, '#e8b45a');
  }

  function drawArcade(c, x, y, time) {
    // 32 x 32
    R(c, x + 2, y + 30, 28, 2, 'rgba(0,0,0,.22)');
    // корпус
    R(c, x + 4, y + 4, 24, 26, '#2a1f3d');
    R(c, x + 4, y + 4, 24, 1, '#4a3564');
    R(c, x + 5, y + 27, 3, 4, '#1b1428');
    R(c, x + 24, y + 27, 3, 4, '#1b1428');
    // маркиза
    R(c, x + 6, y + 5, 20, 5, '#c8443b');
    R(c, x + 6, y + 5, 20, 1, '#f0a08e');
    for (let i = 0; i < 4; i++) R(c, x + 8 + i * 4, y + 7, 2, 2, '#ffe2a0');
    // экран
    R(c, x + 7, y + 12, 18, 11, '#0a1119');
    R(c, x + 8, y + 13, 16, 9, '#132b3d');
    for (let i = 0; i < 5; i++) {
      const px = x + 9 + ((time * 9 + i * 4) % 14);
      const py = y + 15 + (i % 3) * 2;
      P(c, px, py, i % 2 ? '#5bd1c8' : '#ffd98a');
    }
    R(c, x + 9, y + 20, 14, 1, 'rgba(91,209,200,.35)');
    c.globalAlpha = 0.15;
    ellipsePx(c, x + 16, y + 17, 12, 8, '#5bd1c8');
    c.globalAlpha = 1;
    // панель управления
    R(c, x + 7, y + 24, 18, 3, '#3a2a20');
    R(c, x + 9, y + 24, 1, 2, '#f4ead6');
    R(c, x + 9, y + 23, 1, 1, '#c8443b');
    R(c, x + 14, y + 24, 2, 2, '#e8b45a');
    R(c, x + 18, y + 24, 2, 2, '#5bd1c8');
    // неоновая вывеска
    c.globalAlpha = 0.5 + 0.2 * Math.sin(time * 3);
    R(c, x + 26, y + 9, 2, 10, '#c8443b');
    c.globalAlpha = 1;
  }

  function drawKiosk(c, x, y, time) {
    R(c, x + 2, y + 29, 28, 3, 'rgba(0,0,0,.18)');
    R(c, x + 3, y + 8, 26, 21, '#3f6b7a');
    R(c, x + 3, y + 8, 26, 2, '#5b8f99');
    R(c, x + 4, y + 12, 24, 11, '#0e1a22');
    R(c, x + 5, y + 13, 22, 9, '#1d3140');
    // журналы
    const cols = ['#c8443b', '#e8b45a', '#3d6c99', '#5b9b67', '#e0e6ea'];
    for (let i = 0; i < 6; i++) {
      R(c, x + 6 + i * 3.5, y + 15 + (i % 2), 3, 6, cols[i % 5]);
      R(c, x + 6 + i * 3.5, y + 16 + (i % 2), 2, 1, '#f4ead6');
    }
    // навес
    for (let i = 0; i < 6; i++) R(c, x + 3 + i * 4.4, y + 4, 4.4, 4, i % 2 ? '#f4ead6' : '#c8443b');
    R(c, x + 3, y + 8, 26, 1, '#8a3d32');
    // вывеска
    R(c, x + 8, y + 25, 16, 4, '#f4ead6');
    for (let i = 0; i < 4; i++) R(c, x + 10 + i * 3, y + 26, 2, 1, '#3a2a20');
    // лампа
    c.globalAlpha = 0.22;
    ellipsePx(c, x + 27, y + 11, 5, 4, '#ffd98a');
    c.globalAlpha = 1;
    P(c, x + 27, y + 10, '#ffd98a');
  }

  function drawCat(c, x, y, time, opts) {
    opts = opts || {};
    const moving = !!opts.moving;
    const dir = opts.dir || 1;
    const frame = opts.frame || 0;
    const bob = moving ? (frame ? -1 : 0) : Math.round(Math.sin(time * 1.4) * 0.5);
    // тень
    R(c, x + 3, y + 11, 11, 1, 'rgba(0,0,0,.18)');
    c.save();
    c.translate(Math.round(x + 8), Math.round(y + 8 + bob));
    c.scale(dir < 0 ? -1 : 1, 1);
    // хвост
    const sway = Math.round(Math.sin(time * (moving ? 6 : 2)) * 1.5);
    R(c, -6, -2, 3, 2, '#c9914f');
    R(c, -8, -4, 2, 3, '#d9a45a');
    R(c, -9 + sway, -7, 2, 3, '#d9a45a');
    R(c, -8 + sway, -8, 1, 1, '#e8c07a');
    // лапы
    const step = moving ? (frame ? 1 : -1) : 0;
    R(c, -4 + step, 2, 2, 4, '#b07c3c');
    R(c, -1 - step, 2, 2, 4, '#b07c3c');
    R(c, 2 + step, 2, 2, 4, '#b07c3c');
    R(c, 4 - step, 3, 2, 3, '#b07c3c');
    // тело
    ellipsePx(c, 0, 0, 7, 3.4, '#d9a45a');
    ellipsePx(c, 0, 1, 6, 2.2, '#e8c07a');
    R(c, -3, -2, 1, 1, '#b07c3c');
    R(c, 1, -2, 1, 1, '#b07c3c');
    // голова
    ellipsePx(c, 5.5, -3, 3.6, 3.1, '#d9a45a');
    R(c, 4, -6, 1, 2, '#d9a45a');
    R(c, 7, -6, 1, 2, '#d9a45a');
    R(c, 4, -5, 1, 1, '#e8a0b8');
    R(c, 7, -5, 1, 1, '#e8a0b8');
    R(c, 5, -3, 1, 1, '#2a201a');
    R(c, 7, -3, 1, 1, '#2a201a');
    P(c, 8, -1, '#e8a0b8');
    R(c, 6, -1, 1, 1, '#3a2a20');
    // усы
    R(c, 8, -2, 2, 1, 'rgba(80,60,40,.55)');
    R(c, 8, -1, 2, 1, 'rgba(80,60,40,.55)');
    // полоски
    R(c, -1, -2, 1, 1, '#b07c3c');
    R(c, 2, -2, 1, 1, '#b07c3c');
    c.restore();
  }

  function drawBird(c, x, y, time, seed) {
    const hop = Math.max(0, Math.sin(time * 2.2 + seed * 5));
    const peck = Math.sin(time * 5 + seed * 3) > 0.6 ? 1 : 0;
    const bx = x + Math.round(Math.sin(time * 0.7 + seed * 9) * 2);
    const by = y - Math.round(hop * 1);
    ellipsePx(c, bx + 2, by + 3, 3, 1, 'rgba(0,0,0,.16)');
    R(c, bx, by, 4, 3, '#d9dde2');
    R(c, bx + 1, by + 1, 2, 2, '#b9c0c8');
    R(c, bx + 3, by + (peck ? 2 : 1), 2, 2, '#a8b0b8');
    P(c, bx + 4, by + (peck ? 3 : 2), '#e0a45a');
    P(c, bx + 4, by + (peck ? 4 : 3), '#6a4a30');
    P(c, bx + 3, by, '#2a201a');
    R(c, bx - 1, by + 2, 1, 1, '#8e979f');
  }

  function drawQuestItem(c, type, px, py, time) {
    const bob = Math.round(Math.sin(time * 3) * 2);
    const x = px + 8, y = py + 9 + bob;
    // сияние
    c.globalAlpha = 0.18;
    ellipsePx(c, x, y, 10, 7, '#ffe2a0');
    c.globalAlpha = 0.35;
    ellipsePx(c, x, y, 6, 4, '#fff3c4');
    c.globalAlpha = 1;
    // блики
    const tw = Math.sin(time * 5);
    if (tw > 0.2) { P(c, x + 8, y - 8, '#fff8ea'); P(c, x - 8, y + 4, '#ffe2a0'); }
    if (tw < -0.2) { P(c, x - 7, y - 6, '#fff8ea'); P(c, x + 9, y + 5, '#ffe2a0'); }
    // предмет
    if (type === 'charm') {
      R(c, x - 2, y - 8, 4, 1, '#e8b45a');
      R(c, x - 3, y - 7, 1, 2, '#e8b45a');
      R(c, x + 2, y - 7, 1, 2, '#e8b45a');
      R(c, x - 3, y - 5, 2, 2, '#e05a63');
      R(c, x + 1, y - 5, 2, 2, '#e05a63');
      R(c, x - 4, y - 4, 8, 3, '#e05a63');
      R(c, x - 3, y - 1, 6, 2, '#e05a63');
      R(c, x - 2, y + 1, 4, 1, '#e05a63');
      R(c, x - 1, y + 2, 2, 1, '#e05a63');
    } else if (type === 'lens') {
      ellipsePx(c, x, y, 6, 6, '#2a2f36');
      ellipsePx(c, x, y, 4, 4, '#3d6c99');
      ellipsePx(c, x - 1, y - 2, 2, 2, '#9fd0e8');
      R(c, x - 2, y + 5, 4, 1, '#1b2026');
    } else if (type === 'book') {
      R(c, x - 6, y - 7, 12, 14, '#3d6c99');
      R(c, x - 6, y - 7, 2, 14, '#2a4d6e');
      R(c, x - 3, y - 4, 7, 2, '#f4ead6');
      R(c, x - 3, y, 5, 1, '#9fd0e8');
      R(c, x - 3, y + 3, 6, 1, '#9fd0e8');
      R(c, x + 3, y - 7, 2, 14, '#e8b45a');
    } else if (type === 'stone') {
      ctx.fillStyle = '#5bd1c8';
      ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 6, y - 1); ctx.lineTo(x + 3, y + 7); ctx.lineTo(x - 4, y + 7); ctx.lineTo(x - 6, y - 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b9f7f0';
      ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 2, y - 1); ctx.lineTo(x - 2, y + 6); ctx.lineTo(x - 4, y - 1); ctx.closePath(); ctx.fill();
    } else if (type === 'scarf') {
      R(c, x - 7, y - 6, 14, 5, '#c8443b');
      R(c, x - 7, y - 6, 14, 1, '#e88a7d');
      R(c, x + 2, y - 1, 4, 9, '#c8443b');
      R(c, x + 2, y + 7, 1, 2, '#f4ead6');
      R(c, x + 4, y + 7, 1, 2, '#f4ead6');
    } else if (type === 'crab') {
      R(c, x - 6, y - 3, 12, 7, '#d96156');
      R(c, x - 8, y - 5, 3, 3, '#d96156');
      R(c, x + 5, y - 5, 3, 3, '#d96156');
      R(c, x - 10, y - 1, 3, 2, '#c8443b');
      R(c, x + 7, y - 1, 3, 2, '#c8443b');
      P(c, x - 2, y - 1, '#2a201a'); P(c, x + 2, y - 1, '#2a201a');
      R(c, x - 5, y + 4, 2, 3, '#c8443b'); R(c, x + 3, y + 4, 2, 3, '#c8443b');
    } else if (type === 'pin') {
      ellipsePx(c, x, y, 6, 6, '#e8b45a');
      ellipsePx(c, x, y, 4, 4, '#f4ead6');
      R(c, x - 2, y - 2, 4, 1, '#c8443b');
      R(c, x - 1, y - 1, 2, 4, '#c8443b');
      R(c, x - 2, y + 2, 4, 1, '#c8443b');
    } else if (type === 'charm2') {
      R(c, x - 3, y - 8, 6, 1, '#8a6242');
      R(c, x - 4, y - 7, 1, 3, '#8a6242');
      R(c, x + 3, y - 7, 1, 3, '#8a6242');
      ellipsePx(c, x, y + 1, 5, 6, '#7b4bcf');
      ellipsePx(c, x, y + 1, 3, 4, '#b9f7f0');
      P(c, x - 1, y - 1, '#f4ead6');
    }
  }

  function drawBunting(c, line, theme, time) {
    if (!line) return;
    const x1 = line[0] * 16, y1 = line[1] * 16;
    const x2 = line[2] * 16, y2 = line[3] * 16;
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 8) return;
    const sag = Math.min(18, 4 + len * 0.035);
    c.strokeStyle = 'rgba(58,42,32,.75)';
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();
    const colors = ['#c8443b', '#f4ead6', '#3d6c99', theme.accent || '#e8b45a', '#5b9b67'];
    const flags = Math.max(3, Math.floor(len / 13));
    for (let i = 0; i < flags; i++) {
      const t = (i + 0.5) / flags;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag;
      const sway = Math.sin(time * 1.6 + i) * 0.8;
      const col = colors[i % colors.length];
      R(c, px - 2, py, 4, 1, col);
      R(c, px - 1 + sway * 0.2, py + 1, 3, 2, col);
      R(c, px + sway * 0.3, py + 3, 1, 2, col);
    }
  }

  /* ------------------------- интерьер и Уфа ------------------------- */
  function drawComputer(c, x, y, time) {
    R(c, x + 2, y + 30, 28, 2, 'rgba(0,0,0,.22)');
    R(c, x + 4, y + 14, 24, 10, '#8a6242');
    R(c, x + 4, y + 14, 24, 2, '#b08a5a');
    R(c, x + 8, y + 2, 18, 13, '#2a2f36');
    R(c, x + 9, y + 3, 16, 10, '#132b3d');
    R(c, x + 10, y + 4, 10, 1, '#5bd1c8');
    R(c, x + 10, y + 6, 13, 1, '#7fd4ff');
    R(c, x + 10, y + 8, 8, 1, '#ffd98a');
    R(c, x + 10, y + 10, 11, 1, '#5bd1c8');
    R(c, x + 15, y + 15, 4, 2, '#3a2a20');
    R(c, x + 8, y + 22, 18, 3, '#3a2f28');
    for (let i = 0; i < 8; i++) R(c, x + 9 + i * 2, y + 23, 1, 1, '#8a939c');
    R(c, x + 16, y + 25, 3, 2, '#2a2f36');
    R(c, x + 12, y + 17, 10, 1, '#7fc0d9');
    c.globalAlpha = 0.1 + 0.03 * Math.sin(time * 2);
    ellipsePx(c, x + 17, y + 8, 12, 8, '#7fd4ff');
    c.globalAlpha = 1;
  }

  function drawTV(c, x, y, time, prop) {
    const W = Math.max(48, ((prop && prop.w) || 3) * 16);
    const H = Math.max(32, ((prop && prop.h) || 2) * 16);
    const t = time || 0;
    R(c, x + 2, y + H - 3, W - 4, 3, 'rgba(0,0,0,.22)');
    // тумба под телевизор
    const consH = Math.max(10, Math.round(H * 0.34));
    const consY = y + H - consH - 1;
    R(c, x + 1, consY, W - 2, consH, '#5b3f2a');
    R(c, x + 1, consY, W - 2, 2, '#8f6a49');
    R(c, x + 1, consY + consH - 2, W - 2, 2, '#3a281c');
    const bw = (W - 8) / 2;
    for (let i = 0; i < 2; i++) {
      const bx = x + 3 + i * bw;
      R(c, bx, consY + 4, bw - 4, consH - 8, '#6d4c33');
      R(c, bx, consY + 4, bw - 4, 1, '#8a6242');
      P(c, bx + bw / 2 - 2, consY + 4 + (consH - 8) / 2, '#e8b45a');
    }
    // игровая приставка и геймпады
    const midX = x + Math.round(W / 2);
    R(c, midX - 8, consY - 5, 16, 5, '#2f3339');
    R(c, midX - 7, consY - 4, 14, 3, '#3d444c');
    P(c, midX - 5, consY - 3, '#5bd1c8');
    P(c, midX + 4, consY - 3, '#e8b45a');
    R(c, x + 5, consY - 4, 9, 4, '#2a2e33');
    P(c, x + 6, consY - 3, '#c8443b');
    P(c, x + 11, consY - 3, '#5bd1c8');
    // корпус телевизора
    const scrW = Math.round(W * 0.78);
    const scrH = Math.max(12, consY - y - 5);
    const sx = x + Math.round((W - scrW) / 2);
    const sy = y + 1;
    R(c, sx + Math.round(scrW / 2) - 7, sy + scrH, 14, 3, '#20242a');
    R(c, sx - 2, sy - 1, scrW + 4, scrH + 3, '#11151a');
    R(c, sx, sy, scrW, scrH, '#242b33');
    R(c, sx + 1, sy + 1, scrW - 2, scrH - 2, '#0b1622');
    // пиксельная игра на экране
    const ix = sx + 3, iy = sy + 2, iw = scrW - 6, ih = scrH - 4;
    R(c, ix, iy, iw, ih, '#15283a');
    R(c, ix, iy, iw, Math.max(3, Math.round(ih * 0.38)), '#1d3550');
    R(c, ix, iy + ih - Math.max(3, Math.round(ih * 0.3)), iw, Math.max(3, Math.round(ih * 0.3)), '#3f6b4a');
    for (let i = 0; i < 3; i++) {
      const cx = ix + 3 + ((t * 14 + i * iw / 3) % Math.max(1, iw - 8));
      const cy = iy + ih - Math.max(3, Math.round(ih * 0.3)) - 2;
      R(c, cx, cy + 2, 7, 3, ['#e8b45a', '#c8443b', '#5bd1c8'][i]);
      R(c, cx + 1, cy, 4, 2, ['#fff0d0', '#f4ead6', '#dff8ff'][i]);
    }
    P(c, ix + iw - 8, iy + 3, '#ffe8a0');
    P(c, ix + iw - 9, iy + 3, '#ffe8a0');
    P(c, ix + 5, iy + 4, '#cfe6f4');
    // подсветка экрана
    c.globalAlpha = 0.1 + 0.03 * Math.sin(t * 3);
    R(c, sx + 1, sy + 1, scrW - 2, scrH - 2, '#9fd0e8');
    c.globalAlpha = 1;
  }

  function drawSofa(c, x, y, theme, prop) {
    const W = Math.max(48, ((prop && prop.w) || 4) * 16);
    const H = Math.max(24, ((prop && prop.h) || 2) * 16);
    const col = (theme && theme.sofa) || '#6f8a7e';
    const backH = Math.round(H * 0.36);
    const seatH = Math.round(H * 0.48);
    R(c, x + 2, y + H - 3, W - 4, 3, 'rgba(0,0,0,.2)');
    // спинка
    R(c, x + 4, y + 1, W - 8, backH, shade(col, -0.3));
    R(c, x + 4, y + 1, W - 8, 2, shade(col, 0.02));
    // спинные подушки
    const seats = Math.max(2, Math.round(W / 34));
    const sw = (W - 10) / seats;
    for (let i = 0; i < seats; i++) {
      R(c, x + 5 + i * sw, y + 3, sw - 2, backH - 3, shade(col, -0.1));
      R(c, x + 5 + i * sw, y + 3, sw - 2, 1, shade(col, 0.08));
      R(c, x + 5 + i * sw + sw - 3, y + 3, 1, backH - 3, shade(col, -0.4));
    }
    // сиденье
    R(c, x + 3, y + backH, W - 6, seatH, shade(col, 0.1));
    R(c, x + 3, y + backH, W - 6, 1, shade(col, 0.26));
    R(c, x + 3, y + backH + seatH - 1, W - 6, 1, shade(col, -0.28));
    // декоративная подушка
    R(c, x + Math.round(W * 0.34), y + backH + 2, Math.round(W * 0.22), Math.round(seatH * 0.6), '#f4ead6');
    R(c, x + Math.round(W * 0.34), y + backH + 2, Math.round(W * 0.22), 1, '#fff8ea');
    P(c, x + Math.round(W * 0.45), y + backH + Math.round(seatH * 0.4), '#c26a82');
    // подлокотники
    R(c, x, y + 3, 4, H - 7, shade(col, -0.3));
    R(c, x + W - 4, y + 3, 4, H - 7, shade(col, -0.3));
    R(c, x, y + 3, 4, 2, shade(col, 0.05));
    R(c, x + W - 4, y + 3, 4, 2, shade(col, 0.05));
    // ножки
    R(c, x + 5, y + H - 2, 3, 3, '#3a2a20');
    R(c, x + W - 8, y + H - 2, 3, 3, '#3a2a20');
  }

  function drawCoffeeTable(c, x, y, prop) {
    const W = Math.max(24, ((prop && prop.w) || 2) * 16);
    const H = Math.max(12, ((prop && prop.h) || 1) * 16);
    const topY = y + Math.round(H * 0.2);
    const topH = Math.max(6, Math.round(H * 0.5));
    R(c, x + 2, y + H - 2, W - 4, 2, 'rgba(0,0,0,.18)');
    R(c, x + 2, topY, W - 4, topH, '#8a6242');
    R(c, x + 2, topY, W - 4, 1, '#b08a5a');
    R(c, x + 2, topY + topH - 1, W - 4, 1, '#5e4128');
    R(c, x + 5, topY + topH, 2, Math.max(2, H - topH - 2), '#5e4128');
    R(c, x + W - 7, topY + topH, 2, Math.max(2, H - topH - 2), '#5e4128');
    // чашка и книга
    R(c, x + Math.round(W * 0.22), topY + 1, 4, 3, '#f4ead6');
    R(c, x + Math.round(W * 0.22) + 1, topY, 2, 1, '#c8443b');
    R(c, x + Math.round(W * 0.55), topY + 2, 7, 2, '#3d6c99');
    R(c, x + Math.round(W * 0.55), topY + 2, 7, 1, '#6a9ac4');
  }

  function drawKitchen(c, x, y, time, prop) {
    const W = Math.max(64, ((prop && prop.w) || 4) * 16);
    const H = Math.max(32, ((prop && prop.h) || 2) * 16);
    const t = time || 0;
    R(c, x + 2, y + H - 2, W - 4, 3, 'rgba(0,0,0,.2)');
    // корпус
    R(c, x + 1, y + 8, W - 2, H - 10, '#b8895a');
    R(c, x + 1, y + 8, W - 2, 2, '#d1a978');
    R(c, x + 1, y + H - 4, W - 2, 3, '#7a5535');
    // столешница
    R(c, x + 1, y + 5, W - 2, 5, '#c9a06a');
    R(c, x + 1, y + 5, W - 2, 1, '#e4c28e');
    // фасады ящиков
    const bays = Math.max(3, Math.round(W / 22));
    const bw = (W - 8) / bays;
    for (let i = 0; i < bays; i++) {
      const bx = x + 4 + i * bw;
      R(c, bx, y + 12, bw - 3, H - 18, '#9a7148');
      R(c, bx, y + 12, bw - 3, 1, '#b8895a');
      R(c, bx + Math.round((bw - 3) / 2) - 2, y + 12 + Math.round((H - 18) / 2), 5, 1, '#e8b45a');
    }
    // холодильник
    const fw = Math.max(14, Math.round(W * 0.17));
    R(c, x + 2, y - 7, fw, H + 2, '#e8eef2');
    R(c, x + 2, y - 7, fw, 2, '#ffffff');
    R(c, x + 2, y - 7, 2, H + 2, '#f7fbfd');
    R(c, x + 2, y + Math.round(H * 0.3), fw, 1, '#b8c4cc');
    R(c, x + fw - 3, y + 1, 2, 6, '#8a939c');
    P(c, x + fw - 3, y - 5, '#c8443b');
    // плита
    const stX = x + Math.round(W * 0.3);
    const stW = Math.max(18, Math.round(W * 0.22));
    R(c, stX, y + 1, stW, 5, '#33383d');
    R(c, stX + 1, y + 2, stW - 2, 3, '#22272b');
    ellipsePx(c, stX + 5, y + 3, 2, 1, '#e05a63');
    ellipsePx(c, stX + stW - 6, y + 3, 2, 1, '#e05a63');
    R(c, stX + 3, y + 9, stW - 6, 3, '#3a3f45');
    // раковина
    const skX = x + Math.round(W * 0.62);
    R(c, skX, y + 2, Math.round(W * 0.16), 6, '#8a939c');
    R(c, skX + 1, y + 3, Math.round(W * 0.16) - 2, 4, '#5f6a72');
    R(c, skX + 3, y + 3, Math.round(W * 0.16) - 6, 1, '#9fd0e8');
    R(c, skX + Math.round(W * 0.08) - 1, y - 1, 2, 4, '#c8d0d6');
    // чайник и пар
    const kX = x + Math.round(W * 0.86);
    R(c, kX, y - 1, 8, 6, '#c8443b');
    R(c, kX, y - 1, 8, 1, '#e88a7d');
    R(c, kX + 8, y + 1, 3, 3, '#c8443b');
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.4 + i * 0.33) % 1);
      c.globalAlpha = 0.3 * (1 - u);
      ellipsePx(c, kX + 4 + Math.sin(t + i) * 2, y - 4 - u * 9, 2, 2, '#f4ead6');
      c.globalAlpha = 1;
    }
    // полка со специями
    R(c, x + Math.round(W * 0.42), y + 9, Math.round(W * 0.16), 2, '#8a6242');
    for (let i = 0; i < 4; i++) {
      R(c, x + Math.round(W * 0.43) + i * 7, y + 6, 4, 4, ['#c8443b', '#5b9b67', '#e8b45a', '#7b4b8a'][i]);
      R(c, x + Math.round(W * 0.43) + i * 7, y + 6, 4, 1, 'rgba(255,255,255,.35)');
    }
  }

  function drawDiningTable(c, x, y, prop) {
    const W = Math.max(40, ((prop && prop.w) || 2) * 16);
    const H = Math.max(32, ((prop && prop.h) || 2) * 16);
    const tw = Math.round(W * 0.66);
    const th = Math.round(H * 0.56);
    const tx = x + Math.round((W - tw) / 2);
    const ty = y + Math.round((H - th) / 2);
    R(c, x + 3, y + H - 3, W - 6, 3, 'rgba(0,0,0,.18)');
    // стулья
    const cw = Math.max(12, Math.round(W * 0.17));
    const chh = Math.max(9, Math.round(H * 0.22));
    const chair = (cx, cy) => {
      R(c, cx - cw / 2, cy, cw, 3, '#7c5a3c');
      R(c, cx - cw / 2, cy, cw, 1, '#a07c50');
      R(c, cx - cw / 2 + 2, cy + 3, cw - 4, chh - 5, '#a07c50');
      R(c, cx - cw / 2 + 2, cy + 3, cw - 4, 1, '#c9a06a');
      R(c, cx - cw / 2 + 1, cy + chh - 2, 2, 2, '#5e4128');
      R(c, cx + cw / 2 - 3, cy + chh - 2, 2, 2, '#5e4128');
    };
    chair(x + Math.round(W * 0.24), y + Math.round(H * 0.04));
    chair(x + Math.round(W * 0.76), y + Math.round(H * 0.04));
    chair(x + Math.round(W * 0.24), y + Math.round(H * 0.78));
    chair(x + Math.round(W * 0.76), y + Math.round(H * 0.78));
    // столешница
    const tableY = ty;
    R(c, tx + 2, tableY + th - 3, 3, 6, '#5e4128');
    R(c, tx + tw - 5, tableY + th - 3, 3, 6, '#5e4128');
    R(c, tx, tableY, tw, th, '#a07c50');
    R(c, tx, tableY, tw, 2, '#cf9f6a');
    R(c, tx + 2, tableY + 3, tw - 4, th - 6, '#b08658');
    R(c, tx + 2, tableY + 3, tw - 4, 1, '#d6ac74');
    // тарелки с едой
    const plate = (px) => {
      ellipsePx(c, px, tableY + Math.round(th * 0.45), 4, 2, '#b87850');
      ellipsePx(c, px, tableY + Math.round(th * 0.45), 3, 1, '#d8a060');
      P(c, px, tableY + Math.round(th * 0.45), '#c8443b');
    };
    plate(tx + Math.round(tw * 0.14));
    plate(tx + Math.round(tw * 0.86));
    // бокалы
    R(c, tx + Math.round(tw * 0.26), tableY + 3, 2, 3, '#bfe4f0');
    R(c, tx + Math.round(tw * 0.74), tableY + 3, 2, 3, '#bfe4f0');
    // свеча по центру
    R(c, tx + Math.round(tw / 2) - 1, tableY + Math.round(th * 0.55), 2, 5, '#f4ead6');
    P(c, tx + Math.round(tw / 2), tableY + Math.round(th * 0.55) - 1, '#ffd98a');
    // ваза с цветами в углу стола
    const vx = tx + Math.round(tw * 0.76);
    const vy = tableY + Math.round(th * 0.2);
    R(c, vx, vy, 4, 7, '#3d6c99');
    R(c, vx, vy, 4, 1, '#6a9ac4');
    P(c, vx + 1, vy - 2, '#e05a8f');
    P(c, vx + 3, vy - 3, '#c8443b');
    P(c, vx + 2, vy - 1, '#5b9b67');
    // ваза с фруктами по центру
    const fx = tx + Math.round(tw / 2);
    const fy = tableY + Math.round(th * 0.42);
    ellipsePx(c, fx, fy + 2, 5, 2, '#8a6242');
    ellipsePx(c, fx, fy + 1, 4, 2, '#b08658');
    P(c, fx - 2, fy, '#c8443b');
    P(c, fx, fy - 1, '#e8b45a');
    P(c, fx + 2, fy, '#5b9b67');
  }

  function heartPx(c, hx, hy, col) {
    R(c, hx + 1, hy, 2, 1, col);
    R(c, hx + 4, hy, 2, 1, col);
    R(c, hx, hy + 1, 7, 2, col);
    R(c, hx + 1, hy + 3, 5, 1, col);
    R(c, hx + 2, hy + 4, 3, 1, col);
    R(c, hx + 3, hy + 5, 1, 1, col);
  }

  function drawBed(c, x, y, prop) {
    const W = Math.max(48, ((prop && prop.w) || 4) * 16);
    const H = Math.max(32, ((prop && prop.h) || 2) * 16);
    const postW = Math.max(3, Math.round(W / 26));
    const headH = Math.max(5, Math.round(H * 0.2));
    const my = y + headH + 2;
    R(c, x + 3, y + H - 2, W - 6, 4, 'rgba(0,0,0,.22)');
    // балдахин: стойки и занавеси
    R(c, x + 2, y - 9, postW, H - 4, '#5b3b28');
    R(c, x + W - 2 - postW, y - 9, postW, H - 4, '#5b3b28');
    R(c, x + 2, y - 9, postW, 3, '#8a6242');
    R(c, x + W - 2 - postW, y - 9, postW, 3, '#8a6242');
    const curW = Math.max(6, Math.round(W * 0.16));
    const curH = Math.round(H * 0.52);
    R(c, x + 2 + postW, y - 8, curW, curH, 'rgba(232,150,175,.5)');
    R(c, x + W - 2 - postW - curW, y - 8, curW, curH, 'rgba(232,150,175,.5)');
    R(c, x + 2 + postW, y - 8, 2, curH, 'rgba(255,220,232,.65)');
    R(c, x + W - 4 - postW, y - 8, 2, curH, 'rgba(255,220,232,.65)');
    R(c, x + 2 + postW, y - 8, curW + 2, 2, '#c26a82');
    R(c, x + W - 4 - postW - curW, y - 8, curW + 2, 2, '#c26a82');
    // рама
    R(c, x + 4, y + 2, W - 8, H - 5, '#6b482c');
    R(c, x + 4, y + 2, W - 8, 2, '#8a6242');
    // изголовье с каретной стяжкой
    R(c, x + 5, y + 3, W - 10, headH, '#8a5a3c');
    R(c, x + 5, y + 3, W - 10, 2, '#a87a52');
    for (let i = 0; i < 4; i++) {
      const bx = x + 8 + i * ((W - 16) / 3.4);
      P(c, bx, y + 4 + headH * 0.5, '#5e3a26');
      P(c, bx + 6, y + 4 + headH * 0.5, '#5e3a26');
    }
    // матрас
    R(c, x + 6, my, W - 12, H - (my - y) - 4, '#f4ead6');
    R(c, x + 6, my, W - 12, 1, '#fff8ea');
    // подушки
    const py = my + 2;
    const pw = Math.round((W - 22) / 2);
    const ph = Math.max(5, Math.round(H * 0.15));
    R(c, x + 9, py, pw, ph, '#fff8ea');
    R(c, x + W - 9 - pw, py, pw, ph, '#fff8ea');
    R(c, x + 9, py, pw, 1, '#ffffff');
    R(c, x + W - 9 - pw, py, pw, 1, '#ffffff');
    R(c, x + 9 + pw - 1, py, 1, ph, '#e8dcc4');
    R(c, x + W - 9 - pw, py, 1, ph, '#e8dcc4');
    // одеяло
    const dy = y + Math.round(H * 0.5);
    const dh = y + H - 6 - dy;
    R(c, x + 6, dy, W - 12, dh, '#c0566e');
    R(c, x + 6, dy, W - 12, 2, '#d97a90');
    R(c, x + 6, dy, W - 12, 1, '#e895a8');
    R(c, x + 6, dy + Math.round(dh * 0.5), W - 12, 1, 'rgba(255,255,255,.16)');
    R(c, x + 6, dy + dh - 2, W - 12, 2, '#a8465e');
    // отворот простыни
    R(c, x + 8, dy, W - 16, Math.max(2, Math.round(H * 0.06)), '#f8e2e8');
    R(c, x + 8, dy, W - 16, 1, '#ffffff');
    // сердечко на одеяле
    heartPx(c, x + Math.round(W / 2) - 4, dy + Math.round(dh * 0.55), '#f4a8b8');
    // ножки
    R(c, x + 6, y + H - 3, 3, 3, '#3a2a20');
    R(c, x + W - 9, y + H - 3, 3, 3, '#3a2a20');
  }

  function drawShowerCabin(c, x, y, prop, time) {
    const W = Math.max(32, ((prop && prop.w) || 4) * 16);
    const H = Math.max(32, ((prop && prop.h) || 4) * 16);
    const t = time || 0;
    // плитка
    R(c, x + 1, y + 1, W - 2, H - 2, '#8fb0b8');
    for (let ty = 0; ty < H - 2; ty += 8) {
      R(c, x + 1, y + 1 + ty, W - 2, 1, '#7ba0a8');
    }
    for (let tx = 0; tx < W - 2; tx += 8) {
      R(c, x + 1 + tx, y + 1, 1, H - 2, '#7ba0a8');
    }
    // поддон
    R(c, x + 2, y + H - 6, W - 4, 4, '#c8d6da');
    R(c, x + 2, y + H - 6, W - 4, 1, '#e8f2f5');
    // стекло
    c.globalAlpha = 0.35;
    R(c, x + 1, y + 1, W - 2, H - 3, '#cfeaf2');
    R(c, x + 2, y + 2, 3, H - 5, 'rgba(255,255,255,.6)');
    c.globalAlpha = 1;
    // каркас
    R(c, x + 1, y + 1, 2, H - 2, '#9aa4aa');
    R(c, x + W - 3, y + 1, 2, H - 2, '#9aa4aa');
    R(c, x + 1, y + 1, W - 2, 2, '#9aa4aa');
    R(c, x + Math.round(W / 2) - 1, y + 1, 2, H - 2, '#8a949a');
    // душевая лейка
    R(c, x + Math.round(W * 0.6), y + 2, 2, 8, '#c8d0d6');
    R(c, x + Math.round(W * 0.6) - 4, y + 9, 10, 3, '#e0e8ec');
    R(c, x + Math.round(W * 0.6) - 3, y + 12, 8, 1, '#8a949a');
    // вода
    c.globalAlpha = 0.4 + 0.1 * Math.sin(t * 7);
    for (let i = 0; i < 5; i++) {
      const dy2 = (t * 46 + i * 6) % Math.max(6, H - 16);
      R(c, x + Math.round(W * 0.6) - 3 + (i % 3) * 3, y + 13 + dy2, 1, 3, '#bfe8ff');
    }
    c.globalAlpha = 1;
    // пар
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.25 + i * 0.33) % 1);
      c.globalAlpha = 0.18 * (1 - u);
      ellipsePx(c, x + 6 + i * (W / 4), y + H - 8 - u * 12, 4, 3, '#ffffff');
      c.globalAlpha = 1;
    }
    // полотенце
    R(c, x + 2, y + Math.round(H * 0.55), 4, Math.round(H * 0.3), '#f4ead6');
    R(c, x + 2, y + Math.round(H * 0.55), 4, 1, '#e8dcc4');
  }

  function drawCrib(c, x, y, prop, time) {
    const stage = (prop && prop.stage) || 'baby';
    if (stage === 'baby') {
      R(c, x + 2, y + 30, 28, 2, 'rgba(0,0,0,.2)');
      R(c, x + 2, y + 12, 2, 18, '#8a6242');
      R(c, x + 28, y + 12, 2, 18, '#8a6242');
      R(c, x + 2, y + 10, 28, 12, '#a87a4a');
      R(c, x + 4, y + 12, 24, 7, '#f4ead6');
      R(c, x + 4, y + 12, 24, 1, '#fff8ea');
      R(c, x + 4, y + 17, 24, 2, '#b6cfe0');
      for (let i = 0; i < 5; i++) R(c, x + 5 + i * 5, y + 5, 2, 6, '#c89a64');
      R(c, x + 2, y + 4, 28, 2, '#c89a64');
      // ребёнок
      R(c, x + 12, y + 13, 8, 6, '#f0cfb2');
      R(c, x + 12, y + 13, 8, 1, '#f8dcc4');
      P(c, x + 14, y + 15, '#241a18');
      P(c, x + 17, y + 15, '#241a18');
      R(c, x + 15, y + 17, 2, 1, '#c85a6a');
      R(c, x + 11, y + 12, 10, 2, '#f4b6c0');
      // мобиль
      R(c, x + 16, y - 6, 1, 10, '#8a6242');
      R(c, x + 11, y - 5, 11, 1, '#c89a64');
      const tw = 0.5 + 0.5 * Math.sin((time || 0) * 3);
      P(c, x + 11, y - 3, tw > 0.5 ? '#ffd98a' : '#e8b45a');
      P(c, x + 21, y - 3, tw > 0.5 ? '#9fd8ff' : '#7fb8d8');
      return;
    }
    // подросток / взрослый: кровать и стол
    R(c, x + 1, y + 30, 30, 2, 'rgba(0,0,0,.2)');
    R(c, x + 1, y + 14, 18, 16, '#5b4128');
    R(c, x + 2, y + 15, 16, 12, '#f4ead6');
    R(c, x + 2, y + 15, 16, 2, '#fff8ea');
    R(c, x + 2, y + 22, 16, 5, stage === 'adult' ? '#5b7a9c' : '#7a9a6a');
    R(c, x + 2, y + 22, 16, 1, stage === 'adult' ? '#7c9cb8' : '#96b884');
    R(c, x + 1, y + 10, 18, 5, '#7c5a3c');
    R(c, x + 1, y + 10, 18, 1, '#a07c50');
    R(c, x + 2, y + 28, 3, 3, '#3a2a20');
    R(c, x + 15, y + 28, 3, 3, '#3a2a20');
    // стол
    R(c, x + 21, y + 18, 10, 2, '#8a6242');
    R(c, x + 21, y + 20, 2, 9, '#8a6242');
    R(c, x + 29, y + 20, 2, 9, '#8a6242');
    if (stage === 'adult') {
      R(c, x + 22, y + 13, 8, 5, '#2a3442');
      R(c, x + 23, y + 14, 6, 3, '#9fd8ff');
      R(c, x + 21, y + 10, 10, 2, '#e8b45a');
    } else {
      R(c, x + 23, y + 14, 6, 4, '#f4ead6');
      R(c, x + 23, y + 14, 6, 1, '#c8443b');
    }
    // постер
    R(c, x + 23, y + 1, 7, 8, stage === 'adult' ? '#7fb8d8' : '#e8b45a');
    R(c, x + 24, y + 2, 5, 3, stage === 'adult' ? '#e8f4fb' : '#c8443b');
  }

  function drawMirror(c, x, y, time) {
    R(c, x + 6, y + 28, 20, 2, 'rgba(0,0,0,.2)');
    ellipsePx(c, x + 16, y + 12, 12, 13, '#e8b45a');
    ellipsePx(c, x + 16, y + 12, 10, 11, '#bfe4f0');
    R(c, x + 9, y + 5, 3, 8, '#e8f7fc');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      P(c, x + 16 + Math.cos(a) * 12, y + 12 + Math.sin(a) * 13, '#ffe2a0');
    }
    R(c, x + 13, y + 25, 6, 3, '#8a6242');
    // косметика на столике
    R(c, x + 2, y + 22, 6, 3, '#c8443b');
    R(c, x + 24, y + 21, 5, 4, '#7b4b8a');
    P(c, x + 4, y + 21, '#f4ead6');
  }

  function drawSalonDesk(c, x, y) {
    R(c, x + 1, y + 12, 62, 18, '#b06a7a');
    R(c, x + 1, y + 12, 62, 3, '#d18a9a');
    R(c, x + 1, y + 27, 62, 3, '#8a4a5a');
    R(c, x + 6, y + 4, 20, 9, '#f4ead6');
    R(c, x + 8, y + 6, 16, 1, '#8a6242');
    R(c, x + 8, y + 8, 10, 1, '#8a6242');
    R(c, x + 34, y + 5, 10, 7, '#2a2f36');
    R(c, x + 35, y + 6, 8, 5, '#7fd4ff');
    R(c, x + 48, y + 6, 5, 5, '#e8b45a');
    R(c, x + 22, y + 15, 20, 8, '#8a4a5a');
    R(c, x + 26, y + 17, 12, 4, '#f4ead6');
    R(c, x + 29, y + 18, 6, 2, '#c8443b');
    R(c, x + 4, y + 29, 4, 3, '#5b3b2a');
    R(c, x + 56, y + 29, 4, 3, '#5b3b2a');
  }

  function drawSalonChair(c, x, y) {
    R(c, x + 2, y + 27, 28, 2, 'rgba(0,0,0,.2)');
    ellipsePx(c, x + 16, y + 7, 11, 10, '#7a5566');
    ellipsePx(c, x + 16, y + 7, 9, 8, '#bfe4f0');
    R(c, x + 8, y + 15, 16, 6, '#8a4a5a');
    R(c, x + 12, y + 21, 8, 5, '#5b3b2a');
    R(c, x + 15, y + 24, 2, 5, '#3a2a20');
    R(c, x + 7, y + 28, 18, 2, '#3a2a20');
    R(c, x + 10, y + 18, 3, 2, '#e8b45a');
  }

  function drawCafeCounter(c, x, y, time) {
    R(c, x + 1, y + 14, 78, 16, '#8a6242');
    R(c, x + 1, y + 14, 78, 3, '#b08a5a');
    R(c, x + 1, y + 27, 78, 3, '#5e4128');
    R(c, x + 3, y + 2, 22, 11, '#2a2f36');
    R(c, x + 4, y + 3, 20, 8, '#3f5a70');
    R(c, x + 8, y + 5, 4, 4, '#9fd0e8');
    R(c, x + 15, y + 5, 4, 4, '#e8b45a');
    R(c, x + 30, y + 4, 12, 9, '#c8443b');
    R(c, x + 31, y + 5, 10, 2, '#f4ead6');
    R(c, x + 46, y + 6, 16, 7, '#f4ead6');
    for (let i = 0; i < 4; i++) R(c, x + 48 + i * 4, y + 7, 3, 4, ['#c8443b', '#e8b45a', '#5b9b67', '#7b4b8a'][i]);
    // чашка с паром
    R(c, x + 66, y + 8, 7, 5, '#f4ead6');
    R(c, x + 73, y + 9, 2, 3, '#f4ead6');
    for (let i = 0; i < 2; i++) {
      const u = ((time * 0.5 + i * 0.5) % 1);
      c.globalAlpha = 0.35 * (1 - u);
      ellipsePx(c, x + 69 + Math.sin(time + i) * 2, y + 4 - u * 8, 2, 2, '#f4ead6');
      c.globalAlpha = 1;
    }
  }

  function drawCafeTable(c, x, y) {
    R(c, x + 1, y + 6, 30, 4, '#a07c50');
    R(c, x + 1, y + 6, 30, 1, '#c99a66');
    R(c, x + 4, y + 10, 2, 18, '#5e4128');
    R(c, x + 26, y + 10, 2, 18, '#5e4128');
    R(c, x + 6, y + 2, 5, 4, '#f4ead6');
    R(c, x + 7, y + 3, 3, 2, '#5b3b2a');
    R(c, x + 19, y + 2, 5, 4, '#e8b45a');
  }

  function drawStage(c, x, y) {
    R(c, x + 1, y + 18, 46, 12, '#7c5a3c');
    R(c, x + 1, y + 18, 46, 3, '#a07c50');
    R(c, x + 4, y + 2, 5, 16, '#2a2f36');
    R(c, x + 39, y + 2, 5, 16, '#2a2f36');
    R(c, x + 5, y + 4, 3, 5, '#5bd1c8');
    R(c, x + 40, y + 4, 3, 5, '#5bd1c8');
    R(c, x + 21, y + 8, 2, 12, '#3a2a20');
    ellipsePx(c, x + 22, y + 7, 3, 2, '#8a939c');
    R(c, x + 13, y + 12, 3, 8, '#c8443b');
    R(c, x + 13, y + 10, 3, 3, '#e8b45a');
    // ноты
    P(c, x + 32, y + 6, '#f4ead6');
    P(c, x + 36, y + 10, '#f4ead6');
  }

  function drawMonument(c, x, y) {
    R(c, x + 2, y + 54, 44, 10, '#7c7a70');
    R(c, x + 2, y + 54, 44, 2, '#99968a');
    R(c, x + 9, y + 46, 30, 9, '#8b8b86');
    R(c, x + 9, y + 46, 30, 1, '#a5a5a0');
    // конь
    ellipsePx(c, x + 24, y + 30, 13, 8, '#4a4a44');
    ellipsePx(c, x + 13, y + 23, 6, 5, '#4a4a44');
    R(c, x + 13, y + 12, 4, 12, '#4a4a44');
    R(c, x + 9, y + 14, 4, 2, '#4a4a44');
    R(c, x + 17, y + 37, 3, 12, '#4a4a44');
    R(c, x + 30, y + 37, 3, 12, '#4a4a44');
    // всадник
    R(c, x + 22, y + 13, 7, 12, '#4a4a44');
    R(c, x + 22, y + 7, 6, 6, '#4a4a44');
    R(c, x + 21, y + 4, 8, 4, '#4a4a44');
    R(c, x + 28, y + 10, 8, 2, '#4a4a44');
    R(c, x + 33, y + 4, 2, 8, '#4a4a44');
    // лучи
    c.globalAlpha = 0.15;
    ellipsePx(c, x + 24, y + 28, 26, 18, '#ffe2a0');
    c.globalAlpha = 1;
  }

  function drawDoor(c, x, y, theme) {
    const w = 32, h = 32;
    R(c, x + 1, y + h - 2, w - 2, 2, 'rgba(0,0,0,.2)');
    R(c, x + 2, y + 4, w - 4, h - 4, '#3a2a20');
    R(c, x + 4, y + 6, w - 8, h - 8, '#7c5a3c');
    R(c, x + 5, y + 7, 3, h - 10, '#5e4128');
    R(c, x + 14, y + 8, 4, 4, '#3a2a20');
    R(c, x + 15, y + 9, 2, 2, '#9fd0e8');
    P(c, x + w - 6, y + h / 2, '#e8b45a');
    R(c, x + 1, y + 2, w - 2, 4, theme.roof || '#6f312b');
    R(c, x + 1, y + 2, w - 2, 1, '#d18a6a');
  }

  function drawHomeDoor(c, x, y) {
    R(c, x + 1, y + 29, 30, 3, 'rgba(0,0,0,.2)');
    R(c, x + 2, y + 6, 28, 24, '#8a6242');
    R(c, x + 5, y + 8, 22, 22, '#5b4128');
    R(c, x + 7, y + 10, 8, 9, '#ffd98a');
    R(c, x + 18, y + 12, 4, 6, '#e8b45a');
    P(c, x + 20, y + 22, '#e8b45a');
    R(c, x + 0, y + 2, 32, 4, '#6f312b');
    R(c, x + 0, y + 2, 32, 1, '#a64a3c');
    R(c, x + 9, y + 0, 14, 3, '#f4ead6');
  }

  /* настенный бра: тёплая полоска света на стене, как в референсе */
  function drawWallSconce(c, x, y, prop, time) {
    const W = Math.max(16, (prop.w || 2) * 16);
    const cx = x + W / 2, cy = y + 6;
    const pulse = 0.92 + Math.sin((time || 0) * 2.3 + x) * 0.05;
    const g = c.createRadialGradient(cx, cy + 2, 1, cx, cy + 2, 36);
    g.addColorStop(0, 'rgba(255,226,164,' + (0.34 * pulse).toFixed(3) + ')');
    g.addColorStop(0.55, 'rgba(255,222,160,0.10)');
    g.addColorStop(1, 'rgba(255,222,160,0)');
    c.save();
    c.fillStyle = g;
    c.beginPath(); c.arc(cx, cy + 2, 36, 0, Math.PI * 2); c.fill();
    c.restore();
    R(c, cx - 13, cy - 4, 26, 4, '#c8c0ae');
    R(c, cx - 13, cy - 4, 26, 1, '#efe7d4');
    R(c, cx - 9, cy, 18, 3, '#8b8378');
    R(c, cx - 7, cy + 2, 14, 2, 'rgba(255,238,194,.9)');
    R(c, cx - 4, cy + 4, 8, 1, 'rgba(255,238,194,.45)');
  }

  function drawPlant(c, x, y) {
    R(c, x + 4, y + 12, 8, 3, '#8a6242');
    R(c, x + 5, y + 8, 6, 5, '#7c5a3c');
    ellipsePx(c, x + 8, y + 5, 5, 5, '#4f8b5c');
    ellipsePx(c, x + 5, y + 2, 3, 4, '#5b9b67');
    ellipsePx(c, x + 11, y + 2, 3, 4, '#5b9b67');
    P(c, x + 8, y - 1, '#7bc07a');
  }

  function drawWindowProp(c, x, y, prop) {
    const W = Math.max(16, ((prop && prop.w) || 2) * 16);
    const H = Math.max(12, ((prop && prop.h) || 1) * 16);
    // небо и город за стеклом
    R(c, x + 1, y + 1, W - 2, H - 4, '#8fc7e0');
    R(c, x + 1, y + 1, W - 2, Math.round(H * 0.45), '#a9dcf2');
    R(c, x + 1, y + Math.round(H * 0.55), W - 2, Math.round(H * 0.3), '#f0d09a');
    for (let i = 0; i < 4; i++) {
      const bx = x + 3 + i * Math.max(6, Math.round((W - 8) / 4));
      const bh = 3 + (i % 3);
      R(c, bx, y + H - 4 - bh, 4, bh, '#7a8a96');
      if (i % 2) P(c, bx + 1, y + H - 5 - bh, '#b8c8d0');
    }
    // рама
    R(c, x, y, W, 2, '#f4ead6');
    R(c, x, y, 2, H, '#f4ead6');
    R(c, x + W - 2, y, 2, H, '#f4ead6');
    R(c, x, y + H - 3, W, 3, '#b08a5a');
    R(c, x + W / 2 - 1, y, 2, H - 2, '#f4ead6');
    R(c, x, y + Math.round(H * 0.5), W, 1, '#f4ead6');
    R(c, x + 3, y + 2, Math.max(3, Math.round(W * 0.18)), Math.round(H * 0.3), 'rgba(255,255,255,.55)');
    // занавески
    if (W >= 48) {
      const cw = Math.round(W * 0.14);
      R(c, x - 2, y, cw, H + 2, 'rgba(232,150,175,.85)');
      R(c, x + W + 2 - cw, y, cw, H + 2, 'rgba(232,150,175,.85)');
      R(c, x - 2, y, cw, 2, '#c26a82');
      R(c, x + W + 2 - cw, y, cw, 2, '#c26a82');
      R(c, x + Math.round(cw / 2) - 1, y, 2, H + 2, 'rgba(255,220,232,.5)');
      R(c, x + W + 1 - Math.round(cw / 2), y, 2, H + 2, 'rgba(255,220,232,.5)');
      R(c, x - 4, y - 2, W + 8, 2, '#8a6242');
    }
  }

  function drawFacade(c, x, y, variant, time) {
    const W = 64, H = 64;
    const cols = {
      salon: ['#c48a9a', '#8a4a5a', '#f4ead6', '#c8443b'],
      cafe: ['#a8784a', '#5e4128', '#e8b45a', '#3f6b4a'],
      studio: ['#6d7b8a', '#3f4a55', '#9fd0e8', '#e8b45a']
    }[variant] || ['#b25a49', '#6f312b', '#f4ead6', '#e8b45a'];
    R(c, x + 2, y + 58, W - 4, 6, 'rgba(0,0,0,.18)');
    R(c, x + 4, y + 10, W - 8, H - 12, cols[0]);
    R(c, x + 4, y + 10, W - 8, 2, shade(cols[0], 0.15));
    R(c, x + 2, y + 4, W - 4, 9, cols[1]);
    R(c, x + 2, y + 4, W - 4, 2, shade(cols[1], 0.25));
    // вывеска
    R(c, x + 10, y + 13, 44, 8, '#f4ead6');
    for (let i = 0; i < 5; i++) R(c, x + 14 + i * 8, y + 15, 5, 3, cols[1]);
    // окна
    for (let i = 0; i < 3; i++) {
      R(c, x + 7 + i * 18, y + 27, 12, 12, '#2a3a48');
      R(c, x + 8 + i * 18, y + 28, 10, 10, variant === 'studio' ? '#9fd0e8' : '#ffd98a');
    }
    // дверь
    R(c, x + 24, y + 44, 16, 15, '#3a2a20');
    R(c, x + 26, y + 46, 12, 13, cols[1]);
    R(c, x + 33, y + 51, 2, 2, '#e8b45a');
    // навес
    if (variant === 'cafe' || variant === 'salon') {
      for (let i = 0; i < 6; i++) R(c, x + 3 + i * 10, y + 40, 10, 4, i % 2 ? '#f4ead6' : cols[3]);
      R(c, x + 3, y + 44, 58, 1, '#3a2a20');
    }
    // подсветка
    c.globalAlpha = 0.08 + 0.03 * Math.sin(time * 2);
    R(c, x + 4, y + 10, W - 8, H - 12, '#ffe2a0');
    c.globalAlpha = 1;
  }

  /* ------------------------- городские здания ------------------------- */
  const BUILDING_STYLES = {
    home:    { wall: '#c9a06a', roof: '#6f4a32', trim: '#f0dfc0', dark: '#8a5e3a', awn: '#c8443b' },
    apartment:{ wall: '#b8a58a', roof: '#5e5148', trim: '#efe3cc', dark: '#857258', awn: '#3d6c99' },
    salon:   { wall: '#d69aa8', roof: '#7a3f52', trim: '#ffe8ee', dark: '#a05a70', awn: '#c8443b' },
    cafe:    { wall: '#c99a66', roof: '#5b3a26', trim: '#f7e6c8', dark: '#8a5a32', awn: '#3f6b4a' },
    store:   { wall: '#d0a25e', roof: '#6f4526', trim: '#fff0c8', dark: '#95672e', awn: '#c8443b' },
    pharmacy:{ wall: '#d8ddd8', roof: '#4f6a58', trim: '#effaf0', dark: '#7a8a7a', awn: '#3f8b57' },
    photo:   { wall: '#8e9aa8', roof: '#3f4a55', trim: '#dfe9f2', dark: '#5e6a78', awn: '#2f3d4d' },
    gym:     { wall: '#b06a5a', roof: '#5a3028', trim: '#f0d8c8', dark: '#7a4038', awn: '#e8b45a' },
    bar:     { wall: '#6a4a62', roof: '#3a2238', trim: '#e8c8e0', dark: '#4a2a48', awn: '#8a2a5a' },
    police:  { wall: '#5e6f8e', roof: '#2f3a52', trim: '#dfe8f4', dark: '#3f4a66', awn: '#2f4a7a' },
    school:  { wall: '#8aa4b8', roof: '#3f5a6a', trim: '#e8f2f8', dark: '#5e7a8e', awn: '#3d6c99' },
    range:   { wall: '#7a7a5a', roof: '#3f4030', trim: '#e8e8c8', dark: '#55563a', awn: '#c8443b' },
    mine:    { wall: '#8a6a4a', roof: '#3a2a20', trim: '#e0c8a0', dark: '#5e4028', awn: '#e8b45a' },
    office:  { wall: '#7e909e', roof: '#3f4f5a', trim: '#dfeef4', dark: '#566a78', awn: '#3d6c99' },
    market:  { wall: '#b88a5a', roof: '#5e3a22', trim: '#f4e0bc', dark: '#8a5e32', awn: '#c8443b' },
    bakery:  { wall: '#d8b07a', roof: '#6a4628', trim: '#fff0d0', dark: '#a07842', awn: '#c8783b' },
    generic: { wall: '#a89a88', roof: '#4f453c', trim: '#e8ddcc', dark: '#7a6e5e', awn: '#3d6c99' }
  };

  function drawSignText(c, text, cx, cy, maxW, color, size) {
    if (!text) return;
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let s = size || 11;
    const font = sz => '700 ' + sz + 'px "Pixelify Sans", "Golos Text", sans-serif';
    c.font = font(s);
    while (s > 6 && c.measureText(text).width > maxW) { s--; c.font = font(s); }
    c.fillStyle = 'rgba(0,0,0,.55)';
    c.fillText(text, Math.round(cx) + 1, Math.round(cy) + 1);
    c.fillStyle = color || '#ffe8b0';
    c.fillText(text, Math.round(cx), Math.round(cy));
    c.restore();
  }

  function drawBuildingIcon(c, kind, x, y) {
    switch (kind) {
      case 'salon':
        R(c, x + 1, y + 4, 2, 4, '#f4ead6'); R(c, x + 5, y + 4, 2, 4, '#f4ead6');
        R(c, x + 2, y + 3, 4, 2, '#f4ead6'); R(c, x + 3, y + 1, 2, 5, '#e05a8f');
        break;
      case 'cafe':
        R(c, x + 1, y + 2, 5, 5, '#f4ead6'); R(c, x + 6, y + 3, 2, 3, '#f4ead6');
        R(c, x + 2, y + 1, 1, 1, '#f4ead6'); R(c, x + 4, y + 1, 1, 1, '#f4ead6');
        break;
      case 'store':
      case 'market':
        R(c, x + 1, y + 2, 6, 1, '#ffe8b0'); R(c, x + 2, y + 3, 1, 4, '#ffe8b0');
        R(c, x + 5, y + 3, 1, 4, '#ffe8b0'); R(c, x + 1, y + 7, 6, 1, '#ffe8b0');
        break;
      case 'bar':
        R(c, x + 2, y + 2, 4, 4, '#ffe8b0'); R(c, x + 6, y + 3, 2, 2, '#ffe8b0');
        R(c, x + 2, y + 1, 4, 1, '#f4ead6');
        break;
      case 'photo':
        R(c, x + 1, y + 3, 6, 4, '#f4ead6'); R(c, x + 3, y + 2, 2, 1, '#f4ead6');
        ellipsePx(c, x + 4, y + 5, 2, 2, '#3f4a55');
        break;
      case 'gym':
        R(c, x + 1, y + 3, 2, 3, '#f4ead6'); R(c, x + 5, y + 3, 2, 3, '#f4ead6');
        R(c, x + 2, y + 4, 4, 1, '#f4ead6');
        break;
      case 'police':
        P(c, x + 4, y + 1, '#ffe8b0'); R(c, x + 2, y + 2, 5, 3, '#ffe8b0');
        P(c, x + 3, y + 5, '#ffe8b0'); P(c, x + 4, y + 6, '#ffe8b0'); P(c, x + 5, y + 5, '#ffe8b0');
        break;
      case 'school':
        ringPx(c, x + 4, y + 4, 3, 1, '#f4ead6'); P(c, x + 4, y + 4, '#f4ead6');
        break;
      case 'range':
        ringPx(c, x + 4, y + 4, 3, 1, '#f4ead6'); P(c, x + 4, y + 4, '#c8443b');
        break;
      case 'mine':
        R(c, x + 1, y + 5, 6, 1, '#f4ead6'); R(c, x + 3, y + 1, 1, 6, '#f4ead6');
        R(c, x + 1, y + 1, 2, 1, '#e8b45a'); R(c, x + 5, y + 1, 2, 1, '#e8b45a');
        break;
      case 'office':
        R(c, x + 1, y + 2, 6, 4, '#dfeef4'); R(c, x + 2, y + 3, 1, 1, '#3f4f5a');
        R(c, x + 4, y + 3, 1, 1, '#3f4f5a'); R(c, x + 2, y + 5, 4, 1, '#3f4f5a');
        break;
      case 'pharmacy':
        R(c, x + 3, y + 1, 2, 6, '#7fe0a0'); R(c, x + 1, y + 3, 6, 2, '#7fe0a0');
        break;
      case 'bakery':
        ellipsePx(c, x + 4, y + 4, 3, 2, '#f4d8a0'); R(c, x + 2, y + 3, 1, 1, '#8a5a32');
        break;
      default:
        R(c, x + 1, y + 2, 6, 5, '#dfeef4'); R(c, x + 2, y + 3, 2, 1, '#3f4f5a');
    }
  }

  function drawBuilding(c, x, y, w, h, prop, time) {
    const style = BUILDING_STYLES[prop.kind] || BUILDING_STYLES.generic;
    const lang = window.UFA_I18N && window.UFA_I18N.lang;
    const sign = (lang === 'en' && prop.signEn) ? prop.signEn : (prop.sign || '');
    const sub = (lang === 'en' && prop.subEn) ? prop.subEn : (prop.sub || '');
    const baseY = y + h;
    const roofH = 7;
    const doorW = 18;
    const doorX = x + w * (prop.door != null ? prop.door : 0.5);
    const dx = Math.round(clampPx(doorX - doorW / 2, x + 6, x + w - doorW - 6));
    const signTop = baseY - 44;

    // тень и фундамент
    R(c, x + 3, baseY - 4, w - 6, 6, 'rgba(0,0,0,.22)');
    R(c, x + 1, baseY - 2, w - 2, 3, shade(style.dark, -0.2));

    // корпус
    R(c, x + 2, y + roofH, w - 4, h - roofH, style.wall);
    R(c, x + 2, y + roofH, 3, h - roofH, shade(style.wall, 0.08));
    R(c, x + w - 5, y + roofH, 3, h - roofH, shade(style.wall, -0.1));

    // фактура стены
    for (let ty = y + roofH + 5; ty < baseY - 4; ty += 6) {
      R(c, x + 4, ty, w - 8, 1, shade(style.wall, -0.06));
    }
    for (let tx = x + 6; tx < x + w - 6; tx += 9) {
      if (hash(Math.floor(tx), Math.floor(y), 41) > 0.55) {
        R(c, tx, y + roofH + 2, 1, baseY - y - roofH - 6, shade(style.wall, -0.04));
      }
    }

    // крыша и карниз
    R(c, x, y + 2, w, roofH, style.roof);
    R(c, x + 2, y, w - 4, 3, shade(style.roof, 0.16));
    R(c, x, y + roofH, w, 2, shade(style.roof, -0.22));
    R(c, x + 3, y + roofH + 2, w - 6, 2, shade(style.trim, -0.02));
    // антенна / бак
    R(c, x + w - 18, y - 1, 2, 7, '#3a2a20');
    R(c, x + w - 22, y - 1, 10, 1, '#3a2a20');
    if (w > 96) {
      R(c, x + 10, y + 2, 10, 4, shade(style.roof, -0.35));
      R(c, x + 11, y + 1, 8, 1, shade(style.roof, 0.1));
    }

    // верхние окна
    const winTop = y + roofH + 6;
    const winBottom = signTop - 4;
    const rows = Math.max(1, Math.floor((winBottom - winTop + 2) / 13));
    const cols = Math.max(1, Math.floor((w - 14) / 15));
    const gapX = (w - 10 - cols * 9) / (cols + 1);
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const wx = Math.round(x + 5 + gapX + col * (9 + gapX));
        const wy = Math.round(winTop + r * ((winBottom - winTop) / rows));
        const lit = hash(col, r, Math.floor(x / 16) + Math.floor(y / 16)) > 0.45;
        R(c, wx - 1, wy - 1, 11, 10, shade(style.dark, -0.1));
        R(c, wx, wy, 9, 8, lit ? '#ffd98a' : '#33546b');
        R(c, wx, wy, 9, 3, lit ? '#ffe9b8' : '#4d7796');
        R(c, wx + 4, wy, 1, 8, shade(style.dark, -0.1));
        if (lit) {
          c.globalAlpha = 0.8;
          R(c, wx + 1, wy + 4, 2, 2, '#fff8e8');
          c.globalAlpha = 1;
        }
        if ((prop.kind === 'home' || prop.kind === 'apartment') && (r + col) % 2 === 0) {
          R(c, wx - 2, wy + 8, 13, 2, '#3a2a20');
          for (let bx = 0; bx < 5; bx++) R(c, wx - 1 + bx * 3, wy + 8, 1, 4, '#3a2a20');
        }
        if (hash(col, r, 88) > 0.82) {
          R(c, wx + 10, wy + 2, 3, 3, '#b8c0c4');
          R(c, wx + 11, wy + 3, 1, 1, '#6a7074');
        }
      }
    }

    // вывеска
    R(c, x + 3, signTop, w - 6, 16, '#101720');
    R(c, x + 3, signTop, w - 6, 1, shade(style.trim, -0.1));
    R(c, x + 5, signTop + 2, w - 10, 12, shade(style.roof, -0.25));
    const iconX = x + 9;
    drawBuildingIcon(c, prop.kind, iconX, signTop + 4);
    const textCx = x + w / 2 + 7;
    drawSignText(c, sign, textCx, signTop + 8, w - 34, style.trim, 12);
    // лампы вывески
    R(c, x + 5, signTop + 7, 2, 2, '#ffe2a0');
    R(c, x + w - 7, signTop + 7, 2, 2, '#ffe2a0');

    // витрины и дверь
    const shopTop = signTop + 17;
    const shopY = shopTop + 1;
    const shopH = baseY - shopY - 4;
    const leftW = dx - x - 10;
    const rightW = x + w - (dx + doorW) - 10;
    if (leftW > 8) drawStorefront(c, x + 6, shopY, leftW, shopH, style, prop, 0);
    if (rightW > 8) drawStorefront(c, dx + doorW + 4, shopY, rightW, shopH, style, prop, 1);

    // козырёк
    if (prop.kind !== 'police' && prop.kind !== 'mine' && prop.kind !== 'office') {
      const awY = shopTop - 1;
      const awX = x + 4, awW = w - 8;
      R(c, awX, awY, awW, 2, '#3a2a20');
      for (let i = 0; i < Math.floor(awW / 8); i++) {
        R(c, awX + i * 8, awY - 2, 8, 3, i % 2 ? '#f4ead6' : style.awn);
        R(c, awX + i * 8 + 2, awY + 1, 4, 1, i % 2 ? shade(style.awn, -0.1) : '#e8ddc8');
      }
    }

    // дверь — открывается, когда Элис подходит
    const doorH = Math.min(30, shopH - 2);
    const dy = baseY - doorH - 3;
    R(c, dx - 3, dy - 4, doorW + 6, doorH + 5, shade(style.dark, -0.35));
    if (prop._open) {
      R(c, dx, dy, doorW, doorH, '#05070a');
      R(c, dx + 1, dy + 1, doorW - 2, doorH - 3, '#140f0b');
      c.globalAlpha = 0.42;
      ellipsePx(c, dx + doorW / 2, dy + doorH - 7, doorW * 0.7, 8, '#ffd98a');
      c.globalAlpha = 1;
      R(c, dx + 1, dy + doorH - 5, doorW - 2, 4, '#3a2a20');
      R(c, dx + doorW - 2, dy + 2, 5, doorH - 5, shade(style.dark, -0.05));
      R(c, dx + doorW + 1, dy + 3, 2, doorH - 7, shade(style.dark, 0.12));
      R(c, dx + doorW - 4, dy + doorH / 2, 2, 2, '#e8b45a');
    } else {
      R(c, dx, dy, doorW, doorH, '#3a2a20');
      R(c, dx + 2, dy + 2, doorW - 4, doorH - 4, shade(style.dark, -0.15));
      R(c, dx + 3, dy + 3, doorW - 6, 8, '#9fd0e8');
      R(c, dx + 4, dy + 4, doorW - 10, 6, '#cfeefa');
      R(c, dx + doorW / 2 - 1, dy + 2, 1, doorH - 4, shade(style.dark, -0.35));
      R(c, dx + doorW - 5, dy + doorH / 2 - 1, 2, 2, '#e8b45a');
    }
    R(c, dx - 4, baseY - 4, doorW + 8, 2, '#b8b0a4');
    // подсветка входа
    const glow = 0.16 + 0.06 * Math.sin(time * 2.2);
    R(c, dx + doorW / 2 - 2, dy - 8, 4, 3, '#ffe2a0');
    c.globalAlpha = glow;
    ellipsePx(c, dx + doorW / 2, dy - 5, 10, 6, '#ffe2a0');
    c.globalAlpha = 1;

    // адресная табличка
    if (prop.address) {
      R(c, x + w - 34, baseY - 20, 28, 8, '#e8e2d4');
      drawSignText(c, prop.address, x + w - 20, baseY - 16, 26, '#2a201a', 5);
    }

    // растения у входа
    if (prop.kind !== 'mine' && prop.kind !== 'police') {
      drawPlant(c, dx - 10, baseY - 14);
      drawPlant(c, dx + doorW + 2, baseY - 14);
    }

    // ночная подсветка вывески
    c.globalAlpha = 0.06 + 0.03 * Math.sin(time * 1.7 + x);
    R(c, x + 4, signTop, w - 8, 14, style.awn);
    c.globalAlpha = 1;
  }

  function clampPx(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function drawStorefront(c, x, y, w, h, style, prop, side) {
    R(c, x - 1, y - 1, w + 2, h + 2, shade(style.dark, -0.2));
    R(c, x, y, w, h, '#20323f');
    R(c, x, y, w, Math.max(2, h * 0.35), '#3d6c99');
    // предметы в витрине
    if (prop.kind === 'salon') {
      for (let i = 0; i < Math.floor(w / 9); i++) {
        R(c, x + 3 + i * 9, y + h - 7, 4, 7, i % 2 ? '#e08a9a' : '#f4ead6');
        R(c, x + 3 + i * 9, y + h - 9, 4, 2, '#c8443b');
      }
    } else if (prop.kind === 'cafe' || prop.kind === 'bakery') {
      for (let i = 0; i < Math.floor(w / 10); i++) {
        R(c, x + 3 + i * 10, y + h - 5, 7, 4, i % 2 ? '#d8a25a' : '#f0c878');
        R(c, x + 4 + i * 10, y + h - 4, 2, 2, '#8a5a32');
      }
    } else if (prop.kind === 'store' || prop.kind === 'market' || prop.kind === 'pharmacy') {
      for (let i = 0; i < Math.floor(w / 7); i++) {
        R(c, x + 2 + i * 7, y + h - 8, 5, 8, ['#c8443b', '#3f8b57', '#e8b45a', '#5b8f6a'][i % 4]);
        R(c, x + 2 + i * 7, y + h - 10, 5, 2, '#f4ead6');
      }
    } else if (prop.kind === 'photo') {
      for (let i = 0; i < Math.floor(w / 12); i++) {
        R(c, x + 3 + i * 12, y + 2, 8, 10, '#0a1119');
        R(c, x + 4 + i * 12, y + 3, 6, 8, i % 2 ? '#9fd0e8' : '#e8b45a');
      }
    } else if (prop.kind === 'bar') {
      c.globalAlpha = 0.35 + 0.2 * Math.sin((Date.now() / 500) + side);
      R(c, x + 2, y + 2, 6, 8, '#e05a8f');
      R(c, x + 9, y + 4, 5, 6, '#5bd1c8');
      c.globalAlpha = 1;
    } else {
      for (let i = 0; i < Math.floor(w / 10); i++) {
        R(c, x + 2 + i * 10, y + h - 7, 6, 6, i % 2 ? '#5b8f6a' : '#c9a06a');
      }
    }
    // блики
    c.globalAlpha = 0.16;
    R(c, x + 2, y + 2, Math.max(3, w * 0.22), h - 4, '#ffffff');
    c.globalAlpha = 1;
    // рама
    R(c, x + Math.floor(w / 2), y, 1, h, shade(style.dark, -0.2));
    R(c, x, y, w, 1, '#e8ddc8');
  }

  function drawTerminal(c, x, y, w, h, time, prop) {
    const lang = window.UFA_I18N && window.UFA_I18N.lang;
    const label = lang === 'en' && prop && prop.titleEn ? 'TERMINAL' : 'ТЕРМИНАЛ';
    const baseY = y + h;
    R(c, x + 2, baseY - 4, w - 4, 5, 'rgba(0,0,0,.22)');
    R(c, x + 4, y + 10, w - 8, h - 14, '#2f4a55');
    R(c, x + 5, y + 12, w - 10, h - 18, '#8fd0e0');
    R(c, x + 6, y + 13, w - 12, h - 20, '#d8f4fa');
    R(c, x + 8, y + 15, w - 16, 12, '#0e2a38');
    R(c, x + 10, y + 17, w - 20, 2, '#5bd1c8');
    R(c, x + 10, y + 21, w - 24, 2, '#7fd4ff');
    R(c, x + 10, y + 24, w - 28, 1, '#ffd98a');
    R(c, x + 2, y + 8, w - 4, 4, '#3a2a20');
    R(c, x + 4, y + 2, w - 8, 6, '#1b222c');
    drawSignText(c, label, x + w / 2, y + 5, w - 10, '#ffe8b0', 11);
    R(c, x + w / 2 - 1, y + 3, 2, 4, '#e8b45a');
    R(c, x + 2, y + h - 5, w - 4, 2, '#b8b0a4');
    c.globalAlpha = 0.2 + 0.08 * Math.sin(time * 3);
    ellipsePx(c, x + w / 2, baseY - 2, w * 0.42, 5, '#5bd1c8');
    c.globalAlpha = 1;
  }

  function drawTaxiStand(c, x, y, time) {
    R(c, x + 1, y + 19, 30, 2, 'rgba(0,0,0,.2)');
    R(c, x + 1, y + 5, 30, 3, '#2f3a4a');
    R(c, x + 3, y + 1, 26, 5, '#e8b45a');
    R(c, x + 4, y + 2, 24, 3, '#2a201a');
    drawSignText(c, 'TAXI', x + 16, y + 3, 26, '#ffe8b0', 8);
    R(c, x + 3, y + 8, 2, 13, '#2f3a4a');
    R(c, x + 27, y + 8, 2, 13, '#2f3a4a');
    R(c, x + 5, y + 12, 22, 5, 'rgba(16,28,40,.8)');
    c.globalAlpha = 0.12 + 0.04 * Math.sin(time * 2);
    R(c, x + 4, y + 8, 24, 13, '#ffd98a');
    c.globalAlpha = 1;
  }

  function drawCar(c, x, y, angle, moving, time, color, type) {
    type = type || 'foreign';
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(angle);

    if (type === 'soviet') {
      // «Лада» / советская классика: угловатая, хром, круглые фары
      c.globalAlpha = 0.24; ellipsePx(c, 0, 3, 14, 7, '#000'); c.globalAlpha = 1;
      R(c, -10, -8, 5, 3, '#1a1a1a'); R(c, -10, 5, 5, 3, '#1a1a1a');
      R(c, 5, -8, 5, 3, '#1a1a1a'); R(c, 5, 5, 5, 3, '#1a1a1a');
      R(c, -14, -6, 28, 12, color);
      R(c, -14, -6, 28, 2, shade(color, 0.18));
      R(c, -14, 4, 28, 2, shade(color, -0.2));
      R(c, 14, -6, 2, 12, '#d8d8d8');
      R(c, -16, -6, 2, 12, '#d8d8d8');
      R(c, -6, -5, 12, 10, shade(color, 0.1));
      R(c, 5, -4, 4, 8, '#9fd0e8');
      R(c, -9, -4, 3, 8, '#7fb0c8');
      R(c, -5, -5, 10, 1, shade(color, 0.28));
      R(c, 14, -4, 2, 3, '#ffe9a8'); R(c, 14, 1, 2, 3, '#ffe9a8');
      R(c, -16, -4, 2, 3, '#c8443b'); R(c, -16, 1, 2, 3, '#c8443b');
      R(c, 10, -4, 3, 2, '#d8d8d8');
      c.globalAlpha = moving ? 0.16 : 0.06; R(c, -4, -5, 8, 1, '#fff'); c.globalAlpha = 1;
    } else if (type === 'sport') {
      // спорткар: низкий, широкий, спойлер и полоса
      c.globalAlpha = 0.28; ellipsePx(c, 0, 3, 18, 7, '#000'); c.globalAlpha = 1;
      R(c, -12, -8, 6, 3, '#111'); R(c, -12, 5, 6, 3, '#111');
      R(c, 8, -8, 6, 3, '#111'); R(c, 8, 5, 6, 3, '#111');
      R(c, -17, -6, 34, 12, color);
      R(c, -17, -6, 34, 2, shade(color, 0.24));
      R(c, -17, 4, 34, 2, shade(color, -0.24));
      R(c, -16, -1, 32, 2, '#f4ead6');
      R(c, -8, -4, 13, 8, shade(color, 0.12));
      R(c, 7, -4, 4, 8, '#9fd0e8');
      R(c, -10, -4, 3, 8, '#7fb0c8');
      R(c, -19, -7, 3, 14, shade(color, -0.1));
      R(c, -21, -7, 3, 3, shade(color, 0.1));
      R(c, -21, 4, 3, 3, shade(color, 0.1));
      R(c, 16, -4, 2, 3, '#ffe9a8'); R(c, 16, 1, 2, 3, '#ffe9a8');
      R(c, -17, -4, 2, 3, '#c8443b'); R(c, -17, 1, 2, 3, '#c8443b');
      c.globalAlpha = moving ? 0.22 : 0.08; R(c, -5, -5, 10, 1, '#fff'); c.globalAlpha = 1;
    } else if (type === 'suv') {
      // джип: высокий, квадратный, рейлинги
      c.globalAlpha = 0.3; ellipsePx(c, 0, 4, 16, 9, '#000'); c.globalAlpha = 1;
      R(c, -10, -10, 6, 4, '#111'); R(c, -10, 6, 6, 4, '#111');
      R(c, 5, -10, 6, 4, '#111'); R(c, 5, 6, 6, 4, '#111');
      R(c, -15, -8, 30, 16, color);
      R(c, -15, -8, 30, 2, shade(color, 0.2));
      R(c, -15, 6, 30, 2, shade(color, -0.22));
      R(c, -6, -7, 12, 14, shade(color, 0.1));
      R(c, 5, -6, 4, 5, '#9fd0e8'); R(c, 5, 1, 4, 5, '#9fd0e8');
      R(c, -9, -6, 3, 5, '#7fb0c8'); R(c, -9, 1, 3, 5, '#7fb0c8');
      R(c, -11, -9, 22, 2, '#3a3a3a');
      R(c, -9, -9, 2, 2, '#8a8a8a'); R(c, 7, -9, 2, 2, '#8a8a8a');
      R(c, 14, -7, 2, 4, '#ffe9a8'); R(c, 14, 3, 2, 4, '#ffe9a8');
      R(c, -16, -7, 2, 3, '#c8443b'); R(c, -16, 4, 2, 3, '#c8443b');
      c.globalAlpha = moving ? 0.16 : 0.06; R(c, -4, -7, 8, 1, '#fff'); c.globalAlpha = 1;
    } else if (type === 'bus') {
      // городской автобус: длинный, жёлтый, с окнами и маршрутом
      c.globalAlpha = 0.26; ellipsePx(c, 0, 4, 24, 8, '#000'); c.globalAlpha = 1;
      R(c, -16, -9, 6, 4, '#111'); R(c, -16, 5, 6, 4, '#111');
      R(c, 10, -9, 6, 4, '#111'); R(c, 10, 5, 6, 4, '#111');
      R(c, -22, -7, 44, 14, color || '#e8c24a');
      R(c, -22, -7, 44, 2, shade(color || '#e8c24a', 0.2));
      R(c, -22, 5, 44, 2, shade(color || '#e8c24a', -0.24));
      R(c, -21, -4, 9, 8, '#9fd0e8');
      R(c, -10, -4, 8, 8, '#9fd0e8');
      R(c, 0, -4, 8, 8, '#9fd0e8');
      R(c, 10, -4, 8, 8, '#9fd0e8');
      R(c, -21, -4, 9, 1, '#d8f0ff');
      R(c, -10, -4, 8, 1, '#d8f0ff');
      R(c, 0, -4, 8, 1, '#d8f0ff');
      R(c, 10, -4, 8, 1, '#d8f0ff');
      R(c, -20, 3, 36, 2, '#3d6c99');
      R(c, 19, -2, 3, 2, '#ffe9a8'); R(c, 19, 2, 3, 2, '#ffe9a8');
      R(c, -23, -2, 2, 2, '#c8443b'); R(c, -23, 2, 2, 2, '#c8443b');
      c.font = '700 5px "Golos Text", sans-serif';
      c.fillStyle = '#2a2418';
      c.textAlign = 'center';
      c.fillText('UFA', 0, -4);
      c.textAlign = 'left';
      c.globalAlpha = moving ? 0.14 : 0.05; R(c, -6, -6, 12, 1, '#fff'); c.globalAlpha = 1;
    } else if (type === 'police') {
      // полицейская машина: белая, синяя полоса, мигалка
      c.globalAlpha = 0.28; ellipsePx(c, 0, 3, 16, 8, '#000'); c.globalAlpha = 1;
      R(c, -10, -8, 5, 3, '#111'); R(c, -10, 5, 5, 3, '#111');
      R(c, 5, -8, 5, 3, '#111'); R(c, 5, 5, 5, 3, '#111');
      R(c, -15, -7, 30, 14, '#e8eef4');
      R(c, -15, -7, 30, 2, '#ffffff');
      R(c, -15, 5, 30, 2, '#c8d0d8');
      R(c, -15, -2, 30, 4, '#2f4a7a');
      R(c, -6, -5, 12, 10, '#d8e2ec');
      R(c, 5, -4, 4, 8, '#9fd0e8');
      R(c, -9, -4, 3, 8, '#7fb0c8');
      R(c, 14, -5, 2, 3, '#ffe9a8'); R(c, 14, 2, 2, 3, '#ffe9a8');
      R(c, -15, -5, 2, 3, '#c8443b'); R(c, -15, 2, 2, 3, '#c8443b');
      // мигалка
      const flash = Math.floor(time * 6) % 2;
      R(c, -4, -9, 8, 3, '#1b222c');
      R(c, -3, -8, 3, 2, flash ? '#ff4a4a' : '#5a2a2a');
      R(c, 1, -8, 3, 2, flash ? '#2a5a8a' : '#5bd1ff');
      c.globalAlpha = 0.22;
      ellipsePx(c, 0, -7, 12, 4, flash ? '#ff4a4a' : '#5bd1ff');
      c.globalAlpha = 1;
    } else {
      // иномарка / обычный седан
      c.globalAlpha = 0.25; ellipsePx(c, 0, 3, 15, 8, '#000'); c.globalAlpha = 1;
      R(c, -10, -8, 5, 3, '#1a1a1a'); R(c, -10, 5, 5, 3, '#1a1a1a');
      R(c, 5, -8, 5, 3, '#1a1a1a'); R(c, 5, 5, 5, 3, '#1a1a1a');
      R(c, -15, -7, 30, 14, color);
      R(c, -15, -7, 30, 2, shade(color, 0.2));
      R(c, -15, 5, 30, 2, shade(color, -0.2));
      R(c, 10, -5, 4, 10, shade(color, 0.08));
      R(c, -14, -5, 3, 10, shade(color, -0.08));
      R(c, -6, -5, 12, 10, shade(color, 0.12));
      R(c, 5, -4, 4, 8, '#9fd0e8');
      R(c, -9, -4, 3, 8, '#7fb0c8');
      R(c, -5, -5, 10, 1, shade(color, 0.3));
      R(c, 14, -5, 2, 3, '#ffe9a8'); R(c, 14, 2, 2, 3, '#ffe9a8');
      R(c, -15, -5, 2, 3, '#c8443b'); R(c, -15, 2, 2, 3, '#c8443b');
      c.globalAlpha = moving ? 0.18 : 0.08; R(c, -4, -6, 8, 1, '#fff'); c.globalAlpha = 1;
    }

    c.restore();
  }

  function drawDownedPerson(c, x, y, look) {
    look = look || {};
    const skin = look.skin || '#e8bb91';
    const coat = look.coat || '#5b6b4a';
    const hair = look.hair || '#241a18';
    ellipsePx(c, x, y + 2, 15, 4, 'rgba(0,0,0,.22)');
    // тело лежит
    R(c, x - 8, y - 5, 17, 8, coat);
    R(c, x - 8, y - 5, 17, 2, shade(coat, 0.12));
    R(c, x - 3, y - 5, 2, 8, shade(coat, -0.12));
    R(c, x + 3, y - 5, 2, 8, shade(coat, -0.12));
    // ноги
    R(c, x + 9, y - 2, 6, 3, look.pants || '#33414f');
    R(c, x + 13, y + 1, 4, 2, '#2a201a');
    // голова
    ellipsePx(c, x - 11, y - 2, 6, 6, skin);
    ellipsePx(c, x - 13, y - 4, 5, 4, hair);
    R(c, x - 12, y - 2, 2, 1, '#7a4a3a');
    R(c, x - 8, y - 2, 2, 1, '#7a4a3a');
    // рука
    R(c, x - 4, y + 2, 6, 2, skin);
    // звёздочки
    c.globalAlpha = 0.55;
    P(c, x - 20, y - 12, '#ffe2a0');
    P(c, x - 16, y - 16, '#ffe2a0');
    P(c, x - 22, y - 8, '#ffe2a0');
    c.globalAlpha = 1;
  }

  function drawDeliveryMarker(c, x, y, time, kind) {
    const pulse = (Math.sin(time * 4) + 1) / 2;
    const col = kind === 'drop' ? '#5b9b67' : '#e8b45a';
    c.globalAlpha = 0.14 + 0.12 * pulse;
    ellipsePx(c, x, y, 15 + pulse * 6, 9 + pulse * 4, col);
    c.globalAlpha = 1;
    ringPx(c, x, y, 9 + pulse * 3, 1, col);
    const bob = Math.round(Math.sin(time * 3) * 2);
    const by = y - 34 + bob;
    // коробка
    R(c, x - 7, by, 14, 12, '#0a1119');
    R(c, x - 6, by + 1, 12, 10, '#b07a42');
    R(c, x - 6, by + 1, 12, 2, '#d19a5e');
    R(c, x - 1, by + 1, 2, 10, '#f4ead6');
    R(c, x - 6, by + 5, 12, 2, '#8a5a32');
    // хвостик
    R(c, x - 2, by + 11, 4, 2, '#e8b45a');
    R(c, x - 1, by + 13, 2, 2, col);
  }

  function drawPrisonWall(c, x, y) {
    R(c, x, y, 16, 64, '#3a3f42');
    R(c, x, y, 16, 2, '#4a5054');
    for (let i = 0; i < 8; i++) R(c, x, y + 8 * i, 16, 1, '#2c3134');
    R(c, x + 7, y, 1, 64, '#2c3134');
    for (let i = 0; i < 4; i++) R(c, x + 1, y + 2 + i * 16, 14, 1, '#454b4e');
  }
  function drawPrisonBars(c, x, y) {
    R(c, x, y, 64, 3, '#161a1c');
    R(c, x, y + 11, 64, 3, '#161a1c');
    R(c, x, y, 3, 14, '#22282a');
    R(c, x + 61, y, 3, 14, '#22282a');
    for (let i = 0; i < 7; i++) {
      R(c, x + 6 + i * 8, y + 1, 2, 12, '#4a5256');
      R(c, x + 6 + i * 8, y + 1, 1, 12, '#727a7e');
    }
    R(c, x + 24, y + 4, 3, 6, '#8a939c');
    R(c, x + 24, y + 6, 2, 2, '#1b2026');
  }
  function drawPrisonCellFront(c, x, y, width) {
    const W = width || 64;
    // глухая часть стены сверху
    R(c, x, y - 20, W, 4, '#22282a');
    R(c, x, y - 20, W, 1, '#3a4246');
    // вертикальные прутья
    const bars = Math.max(3, Math.floor(W / 6));
    for (let i = 0; i < bars; i++) {
      R(c, x + 2 + i * 6, y - 16, 2, 36, '#4a5256');
      R(c, x + 2 + i * 6, y - 16, 1, 36, '#7a8288');
      R(c, x + 2 + i * 6, y - 2, 2, 2, '#2a3034');
    }
    // рама двери
    const doorX = x + Math.max(8, W - 26);
    R(c, doorX, y - 17, 4, 38, '#6a747a');
    R(c, doorX, y - 17, 1, 38, '#8a939c');
    R(c, x + 2, y - 18, W - 4, 3, '#2a3034');
    R(c, x + 2, y + 17, W - 4, 4, '#161a1c');
    // замок и кормушка
    R(c, doorX + 6, y - 6, 8, 10, '#8a939c');
    R(c, doorX + 7, y - 5, 6, 8, '#5a6468');
    R(c, doorX + 9, y - 3, 2, 3, '#d9b45a');
    R(c, doorX + 8, y + 1, 4, 1, '#d9b45a');
    R(c, x + 6, y + 2, Math.min(14, W - 12), 2, '#2a3034');
    // номер камеры
    R(c, x + 6, y - 15, 10, 6, '#c8ccd0');
    R(c, x + 8, y - 13, 2, 2, '#2a3034');
    R(c, x + 12, y - 13, 2, 2, '#2a3034');
    // потёртости
    R(c, x + 12, y + 8, 10, 1, 'rgba(0,0,0,.22)');
  }
  function drawPrisonBunk(c, x, y) {
    R(c, x + 2, y + 26, 28, 3, 'rgba(0,0,0,.25)');
    R(c, x + 2, y + 4, 28, 22, '#3b4448');
    R(c, x + 4, y + 6, 24, 8, '#8a939c');
    R(c, x + 4, y + 6, 24, 2, '#b0b8c0');
    R(c, x + 4, y + 16, 24, 8, '#5a6468');
    R(c, x + 4, y + 16, 24, 2, '#7a848a');
    R(c, x + 2, y + 2, 2, 28, '#22282a');
    R(c, x + 28, y + 2, 2, 28, '#22282a');
    R(c, x + 6, y + 8, 10, 4, '#c8ccd0');
    R(c, x + 6, y + 18, 10, 4, '#c8ccd0');
  }
  function drawPrisonKitchen(c, x, y) {
    R(c, x + 2, y + 18, 94, 30, '#5a6266');
    R(c, x + 4, y + 20, 90, 26, '#7a8488');
    R(c, x + 4, y + 20, 90, 3, '#a0a8ac');
    for (let i = 0; i < 4; i++) {
      const px = x + 8 + i * 22;
      R(c, px, y + 8, 16, 10, '#2f373a');
      ellipsePx(c, px + 8, y + 8, 8, 3, '#8a9398');
      ellipsePx(c, px + 8, y + 7, 5, 2, '#5a6266');
      R(c, px + 6, y + 2, 4, 6, '#c8ccd0');
    }
    R(c, x + 4, y + 34, 90, 3, '#2f373a');
    R(c, x + 40, y + 22, 20, 4, '#e8eef4');
    R(c, x + 44, y + 26, 12, 5, '#8a3a3a');
    for (let i = 0; i < 5; i++) R(c, x + 10 + i * 17, y + 23, 10, 3, '#b0b8c0');
  }
  function drawPrisonGym(c, x, y) {
    R(c, x + 2, y + 2, 92, 42, '#2e3438');
    R(c, x + 4, y + 4, 88, 38, '#3b4448');
    for (let i = 0; i < 6; i++) R(c, x + 6, y + 6 + i * 6, 84, 1, '#343c40');
    R(c, x + 8, y + 8, 2, 32, '#161a1c');
    R(c, x + 86, y + 8, 2, 32, '#161a1c');
    // штанга
    R(c, x + 18, y + 20, 60, 3, '#8a939c');
    ellipsePx(c, x + 16, y + 21, 5, 5, '#22282a');
    ellipsePx(c, x + 80, y + 21, 5, 5, '#22282a');
    ellipsePx(c, x + 18, y + 21, 4, 4, '#5a6266');
    ellipsePx(c, x + 78, y + 21, 4, 4, '#5a6266');
    // маты
    R(c, x + 8, y + 32, 32, 6, '#5a6b4a');
    R(c, x + 44, y + 32, 44, 6, '#5a6b4a');
  }
  function drawPrisonGate(c, x, y) {
    R(c, x - 2, y, 36, 18, '#1b2024');
    R(c, x, y + 2, 32, 14, '#2f373a');
    for (let i = 0; i < 5; i++) R(c, x + 3 + i * 6, y, 2, 18, '#6a747a');
    R(c, x, y, 32, 2, '#8a939c');
    R(c, x, y + 16, 32, 2, '#8a939c');
  }
  function drawRoachTrack(c, x, y, time) {
    R(c, x, y + 8, 80, 24, '#4a3f30');
    R(c, x + 2, y + 10, 76, 20, '#5e4f3a');
    for (let i = 0; i < 3; i++) {
      R(c, x + 4, y + 12 + i * 6, 72, 4, '#6e5e46');
      c.globalAlpha = 0.5;
      R(c, x + 4, y + 14 + i * 6, 72, 1, '#3a3024');
      c.globalAlpha = 1;
    }
    for (let i = 0; i < 3; i++) {
      const rx = x + 8 + ((time * 34 + i * 23) % 62);
      ellipsePx(c, rx, y + 13 + i * 6, 2, 1, '#2a201a');
      R(c, rx - 1, y + 12 + i * 6, 1, 1, '#8a5a32');
    }
    R(c, x + 2, y + 6, 76, 2, '#8a6242');
  }
  function drawGrate(c, x, y) {
    R(c, x, y + 2, 32, 12, '#2a3034');
    R(c, x + 2, y + 4, 28, 8, '#4a5256');
    for (let i = 0; i < 6; i++) R(c, x + 4 + i * 5, y + 4, 1, 8, '#1b2024');
    R(c, x, y + 2, 32, 1, '#6a747a');
  }
  function drawLaundry(c, x, y) {
    R(c, x, y + 4, 32, 16, '#5a6266');
    R(c, x + 2, y + 6, 28, 12, '#7a8488');
    R(c, x + 4, y + 8, 16, 8, '#e8eef4');
    R(c, x + 6, y + 9, 12, 2, '#5a6b8a');
    R(c, x + 22, y + 8, 6, 8, '#2f4a7a');
    R(c, x + 6, y + 2, 2, 4, '#8a939c');
  }
  function drawKeyCabinet(c, x, y) {
    R(c, x, y + 2, 32, 18, '#3a4246');
    R(c, x + 2, y + 4, 28, 14, '#5a6468');
    R(c, x + 4, y + 6, 24, 10, '#22282a');
    for (let i = 0; i < 3; i++) {
      R(c, x + 8 + i * 7, y + 8, 2, 6, '#d9b45a');
      R(c, x + 10 + i * 7, y + 12, 2, 2, '#d9b45a');
    }
    R(c, x + 26, y + 9, 2, 4, '#8a939c');
  }

  function drawGym(c, x, y) {
    R(c, x + 1, y + 28, 46, 2, 'rgba(0,0,0,.2)');
    R(c, x + 3, y + 8, 18, 6, '#3a4a5a');
    R(c, x + 3, y + 8, 18, 1, '#5b7a92');
    R(c, x + 3, y + 16, 2, 10, '#3a4a5a');
    R(c, x + 19, y + 16, 2, 10, '#3a4a5a');
    // гантели
    for (let i = 0; i < 2; i++) {
      R(c, x + 26 + i * 10, y + 24, 8, 3, '#9aa0a8');
      R(c, x + 25 + i * 10, y + 22, 3, 7, '#3a3a3a');
      R(c, x + 33 + i * 10, y + 22, 3, 7, '#3a3a3a');
    }
    // мяч
    ellipsePx(c, x + 36, y + 12, 6, 6, '#c8443b');
    R(c, x + 31, y + 12, 11, 1, '#f4ead6');
  }

  function drawWorkbench(c, x, y) {
    R(c, x + 1, y + 27, 30, 2, 'rgba(0,0,0,.2)');
    R(c, x + 2, y + 12, 28, 4, '#8a6242');
    R(c, x + 2, y + 16, 3, 13, '#5e4128');
    R(c, x + 27, y + 16, 3, 13, '#5e4128');
    R(c, x + 5, y + 6, 8, 6, '#8a939c');
    R(c, x + 15, y + 4, 10, 2, '#c8443b');
    R(c, x + 17, y + 2, 6, 3, '#3a2a20');
    R(c, x + 8, y + 8, 2, 4, '#5e4128');
  }

  function drawStoreShelf(c, x, y, time, prop) {
    const w = 48, h = 32;
    const stock = Math.min(8, Math.max(0, prop && typeof prop.stock === 'number' ? prop.stock : 8));
    const cat = (prop && prop.cat) || 'bread';
    const palettes = {
      bread: ['#d9a64f', '#b07a42', '#e8c878'],
      dairy: ['#e8eef4', '#9fd0e8', '#f4ead6'],
      produce: ['#c8443b', '#5b8f6a', '#e8b45a'],
      drinks: ['#3d6c99', '#5bd1c8', '#2f5d8a'],
      sweets: ['#e05a8f', '#8a5a3a', '#f4ead6'],
      home: ['#5b6f4a', '#8a939c', '#3d6c99']
    };
    const cols = palettes[cat] || palettes.bread;
    R(c, x + 2, y + h - 3, w - 4, 3, 'rgba(0,0,0,.2)');
    R(c, x + 2, y + 2, w - 4, h - 4, '#6a5a4a');
    R(c, x + 4, y + 4, w - 8, h - 8, '#8a7a66');
    for (let row = 0; row < 2; row++) {
      const ry = y + 7 + row * 12;
      R(c, x + 4, ry + 8, w - 8, 2, '#4a3a2e');
      for (let i = 0; i < 4; i++) {
        const idx = row * 4 + i;
        const px = x + 6 + i * 10;
        if (idx < Math.min(stock, 8)) {
          const col = cols[(i + row) % cols.length];
          if (cat === 'drinks' || cat === 'dairy') {
            R(c, px + 1, ry + 1, 5, 7, col);
            R(c, px + 2, ry - 1, 3, 2, shade(col, 0.15));
            R(c, px + 2, ry + 3, 3, 1, '#f4ead6');
          } else if (cat === 'produce') {
            ellipsePx(c, px + 3, ry + 5, 3, 3, col);
            R(c, px + 3, ry + 1, 1, 2, '#4a6b3a');
          } else {
            R(c, px, ry + 1, 6, 7, col);
            R(c, px, ry + 1, 6, 2, shade(col, 0.18));
            R(c, px + 2, ry + 3, 2, 2, '#f4ead6');
          }
        } else {
          R(c, px + 1, ry + 6, 5, 2, '#5e4e40');
        }
      }
    }
    R(c, x + 4, y + 4, w - 8, 1, '#a89880');
    // остаток на полке
    const badgeW = stock < 10 ? 15 : 20;
    R(c, x + w - badgeW - 2, y + 2, badgeW, 9, stock ? '#101720' : '#3a1414');
    c.save();
    c.font = '700 8px "Golos Text", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = stock ? '#ffe8b0' : '#ff8a7a';
    c.fillText(stock ? '×' + stock : '0', x + w - badgeW / 2 - 2, y + 6.5);
    c.restore();
    c.globalAlpha = 0.06 + 0.02 * Math.sin(time * 2 + x);
    R(c, x + 2, y + 2, w - 4, h - 4, '#ffffff');
    c.globalAlpha = 1;
  }
  function drawCheckout(c, x, y, time) {
    const w = 80, h = 32;
    R(c, x + 2, y + h - 3, w - 4, 3, 'rgba(0,0,0,.22)');
    R(c, x + 2, y + 12, w - 4, h - 14, '#8a7a66');
    R(c, x + 4, y + 14, w - 8, h - 18, '#a89880');
    // конвейер
    R(c, x + 4, y + 16, 38, 8, '#3a3f45');
    for (let i = 0; i < 8; i++) R(c, x + 6 + i * 5, y + 18, 2, 4, '#5a6068');
    // товар
    R(c, x + 10, y + 12, 8, 6, '#c8443b');
    R(c, x + 21, y + 11, 7, 7, '#e8b45a');
    // касса
    R(c, x + 46, y + 4, 26, 16, '#2f3a46');
    R(c, x + 48, y + 6, 22, 10, '#9fd0e8');
    R(c, x + 50, y + 8, 10, 1, '#5bd1c8');
    R(c, x + 50, y + 10, 14, 1, '#7fd4ff');
    R(c, x + 50, y + 12, 8, 1, '#ffd98a');
    R(c, x + 52, y + 20, 14, 8, '#3a2f28');
    for (let i = 0; i < 5; i++) R(c, x + 54 + i * 2, y + 22, 1, 1, '#e8ddc8');
    // сканер
    R(c, x + 40, y + 12, 4, 8, '#1b222c');
    const scan = 0.3 + 0.2 * Math.sin(time * 6);
    c.globalAlpha = scan;
    R(c, x + 40, y + 14, 4, 4, '#ff4a4a');
    c.globalAlpha = 1;
    // пакет
    R(c, x + 70, y + 18, 7, 8, '#e8eef4');
    R(c, x + 71, y + 20, 5, 1, '#c8d0d8');
  }
  function drawDisplay(c, x, y, time) {
    const w = 48, h = 32;
    R(c, x + 2, y + h - 3, w - 4, 3, 'rgba(0,0,0,.2)');
    R(c, x + 2, y + 8, w - 4, h - 10, '#6a5a4a');
    R(c, x + 4, y + 10, w - 8, h - 14, '#cfeefa');
    c.globalAlpha = 0.25;
    R(c, x + 5, y + 11, 8, h - 16, '#ffffff');
    c.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const px = x + 7 + i * 7;
      R(c, px, y + 18, 5, 6, ['#d9a64f', '#c8443b', '#e8b45a', '#5b8f6a', '#e05a8f'][i]);
      R(c, px, y + 16, 5, 2, '#f4ead6');
    }
    R(c, x + 2, y + 8, w - 4, 2, '#8a7a66');
  }
  function drawMoneyDrop(c, x, y, value, age, time) {
    const bob = Math.sin((time || 0) * 4 + x * 0.1) * 1.2;
    const fade = age > 21 ? 0.45 + 0.45 * Math.sin((time || 0) * 14) : 1;
    c.save();
    c.globalAlpha = Math.max(0.25, fade);
    c.translate(Math.round(x), Math.round(y + bob));
    R(c, -6, -3, 12, 6, '#2f6b3a');
    R(c, -5, -4, 11, 5, '#5fbf6a');
    R(c, -5, -2, 11, 1, '#2f6b3a');
    R(c, -4, -3, 3, 2, '#bff0b0');
    c.font = '700 5px "Pixelify Sans", "Golos Text", sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#1d4a26';
    c.fillText('$', 0, 1);
    c.globalAlpha = Math.max(0.1, fade * 0.35);
    c.strokeStyle = '#d8ffb0';
    c.lineWidth = 1;
    c.beginPath(); c.arc(0, 0, 8 + (age % 1) * 2, 0, Math.PI * 2); c.stroke();
    c.restore();
    if (value >= 20) {
      c.save();
      c.globalAlpha = fade;
      c.font = '700 6px "Pixelify Sans", "Golos Text", sans-serif';
      c.textAlign = 'center';
      c.fillStyle = 'rgba(8,14,21,.7)';
      c.fillText('$' + value, Math.round(x) + 1, Math.round(y + bob) - 8);
      c.fillStyle = '#c8ffb8';
      c.fillText('$' + value, Math.round(x), Math.round(y + bob) - 9);
      c.restore();
    }
  }
  function drawBarCounter(c, x, y, time) {
    const w = 112, h = 32;
    R(c, x + 2, y + h - 3, w - 4, 3, 'rgba(0,0,0,.35)');
    R(c, x + 2, y + 12, w - 4, h - 14, '#3a1e30');
    R(c, x + 4, y + 14, w - 8, h - 18, '#5a2f4a');
    R(c, x + 4, y + 14, w - 8, 2, '#8a4a6a');
    // полка с бутылками
    R(c, x + 6, y + 2, w - 12, 10, '#1a0f1a');
    const cycle = time % 12;
    const active = Math.floor(time / 12) % 10;
    for (let i = 0; i < 10; i++) {
      const px = x + 9 + i * 9;
      const col = ['#3d6c99', '#5b8f6a', '#8a5a3a', '#c8443b', '#e8b45a', '#8a2a5a'][i % 6];
      let fill = 1;
      if (i === active) fill = cycle < 4 ? cycle / 4 : 0;
      const fh = Math.round(6 * fill);
      // пустая бутылка
      R(c, px, y + 4, 5, 7, '#120a12');
      R(c, px + 1, y + 2, 3, 2, '#e8e2d8');
      R(c, px + 1, y + 2, 3, 1, '#8a7a6a');
      if (fh > 0) {
        R(c, px + 1, y + 11 - fh, 3, fh, col);
        R(c, px + 1, y + 11 - fh, 1, fh, shade(col, 0.22));
        P(c, px + 3, y + 11 - fh, '#fff0d8');
      }
      // стекло
      R(c, px, y + 4, 1, 7, '#2a1a2a');
      R(c, px + 4, y + 4, 1, 7, '#2a1a2a');
      R(c, px, y + 10, 5, 1, '#4a3a4a');
      if (i === active && cycle < 4 && Math.sin(time * 8 + i) > 0.2) P(c, px + 2, y + 8 - Math.round(fh / 2), '#d8f0ff');
    }
    // стойка и стаканы
    R(c, x + 6, y + 16, w - 12, 3, '#8a4a6a');
    for (let i = 0; i < 5; i++) {
      R(c, x + 14 + i * 18, y + 10, 4, 5, '#cfeefa');
      R(c, x + 14 + i * 18, y + 15, 4, 1, '#9fd0e8');
    }
    // неон
    c.globalAlpha = 0.25 + 0.12 * Math.sin(time * 4 + x);
    R(c, x + 32, y - 4, 48, 5, '#e05a8f');
    c.globalAlpha = 1;
    drawSignText(c, 'BAR', x + 56, y - 2, 44, '#ffe2f0', 7);
  }
  function drawBarStool(c, x, y, time) {
    R(c, x + 2, y + 13, 12, 2, 'rgba(0,0,0,.25)');
    R(c, x + 4, y + 6, 2, 8, '#3a2a20');
    R(c, x + 10, y + 6, 2, 8, '#3a2a20');
    R(c, x + 2, y + 3, 12, 4, '#8a2a5a');
    R(c, x + 3, y + 2, 10, 1, '#c05a8a');
    R(c, x + 6, y + 7, 4, 1, '#2a1a20');
  }

  function drawDanceFloor(c, x, y, time) {
    const W = 80, H = 80;
    R(c, x, y, W, H, '#141426');
    for (let gy = 0; gy < 8; gy++) for (let gx = 0; gx < 8; gx++) {
      const on = (gx + gy + Math.floor(time * 4)) % 4 === 0;
      const col = (gx + gy) % 2 ? '#241e3a' : '#1c1830';
      R(c, x + gx * 10, y + gy * 10, 9, 9, col);
      if (on) {
        c.globalAlpha = 0.18 + 0.12 * Math.sin(time * 5 + gx + gy);
        R(c, x + gx * 10, y + gy * 10, 9, 9, '#5ad8ff');
        c.globalAlpha = 1;
      }
    }
    c.globalAlpha = 0.18;
    ellipsePx(c, x + 20, y + 20, 26, 18, '#e05a8f');
    ellipsePx(c, x + 60, y + 50, 28, 18, '#5ad8ff');
    c.globalAlpha = 1;
    const crowd = [
      [x + 12, y + 18], [x + 30, y + 30], [x + 48, y + 16],
      [x + 64, y + 38], [x + 22, y + 56], [x + 56, y + 62], [x + 40, y + 46]
    ];
    for (let i = 0; i < crowd.length; i++) {
      const bob = Math.sin(time * 3 + i * 1.3) * 2;
      const cx = crowd[i][0], cy = crowd[i][1] + bob;
      c.globalAlpha = 0.32;
      ellipsePx(c, cx, cy - 8, 3, 3, i % 2 ? '#c87aa8' : '#7ac8e8');
      R(c, cx - 3, cy - 5, 6, 9, i % 2 ? '#3a2a4a' : '#2a3a4a');
      R(c, cx - 6, cy - 2 + Math.sin(time * 4 + i) * 2, 3, 1, '#5ad8ff');
      R(c, cx + 3, cy - 2 - Math.sin(time * 4 + i) * 2, 3, 1, '#e05a8f');
      c.globalAlpha = 1;
    }
    R(c, x, y, W, 2, '#4a356e');
    R(c, x, y + H - 2, W, 2, '#0b0b14');
  }

  function drawStripStage(c, x, y, time) {
    const W = 96, H = 64;
    R(c, x, y, W, H, '#2a1a2e');
    R(c, x + 2, y + 2, W - 4, H - 8, '#3a2038');
    // задник
    R(c, x + 4, y + 2, W - 8, 28, '#1a1020');
    for (let i = 0; i < 6; i++) {
      R(c, x + 6 + i * 14, y + 4, 10, 24, i % 2 ? '#2a1830' : '#3a1a3a');
    }
    // софиты
    c.globalAlpha = 0.2 + 0.1 * Math.sin(time * 3);
    ellipsePx(c, x + 28, y + 16, 18, 10, '#ff8ac8');
    ellipsePx(c, x + 66, y + 16, 18, 10, '#8ad8ff');
    c.globalAlpha = 1;
    // сцена
    R(c, x + 2, y + 40, W - 4, 12, '#5a2f4a');
    R(c, x + 2, y + 40, W - 4, 2, '#8a4a6a');
    R(c, x + 2, y + 52, W - 4, 6, '#241018');
    // лампы по краю
    for (let i = 0; i < 9; i++) {
      const col = (i + Math.floor(time * 4)) % 3;
      R(c, x + 4 + i * 10, y + 54, 3, 3, col === 0 ? '#ffd98a' : col === 1 ? '#ff5a8a' : '#5ad8ff');
    }
  }

  function drawPole(c, x, y, time) {
    R(c, x + 6, y + 2, 4, 28, '#8a939c');
    R(c, x + 6, y + 2, 1, 28, '#d8e0e8');
    R(c, x + 9, y + 2, 1, 28, '#5a6468');
    R(c, x + 4, y + 29, 8, 3, '#2a3034');
    R(c, x + 3, y + 31, 10, 2, '#1b2024');
    c.globalAlpha = 0.18 + 0.12 * Math.sin(time * 4 + x);
    R(c, x + 6, y + 4, 4, 12, '#fff0f8');
    c.globalAlpha = 1;
  }

  function drawSlotMachine(c, x, y, time) {
    // корпус
    R(c, x + 2, y + 2, 28, 28, '#2a1020');
    R(c, x + 3, y + 3, 26, 26, '#4a1a3a');
    R(c, x + 3, y + 3, 26, 2, '#8a3a6a');
    R(c, x + 3, y + 26, 26, 3, '#1a0a14');
    // экран
    R(c, x + 5, y + 6, 22, 12, '#1a1020');
    R(c, x + 6, y + 7, 20, 10, '#2a1a2a');
    const sym = ['#e05a5a', '#e8c45a', '#8a5ad8', '#5ad88a', '#e08a5a'];
    for (let i = 0; i < 3; i++) {
      const idx = (Math.floor(time * 4) + i) % sym.length;
      R(c, x + 7 + i * 6, y + 8, 5, 8, sym[idx]);
      R(c, x + 8 + i * 6, y + 9, 3, 3, '#fff0d8');
    }
    R(c, x + 5, y + 6, 22, 1, '#8a3a6a');
    // надпись
    drawSignText(c, 'FRUIT', x + 16, y + 21, 24, '#ffd98a', 5);
    // монетоприёмник
    R(c, x + 10, y + 23, 8, 3, '#c8a040');
    R(c, x + 12, y + 24, 4, 1, '#2a1a10');
    // рычаг
    R(c, x + 27, y + 9, 2, 12, '#8a939c');
    ellipsePx(c, x + 28, y + 8, 2, 2, '#e05a5a');
    // лампы
    for (let i = 0; i < 5; i++) {
      const on = (Math.floor(time * 6) + i) % 3 === 0;
      R(c, x + 4 + i * 5, y + 20, 2, 2, on ? '#ffe8a0' : '#6a3a2a');
    }
  }

  function drawDjBooth(c, x, y, time) {
    const W = 80, H = 32;
    R(c, x, y + 8, W, H - 10, '#1a1a2a');
    R(c, x + 2, y + 10, W - 4, H - 14, '#2a2a3e');
    R(c, x + 2, y + 10, W - 4, 2, '#5ad8ff');
    // вертушки
    for (let i = 0; i < 2; i++) {
      const cx = x + 18 + i * 30;
      ellipsePx(c, cx, y + 18, 8, 5, '#0e0e18');
      ellipsePx(c, cx, y + 18, 6, 4, '#3a3a4e');
      ellipsePx(c, cx, y + 18, 2, 1, '#e05a8f');
      c.globalAlpha = 0.25;
      ellipsePx(c, cx, y + 18, 7, 4, '#5ad8ff');
      c.globalAlpha = 1;
    }
    // эквалайзер
    for (let i = 0; i < 8; i++) {
      const h = 3 + Math.abs(Math.sin(time * 4 + i)) * 8;
      R(c, x + 48 + i * 4, y + 26 - h, 2, h, i % 2 ? '#5ad8ff' : '#e05a8f');
    }
    drawSignText(c, 'DJ', x + 40, y + 4, 20, '#5ad8ff', 6);
  }

  function drawSpeaker(c, x, y, time) {
    R(c, x + 1, y + 1, 14, 46, '#14141e');
    R(c, x + 2, y + 2, 12, 44, '#22222e');
    ellipsePx(c, x + 8, y + 16, 5, 5, '#0c0c12');
    ellipsePx(c, x + 8, y + 32, 4, 4, '#0c0c12');
    c.globalAlpha = 0.2 + 0.1 * Math.sin(time * 6 + x);
    ellipsePx(c, x + 8, y + 16, 3, 3, '#5ad8ff');
    c.globalAlpha = 1;
  }

  function drawShowerHead(c, x, y, time) {
    // кафель
    R(c, x, y, 16, 32, '#4a555a');
    R(c, x, y, 16, 1, '#68747a');
    R(c, x, y, 1, 32, '#5a666c');
    for (let i = 0; i < 4; i++) R(c, x + 2, y + 3 + i * 7, 12, 1, '#3a4448');
    // труба и лейка
    R(c, x + 7, y, 2, 10, '#9aa4aa');
    R(c, x + 5, y + 10, 6, 3, '#c8d0d6');
    R(c, x + 4, y + 12, 8, 2, '#8a949a');
    R(c, x + 6, y + 13, 4, 1, '#5a6468');
    // вода
    c.globalAlpha = 0.35 + 0.1 * Math.sin(time * 8 + x);
    for (let i = 0; i < 3; i++) {
      const dy = (time * 55 + i * 7) % 16;
      R(c, x + 5 + i * 2, y + 14 + dy, 1, 3, '#bfe8ff');
    }
    c.globalAlpha = 1;
    R(c, x + 3, y + 30, 10, 1, '#8ab8d0');
  }

  function drawRug(c, x, y, w, h) {
    const W = w * 16, H = h * 16;
    // мягкая тень по краю
    R(c, x + 3, y + 3, W - 6, H - 6, 'rgba(50,18,20,.18)');
    // поле ковра
    R(c, x, y, W, H, '#7a2f3a');
    R(c, x + 2, y + 2, W - 4, H - 4, '#8c3a46');
    // светлая кайма
    R(c, x + 5, y + 5, W - 10, H - 10, '#d8b98a');
    R(c, x + 7, y + 7, W - 14, H - 14, '#8c3a46');
    // внутреннее поле
    R(c, x + 9, y + 9, W - 18, H - 18, '#a34b56');
    R(c, x + 9, y + 9, W - 18, 1, '#b8606a');
    // ромб-медальон
    const cx = x + Math.round(W / 2), cy = y + Math.round(H / 2);
    for (let i = 0; i < 5; i++) {
      const ww = 6 + i * 4;
      R(c, cx - ww / 2, cy - 10 + i * 4, ww, 2, i % 2 ? '#d8b98a' : '#c8707a');
    }
    R(c, cx - 2, cy - 2, 4, 4, '#e8c88a');
    // угловые мотивы
    const corner = (px, py) => {
      R(c, px, py, 5, 1, '#d8b98a');
      R(c, px, py, 1, 5, '#d8b98a');
      P(c, px + 2, py + 2, '#c8707a');
    };
    corner(x + 12, y + 12);
    corner(x + W - 17, y + 12);
    corner(x + 12, y + H - 17);
    corner(x + W - 17, y + H - 17);
    // бахрома по бокам
    for (let i = 0; i < Math.floor(H / 8); i++) {
      R(c, x - 3, y + 4 + i * 8, 4, 2, '#d8c8a0');
      R(c, x + W - 1, y + 4 + i * 8, 4, 2, '#d8c8a0');
    }
  }
  function drawChandelier(c, x, y, time) {
    const cx = x + 16;
    R(c, cx - 1, y - 2, 2, 10, '#8a6a3a');
    ellipsePx(c, cx, y + 8, 9, 4, '#c8a050');
    ellipsePx(c, cx, y + 8, 6, 2, '#e8c870');
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI + i * Math.PI / 4;
      const ax = cx + Math.cos(a) * 12;
      const ay = y + 12 + Math.sin(a) * 4;
      R(c, cx, y + 10, 1, 4, '#c8a050');
      ellipsePx(c, ax, ay, 2, 2, '#ffe8a0');
      R(c, ax - 1, ay - 3, 2, 3, '#fff4d8');
    }
    c.globalAlpha = 0.15 + 0.04 * Math.sin(time * 3);
    ellipsePx(c, cx, y + 18, 24, 14, '#ffe8b0');
    c.globalAlpha = 1;
    for (let i = 0; i < 4; i++) P(c, cx - 6 + i * 4, y + 16 + (i % 2), '#fff8e0');
  }
  function drawNightstand(c, x, y) {
    R(c, x + 1, y + 10, 14, 20, '#6a4a32');
    R(c, x + 2, y + 11, 12, 18, '#8a6242');
    R(c, x + 2, y + 11, 12, 1, '#a87a50');
    R(c, x + 3, y + 13, 10, 2, '#5a3a26');
    R(c, x + 3, y + 19, 10, 2, '#5a3a26');
    R(c, x + 6, y + 16, 4, 1, '#d8c060');
    R(c, x + 6, y + 22, 4, 1, '#d8c060');
    // лампа
    R(c, x + 7, y + 4, 2, 6, '#c8a050');
    ellipsePx(c, x + 8, y + 3, 4, 2, '#f4ead6');
    c.globalAlpha = 0.2;
    ellipsePx(c, x + 8, y + 3, 7, 4, '#ffe8b0');
    c.globalAlpha = 1;
    // ваза
    R(c, x + 11, y + 6, 2, 4, '#5ad8ff');
  }
  function drawArmchair(c, x, y) {
    R(c, x + 3, y + 4, 26, 24, '#6a2a5a');
    R(c, x + 4, y + 2, 24, 10, '#8a3a72');
    R(c, x + 4, y + 2, 24, 2, '#a85a92');
    R(c, x + 1, y + 10, 5, 16, '#7a2a62');
    R(c, x + 26, y + 10, 5, 16, '#7a2a62');
    R(c, x + 6, y + 14, 20, 12, '#9a4a82');
    R(c, x + 8, y + 16, 16, 8, '#b05a9a');
    R(c, x + 6, y + 26, 20, 3, '#3a1a30');
    R(c, x + 8, y + 29, 2, 2, '#4a2a20');
    R(c, x + 22, y + 29, 2, 2, '#4a2a20');
    for (let i = 0; i < 4; i++) P(c, x + 10 + i * 4, y + 8, '#c87aa8');
  }
  function drawFloorLamp(c, x, y, time) {
    R(c, x + 6, y + 14, 4, 18, '#8a6a3a');
    R(c, x + 6, y + 14, 1, 18, '#c8a050');
    R(c, x + 3, y + 31, 10, 2, '#5a4a2a');
    R(c, x + 3, y + 2, 10, 8, '#f4e8c8');
    R(c, x + 2, y + 10, 12, 2, '#c8a050');
    R(c, x + 4, y + 2, 8, 1, '#fff8e0');
    c.globalAlpha = 0.18 + 0.04 * Math.sin(time * 2);
    ellipsePx(c, x + 8, y + 8, 14, 12, '#ffe8b0');
    c.globalAlpha = 1;
  }
  function drawWardrobe(c, x, y, prop) {
    const W = Math.max(16, ((prop && prop.w) || 2) * 16);
    const H = Math.max(16, ((prop && prop.h) || 3) * 16);
    R(c, x + 2, y + H - 2, W - 4, 3, 'rgba(0,0,0,.22)');
    R(c, x + 2, y + 2, W - 4, H - 5, '#7a5232');
    R(c, x + 2, y + 2, W - 4, 2, '#a07c50');
    R(c, x + 2, y + 2, 2, H - 5, '#5e3f28');
    const half = (W - 10) / 2;
    R(c, x + 5, y + 5, half, H - 11, '#8a6242');
    R(c, x + 7 + half, y + 5, half, H - 11, '#8a6242');
    R(c, x + 5, y + 5, half, 1, '#b08a5a');
    R(c, x + 7 + half, y + 5, half, 1, '#b08a5a');
    R(c, x + 5 + half - 2, y + Math.round(H / 2), 2, 6, '#e8b45a');
    R(c, x + 7 + half + 1, y + Math.round(H / 2), 2, 6, '#e8b45a');
    R(c, x + 7, y + 7, Math.max(4, half - 5), Math.round(H * 0.4), '#bfe4f0');
    R(c, x + 8, y + 8, 2, Math.round(H * 0.35), '#e8f7fc');
    R(c, x + 2, y, W - 4, 3, '#5e3f28');
    R(c, x + 2, y, W - 4, 1, '#8a6242');
  }

  function drawBookshelf(c, x, y) {
    R(c, x + 1, y + 2, 30, 30, '#4a3020');
    R(c, x + 2, y + 3, 28, 28, '#6a4a32');
    for (let s = 0; s < 3; s++) {
      R(c, x + 2, y + 4 + s * 9, 28, 1, '#3a2214');
      for (let i = 0; i < 6; i++) {
        const col = ['#3d6c99', '#c8443b', '#5b8f6a', '#e8b45a', '#8a5a9a', '#d8d0b8'][(i + s) % 6];
        R(c, x + 4 + i * 4, y + 5 + s * 9 - (i % 2), 3, 7, col);
      }
    }
    R(c, x + 3, y + 24, 8, 4, '#2a1a10');
    ellipsePx(c, x + 7, y + 22, 4, 4, '#4a8a5a');
    R(c, x + 6, y + 24, 2, 3, '#3a6a4a');
  }
  function drawAquarium(c, x, y, time) {
    R(c, x, y, 48, 32, '#1a2a30');
    R(c, x + 2, y + 2, 44, 28, '#2a5a70');
    R(c, x + 3, y + 3, 42, 25, '#3a7a90');
    R(c, x + 3, y + 3, 42, 2, '#7ac8e0');
    R(c, x + 3, y + 24, 42, 4, '#c8b080');
    // водоросли
    for (let i = 0; i < 4; i++) {
      const sx = x + 8 + i * 10;
      R(c, sx, y + 16, 2, 9, '#3a8a5a');
      R(c, sx + 1, y + 14 + Math.sin(time * 2 + i) * 1, 1, 3, '#5ab87a');
    }
    // рыбы
    for (let i = 0; i < 3; i++) {
      const fx = x + 8 + ((time * (12 + i * 3) + i * 14) % 30);
      const fy = y + 9 + (i % 2) * 7;
      const dir = Math.cos(time * 1.3 + i) > 0 ? 1 : -1;
      R(c, fx, fy, 4, 2, ['#e8a05a', '#e05a8a', '#5ad8ff'][i]);
      R(c, fx + (dir > 0 ? 4 : -1), fy + 1, 1, 1, '#e8a05a');
      P(c, fx + (dir > 0 ? 3 : 0), fy + 1, '#1a1a1a');
    }
    // пузыри
    for (let i = 0; i < 4; i++) {
      const by = y + 22 - ((time * 8 + i * 6) % 18);
      P(c, x + 34 + i * 3, by, '#c8f0ff');
    }
    R(c, x, y, 48, 1, '#8a939c');
    R(c, x, y + 31, 48, 1, '#4a5256');
  }
  function drawPainting(c, x, y, variant) {
    R(c, x, y, 32, 16, '#3a2a1a');
    R(c, x + 1, y + 1, 30, 14, variant === 'sunset' ? '#e8a05a' : variant === 'portrait' ? '#3a2a3a' : '#1a1a2a');
    if (variant === 'sunset') {
      for (let i = 0; i < 5; i++) R(c, x + 2, y + 2 + i * 2, 28, 2, ['#8a4a6a', '#b85a6a', '#e88a6a', '#f4b07a', '#ffd8a0'][i]);
      ellipsePx(c, x + 22, y + 8, 4, 4, '#ffe0a0');
      R(c, x + 3, y + 10, 8, 4, '#4a3a4a');
      R(c, x + 12, y + 11, 6, 3, '#3a2a3a');
    } else if (variant === 'portrait') {
      R(c, x + 8, y + 4, 16, 10, '#5a4a5a');
      ellipsePx(c, x + 16, y + 7, 5, 5, '#e8bb91');
      R(c, x + 12, y + 12, 8, 2, '#8a2a44');
    } else {
      R(c, x + 4, y + 3, 9, 9, '#e05a8a');
      R(c, x + 14, y + 5, 7, 7, '#5ad8ff');
      R(c, x + 21, y + 2, 6, 10, '#e8c45a');
      R(c, x + 8, y + 10, 12, 2, '#8a5ad8');
    }
    R(c, x + 1, y + 1, 30, 1, '#e8c45a');
    R(c, x + 1, y + 14, 30, 1, '#e8c45a');
    R(c, x + 1, y + 1, 1, 14, '#e8c45a');
    R(c, x + 30, y + 1, 1, 14, '#e8c45a');
  }

  function drawLockers(c, x, y) {    R(c, x, y, 32, 32, '#3a4448');
    R(c, x + 1, y + 1, 14, 30, '#5a666c');
    R(c, x + 17, y + 1, 14, 30, '#4e5a60');
    R(c, x + 1, y + 1, 14, 1, '#7a868c');
    R(c, x + 17, y + 1, 14, 1, '#7a868c');
    for (let i = 0; i < 4; i++) {
      R(c, x + 4, y + 5 + i * 3, 8, 1, '#3a4448');
      R(c, x + 20, y + 5 + i * 3, 8, 1, '#3a4448');
    }
    R(c, x + 12, y + 16, 2, 3, '#d8c060');
    R(c, x + 18, y + 16, 2, 3, '#d8c060');
    R(c, x + 15, y, 2, 32, '#2a3034');
  }
  function drawQuestBoard(c, x, y, time) {
    R(c, x + 2, y + 26, 28, 3, 'rgba(0,0,0,.3)');
    R(c, x + 2, y + 2, 28, 24, '#5e4128');
    R(c, x + 4, y + 4, 24, 20, '#8a6242');
    for (let i = 0; i < 4; i++) {
      const px = x + 6 + (i % 2) * 12;
      const py = y + 6 + Math.floor(i / 2) * 9;
      R(c, px, py, 9, 7, '#f4ead6');
      R(c, px + 1, py + 1, 7, 1, '#3a2a20');
      R(c, px + 1, py + 3, 5, 1, '#3a2a20');
      R(c, px + 1, py + 5, 6, 1, '#3a2a20');
      P(c, px + 4, py, '#c8443b');
    }
    drawSignText(c, 'ЗАКАЗЫ', x + 16, y + 18, 26, '#ffe8b0', 5);
  }
  function drawNeonSign(c, x, y, time) {
    c.globalAlpha = 0.2 + 0.1 * Math.sin(time * 3 + x);
    R(c, x, y + 2, 64, 10, '#e05a8f');
    c.globalAlpha = 1;
    R(c, x + 2, y + 3, 60, 8, '#1a0f1a');
    drawSignText(c, 'УФА · BAR', x + 32, y + 7, 58, '#ff9ac0', 7);
  }
  function drawBakeryCounter(c, x, y, time) {
    const w = 96, h = 32;
    R(c, x + 2, y + h - 3, w - 4, 3, 'rgba(0,0,0,.2)');
    R(c, x + 2, y + 12, w - 4, h - 14, '#8a5a3a');
    R(c, x + 4, y + 14, w - 8, h - 18, '#c9a06a');
    R(c, x + 4, y + 14, w - 8, 2, '#e0c08a');
    // витрина с выпечкой
    R(c, x + 6, y + 6, 52, 9, '#cfeefa');
    for (let i = 0; i < 6; i++) {
      const px = x + 8 + i * 8;
      R(c, px, y + 8, 6, 5, ['#d9a64f', '#e8b45a', '#c8783b', '#e05a8f', '#b07a42', '#e8c878'][i]);
      R(c, px, y + 7, 6, 1, '#f4ead6');
    }
    // касса
    R(c, x + 70, y + 3, 20, 9, '#2f3a46');
    R(c, x + 72, y + 5, 16, 5, '#9fd0e8');
    R(c, x + 74, y + 6, 7, 1, '#5bd1c8');
    R(c, x + 74, y + 8, 10, 1, '#7fd4ff');
    // тарелка с тортом
    R(c, x + 62, y + 8, 6, 4, '#f4ead6');
    R(c, x + 63, y + 5, 4, 4, '#e05a8f');
    R(c, x + 63, y + 4, 4, 1, '#fff0f8');
    c.globalAlpha = 0.06 + 0.02 * Math.sin(time * 2 + x);
    R(c, x + 2, y + 2, w - 4, h - 4, '#ffffff');
    c.globalAlpha = 1;
  }
  function drawOven(c, x, y, time) {
    R(c, x + 2, y + 29, 44, 3, 'rgba(0,0,0,.2)');
    R(c, x + 2, y + 2, 44, 28, '#8a5a3a');
    for (let i = 0; i < 3; i++) R(c, x + 4, y + 5 + i * 8, 40, 1, '#6f4528');
    R(c, x + 8, y + 10, 32, 16, '#2a1a12');
    const fire = Math.sin(time * 5) * 2;
    R(c, x + 12, y + 18 + fire, 24, 6 - fire, '#c8443b');
    R(c, x + 15, y + 17 + fire, 18, 4, '#e8b45a');
    R(c, x + 19, y + 16 + fire, 10, 3, '#ffe2a0');
    R(c, x + 6, y + 7, 36, 3, '#c9a06a');
    R(c, x + 18, y + 3, 12, 3, '#3a2a20');
  }
  function drawMixingTable(c, x, y, time) {
    R(c, x + 2, y + 29, 44, 3, 'rgba(0,0,0,.2)');
    R(c, x + 2, y + 12, 44, 4, '#c9a06a');
    R(c, x + 4, y + 16, 3, 13, '#8a5a3a');
    R(c, x + 41, y + 16, 3, 13, '#8a5a3a');
    // миска
    ellipsePx(c, x + 24, y + 8, 13, 5, '#8a939c');
    ellipsePx(c, x + 24, y + 7, 11, 4, '#c9d0d8');
    R(c, x + 16, y + 4, 16, 3, '#f4ead6');
    // мука/яйца
    R(c, x + 5, y + 6, 7, 8, '#e8ddc8');
    R(c, x + 6, y + 4, 5, 2, '#b8a888');
    R(c, x + 37, y + 7, 4, 5, '#f4ead6');
    R(c, x + 38, y + 8, 2, 2, '#e8b45a');
  }
  function drawBakeryDisplay(c, x, y, time) {
    const w = 64, h = 32;
    R(c, x + 2, y + h - 3, w - 4, 3, 'rgba(0,0,0,.2)');
    R(c, x + 2, y + 8, w - 4, h - 10, '#8a5a3a');
    R(c, x + 4, y + 10, w - 8, h - 14, '#cfeefa');
    for (let i = 0; i < 5; i++) {
      const px = x + 8 + i * 10;
      ellipsePx(c, px + 4, y + 21, 5, 4, ['#e05a8f', '#d9a64f', '#c8783b', '#b07a42', '#e8b45a'][i]);
      R(c, px + 2, y + 17, 5, 2, '#f4ead6');
    }
    R(c, x + 2, y + 8, w - 4, 2, '#c9a06a');
    c.globalAlpha = 0.08 + 0.02 * Math.sin(time * 2 + x);
    R(c, x + 4, y + 10, w - 8, h - 14, '#ffffff');
    c.globalAlpha = 1;
  }
  function drawHandCart(c, x, y, dir, time) {
    const hor = dir === 'left' || dir === 'right';
    ellipsePx(c, x, y + 2, 13, 4, 'rgba(0,0,0,.22)');
    // платформа и колёса
    R(c, x - 10, y - 4, 20, 7, '#3a3f45');
    R(c, x - 8, y - 3, 16, 4, '#5a6068');
    ellipsePx(c, x - 7, y + 4, 3, 3, '#1a1a1a');
    ellipsePx(c, x + 7, y + 4, 3, 3, '#1a1a1a');
    // коробки
    R(c, x - 8, y - 12, 7, 8, '#b07a42');
    R(c, x - 1, y - 14, 8, 10, '#c89a62');
    R(c, x + 7, y - 10, 5, 6, '#a06a3a');
    R(c, x - 7, y - 11, 5, 1, '#f4ead6');
    R(c, x, y - 13, 6, 1, '#f4ead6');
    R(c, x + 8, y - 9, 3, 1, '#f4ead6');
    // ручка
    R(c, x + (hor ? 9 : -11), y - 20, 2, 17, '#8a939c');
    R(c, x + (hor ? 6 : -11), y - 20, 5, 2, '#8a939c');
    c.globalAlpha = 0.08 + 0.03 * Math.sin(time * 3);
    R(c, x - 10, y - 14, 20, 18, '#ffffff');
    c.globalAlpha = 1;
  }

  function drawStoreCashier(c, x, y, time) {
    const look = {
      skin: '#e8bb91', hair: '#3b2a20', hairStyle: 'short',
      coat: '#2f5d8a', hat: '#2f3a52', hatType: 'cap',
      pants: '#2a3442', noStar: true
    };
    drawPerson(c, x * 16 + 8, y * 16 + 14, look, 'down', 0, 1);
    // бейдж кассира
    R(c, x * 16 + 4, y * 16 + 8, 8, 2, '#e8b45a');
    R(c, x * 16 + 6, y * 16 + 8, 4, 1, '#2f4a7a');
  }
  function drawStockCart(c, x, y, time) {
    R(c, x + 2, y + 26, 28, 3, 'rgba(0,0,0,.2)');
    R(c, x + 4, y + 8, 24, 16, '#8a939c');
    R(c, x + 6, y + 10, 20, 12, '#b8c0c8');
    for (let i = 0; i < 3; i++) {
      R(c, x + 7 + i * 6, y + 4, 5, 7, ['#c8443b', '#e8b45a', '#3d6c99'][i]);
      R(c, x + 7 + i * 6, y + 4, 5, 1, '#f4ead6');
    }
    R(c, x + 2, y + 22, 2, 6, '#3a3f45');
    R(c, x + 28, y + 22, 2, 6, '#3a3f45');
    R(c, x + 4, y + 28, 4, 2, '#1a1a1a');
    R(c, x + 24, y + 28, 4, 2, '#1a1a1a');
    R(c, x + 28, y + 10, 4, 2, '#3a3f45');
  }
  function drawFreezer(c, x, y, time) {
    R(c, x + 2, y + 29, 28, 3, 'rgba(0,0,0,.2)');
    R(c, x + 2, y + 2, 28, 28, '#4a5a6a');
    R(c, x + 4, y + 4, 24, 24, '#cfeefa');
    c.globalAlpha = 0.3;
    R(c, x + 5, y + 5, 7, 22, '#ffffff');
    c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      R(c, x + 8 + i * 7, y + 12, 4, 10, ['#e8eef4', '#9fd0e8', '#f4ead6'][i]);
      R(c, x + 8 + i * 7, y + 10, 4, 2, '#5b8f6a');
    }
    R(c, x + 2, y + 2, 28, 2, '#8a939c');
    R(c, x + 26, y + 15, 1, 6, '#8a939c');
  }

  /* --- мебель в 2x детализации (1 пиксель = 1 пиксель экрана) --- */
  function fineBegin(c, x, y) { c.save(); c.scale(0.5, 0.5); c.translate(x * 2, y * 2); }
  function fineEnd(c) { c.restore(); }

  /* мебель-студия из референса: 1:1 к персонажам */
  function drawBedFine(c, x, y, prop) {
    const W = (prop.w || 5) * 32, H = (prop.h || 5) * 32;
    fineBegin(c, x, y);
    R(c, 8, H - 6, W - 16, 6, 'rgba(0,0,0,.22)');
    R(c, 5, 6, W - 10, H - 12, '#3f2a1c');
    R(c, 5, 6, W - 10, 2, '#5c3f2a');
    const hh = Math.round(H * 0.18);
    R(c, 9, 5, W - 18, hh, '#553521');
    R(c, 9, 5, W - 18, 2, '#7a5236');
    R(c, 9, 5 + hh - 2, W - 18, 2, '#3a2416');
    for (let i = 0; i < 7; i++) {
      const bx = 13 + i * ((W - 28) / 6);
      P(c, bx, 8 + hh * 0.4, '#2e1c11');
      P(c, bx + 1, 9 + hh * 0.4, '#8a6242');
      P(c, bx, 8 + hh * 0.72, '#2e1c11');
    }
    const my = 5 + hh;
    R(c, 12, my, W - 24, H - my - 12, '#f0e8d6');
    R(c, 12, my, W - 24, 2, '#fbf5e6');
    const pw = Math.round((W - 46) / 2), ph = Math.max(12, Math.round(H * 0.15));
    R(c, 18, my + 5, pw, ph, '#e8e2d2');
    R(c, 18, my + 5, pw, 2, '#f6f1e4');
    R(c, 18 + pw - 1, my + 5, 1, ph, '#c9c2b0');
    R(c, W - 18 - pw, my + 5, pw, ph, '#e8e2d2');
    R(c, W - 18 - pw, my + 5, pw, 2, '#f6f1e4');
    R(c, W - 19, my + 5, 1, ph, '#c9c2b0');
    R(c, Math.round(W / 2) - 9, my + 9, 18, 12, '#9aa4a0');
    R(c, Math.round(W / 2) - 9, my + 9, 18, 2, '#b4bcb8');
    const by = my + Math.round((H - my) * 0.46);
    R(c, 10, by, W - 20, H - by - 10, '#b6a47c');
    R(c, 10, by, W - 20, 2, '#cbbc94');
    for (let i = 0; i < 5; i++) R(c, 12, by + 7 + i * 5, W - 24, 1, i % 2 ? '#a8946c' : '#c2b28a');
    R(c, 11, by - 3, W - 22, 5, '#ded4b8');
    R(c, 11, by - 3, W - 22, 1, '#f2ead2');
    R(c, 24, H - 32, W - 48, 12, '#8a9a92');
    R(c, 24, H - 32, W - 48, 2, '#a4b2aa');
    for (let i = 0; i < 6; i++) P(c, 28 + i * 10, H - 26, '#d8ded6');
    R(c, 10, H - 5, 6, 5, '#2e1e14');
    R(c, W - 16, H - 5, 6, 5, '#2e1e14');
    fineEnd(c);
  }

  function drawTVFine(c, x, y, prop, time) {
    const W = (prop.w || 6) * 32, H = (prop.h || 3) * 32;
    const t = time || 0;
    fineBegin(c, x, y);
    R(c, 4, H - 4, W - 8, 4, 'rgba(0,0,0,.2)');
    const sw = Math.round(W * 0.66), sx = Math.round((W - sw) / 2), sy = 0, sh = Math.round(H * 0.52);
    R(c, sx - 3, sy - 2, sw + 6, sh + 4, '#0c0f13');
    R(c, sx, sy, sw, sh, '#181d24');
    R(c, sx + 2, sy + 2, sw - 4, sh - 4, '#090d12');
    c.globalAlpha = 0.07 + 0.02 * Math.sin(t * 1.6);
    R(c, sx + 6, sy + 4, Math.round(sw * 0.42), 2, '#9fc8e8');
    R(c, sx + 12, sy + 8, Math.round(sw * 0.2), 2, '#9fc8e8');
    c.globalAlpha = 1;
    const cy = Math.round(H * 0.55), ch = H - cy - 6;
    R(c, 4, cy, W - 8, ch, '#3b2a1e');
    R(c, 4, cy, W - 8, 3, '#6a4a33');
    R(c, 4, cy + ch - 3, W - 8, 3, '#241811');
    const bays = 6, bw = (W - 14) / bays;
    const cols = ['#c8443b', '#3d6c99', '#5b8f6a', '#e8b45a', '#8a5a9a', '#d8d0b8'];
    for (let i = 0; i < bays; i++) {
      const bx = 7 + i * bw;
      R(c, bx, cy + 6, bw - 3, ch - 14, '#241811');
      for (let j = 0; j < 4; j++) {
        const bh2 = Math.max(5, ch - 18 - (j % 2) * 2);
        R(c, bx + 2 + j * 3, cy + 6 + (ch - 14 - bh2), 2, bh2, cols[(i + j) % 6]);
      }
      R(c, bx + 2, cy + 6 + (ch - 18), 2, 2, i % 2 ? '#f4ead6' : '#e8b45a');
    }
    R(c, Math.round(W * 0.3), cy - 6, Math.round(W * 0.4), 5, '#2c3036');
    R(c, Math.round(W * 0.3), cy - 6, Math.round(W * 0.4), 1, '#4a5058');
    R(c, W - 18, cy - 9, 8, 9, '#22262b');
    P(c, W - 15, cy - 5, '#c8443b');
    R(c, 8, cy - 10, 6, 10, '#5a7a52');
    ellipsePx(c, 11, cy - 13, 7, 4, '#5b8f6a');
    fineEnd(c);
  }

  function drawKitchenFine(c, x, y, prop, time) {
    const W = (prop.w || 8) * 32, H = (prop.h || 3) * 32;
    const t = time || 0;
    fineBegin(c, x, y);
    R(c, 4, H - 3, W - 8, 4, 'rgba(0,0,0,.22)');
    R(c, 6, -6, W - 70, 20, '#8a5f3a');
    R(c, 6, -6, W - 70, 2, '#a87a4e');
    for (let i = 0; i < 5; i++) {
      const bx = 9 + i * ((W - 88) / 5);
      R(c, bx, -3, (W - 92) / 5, 14, '#9a6c42');
      R(c, bx, -3, (W - 92) / 5, 1, '#b8895a');
      P(c, bx + 4, 8, '#d8b060');
    }
    const hx = Math.round(W * 0.42);
    R(c, hx, -10, 40, 12, '#8a949c');
    R(c, hx + 4, -8, 32, 4, '#b8c2ca');
    R(c, 4, 16, W - 70, H - 22, '#2f4a38');
    R(c, 4, 16, W - 70, 3, '#3d5c46');
    R(c, 4, 12, W - 70, 10, '#e6e2d6');
    R(c, 4, 12, W - 70, 2, '#f6f3ea');
    R(c, 4, 20, W - 70, 2, '#b8b2a2');
    for (let i = 0; i < 8; i++) {
      const gx = 8 + hash(i, 3, 9) * (W - 82);
      R(c, gx, 14 + hash(i, 4, 5) * 5, 6 + hash(i, 5, 2) * 8, 1, 'rgba(150,150,150,.35)');
    }
    const bays = 6, bw = (W - 78) / bays;
    for (let i = 0; i < bays; i++) {
      const bx = 7 + i * bw;
      R(c, bx, 26, bw - 4, H - 38, '#33513d');
      R(c, bx, 26, bw - 4, 1, '#48684f');
      R(c, bx, H - 14, bw - 4, 1, '#22382a');
      R(c, bx + Math.round((bw - 4) / 2) - 5, 26 + Math.round((H - 38) / 2), 10, 2, '#c8a45c');
    }
    const skX = Math.round(W * 0.16), skW = Math.round(W * 0.14);
    R(c, skX, 14, skW, 12, '#9aa4ac');
    R(c, skX + 2, 16, skW - 4, 8, '#6d767e');
    R(c, skX + 3, 17, skW - 6, 2, '#b8d8e8');
    R(c, skX + Math.round(skW / 2) - 2, 6, 4, 8, '#c8d0d6');
    R(c, skX + Math.round(skW / 2) - 6, 6, 12, 3, '#d8e0e6');
    const stX = Math.round(W * 0.37), stW = Math.round(W * 0.17);
    R(c, stX, 12, stW, 14, '#2a2f34');
    R(c, stX + 2, 14, stW - 4, 10, '#1a1e22');
    for (let i = 0; i < 4; i++) {
      ellipsePx(c, stX + 9 + (i % 2) * (stW - 18), 16 + Math.floor(i / 2) * 5, 4, 2, i % 2 ? '#e05a63' : '#d84a54');
    }
    R(c, stX, 28, stW, H - 40, '#3a4046');
    R(c, stX + 4, 32, stW - 8, H - 48, '#22262a');
    R(c, stX + 4, 32, stW - 8, 2, '#4a5056');
    const fw = Math.round(W * 0.23);
    R(c, W - fw - 4, -12, fw, H + 4, '#3a5a44');
    R(c, W - fw - 4, -12, fw, 3, '#4f7358');
    R(c, W - fw - 4, -12, 3, H + 4, '#4a6a50');
    const mid = Math.round((H + 4) * 0.45) - 12;
    R(c, W - fw, mid, fw - 4, 2, '#22382a');
    R(c, W - fw + 3, mid - 10, 3, 8, '#c8c2b4');
    R(c, W - fw + 3, mid + 4, 3, 10, '#c8c2b4');
    P(c, W - fw + 14, -6, '#e8b45a');
    R(c, Math.round(W * 0.25), 6, 14, 5, '#b8864e');
    R(c, Math.round(W * 0.25), 6, 14, 1, '#d1a978');
    for (let i = 0; i < 3; i++) {
      R(c, Math.round(W * 0.27) + i * 5, 2, 4, 4, ['#c8443b', '#e8b45a', '#5b9b67'][i]);
    }
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.35 + i * 0.33) % 1);
      c.globalAlpha = 0.25 * (1 - u);
      ellipsePx(c, Math.round(W * 0.16) + 10 + Math.sin(t + i) * 3, 4 - u * 12, 3, 3, '#f4ead6');
      c.globalAlpha = 1;
    }
    fineEnd(c);
  }

  function drawIslandFine(c, x, y, prop) {
    const W = (prop.w || 5) * 32, H = (prop.h || 2) * 32;
    fineBegin(c, x, y);
    R(c, 6, H - 5, W - 12, 5, 'rgba(0,0,0,.2)');
    R(c, 8, 14, W - 16, H - 20, '#7a5536');
    R(c, 8, 14, W - 16, 2, '#9a7048');
    const bays = 4, bw = (W - 22) / bays;
    for (let i = 0; i < bays; i++) {
      const bx = 11 + i * bw;
      R(c, bx, 20, bw - 4, H - 32, '#8a6242');
      R(c, bx, 20, bw - 4, 1, '#a87a4e');
      R(c, bx + Math.round((bw - 4) / 2) - 4, 20 + Math.round((H - 32) / 2), 8, 2, '#d8b060');
    }
    R(c, 2, 4, W - 4, 14, '#e6e2d6');
    R(c, 2, 4, W - 4, 2, '#f7f4ec');
    R(c, 2, 16, W - 4, 2, '#b8b2a2');
    for (let i = 0; i < 5; i++) {
      const gx = 6 + hash(i, 7, 3) * (W - 16);
      R(c, gx, 8 + hash(i, 8, 5) * 6, 7 + hash(i, 9, 2) * 9, 1, 'rgba(150,150,150,.32)');
    }
    const bx2 = Math.round(W * 0.24);
    ellipsePx(c, bx2, 10, 13, 6, '#3d6c99');
    ellipsePx(c, bx2, 9, 10, 4, '#517fa8');
    P(c, bx2 - 4, 8, '#c8443b');
    P(c, bx2, 8, '#e8b45a');
    P(c, bx2 + 4, 8, '#5b9b67');
    R(c, Math.round(W * 0.52), 5, 20, 8, '#b8864e');
    R(c, Math.round(W * 0.52), 5, 20, 1, '#d1a978');
    R(c, Math.round(W * 0.56), 2, 5, 7, '#5b8f6a');
    R(c, Math.round(W * 0.62), 2, 5, 7, '#c8443b');
    R(c, Math.round(W * 0.78), 4, 12, 10, '#7a4a2a');
    R(c, Math.round(W * 0.78), 4, 12, 2, '#9a6a44');
    fineEnd(c);
  }

  function drawDiningFine(c, x, y, prop) {
    const W = (prop.w || 5) * 32, H = (prop.h || 4) * 32;
    fineBegin(c, x, y);
    R(c, 10, H - 4, W - 20, 4, 'rgba(0,0,0,.18)');
    const tw = Math.round(W * 0.62), th = Math.round(H * 0.46);
    const tx = Math.round((W - tw) / 2), ty = Math.round((H - th) / 2) + 2;
    const cw = Math.round(W * 0.16), cd = Math.round(H * 0.15);
    const chair = (cx, cy, side) => {
      R(c, cx - cw / 2, cy, cw, cd, '#7a5636');
      R(c, cx - cw / 2, cy, cw, 2, '#9c7248');
      R(c, cx - cw / 2 + 4, cy + 4, cw - 8, cd - 8, '#d8ccb0');
      R(c, cx - cw / 2 + 4, cy + 4, cw - 8, 1, '#eee4cc');
      if (side === 'up') R(c, cx - cw / 2, cy - 7, cw, 7, '#8a6242');
      else if (side === 'down') R(c, cx - cw / 2, cy + cd, cw, 7, '#6a4a2e');
      else if (side === 'left') R(c, cx - cw / 2 - 7, cy, 7, cd, '#8a6242');
      else R(c, cx + cw / 2, cy, 7, cd, '#6a4a2e');
    };
    chair(Math.round(tx + tw * 0.3), ty - cd - 6, 'up');
    chair(Math.round(tx + tw * 0.7), ty - cd - 6, 'up');
    chair(Math.round(tx + tw * 0.3), ty + th + 6, 'down');
    chair(Math.round(tx + tw * 0.7), ty + th + 6, 'down');
    chair(tx - cw - 6, Math.round(ty + th * 0.5) - cd / 2, 'left');
    chair(tx + tw + 6, Math.round(ty + th * 0.5) - cd / 2, 'right');
    R(c, tx + 5, ty + th - 4, 6, 10, '#5e4128');
    R(c, tx + tw - 11, ty + th - 4, 6, 10, '#5e4128');
    R(c, tx, ty, tw, th, '#a07c50');
    R(c, tx, ty, tw, 3, '#cf9f6a');
    R(c, tx + 3, ty + 4, tw - 6, th - 8, '#b08658');
    for (let i = 0; i < 5; i++) R(c, tx + 5, ty + 6 + i * 4, tw - 10, 1, i % 2 ? 'rgba(90,55,28,.25)' : 'rgba(255,220,170,.18)');
    const plate = (px) => {
      ellipsePx(c, px, ty + Math.round(th * 0.42), 8, 4, '#b87850');
      ellipsePx(c, px, ty + Math.round(th * 0.42), 6, 2, '#e0b070');
      P(c, px - 1, ty + Math.round(th * 0.42), '#c8443b');
      P(c, px + 2, ty + Math.round(th * 0.42), '#5b9b67');
    };
    plate(tx + Math.round(tw * 0.13));
    plate(tx + Math.round(tw * 0.87));
    plate(tx + Math.round(tw * 0.34));
    plate(tx + Math.round(tw * 0.66));
    R(c, tx + Math.round(tw * 0.22), ty + 8, 3, 7, '#bfe4f0');
    R(c, tx + Math.round(tw * 0.78), ty + 8, 3, 7, '#bfe4f0');
    R(c, tx + Math.round(tw * 0.46), ty + 6, 3, 6, '#bfe4f0');
    const vx = tx + Math.round(tw * 0.82), vy = ty + Math.round(th * 0.14);
    R(c, vx, vy, 7, 13, '#3d6c99');
    R(c, vx, vy, 7, 2, '#6a9ac4');
    P(c, vx + 2, vy - 4, '#e05a8f');
    P(c, vx + 5, vy - 5, '#c8443b');
    const fx = tx + Math.round(tw / 2), fy = ty + Math.round(th * 0.5);
    ellipsePx(c, fx, fy + 4, 11, 4, '#8a6242');
    ellipsePx(c, fx, fy + 3, 8, 3, '#b08658');
    P(c, fx - 4, fy - 1, '#c8443b');
    P(c, fx, fy - 2, '#e8b45a');
    P(c, fx + 4, fy - 1, '#5b9b67');
    for (let i = 0; i < 2; i++) {
      const cx2 = tx + Math.round(tw * (0.17 + i * 0.66));
      R(c, cx2, ty + 6, 3, 12, '#f4ead6');
      R(c, cx2, ty + 6, 3, 2, '#fff8ea');
      P(c, cx2 + 1, ty + 4, '#ffd98a');
    }
    fineEnd(c);
  }

  function drawSofaLFine(c, x, y, prop) {
    const W = (prop.w || 7) * 32, H = (prop.h || 4) * 32;
    fineBegin(c, x, y);
    R(c, 8, H - 6, W - 16, 6, 'rgba(0,0,0,.22)');
    R(c, 4, 6, W - 56, 24, '#3f4248');
    R(c, 4, 6, W - 56, 3, '#565b63');
    R(c, W - 52, 6, 46, H - 14, '#3f4248');
    R(c, W - 52, 6, 3, H - 14, '#565b63');
    R(c, 0, 12, 14, H - 24, '#4a4e55');
    R(c, 0, 12, 2, H - 24, '#5c6169');
    R(c, 6, 30, W - 60, H - 38, '#4c5058');
    R(c, W - 50, 30, 44, H - 38, '#484c54');
    const seats = 3, sw = (W - 62) / seats;
    for (let i = 0; i < seats; i++) {
      const sx = 8 + i * sw;
      R(c, sx, 32, sw - 4, H - 42, '#545962');
      R(c, sx, 32, sw - 4, 2, '#666c76');
      R(c, sx, H - 16, sw - 4, 2, '#3a3e45');
      R(c, sx + sw - 4, 32, 2, H - 42, '#3a3e45');
    }
    R(c, 22, 10, 26, 18, '#d8cfb4');
    R(c, 22, 10, 26, 2, '#e8e0c8');
    R(c, 30, 12, 10, 14, 'rgba(140,120,80,.25)');
    R(c, W - 46, 12, 24, 16, '#c9c2ae');
    R(c, W - 46, 12, 24, 2, '#ded7c2');
    R(c, W - 42, H - 34, 20, 14, '#8a8f88');
    R(c, W - 42, H - 34, 20, 2, '#a2a79f');
    R(c, 14, H - 10, 8, 6, '#2c2018');
    R(c, W - 24, H - 10, 8, 6, '#2c2018');
    fineEnd(c);
  }

  function drawRugFine(c, x, y, w, h) {
    const W = w * 32, H = h * 32;
    fineBegin(c, x, y);
    R(c, 2, 2, W - 4, H - 4, 'rgba(40,24,12,.16)');
    R(c, 0, 0, W, H, '#cfc4aa');
    R(c, 0, 0, W, 2, '#ded4bc');
    R(c, 0, H - 2, W, 2, '#b8ab8e');
    R(c, 4, 4, W - 8, H - 8, '#c8bda2');
    R(c, 8, 8, W - 16, H - 16, '#d6ccb4');
    R(c, 8, 8, W - 16, 1, '#e4dbc6');
    for (let yy = 12; yy < H - 12; yy += 6) {
      R(c, 10, yy, W - 20, 1, 'rgba(168,155,124,.28)');
      R(c, 10, yy + 2, W - 20, 1, 'rgba(255,250,238,.25)');
    }
    fineEnd(c);
  }

  function drawWindowFine(c, x, y, prop) {
    const W = Math.max(32, ((prop && prop.w) || 3) * 32), H = Math.max(32, ((prop && prop.h) || 1) * 32);
    fineBegin(c, x, y);
    R(c, 0, 0, W, H, '#2a2018');
    const gx = 3, gy = 3, gw = W - 6, gh = H - 8;
    R(c, gx, gy, gw, gh, '#101a2e');
    R(c, gx, gy, gw, Math.round(gh * 0.45), '#16233c');
    R(c, gx, gy + Math.round(gh * 0.7), gw, Math.round(gh * 0.3), '#1d2c46');
    P(c, gx + Math.round(gw * 0.78), gy + 5, '#f4ecd0');
    P(c, gx + Math.round(gw * 0.78) + 1, gy + 5, '#f4ecd0');
    const lights = ['#f4d48a', '#f8e8b0', '#9fd0e8', '#e8b45a', '#ffe8a0'];
    for (let i = 0; i < Math.floor(gw / 9); i++) {
      const bx = gx + 3 + i * 9;
      const bh = 4 + Math.floor(hash(i, 2, 5) * (gh * 0.45));
      R(c, bx, gy + gh - bh, 7, bh, '#1a2436');
      R(c, bx, gy + gh - bh, 7, 1, '#26324a');
      for (let j = 0; j < 3; j++) {
        if (hash(i, j, 7) > 0.45) P(c, bx + 1 + (j % 2) * 3, gy + gh - bh + 2 + j * 2, lights[(i + j) % 5]);
      }
    }
    R(c, 0, 0, W, 2, '#d8cfbc');
    R(c, 0, H - 5, W, 5, '#b49a76');
    R(c, 0, 0, 2, H, '#d8cfbc');
    R(c, W - 2, 0, 2, H, '#d8cfbc');
    R(c, Math.round(W / 2) - 1, 0, 2, H - 4, '#c8bfae');
    P(c, gx + 4, gy + 6, 'rgba(255,255,255,.35)');
    fineEnd(c);
  }

  function drawShowerFine(c, x, y, prop, time) {
    const W = (prop.w || 4) * 32, H = (prop.h || 4) * 32;
    const t = time || 0;
    fineBegin(c, x, y);
    R(c, 4, H - 4, W - 8, 4, 'rgba(0,0,0,.2)');
    R(c, 2, 2, W - 4, H - 6, '#8fb0b8');
    for (let i = 0; i < H; i += 8) R(c, 2, 2 + i, W - 4, 1, '#7ba0a8');
    for (let i = 0; i < W; i += 8) R(c, 2 + i, 2, 1, H - 6, '#7ba0a8');
    R(c, 4, H - 12, W - 8, 6, '#c8d6da');
    R(c, 4, H - 12, W - 8, 1, '#e8f2f5');
    c.globalAlpha = 0.32;
    R(c, 2, 2, W - 4, H - 8, '#cfeaf2');
    R(c, 6, 4, 4, H - 14, 'rgba(255,255,255,.6)');
    c.globalAlpha = 1;
    R(c, 2, 2, 3, H - 6, '#9aa4aa');
    R(c, W - 5, 2, 3, H - 6, '#9aa4aa');
    R(c, 2, 2, W - 4, 3, '#9aa4aa');
    R(c, Math.round(W / 2) - 1, 2, 2, H - 6, '#8a949a');
    R(c, Math.round(W * 0.6), 4, 3, 10, '#c8d0d6');
    R(c, Math.round(W * 0.6) - 6, 11, 14, 4, '#e0e8ec');
    R(c, Math.round(W * 0.6) - 5, 15, 12, 1, '#8a949a');
    c.globalAlpha = 0.4 + 0.1 * Math.sin(t * 7);
    for (let i = 0; i < 6; i++) {
      const dy = (t * 46 + i * 6) % Math.max(6, H - 20);
      R(c, Math.round(W * 0.6) - 4 + (i % 3) * 4, 17 + dy, 1, 4, '#bfe8ff');
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.25 + i * 0.33) % 1);
      c.globalAlpha = 0.16 * (1 - u);
      ellipsePx(c, 8 + i * (W / 4), H - 14 - u * 14, 4, 3, '#ffffff');
      c.globalAlpha = 1;
    }
    R(c, 5, Math.round(H * 0.5), 7, Math.round(H * 0.34), '#f4ead6');
    R(c, 5, Math.round(H * 0.5), 7, 1, '#e8dcc4');
    fineEnd(c);
  }

  function drawBathFine(c, x, y, prop, time) {
    const W = (prop.w || 4) * 32, H = (prop.h || 2) * 32;
    const t = time || 0;
    fineBegin(c, x, y);
    R(c, 6, H - 5, W - 12, 5, 'rgba(0,0,0,.18)');
    ellipsePx(c, Math.round(W / 2), Math.round(H * 0.52), Math.round(W * 0.46), Math.round(H * 0.4), '#b8b2a6');
    ellipsePx(c, Math.round(W / 2), Math.round(H * 0.5), Math.round(W * 0.45), Math.round(H * 0.38), '#f2efe6');
    ellipsePx(c, Math.round(W / 2), Math.round(H * 0.5), Math.round(W * 0.38), Math.round(H * 0.31), '#d8e8ea');
    ellipsePx(c, Math.round(W / 2), Math.round(H * 0.5), Math.round(W * 0.34), Math.round(H * 0.27), '#a8ccd6');
    c.globalAlpha = 0.5;
    ellipsePx(c, Math.round(W / 2) - 8, Math.round(H * 0.42), Math.round(W * 0.12), 4, '#dff2f6');
    c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      const rx = Math.round(W / 2) - 16 + i * 14;
      R(c, rx, Math.round(H * 0.44) + Math.sin(t * 1.6 + i) * 2, 10, 1, 'rgba(255,255,255,.45)');
    }
    R(c, W - 18, 6, 4, 12, '#c8d0d6');
    R(c, W - 24, 6, 12, 3, '#d8e0e6');
    R(c, 10, 8, 7, 5, '#f4ead6');
    P(c, 13, 7, '#ffd98a');
    fineEnd(c);
  }

  function drawClosetFine(c, x, y, prop) {
    const W = (prop.w || 2) * 32, H = (prop.h || 3) * 32;
    fineBegin(c, x, y);
    R(c, 2, H - 3, W - 4, 4, 'rgba(0,0,0,.22)');
    R(c, 1, 1, W - 2, H - 4, '#4a3020');
    R(c, 3, 3, W - 6, H - 8, '#e6dcc8');
    R(c, 3, 3, W - 6, 2, '#f4ecda');
    R(c, 5, 12, W - 14, 2, '#8a6a46');
    R(c, 5, 12, W - 14, 1, '#b08a5e');
    const cols = ['#c8443b', '#3d6c99', '#5b8f6a', '#e8b45a', '#8a5a9a', '#d8d0b8'];
    for (let i = 0; i < 6; i++) {
      const hx = 6 + i * 4;
      R(c, hx, 14, 3, 16 + (i % 3) * 2, cols[i]);
      R(c, hx, 14, 3, 1, 'rgba(255,255,255,.3)');
    }
    R(c, 4, 34, W - 12, 2, '#8a6a46');
    R(c, 6, 38, 12, 8, '#b8a88a');
    R(c, 20, 38, 10, 6, '#9a8a70');
    R(c, 6, 50, 16, 6, '#c9bda4');
    // зеркало
    R(c, 4, 60, W - 12, H - 66, '#8a6a46');
    R(c, 6, 62, W - 16, H - 70, '#bfe4f0');
    R(c, 7, 63, 3, H - 74, 'rgba(255,255,255,.6)');
    R(c, 10, 66, 6, 1, 'rgba(255,255,255,.4)');
    R(c, 1, 1, W - 2, 3, '#5e3f28');
    fineEnd(c);
  }

  function drawBookshelfFine(c, x, y, prop) {
    const W = (prop.w || 2) * 32, H = (prop.h || 3) * 32;
    fineBegin(c, x, y);
    R(c, 2, H - 4, W - 4, 5, 'rgba(0,0,0,.22)');
    R(c, 1, 1, W - 2, H - 5, '#4a3020');
    R(c, 3, 3, W - 6, H - 9, '#6a4a32');
    const cols = ['#c8443b', '#3d6c99', '#5b8f6a', '#e8b45a', '#8a5a9a', '#d8d0b8', '#e05a8a', '#f4ead6'];
    for (let s = 0; s < 5; s++) {
      const sy = 5 + s * ((H - 14) / 5);
      R(c, 4, sy + ((H - 14) / 5) - 2, W - 8, 2, '#3a2214');
      for (let i = 0; i < 8; i++) {
        const bh = ((H - 14) / 5) - 5 - (i % 3);
        R(c, 5 + i * 3, sy + ((H - 14) / 5) - 3 - bh, 2, bh, cols[(i + s * 2) % 8]);
      }
    }
    R(c, 4, 10, 6, 8, '#2a1a10');
    ellipsePx(c, 7, 8, 5, 4, '#4a8a5a');
    R(c, W - 10, 4, 2, H - 10, '#8a6a46');
    R(c, W - 12, 10, 2, H - 16, '#8a6a46');
    R(c, W - 14, 18, 2, H - 24, '#8a6a46');
    R(c, 2, 1, W - 4, 3, '#5e3f28');
    fineEnd(c);
  }

  function drawNightstandFine(c, x, y, prop) {
    const W = (prop.w || 1) * 32, H = (prop.h || 2) * 32;
    fineBegin(c, x, y);
    R(c, 3, H - 4, W - 6, 4, 'rgba(0,0,0,.2)');
    R(c, 3, 18, W - 6, H - 24, '#6a4a32');
    R(c, 3, 18, W - 6, 2, '#8a6242');
    R(c, 5, 22, W - 10, 10, '#7c5838');
    R(c, 5, 22, W - 10, 1, '#9c7248');
    R(c, W / 2 - 3, 26, 6, 2, '#d8c060');
    R(c, 6, 34, W - 12, 8, '#5a3e2a');
    R(c, W / 2 - 4, 37, 8, 2, '#d8c060');
    R(c, W / 2 - 1, 6, 2, 12, '#c8a050');
    ellipsePx(c, W / 2, 5, 7, 4, '#f4ead6');
    ellipsePx(c, W / 2, 4, 5, 2, '#fff8e8');
    c.globalAlpha = 0.18 + 0.04 * Math.sin((prop._t || 0) * 2);
    ellipsePx(c, W / 2, 8, 12, 9, '#ffe8b0');
    c.globalAlpha = 1;
    fineEnd(c);
  }

  function drawPlantFine(c, x, y) {
    const W = 32, H = 32;
    fineBegin(c, x, y);
    R(c, 8, H - 4, 16, 3, 'rgba(0,0,0,.18)');
    R(c, 9, 20, 14, 10, '#a8623e');
    R(c, 9, 20, 14, 2, '#c07c50');
    R(c, 11, 22, 10, 6, '#8a4a2e');
    R(c, 15, 12, 2, 9, '#3a6a3a');
    const leaf = (lx, ly, rx, ry, col) => ellipsePx(c, lx, ly, rx, ry, col);
    leaf(10, 14, 5, 3, '#4a8a52');
    leaf(22, 13, 5, 3, '#3f7a49');
    leaf(12, 9, 4, 3, '#5b9b62');
    leaf(20, 8, 4, 3, '#4a8a52');
    leaf(16, 6, 4, 4, '#5fae6a');
    leaf(8, 18, 4, 2, '#3f7a49');
    leaf(24, 18, 4, 2, '#4a8a52');
    P(c, 16, 5, '#7ac884');
    fineEnd(c);
  }

  function drawRecordFine(c, x, y, prop, time) {
    const W = (prop.w || 2) * 32, H = (prop.h || 1) * 32;
    const t = time || 0;
    fineBegin(c, x, y);
    R(c, 3, H - 4, W - 6, 4, 'rgba(0,0,0,.2)');
    R(c, 1, 10, W - 2, H - 14, '#5a3f2a');
    R(c, 1, 10, W - 2, 2, '#7a5536');
    R(c, 1, H - 5, W - 2, 2, '#3a281c');
    R(c, 4, 13, W - 22, H - 20, '#3a2a20');
    ellipsePx(c, Math.round((W - 18) / 2) + 3, 19, 7, 5, '#15151a');
    for (let i = 0; i < 3; i++) ringPx(c, Math.round((W - 18) / 2) + 3, 19, 3 + i, 0.5, 'rgba(120,120,130,.35)');
    P(c, Math.round((W - 18) / 2) + 3, 19, '#c8443b');
    R(c, W - 16, 14, 2, 10, '#c8c2b4');
    R(c, W - 15, 13, 8, 2, '#d8d2c4');
    R(c, W - 8, 20, 6, 8, '#2a2e33');
    P(c, W - 5, 23, '#5ad8ff');
    c.globalAlpha = 0.12 + 0.03 * Math.sin(t * 2);
    ellipsePx(c, W / 2, 22, 18, 10, '#ffe8b0');
    c.globalAlpha = 1;
    fineEnd(c);
  }

  function drawVacuumFine(c, x, y, prop, time) {
    const t = time || 0;
    fineBegin(c, x, y);
    ellipsePx(c, 16, 19, 12, 9, 'rgba(0,0,0,.22)');
    ellipsePx(c, 16, 16, 12, 10, '#2a2e33');
    ellipsePx(c, 16, 15, 11, 9, '#3a4046');
    ellipsePx(c, 16, 15, 8, 6, '#4a5058');
    ellipsePx(c, 16, 15, 4, 3, '#22262b');
    P(c, 16, 14, '#5ad8ff');
    P(c, 13, 18, '#5ad8ff');
    c.globalAlpha = 0.25 + 0.1 * Math.sin(t * 3);
    ellipsePx(c, 16, 15, 14, 11, '#7fd8e8');
    c.globalAlpha = 1;
    fineEnd(c);
  }

  function drawPendantFine(c, x, y, prop, time) {
    const t = time || 0;
    fineBegin(c, x, y);
    R(c, 15, -28, 2, 26, '#1a1a1e');
    R(c, 9, 2, 14, 5, '#1f1f24');
    ellipsePx(c, 16, 4, 8, 3, '#2c2c32');
    ellipsePx(c, 16, 7, 5, 2, '#ffd98a');
    c.globalAlpha = 0.18 + 0.04 * Math.sin(t * 2.4);
    ellipsePx(c, 16, 14, 18, 12, '#ffe8b0');
    c.globalAlpha = 1;
    fineEnd(c);
  }

  /* плиточный пол ванной комнаты (как на референсе) — просто подложка, по ней ходят */
  function drawBathFloorFine(c, x, y, prop) {
    const W = (prop.w || 1) * 32, H = (prop.h || 1) * 32;
    const S = 32;
    fineBegin(c, x, y);
    R(c, 0, 0, W, H, '#e7e3da');
    for (let ty = 0; ty < H; ty += S) {
      for (let tx = 0; tx < W; tx += S) {
        const odd = ((tx / S) + (ty / S)) % 2 === 0;
        R(c, tx, ty, S, S, odd ? '#f1eee7' : '#e5e1d8');
        R(c, tx + 2, ty + 2, S - 4, 1, 'rgba(255,255,255,.35)');
      }
    }
    for (let tx = 0; tx <= W; tx += S) R(c, tx - 1, 0, 1, H, '#c9c4b8');
    for (let ty = 0; ty <= H; ty += S) R(c, 0, ty - 1, W, 1, '#c9c4b8');
    fineEnd(c);
  }

  function drawProp(c, prop, theme, time) {
    const x = prop.x * 16, y = prop.y * 16;
    const spr = propSprites[prop.type];
    if (spr && spr.complete && spr.naturalWidth) {
      fineBegin(c, x, y - (propSpriteLift[prop.type] || 0) / 2);
      c.imageSmoothingEnabled = false;
      const dw = (prop.w || 1) * 32, dh = (prop.h || 1) * 32;
      const rot = prop.rot || 0;
      if (rot) {
        c.save();
        c.translate(dw / 2, dh / 2);
        c.rotate((rot * Math.PI) / 2);
        c.drawImage(spr, 0, 0, spr.naturalWidth, spr.naturalHeight, -dw / 2, -dh / 2, dw, dh);
        c.restore();
      } else {
        c.drawImage(spr, 0, 0, spr.naturalWidth, spr.naturalHeight, 0, 0, dw, dh);
      }
      fineEnd(c);
      return;
    }
    switch (prop.type) {
      case 'bathFloor': drawBathFloorFine(c, x, y, prop); break;
      case 'station': drawStation(c, x, y, prop.w, prop.h, theme); break;
      case 'cathedral': drawCathedral(c, x, y); break;
      case 'clocktower': drawClocktower(c, x, y); break;
      case 'hermitage': drawHermitage(c, x, y); break;
      case 'kulSharif': drawKulSharif(c, x, y); break;
      case 'obelisk': drawObeliskFunc(c, x, y); break;
      case 'opera': drawOpera(c, x, y); break;
      case 'goldenBridge': drawGoldenBridge(c, x, y); break;
      case 'olympicRings': drawOlympicRings(c, x, y); break;
      case 'icebreaker': drawIcebreaker(c, x, y); break;
      case 'lighthouse': drawLighthouse(c, x, y, time); break;
      case 'house': drawHouse(c, x, y, theme, time); break;
      case 'shop': drawShop(c, x, y, time); break;
      case 'fountain': drawFountain(c, x, y, time); break;
      case 'statue': drawStatue(c, x, y); break;
      case 'kiosk': drawKiosk(c, x, y, time); break;
      case 'arcade': drawArcade(c, x, y, time); break;
      case 'computer': drawComputer(c, x, y, time); break;
      case 'tv': drawTVFine(c, x, y, prop, time); break;
      case 'sofa': drawSofa(c, x, y, theme, prop); break;
      case 'sectional': drawSofaLFine(c, x, y, prop); break;
      case 'coffeeTable': drawCoffeeTable(c, x, y, prop); break;
      case 'kitchen': drawKitchenFine(c, x, y, prop, time); break;
      case 'island': drawIslandFine(c, x, y, prop); break;
      case 'diningTable': drawDiningFine(c, x, y, prop); break;
      case 'bed': drawBedFine(c, x, y, prop); break;
      case 'showerSpot': drawShowerFine(c, x, y, prop, time); break;
      case 'bath': drawBathFine(c, x, y, prop, time); break;
      case 'record': drawRecordFine(c, x, y, prop, time); break;
      case 'vacuum': drawVacuumFine(c, x, y, prop, time); break;
      case 'pendant': drawPendantFine(c, x, y, prop, time); break;
      case 'mirror': drawMirror(c, x, y, time); break;
      case 'salonDesk': drawSalonDesk(c, x, y); break;
      case 'salonChair': drawSalonChair(c, x, y); break;
      case 'cafeCounter': drawCafeCounter(c, x, y, time); break;
      case 'cafeTable': drawCafeTable(c, x, y); break;
      case 'stage': drawStage(c, x, y); break;
      case 'monument': drawMonument(c, x, y); break;
      case 'door': drawDoor(c, x, y, theme); break;
      case 'homeDoor': drawHomeDoor(c, x, y); break;
      case 'wallSconce': drawWallSconce(c, x, y, prop, time); break;
      case 'plant': drawPlantFine(c, x, y); break;
      case 'window': drawWindowFine(c, x, y, prop); break;
      case 'salonBuilding': drawFacade(c, x, y, 'salon', time); break;
      case 'cafeBuilding': drawFacade(c, x, y, 'cafe', time); break;
      case 'studioBuilding': drawFacade(c, x, y, 'studio', time); break;
      case 'gym': drawGym(c, x, y); break;
      case 'prisonWall': drawPrisonWall(c, x, y); break;
      case 'prisonBars': drawPrisonBars(c, x, y); break;
      case 'prisonCellFront': drawPrisonCellFront(c, x, y, prop.w * 16); break;
      case 'prisonBunk': drawPrisonBunk(c, x, y); break;
      case 'prisonKitchen': drawPrisonKitchen(c, x, y); break;
      case 'prisonGym': drawPrisonGym(c, x, y); break;
      case 'prisonGate': drawPrisonGate(c, x, y); break;
      case 'roachTrack': drawRoachTrack(c, x, y, time); break;
      case 'grate': drawGrate(c, x, y); break;
      case 'laundry': drawLaundry(c, x, y); break;
      case 'keyCabinet': drawKeyCabinet(c, x, y); break;
      case 'crib': drawCrib(c, x, y, prop, time); break;
      case 'workbench': drawWorkbench(c, x, y); break;
      case 'bench': drawBench(c, x, y); drawBench(c, x + 16, y); break;
      case 'metroPlatform': drawMetroPlatform(c, x, y, prop.w, prop.h); break;
      case 'metroTrain': drawMetroTrain(c, x, y, prop.w, prop.h, time); break;
      case 'metroSign': drawMetroSign(c, x, y, prop.w, prop.h); break;
      case 'metroGate': drawMetroGate(c, x, y, prop.w, prop.h); break;
      case 'building': drawBuilding(c, x, y, prop.w * 16, prop.h * 16, prop, time); break;
      case 'terminal': drawTerminal(c, x, y, prop.w * 16, prop.h * 16, time, prop); break;
      case 'taxiStand': drawTaxiStand(c, x, y, time); break;
      case 'storeShelf': drawStoreShelf(c, x, y, time, prop); break;
      case 'checkout': drawCheckout(c, x, y, time); break;
      case 'display': drawDisplay(c, x, y, time); break;
      case 'stockCart': drawStockCart(c, x, y, time); break;
      case 'freezer': drawFreezer(c, x, y, time); break;
      case 'cashier': drawStoreCashier(c, x, y, time); break;
      case 'bakeryCounter': drawBakeryCounter(c, x, y, time); break;
      case 'oven': drawOven(c, x, y, time); break;
      case 'mixingTable': drawMixingTable(c, x, y, time); break;
      case 'bakeryDisplay': drawBakeryDisplay(c, x, y, time); break;
      case 'barCounter': drawBarCounter(c, x, y, time); break;
      case 'barStool': drawBarStool(c, x, y, time); break;
      case 'danceFloor': drawDanceFloor(c, x, y, time); break;
      case 'stripStage': drawStripStage(c, x, y, time); break;
      case 'pole': drawPole(c, x, y, time); break;
      case 'slotMachine': drawSlotMachine(c, x, y, time); break;
      case 'djBooth': drawDjBooth(c, x, y, time); break;
      case 'speaker': drawSpeaker(c, x, y, time); break;
      case 'showerHead': drawShowerHead(c, x, y, time); break;
      case 'lockers': drawLockers(c, x, y); break;
      case 'rug': drawRugFine(c, x, y, prop.w, prop.h); break;
      case 'chandelier': drawChandelier(c, x, y, time); break;
      case 'nightstand': drawNightstandFine(c, x, y, prop); break;
      case 'armchair': drawArmchair(c, x, y); break;
      case 'floorLamp': drawFloorLamp(c, x, y, time); break;
      case 'bookshelf': drawBookshelfFine(c, x, y, prop); break;
      case 'wardrobe': drawClosetFine(c, x, y, prop); break;
      case 'aquarium': drawAquarium(c, x, y, time); break;
      case 'paintingSunset': drawPainting(c, x, y, 'sunset'); break;
      case 'paintingPortrait': drawPainting(c, x, y, 'portrait'); break;
      case 'paintingAbstract': drawPainting(c, x, y, 'abstract'); break;
      case 'questBoard': drawQuestBoard(c, x, y, time); break;
      case 'neonSign': drawNeonSign(c, x, y, time); break;
    }
  }

  /* ------------------------------ water / sky ------------------------------ */
  function drawWaterAnim(c, city, time, view) {
    const theme = city.theme;
    let y0 = 0, y1 = city.map.length - 1, x0 = 0, x1 = city.map[0].length - 1;
    if (view) {
      x0 = Math.max(0, Math.floor(view.x / TILE) - 1);
      y0 = Math.max(0, Math.floor(view.y / TILE) - 1);
      x1 = Math.min(x1, Math.ceil((view.x + view.w) / TILE) + 1);
      y1 = Math.min(y1, Math.ceil((view.y + view.h) / TILE) + 1);
    }
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (city.map[y][x] !== '~') continue;
        const px = x * 16, py = y * 16;
        const wave = Math.sin(time * 1.4 + x * 0.8 + y * 1.7);
        const wy = 3 + Math.round((wave * 0.5 + 0.5) * 8);
        c.globalAlpha = 0.5;
        R(c, px + 3, py + wy, 5, 1, shade(theme.water, 0.28));
        c.globalAlpha = 0.35;
        R(c, px + 9, py + ((wy + 5) % 12) + 2, 4, 1, shade(theme.water, 0.4));
        c.globalAlpha = 1;
        if ((x + y) % 3 === 0) {
          c.globalAlpha = 0.18;
          R(c, px + 5, py + (wy + 7) % 13 + 1, 7, 1, '#ffffff');
          c.globalAlpha = 1;
        }
      }
    }
  }

  function drawAurora(c, time) {
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let band = 0; band < 3; band++) {
      for (let yy = 0; yy < 46; yy += 2) {
        for (let xx = 0; xx < 384; xx += 6) {
          const v = Math.sin(xx * 0.018 + time * 0.55 + band * 1.7 + yy * 0.09);
          if (v < 0.55) continue;
          const alpha = (v - 0.55) * 0.16 * (1 - yy / 60);
          const col = band === 0 ? '120,255,190' : band === 1 ? '120,210,255' : '190,140,255';
          c.fillStyle = `rgba(${col},${alpha.toFixed(3)})`;
          c.fillRect(xx, yy + band * 4, 6, 1);
        }
      }
    }
    // звёзды
    for (let i = 0; i < 24; i++) {
      const sx = (i * 53 + 17) % 380, sy = (i * 29 + 9) % 48;
      const tw = 0.25 + 0.6 * Math.abs(Math.sin(time * 1.3 + i));
      c.fillStyle = `rgba(255,255,255,${(tw * 0.5).toFixed(2)})`;
      c.fillRect(sx, sy, 1, 1);
    }
    c.restore();
  }

  function drawWeather(c, particles, ambient, time) {
    if (!particles || !ambient) return;
    for (const p of particles) {
      if (ambient === 'snow') {
        c.globalAlpha = p.a;
        c.fillStyle = '#f4f9fc';
        c.fillRect(p.x | 0, p.y | 0, p.s, p.s);
        if (p.s > 1) c.fillRect((p.x + p.s * 0.6) | 0, (p.y + p.s * 0.8) | 0, 1, 1);
      } else if (ambient === 'rain') {
        c.globalAlpha = p.a;
        c.strokeStyle = 'rgba(180,215,235,.8)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(p.x - 1, p.y + 5);
        c.stroke();
      } else if (ambient === 'leaves') {
        c.globalAlpha = p.a;
        c.fillStyle = p.c || '#d9a64f';
        c.fillRect(p.x | 0, p.y | 0, 2, 1);
        c.fillRect((p.x + 1) | 0, (p.y + 1) | 0, 1, 1);
      } else if (ambient === 'petals') {
        c.globalAlpha = p.a;
        c.fillStyle = p.c || '#f0b8c8';
        c.fillRect(p.x | 0, p.y | 0, 2, 1);
        c.fillRect((p.x + (p.sway > 0 ? 1 : 0)) | 0, (p.y + 1) | 0, 1, 1);
      }
    }
    c.globalAlpha = 1;
  }

  function drawMarker(c, x, y, time, label) {
    const bob = Math.round(Math.sin(time * 4) * 2);
    const yy = y - 22 + bob;
    R(c, x - 1, yy, 13, 12, '#0a1119');
    R(c, x, yy + 1, 11, 10, '#e8b45a');
    R(c, x + 1, yy + 2, 9, 8, '#1a2430');
    // восклицательный знак
    R(c, x + 5, yy + 3, 2, 4, '#f3d79e');
    R(c, x + 5, yy + 8, 2, 1, '#f3d79e');
    // хвостик
    R(c, x + 4, yy + 11, 3, 2, '#e8b45a');
    R(c, x + 5, yy + 12, 1, 1, '#0a1119');
    if (label) {
      R(c, x - 6, yy - 12, 23, 10, '#0a1119');
      R(c, x - 5, yy - 11, 21, 8, '#f4ead6');
      // "E" пикселями
      R(c, x - 1, yy - 9, 4, 1, '#2a201a');
      R(c, x - 1, yy - 8, 1, 3, '#2a201a');
      R(c, x - 1, yy - 7, 3, 1, '#2a201a');
      R(c, x - 1, yy - 6, 1, 1, '#2a201a');
      R(c, x, yy - 5, 3, 1, '#2a201a');
    }
  }

  function drawTint(c, type) {
    if (type === 'murmansk') {
      c.fillStyle = 'rgba(20,36,66,.13)';
      c.fillRect(0, 0, 384, 240);
    } else if (type === 'spb') {
      c.fillStyle = 'rgba(60,80,100,.06)';
      c.fillRect(0, 0, 384, 240);
    } else if (type === 'sochi') {
      c.fillStyle = 'rgba(255,210,120,.05)';
      c.fillRect(0, 0, 384, 240);
    }
  }

  function drawTaxi(c, x, y, angle, moving, time) {
    drawCar(c, x, y, angle, moving, time, '#e8b45a', 'foreign');
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(angle);
    R(c, -4, -9, 9, 3, '#f4ead6');
    for (let i = 0; i < 4; i++) R(c, -3 + i * 2, -8, 1, 1, i % 2 ? '#f4ead6' : '#1b2026');
    R(c, -4, -9, 9, 1, '#c8b898');
    c.globalAlpha = 0.35 + 0.25 * Math.sin(time * 6);
    R(c, -6, -7, 13, 1, '#fff0b0');
    c.globalAlpha = 1;
    c.restore();
  }
  function drawAmbulance(c, x, y, angle, time) {
    drawCar(c, x, y, angle, false, time, '#eef4f4', 'suv');
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(angle);
    R(c, -10, -4, 18, 3, '#c8443b');
    R(c, -6, -7, 5, 1, '#c8443b');
    R(c, -5, -8, 3, 3, '#c8443b');
    R(c, 3, -7, 2, 2, (Math.sin(time * 12) > 0) ? '#3d6cff' : '#2a3038');
    R(c, 0, -7, 2, 2, (Math.sin(time * 12) > 0) ? '#2a3038' : '#ff3d3d');
    c.restore();
  }
  window.GAME_ART = {
    TILE,
    buildGround,
    mapEntities,
    drawEntity,
    drawPerson,
    setHeroSheet,
    setPropSprite,
    setGroundTexture,
    get heroDebug() { return heroDebug; },
    drawPortrait,
    drawFactPortrait,
    drawProp,
    drawBuilding,
    drawTerminal,
    drawTaxiStand,
    drawCar,
    drawTaxi,
    drawAmbulance,
    drawMoneyDrop,
    drawHandCart,
    drawDownedPerson,
    drawDeliveryMarker,
    drawWaterAnim,
    drawAurora,
    drawWeather,
    drawMarker,
    drawTint,
    drawCat,
    drawBird,
    drawBunting,
    drawQuestItem,
    shade
  };
})();
