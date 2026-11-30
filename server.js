/* =========================================================
   Alice in Ufa — локальный сервер
   - статика игры
   - WebSocket-комнаты онлайн-кооператива
   - POST /api/invite — автоматическая отправка email через SMTP
   ========================================================= */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { WebSocketServer } = require('ws');
const nodemailer = require('nodemailer');

const ROOT = __dirname;
loadEnv();
const DATA_DIR = process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : ROOT);
try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) { /* ignore */ }
const PORT = Number(process.env.PORT) || 8790;
const HOST = process.env.HOST || '0.0.0.0';
const ALLOWED_EMAIL = (process.env.ALLOWED_EMAIL || 'maksyutoff90@gmail.com').toLowerCase();

let transporter = null;
function getTransport() {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT) || 587;
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });
  return transporter;
}

function loadEnv() {
  try {
    const file = path.join(ROOT, '.env');
    if (!fs.existsSync(file)) return;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let v = m[2].trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (!(m[1] in process.env)) process.env[m[1]] = v;
    }
  } catch (e) { /* ignore */ }
}

/* ------------------------------ база данных ------------------------------ */
const DATABASE_URL = process.env.DATABASE_URL || '';
let dbPool = null;
async function initDb() {
  if (!DATABASE_URL) return;
  try {
    const { Pool } = require('pg');
    dbPool = new Pool({
      connectionString: DATABASE_URL,
      ssl: process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false }
    });
    await dbPool.query('CREATE TABLE IF NOT EXISTS accounts (code TEXT PRIMARY KEY, data JSONB NOT NULL)');
    await dbPool.query('CREATE TABLE IF NOT EXISTS cloud_saves (code TEXT PRIMARY KEY, data JSONB NOT NULL, updated_at BIGINT NOT NULL)');
    const a = await dbPool.query('SELECT code, data FROM accounts');
    accounts = {};
    for (const row of a.rows) accounts[row.code] = row.data;
    const s = await dbPool.query('SELECT code, data, updated_at FROM cloud_saves');
    cloudSaves = {};
    for (const row of s.rows) cloudSaves[row.code] = { save: row.data, updatedAt: Number(row.updated_at) || Date.now() };
    console.log('DB: PostgreSQL connected, accounts=' + Object.keys(accounts).length + ', saves=' + Object.keys(cloudSaves).length);
  } catch (e) {
    console.error('DB: PostgreSQL unavailable, fallback to JSON:', e.message);
    dbPool = null;
  }
}
async function persistDb(acc, saves) {
  if (!dbPool) return;
  try {
    if (acc) {
      for (const code of Object.keys(acc)) {
        await dbPool.query('INSERT INTO accounts (code, data) VALUES ($1, $2) ON CONFLICT (code) DO UPDATE SET data = EXCLUDED.data', [code, acc[code]]);
      }
    }
    if (saves) {
      for (const code of Object.keys(saves)) {
        const rec = saves[code] || {};
        await dbPool.query('INSERT INTO cloud_saves (code, data, updated_at) VALUES ($1, $2, $3) ON CONFLICT (code) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at', [code, rec.save || {}, Number(rec.updatedAt) || Date.now()]);
      }
    }
  } catch (e) { console.error('DB write failed:', e.message); }
}

/* ------------------------------ аккаунты ------------------------------ */
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const SAVES_FILE = path.join(DATA_DIR, 'saves.json');
let accounts = {};
let cloudSaves = {};
const sessions = new Map();
try {
  if (fs.existsSync(ACCOUNTS_FILE)) accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8')) || {};
} catch (e) { accounts = {}; }
try {
  if (fs.existsSync(SAVES_FILE)) cloudSaves = JSON.parse(fs.readFileSync(SAVES_FILE, 'utf8')) || {};
} catch (e) { cloudSaves = {}; }
function writeAtomic(file, data) {
  try {
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, data);
    fs.renameSync(tmp, file);
  } catch (e) { /* ignore */ }
}
let persistTimer = 0, accountsDirty = false, savesDirty = false;
function schedulePersist() {
  if (persistTimer) return;
  persistTimer = setTimeout(flushPersist, 350);
}
function flushPersist() {
  if (persistTimer) { clearTimeout(persistTimer); persistTimer = 0; }
  const acc = accountsDirty ? accounts : null;
  const saves = savesDirty ? cloudSaves : null;
  accountsDirty = false;
  savesDirty = false;
  if (dbPool) {
    persistDb(acc, saves);
    return;
  }
  if (acc) writeAtomic(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2));
  if (saves) writeAtomic(SAVES_FILE, JSON.stringify(cloudSaves));
}
function saveAccounts() {
  accountsDirty = true;
  schedulePersist();
}
function saveCloudSaves() {
  savesDirty = true;
  schedulePersist();
}
function accountCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  do {
    s = '';
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  } while (accounts[s]);
  return s;
}
function hashPassword(pass, salt) {
  return crypto.scryptSync(String(pass), salt, 64).toString('hex');
}
function checkPassword(acc, pass) {
  if (!acc || !acc.salt || !acc.hash) return false;
  const h = Buffer.from(hashPassword(pass, acc.salt), 'hex');
  const stored = Buffer.from(acc.hash, 'hex');
  return h.length === stored.length && crypto.timingSafeEqual(h, stored);
}
function makeSession(code) {
  const token = crypto.randomBytes(18).toString('hex');
  sessions.set(token, code);
  return token;
}
function accountByToken(token) {
  const code = sessions.get(String(token || ''));
  return code && accounts[code] ? accounts[code] : null;
}
function publicAccount(acc) {
  return { code: acc.code, name: acc.name, friends: (acc.friends || []).map(c => accounts[c] ? { code: c, name: accounts[c].name } : { code: c, name: '' }) };
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ico': 'image/x-icon'
};

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
function json(res, code, obj) {
  cors(res);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > (limit || 64 * 1024)) { reject(new Error('too_large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'OPTIONS') { cors(res); res.writeHead(204); res.end(); return; }

  if (url.pathname === '/api/health' || url.pathname === '/healthz') {
    json(res, 200, {
      ok: true,
      uptime: Math.round(process.uptime()),
      rooms: typeof rooms !== 'undefined' ? rooms.size : 0,
      accounts: Object.keys(accounts).length,
      smtp: !!getTransport()
    });
    return;
  }

  if (url.pathname === '/api/register' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      const name = String(body.name || '').trim().slice(0, 20);
      const pass = String(body.password || '');
      if (name.length < 2) return json(res, 400, { ok: false, error: 'bad_name' });
      if (pass.length < 4 || pass.length > 64) return json(res, 400, { ok: false, error: 'bad_password' });
      const code = accountCode();
      const salt = crypto.randomBytes(12).toString('hex');
      accounts[code] = { code, name, salt, hash: hashPassword(pass, salt), friends: [], createdAt: Date.now() };
      saveAccounts();
      const token = makeSession(code);
      json(res, 200, { ok: true, code, name, token });
    } catch (e) { json(res, 500, { ok: false, error: String(e) }); }
    return;
  }
  if (url.pathname === '/api/login' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      const code = String(body.code || '').trim().toUpperCase();
      const acc = accounts[code];
      if (!acc || !checkPassword(acc, body.password)) return json(res, 401, { ok: false, error: 'bad_login' });
      const token = makeSession(code);
      json(res, 200, { ok: true, code: acc.code, name: acc.name, token, friends: publicAccount(acc).friends });
    } catch (e) { json(res, 500, { ok: false, error: String(e) }); }
    return;
  }
  if (url.pathname === '/api/logout' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      sessions.delete(String(body.token || ''));
      json(res, 200, { ok: true });
    } catch (e) { json(res, 500, { ok: false, error: String(e) }); }
    return;
  }
  if (url.pathname === '/api/friends' && req.method === 'GET') {
    const acc = accountByToken(url.searchParams.get('token'));
    if (!acc) return json(res, 401, { ok: false, error: 'bad_token' });
    json(res, 200, { ok: true, friends: publicAccount(acc).friends });
    return;
  }
  if ((url.pathname === '/api/friends/add' || url.pathname === '/api/friends/remove') && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      const acc = accountByToken(body.token);
      if (!acc) return json(res, 401, { ok: false, error: 'bad_token' });
      const target = String(body.code || '').trim().toUpperCase();
      if (!accounts[target] || target === acc.code) return json(res, 400, { ok: false, error: 'bad_friend' });
      acc.friends = acc.friends || [];
      if (url.pathname.endsWith('/add')) {
        if (!acc.friends.includes(target)) acc.friends.push(target);
      } else {
        acc.friends = acc.friends.filter(c => c !== target);
      }
      saveAccounts();
      json(res, 200, { ok: true, friends: publicAccount(acc).friends });
    } catch (e) { json(res, 500, { ok: false, error: String(e) }); }
    return;
  }
  if (url.pathname === '/api/save/meta' && req.method === 'GET') {
    const acc = accountByToken(url.searchParams.get('token'));
    if (!acc) return json(res, 401, { ok: false, error: 'bad_token' });
    const rec = cloudSaves[acc.code];
    json(res, 200, { ok: true, hasSave: !!rec, updatedAt: rec ? rec.updatedAt : 0 });
    return;
  }
  if (url.pathname === '/api/save' && req.method === 'GET') {
    const acc = accountByToken(url.searchParams.get('token'));
    if (!acc) return json(res, 401, { ok: false, error: 'bad_token' });
    const rec = cloudSaves[acc.code];
    if (!rec) return json(res, 200, { ok: true, hasSave: false, save: null, updatedAt: 0 });
    json(res, 200, { ok: true, hasSave: true, save: rec.save, updatedAt: rec.updatedAt });
    return;
  }
  if (url.pathname === '/api/save' && req.method === 'POST') {
    try {
      const raw = await readBody(req, 300 * 1024);
      const body = JSON.parse(raw || '{}');
      const acc = accountByToken(body.token);
      if (!acc) return json(res, 401, { ok: false, error: 'bad_token' });
      const save = body.save;
      if (!save || typeof save !== 'object' || !save.started) return json(res, 400, { ok: false, error: 'bad_save' });
      cloudSaves[acc.code] = { save, updatedAt: Date.now() };
      saveCloudSaves();
      json(res, 200, { ok: true, updatedAt: cloudSaves[acc.code].updatedAt });
    } catch (e) { json(res, 400, { ok: false, error: String(e) }); }
    return;
  }

  if (url.pathname === '/api/invite' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      const to = String(body.to || ALLOWED_EMAIL).trim().toLowerCase();
      if (to !== ALLOWED_EMAIL) return json(res, 403, { ok: false, error: 'recipient_not_allowed' });
      const tr = getTransport();
      if (!tr) return json(res, 503, { ok: false, error: 'smtp_not_configured' });
      const from = process.env.SMTP_FROM || process.env.SMTP_USER;
      const info = await tr.sendMail({
        from,
        to,
        subject: String(body.subject || 'Alice in Ufa — приглашение в кооператив').slice(0, 160),
        text: String(body.text || '').slice(0, 8000)
      });
      json(res, 200, { ok: true, id: info.messageId || null });
    } catch (e) {
      json(res, 500, { ok: false, error: String(e && e.message || e) });
    }
    return;
  }

  // static
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';
  const file = path.normalize(path.join(ROOT, pathname));
  if (!file.startsWith(ROOT) || file.includes('node_modules') || file.includes('.env')) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); res.end('Not found'); return; }
    cors(res);
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const cacheControl = /\.(mp3|ogg|wav|m4a)$/i.test(file)
      ? 'public, max-age=86400'
      : /\.(woff2?|png|jpg|jpeg|svg|webp)$/i.test(file)
        ? 'public, max-age=86400'
        : 'no-cache';
    const etag = 'W/"' + st.size.toString(16) + '-' + Math.floor(st.mtimeMs).toString(16) + '"';
    res.setHeader('ETag', etag);
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { 'Cache-Control': cacheControl });
      res.end();
      return;
    }
    const range = req.headers.range;
    const ext = path.extname(file).toLowerCase();
    const compressible = /^\.(js|css|html|json|svg|txt|map)$/.test(ext);
    const ae = String(req.headers['accept-encoding'] || '');
    if (!range && compressible) {
      const useBr = /\bbr\b/.test(ae) && fs.existsSync(file + '.br');
      const useGz = !useBr && /\bgzip\b/.test(ae) && fs.existsSync(file + '.gz');
      if (useBr || useGz) {
        const packed = file + (useBr ? '.br' : '.gz');
        fs.stat(packed, (packedErr, packedStat) => {
          if (packedErr || !packedStat.isFile()) { res.writeHead(500); res.end('Read error'); return; }
          res.writeHead(200, {
            'Content-Type': type,
            'Content-Length': packedStat.size,
            'Content-Encoding': useBr ? 'br' : 'gzip',
            'Cache-Control': cacheControl,
            'Vary': 'Accept-Encoding'
          });
          if (req.method === 'HEAD') { res.end(); return; }
          fs.createReadStream(packed).pipe(res);
        });
        return;
      }
    }
    if (!range && compressible && st.size < 8 * 1024 * 1024) {
      fs.readFile(file, (readErr, buf) => {
        if (readErr) { res.writeHead(500); res.end('Read error'); return; }
        let body = buf, enc = 'identity';
        try {
          if (/\bbr\b/.test(ae)) {
            body = zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } });
            enc = 'br';
          } else if (/\bgzip\b/.test(ae)) {
            body = zlib.gzipSync(buf, { level: 6 });
            enc = 'gzip';
          }
        } catch (e) { body = buf; enc = 'identity'; }
        const headers = {
          'Content-Type': type,
          'Content-Length': body.length,
          'Cache-Control': cacheControl,
          'Vary': 'Accept-Encoding'
        };
        if (enc !== 'identity') headers['Content-Encoding'] = enc;
        res.writeHead(200, headers);
        if (req.method === 'HEAD') res.end(); else res.end(body);
      });
      return;
    }
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (m) {
        let start = m[1] ? parseInt(m[1], 10) : 0;
        let end = m[2] ? parseInt(m[2], 10) : st.size - 1;
        if (!m[1] && m[2]) {
          const suffix = parseInt(m[2], 10);
          start = Math.max(0, st.size - suffix);
          end = st.size - 1;
        }
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= st.size || end >= st.size || start > end) {
          res.writeHead(416, { 'Content-Range': `bytes */${st.size}` });
          res.end();
          return;
        }
        res.writeHead(206, {
          'Content-Type': type,
          'Content-Range': `bytes ${start}-${end}/${st.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Cache-Control': cacheControl
        });
        fs.createReadStream(file, { start, end }).pipe(res);
        return;
      }
    }
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': st.size,
      'Accept-Ranges': 'bytes',
      'Cache-Control': cacheControl
    });
    fs.createReadStream(file).pipe(res);
  });
});

/* ----------------------------- online rooms ----------------------------- */
const rooms = new Map();
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });

function code() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(s) ? code() : s;
}
function seatToken() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
function send(ws, obj) { try { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); } catch (e) {} }
function broadcast(room, obj) { for (const p of room.players) send(p.ws, obj); }
function questPayload(room) {
  return { type: 'world_quest', stage: room.worldQuest.stage, walk: Math.round(room.worldQuest.walk), steps: WORLD_QUEST.steps, rewards: WORLD_QUEST.rewards };
}
const BANK_QUEST = { steps: [500, 1500, 3000], rewards: [100, 200, 400] };
function bankPayload(room) {
  return { type: 'world_bank', bank: Math.round(room.worldBank || 0), stage: room.bankQuest.stage, steps: BANK_QUEST.steps, rewards: BANK_QUEST.rewards };
}
function newPlayer(x, y) { return { x, y, vy: 0, onGround: true, dir: 'right', frame: 0 }; }
function makeRoom(kind) {
  return {
    code: code(), kind: kind === 'world' ? 'world' : 'game', players: [], started: false, tick: null,
    state: null, world: {}, worldQuest: { stage: 0, walk: 0 }, questTick: 0, worldMoney: null, worldBank: null, bankQuest: { stage: 0 }, worldTraffic: null,
    wallets: { p1: null, p2: null },
    inputs: { p1: { left: false, right: false }, p2: { left: false, right: false } },
    createdAt: Date.now()
  };
}
const WORLD_QUEST = { steps: [3000, 8000, 16000], rewards: [50, 100, 200] };
function startGame(room) {
  if (room.players.length < 2) return;
  clearInterval(room.tick);
  room.started = true;
  room.state = {
    p1: newPlayer(110, 228), p2: newPlayer(190, 228),
    items: [], score: 0, time: 45, spawnT: 0, over: false, started: true
  };
  broadcast(room, { type: 'started', state: room.state });
  room.tick = setInterval(() => tick(room), 50);
}
function tick(room) {
  const st = room.state;
  if (!st || st.over) return;
  const dt = 0.05;
  st.time -= dt;
  if (st.time <= 0) { st.time = 0; st.over = true; clearInterval(room.tick); room.tick = null; broadcast(room, { type: 'gameover', score: st.score }); return; }
  const players = [['p1', st.p1], ['p2', st.p2]];
  for (const [role, p] of players) {
    const inp = room.inputs[role];
    if (inp.left) { p.x -= 155 * dt; p.dir = 'left'; }
    if (inp.right) { p.x += 155 * dt; p.dir = 'right'; }
    p.x = Math.max(28, Math.min(452, p.x));
    p.vy += 620 * dt;
    p.y += p.vy * dt;
    if (p.y >= 228) { p.y = 228; p.vy = 0; p.onGround = true; }
    p.frame = p.onGround ? (Math.floor(Date.now() / 120) % 2) : 0;
  }
  st.spawnT -= dt;
  if (st.spawnT <= 0) {
    st.spawnT = 0.55;
    const r = Math.random();
    st.items.push({
      x: 42 + Math.random() * 396, y: 24 + Math.random() * 18,
      vy: 72 + Math.random() * 38,
      kind: r < 0.2 ? 'heart' : r < 0.45 ? 'bomb' : 'coin'
    });
  }
  for (const it of st.items) {
    it.y += it.vy * dt;
    for (const [, p] of players) {
      if (it.got) continue;
      if (Math.abs(it.x - p.x) < 15 && it.y > p.y - 34 && it.y < p.y + 3) {
        it.got = true;
        if (it.kind === 'bomb') st.score = Math.max(0, st.score - 12);
        else if (it.kind === 'heart') st.score += 25;
        else st.score += 10;
      }
    }
  }
  st.items = st.items.filter(it => !it.got && it.y < 236);
  broadcast(room, { type: 'snap', state: st });
}
function removePlayer(ws, immediate) {
  for (const [code, room] of rooms) {
    const idx = room.players.findIndex(p => p.ws === ws);
    if (idx === -1) continue;
    const player = room.players[idx];
    if (room.kind === 'world' && !immediate) {
      player.ws = null;
      player.leftAt = Date.now();
      broadcast(room, { type: 'peer_offline' });
      const token = player.token;
      setTimeout(() => {
        const r = rooms.get(code);
        if (!r) return;
        const p = r.players.find(x => x.token === token);
        if (p && !p.ws) {
          r.players = r.players.filter(x => x !== p);
          if (r.players.length === 0) { rooms.delete(code); }
          else broadcast(r, { type: 'peer_left' });
        }
      }, 45000).unref();
      return;
    }
    room.players.splice(idx, 1);
    if (room.players.length === 0) {
      clearInterval(room.tick); rooms.delete(code);
    } else {
      broadcast(room, { type: 'peer_left' });
      if (room.started) { clearInterval(room.tick); room.started = false; room.state = null; broadcast(room, { type: 'stopped' }); }
    }
    return;
  }
}

wss.on('connection', ws => {
  ws.isAlive = true;
  send(ws, { type: 'hello' });
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', raw => {
    const now = Date.now();
    if (!ws._msgTimes) ws._msgTimes = [];
    ws._msgTimes = ws._msgTimes.filter(t => now - t < 1000);
    if (ws._msgTimes.length >= 40) {
      try { ws.close(1008, 'rate limit'); } catch (e) { /* ignore */ }
      return;
    }
    ws._msgTimes.push(now);
    let m; try { m = JSON.parse(raw.toString()); } catch (e) { return; }
    if (!m || typeof m.type !== 'string') return;
    if (m.type === 'create') {
      removePlayer(ws, true);
      const room = makeRoom(m.mode);
      const player = { ws, role: 'p1', name: String(m.name || 'Элис').slice(0, 20), code: String(m.code || '').slice(0, 12), token: seatToken() };
      room.players.push(player);
      rooms.set(room.code, room);
      send(ws, { type: 'created', room: room.code, role: 'p1', mode: room.kind, token: player.token });
      return;
    }
    if (m.type === 'join') {
      const room = rooms.get(String(m.room || '').toUpperCase());
      if (!room) return send(ws, { type: 'error', error: 'room_not_found' });
      if (room.players.length >= 2) return send(ws, { type: 'error', error: 'room_full' });
      removePlayer(ws, true);
      const player = { ws, role: 'p2', name: String(m.name || 'Роберт').slice(0, 20), code: String(m.code || '').slice(0, 12), token: seatToken() };
      room.players.push(player);
      send(ws, { type: 'joined', room: room.code, role: 'p2', mode: room.kind, token: player.token });
      broadcast(room, { type: 'ready', players: room.players.map(p => ({ role: p.role, name: p.name, code: p.code })) });
      // отдаём новому игроку уже известное состояние мира
      if (room.kind === 'world' && room.world && room.world.p1) {
        send(ws, { type: 'world_state', role: 'p1', state: room.world.p1 });
      }
      if (room.kind === 'world') send(ws, questPayload(room));
      if (room.kind === 'world' && room.worldMoney != null) send(ws, { type: 'world_wallet', money: room.worldMoney });
      if (room.kind === 'world' && room.worldBank != null) send(ws, bankPayload(room));
      if (room.kind === 'world' && room.worldTraffic) send(ws, { type: 'world_traffic', traffic: room.worldTraffic });
      return;
    }
    if (m.type === 'rejoin') {
      const room = rooms.get(String(m.room || '').toUpperCase());
      if (!room) return send(ws, { type: 'error', error: 'room_not_found' });
      const player = room.players.find(p => p.token === String(m.token || ''));
      if (!player) return send(ws, { type: 'error', error: 'seat_not_found' });
      if (player.ws) return send(ws, { type: 'error', error: 'seat_taken' });
      removePlayer(ws, true);
      player.ws = ws;
      player.leftAt = 0;
      send(ws, { type: 'rejoined', room: room.code, role: player.role, mode: room.kind, token: player.token });
      broadcast(room, { type: 'ready', players: room.players.map(p => ({ role: p.role, name: p.name, code: p.code })) });
      if (room.kind === 'world') {
        for (const p of room.players) {
          if (p !== player && p.ws && room.world && room.world[p.role]) {
            send(ws, { type: 'world_state', role: p.role, state: room.world[p.role] });
          }
        }
        send(ws, questPayload(room));
        if (room.worldMoney != null) send(ws, { type: 'world_wallet', money: room.worldMoney });
        if (room.worldBank != null) send(ws, bankPayload(room));
        if (room.worldTraffic) send(ws, { type: 'world_traffic', traffic: room.worldTraffic });
      }
      return;
    }
    if (m.type === 'list_rooms') {
      const list = [];
      for (const r of rooms.values()) {
        if (r.players.length >= 2) continue;
        list.push({ code: r.code, mode: r.kind, players: r.players.length, host: r.players[0] ? r.players[0].name : '', hostCode: r.players[0] ? r.players[0].code : '' });
      }
      send(ws, { type: 'rooms', rooms: list.slice(0, 20) });
      return;
    }
    // room actions
    let room = null, player = null;
    for (const r of rooms.values()) {
      const p = r.players.find(p => p.ws === ws);
      if (p) { room = r; player = p; break; }
    }
    if (!room || !player) return;
    if (room.kind === 'world') {
      if (m.type === 'world_state') {
        const st = m.state || {};
        const prevWallet = room.wallets[player.role];
        let money = Math.max(0, Math.min(999999, Math.round(Number(st.money) || 0)));
        if (prevWallet != null && money > prevWallet + 30000) money = prevWallet + 30000;
        room.wallets[player.role] = money;
        const clean = {
          x: Math.max(0, Math.min(4000, Number(st.x) || 0)),
          y: Math.max(0, Math.min(4000, Number(st.y) || 0)),
          loc: String(st.loc || 'street').slice(0, 24),
          dir: ['up', 'down', 'left', 'right'].indexOf(st.dir) !== -1 ? st.dir : 'down',
          frame: st.frame ? 1 : 0,
          moving: !!st.moving,
          day: Math.max(1, Math.min(9999, Number(st.day) || 1)),
          time: Math.max(0, Math.min(1439, Number(st.time) || 0)),
          weather: ['clear', 'rain', 'snow'].indexOf(st.weather) !== -1 ? st.weather : 'clear',
          money,
          story: Math.max(0, Math.min(5, Number(st.story) || 0))
        };
        const prev = room.world[player.role];
        const partnerRole = player.role === 'p1' ? 'p2' : 'p1';
        const partner = room.world[partnerRole];
        room.world[player.role] = clean;
        if (room.worldMoney == null && player.role === 'p1') {
          room.worldMoney = clean.money;
          broadcast(room, { type: 'world_wallet', money: room.worldMoney });
        }
        if (prev && partner && prev.loc === clean.loc && partner.loc === clean.loc) {
          const move = Math.hypot(clean.x - prev.x, clean.y - prev.y);
          if (move > 0.5 && move < 60 && Math.hypot(clean.x - partner.x, clean.y - partner.y) < 190) {
            room.worldQuest.walk += move;
          }
        }
        let advanced = false;
        while (room.worldQuest.stage < WORLD_QUEST.steps.length &&
               room.worldQuest.walk >= WORLD_QUEST.steps[room.worldQuest.stage]) {
          const reward = WORLD_QUEST.rewards[room.worldQuest.stage];
          room.worldQuest.stage++;
          advanced = true;
          broadcast(room, { type: 'world_quest_done', stage: room.worldQuest.stage, reward });
        }
        room.questTick++;
        if (advanced || room.questTick % 8 === 0) {
          broadcast(room, { type: 'world_quest', stage: room.worldQuest.stage, walk: Math.round(room.worldQuest.walk), steps: WORLD_QUEST.steps, rewards: WORLD_QUEST.rewards });
        }
        for (const p of room.players) if (p !== player) send(p.ws, { type: 'world_state', role: player.role, state: clean });
        return;
      }
      if (m.type === 'world_chat') {
        for (const p of room.players) if (p !== player) send(p.ws, { type: 'world_chat', role: player.role, name: player.name, text: String(m.text || '').slice(0, 90) });
        return;
      }
      if (m.type === 'world_emote') {
        const kind = String(m.emote || '');
        if (['wave', 'wait', 'sit', 'hug'].indexOf(kind) !== -1) {
          for (const p of room.players) if (p !== player) send(p.ws, { type: 'world_emote', role: player.role, emote: kind });
        }
        return;
      }
      if (m.type === 'world_gift') {
        const amount = Math.max(1, Math.min(500, Math.round(Number(m.amount) || 0)));
        if (amount > 0) {
          if (room.worldMoney != null) {
            room.worldMoney = Math.max(0, room.worldMoney - amount);
            broadcast(room, { type: 'world_wallet', money: room.worldMoney });
          }
          for (const p of room.players) if (p !== player) send(p.ws, { type: 'world_gift', role: player.role, name: player.name, amount });
        }
        return;
      }
      if (m.type === 'world_money') {
        if (room.worldMoney == null && player.role === 'p2') return;
        const prev = room.wallets[player.role];
        const money = Math.max(0, Math.min(999999, Math.round(Number(m.money) || 0)));
        if (prev != null && money > prev + 30000) return;
        room.wallets[player.role] = money;
        room.worldMoney = money;
        broadcast(room, { type: 'world_wallet', money: room.worldMoney });
        return;
      }
      if (m.type === 'world_bank') {
        if (room.worldBank == null && player.role === 'p2') return;
        room.worldBank = Math.max(0, Math.min(999999, Math.round(Number(m.bank) || 0)));
        while (room.bankQuest.stage < BANK_QUEST.steps.length &&
               room.worldBank >= BANK_QUEST.steps[room.bankQuest.stage]) {
          const reward = BANK_QUEST.rewards[room.bankQuest.stage];
          room.bankQuest.stage++;
          room.worldBank = Math.min(999999, room.worldBank + reward);
          broadcast(room, { type: 'world_bank_done', stage: room.bankQuest.stage, reward, bank: room.worldBank });
        }
        broadcast(room, bankPayload(room));
        return;
      }
      if (m.type === 'world_traffic') {
        if (!m.traffic || typeof m.traffic !== 'object') return;
        const walkers = Array.isArray(m.traffic.walkers) ? m.traffic.walkers.slice(0, 50) : [];
        const cars = Array.isArray(m.traffic.cars) ? m.traffic.cars.slice(0, 16) : [];
        room.worldTraffic = { walkers, cars };
        for (const p of room.players) if (p !== player) send(p.ws, { type: 'world_traffic', traffic: room.worldTraffic });
        return;
      }
      if (m.type === 'world_ride') {
        const payload = {
          from: String(m.from || '').slice(0, 24),
          loc: String(m.loc || '').slice(0, 24),
          x: Math.max(0, Math.min(99999, Math.round(Number(m.x) || 0))),
          y: Math.max(0, Math.min(99999, Math.round(Number(m.y) || 0)))
        };
        for (const p of room.players) if (p !== player) send(p.ws, { type: 'world_ride', ride: payload });
        return;
      }
      if (m.type === 'world_share') {
        const amount = Math.max(0, Math.min(100000, Math.round(Number(m.amount) || 0)));
        const wallet = room.wallets[player.role];
        if (wallet != null && amount > wallet + 500) return;
        const payload = { amount, reason: String(m.reason || '').slice(0, 32) };
        for (const p of room.players) if (p !== player) send(p.ws, { type: 'world_share', share: payload });
        return;
      }
      if (m.type === 'world_pay') {
        const amount = Math.max(0, Math.min(100000, Math.round(Number(m.amount) || 0)));
        const wallet = room.wallets[player.role];
        if (wallet != null && amount > wallet + 500) return;
        const payload = { amount, reason: String(m.reason || '').slice(0, 32) };
        for (const p of room.players) if (p !== player) send(p.ws, { type: 'world_pay', pay: payload });
        return;
      }
      if (m.type === 'world_heist') {
        const payload = {
          action: String(m.action || '').slice(0, 16),
          role: String(m.role || '').slice(0, 16),
          kind: String(m.kind || '').slice(0, 16),
          success: !!m.success,
          state: m.state && typeof m.state === 'object' ? {
            phase: String(m.state.phase || '').slice(0, 12),
            alarm: Math.max(0, Math.min(100, Number(m.state.alarm) || 0)),
            threat: Math.max(0, Math.min(100, Number(m.state.threat) || 0)),
            loot: Math.max(0, Math.min(99999, Number(m.state.loot) || 0))
          } : null
        };
        for (const p of room.players) if (p !== player) send(p.ws, { type: 'world_heist', heist: payload });
        return;
      }
      if (m.type === 'world_prison') {
        const payload = {
          action: String(m.action || '').slice(0, 16),
          success: !!m.success
        };
        for (const p of room.players) if (p !== player) send(p.ws, { type: 'world_prison', prison: payload });
        return;
      }
      if (m.type === 'leave') { removePlayer(ws); return; }
      return;
    }
    if (m.type === 'start' && player.role === 'p1') { startGame(room); return; }
    if (m.type === 'move') {
      room.inputs[player.role].left = !!m.left;
      room.inputs[player.role].right = !!m.right;
      return;
    }
    if (m.type === 'jump') {
      const p = room.state && room.state[player.role];
      if (p && p.onGround) { p.vy = -245; p.onGround = false; }
      return;
    }
    if (m.type === 'restart' && player.role === 'p1') { startGame(room); return; }
    if (m.type === 'leave') { removePlayer(ws); return; }
  });
  ws.on('close', () => removePlayer(ws));
  ws.on('error', () => removePlayer(ws));
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { try { ws.terminate(); } catch (e) {} continue; }
    ws.isAlive = false;
    try { ws.ping(); } catch (e) {}
  }
  for (const [code, room] of rooms) {
    if (Date.now() - room.createdAt > 2 * 60 * 60 * 1000 && room.players.length === 0) {
      clearInterval(room.tick); rooms.delete(code);
    }
  }
}, 30000).unref();

async function boot() {
  await initDb();
  server.listen(PORT, HOST, () => {
    console.log('Alice in Ufa server on http://localhost:' + PORT);
    console.log('SMTP:', getTransport() ? 'configured' : 'not configured (set SMTP_HOST/SMTP_USER/SMTP_PASS)');
  });
}
boot();

process.on('SIGINT', () => { flushPersist(); clearInterval(); server.close(() => process.exit(0)); });
process.on('SIGTERM', () => { flushPersist(); clearInterval(); server.close(() => process.exit(0)); });
