'use strict';
const puppeteer = require('puppeteer-core');
const path = require('path');

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL = process.env.GAME_URL || 'http://localhost:8790/index.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const errors = [];
  const openGame = async (ctx) => {
    const p = await (ctx || browser).newPage();
    p.on('pageerror', e => errors.push(String(e)));
    await p.setViewport({ width: 900, height: 700 });
    await p.goto(URL, { waitUntil: 'networkidle2' });
    await p.evaluate(() => window.__UFA.startNew(false));
    await sleep(1600);
    await p.evaluate(() => { for (let i = 0; i < 16; i++) { if (document.getElementById('dialogue').hidden) break; document.getElementById('dlgNext').click(); } });
    await p.evaluate(() => window.GAME_LAZY && window.GAME_LAZY.ensure('online'));
    await p.waitForFunction(() => !!window.GAME_ONLINE, { timeout: 5000 });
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

  // ---------- открытый мир ----------
  const worldCtx = browser.createBrowserContext
    ? await browser.createBrowserContext()
    : await browser.createIncognitoBrowserContext();
  const c = await openGame();
  const d = await openGame(worldCtx);
  await c.evaluate(() => window.GAME_ONLINE.open());
  await d.evaluate(() => window.GAME_ONLINE.open());
  await sleep(700);
  await c.evaluate(() => {
    const w = document.querySelector('.online-mode-btn[data-mode="world"]');
    if (w) w.click();
    document.getElementById('onlineCreate').click();
  });
  let worldCode = '';
  for (let i = 0; i < 30; i++) {
    await sleep(150);
    worldCode = await c.evaluate(() => document.getElementById('onlineRoomCode').textContent || '');
    if (/^[A-Z2-9]{4}$/.test(worldCode)) break;
  }
  if (!/^[A-Z2-9]{4}$/.test(worldCode)) throw new Error('world room not created: ' + worldCode);
  await d.evaluate(() => document.getElementById('onlineRefresh').click());
  await sleep(400);
  const roomList = await d.evaluate(() => [...document.querySelectorAll('.room-row b')].map(b => b.textContent));
  if (!roomList.includes(worldCode)) throw new Error('room list does not show ' + worldCode + ': ' + roomList.join(','));
  await d.evaluate(code => { document.getElementById('onlineCode').value = code; document.getElementById('onlineJoin').click(); }, worldCode);
  await sleep(1000);
  const worldReady = await c.evaluate(() => ({
    enter: !document.getElementById('onlineWorldEnter').hidden,
    startHidden: document.getElementById('onlineStart').hidden,
    status: document.getElementById('onlineStatus').textContent
  }));
  if (!worldReady.enter) throw new Error('world enter button is hidden');
  const friendsD = await d.evaluate(() => JSON.parse(localStorage.getItem('alice-ufa-friends') || '[]'));
  if (!friendsD.length) throw new Error('partner was not added to friends');
  await c.evaluate(() => document.getElementById('onlineWorldEnter').click());
  await d.evaluate(() => document.getElementById('onlineWorldEnter').click());
  await sleep(700);
  const worldOnA = await c.evaluate(() => ({
    active: !!(window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active),
    role: window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.role,
    overlay: document.body.classList.contains('modal-open')
  }));
  const worldOnB = await d.evaluate(() => !!(window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active));
  const questState = await d.evaluate(() => window.GAME_WORLDCOOP.quest);
  if (!questState) throw new Error('world quest state not received');
  await c.evaluate(() => __UFA.changeLocation('street', [50, 50]));
  await d.evaluate(() => __UFA.changeLocation('street', [52, 52]));
  await sleep(500);
  await c.evaluate(() => { __UFA.state.time = 720; __UFA.state.weather = 'rain'; });
  await sleep(2200);
  const clockSync = await d.evaluate(() => ({ time: Math.round(__UFA.state.time), weather: __UFA.state.weather }));
  if (Math.abs(clockSync.time - 720) > 8) throw new Error('time was not synced: ' + clockSync.time);
  if (clockSync.weather !== 'rain') throw new Error('weather was not synced: ' + clockSync.weather);
  await c.evaluate(() => { __UFA.state.money = 777; });
  await sleep(700);
  const walletShared = await d.evaluate(() => __UFA.state.money);
  if (walletShared !== 777) throw new Error('shared wallet was not synced: ' + walletShared);
  await c.evaluate(() => { __UFA.state.money = 1000; });
  await sleep(800);
  const beforeGift = await d.evaluate(() => __UFA.state.money);
  if (beforeGift !== 1000) throw new Error('shared wallet did not sync before gift: ' + beforeGift);
  await c.keyboard.press('KeyG');
  await sleep(900);
  const gift = await d.evaluate(() => __UFA.state.money);
  if (gift !== 975) throw new Error('shared wallet gift failed: ' + gift);
  await c.evaluate(() => __UFA.setPos(800, 800));
  await sleep(900);
  const peerSeen = await d.evaluate(() => {
    const p = window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.peer;
    return p ? { loc: p.loc, x: Math.round(p.x), y: Math.round(p.y) } : null;
  });
  if (!worldOnA.active || !worldOnB) throw new Error('world co-op did not activate');
  if (!peerSeen || peerSeen.loc !== 'street') throw new Error('peer state was not received');
  await sleep(900);
  const trafficSync = await d.evaluate(() => {
    const T = window.GAME_TRAFFIC;
    const w = T && T.walkers && T.walkers[0];
    return { count: T ? T.walkers.length : 0, remote: !!(w && w.remote) };
  });
  if (!trafficSync.count || !trafficSync.remote) throw new Error('remote traffic was not synced: ' + JSON.stringify(trafficSync));
  await c.keyboard.press('Digit1');
  await sleep(400);
  const peerEmote = await d.evaluate(() => window.GAME_WORLDCOOP.peerEmote && window.GAME_WORLDCOOP.peerEmote.kind);
  if (peerEmote !== 'wave') throw new Error('peer emote was not received: ' + peerEmote);
  await c.screenshot({ path: path.join(__dirname, 'coop-world-a.png') });
  await d.screenshot({ path: path.join(__dirname, 'coop-world-b.png') });
  // переподключение гостя
  await d.evaluate(() => window.GAME_ONLINE.abort());
  await sleep(700);
  await d.evaluate(() => window.GAME_ONLINE.open());
  await sleep(700);
  const rejoinVisible = await d.evaluate(() => !document.getElementById('onlineRejoin').hidden);
  if (!rejoinVisible) throw new Error('rejoin button is hidden');
  await d.evaluate(() => document.getElementById('onlineRejoin').click());
  await sleep(900);
  const rejoined = await d.evaluate(() => ({ status: document.getElementById('onlineStatus').textContent, enter: !document.getElementById('onlineWorldEnter').hidden }));
  await d.evaluate(() => document.getElementById('onlineWorldEnter').click());
  await sleep(900);
  const worldBack = await d.evaluate(() => ({ active: !!(window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active) }));
  if (!worldBack.active) throw new Error('world co-op did not resume after rejoin');

  console.log(JSON.stringify({ code, stateA, stateB, worldCode, worldReady, friendsD, worldOnA, peerSeen, trafficSync, peerEmote, clockSync, walletShared, gift, questState, rejoinVisible, rejoined, worldBack, errors }, null, 2));
  await browser.close();
})().catch(e => { console.error('COOP FAIL:', e.message); process.exit(1); });
