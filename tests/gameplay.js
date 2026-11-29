'use strict';
const puppeteer = require('puppeteer-core');
const path = require('path');

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL = process.env.GAME_URL || 'http://localhost:8790/index.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const errors = [];
  const results = {};

  // ---------- desktop: transit, combat, saves, fullscreen ----------
  const page = await browser.newPage();
  await page.setViewport({ width: 1000, height: 700 });
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(URL, { waitUntil: 'networkidle2' });
  await page.evaluate(() => window.__UFA.startNew(false));
  await sleep(1700);
  await page.evaluate(() => { for (let i = 0; i < 16; i++) { if (document.getElementById('dialogue').hidden) break; document.getElementById('dlgNext').click(); } });

  // transit
  await page.evaluate(() => { __UFA.state.money = 300; __UFA.changeLocation('street', [12, 47]); });
  await sleep(700);
  await page.keyboard.press('KeyE');
  await sleep(500);
  results.transitOpen = await page.evaluate(() => ({
    open: !document.getElementById('transitScreen').hidden,
    stops: document.querySelectorAll('.transit-stop').length,
    money: document.getElementById('transitMoney').textContent
  }));
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('.transit-stop')].find(x => /Кофейня|Cafe/.test(x.textContent));
    if (b) b.click();
  });
  await sleep(3300);
  results.transitDone = await page.evaluate(() => ({
    closed: document.getElementById('transitScreen').hidden,
    money: __UFA.state.money,
    x: Math.round(__UFA.player.x / 16),
    y: Math.round(__UFA.player.y / 16)
  }));

  // metro interior + boarding
  await page.evaluate(() => __UFA.changeLocation('metro', [10, 12]));
  await sleep(700);
  await page.evaluate(() => __UFA.setPos(10 * 16 + 8, 12 * 16 + 14));
  await sleep(200);
  await page.keyboard.press('KeyE');
  await sleep(500);
  results.metro = await page.evaluate(() => ({
    loc: __UFA.state.loc,
    open: !document.getElementById('transitScreen').hidden,
    mode: window.GAME_TRANSIT && window.GAME_TRANSIT.mode
  }));
  if (results.metro.loc !== 'metro' || !results.metro.open || results.metro.mode !== 'metro') {
    throw new Error('metro interior/transit failed: ' + JSON.stringify(results.metro));
  }
  await page.evaluate(() => document.getElementById('transitClose').click());
  await sleep(200);
  await page.evaluate(() => __UFA.changeLocation('street', [70, 50]));
  await sleep(700);

  // combat
  results.combat = await page.evaluate(() => {
    const C = __UFA.combat;
    const ws = GAME_TRAFFIC.walkers;
    ws.forEach(w => { if (w.down > 0) { w.x = __UFA.player.x + 600; w.y = __UFA.player.y + 600; } });
    const w = ws.find(w => w.visible && !w.dead && w.down <= 0);
    w.x = __UFA.player.x + 14; w.y = __UFA.player.y;
    w.hp = 20; w.angry = false; w.attack = 0; w.windup = 0; w.hold = false; w.cower = false;
    C.reset();
    C.setBlock(true);
    const block = C.absorb(10, 'melee');
    C.setBlock(false);
    C.update(0.4);
    const dodgeStart = C.dodge(1, 0);
    const dodge = C.absorb(10, 'melee');
    C.update(0.6);
    C.reset();
    for (let i = 0; i < 3; i++) { __UFA.setAttackCooldown(0); __UFA.attack(); }
    return {
      blockAmount: block.amount, blockFlag: block.blocked,
      dodgeStart, dodgeAmount: dodge.amount, dodgeFlag: dodge.dodged,
      combo: C.combo, best: C.comboBest, dmg: C.hitDamage(), heavy: C.isHeavy(),
      stamina: Math.round(C.stamina)
    };
  });

  // saves + fullscreen
  results.saveSlot = await page.evaluate(() => {
    const ok = __UFA.saveToSlot(1);
    return { ok, stored: !!localStorage.getItem('alice-ufa-slot-1') };
  });
  results.fullscreen = await page.evaluate(() => ({
    button: !!document.getElementById('btnFull'),
    label: document.getElementById('btnFull') && document.getElementById('btnFull').getAttribute('aria-label')
  }));
  await page.click('#btnFull').catch(() => {});
  await sleep(300);
  results.fullscreenState = await page.evaluate(() => ({
    active: !!document.fullscreenElement,
    label: document.getElementById('btnFull').getAttribute('aria-label')
  }));
  if (await page.evaluate(() => !!document.fullscreenElement)) {
    await page.evaluate(() => document.exitFullscreen && document.exitFullscreen());
    await sleep(200);
  }

  // ---------- mobile: joystick ----------
  const m = await browser.newPage();
  await m.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await m.evaluateOnNewDocument(() => {
    const orig = window.matchMedia.bind(window);
    window.matchMedia = q => q && q.includes('pointer: coarse')
      ? { matches: true, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } }
      : orig(q);
  });
  m.on('pageerror', e => errors.push(String(e)));
  await m.goto(URL, { waitUntil: 'networkidle2' });
  await m.evaluate(() => window.__UFA.startNew(false));
  await sleep(1700);
  results.joystick = await m.evaluate(() => {
    const joy = document.getElementById('joystick');
    const knob = document.getElementById('joystickKnob');
    const r = joy.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const pe = (type, x, y) => joy.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, button: 0 }));
    pe('pointerdown', cx, cy);
    pe('pointermove', cx, cy - r.width * 0.3);
    const pressed = { up: __UFA.touchKeys.up, down: __UFA.touchKeys.down, left: __UFA.touchKeys.left, right: __UFA.touchKeys.right };
    const transform = knob.style.transform;
    pe('pointerup', cx, cy - r.width * 0.3);
    const released = { up: __UFA.touchKeys.up, down: __UFA.touchKeys.down };
    return {
      visible: !document.getElementById('touchPad').hidden,
      hasDpad: !!document.querySelector('.dpad'),
      pressed, released, transform,
      blockBtn: !!document.getElementById('touchBlock'),
      dodgeBtn: !!document.getElementById('touchDodge'),
      overflowX: document.documentElement.scrollWidth > innerWidth + 1
    };
  });
  await m.screenshot({ path: path.join(__dirname, 'gameplay-mobile.png') });

  results.errors = errors;
  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
