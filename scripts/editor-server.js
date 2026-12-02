/* =========================================================
   ALICE IN UFA — локальный сервер визуального редактора сцен.
   Запуск: npm run editor
   Открывает editor.html и принимает POST /api/scenes,
   записывая правки в js/ufa-scenes.js.
   ========================================================= */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const TARGET = path.join(ROOT, 'js', 'ufa-scenes.js');
const MAX_BODY = 8 * 1024 * 1024;

function argValue(name, fallback) {
  const hit = process.argv.slice(2).find(a => a === name || a.startsWith(name + '='));
  if (!hit) return fallback;
  if (hit.indexOf('=') >= 0) return hit.split('=').slice(1).join('=');
  return true;
}

const PORT = Number(argValue('--port', process.env.EDITOR_PORT || 8123));
const OPEN = !argValue('--no-open', false);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.map': 'application/json; charset=utf-8'
};

const ROOT_FILES = new Set(['/editor.html', '/index.html', '/manifest.json', '/sw.js']);
const PREFIXES = ['/css/', '/js/', '/assets/'];

function send(res, code, body, type, extra) {
  const headers = Object.assign({
    'Content-Type': type || 'text/plain; charset=utf-8',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff'
  }, extra || {});
  res.writeHead(code, headers);
  res.end(body);
}

function sendJson(res, code, data) {
  send(res, code, JSON.stringify(data), MIME['.json']);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('Слишком большой JSON (лимит 8 МБ)'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function validatePack(pack) {
  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) throw new Error('Ожидался объект сцены');
  if (!pack.locations || typeof pack.locations !== 'object' || Array.isArray(pack.locations)) {
    throw new Error('Нет поля locations');
  }
  for (const id of Object.keys(pack.locations)) {
    const loc = pack.locations[id];
    if (!loc || typeof loc !== 'object' || Array.isArray(loc)) throw new Error('Локация ' + id + ' повреждена');
    if (loc.props != null && !Array.isArray(loc.props)) throw new Error('props у ' + id + ' — не массив');
    if (loc.visitors != null && !Array.isArray(loc.visitors)) throw new Error('visitors у ' + id + ' — не массив');
    if (loc.npc != null && typeof loc.npc !== 'object') throw new Error('npc у ' + id + ' повреждён');
  }
  return true;
}

function writeScenes(pack) {
  const clean = {
    version: 1,
    updated: new Date().toISOString(),
    locations: pack.locations
  };
  const code = '/* =========================================================\n' +
    '   ALICE IN UFA — сцены из визуального редактора\n' +
    '   Файл создан автоматически. Запуск редактора: npm run editor\n' +
    '   ========================================================= */\n' +
    'window.GAME_SCENES = ' + JSON.stringify(clean, null, 2) + ';\n';
  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, code, 'utf8');
  return clean;
}

function serveFile(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (e) {
    send(res, 400, 'Bad URL');
    return;
  }

  if (pathname === '/' || pathname === '/editor' || pathname === '/editor/') pathname = '/editor.html';

  const allowed = ROOT_FILES.has(pathname) || PREFIXES.some(p => pathname.startsWith(p));
  if (!allowed || pathname.indexOf('\0') >= 0) {
    send(res, 404, 'Not found');
    return;
  }

  const file = path.resolve(ROOT, '.' + pathname);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
    send(res, 403, 'Forbidden');
    return;
  }

  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) {
      send(res, 404, 'Not found');
      return;
    }
    const ext = path.extname(file).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': /\.(html|js|css|json)$/.test(ext) ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    };
    res.writeHead(200, headers);
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const pathname = (() => {
    try { return new URL(req.url, 'http://localhost').pathname; } catch (e) { return ''; }
  })();

  if (pathname === '/api/scenes') {
    if (req.method === 'POST') {
      readBody(req).then(raw => {
        let pack;
        try { pack = JSON.parse(raw); } catch (e) { throw new Error('Некорректный JSON: ' + e.message); }
        validatePack(pack);
        const clean = writeScenes(pack);
        console.log('[editor] сохранено: ' + Object.keys(clean.locations).length + ' локаций → js/ufa-scenes.js');
        sendJson(res, 200, {
          ok: true,
          file: 'js/ufa-scenes.js',
          locations: Object.keys(clean.locations).length,
          updated: clean.updated
        });
      }).catch(err => {
        console.error('[editor] ошибка сохранения: ' + err.message);
        sendJson(res, 400, { ok: false, error: err.message });
      });
      return;
    }
    if (req.method === 'GET') {
      try {
        const text = fs.readFileSync(TARGET, 'utf8');
        sendJson(res, 200, { ok: true, file: 'js/ufa-scenes.js', source: text });
      } catch (e) {
        sendJson(res, 404, { ok: false, error: 'js/ufa-scenes.js пока нет' });
      }
      return;
    }
    sendJson(res, 405, { ok: false, error: 'Только GET или POST' });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'Method not allowed');
    return;
  }
  serveFile(req, res);
});

server.on('error', err => {
  if (err.code === 'EADDRINUSE') {
    console.error('\nПорт ' + PORT + ' занят. Запусти с другим портом:\n  npm run editor -- --port=8124\n');
  } else {
    console.error(err);
  }
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + PORT + '/editor.html';
  console.log('\n  Alice Life — редактор сцен');
  console.log('  ' + url);
  console.log('  Ctrl+C — остановить\n');

  if (OPEN) {
    const cmd = process.platform === 'win32'
      ? 'start "" "' + url + '"'
      : process.platform === 'darwin'
        ? 'open "' + url + '"'
        : 'xdg-open "' + url + '"';
    exec(cmd, () => {});
  }
});
