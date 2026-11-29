'use strict';
const puppeteer = require('puppeteer-core');
const path = require('path');

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL = process.env.GAME_URL || 'http://localhost:8790/index.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const errors = [];
  const openGame = async () => {
    const p = await browser.newPage();
    p.on('pageerror', e => errors.push(String(e)));
    await p.setViewport({ width: 900, height: 700 });
    await p.goto(URL, { waitUntil: 'networkidle2' });
    await p.evaluate(() => window.__UFA.startNew(false));
    await sleep(1600);
    await p.evaluate(() => { for (let i = 0; i < 16; i++) { if (document.getElementById('dialogue').hidden) break; document.getElementById('dlgNext').click(); } });
    return p;
  };

  const a = await openGame();
  const b = await openGame();
  await a.evaluate(() => window.GAME_ONLINE.open());
  await b.evaluate(() => window.GAME_ONLINE.open());
  await sleep(700);

  await a.evaluate(() => document.getElementById('onlineCreate').click());
  let code = '';
  for (let i = 0; i < 30; i++) {
    await sleep(150);
    code = await a.evaluate(() => document.getElementById('onlineRoomCode').textContent || '');
    if (/^[A-Z2-9]{4}$/.test(code)) break;
  }
  if (!/^[A-Z2-9]{4}$/.test(code)) throw new Error('room code not created: ' + code);

  await b.evaluate(c => { document.getElementById('onlineCode').value = c; document.getElementById('onlineJoin').click(); }, code);
  await sleep(900);

  const startVisible = await a.evaluate(() => !document.getElementById('onlineStart').hidden);
  if (!startVisible) throw new Error('start button not visible for host');
  await a.evaluate(() => document.getElementById('onlineStart').click());
  await sleep(1300);

  const stateA = await a.evaluate(() => ({
    game: !document.getElementById('onlineGameWrap').hidden,
    role: document.getElementById('onlineRole').textContent,
    score: document.getElementById('onlineScore').textContent,
    status: document.getElementById('onlineStatus').textContent
  }));
  const stateB = await b.evaluate(() => ({
    game: !document.getElementById('onlineGameWrap').hidden,
    role: document.getElementById('onlineRole').textContent,
    score: document.getElementById('onlineScore').textContent,
    status: document.getElementById('onlineStatus').textContent
  }));
  if (!stateA.game || !stateB.game) throw new Error('game did not start on both clients');
  if (stateA.role === stateB.role) throw new Error('roles are identical');
  await a.screenshot({ path: path.join(__dirname, 'coop-a.png') });
  await b.screenshot({ path: path.join(__dirname, 'coop-b.png') });

  console.log(JSON.stringify({ code, stateA, stateB, errors }, null, 2));
  await browser.close();
})().catch(e => { console.error('COOP FAIL:', e.message); process.exit(1); });
