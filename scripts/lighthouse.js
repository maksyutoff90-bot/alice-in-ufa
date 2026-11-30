/* Local Lighthouse smoke run: starts the game server if needed and prints scores.
   Usage: npm run lighthouse */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');

const PORT = 8793;
const URL = 'http://localhost:' + PORT + '/index.html';
const ROOT = path.resolve(__dirname, '..');

function healthy() {
  return new Promise(resolve => {
    const req = http.get('http://localhost:' + PORT + '/healthz', res => { res.resume(); resolve(res.statusCode === 200); });
    req.on('error', () => resolve(false));
    req.setTimeout(800, () => { req.destroy(); resolve(false); });
  });
}
function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);
  return candidates.find(p => { try { return fs.existsSync(p); } catch (e) { return false; } });
}

(async () => {
  let child = null;
  if (!(await healthy())) {
    child = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
    for (let i = 0; i < 40; i++) {
      if (await healthy()) break;
      await new Promise(r => setTimeout(r, 250));
    }
  }
  if (!(await healthy())) {
    console.error('server did not start on ' + PORT);
    if (child) child.kill();
    process.exit(1);
  }

  const out = path.join(os.tmpdir(), 'alice-lighthouse.json').replace(/\\/g, '/');
  const args = [
    '--yes', 'lighthouse', URL,
    '--quiet',
    '--output=json',
    '--output-path=' + out,
    '--only-categories=performance,accessibility,best-practices,seo',
    '--chrome-flags=--headless=new'
  ];
  const cp = chromePath();
  const run = spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, CHROME_PATH: cp || process.env.CHROME_PATH || '' }
  });
  if (child) child.kill();
  if (run.status !== 0) { console.error('lighthouse failed'); process.exit(run.status || 1); }

  const report = JSON.parse(fs.readFileSync(out, 'utf8'));
  const scores = {};
  for (const [k, v] of Object.entries(report.categories || {})) scores[k] = Math.round((v.score || 0) * 100);
  console.log('Lighthouse: ' + JSON.stringify(scores));
  console.log('Report: ' + out);
  const min = Number(process.env.LH_MIN || 60);
  if ((scores.performance || 0) < min) {
    console.error('Lighthouse performance ' + scores.performance + ' < ' + min);
    process.exit(1);
  }
})();
