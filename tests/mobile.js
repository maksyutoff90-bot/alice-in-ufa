'use strict';
const puppeteer = require('puppeteer-core');
const path = require('path');

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL = process.env.GAME_URL || 'http://localhost:8790/index.html';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    const orig = window.matchMedia.bind(window);
    window.matchMedia = q => q && q.includes('pointer: coarse')
      ? { matches: true, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } }
      : orig(q);
  });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(URL, { waitUntil: 'networkidle2' });
  await page.evaluate(() => window.__UFA.startNew(false));
  await new Promise(r => setTimeout(r, 1700));
  await page.evaluate(() => { for (let i = 0; i < 14; i++) { if (document.getElementById('dialogue').hidden) break; document.getElementById('dlgNext').click(); } });
  await new Promise(r => setTimeout(r, 300));

  const portrait = await page.evaluate(() => ({
    w: innerWidth, h: innerHeight,
    overflowX: document.documentElement.scrollWidth > innerWidth + 1,
    touch: document.body.classList.contains('using-touch'),
    padHidden: document.getElementById('touchPad').hidden,
    phone: !!document.getElementById('btnPhone'),
    weaponBtn: !!document.getElementById('touchWeapon')
  }));
  await page.screenshot({ path: path.join(__dirname, 'mobile-portrait.png') });

  // phone activity
  await page.evaluate(() => document.getElementById('btnPhone').click());
  await new Promise(r => setTimeout(r, 300));
  const phone = await page.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth > innerWidth + 1,
    title: document.getElementById('activityTitle').textContent,
    buttons: [...document.querySelectorAll('#activityActions button')].map(b => b.textContent)
  }));
  await page.screenshot({ path: path.join(__dirname, 'mobile-phone.png') });

  // online lobby
  await page.evaluate(() => { const b = [...document.querySelectorAll('#activityActions button')].find(x => x.textContent.includes('Онлайн')); if (b) b.click(); });
  await new Promise(r => setTimeout(r, 700));
  const online = await page.evaluate(() => ({
    open: !document.getElementById('onlineScreen').hidden,
    overflowX: document.documentElement.scrollWidth > innerWidth + 1,
    status: document.getElementById('onlineStatus').textContent
  }));
  await page.screenshot({ path: path.join(__dirname, 'mobile-online.png') });
  await page.evaluate(() => document.getElementById('onlineClose').click());

  // console scene (portrait)
  await page.evaluate(() => { __UFA.changeLocation('apartment', [5, 4]); });
  await new Promise(r => setTimeout(r, 500));
  await page.evaluate(() => { __UFA.setPos(56, 54); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e', bubbles: true })); });
  await new Promise(r => setTimeout(r, 250));
  await page.evaluate(() => { const b = [...document.querySelectorAll('#activityActions button')].find(x => x.textContent.includes('Играть')); if (b) b.click(); });
  await new Promise(r => setTimeout(r, 500));
  const consoleView = await page.evaluate(() => ({
    open: !document.getElementById('consoleScreen').hidden,
    canvasW: document.getElementById('consoleCanvas').getBoundingClientRect().width,
    viewportW: innerWidth,
    overflowX: document.documentElement.scrollWidth > innerWidth + 1
  }));
  await page.screenshot({ path: path.join(__dirname, 'mobile-console.png') });

  console.log(JSON.stringify({ portrait, phone, online, consoleView, errors, screenshots: ['mobile-portrait.png', 'mobile-phone.png', 'mobile-online.png', 'mobile-console.png'] }, null, 2));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
