'use strict';
const { spawn } = require('child_process');
const WebSocket = require('ws');
const path = require('path');

const PORT = 18990;
const base = 'http://localhost:' + PORT;
const child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
  env: Object.assign({}, process.env, { PORT: String(PORT), SMTP_HOST: '', SMTP_USER: '', SMTP_PASS: '' }),
  stdio: ['ignore', 'pipe', 'pipe']
});
let out = '';
child.stdout.on('data', d => { out += d; });
child.stderr.on('data', d => { out += d; });

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
async function waitHealth() {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(base + '/api/health'); if (r.ok) return await r.json(); } catch (e) {}
    await sleep(100);
  }
  throw new Error('server did not start: ' + out);
}
function wsClient() {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket('ws://localhost:' + PORT + '/ws');
    ws.once('open', () => resolve(ws));
    ws.once('error', reject);
  });
}
function next(ws, type, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout waiting for ' + type)), ms || 4000);
    const on = raw => {
      let m; try { m = JSON.parse(raw.toString()); } catch (e) { return; }
      if (m.type !== type) return;
      clearTimeout(timer); ws.off('message', on); resolve(m);
    };
    ws.on('message', on);
  });
}

(async () => {
  try {
    const health = await waitHealth();
    if (!health.ok) throw new Error('health failed');
    if (health.smtp !== false) throw new Error('expected smtp off in test');
    const index = await fetch(base + '/index.html');
    if (!index.ok) throw new Error('index not served');

    const a = await wsClient();
    const b = await wsClient();
    const pCreated = next(a, 'created');
    a.send(JSON.stringify({ type: 'create', name: 'Alice' }));
    const created = await pCreated;
    if (!/^[A-Z2-9]{4}$/.test(created.room)) throw new Error('bad room code');

    const pJoined = next(b, 'joined');
    const pReady = next(a, 'ready');
    b.send(JSON.stringify({ type: 'join', room: created.room, name: 'Robert' }));
    const joined = await pJoined;
    await pReady;
    if (created.role !== 'p1' || joined.role !== 'p2') throw new Error('bad roles');

    const pStart = next(a, 'started');
    a.send(JSON.stringify({ type: 'start' }));
    await pStart;
    const pSnap = next(a, 'snap');
    b.send(JSON.stringify({ type: 'move', right: true }));
    const snap = await pSnap;
    if (!snap.state || !snap.state.p1 || !snap.state.p2) throw new Error('bad snapshot');

    const invite = await fetch(base + '/api/invite', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: 'maksyutoff90@gmail.com', subject: 'test', text: 'test' })
    });
    if (invite.status !== 503) throw new Error('expected 503 without SMTP, got ' + invite.status);

    a.terminate(); b.terminate();
    await sleep(120);
    console.log('SMOKE OK:', JSON.stringify({ room: created.room, roles: [created.role, joined.role], snapshot: true, smtp: 'disabled' }));
    child.kill();
    child.once('exit', () => process.exit(0));
    setTimeout(() => process.exit(0), 1200);
  } catch (e) {
    console.error('SMOKE FAIL:', e.message);
    console.error(out);
    child.kill();
    setTimeout(() => process.exit(1), 400);
  }
})();
