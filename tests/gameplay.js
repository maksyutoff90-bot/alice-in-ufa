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

  // faint when energy hits zero -> robbed
  await page.evaluate(() => __UFA.changeLocation('apartment', [11, 10]));
  await sleep(700);
  results.faintStart = await page.evaluate(() => {
    __UFA.state.money = 1000;
    __UFA.state.energy = 0;
    return true;
  });
  await sleep(1000);
  results.faintOpen = await page.evaluate(() => ({
    open: !document.getElementById('faintScreen').hidden,
    title: document.getElementById('faintTitle').textContent,
    button: !document.getElementById('faintDone').hidden
  }));
  await sleep(600);
  await page.evaluate(() => document.getElementById('faintDone').click());
  await sleep(500);
  results.faintAfter = await page.evaluate(() => ({
    open: !document.getElementById('faintScreen').hidden,
    money: __UFA.state.money,
    energy: Math.round(__UFA.state.energy),
    health: Math.round(__UFA.state.health)
  }));
  if (!results.faintOpen.open) throw new Error('faint scene did not open');
  if (results.faintAfter.money !== 850) throw new Error('faint robbery money mismatch: ' + results.faintAfter.money);
  if (results.faintAfter.energy !== 30) throw new Error('faint did not restore energy: ' + results.faintAfter.energy);

  // death reloads the last save
  results.deathStart = await page.evaluate(() => {
    __UFA.state.money = 123;
    __UFA.saveNow();
    __UFA.state.money = 999;
    __UFA.state.hunger = 0;
    __UFA.state.health = 0.01;
    __UFA.state.energy = 80;
    return { saved: 123, live: __UFA.state.money };
  });
  await sleep(2600);
  results.deathAfter = await page.evaluate(() => ({
    money: __UFA.state.money,
    health: Math.round(__UFA.state.health),
    hunger: Math.round(__UFA.state.hunger),
    loc: __UFA.state.loc
  }));
  if (results.deathAfter.money !== 123) throw new Error('death did not reload the save: ' + JSON.stringify(results.deathAfter));

  // pregnancy: toilet test scene, belly, birth and growing child
  await page.evaluate(() => {
    __UFA.state.pregnant = true;
    __UFA.state.pregnancyKnown = false;
    __UFA.state.pregnantDay = __UFA.state.day - 3;
    __UFA.state.baby = false;
  });
  await sleep(1200);
  results.pregTest = await page.evaluate(() => ({
    open: !document.getElementById('pregnancyScreen').hidden,
    title: document.getElementById('pregnancyTitle').textContent
  }));
  await sleep(900);
  await page.evaluate(() => document.getElementById('pregnancyDone').click());
  await sleep(500);
  results.pregKnown = await page.evaluate(() => ({
    known: __UFA.state.pregnancyKnown,
    belly: !!__UFA.look.pregnant
  }));
  if (!results.pregTest.open) throw new Error('pregnancy test scene did not open');
  if (!results.pregKnown.known || !results.pregKnown.belly) throw new Error('pregnancy was not confirmed: ' + JSON.stringify(results.pregKnown));

  await page.evaluate(() => { __UFA.state.pregnantDay = __UFA.state.day - 8; });
  await sleep(900);
  results.birthOpen = await page.evaluate(() => !document.getElementById('birthScreen').hidden);
  await sleep(4200);
  await page.evaluate(() => document.getElementById('birthDone').click());
  await sleep(600);
  results.born = await page.evaluate(() => ({
    baby: __UFA.state.baby,
    pregnant: __UFA.state.pregnant,
    sex: __UFA.state.childSex,
    name: __UFA.state.childName,
    care: Math.round(__UFA.state.childCare),
    crib: __UFA.props.some(p => p.type === 'crib'),
    belly: !!__UFA.look.pregnant
  }));
  if (!results.birthOpen) throw new Error('birth scene did not open');
  if (!results.born.baby || results.born.pregnant || !['boy', 'girl'].includes(results.born.sex) || !results.born.crib) {
    throw new Error('birth result is wrong: ' + JSON.stringify(results.born));
  }
  if (results.born.belly) throw new Error('belly should be gone after birth');

  // child grows to adult and makes a choice
  await page.evaluate(() => { __UFA.state.babyDay = __UFA.state.day - 15; __UFA.state.childStageSeen = 0; });
  await sleep(800);
  results.childAdult = await page.evaluate(() => ({ stage: __UFA.childStage, care: Math.round(__UFA.state.childCare) }));
  await page.evaluate(() => __UFA.openActivity('child'));
  await sleep(500);
  results.childMenu = await page.evaluate(() => [...document.querySelectorAll('#activityActions button')].map(b => b.textContent));
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('#activityActions button')].find(x => /остаётся|stay/i.test(x.textContent));
    if (b) b.click();
  });
  await sleep(500);
  results.childChoice = await page.evaluate(() => __UFA.state.childChoice);
  if (results.childAdult.stage !== 'adult') throw new Error('child did not grow: ' + results.childAdult.stage);
  if (results.childChoice !== 'stay') throw new Error('child decision failed: ' + results.childChoice);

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
