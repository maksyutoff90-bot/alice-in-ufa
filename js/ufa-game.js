/* =========================================================
   ALICE IN UFA — движок пиксельной жизни
   ========================================================= */
(function () {
  'use strict';

  const D = window.GAME_DATA;
  const ART = window.GAME_ART;
  const AUDIO = window.GAME_AUDIO;
  const COMBAT = window.GAME_COMBAT;
  const WORLD = window.GAME_WORLDCOOP;
  const I = window.UFA_I18N;
  const T = (k, v) => I.t(k, v);
  const TILE = 16, W = 384, H = 240;
  const SAVE_KEY = 'alice-ufa-save-v2';
  const GOAL = D.GOAL || 50000;
  const START_MONEY = D.START_MONEY || 300;

  const $ = id => document.getElementById(id);
  const els = {
    body: document.body, canvas: $('game'),
    hudPlace: $('hudPlace'), hudTag: $('hudTag'),
    hudEnergy: $('hudEnergy'), hudHunger: $('hudHunger'), hudHealth: $('hudHealth'),
    hudAlert: $('hudAlert'), hudAlertVal: $('hudAlertVal'),
    hudGoal: $('hudGoal'), hudMoney: $('hudMoney'), hudTime: $('hudTime'),
    energyBar: $('energyBar'), hungerBar: $('hungerBar'), healthBar: $('healthBar'), goalBar: $('goalBar'),
    btnJournal: $('btnJournal'), btnMap: $('btnMap'), btnPhone: $('btnPhone'), btnLang: $('btnLang'), btnLangTitle: $('btnLangTitle'),
    btnSound: $('btnSound'), btnHelp: $('btnHelp'), soundIcon: $('soundIcon'),
    btnPause: $('btnPause'),
    btnFull: $('btnFull'), fullIcon: $('fullIcon'),
    joystick: $('joystick'), joystickKnob: $('joystickKnob'),
    title: $('titleScreen'), btnContinue: $('btnContinue'), btnNew: $('btnNew'), btnHow: $('btnHow'),
    locationCard: $('locationCard'), locName: $('locName'), locTag: $('locTag'),
    hint: $('hint'),
    dialogue: $('dialogue'), dlgName: $('dlgName'), dlgRole: $('dlgRole'), dlgText: $('dlgText'),
    dlgNext: $('dlgNext'), dlgPortrait: $('dlgPortrait'), dlgBadge: $('dlgBadge'),
    touchPad: $('touchPad'), touchAction: $('touchAction'), touchAttack: $('touchAttack'), touchWeapon: $('touchWeapon'),
    touchBlock: $('touchBlock'), touchDodge: $('touchDodge'),
    hub: $('hubScreen'), hubTabs: $('hubTabs'), hubBody: $('hubBody'), hubHint: $('hubHint'),
    activity: $('activityScreen'), actEyebrow: $('activityEyebrow'), actTitle: $('activityTitle'), actText: $('activityText'),
    actActions: $('activityActions'), actFoot: $('activityFoot'),
    journal: $('journalScreen'), journalBody: $('journalBody'),
    map: $('mapScreen'), mapSvg: $('mapSvg'), mapList: $('mapList'),
    help: $('helpScreen'),
    ending: $('endingScreen'), certStats: $('certStats'), certFrom: $('certFrom'),
    btnCertJournal: $('btnCertJournal'), btnCertContinue: $('btnCertContinue'),
    toasts: $('toasts'), fade: $('fade'),
    courier: $('courierHud'), courierTimer: $('courierTimer'), courierTask: $('courierTask'),
    courierAddress: $('courierAddress'), courierProgress: $('courierProgress'), courierCancel: $('courierCancel'),
    merchHud: $('merchHud'), merchTimer: $('merchTimer'), merchTask: $('merchTask'),
    merchBoxes: $('merchBoxes'), merchRestocked: $('merchRestocked'), merchPay: $('merchPay'),
    merchCancel: $('merchCancel'), merchKicker: $('merchKicker')
  };
  const ctx = els.canvas.getContext('2d');
  let pxScale = 1;
  ctx.imageSmoothingEnabled = false;

  /* ------------------------------ state ------------------------------ */
  function fresh() {
    return {
      loc: 'apartment', x: 0, y: 0, dir: 'down',
      money: START_MONEY, earned: 0, energy: 100, hunger: 100, health: 100,
      time: 9 * 60, day: 1, clients: 0, skill: 0,
      salon: 'none', courseDriving: false, courseShooting: false, policeTraining: 0,
      driver: false, weaponLicense: false, police: false,
      car: false, carActive: false, carType: 'soviet', carColor: '#c9a06a',
      carX: null, carY: null, carAngle: 0, garage: [], carStolen: false,
      storyStep: 0, storyClientBase: 0, badPoints: 0, alignment: 'neutral', badFinal: false, coopUnlocked: false,
      outfit: 0, mask: false, lockpick: 0, drill: 0, storeClosedUntil: 0, bankClosedUntil: 0,
      inPrison: false, prisonDays: 0, prisonTool: false, prisonUniform: false, prisonKeys: false, prisonAlert: 0, prisonRival: 'none', prisonEscaped: false,
      wanted: 0, drunk: 0, barQuest: null, storeStock: null, bakeryHired: false,
      weather: 'clear', weatherDay: 1, eventDay: 0,
      sms: [], smsSent: 0,
      corruption: 0, robertLeft: false, robertLetter: false, clubTipTotal: 0, clubShowTips: 0,
      romance: 0, dateDay: 0, nightDay: 0,
      pregnant: false, pregnantDay: 0, pregnancyKnown: false, baby: false, babyDay: 0,
      childSex: '', childName: '', childCare: 100, childCareDay: 0, childStageSeen: 0, childChoice: '', childSick: false, childLetterDay: 0, childLetters: 0,
      childMood: 70, childGifts: 0, childBirthday: 0, childVisitDay: 0, childWithRobertUntil: 0,
      furniture: [], furnitureOrders: [],
      gun: null, ammo: { pistol: 0, smg: 0, rocket: 0 }, weapon: null, melee: null, arenaWeapon: 'fists', arenaBest: 0, arenaTop: [], scrap: 0, sold: false,
      businessKiosk: false, businessWash: false, rentDue: 0, escapePlan: 0, seasonSeen: 0, investValue: 0,
      businessPending: 0, jobRep: 0, jobShifts: 0, saveVersion: 2, ngPlus: 0, savedAt: 0,
      photos: [], souvenirs: [],
      jointKiosk: false, jointWash: false, loan: 0, loanDue: 0, loanTakenDay: 0, collectors: 0,
      ach: [], robberyCount: 0, bankRobbed: 0, rentPaidTotal: 0, beenPrison: false, taxiDone: 0,
      hairStyle: 'long', clothes: [0, 1, 2, 'hair_long'],
      married: false, weddingDay: 0,
      bank: 0, impound: [],
      visits: ['apartment'], finished: false, started: false
    };
  }
  let state = fresh();
  let cities = D.getCities(I.lang);
  let scene = null;
  let player = { x: 0, y: 0, dir: 'down', anim: 0, moving: false, frame: 0 };
  let keys = {}, touchKeys = { up: false, down: false, left: false, right: false };
  const DEFAULT_BINDS = { interact: 'KeyE', attack: 'KeyF', block: 'KeyK', dodge: 'KeyC', phone: 'KeyP', journal: 'KeyJ', map: 'KeyM' };
  let binds = Object.assign({}, DEFAULT_BINDS);
  try { const saved = JSON.parse(localStorage.getItem('alice-ufa-keybinds') || 'null'); if (saved) binds = Object.assign(binds, saved); } catch (e) { /* ignore */ }
  let captureBind = '';
  const padKeys = { up: false, down: false, left: false, right: false };
  let padPrev = {}, padBlocking = false, padSeen = false;
  let mode = 'title';
  let overlay = null;
  let target = null;
  let lastHint = '';
  let lastTime = 0, timeSpeed = 1.8, locTimer = null, stepTimer = 0;
  let apartmentBg = null;
  let dialog = { active: false, lines: [], i: 0, onDone: null, typing: false, full: '', timer: null, resolve: null };
  let particles = [];
  let lastSaveMin = -1;
  let saveDotT = null;
  let cam = { x: 0, y: 0 };
  let waypoint = null;
  let courier = null;
  let courierCoop = false;
  function courierCoopNear() {
    return state.loc === 'street' && coopPartnerNear(260);
  }
  let driving = false;
  let sleeping = false;
  let jobIntroActive = false;
  let car = { x: 0, y: 0, angle: 0, speed: 0 };
  let taxi = null;
  let ambulance = null;
  let ambulanceQueue = [];
  let ambulanceTimer = -1;
  let arrest = null;
  let invuln = 0, damageFlash = 0, dying = false, fainting = false, starveWarned = false;
  let lastTrafficSent = 0;
  let snowPrints = [];
  let lastBankDay = 0;
  let tutorialShown = false;
  let attackCool = 0, attackAnim = 0;
  let cashDrops = [];
  let cashPop = null;
  let weaponDrops = [];
  let playerShots = [];
  let attackKind = 'punch';
  let storeShoppers = [], storeSpawnT = 0, storeRestockT = 0, storeScanFx = 0;
  let patrons = [];
  let chaseThemeOn = false;
  let radioStation = 0;
  let peerClockAt = 0;
  const RADIO_STATIONS = [null, 'street', 'cafe', 'bar', 'club'];
  let merchShift = null;
  let postShift = null;
  let navPulse = 0;
  let lastDistrict = '';
  let mapFilter = 'all';
  let storyGoalNotified = false;
  let robertAI = null;
  let catAI = null;
  let roachBusy = false;
  let smsTimer = 45, smsNagTimer = 0;
  let pendingLetter = false;
  let clubTips = [], clubTipTimer = 1.2;
  let clubShout = null, clubShoutTimer = 5;
  let clubStaffTimer = 26;
  let clubSwap = null;
  let pendingFurnitureRefresh = false;
  const ROBERT_SMS = ['robert.sms1', 'robert.sms2', 'robert.sms3', 'robert.sms4'];
  let resisting = false, resistCooldown = 0;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isTouch = isIOS || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  if (isIOS) els.body.classList.add('ios');
  const current = () => cities.find(c => c.id === state.loc) || cities[0];

  /* ------------------------------ helpers ------------------------------ */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const delay = ms => new Promise(r => setTimeout(r, ms));
  const timeStr = m => {
    m = Math.floor(((m % 1440) + 1440) % 1440);
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  };
  const fmtMoney = n => '$' + Math.floor(Math.abs(Number(n) || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const savings = () => (Number(state.money) || 0) + (Number(state.bank) || 0);
  function takePhoto() {
    const src = els.canvas;
    if (!src) return;
    const out = document.createElement('canvas');
    out.width = src.width; out.height = src.height;
    const g = out.getContext('2d');
    g.drawImage(src, 0, 0);
    const h = out.height;
    g.fillStyle = 'rgba(6,10,16,.65)';
    g.fillRect(0, h - 22, out.width, 22);
    const peerHere = window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active && window.GAME_WORLDCOOP.peer &&
      window.GAME_WORLDCOOP.peer.loc === state.loc;
    const who = peerHere
      ? T('photo.together', { name: window.GAME_WORLDCOOP.peer.name || 'Robert' })
      : T('photo.solo');
    g.fillStyle = '#ffe8c0';
    g.font = '700 10px "Golos Text", sans-serif';
    g.textBaseline = 'middle';
    g.fillText(T('photo.caption', { day: state.day, time: timeStr(state.time) }) + ' · ' + who, 8, h - 11);
    const a = document.createElement('a');
    a.download = 'alice-ufa-' + Date.now() + '.png';
    a.href = out.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    a.remove();
    try {
      const thumb = document.createElement('canvas');
      thumb.width = 192; thumb.height = 120;
      const tg = thumb.getContext('2d');
      tg.imageSmoothingEnabled = false;
      tg.drawImage(out, 0, 0, 192, 120);
      const u = thumb.toDataURL('image/jpeg', 0.62);
      const f = out.toDataURL('image/jpeg', 0.72);
      state.photos.push({ u, f, d: state.day, l: current().name || '', c: T('photo.caption', { day: state.day, time: timeStr(state.time) }) });
      if (state.photos.length > 8) state.photos.shift();
      save();
    } catch (e) { /* ignore */ }
    toast(T('photo.saved'), 'ok', '📸');
  }
  function phaseOf() {
    const h = (((state.time % 1440) + 1440) % 1440) / 60;
    if (h >= 5 && h < 8) return 'morning';
    if (h >= 8 && h < 17) return 'day';
    if (h >= 17 && h < 21) return 'evening';
    return 'night';
  }
  function ensureDealer() {
    if (state.loc !== 'street' || !scene) return;
    const has = scene.npcs.some(n => n.dealer);
    const want = phaseOf() === 'night';
    if (want && !has) {
      scene.npcs.push({
        name: T('gunDealer.name'), role: T('gunDealer.role'), roleEn: 'arms dealer',
        x: 46.4, y: 42.7,
        look: {
          skin: '#c99672', hair: '#1a1210', hairStyle: 'short',
          coat: '#26262e', scarf: '#6a3a8a', pants: '#1e222a',
          hatType: 'cap', hat: '#111118', glasses: 'dark',
          build: 'stocky', noStar: true
        },
        dealer: true, greeting: [T('gunDealer.text')], questions: [], after: [],
        idx: scene.npcs.length
      });
    } else if (!want && has) {
      scene.npcs = scene.npcs.filter(n => !n.dealer);
    }
  }
  function toast(text, kind, icon) {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    const ico = document.createElement('span'); ico.className = 't-ico'; ico.textContent = icon || (kind === 'ok' ? '✦' : '•');
    const b = document.createElement('span'); b.textContent = text;
    el.appendChild(ico); el.appendChild(b);
    els.toasts.appendChild(el);
    while (els.toasts.childElementCount > 3) els.toasts.firstElementChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 3000);
  }

  /* ------------------------------ save ------------------------------ */
  const SLOT_PREFIX = 'alice-ufa-slot-';
  function slotKey(n) { return SLOT_PREFIX + n; }
  function saveToSlot(n) {
    if (!state.started) return false;
    try { localStorage.setItem(slotKey(n), JSON.stringify(state)); return true; } catch (e) { return false; }
  }
  function loadSlotData(n) {
    try {
      const raw = localStorage.getItem(slotKey(n));
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d && d.started ? d : null;
    } catch (e) { return null; }
  }
  function slotInfo(n) {
    const d = loadSlotData(n);
    if (!d) return null;
    return { money: d.money || 0, earned: d.earned || 0, day: d.day || 1, loc: d.loc || 'apartment' };
  }
  let saveTimer = 0;
  function writeSave() {
    if (!state.started) return;
    state.savedAt = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
    const dot = document.getElementById('saveDot');
    if (dot) {
      dot.classList.add('on');
      clearTimeout(saveDotT);
      saveDotT = setTimeout(() => dot.classList.remove('on'), 800);
    }
  }
  function save() {
    if (!state.started || saveTimer) return;
    saveTimer = setTimeout(() => { saveTimer = 0; writeSave(); }, 250);
  }
  function flushSave() {
    if (!saveTimer) return;
    clearTimeout(saveTimer);
    saveTimer = 0;
    writeSave();
  }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || !d.started) return null;
      return d;
    } catch (e) { return null; }
  }
  function applySave(d) {
    const st = fresh();
    for (const k in st) if (d[k] !== undefined) st[k] = d[k];
    if (!Array.isArray(st.garage)) st.garage = [];
    st.garage = st.garage.filter(g => g && g.type).map((g, i) => ({
      type: g.type || 'soviet',
      color: g.color || '#c9a06a',
      slot: typeof g.slot === 'number' ? g.slot : i
    })).slice(0, 4);
    if (st.car && !st.carActive && !st.garage.length) {
      if (st.carX != null && st.carY != null) st.carActive = true;
      else st.garage.push({ type: 'soviet', color: '#c9a06a', slot: 0 });
    }
    st.carType = st.carType || 'soviet';
    st.carColor = st.carColor || '#c9a06a';
    st.car = !!(st.carActive || st.garage.length);
    st.wanted = 0;
    st.drunk = 0;
    st.carStolen = !!st.carStolen;
    st.storyStep = clamp(Number(st.storyStep) || 0, 0, 5);
    st.storyClientBase = clamp(Number(st.storyClientBase) || 0, 0, 9999);
    st.badPoints = clamp(Number(st.badPoints) || 0, 0, 99);
    st.alignment = st.alignment === 'bad' ? 'bad' : 'neutral';
    st.badFinal = !!st.badFinal;
    st.coopUnlocked = !!st.coopUnlocked;
    st.outfit = clamp(Number(st.outfit) || 0, 0, 7);
    st.hairStyle = typeof st.hairStyle === 'string' ? st.hairStyle.slice(0, 12) : 'long';
    st.clothes = Array.isArray(st.clothes)
      ? st.clothes.map(n => typeof n === 'string' && n.indexOf('hair_') === 0 ? n.slice(0, 16) : clamp(Number(n) || 0, 0, 7))
        .filter((n, i, a) => a.indexOf(n) === i)
      : [0, 1, 2, 'hair_long'];
    if (!st.clothes.length || st.clothes.indexOf(0) === -1) st.clothes = [0].concat(st.clothes.filter(n => n !== 0));
    st.mask = !!st.mask;
    st.lockpick = clamp(Number(st.lockpick) || 0, 0, 9);
    st.drill = clamp(Number(st.drill) || 0, 0, 9);
    st.storeClosedUntil = clamp(Number(st.storeClosedUntil) || 0, 0, 9999);
    st.bankClosedUntil = clamp(Number(st.bankClosedUntil) || 0, 0, 9999);
    st.inPrison = !!st.inPrison;
    st.prisonDays = clamp(Number(st.prisonDays) || 0, 0, 30);
    st.prisonTool = !!st.prisonTool;
    st.prisonUniform = !!st.prisonUniform;
    st.prisonKeys = !!st.prisonKeys;
    st.prisonAlert = clamp(Number(st.prisonAlert) || 0, 0, 100);
    if (!['none', 'killed', 'peace'].includes(st.prisonRival)) st.prisonRival = 'none';
    st.prisonEscaped = !!st.prisonEscaped;
    if (!['clear', 'rain', 'snow'].includes(st.weather)) st.weather = 'clear';
    st.weatherDay = clamp(Number(st.weatherDay) || 0, 0, 99999);
    st.eventDay = clamp(Number(st.eventDay) || 0, 0, 99999);
    st.sms = Array.isArray(st.sms) ? st.sms.filter(m => m && m.k).slice(-12).map(m => ({ k: String(m.k), read: !!m.read, day: Number(m.day) || 1, time: Number(m.time) || 0 })) : [];
    st.smsSent = clamp(Number(st.smsSent) || 0, 0, 9999);
    st.corruption = clamp(Number(st.corruption) || 0, 0, 100);
    st.robertLeft = !!st.robertLeft;
    st.robertLetter = !!st.robertLetter;
    st.clubTipTotal = clamp(Number(st.clubTipTotal) || 0, 0, 999999);
    st.clubShowTips = clamp(Number(st.clubShowTips) || 0, 0, 999999);
    st.romance = clamp(Number(st.romance) || 0, 0, 100);
    st.pregnant = !!st.pregnant;
    st.pregnantDay = clamp(Number(st.pregnantDay) || 0, 0, 99999);
    st.pregnancyKnown = !!st.pregnant && !!st.pregnancyKnown;
    st.baby = !!st.baby;
    st.babyDay = clamp(Number(st.babyDay) || 0, 0, 99999);
    st.childSex = st.childSex === 'boy' ? 'boy' : st.childSex === 'girl' ? 'girl' : '';
    st.childName = String(st.childName || '').slice(0, 18);
    st.childCare = clamp(Number(st.childCare) || 100, 0, 100);
    st.childCareDay = clamp(Number(st.childCareDay) || 0, 0, 99999);
    st.childStageSeen = clamp(Number(st.childStageSeen) || 0, 0, 2);
    st.childChoice = st.childChoice === 'stay' ? 'stay' : st.childChoice === 'moscow' ? 'moscow' : '';
    st.childSick = !!st.childSick;
    st.childLetterDay = clamp(Number(st.childLetterDay) || 0, 0, 99999);
    st.childLetters = clamp(Number(st.childLetters) || 0, 0, 999);
    st.childMood = clamp(Number(st.childMood) || 70, 0, 100);
    st.childGifts = clamp(Number(st.childGifts) || 0, 0, 999);
    st.childBirthday = clamp(Number(st.childBirthday) || 0, 0, 99999);
    st.childVisitDay = clamp(Number(st.childVisitDay) || 0, 0, 99999);
    st.childWithRobertUntil = clamp(Number(st.childWithRobertUntil) || 0, 0, 99999);
    st.dateDay = clamp(Number(st.dateDay) || 0, 0, 99999);
    st.nightDay = clamp(Number(st.nightDay) || 0, 0, 99999);
    st.furniture = Array.isArray(st.furniture) ? st.furniture.filter(id => typeof id === 'string').slice(0, 30) : [];
    st.furnitureOrders = Array.isArray(st.furnitureOrders) ? st.furnitureOrders.filter(o => o && typeof o.id === 'string').slice(0, 30).map(o => ({ id: o.id, day: clamp(Number(o.day) || 1, 1, 99999) })) : [];
    st.bank = clamp(Number(st.bank) || 0, 0, 999999);
    if (!Array.isArray(st.impound)) st.impound = [];
    st.impound = st.impound.filter(c => c && c.type).slice(0, 6);
    const ammo = st.ammo && typeof st.ammo === 'object' ? st.ammo : {};
    st.ammo = {
      pistol: clamp(Number(ammo.pistol) || 0, 0, 99),
      smg: clamp(Number(ammo.smg) || 0, 0, 199),
      rocket: clamp(Number(ammo.rocket) || 0, 0, 9)
    };
    if (!['pistol', 'smg', 'rocket'].includes(st.weapon) || !st.ammo[st.weapon]) st.weapon = null;
    st.melee = st.melee === 'bat' ? 'bat' : null;
    st.arenaWeapon = st.arenaWeapon === 'bat' && st.melee === 'bat' ? 'bat' : 'fists';
    st.arenaBest = clamp(Number(st.arenaBest) || 0, 0, 5);
    st.arenaTop = Array.isArray(st.arenaTop) ? st.arenaTop.filter(x => x && Number(x.n) > 0).slice(0, 3).map(x => ({ n: clamp(Number(x.n) || 0, 0, 5), day: clamp(Number(x.day) || 1, 1, 99999) })) : [];
    st.businessKiosk = !!st.businessKiosk;
    st.jointKiosk = !!st.jointKiosk;
    st.jointWash = !!st.jointWash;
    st.loan = clamp(Number(st.loan) || 0, 0, 999999);
    st.loanDue = clamp(Number(st.loanDue) || 0, 0, 99999);
    st.loanTakenDay = clamp(Number(st.loanTakenDay) || 0, 0, 99999);
    st.collectors = clamp(Number(st.collectors) || 0, 0, 99);
    st.ach = Array.isArray(st.ach) ? st.ach.filter(x => typeof x === 'string').slice(0, 64) : [];
    st.robberyCount = clamp(Number(st.robberyCount) || 0, 0, 9999);
    st.bankRobbed = clamp(Number(st.bankRobbed) || 0, 0, 1);
    st.rentPaidTotal = clamp(Number(st.rentPaidTotal) || 0, 0, 999999);
    st.beenPrison = !!st.beenPrison;
    st.taxiDone = clamp(Number(st.taxiDone) || 0, 0, 9999);
    st.married = !!st.married;
    st.weddingDay = clamp(Number(st.weddingDay) || 0, 0, 99999);
    st.businessWash = !!st.businessWash;
    st.rentDue = clamp(Number(st.rentDue) || 0, 0, 99999);
    st.escapePlan = clamp(Number(st.escapePlan) || 0, 0, 100);
    st.seasonSeen = clamp(Number(st.seasonSeen) || 0, 0, 99999);
    st.investValue = clamp(Number(st.investValue) || 0, 0, 999999);
    st.businessPending = clamp(Number(st.businessPending) || 0, 0, 99999);
    st.jobRep = clamp(Number(st.jobRep) || 0, 0, 100);
    st.jobShifts = clamp(Number(st.jobShifts) || 0, 0, 99999);
    st.saveVersion = clamp(Number(st.saveVersion) || 1, 1, 99);
    st.ngPlus = clamp(Number(st.ngPlus) || 0, 0, 99);
    st.savedAt = clamp(Number(st.savedAt) || 0, 0, 9999999999999);
    st.photos = Array.isArray(st.photos) ? st.photos.filter(p => p && typeof p.u === 'string' && p.u.indexOf('data:image/') === 0).slice(-8).map(p => ({ u: p.u.slice(0, 200000), f: typeof p.f === 'string' && p.f.indexOf('data:image/') === 0 ? p.f.slice(0, 500000) : '', d: clamp(Number(p.d) || 1, 1, 99999), l: String(p.l || '').slice(0, 24), c: String(p.c || '').slice(0, 60) })) : [];
    st.souvenirs = Array.isArray(st.souvenirs) ? st.souvenirs.filter(x => typeof x === 'string').slice(0, 24) : [];
    if (!st.weapon) {
      for (const k of ['rocket', 'smg', 'pistol']) if (st.ammo[k] > 0) { st.weapon = k; break; }
    }
    if (st.barQuest && !D.BAR_QUESTS.some(q => q.id === st.barQuest.id)) st.barQuest = null;
    if (d.storeStock && typeof d.storeStock === 'object') {
      st.storeStock = {};
      for (const k of ['bread', 'dairy', 'produce', 'drinks', 'sweets', 'home']) {
        st.storeStock[k] = clamp(Number(d.storeStock[k]) || 0, 0, 8);
      }
    } else st.storeStock = null;
    if (st.saveVersion < 2) {
      if (!Array.isArray(st.photos)) st.photos = [];
      if (!Array.isArray(st.souvenirs)) st.souvenirs = [];
      if (!Array.isArray(st.ach)) st.ach = [];
      st.saveVersion = 2;
    }
    state = st;
    applyOutfit();
  }
  function hasSave() { return !!load(); }

  /* ------------------------------ locations ------------------------------ */
  function build(id, spawn) {
    const loc = cities.find(c => c.id === id) || cities[0];
    state.loc = id;
    snowPrints = [];
    if (COMBAT) COMBAT.reset();
    radioStation = 0;
    chaseThemeOn = id === 'street' && state.wanted > 0;
    if (window.GAME_AUDIO && window.GAME_AUDIO.playLocationTheme) window.GAME_AUDIO.playLocationTheme(chaseThemeOn ? 'chase' : id);
    if (!state.visits.includes(id)) state.visits.push(id);
    const mw = loc.map[0].length, mh = loc.map.length;
    deliverFurniture();
    pendingFurnitureRefresh = false;
    const baseProps = loc.props.slice();
    if (loc.id === 'apartment' && D.FURNITURE) {
      for (const f of D.FURNITURE) {
        if (state.furniture.includes(f.id) && !baseProps.some(p => p.furniture === f.id)) {
          baseProps.push(Object.assign({}, f.prop, { furniture: f.id }));
        }
      }
    }
    if (loc.id === 'apartment' && state.baby && state.childChoice !== 'moscow') {
      const st = childStage();
      baseProps.push({
        type: 'crib', x: 23, y: 11, w: 2, h: 2, action: 'child', stage: st, sex: state.childSex,
        title: T(st === 'baby' ? 'child.crib' : st === 'teen' ? 'child.roomTeen' : 'child.roomAdult'),
        titleEn: 'Child room'
      });
    }
    const solids = new Uint8Array(mw * mh);
    const solidChars = '~#DHKtpPlbxmgfw';
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
      if (solidChars.indexOf(loc.map[y][x]) !== -1) solids[y * mw + x] = 1;
    }
    for (const p of baseProps) {
      if (p.passable) continue;
      for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
        if (x >= 0 && y >= 0 && x < mw && y < mh) solids[y * mw + x] = 1;
      }
    }
    let npcs = [loc.npc].concat(loc.visitors || []).map((n, i) => Object.assign({}, n, { idx: i }));
    if (loc.id === 'apartment' && (state.robertLeft || (WORLD && WORLD.active))) {
      npcs = npcs.filter(n => n.name !== 'Роберт' && n.name !== 'Robert');
    }
    if (loc.id === 'apartment' && state.baby && (state.childChoice !== 'moscow' || state.childVisitDay === state.day) && childStage() !== 'baby') {
      npcs.push({
        name: state.childName, role: T('child.role'), roleEn: 'your child',
        x: 22.3, y: 12.6, look: childLook(),
        greeting: [T('child.greet', { name: state.childName })],
        questions: [], after: [T('child.after')], idx: npcs.length
      });
    }
    scene = {
      loc, w: mw, h: mh, ground: ART.buildGround(loc), entities: ART.mapEntities(loc),
      props: baseProps.map(p => Object.assign({}, p)), npcs, solids, minimap: null
    };
    // window.__scene used only for a temporary debug pass (удалено).
    if (loc.id === 'street') scene.minimap = makeMinimap(scene);
    ensureDealer();
    initOwnerRoutine(loc.id);
    if (window.GAME_TRAFFIC) {
      if (loc.id === 'street') window.GAME_TRAFFIC.build(scene);
      else window.GAME_TRAFFIC.clear();
    }
    if (window.GAME_POLICE) {
      if (loc.id === 'street') window.GAME_POLICE.build(scene);
      else window.GAME_POLICE.clear();
    }
    if (loc.id === 'store') {
      initStoreStock(); attachStoreStock(); initStoreShoppers();
    } else {
      storeShoppers = [];
    }
    initPatrons(loc.id);
    robertAI = loc.id === 'apartment' && !state.robertLeft ? { state: 'idle', timer: 1.2, target: null, bubble: '', moving: false, dir: 'down', faceDir: 'down', speed: 0.75 } : null;
    catAI = loc.id === 'apartment' && loc.cat ? { x: loc.cat[0] + 0.5, y: loc.cat[1] + 0.5, target: null, timer: 2.5, moving: false, purr: 0, purrT: 0.4, dir: 1, frame: 0 } : null;
    const sp = spawn || loc.spawn;
    player.x = sp[0] * TILE + 8;
    player.y = sp[1] * TILE + 14;
    player.dir = 'down'; player.anim = 0; player.moving = false;
    driving = false;
    if (courier && loc.id !== 'street') cancelCourier(true);
    if (state.carActive) ensureCar();
    cam.x = clamp(player.x - W / 2, 0, Math.max(0, mw * TILE - W));
    cam.y = clamp(player.y - H / 2, 0, Math.max(0, mh * TILE - H));
    lastDistrict = '';
    ensureWeather();
    resetWeather();
    target = null; lastHint = '';
    els.hint.hidden = true; els.hint.innerHTML = '';
    if (loc.id === 'street' && state.wanted > 0 && window.GAME_POLICE && !window.GAME_POLICE.active) {
      window.GAME_POLICE.startChase(player.x, player.y, state.wanted);
    }
    updateHUD(); showCard(); save();
  }

  function makeMinimap(sc) {
    const cv = document.createElement('canvas');
    cv.width = sc.w;
    cv.height = sc.h;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(sc.ground, 0, 0, sc.w * TILE, sc.h * TILE, 0, 0, sc.w, sc.h);
    return cv;
  }

  function carModel(type) {
    const t = D.CAR_TYPES && D.CAR_TYPES[type || state.carType] || D.CAR_TYPES && D.CAR_TYPES.soviet;
    if (!t) return { name: 'Машина', nameEn: 'Car' };
    return t;
  }
  function carStats() {
    return carModel(state.carType);
  }
  function hasCar() { return !!(state.carActive || state.garage.length); }
  function syncCar() { state.car = hasCar(); }
  function garageFreeSlot() {
    for (let i = 0; i < 4; i++) if (!state.garage.some(g => g.slot === i)) return i;
    return -1;
  }
  function slotPos(slot) {
    const s = (D.PARKING.slots[slot] || D.PARKING.slots[0]);
    return { x: s.x * TILE + 8, y: s.y * TILE + TILE };
  }
  function inParking(x, y) {
    const p = D.PARKING;
    return x >= p.x * TILE && x <= (p.x + p.w) * TILE && y >= p.y * TILE && y <= (p.y + p.h) * TILE;
  }
  function ensureCar() {
    if (!state.carActive) return;
    if (state.carX == null || state.carY == null) {
      const sp = slotPos(0);
      state.carX = sp.x; state.carY = sp.y; state.carAngle = 0;
    }
    car.x = state.carX; car.y = state.carY; car.angle = state.carAngle || 0; car.speed = 0;
    car.type = state.carType || 'soviet';
    car.color = state.carColor || '#c9a06a';
  }
  const SHELF_CATS = ['bread', 'dairy', 'produce', 'drinks', 'sweets', 'home'];
  function initStoreStock() {
    if (!state.storeStock || typeof state.storeStock !== 'object') state.storeStock = {};
    for (const c of SHELF_CATS) {
      if (typeof state.storeStock[c] !== 'number') state.storeStock[c] = 6;
      state.storeStock[c] = clamp(state.storeStock[c], 0, 8);
    }
  }
  function shelfStock(p) {
    if (!p || !p.cat) return 0;
    initStoreStock();
    return typeof state.storeStock[p.cat] === 'number' ? state.storeStock[p.cat] : 8;
  }
  function attachStoreStock() {
    if (!scene || state.loc !== 'store') return;
    initStoreStock();
    for (const p of scene.props) if (p.type === 'storeShelf' && p.cat) p.stock = state.storeStock[p.cat];
  }
  function setShelfStock(cat, value) {
    initStoreStock();
    state.storeStock[cat] = clamp(value, 0, 8);
    if (scene && state.loc === 'store') {
      for (const p of scene.props) if (p.type === 'storeShelf' && p.cat === cat) p.stock = state.storeStock[cat];
    }
  }
  function refillStoreStock(n) {
    initStoreStock();
    for (const c of SHELF_CATS) state.storeStock[c] = clamp(state.storeStock[c] + n, 0, 8);
    attachStoreStock();
    save();
  }

  function storeBfs(sx, sy, gx, gy) {
    if (!scene) return null;
    const W = scene.w, H = scene.h;
    const key = (x, y) => y * W + x;
    const q = [{ x: sx, y: sy }];
    const seen = new Set([key(sx, sy)]);
    const prev = new Map();
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    while (q.length) {
      const c = q.shift();
      if (c.x === gx && c.y === gy) {
        const path = [];
        let x = gx, y = gy;
        while (!(x === sx && y === sy)) {
          path.push({ x, y });
          const p = prev.get(key(x, y));
          if (!p) return null;
          x = p.x; y = p.y;
        }
        return path.reverse();
      }
      for (const [dx, dy] of dirs) {
        const nx = c.x + dx, ny = c.y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const k = key(nx, ny);
        if (seen.has(k) || scene.solids[ny * W + nx]) continue;
        seen.add(k); prev.set(k, c); q.push({ x: nx, y: ny });
      }
    }
    return null;
  }

  function shopperLook() {
    return {
      skin: ['#f0c9a5', '#e8bb91', '#dda87e', '#c98d63'][Math.floor(Math.random() * 4)],
      hair: ['#241a18', '#3b2a20', '#8c5a33', '#5a3a26'][Math.floor(Math.random() * 4)],
      hairStyle: Math.random() < .5 ? 'short' : 'long',
      coat: ['#3d6c99', '#8a5a4a', '#5b6b4a', '#7a4a62', '#c8443b', '#d9a64f'][Math.floor(Math.random() * 6)],
      hat: '#e8b45a', hatType: Math.random() < .25 ? 'beanie' : 'none',
      pants: '#33414f', item: 'bag', noStar: true
    };
  }
  function spawnStoreShopper() {
    if (!scene || state.loc !== 'store') return;
    initStoreStock();
    const shelves = scene.props.filter(p => p.type === 'storeShelf' && p.cat);
    const withStock = shelves.filter(p => shelfStock(p) > 0);
    if (!withStock.length) return;
    const order = withStock.slice().sort(() => Math.random() - .5);
    const door = { x: 4, y: 11 };
    for (const startShelf of order) {
      const first = { x: startShelf.x + 1, y: startShelf.y + startShelf.h };
      const path = storeBfs(door.x, door.y, first.x, first.y);
      if (!path) continue;
      const count = 1 + Math.floor(Math.random() * Math.min(3, order.length));
      const chosen = order.slice(0, count);
      if (!chosen.includes(startShelf)) chosen[0] = startShelf;
      storeShoppers.push({
        x: (door.x + 0.5) * TILE, y: (door.y + 0.5) * TILE + 6,
        tx: door.x, ty: door.y,
        path, pi: 0, phase: 'shelf', si: 0, shelves: chosen, basket: [],
        scanIndex: 0, scanTotal: 0,
        look: shopperLook(), dir: 'down', frame: 0, anim: 0,
        wait: 0, next: null, active: true, respawn: 0
      });
      return;
    }
  }
  function initStoreShoppers() {
    storeShoppers = []; storeSpawnT = 0.3; storeRestockT = 45;
    for (let i = 0; i < 4; i++) spawnStoreShopper();
  }
  function shopperMove(s, dt) {
    if (!s.path || s.pi >= s.path.length) return;
    const node = s.path[s.pi];
    const tx = (node.x + 0.5) * TILE, ty = (node.y + 0.5) * TILE + 6;
    const dx = tx - s.x, dy = ty - s.y;
    const d = Math.hypot(dx, dy);
    if (d <= 2.5) { s.x = tx; s.y = ty; s.pi++; return; }
    s.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    s.x += dx / d * 34 * dt;
    s.y += dy / d * 34 * dt;
    s.anim += dt * 7;
    s.frame = Math.floor(s.anim) % 2;
  }
  function shopperArrive(s) {
    if (s.phase === 'shelf') {
      const shelf = s.shelves[s.si];
      if (shelf && shelfStock(shelf) > 0) {
        setShelfStock(shelf.cat, shelfStock(shelf) - 1);
        s.basket.push(shelf.cat);
      }
      s.si++;
      if (s.si < s.shelves.length) {
        s.next = 'shelf';
        s.wait = 0.45;
      } else {
        s.phase = 'checkout';
        s.next = 'checkout';
        s.wait = 0.55;
      }
    } else if (s.phase === 'checkout') {
      s.phase = 'scan';
      s.scanIndex = 0;
      s.scanTotal = s.basket.length;
      s.wait = 0.45;
    } else if (s.phase === 'leave') {
      s.active = false;
      s.respawn = 2 + Math.random() * 4;
    }
  }
  function scanShopper(s) {
    if (s.scanIndex < s.scanTotal) {
      s.scanIndex++;
      storeScanFx = 0.35;
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('scan');
      s.wait = 0.5;
    } else {
      s.phase = 'leave';
      s.next = 'leave';
      s.wait = 0.5;
    }
  }
  function shopperContinue(s) {
    const tx = s.tx != null ? s.tx : 4;
    const ty = s.ty != null ? s.ty : 11;
    let goal;
    if (s.next === 'shelf') {
      const shelf = s.shelves[s.si];
      if (!shelf) { s.next = 'checkout'; return shopperContinue(s); }
      goal = { x: shelf.x + 1, y: shelf.y + shelf.h };
    } else if (s.next === 'checkout') goal = { x: 10, y: 11 };
    else if (s.next === 'leave') goal = { x: 4, y: 11 };
    else { s.active = false; return; }
    const path = storeBfs(tx, ty, goal.x, goal.y);
    if (!path) { s.active = false; return; }
    s.path = path; s.pi = 0; s.next = null;
  }
  function updateStoreShoppers(dt) {
    if (state.loc !== 'store' || !scene) return;
    initStoreStock();
    storeSpawnT -= dt;
    storeRestockT -= dt;
    if (storeRestockT <= 0) {
      const cat = SHELF_CATS[Math.floor(Math.random() * SHELF_CATS.length)];
      if (state.storeStock[cat] < 8) setShelfStock(cat, state.storeStock[cat] + 1);
      storeRestockT = 42 + Math.random() * 30;
    }
    if (storeSpawnT <= 0) {
      const active = storeShoppers.filter(s => s.active).length;
      if (active < 4) spawnStoreShopper();
      storeSpawnT = 2.5 + Math.random() * 3;
    }
    for (const s of storeShoppers) {
      if (!s.active) {
        s.respawn -= dt;
        continue;
      }
      if (s.wait > 0) {
        s.wait -= dt;
        if (s.wait <= 0) {
          if (s.phase === 'scan') scanShopper(s);
          else shopperContinue(s);
        }
        continue;
      }
      if (s.path && s.pi < s.path.length) {
        shopperMove(s, dt);
        s.tx = s.path[Math.max(0, s.pi - 1)].x;
        s.ty = s.path[Math.max(0, s.pi - 1)].y;
      } else {
        shopperArrive(s);
      }
    }
    if (storeShoppers.length > 10) storeShoppers = storeShoppers.filter(s => s.active);
  }

  /* ------------------------------ посетители кафе, бара, салона, клуба ------------------------------ */
  const PATRON_PLANS = {
    cafe: { count: 4, aisle: [10, 9], spots: [[3, 8], [7, 8], [17, 8], [21, 8], [4, 10], [12, 10], [3, 11], [21, 11]] },
    bar: { count: 5, aisle: [10, 10], spots: [[5, 5], [8, 5], [11, 5], [3, 10], [15, 10], [16, 5], [4, 11], [16, 11]] },
    salon: { count: 3, aisle: [10, 8], spots: [[3, 7], [6, 7], [18, 7], [21, 7], [13, 10], [5, 11], [20, 11]] },
    club: { count: 3, aisle: [10, 8], spots: [[2, 5], [4, 5], [6, 5], [8, 6], [10, 6], [3, 7], [7, 7]] }
  };
  const PATRON_CHAT = {
    cafe: ['patron.cafe1', 'patron.cafe2', 'patron.cafe3', 'patron.cafe4', 'patron.cafe5'],
    bar: ['patron.bar1', 'patron.bar2', 'patron.bar3', 'patron.bar4', 'patron.bar5'],
    salon: ['patron.salon1', 'patron.salon2', 'patron.salon3', 'patron.salon4', 'patron.salon5'],
    club: ['patron.club1', 'patron.club2', 'patron.club3', 'patron.club4', 'patron.club5']
  };
  const STAFF_PLANS = {
    cafe: { route: [[10, 4], [10, 9], [4, 9], [3, 8], [7, 8], [17, 8], [21, 8], [21, 10]], item: 'tray', coat: '#ececec', chat: ['staff.cafe1', 'staff.cafe2'] },
    bar: { route: [[10, 4], [10, 10], [4, 10], [3, 10], [15, 10], [16, 10], [16, 5]], item: 'tray', coat: '#2a2a3a', chat: ['staff.bar1', 'staff.bar2'] },
    salon: { route: [[11, 8], [6, 8], [3, 7], [18, 7], [21, 7], [21, 10]], item: 'brush', coat: '#2f2a36', chat: ['staff.salon1', 'staff.salon2'] }
  };
  const WANDER_ROUTES = {
    cafe: [[10, 10], [10, 5], [4, 9], [3, 8], [7, 8], [17, 8], [21, 8], [21, 10]],
    bar: [[10, 10], [10, 5], [4, 10], [3, 10], [15, 10], [18, 4], [16, 5]],
    salon: [[11, 10], [6, 8], [3, 7], [18, 7], [21, 7], [21, 10]],
    club: [[8, 6], [10, 6], [3, 7], [7, 7], [2, 5], [6, 5]]
  };
  const OWNER_ROUTES = {
    cafe: [[10, 4], [4, 9], [20, 8], [12, 2]],
    bar: [[7, 4], [18, 4], [15, 10], [5, 10]],
    salon: [[11, 4], [3, 8], [20, 8], [12, 9]],
    store: [[7, 4], [4, 6], [18, 6], [10, 9]],
    bakery: [[10, 4], [5, 3], [18, 6], [8, 9]]
  };
  let staff = [];
  function setPatronChat(p, text) {
    for (const o of patrons) if (o !== p) o.chatT = 0;
    for (const o of staff) if (o !== p) o.chatT = 0;
    p.chat = text;
    p.chatT = 2.4;
  }

  function patronLook(room) {
    const look = shopperLook();
    look.build = Math.random() < 0.2 ? 'stocky' : 'normal';
    if (room === 'cafe') {
      look.coat = ['#8a5a4a', '#5b6b4a', '#c8443b', '#3d6c99', '#d9a64f'][Math.floor(Math.random() * 5)];
      look.item = Math.random() < 0.75 ? 'cup' : 'bag';
      look.hatType = Math.random() < 0.2 ? 'beanie' : 'none';
    } else if (room === 'bar') {
      look.coat = ['#3a3a4a', '#4a3a3a', '#2f3a4a', '#4a2a3a'][Math.floor(Math.random() * 4)];
      look.item = Math.random() < 0.7 ? 'glass' : 'none';
      look.hatType = Math.random() < 0.15 ? 'cap' : 'none';
      look.noStar = true;
    } else if (room === 'salon') {
      look.coat = ['#b06a7a', '#5b6b8a', '#8a5a7a', '#c9a24f'][Math.floor(Math.random() * 4)];
      look.item = 'none';
      look.hatType = 'none';
    } else if (room === 'club') {
      look.coat = ['#5a2a6a', '#2a4a6a', '#6a2a4a', '#2a2a3a'][Math.floor(Math.random() * 4)];
      look.item = 'glass';
      look.hatType = 'none';
      look.hairStyle = Math.random() < 0.5 ? 'long' : 'short';
    }
    return look;
  }
  function patronOnDuty(p) {
    if (!p || !p.hours) return true;
    const h = (((state.time % 1440) + 1440) % 1440) / 60;
    const a = Number(p.hours[0]) || 0, b = Number(p.hours[1]) || 24;
    return b <= a ? (h >= a || h < b) : (h >= a && h < b);
  }
  function initPatrons(room) {
    patrons = [];
    staff = [];
    const plan = PATRON_PLANS[room];
    if (!plan) return;
    const picks = plan.spots.slice().sort(() => Math.random() - 0.5).slice(0, plan.count);
    const HOURS = {
      cafe: [[7, 15], [11, 20], [16, 23]],
      bar: [[15, 22], [18, 2], [20, 4]],
      club: [[20, 2], [22, 4], [23, 5]]
    };
    let pi = 0;
    for (const [sx, sy] of picks) {
      patrons.push({
        x: (sx + 0.5) * TILE, y: (sy + 0.5) * TILE + 6,
        spot: [sx, sy], targetSpot: [sx, sy], route: [],
        phase: 'idle', timer: 0.6 + Math.random() * 1.8,
        action: '', actionT: 0, chat: '', chatT: 0, lookT: 0.6 + Math.random() * 1.2,
        dir: Math.random() < 0.5 ? 'down' : 'up',
        frame: 0, anim: Math.random() * 4, look: patronLook(room), room,
        hours: (HOURS[room] || [])[pi++ % 3] || null
      });
    }
    const sp = STAFF_PLANS[room];
    if (sp) {
      const [sx, sy] = sp.route[0];
      staff.push({
        x: (sx + 0.5) * TILE, y: (sy + 0.5) * TILE + 6,
        ri: 1 % sp.route.length, phase: 'walk', pause: 0,
        dir: 'down', frame: 0, anim: 0,
        look: { skin: '#e8bb91', hair: '#241a18', hairStyle: 'short', coat: sp.coat, apron: true, pants: '#2a3442', item: sp.item, noStar: true },
        staff: true, room, chat: '', chatT: 0, chatPool: sp.chat, route: sp.route
      });
    }
    const wr = WANDER_ROUTES[room];
    if (wr) {
      for (let i = 0; i < 2; i++) {
        const [sx, sy] = wr[(i * 2 + 2) % wr.length];
        staff.push({
          x: (sx + 0.5) * TILE, y: (sy + 0.5) * TILE + 6,
          ri: (i * 2 + 3) % wr.length, phase: 'walk', pause: 0,
          dir: 'down', frame: 0, anim: Math.random() * 3,
          look: patronLook(room), staff: false, room,
          chat: '', chatT: 0, chatPool: PATRON_CHAT[room], route: wr
        });
      }
    }
  }
  function patronChat(room) {
    const keys = PATRON_CHAT[room] || PATRON_CHAT.cafe;
    return T(keys[Math.floor(Math.random() * keys.length)]);
  }
  function patronWalkTo(p, sx, sy) {
    const plan = PATRON_PLANS[p.room];
    if (!plan) return;
    p.route = [
      { x: (plan.aisle[0] + 0.5) * TILE, y: (plan.aisle[1] + 0.5) * TILE + 6 },
      { x: (sx + 0.5) * TILE, y: (sy + 0.5) * TILE + 6 }
    ];
    p.targetSpot = [sx, sy];
    p.phase = 'walk';
  }
  function stepWalk(p, dt, sp) {
    const n = p.route[0];
    if (!n) return true;
    const dx = n.x - p.x, dy = n.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 2.2) { p.route.shift(); return !p.route.length; }
    p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    p.x += dx / d * sp * dt;
    p.y += dy / d * sp * dt;
    p.anim += dt * 8;
    p.frame = Math.floor(p.anim) % 2;
    return false;
  }
  function updatePatrons(dt) {
    const plan = PATRON_PLANS[state.loc];
    if (!plan) { patrons = []; staff = []; return; }
    for (const p of patrons) {
      if (!patronOnDuty(p)) { p.hidden = true; continue; }
      p.hidden = false;
      if (p.actionT > 0) p.actionT -= dt;
      if (p.chatT > 0) p.chatT -= dt;
      if (p.phase === 'walk') {
        if (stepWalk(p, dt, 34)) {
          p.spot = p.targetSpot; p.phase = 'idle';
          p.timer = 0.9 + Math.random() * 1.9;
          p.dir = Math.random() < 0.5 ? 'down' : 'up';
          p.frame = 0;
        }
        continue;
      }
      p.timer -= dt;
      p.lookT -= dt;
      if (p.lookT <= 0) {
        p.lookT = 0.9 + Math.random() * 1.5;
        if (Math.random() < 0.65) {
          const dirs = ['down', 'up', 'left', 'right'];
          p.dir = dirs[Math.floor(Math.random() * dirs.length)];
        }
      }
      if (p.timer > 0) continue;
      const roll = Math.random();
      if (roll < 0.46) {
        const spots = plan.spots.filter(s => s[0] !== p.spot[0] || s[1] !== p.spot[1]);
        if (spots.length) {
          const [sx, sy] = spots[Math.floor(Math.random() * spots.length)];
          patronWalkTo(p, sx, sy);
        } else p.timer = 1.2 + Math.random() * 1.6;
      } else if (roll < 0.62) {
        p.action = 'sip'; p.actionT = 1.5; p.timer = 1.8 + Math.random() * 2.2;
      } else if (roll < 0.78) {
        p.action = 'talk'; p.actionT = 2; setPatronChat(p, patronChat(p.room)); p.timer = 3 + Math.random() * 3;
      } else if (roll < 0.86) {
        p.action = 'laugh'; p.actionT = 1.2; p.timer = 2 + Math.random() * 2;
      } else if (roll < 0.93) {
        p.action = 'wave'; p.actionT = 1.3; p.timer = 2 + Math.random() * 2;
      } else {
        p.action = 'stretch'; p.actionT = 1.4; p.timer = 2.2 + Math.random() * 2;
      }
    }
    for (const s of staff) {
      if (s.chatT > 0) s.chatT -= dt;
      if (s.phase === 'pause') {
        s.pause -= dt;
        if (s.pause <= 0) {
          s.ri = (s.ri + 1) % s.route.length;
          const [sx, sy] = s.route[s.ri];
          s.route = s.route;
          s.target = { x: (sx + 0.5) * TILE, y: (sy + 0.5) * TILE + 6 };
          s.phase = 'walk';
        }
        continue;
      }
      const t = s.target || (() => { const [sx, sy] = s.route[s.ri]; return { x: (sx + 0.5) * TILE, y: (sy + 0.5) * TILE + 6 }; })();
      s.target = t;
      const dx = t.x - s.x, dy = t.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d < 2.2) {
        s.phase = 'pause'; s.pause = s.staff ? (0.8 + Math.random() * 0.9) : (0.45 + Math.random() * 0.8); s.frame = 0;
        const px = player.x - s.x, py = player.y - s.y;
        if (Math.hypot(px, py) < 60) s.dir = Math.abs(px) > Math.abs(py) ? (px > 0 ? 'right' : 'left') : (py > 0 ? 'down' : 'up');
        if (Math.random() < (s.staff ? 0.45 : 0.6)) {
          setPatronChat(s, T(s.chatPool[Math.floor(Math.random() * s.chatPool.length)]));
        }
      } else {
        s.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        s.x += dx / d * 40 * dt;
        s.y += dy / d * 40 * dt;
        s.anim += dt * 9;
        s.frame = Math.floor(s.anim) % 2;
      }
    }
  }
  function drawPatronFx(p, t) {
    if (p.actionT > 0 && p.action === 'sip') {
      const drink = p.room === 'bar' || p.room === 'club' ? 'rgba(206,232,255,.95)' : '#f4ead6';
      R(ctx, p.x + 3, p.y - 18, 3, 4, drink);
      R(ctx, p.x + 3, p.y - 18, 3, 1, '#c8443b');
      R(ctx, p.x + 1, p.y - 13, 2, 5, p.look && p.look.skin || '#e8bb91');
    }
    if (p.actionT > 0 && (p.action === 'wave' || p.action === 'stretch')) {
      const arm = p.look && p.look.skin || '#e8bb91';
      R(ctx, p.x + 5, p.y - 22, 2, 7, arm);
      R(ctx, p.x + 5, p.y - 24, 2, 2, arm);
      if (p.action === 'stretch') {
        R(ctx, p.x - 7, p.y - 22, 2, 7, arm);
        R(ctx, p.x - 7, p.y - 24, 2, 2, arm);
      }
    }
    if (p.actionT > 0 && p.action === 'talk') {
      const arm = p.look && p.look.skin || '#e8bb91';
      const sway = Math.sin(t * 7) * 1.5;
      R(ctx, p.x - 7, p.y - 16 + sway, 2, 5, arm);
    }
    if (p.actionT > 0 && p.action === 'laugh') {
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 18);
      R(ctx, p.x - 1, p.y - 24, 2, 1, '#ffe8b0');
      R(ctx, p.x + 2, p.y - 26, 1, 1, '#ffe8b0');
      ctx.globalAlpha = 1;
    }
    if (p.chatT > 0 && p.chat) {
      ctx.font = '700 7px "Golos Text", sans-serif';
      const tw = ctx.measureText(p.chat).width;
      const bw = Math.min(130, tw + 10);
      const bx = Math.max(4, Math.min(W - bw - 4, p.x - bw / 2));
      const by = p.y - 34 - (p.action === 'talk' ? 2 : 0);
      R(ctx, bx, by, bw, 12, 'rgba(8,12,16,.88)');
      R(ctx, bx, by, bw, 1, p.staff ? 'rgba(159,224,168,.6)' : 'rgba(255,217,138,.5)');
      R(ctx, p.x - 2, by + 12, 4, 2, 'rgba(8,12,16,.88)');
      ctx.fillStyle = p.staff ? '#bff0c8' : '#ffe8b0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.chat, bx + bw / 2, by + 6);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }
  }

  /* ------------------------------ автобус и метро ------------------------------ */
  const TRANSIT_POINTS = [
    { id: 'busstop', mode: 'bus', x: 12, y: 45, name: 'Остановка', nameEn: 'Bus stop' },
    { id: 'busstop2', mode: 'bus', x: 44, y: 51, name: 'Остановка «Советская»', nameEn: 'Sovetskaya stop' },
    { id: 'busstop3', mode: 'bus', x: 100, y: 51, name: 'Остановка «Октябрь»', nameEn: 'Oktyabr stop' },
    { id: 'metro', mode: 'metro', x: 54, y: 29, name: 'Метро «Центр»', nameEn: 'Centre Metro' }
  ];
  const BUS_DESTS = [
    { id: 'home', x: 23, y: 29 }, { id: 'salon', x: 47, y: 29 }, { id: 'cafe', x: 71, y: 29 },
    { id: 'store', x: 92, y: 29 }, { id: 'bakery', x: 71, y: 20 }, { id: 'bar', x: 70, y: 50 },
    { id: 'club', x: 43, y: 48 }, { id: 'gym', x: 22, y: 50 }, { id: 'park', x: 44, y: 44 },
    { id: 'embankment', x: 114, y: 50 }
  ];
  const METRO_DESTS = [
    { id: 'metro', x: 54, y: 29, name: 'Центр', nameEn: 'Centre' },
    { id: 'home', x: 23, y: 29 }, { id: 'park', x: 44, y: 44 },
    { id: 'embankment', x: 114, y: 50 },
    { id: 'oktyabr', x: 80, y: 50, name: 'Октябрь', nameEn: 'Oktyabr' }
  ];
  function transitPointNear() {
    for (const tp of TRANSIT_POINTS) {
      const d = Math.hypot(player.x - (tp.x * TILE + 8), player.y - (tp.y * TILE + 14));
      if (d < 34) return tp;
    }
    return null;
  }
  function stoppedBusNear() {
    if (!window.GAME_TRAFFIC) return null;
    for (const cc of window.GAME_TRAFFIC.cars) {
      if (cc.type !== 'bus' || !(cc.stopPause > 0)) continue;
      if (Math.hypot(player.x - cc.x, player.y - cc.y) < 38) return cc;
    }
    return null;
  }
  function transitDestList(list) {
    return list.map(d => {
      const poi = D.POIS.find(p => p.id === d.id);
      const name = I.lang === 'en' ? (d.nameEn || (poi && poi.nameEn) || d.name) : (d.name || (poi && poi.name) || d.id);
      const dist = Math.hypot(d.x * TILE - player.x, d.y * TILE - player.y);
      return Object.assign({}, d, {
        name,
        eta: clamp(Math.round(dist / (TILE * 6)), 2, 18),
        sub: D.districtAt(d.x * TILE, d.y * TILE, I.lang)
      });
    });
  }
  function safeSpotNear(x, y) {
    if (canStand(x, y)) return { x, y };
    for (let r = 1; r <= 5; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = x + dx * TILE, ny = y + dy * TILE;
        if (canStand(nx, ny)) return { x: nx, y: ny };
      }
    }
    return { x: player.x, y: player.y };
  }
  function transitArrive(p) {
    const from = state.loc;
    addTime(12);
    if (state.loc !== 'street') {
      const tx = clamp(p.x, 2, 118);
      const ty = clamp(p.y + 2, 2, 78);
      toast(T('transit.arrived', { name: p.name }), 'ok', '➤');
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('travel');
      setTimeout(() => {
        changeLocation('street', [tx, ty]);
        if (window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active) {
          window.GAME_WORLDCOOP.ride({ from, loc: 'street', x: tx * TILE + 8, y: ty * TILE + 16 });
        }
      }, 150);
      return;
    }
    const spot = safeSpotNear(p.x * TILE + 8, p.y * TILE + 16);
    player.x = spot.x; player.y = spot.y; player.dir = 'down';
    player.moving = false; player.frame = 0;
    cam.x = clamp(player.x - W / 2, 0, Math.max(0, scene.w * TILE - W));
    cam.y = clamp(player.y - H / 2, 0, Math.max(0, scene.h * TILE - H));
    updateHUD(); findTarget(); save();
    toast(T('transit.arrived', { name: p.name }), 'ok', '➤');
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('travel');
    if (window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active) {
      window.GAME_WORLDCOOP.ride({ from: 'street', loc: 'street', x: player.x, y: player.y });
    }
  }
  function openTransit(mode) {
    if (!window.GAME_TRANSIT || driving) return;
    if (state.loc !== 'street' && state.loc !== 'metro') return;
    const mm = state.loc === 'metro' ? 'metro' : (mode === 'metro' ? 'metro' : 'bus');
    hideSheets();
    overlay = 'transit';
    els.body.classList.add('modal-open');
    window.GAME_TRANSIT.open({
      mode: mm,
      getMoney: () => state.money,
      points: { bus: transitDestList(BUS_DESTS), metro: transitDestList(METRO_DESTS) },
      onPay: fare => spend(fare),
      onArrive: transitArrive,
      onClose: () => { overlay = null; els.body.classList.remove('modal-open'); updateHint(); }
    });
    updateHint();
  }
  function drawTransitSign(tp, t) {
    const x = tp.x * TILE + 8, y = tp.y * TILE + 14;
    if (tp.mode === 'bus') {
      R(ctx, x - 1, y - 26, 2, 26, '#5a6470');
      R(ctx, x - 10, y - 39, 20, 13, '#2f6a8a');
      R(ctx, x - 9, y - 38, 18, 11, '#3d86ad');
      R(ctx, x - 9, y - 38, 18, 1, '#7fc6e8');
      ctx.fillStyle = '#eaf6ff';
      ctx.font = '700 9px "Golos Text", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('A', x, y - 32.5);
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      R(ctx, x + 3, y - 5, 22, 3, '#6a4a2a');
      R(ctx, x + 5, y - 2, 2, 4, '#4a3320');
      R(ctx, x + 21, y - 2, 2, 4, '#4a3320');
    } else {
      R(ctx, x - 12, y - 8, 24, 8, '#1f2a36');
      R(ctx, x - 8, y - 12, 16, 4, '#2a3744');
      R(ctx, x - 12, y - 8, 24, 1, '#456072');
      R(ctx, x - 1, y - 34, 2, 22, '#5a6470');
      R(ctx, x - 10, y - 49, 20, 15, '#8a2a2a');
      R(ctx, x - 9, y - 48, 18, 13, '#c8443b');
      ctx.fillStyle = '#ffe8e0';
      ctx.font = '700 10px "Golos Text", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(I.lang === 'en' ? 'M' : 'М', x, y - 41);
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
    }
    const near = Math.hypot(player.x - x, player.y - y) < 44;
    if (near && !overlay) {
      const bob = Math.sin(t * 4) * 1.5;
      R(ctx, x - 8, y - 60 + bob, 16, 12, 'rgba(8,12,16,.9)');
      R(ctx, x - 8, y - 60 + bob, 16, 1, 'rgba(255,217,138,.7)');
      ctx.fillStyle = '#ffe8b0';
      ctx.font = '700 8px "Golos Text", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('E', x, y - 54 + bob);
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
    }
  }

  function syncPeerClock() {
    if (!WORLD || !WORLD.active || WORLD.role !== 'p2') return;
    const p = WORLD.peer;
    if (!p || p.time == null) return;
    const now = performance.now();
    if (now - peerClockAt < 1300) return;
    peerClockAt = now;
    let changed = false;
    if (p.weather && p.weather !== state.weather) {
      state.weather = p.weather;
      changed = true;
      if (state.loc === 'street') resetWeather();
    }
    if (Math.abs((state.time || 0) - p.time) > 2) {
      state.time = p.time;
      changed = true;
    }
    if (changed) updateHUD();
  }

  function resetWeather() {
    let amb = scene.loc.ambient;
    if (scene.loc.id === 'street') {
      if (state.weather === 'rain') amb = 'rain';
      else if (state.weather === 'snow') amb = 'snow';
    }
    const n = amb === 'rain' ? 70 : amb === 'snow' ? 50 : amb === 'leaves' ? 30 : amb === 'steam' ? 46 : 0;
    particles = [];
    for (let i = 0; i < n; i++) {
      particles.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() > .75 ? 2 : 1, sp: .5 + Math.random(), a: .3 + Math.random() * .5, sw: Math.random() * 6 });
    }
  }
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  const seasonOf = day => SEASONS[Math.floor((((Number(day) || 1) - 1) % 112) / 28)];
  function ensureWeather() {
    if (state.weatherDay === state.day) return;
    const r = (state.day * 37 + (Number(state.storyStep) || 0) * 11) % 100;
    const season = seasonOf(state.day);
    if (season === 'winter') state.weather = r < 38 ? 'snow' : r < 48 ? 'rain' : 'clear';
    else if (season === 'autumn') state.weather = r < 32 ? 'rain' : 'clear';
    else if (season === 'summer') state.weather = r < 14 ? 'rain' : 'clear';
    else state.weather = r < 24 ? 'rain' : 'clear';
    state.weatherDay = state.day;
  }
  function unreadSms() {
    return (state.sms || []).filter(m => !m.read).length;
  }
  function updateSmsBadge() {
    const n = unreadSms();
    const badge = document.getElementById('phoneBadge');
    if (badge) {
      badge.hidden = n === 0;
      badge.textContent = n > 9 ? '9+' : String(n);
    }
    if (els.btnPhone) els.btnPhone.classList.toggle('has-unread', n > 0);
  }
  function pushRobertSms(key, silent) {
    state.sms.push({ k: key, read: false, day: state.day, time: state.time });
    if (state.sms.length > 12) state.sms.shift();
    if (key !== 'robert.smsNag') state.smsSent = (state.smsSent || 0) + 1;
    smsNagTimer = 0;
    save();
    updateSmsBadge();
    if (!silent) {
      toast(T('sms.new'), 'ok', '✉');
      AUDIO.sfx('message');
    }
  }
  function sendRobertSms() {
    const key = ROBERT_SMS[(state.smsSent || 0) % ROBERT_SMS.length];
    pushRobertSms(key);
  }
  function updateSms(dt) {
    if (mode !== 'play' || state.robertLeft) return;
    if (unreadSms() > 0) {
      if (!(state.sms || []).some(m => m.k === 'robert.smsNag')) {
        smsNagTimer += dt;
        if (smsNagTimer >= 60) {
          pushRobertSms('robert.smsNag', true);
          toast(T('sms.nag'), '', '❤');
          AUDIO.sfx('message');
          smsNagTimer = 0;
        }
      }
    } else {
      smsNagTimer = 0;
      smsTimer -= dt;
      if (smsTimer <= 0) {
        sendRobertSms();
        smsTimer = 130 + Math.random() * 100;
      }
    }
  }
  function changeLocation(id, spawn) {
    if (overlay) hideSheets();
    if (dialog.active) closeDialog();
    if (driving) { exitCar(true); }
    if (merchShift && id !== 'store') finishMerch(true);
    if (courier && id !== 'street') cancelCourier(false);
    if (state.wanted > 0 && id !== 'street') clearWanted(T('police.hide'));
    state.mode = 'play';
    els.fade.classList.add('on');
    setTimeout(() => {
      build(id, spawn);
      applyOutfit();
      setTimeout(() => els.fade.classList.remove('on'), 80);
    }, 240);
  }

  /* ------------------------------ HUD ------------------------------ */
  function updateHUD() {
    const loc = current();
    if (loc.id === 'street') {
      const hero = driving ? car : player;
      const d = D.districtAt(hero.x, hero.y, I.lang);
      lastDistrict = d;
      els.hudPlace.textContent = d;
      els.hudTag.textContent = (I.lang === 'en' ? 'Ufa · ' : 'Уфа · ') + T('weather.' + state.weather);
    } else {
      els.hudPlace.textContent = loc.name;
      els.hudTag.textContent = loc.tag;
    }
    if (els.hudEnergy) els.hudEnergy.textContent = Math.round(state.energy);
    const energyMeter = els.hudEnergy && els.hudEnergy.closest('.meter');
    if (energyMeter) energyMeter.classList.toggle('low', state.energy < 25);
    const goalMeter = els.hudGoal && els.hudGoal.closest('.meter');
    if (goalMeter) goalMeter.classList.toggle('near', savings() / GOAL >= 0.8);
    if (els.hudHunger) els.hudHunger.textContent = Math.round(state.hunger);
    if (els.hudHealth) els.hudHealth.textContent = Math.round(state.health);
    if (els.hudAlert) {
      els.hudAlert.hidden = state.health >= 30;
      if (!els.hudAlert.hidden) els.hudAlertVal.textContent = Math.round(state.health);
    }
    els.hudGoal.textContent = fmtMoney(savings());
    if (els.hudMoney) els.hudMoney.textContent = fmtMoney(state.money);
    els.hudTime.textContent = timeStr(state.time);
    if (els.energyBar) els.energyBar.style.width = state.energy + '%';
    if (els.hungerBar) els.hungerBar.style.width = state.hunger + '%';
    if (els.healthBar) els.healthBar.style.width = state.health + '%';
    els.goalBar.style.width = Math.min(100, savings() / GOAL * 100) + '%';
    const muted = AUDIO.isMuted();
    els.btnSound.classList.toggle('muted', muted);
    els.soundIcon.textContent = '♪';
    els.btnSound.title = muted ? T('hud.soundOn') : T('hud.soundOff');
    if (els.body) {
      els.body.classList.toggle('drunk', (state.drunk || 0) >= 25);
      els.body.classList.toggle('very-drunk', (state.drunk || 0) >= 70);
    }
    updateSmsBadge();
  }
  function showCard() {
    const loc = current();
    els.locName.textContent = loc.name;
    els.locTag.textContent = loc.tag;
    els.locationCard.hidden = false;
    if (locTimer) clearTimeout(locTimer);
    locTimer = setTimeout(() => { els.locationCard.hidden = true; }, 2800);
  }

  /* ------------------------------ money/needs ------------------------------ */
  function earn(n, label) {
    if (!n) return;
    state.money += n; state.earned += n;
    updateHUD(); save();
    toast(T('toast.money', { n: Math.round(n), label: label || '' }), 'ok', '$');
    checkGoal();
  }
  function spend(n) {
    if (state.money < n) { toast(T('toast.noMoney'), '', '$'); return false; }
    state.money -= n; updateHUD(); save(); return true;
  }
  function useEnergy(n) {
    if (state.energy < n) { toast(T('toast.needEnergy'), '', '⚡'); return false; }
    state.energy = clamp(state.energy - n, 0, 100);
    state.hunger = clamp(state.hunger - n * 0.3, 0, 100);
    updateHUD(); save(); return true;
  }
  function addTime(mins) {
    state.time = (state.time + mins) % 1440;
    if (mins >= 600) {
      state.day++;
      ensureWeather();
      if (scene && state.loc === 'street') resetWeather();
    }
    updateHUD(); save();
  }
  function checkGoal() {
    if (savings() < GOAL || state.finished) return;
    const step = Number(state.storyStep) || 0;
    if (step < 4) {
      if (!storyGoalNotified) { storyGoalNotified = true; toast(T('story.needStory'), '', '★'); }
      return;
    }
    if (step === 4) {
      if (!storyGoalNotified) { storyGoalNotified = true; toast(T('story.returnRobert'), '', '★'); }
      return;
    }
    state.finished = true; save();
    if (mode !== 'play' || dialog.active || overlay) { setTimeout(checkGoal, 900); return; }
    showEnding();
  }
  function storyInfo() {
    const step = clamp(Number(state.storyStep) || 0, 0, 5);
    const title = T('story.s' + step + 't');
    let text = T('story.s' + step + 'd');
    let progress = '';
    if (step === 2) {
      const n = clamp(state.clients - (state.storyClientBase || 0), 0, 3);
      progress = T('story.progress', { n });
    } else if (step === 4) {
      progress = fmtMoney(savings()) + ' / $50 000';
    }
    return { step, title, text, progress };
  }
  function storyAdvance(step, reward) {
    if ((Number(state.storyStep) || 0) >= step) return;
    state.storyStep = step;
    if (step === 2) state.storyClientBase = state.clients;
    storyGoalNotified = false;
    if (reward) earn(reward, T('story.reward'));
    toast(T('story.advance', { title: T('story.s' + step + 't') }), 'ok', '★');
    updateHUD(); save();
    if (step < 5) checkGoal();
    if (els.journal && !els.journal.hidden) renderJournal();
  }
  function npcStoryMark(n) {
    const step = Number(state.storyStep) || 0;
    if (state.loc === 'apartment' && (n.name === 'Роберт' || n.name === 'Robert') && (step === 0 || step === 4)) return true;
    if (state.loc === 'salon' && (step === 1 || step === 2)) return true;
    if (state.loc === 'cafe' && step === 3) return true;
    return false;
  }



  /* ------------------------------ scene helpers ------------------------------ */
  function solidAt(tx, ty) {
    if (!scene || tx < 0 || ty < 0 || tx >= scene.w || ty >= scene.h) return true;
    return !!scene.solids[ty * scene.w + tx];
  }
  function npcOnDuty(n) {
    if (!n || !n.hours) return true;
    const h = (((state.time % 1440) + 1440) % 1440) / 60;
    const a = Number(n.hours[0]) || 0, b = Number(n.hours[1]) || 24;
    return b <= a ? (h >= a || h < b) : (h >= a && h < b);
  }
  function canStand(x, y) {
    const pts = [[x - 5, y - 6], [x + 5, y - 6], [x - 5, y - 1], [x + 5, y - 1]];
    for (const [px, py] of pts) if (solidAt(Math.floor(px / TILE), Math.floor(py / TILE))) return false;
    if (state.loc === 'street' && window.GAME_TRAFFIC && window.GAME_TRAFFIC.carNear(x, y, 13)) return false;
    for (const n of scene.npcs) {
      if (!npcOnDuty(n)) continue;
      const nx = n.x * TILE + 8, ny = n.y * TILE + 12;
      if (Math.hypot(x - nx, y - ny) < 11) return false;
    }
    return true;
  }
  const propRect = p => ({ x: p.x * TILE + 4, y: p.y * TILE + 4, w: p.w * TILE - 8, h: p.h * TILE - 6 });

  function locProp(p, key) {
    if (!p) return '';
    if (I.lang === 'en' && p[key + 'En']) return p[key + 'En'];
    return p[key] || '';
  }
  function locSpot(s, key) {
    if (!s) return '';
    if (I.lang === 'en' && s[key + 'En']) return s[key + 'En'];
    return s[key] || '';
  }
  function buildingDoor(p) {
    return {
      x: p.x * TILE + p.w * TILE * (p.door != null ? p.door : 0.5),
      y: (p.y + p.h) * TILE
    };
  }
  function courierSpot() {
    if (!courier) return null;
    const o = courier.orders[courier.index];
    if (!o) return null;
    return courier.phase === 'pickup' ? o.pickup : o.drop;
  }
  function courierNear(x, y, range) {
    if (!courier || state.loc !== 'street') return false;
    const s = courierSpot();
    if (!s) return false;
    return Math.hypot(x - (s.x * TILE + 8), y - (s.y * TILE + 8)) < (range || 36);
  }
  function navTarget() {
    if (state.loc !== 'street') return null;
    if (courier) {
      const s = courierSpot();
      if (s) return { x: s.x * TILE + 8, y: s.y * TILE + 8, label: locSpot(s, 'name'), kind: 'courier' };
    }
    if (state.barQuest) {
      if (state.barQuest.stage === 'go') {
        const q = barQuestInfo();
        const t = q && q.targets[state.barQuest.index];
        if (t) return { x: t.x * TILE + 8, y: t.y * TILE + 8, label: barQuestLabel(t), kind: 'barQuest' };
      } else {
        return { x: 70 * TILE + 8, y: 50 * TILE + 8, label: I.lang === 'en' ? 'Ufa Bar' : 'Бар «Уфа»', kind: 'barQuest' };
      }
    }
    if (waypoint) return { x: waypoint.x * TILE + 8, y: waypoint.y * TILE + 8, label: waypoint.name, kind: 'waypoint' };
    return null;
  }

  function findTarget() {
    if (!scene || !canInput()) { target = null; updateHint(); return; }
    let best = null;
    if (courier && state.loc === 'street') {
      const s = courierSpot();
      if (s) {
        const sx = s.x * TILE + 8, sy = s.y * TILE + 10;
        const d = Math.hypot(player.x - sx, player.y - sy);
        if (d < (driving ? 44 : 32)) {
          best = { kind: 'courier', d, mx: sx, my: sy - 6, spot: s };
        }
      }
    }
    if (state.barQuest && state.barQuest.stage === 'go' && state.loc === 'street') {
      const q = barQuestInfo();
      const t = q && q.targets[state.barQuest.index];
      if (t) {
        const sx = t.x * TILE + 8, sy = t.y * TILE + 10;
        const d = Math.hypot(player.x - sx, player.y - sy);
        if (d < 34 && (!best || d < best.d)) best = { kind: 'barQuest', d, mx: sx, my: sy - 8, target: t };
      }
    }
    if (taxi && taxi.phase === 'waiting' && state.loc === 'street') {
      const d = Math.hypot(player.x - taxi.x, player.y - taxi.y);
      if (d < 44 && (!best || d < best.d)) best = { kind: 'taxi', d, mx: taxi.x, my: taxi.y - 18 };
    }
    if (state.carActive && !driving && state.loc === 'street') {
      const d = Math.hypot(player.x - car.x, player.y - car.y);
      if (d < 36 && (!best || d < best.d)) best = { kind: 'car', d, mx: car.x, my: car.y - 14 };
    }
    if (!driving && state.loc === 'street' && window.GAME_TRAFFIC) {
      for (const tc of window.GAME_TRAFFIC.cars) {
        const d = Math.hypot(player.x - tc.x, player.y - tc.y);
        if (d < 40 && (!best || d < best.d)) best = { kind: 'trafficCar', d, tc, mx: tc.x, my: tc.y - 18 };
      }
    }
    if (!driving && state.loc === 'street') {
      for (let i = 0; i < state.garage.length; i++) {
        const g = state.garage[i];
        const sp = slotPos(g.slot);
        const d = Math.hypot(player.x - sp.x, player.y - sp.y);
        if (d < 36 && (!best || d < best.d)) best = { kind: 'garageCar', d, index: i, g, mx: sp.x, my: sp.y - 16 };
      }
    }
    for (const n of scene.npcs) {
      if (!npcOnDuty(n)) continue;
      const nx = n.x * TILE + 8, ny = n.y * TILE + 13;
      const d = Math.hypot(player.x - nx, player.y - ny);
      if (d < 32 && (!best || d < best.d)) best = { kind: 'npc', d, npc: n, mx: nx, my: n.y * TILE - 20 };
    }
    if (state.loc === 'street' && window.GAME_TRAFFIC) {
      for (const w of window.GAME_TRAFFIC.walkers) {
        if (!w.visible) continue;
        const d = Math.hypot(player.x - w.x, player.y - w.y);
        if (d < 27 && (!best || d < best.d)) best = { kind: 'walker', d, walker: w, mx: w.x, my: w.y - 24 };
      }
    }
    for (const p of scene.props) {
      if (!p.action && !p.fact) continue;
      if (merchShift && p.type === 'stockCart') continue;
      let d, mx, my;
      if (p.type === 'building') {
        const door = buildingDoor(p);
        d = Math.hypot(player.x - door.x, player.y - door.y);
        mx = door.x; my = door.y - 12;
        if (d >= 38) continue;
      } else if (p.action === 'door') {
        const r = propRect(p); const cx = clamp(player.x, r.x, r.x + r.w); const cy = clamp(player.y, r.y, r.y + r.h);
        d = Math.hypot(player.x - cx, player.y - cy);
        mx = p.x * TILE + p.w * 8; my = p.y * TILE - 8;
        if (d >= 28) continue;
      } else {
        const r = propRect(p); const cx = clamp(player.x, r.x, r.x + r.w); const cy = clamp(player.y, r.y, r.y + r.h);
        d = Math.hypot(player.x - cx, player.y - cy);
        mx = p.x * TILE + p.w * 8; my = p.y * TILE - 6;
        if (d >= 30) continue;
      }
      if (!best || d < best.d) best = { kind: 'prop', d, prop: p, mx, my };
    }
    target = best;
    updateHint();
  }
  function promptFor(t) {
    if (!t) return '';
    if (t.kind === 'npc') return t.npc.dealer ? T('gunDealer.prompt') : T('prompt.talk', { name: t.npc.name });
    if (t.kind === 'walker') return t.walker.down > 0 ? T('walker.loot') : T('prompt.talk', { name: T('walker.name') });
    if (t.kind === 'courier') return courier.phase === 'pickup' ? T('courier.take') : T('courier.give');
    if (t.kind === 'car') return T('car.enter');
    if (t.kind === 'trafficCar') return T('car.steal', { name: carModelName(t.tc.type) });
    if (t.kind === 'garageCar') return T('car.take', { name: carModelName(t.g.type) });
    if (t.kind === 'barQuest') return T('bar.questTarget', { name: barQuestLabel(t.target) });
    if (t.kind === 'taxi') return T('taxi.enter');
    if (merchShift && t.prop.type === 'storeShelf') {
      if (merchShift.boxes <= 0) return T('merch.noBoxes');
      const stock = shelfStock(t.prop);
      if (stock >= 8) return T('merch.fullShelf');
      return T('merch.prompt', { name: locProp(t.prop, 'title'), stock });
    }
    const title = locProp(t.prop, 'title') || '';
    if (t.prop.action === 'door') return title;
    if (t.prop.type === 'building' && t.prop.action === 'enter') return T('prompt.enter', { title });
    return T('prompt.use', { title });
  }
  function updateHint() {
    let html = '';
    if (driving) {
      let txt;
      if (courierNear(car.x, car.y, 48)) txt = courier.phase === 'pickup' ? T('courier.take') : T('courier.give');
      else if (inParking(car.x, car.y) && garageFreeSlot() >= 0) txt = T('car.park');
      else txt = T('car.exit');
      html = '<kbd>' + (isTouch ? 'A' : 'E') + '</kbd><span>' + txt + '</span>';
    } else if (target && canInput()) {
      html = '<kbd>' + (isTouch ? 'A' : 'E') + '</kbd><span>' + promptFor(target) + '</span>';
      if (target.kind === 'walker' && target.walker.down <= 0) {
        html += ' <kbd>' + (isTouch ? 'F' : 'F') + '</kbd><span>' + T('walker.hit') + '</span>';
      } else if (target.kind === 'walker' && !target.walker.dead) {
        html += ' <kbd>F</kbd><span>' + T('walker.stomp') + '</span>';
      }
    }
    if (html !== lastHint) { lastHint = html; els.hint.innerHTML = html; els.hint.hidden = !html; }
  }

  /* ------------------------------ input / movement ------------------------------ */
  function canInput() { return mode === 'play' && !sleeping && !dying && !jobIntroActive && !dialog.active && !overlay && !arrest && !(taxi && taxi.phase === 'ride'); }
  function updateCamera(dt) {
    const maxX = Math.max(0, scene.w * TILE - W);
    const maxY = Math.max(0, scene.h * TILE - H);
    const fx = driving ? car.x : player.x;
    const fy = driving ? car.y : player.y;
    const tx = clamp(fx - W / 2, 0, maxX);
    const ty = clamp(fy - H / 2, 0, maxY);
    const k = Math.min(1, dt * 9);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
    if (Math.abs(tx - cam.x) < 0.4) cam.x = tx;
    if (Math.abs(ty - cam.y) < 0.4) cam.y = ty;
  }
  function carHit(x, y, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const pts = [
      [x + c * 12, y + s * 12], [x - c * 12, y - s * 12],
      [x + c * 10 - s * 6, y + s * 10 + c * 6], [x + c * 10 + s * 6, y + s * 10 - c * 6],
      [x - c * 10 - s * 6, y - s * 10 + c * 6], [x - c * 10 + s * 6, y - s * 10 - c * 6]
    ];
    for (const [px, py] of pts) {
      if (solidAt(Math.floor(px / TILE), Math.floor(py / TILE))) return true;
    }
    return false;
  }
  function updateDriving(dt) {
    const stats = carStats();
    const up = keys.KeyW || keys.ArrowUp || touchKeys.up || padKeys.up;
    const down = keys.KeyS || keys.ArrowDown || touchKeys.down || padKeys.down;
    const left = keys.KeyA || keys.ArrowLeft || touchKeys.left || padKeys.left;
    const right = keys.KeyD || keys.ArrowRight || touchKeys.right || padKeys.right;
    if (up) car.speed += (stats.accel || 200) * dt;
    else if (down) car.speed -= (stats.accel || 200) * 0.82 * dt;
    else car.speed *= Math.pow(0.14, dt);
    car.speed = clamp(car.speed, -58, stats.maxSpeed || 190);
    if (Math.abs(car.speed) < 1) car.speed = 0;
    if (Math.abs(car.speed) > 5) {
      const steer = (right ? 1 : 0) - (left ? 1 : 0);
      car.angle += steer * dt * ((stats.turn || 2.2) * 0.55 + Math.min(0.8, Math.abs(car.speed) / 180)) * (car.speed >= 0 ? 1 : -1);
      if (state.drunk > 20) car.angle += Math.sin(performance.now() / 260) * state.drunk * 0.00035;
    }
    const nx = car.x + Math.cos(car.angle) * car.speed * dt;
    const ny = car.y + Math.sin(car.angle) * car.speed * dt;
    const trafficHit = window.GAME_TRAFFIC && window.GAME_TRAFFIC.carNear(nx, ny, 18);
    if (!trafficHit && !carHit(nx, ny, car.angle)) {
      car.x = nx; car.y = ny;
      stepTimer -= dt;
      if (stepTimer <= 0 && Math.abs(car.speed) > 20) { stepTimer = 0.22; AUDIO.sfx('step'); }
    } else {
      if (Math.abs(car.speed) > 60) AUDIO.sfx('skid');
      else if (Math.abs(car.speed) > 35) AUDIO.sfx('err');
      car.speed *= -0.22;
    }
    runOverWalkers();
  }
  function runOverWalkers() {
    if (!window.GAME_TRAFFIC || !window.GAME_TRAFFIC.walkers) return;
    const sp = Math.abs(car.speed);
    if (sp < 24) return;
    let hitAny = false, savedRobber = false, hitVictim = false;
    for (const w of window.GAME_TRAFFIC.walkers) {
      if (!w.visible || w.down > 0 || w.hitCool > 0) continue;
      if (Math.hypot(w.x - car.x, w.y - car.y) > 17) continue;
      const wasRobber = !!w.robber, wasCower = !!w.cower;
      const res = window.GAME_TRAFFIC.hitWalker(w, 3, car.x - Math.cos(car.angle) * 12, car.y - Math.sin(car.angle) * 12);
      if (res === 'knock') w.down = Math.max(w.down, 3.5);
      w.blood = true;
      dropWalkerCash(w, res === 'dead');
      if (res === 'dead') scheduleAmbulance(w);
      hitAny = true;
      if (wasRobber) savedRobber = true;
      else if (wasCower) hitVictim = true;
    }
    let hitCop = false;
    if (window.GAME_POLICE) {
      for (const u of window.GAME_POLICE.units) {
        if (u.kind !== 'foot' || u.down > 0 || u.hitCool > 0) continue;
        if (Math.hypot(u.x - car.x, u.y - car.y) > 18) continue;
        if (window.GAME_POLICE.hitCop(u, 3, car.x, car.y) === 'down') dropCopWeapon(u);
        hitCop = true;
      }
    }
    if (!hitAny && !hitCop) return;
    car.speed *= 0.58;
    AUDIO.sfx('err');
    if (hitCop) {
      toast(T('police.runOverCop'), '', '!');
      if (state.wanted === 0) startWanted(car.x, car.y);
      else if (window.GAME_POLICE) {
        state.wanted = Math.min(5, state.wanted + 1);
        window.GAME_POLICE.setWanted(state.wanted);
      }
    }
    if (savedRobber) {
      window.GAME_TRAFFIC.resolveCrime('saved');
      earn(150, T('job.help'));
      toast(T('crime.saved'), 'ok', '★');
    } else if (hitVictim) {
      window.GAME_TRAFFIC.resolveCrime('bad');
    }
    if (state.wanted === 0) startWanted(car.x, car.y);
    else state.wanted = Math.min(5, state.wanted + 1);
    toast(T('crime.runOver'), '', '!');
    updateHUD(); save();
  }
  function tilePassable(tx, ty) {
    if (!scene || tx < 0 || ty < 0 || tx >= scene.w || ty >= scene.h) return false;
    return !solidAt(tx, ty);
  }
  function nearestPassableTile(tx, ty, maxR) {
    if (tilePassable(tx, ty)) return { x: tx, y: ty };
    for (let r = 1; r <= (maxR || 8); r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        if (tilePassable(tx + dx, ty + dy)) return { x: tx + dx, y: ty + dy };
      }
    }
    return null;
  }
  function ensurePlayerFree() {
    if (!scene) return;
    const tx = Math.floor(player.x / TILE), ty = Math.floor(player.y / TILE);
    if (tilePassable(tx, ty)) return;
    const p = nearestPassableTile(tx, ty, 12);
    if (!p) return;
    player.x = p.x * TILE + 8;
    player.y = p.y * TILE + 14;
    player.moving = false;
    cam.x = clamp(player.x - W / 2, 0, Math.max(0, scene.w * TILE - W));
    cam.y = clamp(player.y - H / 2, 0, Math.max(0, scene.h * TILE - H));
  }
  function nearestRoadTile(tx, ty, maxR) {
    let best = null, bd = Infinity;
    for (let r = 0; r <= (maxR || 12); r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const x = tx + dx, y = ty + dy;
        if (!tilePassable(x, y)) continue;
        const ch = scene.loc.map[y] && scene.loc.map[y][x];
        if (ch !== 'h' && ch !== 'v') continue;
        const d = Math.hypot(dx, dy);
        if (d < bd) { bd = d; best = { x, y }; }
      }
    }
    return best;
  }
  function pathFind(sx, sy, tx, ty) {
    if (!scene) return [];
    const w = scene.w, h = scene.h;
    if (!tilePassable(sx, sy)) { const p = nearestPassableTile(sx, sy, 6); if (!p) return []; sx = p.x; sy = p.y; }
    if (!tilePassable(tx, ty)) { const p = nearestPassableTile(tx, ty, 8); if (!p) return []; tx = p.x; ty = p.y; }
    const start = sy * w + sx, goal = ty * w + tx;
    if (start === goal) return [];
    const open = [start];
    const g = new Map([[start, 0]]);
    const came = new Map();
    const f = new Map([[start, 0]]);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let guard = 0;
    while (open.length && guard++ < 12000) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if ((f.get(open[i]) || 1e9) < (f.get(open[bi]) || 1e9)) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (cur === goal) break;
      const cx = cur % w, cy = Math.floor(cur / w);
      for (const [dx, dy] of dirs) {
        const nx = cx + dx, ny = cy + dy;
        if (!tilePassable(nx, ny)) continue;
        const ni = ny * w + nx;
        const ng = (g.get(cur) || 0) + 1;
        if (ng >= (g.has(ni) ? g.get(ni) : Infinity)) continue;
        came.set(ni, cur);
        g.set(ni, ng);
        f.set(ni, ng + Math.abs(nx - tx) + Math.abs(ny - ty));
        if (open.indexOf(ni) === -1) open.push(ni);
      }
    }
    if (!came.has(goal)) return [];
    const out = [];
    let cur = goal;
    while (cur !== start && came.has(cur)) {
      out.push({ x: cur % w, y: Math.floor(cur / w) });
      cur = came.get(cur);
    }
    out.reverse();
    return out;
  }
  function stepVehicle(v, dt, speed) {
    if (!v || !v.path || v.node >= v.path.length) return true;
    const n = v.path[v.node];
    const tx = n.x * TILE + 8, ty = n.y * TILE + 8;
    const dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy);
    const last = v.node >= v.path.length - 1;
    if (d < (last ? 11 : 6)) {
      v.x = tx; v.y = ty;
      v.node++;
      return v.node >= v.path.length;
    }
    const want = Math.atan2(dy, dx);
    let diff = want - v.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    v.angle += clamp(diff, -5.2 * dt, 5.2 * dt);
    const desired = Math.min(speed, Math.max(26, d * 4.2));
    v.speed = clamp((v.speed || 0) + speed * 1.6 * dt, 0, desired);
    v.x += Math.cos(v.angle) * v.speed * dt;
    v.y += Math.sin(v.angle) * v.speed * dt;
    return false;
  }
  function roadSpawnNear(px, py, minD, maxD) {
    const cands = [];
    for (let y = 0; y < scene.h; y++) for (let x = 0; x < scene.w; x++) {
      const ch = scene.loc.map[y][x];
      if (ch !== 'h' && ch !== 'v') continue;
      const wx = x * TILE + 8, wy = y * TILE + 8;
      const d = Math.hypot(wx - px, wy - py);
      if (d >= minD && d <= maxD) cands.push({ x: wx, y: wy, tx: x, ty: y });
    }
    return cands.length ? cands[Math.floor(Math.random() * cands.length)] : null;
  }

  const TAXI_FARE = 120;
  function callTaxiTo(dest) {
    if (state.loc !== 'street') { toast(T('taxi.needStreet'), '', '!'); return; }
    if (driving) { toast(T('taxi.cancel'), '', '!'); return; }
    if (taxi) { toast(T('taxi.called'), '', '!'); return; }
    if (state.money < TAXI_FARE) { toast(T('taxi.noMoney'), '', '!'); return; }
    const pTile = nearestRoadTile(Math.floor(player.x / TILE), Math.floor(player.y / TILE), 12);
    const spawn = roadSpawnNear(player.x, player.y, 90, 260);
    if (!pTile || !spawn) { toast(T('taxi.needStreet'), '', '!'); return; }
    if (!spend(TAXI_FARE)) return;
    taxi = {
      phase: 'coming', x: spawn.x, y: spawn.y, angle: 0, speed: 0,
      path: pathFind(spawn.tx, spawn.ty, pTile.x, pTile.y), node: 0,
      dest, timer: 0
    };
    toast(T('taxi.called'), 'ok', '🚕');
    AUDIO.sfx('ring');
    updateHUD(); save(); findTarget(); updateHint();
  }
  function updateTaxi(dt) {
    if (!taxi) return;
    if (state.loc !== 'street') { taxi = null; return; }
    taxi.timer += dt;
    if (taxi.phase === 'waiting') {
      if (taxi.timer > 60) { taxi = null; toast(T('taxi.cancel'), '', '!'); updateHint(); }
      return;
    }
    if (taxi.phase === 'coming' || taxi.phase === 'ride' || taxi.phase === 'leaving') {
      const done = stepVehicle(taxi, dt, taxi.phase === 'ride' ? 155 : 130);
      if (taxi.phase === 'ride') { player.x = taxi.x; player.y = taxi.y; }
      if (taxi.phase === 'leaving' && taxi.timer > 14) { taxi = null; return; }
      if (done) {
        if (taxi.phase === 'coming') {
          taxi.phase = 'waiting'; taxi.timer = 0; taxi.speed = 0;
          toast(T('taxi.arrived'), 'ok', '🚕');
          AUDIO.sfx('ok'); findTarget(); updateHint();
        } else if (taxi.phase === 'ride') {
          dropOffTaxi();
        } else {
          taxi = null;
        }
      }
      if (taxi && taxi.phase === 'coming' && taxi.timer > 30) {
        toast(T('taxi.cancel'), '', '!'); taxi = null; findTarget(); updateHint();
      }
    }
  }
  function boardTaxi() {
    if (!taxi || taxi.phase !== 'waiting') return;
    if (Math.hypot(player.x - taxi.x, player.y - taxi.y) > 42) return;
    const pTile = nearestRoadTile(Math.floor(taxi.dest.x), Math.floor(taxi.dest.y), 12);
    if (!pTile) return;
    taxi.phase = 'ride'; taxi.timer = 0; taxi.speed = 0; taxi.node = 0;
    taxi.path = pathFind(Math.floor(taxi.x / TILE), Math.floor(taxi.y / TILE), pTile.x, pTile.y);
    player.x = taxi.x; player.y = taxi.y; player.moving = false;
    AUDIO.sfx('open');
    toast(T('taxi.riding', { name: poiName(taxi.dest) }), 'ok', '🚕');
    updateHint(); findTarget(); save();
  }
  function dropOffTaxi() {
    if (!taxi) return;
    const dest = taxi.dest;
    const tile = nearestPassableTile(Math.floor(taxi.x / TILE) + 1, Math.floor(taxi.y / TILE), 4) || { x: Math.floor(taxi.x / TILE), y: Math.floor(taxi.y / TILE) };
    player.x = tile.x * TILE + 8;
    player.y = tile.y * TILE + 14;
    player.dir = 'down'; player.moving = false;
    taxi.phase = 'leaving'; taxi.timer = 0; taxi.node = 0; taxi.speed = 0;
    const exit = roadSpawnNear(taxi.x, taxi.y, 180, 520);
    if (exit) taxi.path = pathFind(Math.floor(taxi.x / TILE), Math.floor(taxi.y / TILE), exit.tx, exit.ty);
    toast(T('taxi.drop', { name: poiName(dest) }), 'ok', '🚕');
    AUDIO.sfx('ok'); updateHUD(); updateHint(); save();
    if (window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active) {
      window.GAME_WORLDCOOP.ride({ from: 'street', loc: 'street', x: player.x, y: player.y });
    }
  }

  function scheduleAmbulance(w) {
    if (!w || !w.dead) return;
    if (ambulance && ambulance.w === w) return;
    if (ambulanceQueue.indexOf(w) !== -1) return;
    ambulanceQueue.push(w);
    if (ambulanceTimer < 0) ambulanceTimer = 2.4;
    toast(T('ambulance.called'), '', '✚');
  }
  function updateAmbulance(dt) {
    if (state.loc !== 'street') { ambulance = null; ambulanceQueue = []; ambulanceTimer = -1; return; }
    if (!ambulance) {
      ambulanceQueue = ambulanceQueue.filter(w => w && w.dead);
      if (!ambulanceQueue.length) { ambulanceTimer = -1; return; }
      if (ambulanceTimer > 0) ambulanceTimer -= dt;
      if (ambulanceTimer > 0) return;
      const w = ambulanceQueue.shift();
      const spawn = roadSpawnNear(w.x, w.y, 90, 240);
      const target = nearestPassableTile(Math.floor(w.x / TILE), Math.floor(w.y / TILE), 6);
      if (!spawn || !target) { ambulanceTimer = 3; return; }
      ambulance = {
        phase: 'coming', x: spawn.x, y: spawn.y, angle: 0, speed: 0,
        path: pathFind(spawn.tx, spawn.ty, target.x, target.y), node: 0, timer: 0, w,
        paramedic: null, defib: 0, home: spawn
      };
      ambulanceTimer = -1;
      return;
    }
    const a = ambulance;
    a.timer += dt;
    if (a.phase === 'coming') {
      const done = stepVehicle(a, dt, 145);
      if (done || Math.hypot(a.x - a.w.x, a.y - a.w.y) < 44) {
        a.phase = 'treating'; a.timer = 0; a.speed = 0;
        a.paramedic = { x: a.x + 12, y: a.y + 6, dir: 'down', anim: 0, frame: 0, look: { skin: '#e8bb91', hair: '#241a18', hairStyle: 'short', coat: '#e8eef4', hat: '#eef4f4', hatType: 'cap', pants: '#2a3442' } };
        toast(T('ambulance.arrived'), 'ok', '✚');
      }
    } else if (a.phase === 'treating') {
      const p = a.paramedic;
      const dx = a.w.x - p.x, dy = a.w.y - p.y, d = Math.hypot(dx, dy) || 1;
      p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (d > 9) { p.x += (dx / d) * 54 * dt; p.y += (dy / d) * 54 * dt; p.anim += dt * 9; p.frame = Math.floor(p.anim) % 2; }
      else {
        p.frame = 0;
        if (a.defib === 0) { a.defib = 0.01; toast(T('ambulance.revive'), '', '✚'); }
        a.defib += dt;
        if (a.defib > 2.1) {
          a.w.dead = false; a.w.down = 0; a.w.hp = 2; a.w.blood = false;
          a.w.angry = false; a.w.attack = 0; a.w.flee = 2; a.w.kvx = 0; a.w.kvy = 0;
          a.w.tx = Math.floor(a.w.x / TILE); a.w.ty = Math.floor(a.w.y / TILE);
          a.w.ntx = a.w.tx; a.w.nty = a.w.ty; a.w.t = 0;
          a.w.cashDropped = false;
          toast(T('ambulance.revived'), 'ok', '✚');
          a.phase = 'leaving'; a.timer = 0; a.node = 0; a.speed = 0; a.defib = 0; a.paramedic = null;
          a.path = pathFind(Math.floor(a.x / TILE), Math.floor(a.y / TILE), Math.floor(a.home.x / TILE), Math.floor(a.home.y / TILE));
        }
      }
    } else if (a.phase === 'leaving') {
      if (stepVehicle(a, dt, 135) || a.timer > 12) ambulance = null;
    }
  }


  function initOwnerRoutine(room) {
    const route = OWNER_ROUTES[room];
    if (!route || !scene || !scene.npcs.length) return;
    const owner = scene.npcs[0];
    if (!owner) return;
    owner.routine = {
      points: route,
      wait: 1.5 + Math.random() * 2.5,
      moving: false,
      idx: 0,
      dir: 'down',
      frame: 0
    };
  }
  function updateNpcRoutines(dt) {
    if (!scene || sleeping || dying || jobIntroActive || dialog.active || overlay) return;
    const plan = OWNER_ROUTES[state.loc];
    if (!plan) return;
    const n = scene.npcs[0];
    if (!n || !n.routine) return;
    const r = n.routine;
    if (r.moving) {
      const tx = r.target[0] + 0.5, ty = r.target[1] + 0.7;
      const dx = tx - n.x, dy = ty - n.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.08) {
        n.x += dx / d * 0.55 * dt;
        n.y += dy / d * 0.55 * dt;
        r.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        r.frame = Math.floor(performance.now() / 150) % 2;
      } else {
        n.x = tx; n.y = ty;
        r.moving = false;
        r.frame = 0;
        r.wait = 3.5 + Math.random() * 5;
      }
    } else {
      r.wait -= dt;
      if (r.wait <= 0) {
        const hour = state.time / 60;
        const base = hour < 12 ? 0 : hour < 18 ? 1 : 2;
        let pick = (base + 1 + Math.floor(Math.random() * (plan.length - 1))) % plan.length;
        if (pick === r.idx) pick = (pick + 1) % plan.length;
        r.idx = pick;
        r.target = plan[pick];
        r.moving = true;
      }
    }
  }

  function updateRobert(dt) {
    if (state.loc !== 'apartment' || !scene || !robertAI || sleeping || dying || jobIntroActive || dialog.active || overlay) return;
    const n = scene.npcs.find(x => x.name === 'Роберт' || x.name === 'Robert');
    if (!n) return;
    const ai = robertAI;
    ai.timer -= dt;
    if (!ai.target && ai.timer <= 0) {
      const h = state.time / 60;
      let pick;
      if (h < 7 || h >= 23) pick = 'sleep';
      else if (h < 10) pick = Math.random() < 0.65 ? 'cook' : 'eat';
      else if (h < 18) pick = Math.random() < 0.5 ? 'cook' : 'tv';
      else if (h < 22) pick = Math.random() < 0.6 ? 'tv' : 'eat';
      else pick = Math.random() < 0.6 ? 'tv' : 'eat';
      const actions = {
        sleep: { x: 12.5, y: 15.4, bubble: '💤', min: 18, max: 30, face: 'up', action: 'sleep' },
        cook: { x: 4.6, y: 4.8, bubble: '🍳', min: 6, max: 11, face: 'up', action: 'cook' },
        eat: { x: 3.2, y: 17.6, bubble: '🍽', min: 5, max: 9, face: 'up', action: 'eat' },
        tv: { x: 12.2, y: 6.6, bubble: '🎮', min: 8, max: 16, face: 'up', action: 'tv' },
        wander: null
      };
      let a = actions[pick];
      if (pick === 'wander' || !a) {
        for (let i = 0; i < 30; i++) {
          const x = 1 + Math.floor(Math.random() * (scene.w - 2)), y = 1 + Math.floor(Math.random() * (scene.h - 2));
          if (tilePassable(x, y)) { a = { x: x + 0.5, y: y + 0.7, bubble: '', min: 3, max: 7, face: 'down', action: 'wander' }; break; }
        }
        if (!a) a = { x: 7.5, y: 7, bubble: '', min: 2, max: 4, face: 'down', action: 'wander' };
      }
      ai.target = { x: a.x, y: a.y };
      ai.pending = { bubble: a.bubble, min: a.min, max: a.max, face: a.face, action: a.action };
      ai.bubble = '';
      ai.action = '';
      ai.moving = true;
    }
    if (ai.target) {
      const dx = ai.target.x - n.x, dy = ai.target.y - n.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.08) {
        n.x += (dx / d) * ai.speed * dt;
        n.y += (dy / d) * ai.speed * dt;
        ai.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        ai.moving = true;
        n.frame = Math.floor(performance.now() / 160) % 2;
      } else {
        n.x = ai.target.x; n.y = ai.target.y;
        ai.moving = false; ai.target = null;
        if (ai.pending) {
          ai.bubble = ai.pending.bubble;
          ai.faceDir = ai.pending.face;
          ai.action = ai.pending.action || '';
          ai.timer = ai.pending.min + Math.random() * (ai.pending.max - ai.pending.min);
          ai.pending = null;
        } else ai.timer = 2 + Math.random() * 4;
      }
    }
    if (!ai.moving) n.frame = 0;
  }

  function updateCat(dt) {
    if (state.loc !== 'apartment' || !catAI || sleeping || dying || jobIntroActive || overlay) return;
    const ai = catAI;
    ai.purr = Math.max(0, ai.purr - dt);
    ai.timer -= dt;
    if (!ai.target && ai.timer <= 0) {
      for (let i = 0; i < 30; i++) {
        const x = 1 + Math.floor(Math.random() * (scene.w - 2)), y = 1 + Math.floor(Math.random() * (scene.h - 2));
        if (tilePassable(x, y)) { ai.target = { x: x + 0.5, y: y + 0.6 }; break; }
      }
      if (!ai.target) ai.timer = 2;
    }
    if (ai.target) {
      const dx = ai.target.x - ai.x, dy = ai.target.y - ai.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.06) {
        ai.x += (dx / d) * 0.58 * dt;
        ai.y += (dy / d) * 0.58 * dt;
        ai.moving = true;
        if (Math.abs(dx) > 0.02) ai.dir = dx < 0 ? -1 : 1;
        ai.frame = Math.floor(performance.now() / 140) % 2;
      } else {
        ai.x = ai.target.x; ai.y = ai.target.y;
        ai.target = null; ai.moving = false; ai.frame = 0;
        ai.timer = 2.5 + Math.random() * 5;
      }
    }
    const near = Math.hypot(player.x - ai.x * TILE, player.y - ai.y * TILE) < 42;
    if (near) {
      ai.purrT -= dt;
      if (ai.purrT <= 0) {
        ai.purrT = 1.6 + Math.random() * 0.8;
        ai.purr = 0.85;
        if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('purr');
      }
    } else {
      ai.purrT = Math.min(ai.purrT, 0.5);
    }
  }


  function updateDistrict() {
    if (state.loc !== 'street') return;
    const hero = driving ? car : player;
    const name = D.districtAt(hero.x, hero.y, I.lang);
    if (name !== lastDistrict) {
      lastDistrict = name;
      els.hudPlace.textContent = name;
      els.hudTag.textContent = (I.lang === 'en' ? 'Ufa · ' : 'Уфа · ') + T('weather.' + state.weather);
    }
  }
  function update(dt) {
    navPulse = (navPulse + dt) % 10;
    if (COMBAT) COMBAT.update(dt);
    if (WORLD && WORLD.active) {
      WORLD.tick(dt);
      WORLD.update({ x: player.x, y: player.y, loc: state.loc, dir: player.dir, frame: player.frame, moving: player.moving, day: state.day, time: state.time, weather: state.weather, money: state.money, bank: state.bank, story: state.storyStep });
      syncPeerClock();
    }
    updateSms(dt);
    maybeCoopHome();
    maybeStreetScene(dt);
    checkAchievements();
    updateClubTips(dt);
    updateClubStaff(dt);
    if (state.furnitureOrders.length) deliverFurniture();
    if (pendingFurnitureRefresh && mode === 'play' && !overlay && !dialog.active && state.loc === 'apartment') {
      pendingFurnitureRefresh = false;
      build('apartment', [Math.floor(player.x / TILE), Math.floor(player.y / TILE)]);
    }
    if (pendingLetter && mode === 'play' && !overlay && !dialog.active && !arrest) {
      pendingLetter = false;
      openActivity('robertLetter');
    }
    if (invuln > 0) invuln -= dt;
    if (damageFlash > 0) damageFlash -= dt;
    if (fireworksT > 0) fireworksT = Math.max(0, fireworksT - dt);
    if (storeScanFx > 0) storeScanFx -= dt;
    if (attackCool > 0) attackCool -= dt;
    if (attackAnim > 0) attackAnim -= dt;
    if (state.drunk > 0) state.drunk = Math.max(0, state.drunk - dt * 0.55);
    if (arrest) { updateArrest(dt); return; }
    if (resistCooldown > 0) resistCooldown = Math.max(0, resistCooldown - dt);
    if (mode === 'play' && !driving && !sleeping && !jobIntroActive) ensurePlayerFree();
    updateRobert(dt);
    updateNpcRoutines(dt);
    if (state.loc === 'street') ensureDealer();
    if (state.day !== lastBankDay) {
      lastBankDay = state.day;
      if (state.bank > 0) {
        const interest = Math.min(150, Math.max(1, Math.floor(state.bank * 0.01)));
        state.bank = Math.min(999999, state.bank + interest);
        toast(T('bank.interest', { n: interest }), 'ok', '🏦');
        updateHUD(); save();
      }
      let income = 0;
      if (state.businessKiosk) income += 120;
      if (state.businessWash) income += 350;
      if (income > 0) {
        state.businessPending = Math.min(5000, (state.businessPending || 0) + income);
        toast(T('business.pending', { n: income }), 'ok', '💼');
        if (window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active) {
          let partnerCut = 0;
          if (state.jointKiosk) partnerCut += 60;
          if (state.jointWash) partnerCut += 175;
          if (partnerCut > 0) window.GAME_WORLDCOOP.share({ amount: partnerCut, reason: 'business' });
        }
        updateHUD(); save();
      }
      const living = livingCost();
      if (living > 0) {
        const paid = Math.min(Math.floor(state.money), living);
        state.money -= paid;
        if (paid < living) {
          state.rentDue = (state.rentDue || 0) + (living - paid);
          state.health = Math.max(10, state.health - 3);
        }
        toast(T('expenses.day', { n: living, paid }), '', '🧾');
      }
      if (state.investValue > 0) {
        const delta = Math.round(state.investValue * (Math.random() * 0.16 - 0.07));
        state.investValue = Math.max(0, state.investValue + delta);
        toast(delta >= 0 ? T('business.investGain', { n: delta }) : T('business.investLoss', { n: Math.abs(delta) }), delta >= 0 ? 'ok' : '', '📈');
        updateHUD(); save();
      }
      const si = Math.floor((((state.day - 1) % 112) / 28));
      if (state.seasonSeen !== si + 1) {
        state.seasonSeen = si + 1;
        if (state.day > 1) toast(T('season.changed', { name: T('season.' + SEASONS[si]) }), 'ok', '🍂');
      }
      if (state.married && state.weddingDay && state.day > state.weddingDay && (state.day - state.weddingDay) % 30 === 0) {
        state.romance = clamp((state.romance || 0) + 10, 0, 100);
        toast(T('wedding.anniversary', { n: Math.floor((state.day - state.weddingDay) / 30) }), 'ok', '💍');
        updateHUD(); save();
      }
      if (state.day % 30 === 0) {
        toast(T('holiday.' + (((state.day / 30 - 1) % 3) + 1)), 'ok', '🎉');
        const total = savings();
        let tax = 0;
        if (total > 5000) tax += (Math.min(total, 15000) - 5000) * 0.05;
        if (total > 15000) tax += (Math.min(total, 30000) - 15000) * 0.08;
        if (total > 30000) tax += (total - 30000) * 0.12;
        tax = Math.round(tax);
        if (tax > 0) {
          let left = tax;
          const fromCash = Math.min(Math.floor(state.money), left);
          state.money -= fromCash; left -= fromCash;
          if (left > 0) { state.bank = Math.max(0, state.bank - left); }
          toast(T('tax.paid', { n: tax }), '', '🧾');
          updateHUD(); save();
        }
      }
      if (state.day % 7 === 0) {
        state.rentDue = (state.rentDue || 0) + 250;
        toast(T('rent.due', { n: 250 }), '', '🏠');
      }
      if (state.rentDue > 0 && state.money > 0) {
        const pay = Math.min(state.money, state.rentDue);
        state.money -= pay;
        state.rentDue -= pay;
        state.rentPaidTotal = (state.rentPaidTotal || 0) + pay;
        toast(T('rent.paid', { n: pay }), 'ok', '🏠');
        updateHUD(); save();
      }
      if (state.loan > 0) {
        const interest = Math.max(1, Math.round(state.loan * 0.02));
        state.loan += interest;
        if (state.day > state.loanDue) {
          state.collectors = (state.collectors || 0) + 1;
          const seize = Math.min(Math.floor(state.money), Math.max(50, Math.round(state.money * 0.25)));
          if (seize > 0) state.money -= seize;
          state.health = Math.max(10, state.health - 8);
          toast(T('loan.collectors', { n: seize }), '', '⚠');
          if (state.collectors >= 3) {
            const debt = Math.floor(state.loan);
            state.loan = 0; state.loanDue = 0; state.collectors = 0;
            toast(T('loan.court', { n: debt }), '', '⚖');
            setTimeout(() => {
              if (mode === 'play' && !overlay && !arrest && !dialog.active) {
                playJustice('court', { sentence: 2, bail: 700 }, () => openCourt(700, 2));
              }
            }, 1200);
          }
        } else {
          toast(T('loan.interest', { n: interest }), '', '🏦');
        }
        updateHUD(); save();
      }
    }
    if (state.loc === 'street' && state.weather === 'snow' && player.moving) {
      const last = snowPrints[snowPrints.length - 1];
      if (!last || Math.hypot(last.x - player.x, last.y - player.y) > 9) {
        snowPrints.push({ x: player.x, y: player.y, age: 0 });
        if (snowPrints.length > 80) snowPrints.shift();
      }
    }
    for (let i = snowPrints.length - 1; i >= 0; i--) {
      snowPrints[i].age += dt;
      if (snowPrints[i].age > 14) snowPrints.splice(i, 1);
    }
    if (state.loc === 'street' && window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active && window.GAME_WORLDCOOP.role === 'p1') {
      const now = Date.now();
      if (now - lastTrafficSent > 650) { lastTrafficSent = now; sendTrafficSnapshot(); }
    }
    pollGamepad();
    if (isTouch) {
      let danger = state.wanted > 0;
      if (!danger && window.GAME_TRAFFIC && state.loc === 'street') {
        danger = window.GAME_TRAFFIC.walkers.some(w => w.visible && !w.dead &&
          (w.angry || w.robber || w.windup > 0 || w.attack > 0) &&
          Math.hypot(w.x - player.x, w.y - player.y) < 140);
      }
      els.body.classList.toggle('in-combat', danger);
      if (!danger && els.touchBlock && els.touchBlock.classList.contains('pressed')) {
        els.touchBlock.classList.remove('pressed');
        if (COMBAT) COMBAT.setBlock(false);
      }
    }
    if (!tutorialShown && isTouch && mode === 'play' && state.started && !overlay && !dialog.active && !sleeping) {
      tutorialShown = true;
      let done = false;
      try { done = !!localStorage.getItem('alice-ufa-tutorial-v2'); } catch (e) { /* ignore */ }
      if (!done) showTouchTutorial();
    }
    updateCat(dt);
    updateTaxi(dt);
    updateAmbulance(dt);
    if (driving && mode === 'play' && !sleeping) AUDIO.updateEngine(Math.abs(car.speed), (carStats().maxSpeed || 190), state.drunk > 20);
    else AUDIO.stopEngine();
    if (mode === 'play' && !sleeping && !jobIntroActive && !overlay && !dialog.active && !dying) {
      state.time = (state.time + dt * timeSpeed) % 1440;
      state.hunger = clamp(state.hunger - dt * 0.05, 0, 100);
      if (state.hunger <= 0) {
        state.health = clamp(state.health - dt * 0.16, 0, 100);
        state.energy = clamp(state.energy - dt * 0.05, 0, 100);
        if (!starveWarned) {
          starveWarned = true;
          toast(T('hunger.starving'), '', '🍽');
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
        }
      } else if (state.hunger > 10) starveWarned = false;
      if (state.health <= 0 && !dying) die();
      if (!fainting && state.energy <= 0 && !dying && !driving) startFaint();
      if (!fainting && !dying) { checkPregnancy(); checkChild(); }
      const mm = Math.floor(state.time);
      if (mm !== lastSaveMin) { lastSaveMin = mm; updateHUD(); if (mm % 60 === 0) save(); }
      if (courier) {
        courier.time -= dt;
        if (courier.time <= 0) failOrder();
        updateCourierHud();
      }
    }
    if (state.loc === 'street' && !sleeping && canInput() && window.GAME_TRAFFIC) {
      window.GAME_TRAFFIC.update(dt, {
        player, car: state.carActive ? car : null, driving,
        night: phaseOf() === 'night', wanted: state.wanted,
        crimeEnabled: state.wanted === 0,
        onCarHit: () => damagePlayer(12, 'car'),
        onWalkerHit: (w) => damagePlayer((w && w.dmg) || 6, 'melee', w)
      });
      const cr = window.GAME_TRAFFIC.crime;
      if (cr && !cr.announced) {
        cr.announced = true;
        toast(T('crime.help'), '', '!');
      }
    }
    if (state.loc === 'street' && window.GAME_AUDIO) {
      const chasing = state.wanted > 0;
      if (!radioStation && chasing !== chaseThemeOn) {
        chaseThemeOn = chasing;
        window.GAME_AUDIO.playLocationTheme(chasing ? 'chase' : 'street');
      }
    }
    if (state.loc === 'street' && !sleeping) updateCashDrops(dt);
    if (state.loc === 'street' && !sleeping) updateWeaponDrops(dt);
    if (state.loc === 'street' && !sleeping) updatePlayerShots(dt);
    if (state.loc === 'store' && !sleeping && canInput()) updateStoreShoppers(dt);
    if (PATRON_PLANS[state.loc] && !sleeping && canInput()) updatePatrons(dt);
    if (state.loc === 'store' && !sleeping && canInput() && merchShift) updateMerch(dt);
    if (state.loc === 'street' && state.wanted > 0 && !sleeping && canInput() && window.GAME_POLICE) {
      window.GAME_POLICE.update(dt, {
        player, car, driving,
        onCarHit: () => damagePlayer(16, 'car'),
        onCaught: onCaught,
        onEscape: onEscape,
        onResist: () => {
          if (resistCooldown > 0) return true;
          startResist();
          return true;
        }
      });
    }
    for (const p of particles) {
      if (scene.loc.ambient === 'leaves') {
        p.x += Math.sin(state.time * 0.4 + p.sw) * 8 * dt;
        p.y += (8 + p.sp * 8) * dt;
        if (p.y > H + 4) { p.y = -3; p.x = Math.random() * W; }
      } else if (scene.loc.ambient === 'steam') {
        p.x += Math.sin(state.time * 0.7 + p.sw) * 4 * dt;
        p.y -= (4 + p.sp * 5) * dt;
        if (p.y < -8) { p.y = H + 4; p.x = Math.random() * W; }
      }
    }
    if (!canInput()) { player.moving = false; return; }
    if (driving) {
      updateDriving(dt);
      updateCamera(dt);
      updateDistrict();
      if (waypoint) checkWaypoint();
      updateHint();
      return;
    }
    if (COMBAT && COMBAT.dodging) {
      const v = COMBAT.dodgeVel();
      const nx = player.x + v.vx * dt;
      if (canStand(nx, player.y)) player.x = nx;
      const ny = player.y + v.vy * dt;
      if (canStand(player.x, ny)) player.y = ny;
      player.moving = true;
      player.anim += dt * 15;
      player.frame = Math.floor(player.anim) % 2;
      updateCamera(dt);
      updateDistrict();
      if (waypoint) checkWaypoint();
      findTarget();
      return;
    }
    let dx = 0, dy = 0;
    if (keys.KeyA || keys.ArrowLeft || touchKeys.left || padKeys.left) dx--;
    if (keys.KeyD || keys.ArrowRight || touchKeys.right || padKeys.right) dx++;
    if (keys.KeyW || keys.ArrowUp || touchKeys.up || padKeys.up) dy--;
    if (keys.KeyS || keys.ArrowDown || touchKeys.down || padKeys.down) dy++;
    if (dx || dy) {
      const len = Math.hypot(dx, dy);
      let speed = (keys.ShiftLeft || keys.ShiftRight) ? 128 : 78;
      if (merchShift) speed *= 0.8;
      if (state.pregnancyKnown) speed *= 0.72;
      if (COMBAT) speed *= COMBAT.speedFactor();
      if (state.drunk > 0) speed *= 1 - Math.min(0.22, state.drunk / 400);
      dx /= len; dy /= len;
      player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const nx = player.x + dx * speed * dt;
      if (canStand(nx, player.y)) player.x = nx;
      const ny = player.y + dy * speed * dt;
      if (canStand(player.x, ny)) player.y = ny;
      if (state.pregnancyKnown) state.energy = clamp(state.energy - dt * 0.55, 0, 100);
      player.moving = true;
      player.anim += dt * 8;
      player.frame = Math.floor(player.anim) % 2;
      stepTimer -= dt;
      if (stepTimer <= 0) { stepTimer = .32; AUDIO.sfx('step'); }
    } else { player.moving = false; player.frame = 0; stepTimer = 0; }
    updateCamera(dt);
    updateDistrict();
    if (waypoint) checkWaypoint();
    findTarget();
  }
  function checkWaypoint() {
    if (!waypoint) return;
    const hero = driving ? car : player;
    const d = Math.hypot(hero.x - (waypoint.x * TILE + 8), hero.y - (waypoint.y * TILE + 8));
    if (d < 26) {
      toast(T('map.arrived', { name: waypoint.name }), 'ok', '★');
      waypoint = null;
    }
  }

  /* ------------------------------ render ------------------------------ */
  function inView(px, py, pw, ph) {
    return px + pw > cam.x - 72 && px < cam.x + W + 72 && py + ph > cam.y - 72 && py < cam.y + H + 72;
  }
  function drawWaypointFlag(x, y, t) {
    const bob = Math.round(Math.sin(t * 3) * 2);
    const col = '#e8b45a';
    ctx.globalAlpha = 0.2;
    ellipsePx(ctx, x, y, 10, 5, col);
    ctx.globalAlpha = 1;
    R(ctx, x - 1, y - 30 + bob, 2, 30, '#0a1119');
    R(ctx, x, y - 29 + bob, 1, 28, col);
    R(ctx, x + 1, y - 29 + bob, 11, 7, '#0a1119');
    R(ctx, x + 2, y - 28 + bob, 9, 5, '#c8443b');
    R(ctx, x + 3, y - 27 + bob, 4, 1, '#f4ead6');
  }
  function ellipsePx(c, cx, cy, rx, ry, col) {
    c.fillStyle = col;
    for (let y = -ry; y <= ry; y++) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))));
      c.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2 + 1), 1);
    }
  }
  function R(c, x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function drawPlayerStatus(t) {
    if (!state.started || !scene || mode !== 'play' || sleeping || dying || overlay || dialog.active) return;
    /* при полном здоровье полоски не висят над героем — комната остаётся чистой */
    if (state.health >= 45 && state.energy >= 30 && state.hunger >= 30) return;
    const hungry = state.hunger < 35;
    const w = 30, h = 4, gap = 2;
    const x = Math.round(player.x) - 15;
    const base = Math.round(player.y) - (hungry ? 82 : 76);
    const rows = hungry ? 3 : 2;
    const total = rows * h + (rows - 1) * gap;
    const low = state.health < 30 || state.energy < 25;
    ctx.save();
    ctx.globalAlpha = low ? 1 : 0.85;
    R(ctx, x - 3, base - 3, w + 6, total + 6, 'rgba(8,12,18,.62)');
    R(ctx, x - 3, base - 3, w + 6, 1, 'rgba(255,255,255,.14)');
    const bar = (y, ratio, col, danger) => {
      ctx.globalAlpha = (danger && Math.sin(t * 9) < 0) ? 0.55 : (low ? 1 : 0.85);
      R(ctx, x, y, w, h, 'rgba(0,0,0,.5)');
      const ww = Math.round(w * clamp(ratio, 0, 1));
      if (ww > 0) R(ctx, x, y, ww, h, col);
      R(ctx, x, y, w, 1, 'rgba(255,255,255,.16)');
    };
    bar(base, state.health / 100, '#ff6a6a', state.health < 30);
    bar(base + h + gap, state.energy / 100, '#ffb03a', state.energy < 25);
    if (hungry) bar(base + (h + gap) * 2, state.hunger / 100, '#c98a52', state.hunger < 12);
    ctx.restore();
  }

  function drawWorldLabel(text, x, y, color) {
    if (!text) return;
    ctx.save();
    ctx.font = '700 7px "Pixelify Sans", "Golos Text", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = Math.min(150, ctx.measureText(text).width + 8);
    R(ctx, x - tw / 2, y - 6, tw, 11, 'rgba(8,14,21,.86)');
    R(ctx, x - tw / 2, y - 6, tw, 1, 'rgba(232,180,90,.45)');
    ctx.fillStyle = color || '#f4ead6';
    ctx.fillText(text, Math.round(x), Math.round(y));
    ctx.restore();
  }
  function drawParking(t) {
    if (state.loc !== 'street') return;
    const p = D.PARKING;
    const x0 = p.x * TILE, y0 = p.y * TILE, w = p.w * TILE, h = p.h * TILE;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i <= 4; i++) R(ctx, x0 + i * 32, y0 + 3, 1, h - 6, '#e8ddc8');
    R(ctx, x0 + 3, y0 + 2, w - 6, 1, '#e8ddc8');
    R(ctx, x0 + 3, y0 + h - 3, w - 6, 1, '#e8ddc8');
    ctx.globalAlpha = 1;
    R(ctx, x0 - 9, y0 - 14, 13, 15, '#0a1119');
    R(ctx, x0 - 7, y0 - 12, 9, 11, '#2f4a7a');
    ctx.save();
    ctx.font = '700 9px "Golos Text", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f4ead6';
    ctx.fillText('P', x0 - 2, y0 - 6);
    ctx.restore();
  }

  function currentLook() {
    return (WORLD && WORLD.active && WORLD.selfLook) ? WORLD.selfLook() : PLAYER_LOOK;
  }

  function drawEmoteIcon(x, y, kind, t) {
    const bob = Math.sin(t * 6) * 1.5;
    const bx = Math.round(x) - 8, by = Math.round(y) + bob - 8;
    R(ctx, bx, by, 16, 14, 'rgba(8,14,21,.9)');
    R(ctx, bx, by, 16, 1, 'rgba(159,216,255,.65)');
    if (kind === 'wave') {
      R(ctx, bx + 6, by + 3, 4, 6, '#f0cfb2');
      R(ctx, bx + 5, by + 2, 1, 3, '#f0cfb2');
      R(ctx, bx + 7, by + 1, 1, 4, '#f0cfb2');
      R(ctx, bx + 9, by + 1, 1, 4, '#f0cfb2');
      R(ctx, bx + 11, by + 3, 1, 3, '#f0cfb2');
      R(ctx, bx + 5, by + 9, 6, 1, '#c9a06a');
    } else if (kind === 'wait') {
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx + 8, by + 7, 5, 0, Math.PI * 2);
      ctx.stroke();
      R(ctx, bx + 7, by + 4, 1, 4, '#ffd98a');
      R(ctx, bx + 8, by + 7, 3, 1, '#ffd98a');
    } else if (kind === 'sit') {
      R(ctx, bx + 4, by + 6, 8, 2, '#8a5a32');
      R(ctx, bx + 4, by + 2, 2, 6, '#8a5a32');
      R(ctx, bx + 4, by + 8, 1, 3, '#5e4128');
      R(ctx, bx + 11, by + 8, 1, 3, '#5e4128');
    } else if (kind === 'hug') {
      for (const ox of [4, 9]) {
        R(ctx, bx + ox, by + 3, 1, 1, '#e05a7a');
        R(ctx, bx + ox + 2, by + 3, 1, 1, '#e05a7a');
        R(ctx, bx + ox, by + 4, 3, 1, '#e05a7a');
        R(ctx, bx + ox + 1, by + 5, 1, 1, '#e05a7a');
      }
    }
  }

  function drawRobertSleeping(t) {
    const bx = 16 * TILE, by = 8 * TILE;
    const breath = Math.sin(t * 1.4) * 1;
    R(ctx, bx + 18, by + 10 + breath, 40, 18, '#c8443b');
    R(ctx, bx + 18, by + 10 + breath, 40, 2, '#e06a5a');
    R(ctx, bx + 18, by + 26 + breath, 40, 2, '#8a2a2a');
    R(ctx, bx + 6, by + 12, 15, 11, '#f4ead6');
    R(ctx, bx + 6, by + 12, 15, 1, '#fff8ec');
    ellipsePx(ctx, bx + 13, by + 17, 5, 5, '#e3b48d');
    R(ctx, bx + 8, by + 12, 10, 3, '#3b2a20');
    R(ctx, bx + 8, by + 14, 1, 3, '#3b2a20');
    R(ctx, bx + 10, by + 17, 2, 1, '#3a2a20');
    R(ctx, bx + 15, by + 17, 2, 1, '#3a2a20');
    R(ctx, bx + 12, by + 20, 3, 1, '#8a5a4a');
    ctx.font = '700 8px "Golos Text", sans-serif';
    ctx.fillStyle = 'rgba(159,216,255,.8)';
    const z = Math.sin(t * 2) * 1.5;
    ctx.fillText('z', bx + 4, by - 2 + z);
    ctx.font = '700 6px "Golos Text", sans-serif';
    ctx.fillText('z', bx + 1, by + 4 - z * 0.5);
  }
  function drawRobertSeated(nx, ny, t, look) {
    const skin = (look && look.skin) || '#e3b48d';
    const coat = (look && look.coat) || '#c8443b';
    const hair = (look && look.hair) || '#3b2a20';
    const bob = Math.sin(t * 2.4) * 0.8;
    ellipsePx(ctx, nx, ny + 2, 7, 3, 'rgba(0,0,0,.28)');
    R(ctx, nx - 4, ny - 12, 3, 8, '#315f8f');
    R(ctx, nx + 1, ny - 12, 3, 8, '#315f8f');
    R(ctx, nx - 6, ny - 23 + bob, 12, 12, coat);
    R(ctx, nx - 6, ny - 23 + bob, 12, 1, '#e06a5a');
    ellipsePx(ctx, nx, ny - 27 + bob, 4, 4, skin);
    R(ctx, nx - 4, ny - 31 + bob, 8, 2, hair);
    R(ctx, nx - 5, ny - 29 + bob, 1, 3, hair);
    R(ctx, nx + 4, ny - 29 + bob, 1, 3, hair);
    R(ctx, nx - 2, ny - 28 + bob, 1, 1, '#2a201a');
    R(ctx, nx + 2, ny - 28 + bob, 1, 1, '#2a201a');
    R(ctx, nx - 4, ny - 18 + bob, 3, 4, skin);
    R(ctx, nx + 2, ny - 18 + bob, 3, 4, skin);
    R(ctx, nx - 3, ny - 16 + bob, 7, 2, '#2f3a52');
    R(ctx, nx - 1, ny - 16 + bob, 2, 1, '#ffd98a');
    ctx.globalAlpha = 0.12 + 0.05 * Math.sin(t * 5);
    R(ctx, nx - 10, ny - 26 + bob, 20, 18, '#9fd8ff');
    ctx.globalAlpha = 1;
  }
  function drawRobertCooking(nx, ny, t, look) {
    ART.drawPerson(ctx, nx, ny, look, 'up', 0, 1, { expression: 'happy' });
    const skin = (look && look.skin) || '#e3b48d';
    const stir = Math.sin(t * 6) * 2.5;
    ctx.strokeStyle = skin;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nx + 4, ny - 14);
    ctx.lineTo(nx + 7 + stir, ny - 26);
    ctx.stroke();
    R(ctx, nx + 3, ny - 30, 10, 4, '#3a3a42');
    R(ctx, nx + 3, ny - 30, 10, 1, '#6a6a72');
    R(ctx, nx + 12, ny - 28, 5, 1, '#4a4a52');
    R(ctx, nx + 6 + stir, ny - 31, 2, 5, '#c8a060');
    ctx.globalAlpha = 0.22 + 0.08 * Math.sin(t * 3);
    ctx.fillStyle = '#e8f4f0';
    ctx.beginPath(); ctx.ellipse(nx + 6, ny - 36 - (t % 1.4) * 5, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  let streetSceneTimer = 55;
  let fireworksT = 0;
  let fireworksParticles = [];
  let coopHomeSeen = false;
  function maybeCoopHome() {
    const co = window.GAME_WORLDCOOP;
    const together = co && co.active && co.peer && co.peer.loc === 'apartment' && state.loc === 'apartment';
    if (together && !coopHomeSeen) {
      coopHomeSeen = true;
      toast(T('coop.homeTogether', { name: co.peer.name || 'Robert' }), 'ok', '🏠');
    } else if (!together) coopHomeSeen = false;
  }
  const SOUVENIRS = ['postcard', 'magnet', 'coin', 'ticket', 'shell', 'badge', 'photo', 'keychain', 'theater', 'honey', 'tram', 'globe', 'pc_center', 'pc_zaton', 'pc_dema', 'pc_park', 'vinyl_ufa', 'vinyl_jazz', 'program_theater', 'program_opera'];
  const STREET_EVENTS = [
    {
      id: 'wallet',
      choices: [
        { key: 'event.wallet.return', fn: () => { earn(20, T('event.wallet.return')); state.romance = clamp((state.romance || 0) + 2, 0, 100); state.jobRep = clamp((state.jobRep || 0) + 1, 0, 100); } },
        { key: 'event.wallet.keep', fn: () => { earn(80, T('event.wallet.keep')); state.badPoints = Math.min(99, (state.badPoints || 0) + 1); } }
      ]
    },
    {
      id: 'musician',
      choices: [
        { key: 'event.musician.tip', fn: () => { if (!spend(20)) return; state.romance = clamp((state.romance || 0) + 2, 0, 100); toast(T('event.musician.thanks'), 'ok', '♪'); } },
        { key: 'event.musician.listen', fn: () => { state.energy = clamp(state.energy + 4, 0, 100); toast(T('event.musician.listenText'), 'ok', '♪'); } }
      ]
    },
    {
      id: 'child',
      choices: [
        { key: 'event.child.help', fn: () => { state.energy = clamp(state.energy - 5, 0, 100); earn(30, T('event.child.help')); state.romance = clamp((state.romance || 0) + 3, 0, 100); } },
        { key: 'event.child.pass', fn: () => { state.badPoints = Math.min(99, (state.badPoints || 0) + 1); toast(T('event.child.passText'), '', '…'); } }
      ]
    }
  ];
  function openStreetEvent() {
    const ev = STREET_EVENTS[Math.floor(Math.random() * STREET_EVENTS.length)];
    openActivity('streetEvent', { event: ev });
  }
  function maybeStreetScene(dt) {
    if (state.loc !== 'street' || mode !== 'play' || overlay || dialog.active || arrest || state.inPrison) return;
    streetSceneTimer -= dt;
    if (streetSceneTimer > 0) return;
    streetSceneTimer = 45 + Math.random() * 55;
    const missing = SOUVENIRS.filter(id => (state.souvenirs || []).indexOf(id) === -1);
    if (missing.length && Math.random() < 0.12) {
      const id = missing[Math.floor(Math.random() * missing.length)];
      state.souvenirs.push(id);
      toast(T('souvenir.found', { name: T('souvenir.' + id) }), 'ok', '🎁');
      save();
      return;
    }
    if (Math.random() < 0.28) { openStreetEvent(); return; }
    const i = 1 + Math.floor(Math.random() * 8);
    toast(T('scene.' + i), '', '🏙');
    if (i === 1) { state.money += 10; updateHUD(); save(); }
    else if (i === 2) { state.energy = clamp(state.energy + 3, 0, 100); updateHUD(); }
    else if (i === 4) { state.romance = clamp((state.romance || 0) + 1, 0, 100); save(); }
    else if (i === 6) { state.energy = clamp(state.energy + 5, 0, 100); updateHUD(); }
  }
  function startFireworks() {
    fireworksT = 4.5;
    fireworksParticles = [];
    const colors = ['#ffd98a', '#e05a8f', '#9fe0a8', '#8ad4ff', '#ff7a5e', '#f0b0ff'];
    for (let i = 0; i < 56; i++) {
      fireworksParticles.push({
        x: 50 + Math.random() * 284,
        y: 40 + Math.random() * 90,
        c: colors[i % colors.length],
        d: Math.random() * 1.6,
        r: 10 + Math.random() * 22,
        s: 0.8 + Math.random() * 1.2
      });
    }
    if (window.GAME_AUDIO) AUDIO.sfx('level');
  }
  function drawFireworks(t) {
    if (fireworksT <= 0) return;
    for (const p of fireworksParticles) {
      const age = (4.5 - fireworksT) - p.d;
      if (age < 0 || age > 2.4) continue;
      const a = Math.max(0, 1 - age / 2.4);
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.c;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * age * p.s + 2, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const ang = k * Math.PI / 3 + p.d;
        const rr = p.r * age * p.s + 2;
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x + Math.cos(ang) * rr - 1, p.y + Math.sin(ang) * rr - 1, 2, 2);
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawSeasonGround(t) {
    if (!scene || scene.loc.id !== 'street') return;
    const s = seasonOf(state.day);
    for (let i = 0; i < 26; i++) {
      const x = cam.x + ((i * 61) % (W + 40)) - 20;
      const y = cam.y + ((i * 43) % (H + 30)) - 15;
      const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      if (tx < 0 || ty < 0 || tx >= scene.w || ty >= scene.h) continue;
      if (scene.solids && scene.solids[ty * scene.w + tx]) continue;
      if (s === 'autumn') {
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = i % 2 ? '#c8602a' : '#d9a64f';
        ctx.fillRect(x, y, 3, 2);
      } else if (s === 'winter') {
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = '#f4f9fc';
        ctx.beginPath(); ctx.ellipse(x, y, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
      } else if (s === 'spring') {
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = i % 2 ? '#f0b0c0' : '#ffe0e8';
        ctx.fillRect(x, y, 2, 2);
      } else {
        ctx.globalAlpha = 0.08;
        ctx.fillStyle = '#ffe8b0';
        ctx.fillRect(x, y, 4, 1);
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawSeasonProps(t) {
    if (!scene || scene.loc.id !== 'street') return;
    const s = seasonOf(state.day);
    if (s !== 'winter' && s !== 'autumn') return;
    for (const p of scene.props) {
      if (p.type !== 'building') continue;
      const px = p.x * TILE, py = p.y * TILE, pw = p.w * TILE, ph = p.h * TILE;
      if (!inView(px, py, pw, ph)) continue;
      if (s === 'winter') {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#f4f9fc';
        ctx.fillRect(px + 1, py + 1, pw - 2, 2);
        ctx.fillRect(px + 2, py + 3, Math.max(2, pw - 6), 1);
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#d98a3a';
        for (let i = 0; i < 4; i++) ctx.fillRect(px + 3 + (i * 7) % Math.max(4, pw - 6), py + ph - 4, 3, 2);
        ctx.globalAlpha = 1;
      }
    }
  }
  function drawSeasonFX(t) {
    const s = seasonOf(state.day);
    const n = s === 'autumn' ? 26 : s === 'winter' ? 20 : s === 'summer' ? 14 : 16;
    for (let i = 0; i < n; i++) {
      const speed = 8 + (i % 5) * 3;
      const x = cam.x + ((i * 73 + t * speed) % (W + 40)) - 20;
      const y = cam.y + ((i * 47 + t * speed * 0.7) % (H + 30)) - 15;
      if (s === 'autumn') {
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = i % 2 ? '#d98a3a' : '#c8602a';
        ctx.fillRect(Math.round(x), Math.round(y), 3, 2);
        ctx.fillRect(Math.round(x + 1), Math.round(y + 2), 2, 1);
      } else if (s === 'spring') {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = i % 2 ? '#f0b0c0' : '#ffe0e8';
        ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
      } else if (s === 'summer') {
        ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 2 + i);
        ctx.fillStyle = '#ffe89a';
        ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(x), Math.round(y), 1, 2);
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawHolidayLights(t) {
    const step = 56;
    const yBase = cam.y + 52;
    const x0 = Math.floor(cam.x / step) * step - step;
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,232,176,.35)';
    ctx.beginPath();
    for (let x = x0; x <= cam.x + W + step; x += step) {
      const y = yBase + Math.sin((x / step) * 1.1) * 5;
      if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    const colors = ['#ffd98a', '#ff7a8a', '#8ad4ff', '#9fe0a8', '#f0b0ff'];
    let i = 0;
    for (let x = x0; x <= cam.x + W + step; x += step) {
      const y = yBase + Math.sin((x / step) * 1.1) * 5;
      const glow = 0.35 + 0.25 * ((Math.sin(t * 3 + i * 1.7) + 1) / 2);
      ctx.globalAlpha = glow;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath(); ctx.arc(x, y + 3, 3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = glow * 0.35;
      ctx.beginPath(); ctx.arc(x, y + 3, 7, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      i++;
    }
  }
  function drawWeatherGround(t) {
    if (!scene || scene.loc.id !== 'street') return;
    if (state.weather === 'rain') {
      for (let i = 0; i < 14; i++) {
        const x = player.x + ((i * 71) % 380) - 190;
        const y = player.y + ((i * 53) % 260) - 130;
        const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
        if (tx < 0 || ty < 0 || tx >= scene.w || ty >= scene.h) continue;
        if (scene.solids && scene.solids[ty * scene.w + tx]) continue;
        const rr = 11 + (i % 3) * 4;
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = '#5f87a8';
        ctx.beginPath(); ctx.ellipse(x, y, rr, 4 + (i % 2), 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = '#a8d4f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(x, y, rr - 5 + Math.sin(t * 3 + i) * 2, 2.4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (state.weather === 'snow') {
      for (const p of snowPrints) {
        ctx.globalAlpha = Math.max(0, 1 - p.age / 14) * 0.55;
        ctx.fillStyle = '#2f3d4c';
        ctx.beginPath(); ctx.ellipse(p.x - 2, p.y, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(p.x + 2, p.y, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  function pollGamepad() {
    if (!navigator.getGamepads) return;
    let gp = null;
    try {
      const pads = navigator.getGamepads();
      for (const p of pads) if (p && p.connected) { gp = p; break; }
    } catch (e) { return; }
    if (!gp) {
      padKeys.up = padKeys.down = padKeys.left = padKeys.right = false;
      if (padSeen) { padSeen = false; padPrev = {}; }
      return;
    }
    if (!padSeen) {
      padSeen = true;
      if (state.started) toast(T('gamepad.connected'), 'ok', '🎮');
    }
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, dz = 0.28;
    const btn = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const ok = canInput();
    padKeys.left = ok && (ax < -dz || btn(14));
    padKeys.right = ok && (ax > dz || btn(15));
    padKeys.up = ok && (ay < -dz || btn(12));
    padKeys.down = ok && (ay > dz || btn(13));
    if (!ok && padBlocking) {
      padBlocking = false;
      if (COMBAT) COMBAT.setBlock(false);
    }
    if (ok) {
      if (btn(0) && !padPrev[0]) tryInteract();
      if (btn(2) && !padPrev[2]) attack();
      if (btn(1) && !padPrev[1]) tryDodge();
      if (btn(3) && !padPrev[3]) {
        padBlocking = !padBlocking;
        if (COMBAT) COMBAT.setBlock(padBlocking);
      }
      if (btn(9) && !padPrev[9]) openPause();
    }
    for (let i = 0; i < 16; i++) padPrev[i] = btn(i);
  }
  function render(t) {
    if (!scene) return;
    ctx.setTransform(pxScale, 0, 0, pxScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    const swayX = state.drunk > 0 ? Math.sin(t * 2.1) * state.drunk * 0.09 + Math.sin(t * 9.3) * state.drunk * 0.03 : 0;
    const swayY = state.drunk > 0 ? Math.cos(t * 2.7) * state.drunk * 0.06 + Math.cos(t * 8.1) * state.drunk * 0.02 : 0;
    ctx.translate(-Math.round(cam.x) + swayX, -Math.round(cam.y) + swayY);
    const gdet = scene.ground._det || 1;
    ctx.drawImage(scene.ground, 0, 0, scene.ground.width / gdet, scene.ground.height / gdet);
    drawWeatherGround(t);
    drawSeasonGround(t);
    drawParking(t);
    ART.drawWaterAnim(ctx, scene.loc, t, { x: cam.x, y: cam.y, w: W, h: H });
    if (scene.loc.bunting) for (const line of scene.loc.bunting) ART.drawBunting(ctx, line, scene.loc.theme, t);
    if (scene.loc.cat) {
      const ca = catAI || { x: scene.loc.cat[0], y: scene.loc.cat[1], purr: 0 };
      ART.drawCat(ctx, ca.x * TILE, ca.y * TILE + 2, t, { moving: ca.moving, dir: ca.dir || 1, frame: ca.frame || 0 });
      if (ca.purr > 0) {
        ctx.globalAlpha = Math.min(1, ca.purr * 1.6);
        ctx.fillStyle = 'rgba(8,14,21,.75)';
        R(ctx, ca.x * TILE - 11, ca.y * TILE - 12, 22, 10);
        ctx.fillStyle = '#ffd9a8';
        ctx.font = '700 6px "Golos Text", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(I.lang === 'en' ? 'purr' : 'мур', ca.x * TILE, ca.y * TILE - 5);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
      }
    }

    const list = [];
    for (const p of scene.props) {
      if (p.type === 'building') {
        p._open = !!(target && target.kind === 'prop' && target.prop === p && canInput());
      }
      if (!inView(p.x * TILE, p.y * TILE, p.w * TILE, p.h * TILE)) continue;
      list.push({ kind: 'prop', ref: p, base: p.baseY != null ? p.baseY : (p.y + p.h) * TILE });
    }
    for (const e of scene.entities) {
      if (!inView(e.x * TILE, e.y * TILE, TILE, TILE)) continue;
      list.push({ kind: 'entity', ref: e, base: (e.y + 1) * TILE });
    }
    for (const n of scene.npcs) {
      if (!npcOnDuty(n)) continue;
      if (!inView(n.x * TILE, n.y * TILE, TILE, TILE * 2)) continue;
      list.push({ kind: 'npc', ref: n, base: n.y * TILE + 14 });
    }
    if (state.loc === 'street' && window.GAME_TRAFFIC) {
      for (const c of window.GAME_TRAFFIC.cars) {
        if (!inView(c.x - 16, c.y - 16, 32, 32)) continue;
        list.push({ kind: 'trafficCar', ref: c, base: c.y });
      }
      for (const w of window.GAME_TRAFFIC.walkers) {
        if (!w.visible || !inView(w.x - 8, w.y - 16, 16, 26)) continue;
        list.push({ kind: 'walker', ref: w, base: w.y });
      }
    }
    for (const d of cashDrops) {
      if (!inView(d.x - 8, d.y - 8, 16, 12)) continue;
      list.push({ kind: 'cash', ref: d, base: d.y });
    }
    for (const d of weaponDrops) {
      if (!inView(d.x - 10, d.y - 10, 20, 16)) continue;
      list.push({ kind: 'weaponDrop', ref: d, base: d.y });
    }
    if (state.loc === 'store') {
      for (const s of storeShoppers) {
        if (!s.active) continue;
        list.push({ kind: 'shopper', ref: s, base: s.y });
      }
      if (merchShift) list.push({ kind: 'handcart', ref: merchShift.cart, base: merchShift.cart.y });
    }
    for (const p of patrons) {
      if (p.hidden) continue;
      if (!inView(p.x - 10, p.y - 26, 20, 30)) continue;
      list.push({ kind: 'patron', ref: p, base: p.y });
    }
    for (const s of staff) {
      if (!inView(s.x - 10, s.y - 26, 20, 30)) continue;
      list.push({ kind: 'patron', ref: s, base: s.y });
    }
    if (state.loc === 'street') {
      for (const tp of TRANSIT_POINTS) {
        if (!inView(tp.x * TILE - 16, tp.y * TILE - 52, 32, 70)) continue;
        list.push({ kind: 'transitSign', ref: tp, base: (tp.y + 1) * TILE });
      }
    }
    if (WORLD && WORLD.active && WORLD.peer && WORLD.peer.loc === state.loc) {
      list.push({ kind: 'peer', ref: WORLD.peer, base: WORLD.peer.y });
    }
    if (state.loc === 'street' && window.GAME_TRAFFIC) {
      for (const tp of TRANSIT_POINTS) {
        if (tp.mode !== 'bus') continue;
        const sx = tp.x * TILE + 8, sy = tp.y * TILE + 8;
        let busStopCar = null;
        for (const cc of window.GAME_TRAFFIC.cars) {
          if (cc.type === 'bus' && cc.stopPause > 0 &&
              Math.hypot(cc.x - sx, cc.y - sy) < 96) { busStopCar = cc; break; }
        }
        for (let i = 0; i < 2; i++) {
          list.push({ kind: 'busPassenger', ref: { i, bus: busStopCar, stop: tp }, base: (tp.y + 1) * TILE });
        }
      }
    }
    if (state.carActive) list.push({ kind: 'car', base: car.y });
    if (state.loc === 'street') {
      for (const g of state.garage) {
        const sp = slotPos(g.slot);
        if (!inView(sp.x - 20, sp.y - 20, 40, 40)) continue;
        list.push({ kind: 'garageCar', ref: g, sp, base: sp.y });
      }
      if (window.GAME_POLICE) {
        for (const u of window.GAME_POLICE.units) {
          if (!inView(u.x - 18, u.y - 18, 36, 36)) continue;
          list.push({ kind: u.kind === 'car' ? 'policeCar' : 'cop', ref: u, base: u.y });
        }
      }
      if (taxi) list.push({ kind: 'taxi', ref: taxi, base: taxi.y });
      if (ambulance) {
        list.push({ kind: 'ambulance', ref: ambulance, base: ambulance.y });
        if (ambulance.paramedic) list.push({ kind: 'paramedic', ref: ambulance.paramedic, base: ambulance.paramedic.y });
      }
    }
    if (!driving && !(taxi && taxi.phase === 'ride')) list.push({ kind: 'player', base: player.y });
    list.sort((a, b) => a.base - b.base);
    for (const it of list) {
      if (it.kind === 'prop') ART.drawProp(ctx, it.ref, scene.loc.theme, t);
      else if (it.kind === 'entity') ART.drawEntity(ctx, it.ref, scene.loc.theme, t);
      else if (it.kind === 'npc') {
        const n = it.ref;
        if (n.djing) {
          drawDjPerson(n, t);
        } else if (n.bartending) {
          drawBartender(n, t);
        } else if ((state.loc === 'club' || state.loc === 'bar') && n.role === 'бармен') {
          drawBartender(n, t);
        } else if (state.loc === 'club' && n.role === 'диджей') {
          drawDjPerson(n, t);
        } else if (state.loc === 'prisonShower' && n.look && n.look.towel) {
          drawShowerInmate(n, t);
        } else if (state.loc === 'prison') {
          drawPrisonActor(n, t);
        } else if (state.loc === 'club' && n.role && n.role.indexOf('шесте') !== -1) {
          drawPoleDancer(n, t);
        } else if (state.loc === 'club' && n.look && n.look.lingerie) {
          drawDanceFloorDancer(n, t);
        } else {
          const isRob = n.name === 'Роберт' || n.name === 'Robert';
          let dir = 'down';
          const nx = n.x * TILE + 8, ny = n.y * TILE + 14;
          const ddx = player.x - nx, ddy = player.y - ny;
          if (Math.hypot(ddx, ddy) < 56) dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 'right' : 'left') : (ddy > 0 ? 'down' : 'up');
          if (isRob && robertAI) {
            if (robertAI.moving) dir = robertAI.dir;
            else if (robertAI.faceDir) dir = robertAI.faceDir;
          }
          let frame = isRob && robertAI && robertAI.moving ? Math.floor(t * 6) % 2 : 0;
          if (!isRob && n.routine) {
            if (n.routine.moving) { dir = n.routine.dir; frame = n.routine.frame; }
            else frame = 0;
          }
          if (isRob && robertAI && robertAI.action === 'sleep' && !robertAI.moving) {
            drawRobertSleeping(t);
          } else if (isRob && robertAI && robertAI.action === 'tv' && !robertAI.moving) {
            drawRobertSeated(nx, ny, t, n.look);
          } else if (isRob && robertAI && robertAI.action === 'cook' && !robertAI.moving) {
            drawRobertCooking(nx, ny, t, n.look);
          } else {
            ART.drawPerson(ctx, nx, ny + (isRob ? 0 : Math.sin(t * 1.5 + (n.idx || 0)) * 0.6), n.look, dir, frame, 1);
          }
          if (isRob && robertAI && robertAI.bubble) {
            const bob = Math.sin(t * 3) * 1.5;
            ctx.fillStyle = 'rgba(8,14,21,.78)';
            R(ctx, nx - 8, ny - 42 + bob, 16, 14);
            ctx.fillStyle = '#ffe8b0';
            ctx.font = '700 9px "Golos Text", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(robertAI.bubble, nx, ny - 35 + bob);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
          }
          if (npcStoryMark(n)) {
            const bob = Math.sin(t * 4) * 2;
            R(ctx, nx - 6, ny - 40 + bob, 12, 13, '#0a1119');
            R(ctx, nx - 5, ny - 39 + bob, 10, 11, '#ffd98a');
            ctx.fillStyle = '#3a2a20';
            ctx.font = '700 9px "Pixelify Sans", "Golos Text", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('!', nx, ny - 33 + bob);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
          }
        }
      } else if (it.kind === 'car') {
        ART.drawCar(ctx, car.x, car.y, car.angle, driving && Math.abs(car.speed) > 8, t, state.carColor || '#c8443b', state.carType || 'soviet');
      } else if (it.kind === 'trafficCar') {
        const tc = it.ref;
        ART.drawCar(ctx, tc.x, tc.y, tc.angle, true, t, tc.color, tc.type);
      } else if (it.kind === 'walker') {
        const w = it.ref;
        if (w.down > 0) {
          if (w.blood) ellipsePx(ctx, w.x, w.y + 5, 11, 4, 'rgba(150,32,36,.55)');
          ART.drawDownedPerson(ctx, w.x, w.y, w.look);
        } else {
          ART.drawPerson(ctx, w.x, w.y, w.look, w.dir, w.frame, 1);
          if (w.windup > 0) {
            const a = 0.6 + 0.4 * Math.sin(t * 22);
            ctx.globalAlpha = a;
            R(ctx, w.x - 1, w.y - 36, 2, 8, '#ffd24a');
            R(ctx, w.x - 1, w.y - 26, 2, 2, '#ffd24a');
            ctx.globalAlpha = 1;
          }
        }
      } else if (it.kind === 'cash') {
        ART.drawMoneyDrop(ctx, it.ref.x, it.ref.y, it.ref.value, it.ref.age, t);
      } else if (it.kind === 'weaponDrop') {
        drawWeaponDrop(ctx, it.ref, t);
      } else if (it.kind === 'shopper') {
        const s = it.ref;
        ART.drawPerson(ctx, s.x, s.y, s.look, s.dir, s.frame, 1);
      } else if (it.kind === 'patron') {
        const p = it.ref;
        const bob = p.actionT > 0 && p.action === 'laugh' ? Math.sin(t * 12) * 1.1
          : p.phase === 'idle' ? Math.sin(t * 2.1 + (p.anim || 0)) * 0.6 : 0;
        ART.drawPerson(ctx, p.x, p.y + bob, p.look, p.dir, p.frame, 1);
        drawPatronFx(p, t);
      } else if (it.kind === 'transitSign') {
        drawTransitSign(it.ref, t);
      } else if (it.kind === 'peer') {
        const p = it.ref;
        ART.drawPerson(ctx, p.x, p.y, WORLD.peerLook(), p.dir, p.frame, 1);
        ctx.font = '700 7px "Golos Text", sans-serif';
        const nm = p.name || 'Robert';
        const tw = ctx.measureText(nm).width + 8;
        R(ctx, p.x - tw / 2, p.y - 38, tw, 10, 'rgba(8,14,21,.8)');
        ctx.fillStyle = '#9fd8ff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(nm, p.x, p.y - 33);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        const pc = WORLD.peerChat;
        if (pc) {
          ctx.font = '700 7px "Golos Text", sans-serif';
          const bw = Math.min(130, ctx.measureText(pc.text).width + 10);
          const bx = Math.max(4, Math.min(W - bw - 4, p.x - bw / 2));
          const by = p.y - 54;
          R(ctx, bx, by, bw, 12, 'rgba(8,12,16,.88)');
          R(ctx, bx, by, bw, 1, 'rgba(159,216,255,.6)');
          ctx.fillStyle = '#cfeaff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pc.text, bx + bw / 2, by + 6);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
        }
        if (WORLD.peerEmote) {
          drawEmoteIcon(p.x, p.y - 60, WORLD.peerEmote.kind, t);
          if (WORLD.peerEmote.kind === 'hug') {
            for (let i = 0; i < 3; i++) {
              const ph = (t * 1.4 + i * 0.5) % 1;
              ctx.globalAlpha = 1 - ph;
              R(ctx, p.x - 6 + i * 5, p.y - 44 - ph * 12, 2, 2, '#e05a7a');
            }
            ctx.globalAlpha = 1;
          }
        }
      } else if (it.kind === 'busPassenger') {
        const ref = it.ref;
        const look = [
          { skin: '#e8bb91', hair: '#3b2a20', coat: '#5b6b4a', pants: '#33414f', hatType: 'none', noStar: true },
          { skin: '#dda87e', hair: '#241a18', coat: '#7a4a62', pants: '#2a3442', hatType: 'beanie', hat: '#e8b45a', noStar: true }
        ][ref.i % 2];
        let bx = ref.stop.x * TILE + 8 - 16 + ref.i * 24;
        const by = ref.stop.y * TILE + 24 + Math.sin(t * 2 + ref.i) * 0.8;
        let alpha = 1;
        if (ref.bus) {
          const p = 1 - Math.max(0, ref.bus.stopPause) / 2.4;
          bx += (ref.bus.x - bx) * p * 0.9;
          alpha = 1 - p * 0.9;
        }
        ctx.globalAlpha = alpha;
        ART.drawPerson(ctx, bx, by, look, 'right', 0, 1);
        ctx.globalAlpha = 1;
      } else if (it.kind === 'handcart') {
        ART.drawHandCart(ctx, it.ref.x, it.ref.y, player.dir, t);
      } else if (it.kind === 'garageCar') {
        ART.drawCar(ctx, it.sp.x, it.sp.y, 0, false, t, it.ref.color, it.ref.type);
      } else if (it.kind === 'policeCar') {
        ART.drawCar(ctx, it.ref.x, it.ref.y, it.ref.angle, true, t, '#e8eef4', 'police');
      } else if (it.kind === 'cop') {
        const u = it.ref;
        if (u.down > 0) {
          if (u.blood) ellipsePx(ctx, u.x, u.y + 5, 11, 4, 'rgba(150,32,36,.55)');
          ART.drawDownedPerson(ctx, u.x, u.y, u.look);
        } else {
          ART.drawPerson(ctx, u.x, u.y, u.look, u.dir, u.frame, 1);
          drawCopWeapon(ctx, u, t);
        }
      } else if (it.kind === 'taxi') {
        ART.drawTaxi(ctx, it.ref.x, it.ref.y, it.ref.angle, it.ref.phase !== 'waiting', t);
        if (it.ref.phase === 'waiting') {
          ctx.globalAlpha = 0.2 + 0.1 * Math.sin(t * 5);
          ellipsePx(ctx, it.ref.x, it.ref.y + 4, 16, 6, '#ffd98a');
          ctx.globalAlpha = 1;
        }
      } else if (it.kind === 'ambulance') {
        ART.drawAmbulance(ctx, it.ref.x, it.ref.y, it.ref.angle, t);
      } else if (it.kind === 'paramedic') {
        const p = it.ref;
        ART.drawPerson(ctx, p.x, p.y, p.look, p.dir, p.frame, 1);
        if (ambulance && ambulance.defib > 0) {
          const w = ambulance.w;
          ctx.globalAlpha = 0.55 + 0.4 * Math.sin(t * 28);
          ctx.strokeStyle = '#9fe8ff';
          ctx.lineWidth = 1;
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            const y0 = w.y - 6 + i * 3;
            ctx.moveTo(w.x - 7 + i * 2, y0);
            ctx.lineTo(w.x + 5 - i, y0 - 3 + i);
            ctx.stroke();
          }
          ctx.fillStyle = '#d8f8ff';
          ctx.fillRect(w.x - 3, w.y - 8, 6, 3);
          ctx.globalAlpha = 1;
        }
      } else {
        const punchP = attackAnim > 0 && attackKind === 'punch' ? 1 - attackAnim / 0.25 : 0;
        ART.drawPerson(ctx, player.x, player.y, currentLook(), player.dir, player.frame, 1, { punch: punchP });
        drawPlayerStatus(t);
        if (COMBAT) COMBAT.drawWorld(ctx, player, t);
        if (attackKind === 'kick' && attackAnim > 0) {
          const k = 1 - attackAnim / 0.38;
          const dx = player.dir === 'left' ? -1 : player.dir === 'right' ? 1 : 0;
          const dy = player.dir === 'up' ? -1 : player.dir === 'down' ? 1 : 0;
          ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8;
          ctx.strokeStyle = '#ffe8b0';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(player.x + dx * 8, player.y - 7 + dy * 6, 7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        if (attackKind === 'bat' && attackAnim > 0) {
          const k = 1 - attackAnim / 0.32;
          const dx = player.dir === 'left' ? -1 : player.dir === 'right' ? 1 : 0;
          const dy = player.dir === 'up' ? -1 : player.dir === 'down' ? 1 : 0;
          const sw = Math.sin(k * Math.PI);
          ctx.save();
          ctx.translate(player.x + dx * 8, player.y - 12 + dy * 6);
          ctx.rotate((dx >= 0 ? -0.7 : 0.7) + sw * 1.5 * (dx >= 0 ? 1 : -1));
          R(ctx, -2, -2, 3, 18, '#8a6242');
          R(ctx, -3, -4, 5, 4, '#a87a4a');
          ctx.restore();
        }
        if (WORLD && WORLD.ownChat) {
          const oc = WORLD.ownChat;
          ctx.font = '700 7px "Golos Text", sans-serif';
          const bw = Math.min(130, ctx.measureText(oc.text).width + 10);
          const bx = Math.max(4, Math.min(W - bw - 4, player.x - bw / 2));
          const by = player.y - 38;
          R(ctx, bx, by, bw, 12, 'rgba(8,12,16,.88)');
          R(ctx, bx, by, bw, 1, 'rgba(255,217,138,.6)');
          ctx.fillStyle = '#ffe8b0';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(oc.text, bx + bw / 2, by + 6);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
        }
        if (WORLD && WORLD.ownEmote) drawEmoteIcon(player.x, player.y - 46, WORLD.ownEmote.kind, t);
        if (attackKind === 'stomp' && attackAnim > 0) {
          const k = 1 - attackAnim / 0.34;
          const sy = player.y + (player.dir === 'up' ? -4 : 8);
          ctx.globalAlpha = 0.5 + 0.4 * Math.sin(k * Math.PI);
          ctx.fillStyle = '#241c17';
          ctx.fillRect(Math.round(player.x) - 2, Math.round(sy) - 3, 5, 3);
          ctx.strokeStyle = '#ffe8b0';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(player.x, sy, 5 + k * 4, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }
    if (state.loc === 'street' && window.GAME_TRAFFIC) {
      window.GAME_TRAFFIC.drawLights(ctx, t, cam, W, H);
      const sb = stoppedBusNear();
      if (sb) drawWorldLabel(T('bus.board'), sb.x, sb.y - 26, '#ffe8b0');
    }
    if (state.loc === 'street' && window.GAME_POLICE) window.GAME_POLICE.drawShots(ctx, t);
    drawPlayerShots(t);
    if (state.loc === 'club') drawClubTips();
    drawRoomAmbience(t);
    if (state.loc === 'store' && storeScanFx > 0) {
      const sx = 10 * TILE + 8, sy = 9 * TILE + 5;
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 30);
      R(ctx, sx - 13, sy, 26, 2, '#7fe0a0');
      R(ctx, sx - 9, sy + 3, 18, 1, '#b9f0c0');
      ctx.globalAlpha = 1;
    }

    // маршрут и доставка
    const nav = navTarget();
    if (nav) {
      if (nav.kind === 'courier') {
        ART.drawDeliveryMarker(ctx, nav.x, nav.y, t, courier.phase === 'drop' ? 'drop' : 'pickup');
        drawWorldLabel(courier.phase === 'pickup' ? T('courier.markerPickup') : T('courier.markerDrop'), nav.x, nav.y - 48, courier.phase === 'drop' ? '#b9f0c0' : '#ffe8b0');
      } else {
        drawWaypointFlag(nav.x, nav.y, t);
        drawWorldLabel(nav.label, nav.x, nav.y - 38, '#ffe8b0');
      }
    }
    const cr = window.GAME_TRAFFIC && window.GAME_TRAFFIC.crime;
    if (cr && cr.stage === 'active') {
      const cx = cr.victim.x, cy = cr.victim.y - 34 + Math.sin(t * 5) * 2;
      R(ctx, cx - 4, cy - 10, 8, 12, '#0a1119');
      R(ctx, cx - 3, cy - 9, 6, 10, '#c8443b');
      R(ctx, cx - 1, cy - 7, 2, 5, '#fff0e0');
      R(ctx, cx - 1, cy - 2, 2, 2, '#fff0e0');
      drawWorldLabel(T('crime.marker'), cx, cy - 20, '#ff9a8a');
    }
    if (attackAnim > 0) {
      const a = attackAnim / 0.25;
      ctx.globalAlpha = 0.75 * a;
      ctx.strokeStyle = '#fff8e8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const fx = player.x + (player.dir === 'right' ? 12 : player.dir === 'left' ? -12 : 0);
      const fy = player.y - 10 + (player.dir === 'down' ? 10 : player.dir === 'up' ? -8 : 0);
      ctx.arc(fx, fy, 9, -0.8, 0.8);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (target && canInput() && !driving && target.kind !== 'courier') {
      if (target.kind === 'prop' && state.loc === 'street') {
        // в городе подсказка внизу важнее — не закрываем вывеску большим маркером
        const glow = 0.14 + 0.1 * ((Math.sin(t * 4) + 1) / 2);
        ctx.globalAlpha = glow;
        ellipsePx(ctx, target.mx, target.my + 4, 10, 4, '#ffd98a');
        ctx.globalAlpha = 1;
      } else {
        let mmx = target.mx - 6, mmy = Math.max(14, target.my);
      if (Math.hypot(target.mx - player.x, target.my - player.y) < 70) {
        mmx = player.x - 6; mmy = player.y - 88;
      }
      ART.drawMarker(ctx, mmx, mmy, t, isTouch ? 'A' : 'E');
      }
    }
    if (cashPop) {
      const a = Math.max(0, 1 - cashPop.age / 1.2);
      ctx.globalAlpha = a;
      ctx.font = '700 8px "Pixelify Sans", "Golos Text", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0a1119';
      ctx.fillText('+$' + cashPop.value, Math.round(cashPop.x) + 1, Math.round(cashPop.y) + 1);
      ctx.fillStyle = '#bff0a8';
      ctx.fillText('+$' + cashPop.value, Math.round(cashPop.x), Math.round(cashPop.y));
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
    if (state.loc === 'street' && state.day % 30 === 0) drawHolidayLights(t);
    drawSeasonProps(t);
    ctx.restore();
    if (fireworksT > 0) drawFireworks(t);
    const ph = phaseOf();
    if (ph === 'night') { ctx.fillStyle = 'rgba(7,14,38,.32)'; ctx.fillRect(0, 0, W, H); }
    else if (ph === 'evening') { ctx.fillStyle = 'rgba(255,140,70,.06)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(30,20,60,.1)'; ctx.fillRect(0, 0, W, H); }
    else if (ph === 'morning') { ctx.fillStyle = 'rgba(255,190,160,.07)'; ctx.fillRect(0, 0, W, H); }
    if (scene.loc.ambient === 'steam') drawSteam(t); else ART.drawWeather(ctx, particles, scene.loc.ambient === 'leaves' ? 'leaves' : scene.loc.ambient, t);
    ART.drawTint(ctx, scene.loc.id);
    if (state.loc === 'street') drawSeasonFX(t);
    if (state.drunk > 0) drawDrunkFX(t);
    if (damageFlash > 0) {
      ctx.fillStyle = 'rgba(190,30,30,' + (damageFlash * 0.45).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    drawMinimap(t);
    if (WORLD && WORLD.active) {
      const p = WORLD.peer;
      const nm = p ? (p.name || 'Robert') : 'Robert';
      const text = p ? (p.loc === state.loc ? T('world.online', { name: nm }) : T('world.other', { name: nm })) : T('world.enter', { name: nm });
      const stats = p && p.money != null ? (' · $' + Math.round(p.money)) : '';
      const q = WORLD.quest;
      if (q) {
        const prev = q.stage > 0 ? q.steps[q.stage - 1] : 0;
        const next = q.stage < q.steps.length ? q.steps[q.stage] : prev;
        const complete = q.stage >= q.steps.length;
        const pct = complete ? 1 : Math.min(1, Math.max(0, (q.walk - prev) / Math.max(1, next - prev)));
        const qt = complete ? T('world.questDone') : T('world.quest', { n: Math.max(0, Math.round(q.walk - prev)), next: Math.max(1, Math.round(next - prev)) });
        ctx.font = '600 7px "Golos Text", sans-serif';
        const qw = Math.round(ctx.measureText(qt).width) + 16;
        R(ctx, 8, H - 66, qw, 13, 'rgba(8,14,21,.8)');
        R(ctx, 8, H - 66, qw, 1, 'rgba(159,224,168,.5)');
        ctx.fillStyle = '#bff0c8';
        ctx.textBaseline = 'middle';
        ctx.fillText(qt, 14, H - 60);
        R(ctx, 10, H - 55, qw - 4, 2, 'rgba(255,255,255,.12)');
        R(ctx, 10, H - 55, Math.round((qw - 4) * pct), 2, '#9fe0a8');
        ctx.textBaseline = 'alphabetic';
      }
      ctx.font = '700 8px "Golos Text", sans-serif';
      const bw = Math.round(ctx.measureText(text + stats).width) + 16;
      const bx = 8, by = H - 46;
      R(ctx, bx, by, bw, 13, 'rgba(8,14,21,.8)');
      R(ctx, bx, by, bw, 1, 'rgba(159,216,255,.5)');
      ctx.fillStyle = '#9fd8ff';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + 6, by + 7);
      if (stats) {
        ctx.fillStyle = '#ffd98a';
        ctx.fillText(stats, bx + 6 + ctx.measureText(text).width, by + 7);
      }
      ctx.fillStyle = 'rgba(255,232,176,.6)';
      ctx.font = '600 6px "Golos Text", sans-serif';
      ctx.fillText(T('world.hint'), bx + 6, by + 18);
      ctx.textBaseline = 'alphabetic';
    }
    drawWeaponWanted(t);
    drawNavArrow(t);
    if (arrest) drawArrest(t);
  }

  function drawDrunkFX(t) {
    const d = clamp((state.drunk || 0) / 100, 0, 1);
    if (d <= 0) return;
    const hue = (t * 37) % 360;
    ctx.save();
    ctx.fillStyle = 'hsla(' + hue.toFixed(0) + ',72%,55%,' + (0.035 + 0.075 * d).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      const y = (i / 9) * H + Math.sin(t * 2.4 + i * 1.3) * 12 * d;
      ctx.globalAlpha = 0.03 + 0.035 * d;
      ctx.fillStyle = i % 2 ? '#ffd8a0' : '#c8a0ff';
      R(ctx, 0, y, W, 2 + 3 * d);
    }
    ctx.globalAlpha = 1;
    if (!driving && d > 0.12) {
      const gx = player.x - cam.x + Math.sin(t * 3.4) * (6 + 18 * d);
      const gy = player.y - cam.y + Math.cos(t * 2.6) * (3 + 10 * d);
      ctx.globalAlpha = 0.08 + 0.18 * d;
      ART.drawPerson(ctx, gx, gy, currentLook(), player.dir, player.frame, 1);
      ctx.globalAlpha = 1;
    }
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.14, W / 2, H / 2, H * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(10,4,18,' + (0.22 + 0.42 * d).toFixed(3) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (d > 0.45) {
      for (let i = 0; i < 3; i++) {
        const rr = (t * 18 + i * 36) % 90;
        ctx.globalAlpha = 0.05 + 0.05 * d;
        ctx.strokeStyle = i % 2 ? '#ffd8a0' : '#a0d8ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(W / 2 + Math.sin(t * 1.7 + i) * 28, H / 2, 20 + rr, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.font = '700 10px "Golos Text", sans-serif';
    ctx.fillStyle = 'rgba(255,232,176,.9)';
    ctx.fillText('🍺 ' + Math.round(state.drunk) + '%', 10, H - 10);
    ctx.restore();
  }
  function drawRoomAmbience(t) {
    if (state.loc === 'cafe') {
      const x0 = 7.5 * TILE, y0 = 1.4 * TILE;
      for (let i = 0; i < 5; i++) {
        const ph = (t * 0.32 + i * 0.21) % 1;
        const x = x0 + i * 16 + Math.sin(t * 1.3 + i * 1.7) * 3;
        const y = y0 - ph * 32;
        ctx.globalAlpha = (1 - ph) * 0.18;
        ctx.fillStyle = '#e8f4f4';
        ctx.beginPath(); ctx.ellipse(x, y, 3 + ph * 5, 2 + ph * 3.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (state.loc === 'bar') {
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.2 + i * 0.27) % 1;
        const x = 3 * TILE + 18 + i * 30 + Math.sin(t * 0.9 + i * 1.4) * 7;
        const y = 9 * TILE - ph * 30;
        ctx.globalAlpha = (1 - ph) * 0.1;
        ctx.fillStyle = '#cfd8e0';
        ctx.beginPath(); ctx.ellipse(x, y, 4 + ph * 7, 3 + ph * 4, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (state.loc === 'salon') {
      for (let i = 0; i < 5; i++) {
        const a = 0.28 + 0.28 * Math.sin(t * 3 + i * 2.1);
        if (a <= 0.22) continue;
        const x = (3 + i * 4) * TILE + Math.sin(t * 1.7 + i) * 4;
        const y = (5 + (i % 2)) * TILE + 4;
        ctx.globalAlpha = a;
        R(ctx, x, y, 2, 2, '#ffe8b0');
        R(ctx, x + 2, y - 2, 1, 1, '#fff8ea');
      }
      ctx.globalAlpha = 1;
    } else if (state.loc === 'club') {
      for (let i = 0; i < 3; i++) {
        const ph = t * 0.35 + i * 2.1;
        const x = (9 + i * 2) * TILE + Math.sin(ph) * 22;
        const y = (8 + Math.cos(ph * 0.7) * 2) * TILE;
        ctx.globalAlpha = 0.07 + 0.03 * Math.sin(t * 2 + i);
        ctx.fillStyle = ['#5ad8ff', '#e05a8f', '#ffd98a'][i];
        ctx.beginPath(); ctx.ellipse(x, y, 30, 12, 0.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawSteam(t) {
    for (const p of particles) {
      const r = 5 + p.s * 4;
      ctx.globalAlpha = 0.06 + p.a * 0.09;
      ctx.fillStyle = '#dfeef2';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.05 + 0.02 * Math.sin(t * 1.5);
    R(ctx, 0, 0, W, H, '#cfe6ea');
    ctx.globalAlpha = 1;
  }
  function drawWeaponWanted(t) {
    if (window.GAME_WANTED) window.GAME_WANTED.draw(ctx, W, state, player, T, D, I);
    if (state.weapon && state.ammo && state.ammo[state.weapon] > 0) {
      const k = state.weapon;
      const txt = weaponLabel(k) + ' · ' + state.ammo[k];
      const hx = isTouch ? Math.round((W - 108) / 2) : 8;
      ctx.save();
      R(ctx, hx, H - 30, 108, 15, 'rgba(8,14,21,.82)');
      R(ctx, hx, H - 30, 108, 1, 'rgba(232,180,90,.4)');
      ctx.font = '700 7px "Golos Text", sans-serif';
      ctx.fillStyle = '#cfe6ff';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, hx + 6, H - 22);
      ctx.fillStyle = '#e8b45a';
      ctx.fillRect(hx + 94, H - 26, 10, 2);
      ctx.fillRect(hx + 99, H - 24, 5, 2);
      ctx.restore();
    }
  }

  function drawArrest(t) {
    const a = arrest;
    if (!a) return;
    ctx.save();
    ctx.fillStyle = 'rgba(3,6,12,' + (0.74 + 0.05 * Math.sin(t * 12)) + ')';
    ctx.fillRect(0, 0, W, H);
    const flash = Math.sin(t * 14) > 0;
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = flash ? '#3d6cff' : '#ff3d3d';
    ctx.fillRect(0, 0, W, 4);
    ctx.fillRect(0, H - 4, W, 4);
    ctx.globalAlpha = 1;
    const cx = W / 2, cy = H / 2 + 18;
    ctx.save();
    ctx.globalAlpha = 0.22;
    ellipsePx(ctx, cx, cy + 34, 74, 16, '#ffd98a');
    ctx.globalAlpha = 1;
    if (a.car) {
      ctx.save();
      ctx.translate(cx - 12, cy + 6);
      ctx.scale(1.45, 1.45);
      ART.drawCar(ctx, 0, 0, 0, false, t, a.car.color || '#c9a06a', a.car.type || 'foreign');
      ctx.restore();
    }
    const emerge = clamp(a.t / 1.25, 0, 1);
    const pxx = a.car ? cx + 2 + emerge * 20 : cx;
    const pyy = a.car ? cy + 20 + emerge * 14 : cy + 30;
    const copLook = { skin: '#e8bb91', hair: '#241a18', hairStyle: 'short', coat: '#2f4a7a', hat: '#2f3a52', hatType: 'cap', pants: '#2a3442', noStar: true };
    ctx.save();
    ctx.translate(pxx, pyy);
    ctx.scale(1.35, 1.35);
    ART.drawPerson(ctx, 0, 0, currentLook(), a.car ? 'right' : 'down', 0, 1, { cuffed: a.t > 1.55 });
    ctx.restore();
    ctx.save();
    ctx.translate(cx - 40 - (1 - emerge) * 10, pyy);
    ctx.scale(1.3, 1.3);
    ART.drawPerson(ctx, 0, 0, copLook, 'right', 0, 1);
    ctx.restore();
    ctx.save();
    ctx.translate(cx + 44 + (1 - emerge) * 10, pyy);
    ctx.scale(1.3, 1.3);
    ART.drawPerson(ctx, 0, 0, copLook, 'left', 0, 1);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 16px "Pixelify Sans", "Golos Text", sans-serif';
    ctx.fillStyle = '#ff6a5a';
    ctx.fillText(T('arrest.title'), cx, 30);
    ctx.font = '600 8px "Golos Text", sans-serif';
    ctx.fillStyle = '#ffe8c0';
    const line = a.t < 1.25 ? T('arrest.pull') : a.t < 2.2 ? T('arrest.cuff') : T('arrest.fine', { n: a.fine });
    ctx.fillText(line, cx, 48);
    if (a.t > 2.2) {
      ctx.fillStyle = '#ffb0a0';
      ctx.fillText(a.stolen ? T('arrest.confiscated') : T('arrest.ownCar'), cx, 60);
    }
    const prog = Math.min(1, a.t / 3.4);
    R(ctx, cx - 72, H - 22, 144, 4, 'rgba(80,60,50,.8)');
    R(ctx, cx - 72, H - 22, 144 * prog, 4, '#ff6a4a');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  function drawMinimap(t) {
    if (!scene.minimap || state.loc !== 'street') return;
    const mw = 78, mh = 52;
    const mx = W - mw - 9, my = 9;
    ctx.save();
    ctx.globalAlpha = 0.92;
    R(ctx, mx - 2, my - 2, mw + 4, mh + 4, 'rgba(6,11,17,.9)');
    ctx.drawImage(scene.minimap, 0, 0, scene.w, scene.h, mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(232,180,90,.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx + .5, my + .5, mw - 1, mh - 1);
    const toMap = (x, y) => [mx + (x / (scene.w * TILE)) * mw, my + (y / (scene.h * TILE)) * mh];
    if (state.carActive) {
      const [cx, cy] = toMap(car.x, car.y);
      ctx.fillStyle = '#5bd1c8';
      ctx.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 3, 3);
    }
    const hero = driving ? car : player;
    const [px, py] = toMap(hero.x, hero.y);
    ctx.fillStyle = '#f4ead6';
    ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 3);
    if (WORLD && WORLD.active && WORLD.peer && WORLD.peer.loc === 'street') {
      const [wx, wy] = toMap(WORLD.peer.x, WORLD.peer.y);
      ctx.save();
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = 'rgba(159,216,255,.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.setLineDash([]);
      const pulse = 0.6 + 0.4 * Math.sin(t * 6);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#9fd8ff';
      ctx.beginPath();
      ctx.arc(wx, wy, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (window.GAME_POLICE && window.GAME_POLICE.active) {
      const pulse = 0.55 + 0.45 * Math.sin(t * 8);
      for (const u of window.GAME_POLICE.units) {
        const [ux, uy] = toMap(u.x, u.y);
        ctx.globalAlpha = 0.5 + 0.4 * pulse;
        ctx.fillStyle = u.kind === 'car' ? '#ff5a4a' : '#ff8a6a';
        const s = u.kind === 'car' ? 3 : 2;
        ctx.fillRect(Math.round(ux) - s / 2, Math.round(uy) - s / 2, s, s);
        ctx.globalAlpha = 0.16;
        ctx.beginPath(); ctx.arc(ux, uy, 4 + pulse * 2, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    const nav = navTarget();
    if (nav) {
      const [tx, ty] = toMap(nav.x, nav.y);
      const pulse = (Math.sin(t * 5) + 1) / 2;
      ctx.fillStyle = nav.kind === 'courier' && courier.phase === 'drop' ? '#7fe0a0' : '#ffd98a';
      const r = 2 + pulse * 2;
      ctx.fillRect(Math.round(tx) - r, Math.round(ty) - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  function drawNavArrow(t) {
    const nav = navTarget();
    if (!nav) return;
    const sx = nav.x - cam.x, sy = nav.y - cam.y;
    if (sx > 20 && sx < W - 20 && sy > 20 && sy < H - 20) return;
    const hero = driving ? car : player;
    const cx = hero.x - cam.x, cy = hero.y - cam.y;
    let dx = sx - cx, dy = sy - cy;
    if (!dx && !dy) return;
    const ang = Math.atan2(dy, dx);
    const k = Math.min((W / 2 - 26) / Math.max(1e-3, Math.abs(dx)), (H / 2 - 26) / Math.max(1e-3, Math.abs(dy)));
    let ax = clamp(cx + dx * k, 20, W - 20);
    let ay = clamp(cy + dy * k, 20, H - 20);
    // не прячем стрелку под радаром
    if (ax > W - 100 && ay < 76) ay = 82;
    ctx.save();
    ctx.translate(Math.round(ax), Math.round(ay));
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(8,14,21,.9)';
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-5, -7); ctx.lineTo(-2, 0); ctx.lineTo(-5, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = nav.kind === 'courier' && courier.phase === 'drop' ? '#7fe0a0' : '#ffd98a';
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-3, -4); ctx.lineTo(-1, 0); ctx.lineTo(-3, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
    const dist = Math.round(Math.hypot(nav.x - hero.x, nav.y - hero.y) / TILE * 4);
    drawWorldLabel(dist + (I.lang === 'en' ? ' m' : ' м'), ax, ay + (ay > H / 2 ? -13 : 15), '#ffe8b0');
  }
  const PLAYER_LOOK = { skin: '#f0cfb2', hair: '#6b3a22', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', coat: '#f3e6c5', scarf: '#fff8ea', hatType: 'none', pants: '#14141d', pin: 'heart', noStar: true, backpack: false, hero: 'alice' };
  (function loadHeroSprites() {
    const load = (name, src) => {
      try {
        const img = new Image();
        img.onload = () => { if (ART.setHeroSheet) ART.setHeroSheet(name, img); };
        img.src = src;
      } catch (e) { /* остаёмся на процедурном спрайте */ }
    };
    load('alice', 'assets/alice-hero.png?v=10');
    load('robert', 'assets/robert-hero.png?v=4');
    const loadProp = (name, src) => {
      try {
        const img = new Image();
        img.onload = () => {
          if (ART.setPropSprite) ART.setPropSprite(name, img);
        };
        img.src = src;
      } catch (e) { /* остаёмся на процедурной мебели */ }
    };
    loadProp('sectional', 'assets/props/sofa.png?v=1');
    loadProp('bed', 'assets/props/bed.png?v=1');
    loadProp('kitchen', 'assets/props/kitchen.png?v=2');
    loadProp('island', 'assets/props/island.png?v=2');
    loadProp('diningTable', 'assets/props/dining.png?v=2');
    loadProp('tv', 'assets/props/tv.png?v=2');
    loadProp('bookshelf', 'assets/props/bookshelf.png?v=1');
    loadProp('wardrobe', 'assets/props/wardrobe.png?v=2');
    loadProp('bath', 'assets/props/bath.png?v=1');
    loadProp('showerSpot', 'assets/props/shower.png?v=1');
    loadProp('plant', 'assets/props/plant.png?v=1');
    loadProp('nightstand', 'assets/props/nightstand.png?v=1');
    loadProp('record', 'assets/props/record.png?v=1');
    loadProp('vacuum', 'assets/props/vacuum.png?v=1');
    loadProp('rug', 'assets/props/rug.png?v=1');
    loadProp('pendant', 'assets/props/pendant.png?v=1');
    loadProp('computer', 'assets/props/computer.png?v=1');
    loadProp('workbench', 'assets/props/workbench.png?v=1');
    loadProp('toilet', 'assets/props/toilet.png?v=1');
    loadProp('sink', 'assets/props/sink.png?v=1');
    loadProp('bathMat', 'assets/props/bath-mat.png?v=1');
    const loadTex = (name, src) => {
      try {
        const img = new Image();
        img.onload = () => {
          if (ART.setGroundTexture) ART.setGroundTexture(name, img);
          if (scene && state.loc === 'apartment') scene.ground = ART.buildGround(scene.loc);
        };
        img.src = src;
      } catch (e) { /* остаёмся на процедурном фоне */ }
    };
    loadTex('wallpaper', 'assets/tex-wallpaper.png?v=1');
  })();
  const OUTFITS = [
    { coat: '#f3e6c5', scarf: '#fff8ea', pants: '#14141d', hair: '#6b3a22', price: 0 },
    { coat: '#7fb8d8', scarf: '#f4ead6', pants: '#e8dcc8', hair: '#241a18', price: 0 },
    { coat: '#3a2f44', scarf: '#c8443b', pants: '#2a2530', hair: '#241a18', price: 0 },
    { coat: '#8fd8b8', scarf: '#f0fff4', pants: '#2f4d44', hair: '#3b2a20', price: 180 },
    { coat: '#c8443b', scarf: '#1a1210', pants: '#2a2530', hair: '#1a1210', price: 240 },
    { coat: '#e8b45a', scarf: '#fff4d8', pants: '#4a3a2a', hair: '#5a3a26', price: 320 },
    { coat: '#2a2a32', scarf: '#c9c9c9', pants: '#1a1a20', hair: '#121012', price: 480 },
    { coat: '#f0efe8', scarf: '#e08aa8', pants: '#c9c4b8', hair: '#8c5a33', price: 650 }
  ];
  const HAIR_STYLES = ['long', 'short', 'ponytail', 'braids', 'bald', 'buzz', 'undercut', 'mohawk'];
  const HAIR_PRICES = [0, 60, 90, 120, 220, 160, 200, 260];
  const OUTFIT_KEYS = ['cream', 'blue', 'night', 'mint', 'red', 'gold', 'black', 'white'];
  const ACH = [
    ['start', s => !!s.started],
    ['money100', s => s.money >= 100],
    ['money1000', s => s.money >= 1000],
    ['money5000', s => s.money >= 5000],
    ['goal', s => savings() >= GOAL],
    ['earned100', s => s.earned >= 100],
    ['earned5000', s => s.earned >= 5000],
    ['photo1', s => s.clients >= 1],
    ['photo10', s => s.clients >= 10],
    ['salon', s => s.salon === 'hired'],
    ['skill10', s => s.skill >= 10],
    ['skill25', s => s.skill >= 25],
    ['kiosk', s => !!s.businessKiosk],
    ['wash', s => !!s.businessWash],
    ['invest', s => (s.investValue || 0) > 0],
    ['bank1000', s => s.bank >= 1000],
    ['bank10000', s => s.bank >= 10000],
    ['rent', s => (s.rentPaidTotal || 0) >= 250],
    ['day7', s => s.day >= 7],
    ['day30', s => s.day >= 30],
    ['day90', s => s.day >= 90],
    ['romance50', s => s.romance >= 50],
    ['romance100', s => s.romance >= 100],
    ['date', s => (s.dateDay || 0) > 0],
    ['pregnant', s => !!s.pregnancyKnown],
    ['parent', s => !!s.baby],
    ['gift', s => (s.childGifts || 0) >= 1],
    ['birthday', s => (s.childBirthday || 0) >= 1],
    ['arena1', s => (s.arenaBest || 0) >= 1],
    ['arena5', s => (s.arenaBest || 0) >= 5],
    ['robbery', s => (s.robberyCount || 0) >= 1],
    ['bankRob', s => !!s.bankRobbed],
    ['prison', s => !!s.beenPrison],
    ['escape', s => !!s.prisonEscaped],
    ['drunk', s => (s.drunk || 0) >= 60],
    ['car', s => !!s.carActive],
    ['coop', s => !!s.coopUnlocked],
    ['joint', s => !!(s.jointKiosk || s.jointWash)],
    ['taxi', s => (s.taxiDone || 0) >= 1],
    ['wedding', s => !!s.married]
  ];
  const ACH_PROGRESS = {
    money100: s => [s.money, 100],
    money1000: s => [s.money, 1000],
    money5000: s => [s.money, 5000],
    goal: () => [savings(), GOAL],
    earned100: s => [s.earned, 100],
    earned5000: s => [s.earned, 5000],
    photo1: s => [s.clients, 1],
    photo10: s => [s.clients, 10],
    skill10: s => [s.skill, 10],
    skill25: s => [s.skill, 25],
    bank1000: s => [s.bank, 1000],
    bank10000: s => [s.bank, 10000],
    rent: s => [s.rentPaidTotal || 0, 250],
    day7: s => [s.day, 7],
    day30: s => [s.day, 30],
    day90: s => [s.day, 90],
    romance50: s => [s.romance || 0, 50],
    romance100: s => [s.romance || 0, 100],
    gift: s => [s.childGifts || 0, 1],
    birthday: s => [s.childBirthday || 0, 1],
    arena1: s => [s.arenaBest || 0, 1],
    arena5: s => [s.arenaBest || 0, 5],
    robbery: s => [s.robberyCount || 0, 1],
    taxi: s => [s.taxiDone || 0, 1]
  };
  function achProgress(id) {
    const f = ACH_PROGRESS[id];
    if (!f) return null;
    try {
      const pair = f(state);
      return pair && Number.isFinite(pair[0]) && pair[1] > 0 ? [Math.min(pair[0], pair[1]), pair[1]] : null;
    } catch (e) { return null; }
  }
  let lastAchCheck = 0;
  function checkAchievements(force) {
    const now = Date.now();
    if (!force && now - lastAchCheck < 1400) return;
    lastAchCheck = now;
    if (!Array.isArray(state.ach)) state.ach = [];
    let unlocked = 0;
    for (const [id, cond] of ACH) {
      if (state.ach.indexOf(id) >= 0) continue;
      let ok = false;
      try { ok = !!cond(state); } catch (e) { ok = false; }
      if (!ok) continue;
      state.ach.push(id);
      unlocked++;
      toast(T('ach.unlocked', { name: T('ach.' + id) }), 'ok', '🏆');
    }
    if (unlocked) {
      if (window.GAME_AUDIO) AUDIO.sfx('level');
      updateHUD(); save();
    }
  }
  const PRISON_LOOK = { coat: '#d97a2a', scarf: '#b85f1e', pants: '#c46a1e' };
  const GUARD_LOOK = { coat: '#2f4a7a', scarf: '#24344c', pants: '#2a3442' };
  function applyOutfit() {
    PLAYER_LOOK.pregnant = !!state.pregnancyKnown;
    if (state.loc === 'prison') {
      const p = state.prisonUniform ? GUARD_LOOK : PRISON_LOOK;
      PLAYER_LOOK.coat = p.coat; PLAYER_LOOK.scarf = p.scarf; PLAYER_LOOK.pants = p.pants;
      return;
    }
    const o = OUTFITS[clamp(Number(state.outfit) || 0, 0, OUTFITS.length - 1)];
    PLAYER_LOOK.coat = o.coat; PLAYER_LOOK.scarf = o.scarf; PLAYER_LOOK.pants = o.pants; PLAYER_LOOK.hair = o.hair;
    PLAYER_LOOK.hairStyle = HAIR_STYLES.indexOf(state.hairStyle) >= 0 ? state.hairStyle : 'long';
    PLAYER_LOOK.item = state.melee === 'bat' ? 'bat' : null;
  }
  function setOutfit(i) {
    const idx = clamp(Number(i) || 0, 0, OUTFITS.length - 1);
    if (!state.clothes.includes(idx)) { toast(T('shop.locked'), '', '🔒'); return; }
    state.outfit = idx;
    applyOutfit(); save(); updateHUD();
    toast(T('outfit.changed'), 'ok', '✦');
    openActivity('mirror');
  }
  function buyOutfit(i) {
    const idx = clamp(Number(i) || 0, 0, OUTFITS.length - 1);
    if (state.clothes.includes(idx)) { setOutfit(idx); return; }
    const price = OUTFITS[idx].price || 200;
    if (!spend(price)) return;
    state.clothes.push(idx);
    state.outfit = idx;
    applyOutfit(); save(); updateHUD();
    toast(T('shop.bought', { n: price }), 'ok', '🛍');
    renderActivity('boutique');
  }
  function buyHair(i) {
    const idx = clamp(Number(i) || 0, 0, HAIR_STYLES.length - 1);
    const key = 'hair_' + HAIR_STYLES[idx];
    const owned = state.clothes.indexOf('hair_' + HAIR_STYLES[idx]) >= 0;
    if (!owned) {
      const price = HAIR_PRICES[idx] || 100;
      if (!spend(price)) return;
      state.clothes.push(key);
      toast(T('shop.bought', { n: price }), 'ok', '✂');
    }
    state.hairStyle = HAIR_STYLES[idx];
    applyOutfit(); save(); updateHUD();
    toast(T('outfit.changed'), 'ok', '✦');
    renderActivity('boutique');
  }

  /* ------------------------------ dialogue ------------------------------ */
  function openDialog(name, role, look, lines, onDone, badge) {
    dialog.active = true; dialog.lines = lines.slice(); dialog.i = 0; dialog.onDone = onDone || null;
    dialog.typing = false; dialog.full = ''; if (dialog.timer) clearInterval(dialog.timer);
    els.dialogue.hidden = false;
    els.dlgName.textContent = name;
    els.dlgRole.textContent = role || '';
    els.dlgBadge.textContent = badge || T('dialogue.badge');
    if (look) ART.drawPortrait(els.dlgPortrait, look, scene ? scene.loc.theme.accent : '#e8b45a');
    showLine();
  }
  function showLine() {
    if (!dialog.active) return;
    if (dialog.i >= dialog.lines.length) { closeDialog(); return; }
    dialog.full = dialog.lines[dialog.i];
    dialog.typing = true;
    els.dlgText.textContent = '';
    els.dlgNext.disabled = false;
    let n = 0;
    if (dialog.timer) clearInterval(dialog.timer);
    dialog.timer = setInterval(() => {
      n += 2;
      if (n >= dialog.full.length) { finishLine(); return; }
      els.dlgText.textContent = dialog.full.slice(0, n);
      if (n % 12 === 0) AUDIO.sfx('talk');
    }, 22);
  }
  function finishLine() {
    if (dialog.timer) clearInterval(dialog.timer);
    dialog.timer = null; dialog.typing = false;
    els.dlgText.textContent = dialog.full;
  }
  function advanceDialog() {
    if (!dialog.active) return;
    if (dialog.typing) { finishLine(); return; }
    dialog.i++;
    if (dialog.i >= dialog.lines.length) closeDialog();
    else showLine();
  }
  function closeDialog() {
    if (!dialog.active) return;
    dialog.active = false;
    if (dialog.timer) clearInterval(dialog.timer);
    dialog.timer = null;
    els.dialogue.hidden = true;
    const fn = dialog.onDone; dialog.onDone = null;
    if (fn) setTimeout(fn, 80);
    updateHint();
  }

  /* ------------------------------ interactions ------------------------------ */
  function tryInteract() {
    if (!canInput()) return;
    if (driving) {
      if (courierNear(car.x, car.y, 48)) { courierInteract(); return; }
      if (inParking(car.x, car.y) && garageFreeSlot() >= 0) { parkCar(); return; }
      exitCar(); return;
    }
    if (state.loc === 'street') {
      if (stoppedBusNear()) { openTransit('bus'); return; }
      const tp = transitPointNear();
      if (tp) {
        if (tp.mode === 'metro') changeLocation('metro', [11, 12]);
        else openTransit(tp.mode);
        return;
      }
    }
    if (!target) return;
    if (target.kind === 'car') { enterCar(); return; }
    if (target.kind === 'courier') { courierInteract(); return; }
    if (target.kind === 'trafficCar') { stealCar(target.tc); return; }
    if (target.kind === 'garageCar') { takeGarageCar(target.index); return; }
    if (target.kind === 'barQuest') { advanceBarQuest(); return; }
    if (target.kind === 'taxi') { boardTaxi(); return; }
    if (merchShift && target.kind === 'prop' && target.prop.type === 'storeShelf') { restockShelf(target.prop); return; }
    if (target.kind === 'walker') {
      const w = target.walker;
      if (w.down > 0) { lootWalker(w); return; }
      if (w.robber) {
        openDialog(T('walker.robber'), T('walker.role'), w.look, [T('walker.robberLine')], null, T('dialogue.badge'));
        return;
      }
      if (w.cower) {
        openDialog(T('walker.victim'), T('walker.role'), w.look, [T('walker.victimLine')], null, T('dialogue.badge'));
        return;
      }
      openDialog(T('walker.name'), T('walker.role'), w.look, [T('walker.line' + w.line), T('walker.bye')], null, T('dialogue.badge'));
      return;
    }
    if (target.kind === 'npc') {
      const n = target.npc;
      if (n.dealer) { openActivity('dealer'); return; }
      const npcRole = I.lang === 'en' ? (n.roleEn || n.role) : n.role;
      if (n.name === 'Стас' && state.loc === 'prison') { openActivity('prisonRival'); return; }
      const lines = (n.greeting || (n.hello ? [n.hello].concat(n.lines || []) : n.lines || [])).slice();
      if (n.name === 'Роберт' || n.name === 'Robert') {
        const step = Number(state.storyStep) || 0;
        if (step === 0) {
          openDialog(n.name, npcRole, n.look, [T('story.robert0a'), T('story.robert0b'), T('story.robert0c')], () => storyAdvance(1, 150), T('dialogue.badge'));
          return;
        }
        if (step === 4) {
          if (savings() >= GOAL) {
            openDialog(n.name, npcRole, n.look, [T('story.robertFinal1'), T('story.robertFinal2'), T('story.robertFinal3')], () => {
              state.storyStep = 5;
              state.finished = true;
              save(); showEnding();
            }, T('dialogue.badge'));
          } else {
            openDialog(n.name, npcRole, n.look, [T('story.robert4a'), T('story.robert4b'), T('story.s4d')], null, T('dialogue.badge'));
          }
          return;
        }
        if (step >= 5 || state.finished) lines.push(T('toast.goalDone'));
        else {
          lines.push(T('story.s' + step + 't'));
          lines.push(T('story.s' + step + 'd'));
        }
        lines.push(T('hub.hint'));
      } else if (state.loc === 'salon' && (Number(state.storyStep) || 0) === 1) {
        lines.push(T('story.aigul1'));
      } else if (state.loc === 'salon' && (Number(state.storyStep) || 0) === 2) {
        lines.push(T('story.aigul2'));
        lines.push(storyInfo().progress);
      } else if (state.loc === 'cafe' && (Number(state.storyStep) || 0) === 3) {
        openDialog(n.name, npcRole, n.look, [T('story.cafe3a'), T('story.cafe3b')], () => storyAdvance(4, 120), T('dialogue.badge'));
        return;
      }
      openDialog(n.name, npcRole, n.look, lines, null, T('dialogue.badge'));
      return;
    }
    const p = target.prop;
    if (!p) return;
    if (p.type === 'building' || p.action === 'door') {
      if (p.action === 'enter' || p.action === 'door') { changeLocation(p.to, p.spawn); return; }
    }
    if (p.action === 'hubTab') { openHub(p.hubTab); return; }
    if (p.action === 'photo') { openPhoto(); return; }
    if (p.action === 'computer' || p.action === 'hub') { openHub(); return; }
    if (p.action === 'slotMachine') { openSlots(); return; }
    if (p.action === 'transitMetro') { openTransit('metro'); return; }
    if (p.action === 'activity') { openActivity(p.activity, p); return; }
    if (['prisonKitchen', 'prisonFight', 'roachRace', 'prisonSleep', 'prisonUniform', 'prisonKeys', 'prisonTunnel', 'prisonEscapeMenu'].includes(p.action)) {
      openActivity(p.action, p); return;
    }
    openActivity(p.action, p);
  }

  function runJobIntro(job, fn, opts) {
    if (!window.GAME_JOBINTRO) { fn(); return; }
    jobIntroActive = true;
    window.GAME_JOBINTRO.play(Object.assign({
      job,
      onDone: () => { jobIntroActive = false; fn(); }
    }, opts || {}));
  }

  function startMerchShift() {
    initStoreStock();
    merchShift = { active: true, time: 70, boxes: 24, restocked: 0, pay: 0, cart: { x: player.x, y: player.y } };
    if (els.merchKicker) els.merchKicker.textContent = T('merch.kicker');
    els.merchHud.hidden = false;
    updateMerchHud();
    toast(T('merch.started'), 'ok', '📦');
    save();
  }
  function updateMerchHud() {
    if (!els.merchHud) return;
    if (!merchShift) { els.merchHud.hidden = true; return; }
    els.merchHud.hidden = false;
    const sec = Math.max(0, Math.ceil(merchShift.time));
    els.merchTimer.textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
    els.merchTimer.classList.toggle('low', sec < 15);
    els.merchBoxes.textContent = T('merch.boxes', { n: merchShift.boxes });
    els.merchRestocked.textContent = T('merch.restocked', { n: merchShift.restocked });
    els.merchPay.textContent = '$' + merchShift.pay;
    els.merchTask.textContent = merchShift.boxes > 0 ? T('merch.task') : T('merch.noBoxes');
  }
  function finishMerch(cancel) {
    if (!merchShift) return;
    const restocked = merchShift.restocked;
    const pay = merchShift.pay + (restocked ? 50 : 0);
    merchShift = null;
    els.merchHud.hidden = true;
    attachStoreStock();
    if (pay) earn(pay, T('job.stock'));
    toast(T('merch.done', { n: restocked, p: pay }), 'ok', '📦');
    updateHUD(); save(); updateHint();
  }
  function updateMerch(dt) {
    if (!merchShift) return;
    if (state.loc !== 'store') { finishMerch(true); return; }
    merchShift.time -= dt;
    updateMerchHud();
    if (merchShift.time <= 0) { finishMerch(true); return; }
    const back = 15;
    let tx = player.x, ty = player.y;
    if (player.dir === 'left') tx += back;
    else if (player.dir === 'right') tx -= back;
    else if (player.dir === 'up') ty += back;
    else ty -= back;
    const k = Math.min(1, dt * 9);
    merchShift.cart.x += (tx - merchShift.cart.x) * k;
    merchShift.cart.y += (ty - merchShift.cart.y) * k;
  }
  function restockShelf(p) {
    if (!merchShift || !p) return;
    if (merchShift.boxes <= 0) { toast(T('merch.noBoxes'), '', '📦'); return; }
    const stock = shelfStock(p);
    if (stock >= 8) { toast(T('merch.fullShelf'), '', '📦'); return; }
    setShelfStock(p.cat, stock + 1);
    merchShift.boxes--;
    merchShift.restocked++;
    merchShift.pay += 15;
    if (stock + 1 >= 8) merchShift.pay += 20;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('scan');
    updateMerchHud();
    save();
    if (merchShift.boxes <= 0) finishMerch(false);
  }

  function startStoreShift(mode, introDone) {
    if (!window.GAME_STORE) {
      if (window.GAME_LAZY) window.GAME_LAZY.ensure('store').then(ok => { if (ok) startStoreShift(mode, introDone); });
      return;
    }
    if (state.loc !== 'store') { toast(T('store.needStore'), '', '!'); return; }
    if (mode === 'merch') {
      if (merchShift) { toast(T('merch.already'), '', '📦'); return; }
      initStoreStock();
      const missing = SHELF_CATS.reduce((n, c) => n + Math.max(0, 8 - state.storeStock[c]), 0);
      if (missing <= 0) { toast(T('store.noMissing'), '', '📦'); return; }
      if (state.energy < 15) { toast(T('toast.needEnergy'), '', '⚡'); return; }
      if (!introDone) {
        runJobIntro('stock', () => startStoreShift('merch', true), { title: T('store.merch'), sub: T('activity.merchText') });
        return;
      }
      if (overlay) hideSheets();
      useEnergy(15);
      addTime(70);
      startMerchShift();
      return;
    }
    if (merchShift) { toast(T('merch.already'), '', '📦'); return; }
    if (state.energy < 20) { toast(T('toast.needEnergy'), '', '⚡'); return; }
    if (!introDone) {
      runJobIntro('cashier', () => startStoreShift('cashier', true), { title: T('store.cashier'), sub: T('activity.cashierText') });
      return;
    }
    if (overlay) hideSheets();
    useEnergy(20);
    addTime(90);
    overlay = 'store';
    els.body.classList.add('modal-open');
    window.GAME_STORE.open({
      mode: 'cashier',
      stock: state.storeStock,
      onDone: (res) => {
        overlay = null;
        els.body.classList.remove('modal-open');
        jobPay(res.pay, T('job.cashier'), 2);
        updateHUD(); save(); updateHint();
      },
      onExit: () => {
        overlay = null;
        els.body.classList.remove('modal-open');
        toast(T('store.aborted'), '', '!');
        updateHint();
      }
    });
  }

  function startBakeryShift() {
    if (state.loc !== 'bakery') { toast(T('bakery.needBakery'), '', '!'); return; }
    if (state.energy < 20) { toast(T('toast.needEnergy'), '', '⚡'); return; }
    if (overlay) hideSheets();
    useEnergy(20);
    addTime(110);
    runJobIntro('bakery', () => {
      overlay = 'bakery';
      els.body.classList.add('modal-open');
      window.GAME_BAKERY.open({
        onDone: (res) => {
          overlay = null;
          els.body.classList.remove('modal-open');
          state.bakeryHired = true;
          jobPay(res.pay, T('job.bakery'), 2);
          toast(T('bakery.hired'), 'ok', '✦');
          updateHUD(); save(); updateHint();
        },
        onExit: () => {
          overlay = null;
          els.body.classList.remove('modal-open');
          toast(T('bakery.aborted'), '', '!');
          updateHint();
        }
      });
    }, { title: T('activity.confectioner'), sub: T('activity.bakeryText') });
  }

  function startMineShift() {
    if (pregnancyLocked()) return;
    if (state.energy < 35) { toast(T('toast.needEnergy'), '', '⚡'); return; }
    if (overlay) hideSheets();
    useEnergy(35);
    addTime(120);
    runJobIntro('mine', () => {
      overlay = 'mine';
      els.body.classList.add('modal-open');
      window.GAME_MINE.open({
        onDone: (res) => {
          overlay = null;
          els.body.classList.remove('modal-open');
          const iron = res.ores.filter(o => o.id === 'iron' || o.id === 'copper').length;
          if (iron) state.scrap += iron;
          if (res.pay) jobPay(res.pay, T('job.mine'), Math.min(3, iron));
          else { jobPenalty(); toast(T('mine.nothing'), '', '⛏'); }
          updateHUD(); save(); updateHint();
        },
        onExit: () => {
          overlay = null;
          els.body.classList.remove('modal-open');
          toast(T('mine.aborted'), '', '⛏');
          updateHint();
        }
      });
    }, { title: T('hub.mine'), sub: T('hub.mineDesc') });
  }

  function startSleepCinematic(kind, apply) {
    if (sleeping) return;
    sleeping = true;
    hideSheets();
    const finish = () => {
      sleeping = false;
      if (typeof apply === 'function') apply();
      updateHUD(); save(); updateHint();
    };
    if (window.GAME_SLEEP) {
      window.GAME_SLEEP.play({ mode: kind, onDone: finish });
    } else {
      finish();
    }
  }

  function cityEventId() {
    const list = ['wallet', 'music', 'fight', 'photo'];
    return list[(state.day * 7 + (Number(state.storyStep) || 0)) % list.length];
  }
  function openActivity(kind, prop) {
    const buttons = [];
    let eyebrow = T('activity.' + kind), title = T('activity.' + kind), text = T('activity.' + kind + 'Text') || '', foot = '';
    const add = (label, fn, disabled, hint) => buttons.push({ label, fn, disabled, hint });
    if (kind === 'shower') {
      eyebrow = T('activity.shower'); title = T('activity.shower');
      text = T('activity.showerText');
      add(T('activity.wash'), () => {
        addTime(30);
        state.energy = clamp(state.energy + 15, 0, 100);
        state.health = clamp(state.health + 5, 0, 100);
        state.romance = clamp((state.romance || 0) + 1, 0, 100);
        toast(T('activity.washText'), 'ok', '🚿');
        updateHUD(); save(); hideSheets();
      }, state.energy > 98, T('hub.fullEnergy'));
      add(T('activity.showerRelax'), () => {
        addTime(20);
        state.energy = clamp(state.energy + 8, 0, 100);
        toast(T('activity.showerRelaxText'), 'ok', '💧');
        updateHUD(); save(); hideSheets();
      });
    } else if (kind === 'kitchen') {
      text = T('activity.kitchenText');      add(T('activity.cook'), () => { addTime(30); state.hunger = clamp(state.hunger + 30, 0, 100); state.energy = clamp(state.energy + 5, 0, 100); updateHUD(); save(); toast(T('toast.eat'), 'ok', '✚'); hideSheets(); });
      add(T('activity.eat'), () => { addTime(15); state.hunger = clamp(state.hunger + 35, 0, 100); updateHUD(); save(); toast(T('toast.eat'), 'ok', '✚'); hideSheets(); });
    } else if (kind === 'dining') {
      text = T('activity.diningText');
      add(T('activity.eat'), () => { addTime(25); state.hunger = clamp(state.hunger + 40, 0, 100); state.energy = clamp(state.energy + 6, 0, 100); updateHUD(); save(); toast(T('toast.eat'), 'ok', '✚'); hideSheets(); });
      add(T('activity.dinnerDate'), () => {
        addTime(45);
        state.hunger = clamp(state.hunger + 25, 0, 100);
        state.energy = clamp(state.energy + 8, 0, 100);
        state.romance = clamp((state.romance || 0) + 10, 0, 100);
        reduceCorruption(5);
        updateHUD(); save();
        toast(T('activity.dinnerDateText'), 'ok', '❤');
        hideSheets();
      }, state.robertLeft, state.robertLeft ? T('phone.robertGone') : '');
    } else if (kind === 'bath') {
      text = T('activity.bathText');
      add(T('activity.bathSoak'), () => { addTime(40); state.energy = clamp(state.energy + 18, 0, 100); state.health = clamp(state.health + 8, 0, 100); state.romance = clamp((state.romance || 0) + 2, 0, 100); updateHUD(); save(); toast(T('activity.bathSoakText'), 'ok', '🛁'); hideSheets(); }, state.energy > 96, T('hub.fullEnergy'));
      add(T('activity.bathWash'), () => { addTime(25); state.energy = clamp(state.energy + 10, 0, 100); state.health = clamp(state.health + 5, 0, 100); updateHUD(); save(); toast(T('activity.bathWashText'), 'ok', '💧'); hideSheets(); });
    } else if (kind === 'toilet') {
      text = T('activity.toiletText');
      add(T('activity.useToilet'), () => { addTime(8); state.health = clamp(state.health + 2, 0, 100); state.energy = clamp(state.energy + 2, 0, 100); updateHUD(); save(); toast(T('activity.useToiletText'), 'ok', '🚽'); hideSheets(); });
    } else if (kind === 'sink') {
      text = T('activity.sinkText');
      add(T('activity.washUp'), () => { addTime(12); state.health = clamp(state.health + 4, 0, 100); state.energy = clamp(state.energy + 3, 0, 100); updateHUD(); save(); toast(T('activity.washUpText'), 'ok', '💧'); hideSheets(); });
      add(T('activity.brushTeeth'), () => { addTime(8); state.health = clamp(state.health + 2, 0, 100); updateHUD(); save(); toast(T('activity.brushTeethText'), 'ok', '🪥'); hideSheets(); });
    } else if (kind === 'bookshelf') {
      text = T('activity.bookshelfText');
      add(T('activity.read'), () => { addTime(30); state.energy = clamp(state.energy + 8, 0, 100); updateHUD(); save(); toast(T('activity.readText'), 'ok', '📖'); hideSheets(); });
      add(T('activity.magazine'), () => { addTime(15); state.energy = clamp(state.energy + 3, 0, 100); updateHUD(); save(); toast(T('activity.magazineText'), 'ok', '📰'); hideSheets(); });
    } else if (kind === 'record') {
      text = T('activity.recordText');
      add(T('activity.listen'), () => { addTime(20); state.energy = clamp(state.energy + 8, 0, 100); state.romance = clamp((state.romance || 0) + 5, 0, 100); updateHUD(); save(); toast(T('activity.listenText'), 'ok', '🎵'); hideSheets(); });
      add(T('activity.dance'), () => {
        if (!useEnergy(5)) return;
        addTime(20);
        state.romance = clamp((state.romance || 0) + 8, 0, 100);
        updateHUD(); save(); toast(T('activity.danceText'), 'ok', '💃'); hideSheets();
      }, state.energy < 5, T('toast.needEnergy'));
    } else if (kind === 'nightstand') {
      text = T('activity.nightstandText');
      add(T('activity.nightstandWater'), () => { addTime(10); state.health = clamp(state.health + 3, 0, 100); updateHUD(); save(); toast(T('activity.nightstandWaterText'), 'ok', '💧'); hideSheets(); });
      add(T('activity.nightstandDiary'), () => { addTime(20); state.energy = clamp(state.energy + 5, 0, 100); state.romance = clamp((state.romance || 0) + 3, 0, 100); updateHUD(); save(); toast(T('activity.nightstandDiaryText'), 'ok', '📔'); hideSheets(); });
    } else if (kind === 'plant') {
      text = T('activity.plantText');
      add(T('activity.waterPlant'), () => { addTime(10); state.romance = clamp((state.romance || 0) + 2, 0, 100); updateHUD(); save(); toast(T('activity.waterPlantText'), 'ok', '🌿'); hideSheets(); });
    } else if (kind === 'vacuum') {
      text = T('activity.vacuumText');
      add(T('activity.clean'), () => { addTime(30); state.energy = clamp(state.energy + 4, 0, 100); updateHUD(); save(); toast(T('activity.cleanText'), 'ok', '🤖'); hideSheets(); });
    } else if (kind === 'window') {
      text = T('activity.windowText');
      add(T('activity.lookCity'), () => { addTime(15); state.energy = clamp(state.energy + 5, 0, 100); state.romance = clamp((state.romance || 0) + 2, 0, 100); updateHUD(); save(); toast(T('activity.lookCityText'), 'ok', '🌃'); hideSheets(); });
    } else if (kind === 'lamp') {
      text = T('activity.lampText');
      add(T('activity.lampToggle'), () => { addTime(5); toast(T('activity.lampToggleText'), 'ok', '💡'); hideSheets(); });
    } else if (kind === 'painting') {
      text = T('activity.paintingText');
      add(T('activity.admire'), () => { addTime(10); state.energy = clamp(state.energy + 3, 0, 100); state.romance = clamp((state.romance || 0) + 2, 0, 100); updateHUD(); save(); toast(T('activity.admireText'), 'ok', '🖼'); hideSheets(); });
    } else if (kind === 'bed') {
      text = T('activity.bedText');
      add(T('activity.sleep'), () => {
        startSleepCinematic('sleep', () => {
          state.day++; state.time = 8 * 60; state.energy = 100;
          state.hunger = clamp(state.hunger - 20, 0, 100);
          state.health = clamp(state.health + 5, 0, 100);
          toast(T('toast.sleep'), 'ok', '☾');
          if (mode === 'play') toast(T('toast.days', { n: state.day }), '', '☀');
        });
      });
      add(T('activity.rest'), () => {
        startSleepCinematic('rest', () => {
          addTime(60);
          state.energy = clamp(state.energy + 10, 0, 100);
          toast(T('toast.energy', { n: Math.round(state.energy) }), 'ok', '☾');
        });
      });
      if (state.loc === 'apartment' && !state.robertLeft) {
        add(T('date.night'), () => {
          if (state.nightDay === state.day) return;
          state.nightDay = state.day;
          startSleepCinematic('sleep', () => {
            state.day++; state.time = 8 * 60; state.energy = 100;
            state.hunger = clamp(state.hunger - 20, 0, 100);
            state.health = clamp(state.health + 5, 0, 100);
            state.romance = clamp((state.romance || 0) + 12, 0, 100);
            reduceCorruption(15);
            if (!state.pregnant && !state.baby && state.romance >= 30 && Math.random() < 0.4) {
              state.pregnant = true;
              state.pregnantDay = state.day;
              state.pregnancyKnown = false;
            }
            toast(T('date.nightText'), 'ok', '❤');
          });
        }, state.nightDay === state.day, T('date.nightDone'));
      }
    } else if (kind === 'tv') {
      text = T('activity.tvText');
      add(T('activity.play'), () => { hideSheets(); startConsoleScene(false); });
      add(T('activity.coop'), () => { hideSheets(); startConsoleScene(true); }, state.robertLeft || !state.coopUnlocked, state.robertLeft ? T('phone.robertGone') : T('activity.coopLocked'));
    } else if (kind === 'gym') {
      const canBat = state.melee === 'bat';
      if (!canBat && state.arenaWeapon === 'bat') state.arenaWeapon = 'fists';
      text = T('activity.gymText') + ' · ' + T('gym.record', { n: state.arenaBest || 0 });
      if (state.arenaTop && state.arenaTop.length) {
        text += ' · ' + T('gym.top', { list: state.arenaTop.map(x => x.n + '/5').join(', ') });
      }
      add(T('gym.weapon', { name: state.arenaWeapon === 'bat' ? T('gym.batName') : T('gym.fists') }), () => {
        state.arenaWeapon = state.arenaWeapon === 'bat' ? 'fists' : 'bat';
        save(); renderActivity('gym');
      }, !canBat, T('gym.needBat'));
      add(T('activity.workout'), () => {
        if (!useEnergy(20)) return;
        addTime(60); state.health = clamp(state.health + 5, 0, 100); updateHUD(); save(); toast(T('toast.health', { n: Math.round(state.health) }), 'ok', '✚'); renderActivity(kind);
      }, state.energy < 20, T('toast.needEnergy'));
      add(T('gym.arena'), () => {
        if (!window.GAME_RING) return;
        if (!useEnergy(10)) return;
        hideSheets();
        overlay = 'ring';
        els.body.classList.add('modal-open');
        window.GAME_RING.open(res => {
          overlay = null;
          els.body.classList.remove('modal-open');
          updateHint();
          if (res && res.win) {
            const won = Math.max(1, res.wins || 1);
            const pay = 100 + won * 50;
            earn(pay, T('gym.arena'));
            if (!state.melee) {
              state.melee = 'bat';
              state.arenaWeapon = 'bat';
              applyOutfit();
              toast(T('gym.bat'), 'ok', '🏏');
            }
            toast(T('gym.arenaWin', { n: won, pay }), 'ok', '🥊');
          } else {
            state.health = Math.max(10, state.health - 10);
            toast(T('gym.arenaLose'), '', '!');
          }
          updateHUD(); save();
        }, {
          rounds: 3,
          power: state.arenaWeapon === 'bat' ? 2 : 0,
          stage: state.day % 3,
          arenaName: T('gym.arenaName' + (state.day % 3)),
          labels: { kicker: T('gym.arenaKicker'), title: T('gym.arenaTitle') },
          looks: {
            alice: Object.assign({}, PLAYER_LOOK),
            enemy: { skin: '#c98f5e', hair: '#241a18', build: 'stocky', coat: '#2a3442', pants: '#1e2530', hatType: 'none', noStar: true }
          }
        });
      }, state.pregnancyKnown || state.energy < 10, state.pregnancyKnown ? T('preg.easyOnly') : T('toast.needEnergy'));
      add(T('gym.waves'), () => {
        if (!window.GAME_RING) return;
        if (!useEnergy(14)) return;
        const bossKind = state.day % 3;
        const bossName = bossKind === 0 ? T('gym.bossShadow') : bossKind === 1 ? T('gym.bossButcher') : T('gym.bossChampion');
        const bossLook = bossKind === 0
          ? { skin: '#b0a8c8', hair: '#12101a', hairStyle: 'long', build: 'slim', coat: '#1a1826', scarf: '#3a2a5a', pants: '#14121e', hatType: 'hood', hat: '#1a1826', glasses: 'dark', noStar: true }
          : bossKind === 1
            ? { skin: '#8a5a3a', hair: '#1a1210', hairStyle: 'mohawk', build: 'hulk', coat: '#7a1f2a', scarf: '#3a0f14', pants: '#1e1418', hatType: 'none', sleeveless: true, tattoo: 'spider', scar: 'brow', noStar: true }
            : { skin: '#c98f5e', hair: '#241a18', hairStyle: 'buzz', build: 'stocky', coat: '#c9a24a', scarf: '#8a6a2a', pants: '#2f3d4d', hatType: 'none', sleeveless: true, noStar: true };
        hideSheets();
        overlay = 'ring';
        els.body.classList.add('modal-open');
        window.GAME_RING.open(res => {
          overlay = null;
          els.body.classList.remove('modal-open');
          updateHint();
          if (res && res.win) {
            const won = Math.max(1, res.wins || 1);
            const pay = 120 + won * 70 + (res.boss ? 150 : 0);
            earn(pay, T('gym.waves'));
            if (!state.melee) {
              state.melee = 'bat';
              state.arenaWeapon = 'bat';
              applyOutfit();
              toast(T('gym.bat'), 'ok', '🏏');
            }
            if (won > (state.arenaBest || 0)) {
              state.arenaBest = won;
              toast(T('gym.newRecord', { n: won }), 'ok', '🏆');
            }
            state.arenaTop = [{ n: won, day: state.day }].concat(state.arenaTop || [])
              .sort((a, b) => b.n - a.n).slice(0, 3);
            toast(res.boss ? T('gym.bossWin', { pay }) : T('gym.wavesWin', { n: won, pay }), 'ok', res.boss ? '👑' : '🥊');
          } else {
            state.health = Math.max(10, state.health - 14);
            toast(T('gym.wavesLose'), '', '!');
          }
          updateHUD(); save();
        }, {
          rounds: 5,
          boss: true,
          bossName,
          power: state.arenaWeapon === 'bat' ? 2 : 0,
          labels: { kicker: T('gym.wavesKicker'), title: T('gym.wavesTitle') },
          looks: {
            alice: Object.assign({}, PLAYER_LOOK),
            enemy: { skin: '#c98f5e', hair: '#241a18', build: 'hulk', coat: '#2a3442', pants: '#1e2530', hatType: 'none', noStar: true },
            boss: bossLook
          }
        });
      }, state.pregnancyKnown || state.energy < 14, state.pregnancyKnown ? T('preg.easyOnly') : T('toast.needEnergy'));
    } else if (kind === 'salon') {
      text = T('activity.salonText');
      if (state.salon === 'hired') add(T('activity.salonWork'), () => { hideSheets(); startMakeup('shift'); });
      else add(T('activity.salonTrial'), () => { hideSheets(); startMakeup('trial'); });
    } else if (kind === 'cafe') {
      text = T('activity.cafeText');
      add(T('activity.coffee'), () => { if (!spend(70)) return; state.energy = clamp(state.energy + 25, 0, 100); addTime(15); updateHUD(); toast(T('toast.coffee'), 'ok', '☕'); renderActivity(kind); }, state.money < 70, T('toast.noMoney'));
      add(T('activity.cafeShift'), () => { hideSheets(); startSideJob({ mode: 'timing', intro: 'bar', title: T('activity.cafeShift'), text: T('activity.cafeText'), rounds: 3, payPerHit: 140, energy: 20, time: 90, label: T('job.bar'), onDone: null }); }, state.energy < 20, T('toast.needEnergy'));
    } else if (kind === 'stage') {
      text = T('activity.stageText');
      add(T('activity.busk'), () => { hideSheets(); startSideJob({ mode: 'timing', title: T('activity.busk'), text: T('activity.stageText'), rounds: 3, payPerHit: 110, energy: 10, time: 60, label: T('job.busk') }); }, state.energy < 10, T('toast.needEnergy'));
    } else if (kind === 'workbench') {
      text = T('activity.workbenchText');
      add(T('activity.craft'), () => {
        if (state.scrap < 3) { toast(T('toast.noScrap'), '', '⚒'); return; }
        state.scrap -= 3; state.gun = 'handmade'; state.ammo.pistol = Math.max(state.ammo.pistol || 0, 6); state.weapon = 'pistol'; state.skill++; updateHUD(); save(); toast(T('toast.craft'), 'ok', '⚒'); renderActivity(kind);
      }, state.scrap < 3, T('activity.craftNeed'));
    } else if (kind === 'sofa') {
      text = T('activity.sofaText');
      add(T('activity.hug'), () => { addTime(15); state.energy = clamp(state.energy + 5, 0, 100); updateHUD(); save(); toast(T('activity.hugText'), 'ok', '♥'); hideSheets(); });
      const co = window.GAME_WORLDCOOP;
      if (co && co.active && co.peer && co.peer.loc === 'apartment' && Math.hypot(co.peer.x - player.x, co.peer.y - player.y) < 180) {
        add(T('activity.together'), () => {
          addTime(30);
          state.romance = clamp((state.romance || 0) + 8, 0, 100);
          state.energy = clamp(state.energy + 5, 0, 100);
          updateHUD(); save();
          co.emote('hug');
          toast(T('activity.togetherText', { name: co.peer.name || 'Robert' }), 'ok', '❤');
          hideSheets();
        });
        const scenes = [
          ['tea', 20, 6, 6, 5, '☕'],
          ['dinner', 35, 18, 4, 7, '🍲'],
          ['movie', 50, -4, 12, 9, '🎬'],
          ['clean', 30, -6, -6, 4, '🧹']
        ];
        scenes.forEach(([id, mins, hunger, energy, rom, icon]) => {
          add(T('activity.scene_' + id), () => {
            addTime(mins);
            state.hunger = clamp(state.hunger + hunger, 0, 100);
            state.energy = clamp(state.energy + energy, 0, 100);
            state.romance = clamp((state.romance || 0) + rom, 0, 100);
            if (state.childMood != null) state.childMood = clamp(state.childMood + 3, 0, 100);
            co.emote(id === 'clean' ? 'clap' : 'hug');
            toast(T('activity.sceneText_' + id, { name: co.peer.name || 'Robert' }), 'ok', icon);
            updateHUD(); save();
            hideSheets();
          });
        });
      }
      if (!state.married && (state.romance || 0) >= 100 && !state.robertLeft) {
        add(T('activity.wedding'), startWedding, state.money < 1000, T('bank.noMoney'));
      }
    } else if (kind === 'mirror') {
      text = T('activity.mirrorText');
      add(T('activity.practice'), () => { if (!useEnergy(10)) return; state.skill++; addTime(30); updateHUD(); save(); toast(T('toast.master', { n: state.skill }), 'ok', '✦'); renderActivity(kind); }, state.energy < 10, T('toast.needEnergy'));
      add(T('outfit.cream'), () => setOutfit(0), state.outfit === 0, state.outfit === 0 ? T('outfit.current') : '');
      add(T('outfit.blue'), () => setOutfit(1), state.outfit === 1, state.outfit === 1 ? T('outfit.current') : '');
      add(T('outfit.night'), () => setOutfit(2), state.outfit === 2, state.outfit === 2 ? T('outfit.current') : '');
      OUTFITS.forEach((o, i) => {
        if (i < 3 || !state.clothes.includes(i)) return;
        add(T('outfit.' + OUTFIT_KEYS[i]), () => setOutfit(i), state.outfit === i, state.outfit === i ? T('outfit.current') : '');
      });
      add(T('shop.open'), () => openActivity('boutique'));
    } else if (kind === 'boutique') {
      eyebrow = T('shop.title'); title = T('shop.title');
      text = T('shop.text') + ' · ' + T('shop.wallet', { n: fmtMoney(state.money) });
      OUTFITS.forEach((o, i) => {
        const owned = state.clothes.includes(i);
        add(T('outfit.' + OUTFIT_KEYS[i]) + (owned ? '' : ' — $' + o.price), () => buyOutfit(i), state.outfit === i || (!owned && state.money < o.price), state.outfit === i ? T('outfit.current') : owned ? '' : T('shop.buy'));
      });
      HAIR_STYLES.forEach((h, i) => {
        const owned = state.clothes.indexOf('hair_' + h) >= 0;
        add(T('hair.' + h) + (owned ? '' : ' — $' + HAIR_PRICES[i]), () => buyHair(i), state.hairStyle === h || (!owned && state.money < HAIR_PRICES[i]), state.hairStyle === h ? T('outfit.current') : owned ? '' : T('shop.buy'));
      });
    } else if (kind === 'souvenirStall') {
      eyebrow = T('souvenir.kicker'); title = T('souvenir.stall');
      text = T('souvenir.stallText');
      const missing = SOUVENIRS.filter(id => (state.souvenirs || []).indexOf(id) === -1);
      if (!missing.length) text += ' · ' + T('souvenir.all');
      add(T('souvenir.buy', { n: 40 }), () => {
        if (!spend(40)) return;
        const id = missing[0];
        state.souvenirs.push(id);
        toast(T('souvenir.bought', { name: T('souvenir.' + id) }), 'ok', '🎁');
        updateHUD(); save(); renderActivity('souvenirStall');
      }, !missing.length || state.money < 40, !missing.length ? T('souvenir.all') : T('bank.noMoney'));
    } else if (kind === 'streetEvent') {
      const ev = prop && prop.event;
      if (!ev) { hideSheets(); return; }
      eyebrow = T('event.streetKicker'); title = T('event.choiceTitle');
      text = T('event.' + ev.id + '.text');
      ev.choices.forEach(ch => add(T(ch.key), () => { hideSheets(); ch.fn(); updateHUD(); save(); }));
    } else if (kind === 'coopRobberySetup') {
      const rk = prop && prop.robberyKind === 'bank' ? 'bank' : 'store';
      eyebrow = T('coop.roleTitle'); title = T('coop.roleTitle');
      text = T('coop.roleText');
      add(T('coop.roleLookout'), () => { hideSheets(); startRobbery(rk, true, 'lookout'); });
      add(T('coop.roleDriver'), () => { hideSheets(); startRobbery(rk, true, 'driver'); });
      add(T('coop.roleHacker'), () => { hideSheets(); startRobbery(rk, true, 'hacker'); });
    } else if (kind === 'cashier') {
      const closed = (state.storeClosedUntil || 0) > state.day;
      eyebrow = T('activity.cashier'); title = T('activity.cashier');
      text = T('activity.cashierText') + (closed ? ' · ' + T('robbery.closedStore') : '');
      add(T('activity.startShift'), () => { hideSheets(); startStoreShift('cashier'); }, closed || state.energy < 20, closed ? T('robbery.closedStore') : T('hub.jobEnergy', { n: 20 }));
      add(T('robbery.store'), () => { hideSheets(); startRobbery('store'); }, closed || !hasPistol(), closed ? T('robbery.closedStore') : T('robbery.needGun'));
      if (coopPartnerNear()) {
        add(T('coop.robberyStore'), () => { hideSheets(); openActivity('coopRobberySetup', { robberyKind: 'store' }); }, closed || !hasPistol(), closed ? T('robbery.closedStore') : T('robbery.needGun'));
      }
    } else if (kind === 'merch') {
      eyebrow = T('activity.merch'); title = T('activity.merch');
      text = T('activity.merchText');
      add(T('activity.startShift'), () => { hideSheets(); startStoreShift('merch'); }, state.energy < 15, T('hub.jobEnergy', { n: 15 }));
    } else if (kind === 'mine') {
      eyebrow = T('hub.mine'); title = T('hub.mine');
      text = T('activity.mineText');
      add(T('activity.startShift'), () => { hideSheets(); startMineShift(); }, state.energy < 35, T('hub.jobEnergy', { n: 35 }));
    } else if (kind === 'bakery') {
      eyebrow = T('activity.bakery'); title = T('activity.confectioner');
      text = T('activity.bakeryText');
      add(T('activity.confectioner'), () => { hideSheets(); startBakeryShift(); }, state.energy < 20, T('hub.jobEnergy', { n: 20 }));
    } else if (kind === 'post') {
      eyebrow = T('post.title'); title = T('post.title');
      text = T('post.intro');
      add(T('post.start'), () => startPostGame(), state.energy < 20, T('post.tooLow'));
    } else if (kind === 'postActive') {
      eyebrow = T('post.title'); title = T('post.title');
      if (!postShift) {
        text = T('post.intro');
        add(T('post.start'), () => startPostShift(), state.energy < 20, T('post.tooLow'));
      } else {
        const s = postShift;
        const stepText = s.step === 'pack' ? T('post.packText') : s.step === 'scan' ? T('post.scanText', { code: s.code }) : s.step === 'stamp' ? T('post.stampText') : T('post.handText');
        text = T('post.parcel', { n: s.parcel + 1, m: s.total }) + ' · ' + stepText;
        if (s.step === 'pack') {
          add(T('post.pack'), () => {
            s.code = String(1000 + Math.floor(Math.random() * 9000));
            s.input = '';
            s.step = 'scan';
            AUDIO.sfx('open');
            renderActivity('postActive');
          });
        } else if (s.step === 'scan') {
          text += ' · ' + T('post.scanInput', { input: (s.input + '____').slice(0, 4).split('').join(' ') });
          for (let d = 0; d <= 9; d++) {
            add(String(d), () => {
              if (s.step !== 'scan') return;
              s.input += String(d);
              if (s.input.length < 4) { renderActivity('postActive'); return; }
              if (s.input === s.code) {
                s.step = 'stamp'; AUDIO.sfx('scan');
              } else {
                s.input = ''; AUDIO.sfx('err'); toast(T('post.wrong'), '', '!');
              }
              renderActivity('postActive');
            });
          }
        } else if (s.step === 'stamp') {
          add(T('post.stamp'), () => {
            s.step = 'hand';
            AUDIO.sfx('stamp');
            renderActivity('postActive');
          });
        } else {
          add(T('post.hand'), () => {
            earn(80, T('job.post'));
            s.parcel++;
            if (s.parcel >= s.total) {
              earn(60, T('job.post'));
              toast(T('post.done', { n: 80 * s.total + 60 }), 'ok', '✉');
              postShift = null;
              hideSheets();
            } else {
              s.step = 'pack'; s.code = ''; s.input = '';
              renderActivity('postActive');
            }
            updateHUD(); save();
          });
        }
      }
    } else if (kind === 'prisonSleep') {
      eyebrow = T('prison.days', { n: state.prisonDays }); title = T('prison.days', { n: state.prisonDays });
      text = T('prison.days', { n: state.prisonDays });
      add(T('prison.sleep'), () => {
        state.day++; state.time = 8 * 60; state.energy = 100;
        state.hunger = Math.max(25, state.hunger); state.health = Math.max(40, state.health);
        state.prisonDays = Math.max(0, (state.prisonDays || 0) - 1);
        save();
        if (state.prisonDays <= 0) { hideSheets(); releasePrison(); }
        else { toast(T('prison.days', { n: state.prisonDays }), 'ok', '☀'); renderActivity('prisonSleep'); }
      });
    } else if (kind === 'prisonKitchen') {
      eyebrow = T('prison.kitchen'); title = T('prison.kitchen');
      text = T('prison.kitchenText');
      add(T('prison.cook'), () => {
        hideSheets();
        startSideJob({
          mode: 'timing', intro: false, title: T('prison.kitchen'), text: T('prison.kitchenText'),
          rounds: 3, payPerHit: 60, energy: 10, time: 60, label: T('prison.kitchen'),
          onDone: () => { state.prisonTool = true; toast(T('prison.tool'), 'ok', '🔪'); save(); }
        });
      }, state.energy < 10, T('toast.needEnergy'));
      add(T('prison.laundry'), () => {
        hideSheets();
        startSideJob({
          mode: 'timing', intro: false, title: T('prison.laundry'), text: T('prison.laundryText'),
          rounds: 3, payPerHit: 80, energy: 12, time: 90, label: T('prison.laundry'),
          onDone: (res) => {
            if (res && res.hits > 0) state.prisonDays = Math.max(1, (state.prisonDays || 1) - 1);
            toast(T('prison.laundryDone'), 'ok', '🧺'); save();
          }
        });
      }, state.energy < 12, T('toast.needEnergy'));
    } else if (kind === 'prisonFight') {
      eyebrow = T('prison.gym'); title = T('prison.gym');
      text = T('prison.gymText');
      add(T('prison.fight'), () => { if (!useEnergy(15)) return; startRing(); }, state.energy < 15, T('toast.needEnergy'));
    } else if (kind === 'roachRace') {
      eyebrow = T('prison.roach'); title = T('prison.roach');
      text = T('prison.roachText');
      const names = [T('prison.roach1'), T('prison.roach2'), T('prison.roach3')];
      names.forEach((n, i) => add(n, () => startRoachRace(i), roachBusy || state.money < 50, roachBusy ? '' : T('bank.noMoney')));
    } else if (kind === 'prisonUniform') {
      eyebrow = T('prison.uniform'); title = T('prison.uniform');
      text = T('prison.escapeText');
      add(T('prison.getUniform'), () => {
        state.prisonUniform = true; state.prisonAlert = Math.min(100, (state.prisonAlert || 0) + 10);
        applyOutfit(); save(); toast(T('prison.uniformGot'), 'ok', '▣'); hideSheets();
      }, state.prisonUniform, T('prison.uniformGot'));
    } else if (kind === 'prisonKeys') {
      eyebrow = T('prison.keys'); title = T('prison.keys');
      text = T('prison.escapeText');
      add(T('prison.keys'), () => {
        if (state.prisonKeys) return;
        const ok = (state.lockpick || 0) > 0 || Math.random() < 0.45;
        if (ok) { state.prisonKeys = true; save(); toast(T('prison.keysGot'), 'ok', '🗝'); hideSheets(); }
        else {
          state.prisonAlert = Math.min(100, (state.prisonAlert || 0) + 20);
          state.health = Math.max(20, state.health - 8); save();
          toast(T('prison.escapeFail'), '', '!'); hideSheets();
        }
      }, state.prisonKeys, T('prison.keysGot'));
    } else if (kind === 'prisonTunnel') {
      eyebrow = T('prison.tunnel'); title = T('prison.tunnel');
      text = T('prison.tunnelText');
      const night = state.time >= 22 * 60 || state.time < 5 * 60;
      add(T('prison.dig'), () => escapePrison('tunnel'), !night || !state.prisonTool, !night ? T('prison.notNight') : T('prison.needTool'));
    } else if (kind === 'prisonEscapeMenu') {
      eyebrow = T('prison.escape'); title = T('prison.escape');
      text = T('prison.escapeText') + ' · ' + T('prison.alert', { n: Math.round(state.prisonAlert || 0) }) + ' · ' + T('prison.planStatus', { n: Math.round(state.escapePlan || 0) });
      const night = state.time >= 22 * 60 || state.time < 5 * 60;
      add(T('prison.plan'), () => {
        if (!useEnergy(10)) return;
        state.escapePlan = Math.min(100, (state.escapePlan || 0) + 20);
        addTime(120); updateHUD(); save();
        toast(T('prison.planDone', { n: state.escapePlan }), 'ok', '🗺');
        renderActivity('prisonEscapeMenu');
      }, (state.escapePlan || 0) >= 100 || state.energy < 10, (state.escapePlan || 0) >= 100 ? T('prison.planFull') : T('toast.needEnergy'));
      add(T('prison.tunnel'), () => escapePrison('tunnel'), !night || !state.prisonTool, !night ? T('prison.notNight') : T('prison.needTool'));
      add(T('prison.keys'), () => state.prisonKeys ? escapePrison('keys') : openActivity('prisonKeys'), false, state.prisonKeys ? '' : T('prison.keysGot'));
      add(T('prison.uniform'), () => state.prisonUniform ? escapePrison('uniform') : openActivity('prisonUniform'), false, state.prisonUniform ? '' : T('prison.uniformGot'));
      if (window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active) {
        add(T('prison.coopHelp'), () => {
          prisonSend({ action: 'start' });
          toast(T('prison.coopWait'), '', '🤝');
        }, (state.escapePlan || 0) >= 100, T('prison.planFull'));
      }
    } else if (kind === 'prisonRival') {
      eyebrow = T('prison.rival'); title = T('prison.rival');
      text = state.prisonRival === 'none' ? T('prison.rivalText') : state.prisonRival === 'killed' ? T('prison.killed') : T('prison.peaced');
      if (state.prisonRival === 'none') {
        add(T('prison.kill'), () => {
          if (!state.prisonTool) { toast(T('prison.noTool'), '', '!'); return; }
          state.prisonRival = 'killed'; state.prisonAlert = Math.min(100, (state.prisonAlert || 0) + 25);
          state.alignment = 'bad'; state.badPoints = Math.min(99, (state.badPoints || 0) + 2);
          earn(300, T('prison.rival')); toast(T('prison.killed'), 'ok', '☠'); hideSheets(); save();
        });
        add(T('prison.peace'), () => {
          state.prisonRival = 'peace'; earn(100, T('prison.rival'));
          toast(T('prison.peaced'), 'ok', '✦'); hideSheets(); save();
        });
      }
    } else if (kind === 'clubDance') {
      eyebrow = T('club.title'); title = T('club.dance');
      text = T('club.danceText') + ' · ' + T('club.corruption', { n: Math.round(state.corruption || 0) }) + ' · ' + T('club.showLevel', { n: clubStripLevel() });
      add(T('club.dance'), () => {
        if (!useEnergy(10)) return;
        state.drunk = clamp(state.drunk + 8, 0, 100);
        state.corruption = clamp((state.corruption || 0) + 2, 0, 100);
        save(); checkCorruption();
        toast(T('club.danced'), 'ok', '♪');
        hideSheets(); updateHUD();
      }, state.energy < 10, T('toast.needEnergy'));
      const co = window.GAME_WORLDCOOP;
      const partnerHere = co && co.active && co.peer && co.peer.loc === 'club' &&
        Math.hypot(co.peer.x - player.x, co.peer.y - player.y) < 160;
      if (partnerHere) {
        add(T('club.danceTogether'), () => {
          if (!useEnergy(8)) return;
          state.romance = clamp((state.romance || 0) + 10, 0, 100);
          state.drunk = clamp(state.drunk + 8, 0, 100);
          addTime(60); updateHUD(); save();
          co.emote('hug');
          toast(T('club.dancedTogether', { name: co.peer.name || 'Robert' }), 'ok', '❤');
          hideSheets();
        }, state.energy < 8, T('toast.needEnergy'));
      }
    } else if (kind === 'clubWork') {
      eyebrow = T('club.title'); title = T('club.work');
      text = T('club.workText') + ' · ' + T('club.corruption', { n: Math.round(state.corruption || 0) }) + ' · ' + T('club.tipsTotal', { n: Math.round(state.clubTipTotal || 0) }) + ' · ' + T('club.showLevel', { n: clubStripLevel() });
      add(T('club.workShift'), () => {
        hideSheets();
        startSideJob({
          mode: 'timing', intro: false, title: T('club.work'), text: T('club.workText'),
          rounds: 3, payPerHit: 180, energy: 20, time: 90, label: T('club.work'), hard: true,
          onDone: (out) => {
            const add = 12 + (out.hits || 0) * 5;
            state.corruption = clamp((state.corruption || 0) + add, 0, 100);
            state.drunk = clamp(state.drunk + 6, 0, 100);
            const tip = 60 + (out.hits || 0) * 25;
            state.clubTipTotal = clamp((state.clubTipTotal || 0) + tip, 0, 999999);
            spawnClubTips(14 * TILE + 8, 11 * TILE + 6, player.x, player.y, 10);
            spawnClubTips(17 * TILE + 8, 11 * TILE + 6, player.x, player.y, 6);
            save(); checkCorruption();
            earn(tip, T('club.tips'));
            addShowTips(Math.ceil(tip / 2));
            toast(T('club.workDone', { n: add }), 'ok', '★');
            toast(T('club.tipsGot', { n: tip }), 'ok', '$');
            updateHUD();
          }
        });
      }, state.energy < 20, T('toast.needEnergy'));
    } else if (kind === 'robertLetter') {
      eyebrow = T('letter.title'); title = T('letter.title');
      text = T('letter.text');
      add(T('letter.close'), () => {
        state.robertLetter = false;
        save(); hideSheets(); updateHUD();
      });
    } else if (kind === 'barMenu') {
      eyebrow = T('activity.barMenu'); title = T('activity.barMenu');
      text = T('activity.barMenuText') + ' · ' + T('bar.drunk', { n: Math.round(state.drunk) });
      add(T('bar.beer'), () => drink('bar.beer', 120, 25, 8, 5, 0), state.money < 120);
      add(T('bar.cocktail'), () => {
        drink('bar.cocktail', 180, 30, 12, 10, 0);
        state.corruption = clamp((state.corruption || 0) + 1, 0, 100);
        checkCorruption();
      }, state.money < 180);
      add(T('bar.kumys'), () => drink('bar.kumys', 150, 15, 0, 20, 0), state.money < 150);
      add(T('bar.vodka'), () => drink('bar.vodka', 220, 45, 0, 0, -5), state.money < 220);
      add(T('bar.tea'), () => drink('bar.tea', 70, -30, 10, 0, 0), state.money < 70);
    } else if (kind === 'barQuests') {
      eyebrow = T('activity.barQuests'); title = T('activity.barQuests');
      if (!state.barQuest) {
        text = T('bar.questIntro');
        for (const q of D.BAR_QUESTS) {
          add(barQuestName(q), () => acceptBarQuest(q));
        }
      } else {
        const q = barQuestInfo();
        text = q ? barQuestDesc(q) : '';
        if (state.barQuest.stage === 'return') {
          add(T('bar.claim'), () => {
            earn(q.reward, T('job.bar'));
            state.barQuest = null;
            toast(T('bar.questDone', { n: q.reward }), 'ok', '★');
            hideSheets(); updateHUD(); save();
          });
        } else {
          const t = q && q.targets[state.barQuest.index];
          add(T('bar.questCancel'), () => {
            state.barQuest = null; toast(T('bar.questCancelled'), '', '!');
            hideSheets(); save();
          });
          if (t) text += ' · ' + (I.lang === 'en' ? (t.labelEn || t.label) : t.label);
        }
      }
    } else if (kind === 'dealer') {
      eyebrow = T('gunDealer.kicker'); title = T('gunDealer.title'); text = T('gunDealer.text');
      const pPrice = state.weaponLicense ? 1200 : 1500;
      add(T('gunDealer.pistol', { n: pPrice }), () => {
        if (state.gun) { toast(T('gunDealer.owned'), '', '!'); return; }
        if (!spend(pPrice)) { toast(T('gunDealer.noMoney'), '', '!'); return; }
        state.gun = 'pistol';
        state.ammo.pistol = Math.max(state.ammo.pistol || 0, 12);
        state.weapon = 'pistol';
        toast(T('gunDealer.bought', { name: weaponLabel('pistol') }), 'ok', '🔫');
        updateHUD(); save(); renderActivity('dealer');
      }, state.gun || state.money < pPrice, state.gun ? T('gunDealer.owned') : T('gunDealer.noMoney'));
      add(T('gunDealer.ammo'), () => {
        if (!spend(80)) return;
        state.ammo.pistol = Math.min(99, (state.ammo.pistol || 0) + 12);
        if (!state.weapon) state.weapon = 'pistol';
        toast(T('gunDealer.ammoBought'), 'ok', '🔫');
        updateHUD(); save(); renderActivity('dealer');
      }, state.money < 80, T('gunDealer.noMoney'));
      add(T('gunDealer.smg', { n: 4500 }), () => {
        if (!spend(4500)) return;
        state.ammo.smg = Math.min(199, (state.ammo.smg || 0) + 30);
        state.weapon = 'smg';
        toast(T('gunDealer.bought', { name: weaponLabel('smg') }), 'ok', '🔫');
        updateHUD(); save(); renderActivity('dealer');
      }, state.money < 4500, T('gunDealer.noMoney'));
    } else if (kind === 'child') {
      const stage = childStage();
      const name = state.childName || '—';
      eyebrow = T('activity.child');
      title = stage === 'baby' ? T('child.cribTitle', { name }) : T('child.roomTitle', { name });
      text = T('child.status', { n: Math.round(state.childCare), stage: T('child.stage_' + stage), name });
      if (state.childSick) text += ' · ' + T('child.sickShort');
      if (state.childWithRobertUntil > state.day) text += ' · ' + T('child.withRobert');
      if (state.childVisitDay === state.day) text += ' · ' + T('child.visiting');
      if (state.childSick) {
        add(T('child.treat'), () => {
          if (!spend(150)) return;
          state.childSick = false;
          state.childCare = clamp(state.childCare + 20, 0, 100);
          addTime(90); updateHUD(); save();
          toast(T('child.treated', { name }), 'ok', '💊');
          renderActivity('child');
        }, state.money < 150, T('toast.noMoney'));
      }
      if (state.childVisitDay === state.day) {
        add(T('child.meet'), () => {
          state.childMood = clamp(state.childMood + 15, 0, 100);
          state.childCare = clamp(state.childCare + 10, 0, 100);
          state.romance = clamp((state.romance || 0) + 5, 0, 100);
          addTime(90); updateHUD(); save();
          toast(T('child.met', { name }), 'ok', '🤗');
          renderActivity('child');
        });
      }
      add(T('child.gift'), () => {
        if (!spend(120)) return;
        state.childMood = clamp(state.childMood + 15, 0, 100);
        state.childCare = clamp(state.childCare + 10, 0, 100);
        state.childGifts = (state.childGifts || 0) + 1;
        addTime(30); updateHUD(); save();
        toast(T('child.gifted', { name }), 'ok', '🎁');
        renderActivity('child');
      }, state.money < 120, T('toast.noMoney'));
      if (stage !== 'adult' && !state.robertLeft) {
        if (state.childWithRobertUntil > state.day) {
          add(T('child.withRobertButton'), () => {}, true, T('child.withRobertHint'));
        } else {
          add(T('child.leaveRobert'), () => {
            state.childWithRobertUntil = state.day + 2;
            addTime(30); updateHUD(); save();
            toast(T('child.leftWithRobert', { name }), 'ok', '👨‍👧');
            renderActivity('child');
          });
        }
      }
      const care = (n, time, label, okText) => add(label, () => {
        state.childCare = clamp(state.childCare + n, 0, 100);
        addTime(time); updateHUD(); save();
        toast(okText, 'ok', '❤'); renderActivity('child');
      });
      if (stage === 'baby') {
        add(T('child.feed'), () => {
          if (!spend(20)) return;
          state.childCare = clamp(state.childCare + 15, 0, 100);
          addTime(20); updateHUD(); save();
          toast(T('child.fed', { name }), 'ok', '🍼'); renderActivity('child');
        }, state.money < 20, T('toast.noMoney'));
        care(12, 10, T('child.change'), T('child.changed', { name }));
        add(T('child.walk'), () => {
          if (!useEnergy(6)) return;
          state.childCare = clamp(state.childCare + 20, 0, 100);
          addTime(30); updateHUD(); save();
          toast(T('child.walked', { name }), 'ok', '🌳'); renderActivity('child');
        }, state.energy < 6, T('toast.needEnergy'));
        care(8, 20, T('child.sleep'), T('child.slept', { name }));
      } else if (stage === 'teen') {
        care(12, 20, T('child.talk'), T('child.talked', { name }));
        add(T('child.school'), () => {
          state.childMood = clamp(state.childMood + 6, 0, 100);
          state.childCare = clamp(state.childCare + 5, 0, 100);
          addTime(120); updateHUD(); save();
          toast(T('child.schoolDone', { name }), 'ok', '🏫');
          renderActivity('child');
        });
        add(T('child.homework'), () => {
          if (!useEnergy(5)) return;
          state.childCare = clamp(state.childCare + 15, 0, 100);
          addTime(30); updateHUD(); save();
          toast(T('child.homeworkDone', { name }), 'ok', '📚'); renderActivity('child');
        }, state.energy < 5, T('toast.needEnergy'));
        add(T('child.walkTeen'), () => {
          if (!useEnergy(8)) return;
          state.childCare = clamp(state.childCare + 18, 0, 100);
          addTime(45); updateHUD(); save();
          toast(T('child.walkedTeen', { name }), 'ok', '🌳'); renderActivity('child');
        }, state.energy < 8, T('toast.needEnergy'));
      } else if (stage === 'adult') {
        care(10, 20, T('child.talk'), T('child.talked', { name }));
        if (!state.childChoice) {
          add(T('child.stay'), () => {
            state.childChoice = 'stay';
            state.childLetterDay = 0;
            toast(T('child.stayed', { name }), 'ok', '🏠');
            hideSheets(); save(); refreshApartment();
          });
          add(T('child.moscow'), () => {
            state.childChoice = 'moscow';
            state.childLetterDay = state.day;
            toast(T('child.left', { name }), 'ok', '🎓');
            hideSheets(); save(); refreshApartment();
          });
        } else {
          text += ' · ' + T(state.childChoice === 'stay' ? 'child.choiceStay' : 'child.choiceMoscow', { name });
        }
      }
    } else if (kind === 'sms') {
      const msgs = (state.sms || []).slice().reverse();
      eyebrow = T('sms.title'); title = T('sms.title');
      text = msgs.length
        ? msgs.map(m => (m.k === 'robert.smsNag' ? '❤ ' : '') + T(m.k)).join('\n\n')
        : T('sms.empty');
      if (unreadSms() > 0) {
        state.sms.forEach(m => { m.read = true; });
        updateSmsBadge(); save();
      }
      if (msgs.length) {
        add(T('sms.reply'), () => {
          toast(T('sms.replyToast'), 'ok', '❤');
          AUDIO.sfx('message');
          hideSheets();
        });
        add(T('sms.clear'), () => {
          state.sms = [];
          save(); updateSmsBadge(); renderActivity('sms');
        });
      }
    } else if (kind === 'prisonShower') {
      eyebrow = T('prison.shower'); title = T('prison.shower');
      text = T('prison.showerText');
      add(T('prison.wash'), () => {
        addTime(30);
        state.energy = clamp(state.energy + 10, 0, 100);
        state.health = clamp(state.health + 5, 0, 100);
        toast(T('prison.washed'), 'ok', '💧');
        hideSheets(); updateHUD(); save();
      }, state.energy < 5, T('toast.needEnergy'));
      add(T('prison.listen'), () => {
        toast(T('prison.gossip'), '', '👂');
        hideSheets();
      });
    } else if (kind === 'robertDate') {
      eyebrow = T('date.title'); title = T('date.title');
      text = T('date.text') + ' · ' + T('club.corruption', { n: Math.round(state.corruption || 0) }) + ' · ' + T('romance.title', { n: Math.round(state.romance || 0) });
      add(T('date.walk'), () => doRobertDate('walk'), state.dateDay === state.day, T('date.today'));
      add(T('date.cafe'), () => doRobertDate('cafe'), state.dateDay === state.day || state.money < 200, state.dateDay === state.day ? T('date.today') : T('bank.noMoney'));
      add(T('date.cinema'), () => doRobertDate('cinema'), state.dateDay === state.day || state.money < 120, state.dateDay === state.day ? T('date.today') : T('bank.noMoney'));
    } else if (kind === 'phone') {
      eyebrow = T('phone.title'); title = T('phone.title');
      text = T('phone.text');
      add(T('phone.sms') + (unreadSms() ? ' · ' + unreadSms() : ''), () => openActivity('sms'), false, unreadSms() ? T('sms.unread', { n: unreadSms() }) : T('sms.empty'));
      add(T('phone.taxi'), () => openActivity('taxiDest'), state.loc !== 'street' || driving || !!taxi || state.money < TAXI_FARE, state.loc !== 'street' ? T('taxi.needStreet') : state.money < TAXI_FARE ? T('taxi.noMoney') : '');
      add(T('phone.bank'), () => openActivity('bank'));
      add(T('phone.business'), () => openActivity('business'));
      add(T('phone.clothes'), () => openActivity('boutique'));
      add(T('phone.ach'), () => { hideSheets(); openAchievements(); });
      add(T('phone.album'), () => { hideSheets(); openAlbum(); });
      add(T('phone.fair'), () => { hideSheets(); if (state.loc === 'fair') openActivity('fair'); else changeLocation('fair', [5, 10]); }, state.day % 30 !== 0, T('fair.closed'));
      add(T('phone.taxiJob'), () => { hideSheets(); startTaxiJob(); }, !state.carActive, T('taxiJob.needCar'));
      add(T('phone.photo'), takePhoto);
      add(T('phone.dealer'), () => openActivity('carDealer'));
      add(T('phone.event'), () => openActivity('cityEvent'), state.eventDay === state.day, state.eventDay === state.day ? T('event.done') : '');
      add(T('phone.impound'), () => openActivity('impound'), !state.impound.length, T('impound.empty'));
      add(T('phone.robert'), () => openActivity('callRobert'), state.robertLeft, state.robertLeft ? T('phone.robertGone') : '');
      add(T('phone.online'), () => {
        if (!window.GAME_ONLINE && window.GAME_LAZY) {
          window.GAME_LAZY.ensure('online').then(ok => { if (ok) { hideSheets(); openOnline(); } });
          return;
        }
        if (window.GAME_ONLINE) { hideSheets(); openOnline(); }
      }, false, '');
      add(T('dark.title'), () => openActivity('darkQuests'), (state.badPoints || 0) < 1, T('dark.locked'));
    } else if (kind === 'callRobert') {
      eyebrow = T('phone.robert'); title = T('phone.robert');
      text = T('phone.robertText') + (state.coopUnlocked ? ' · ' + T('phone.coopAlready') : '');
      add(T('phone.date'), () => openActivity('robertDate'), state.robertLeft || state.dateDay === state.day || state.energy < 15, state.robertLeft ? T('phone.robertGone') : state.dateDay === state.day ? T('date.today') : T('toast.needEnergy'));
      add(T('phone.invite'), () => sendCoopInvite(), false, T('phone.inviteText'));
      if (coopMailto) add(T('phone.openMail'), () => openCoopMail(), false, T('phone.inviteText'));
      add(T('phone.robertTalk'), () => {
        hideSheets();
        openDialog(I.lang === 'en' ? 'Robert' : 'Роберт', I.lang === 'en' ? 'your boyfriend' : 'твой парень',
          state.loc === 'apartment' ? current().npc.look : { skin: '#e3b48d', hair: '#3b2a20', coat: '#2f5d8a', hatType: 'none', pants: '#33414f', noStar: true },
          [I.lang === 'en' ? 'Hey, Alice! Miss me already?' : 'Привет, Элис! Уже скучаешь?', I.lang === 'en' ? 'Come over and we’ll play something.' : 'Заходи, сыграем во что-нибудь.'], null, T('dialogue.badge'));
      });
    } else if (kind === 'darkQuests') {
      eyebrow = T('dark.title'); title = T('dark.title');
      text = T('dark.text');
      add(T('dark.store'), () => startRobbery('store'), !hasPistol(), T('robbery.needGun'));
      add(T('dark.bank'), () => startRobbery('bank'), !hasPistol(), T('robbery.needGun'));
      add(T('dark.final'), () => startRobbery('final'), (state.badPoints || 0) < 3 || state.badFinal || !hasPistol(), (state.badPoints || 0) < 3 ? T('dark.finalLocked') : !hasPistol() ? T('robbery.needGun') : '');
    } else if (kind === 'carDealer') {
      const free = garageFreeSlot();
      const freeCount = Math.max(0, 4 - state.garage.length);
      eyebrow = T('phone.dealer'); title = T('dealer.title');
      text = T('dealer.text', { n: freeCount });
      for (const key of ['soviet', 'foreign', 'suv', 'sport']) {
        const t = D.CAR_TYPES[key];
        if (!t || !t.price) continue;
        add(carModelName(key) + ' · $' + t.price, () => {
          if (!state.driver) { toast(T('dealer.needLicense'), '', '!'); return; }
          const slot = garageFreeSlot();
          if (slot < 0) { toast(T('car.garageFull'), '', '!'); return; }
          if (!spend(t.price)) return;
          const color = t.colors[Math.floor(Math.random() * t.colors.length)];
          state.garage.push({ type: key, color, slot });
          state.carStolen = false;
          syncCar();
          toast(T('dealer.bought', { name: carModelName(key) }), 'ok', '★');
          save(); renderActivity('carDealer');
        }, !state.driver || free < 0 || state.money < t.price,
          !state.driver ? T('dealer.needLicense') : free < 0 ? T('car.garageFull') : T('dealer.speed', { n: t.maxSpeed }));
      }
    } else if (kind === 'cityEvent') {
      const ev = cityEventId();
      eyebrow = T('event.title'); title = T('event.' + ev + 'T');
      if (state.eventDay === state.day) {
        text = T('event.done');
      } else {
        text = T('event.' + ev + 'D');
        const finish = () => { state.eventDay = state.day; save(); hideSheets(); updateHUD(); };
        if (ev === 'wallet') {
          add(T('event.walletTake'), () => {
            earn(150, T('event.walletT'));
            state.badPoints = Math.min(99, (state.badPoints || 0) + 1);
            if (state.badPoints >= 3) state.alignment = 'bad';
            toast(T('event.walletTook'), '', '$'); finish();
          });
          add(T('event.walletReturn'), () => { earn(50, T('event.walletT')); toast(T('event.walletReturned'), 'ok', '★'); finish(); });
          add(T('event.walletSkip'), finish);
        } else if (ev === 'music') {
          add(T('event.musicListen'), () => {
            state.energy = clamp(state.energy + 10, 0, 100);
            toast(T('event.musicHeard'), 'ok', '♪'); finish();
          });
          add(T('event.musicTip'), () => {
            if (state.money < 50) { toast(T('event.noMoney'), '', '$'); return; }
            spend(50); toast(T('event.musicTipped'), 'ok', '♪'); finish();
          }, state.money < 50, T('event.noMoney'));
          add(T('event.musicSkip'), finish);
        } else if (ev === 'fight') {
          add(T('event.fightHelp'), () => {
            state.health = Math.max(10, state.health - 10);
            earn(120, T('event.fightT'));
            toast(T('event.fightHelped'), '', '!'); finish();
          });
          add(T('event.fightCall'), () => { earn(30, T('event.fightT')); toast(T('event.fightCalled'), 'ok', '☎'); finish(); });
          add(T('event.fightSkip'), () => { toast(T('event.fightSkipped'), '', '·'); finish(); });
        } else {
          add(T('event.photoYes'), () => {
            state.energy = Math.max(0, state.energy - 5);
            earn(80, T('event.photoT'));
            toast(T('event.photoDone'), 'ok', '★'); finish();
          }, state.energy < 5, T('toast.needEnergy'));
          add(T('event.photoNo'), finish);
        }
      }
    } else if (kind === 'furnitureStore') {
      eyebrow = T('furniture.title'); title = T('furniture.title');
      text = T('furniture.text');
      const list = D.FURNITURE || [];
      for (const f of list) {
        const name = I.lang === 'en' ? (f.nameEn || f.name) : f.name;
        const desc = I.lang === 'en' ? (f.descEn || f.desc) : f.desc;
        const owned = state.furniture.includes(f.id);
        const order = state.furnitureOrders.find(o => o.id === f.id);
        add(name + ' · $' + f.price, () => {
          if (owned || order) return;
          if (!spend(f.price)) return;
          state.furnitureOrders.push({ id: f.id, day: state.day + 1 });
          save();
          toast(T('furniture.ordered', { name, day: state.day + 1 }), 'ok', '🛋');
          renderActivity('furnitureStore');
        }, owned || !!order || state.money < f.price,
          owned ? T('furniture.owned') : order ? T('furniture.orderedHint', { day: order.day }) : desc + ' · ' + T('furniture.delivery'));
      }
    } else if (kind === 'parkMusic') {
      eyebrow = T('park.kicker'); title = T('park.music');
      text = T('park.musicText');
      add(T('park.listen'), () => { addTime(20); state.energy = clamp(state.energy + 8, 0, 100); state.romance = clamp((state.romance || 0) + 2, 0, 100); toast(T('park.listenText'), 'ok', '♪'); updateHUD(); save(); hideSheets(); });
      add(T('park.walk'), () => { addTime(30); state.energy = clamp(state.energy + 4, 0, 100); state.hunger = clamp(state.hunger - 4, 0, 100); toast(T('park.walkText'), 'ok', '🌳'); updateHUD(); save(); hideSheets(); });
    } else if (kind === 'embankmentFish') {
      eyebrow = T('embankment.kicker'); title = T('embankment.fish');
      text = T('embankment.fishText');
      add(T('embankment.cast'), () => { hideSheets(); startSideJob({ mode: 'timing', title: T('embankment.fish'), text: T('embankment.fishText'), rounds: 3, payPerHit: 70, energy: 10, time: 90, label: T('job.fish') }); }, state.energy < 10, T('toast.needEnergy'));
      add(T('embankment.watch'), () => { addTime(20); state.romance = clamp((state.romance || 0) + 2, 0, 100); toast(T('embankment.watchText'), 'ok', '🌅'); updateHUD(); save(); hideSheets(); });
    } else if (kind === 'fair') {
      eyebrow = T('fair.kicker'); title = T('fair.title');
      text = T('fair.text');
      add(T('fair.fireworks'), () => { hideSheets(); startSideJob({ mode: 'timing', title: T('fair.fireworks'), text: T('fair.fireworksText'), rounds: 3, payPerHit: 70, energy: 5, time: 60, label: T('fair.prize'), onDone: () => startFireworks() }); }, state.energy < 5, T('toast.needEnergy'));
      add(T('fair.lottery'), () => {
        if (!spend(50)) return;
        const r = Math.random();
        const prize = r < 0.55 ? 0 : r < 0.85 ? 40 : r < 0.97 ? 150 : 500;
        if (prize) earn(prize, T('fair.lottery'));
        toast(prize ? T('fair.lotteryWin', { n: prize }) : T('fair.lotteryLose'), prize ? 'ok' : '', '🎟');
        renderActivity('fair');
      }, state.money < 50, T('bank.noMoney'));
      add(T('fair.sweets'), () => { if (!spend(30)) return; state.hunger = clamp(state.hunger + 15, 0, 100); toast(T('fair.sweetsText'), 'ok', '🍬'); updateHUD(); save(); renderActivity('fair'); }, state.money < 30, T('bank.noMoney'));
    } else if (kind === 'business') {
      eyebrow = T('business.kicker'); title = T('business.title');
      text = T('business.text');
      if (state.businessKiosk) text += ' · ' + T('business.kioskIncome');
      if (state.businessWash) text += ' · ' + T('business.washIncome');
      text += ' · ' + T('business.dailyExpenses', { n: livingCost() });
      if (state.businessPending > 0) text += ' · ' + T('business.pendingNow', { n: Math.floor(state.businessPending) });
      add(T('business.collect', { n: Math.floor(state.businessPending || 0) }), collectBusiness, !state.businessPending, T('business.nothing'));
      add(T('business.kiosk', { n: 5000 }), () => {
        if (state.businessKiosk) return;
        if (!spend(5000)) return;
        state.businessKiosk = true;
        toast(T('business.bought', { name: T('business.kioskName') }), 'ok', '☕');
        updateHUD(); save(); renderActivity('business');
      }, state.businessKiosk || state.money < 5000, state.businessKiosk ? T('business.owned') : T('bank.noMoney'));
      add(T('business.wash', { n: 12000 }), () => {
        if (state.businessWash) return;
        if (!spend(12000)) return;
        state.businessWash = true;
        toast(T('business.bought', { name: T('business.washName') }), 'ok', '🚿');
        updateHUD(); save(); renderActivity('business');
      }, state.businessWash || state.money < 12000, state.businessWash ? T('business.owned') : T('bank.noMoney'));
      const co = window.GAME_WORLDCOOP;
      const peerMoney = co && co.active && co.peer ? Math.floor(Number(co.peer.money) || 0) : 0;
      if (co && co.active && coopPartnerNear()) {
        const kShare = 2500, wShare = 6000;
        add(T('business.jointKiosk', { n: kShare }), () => jointBusiness('kiosk'), state.jointKiosk || state.businessKiosk || state.money < kShare || peerMoney < kShare, state.jointKiosk ? T('business.owned') : peerMoney < kShare ? T('coop.partnerNoMoney') : T('bank.noMoney'));
        add(T('business.jointWash', { n: wShare }), () => jointBusiness('wash'), state.jointWash || state.businessWash || state.money < wShare || peerMoney < wShare, state.jointWash ? T('business.owned') : peerMoney < wShare ? T('coop.partnerNoMoney') : T('bank.noMoney'));
      }
      if (state.investValue > 0) text += ' · ' + T('business.investValue', { n: state.investValue });
      add(T('business.investBuy', { n: 1000 }), () => {
        if (!spend(1000)) return;
        state.investValue = (state.investValue || 0) + 1000;
        toast(T('business.investBought', { n: state.investValue }), 'ok', '📈');
        updateHUD(); save(); renderActivity('business');
      }, state.money < 1000, T('bank.noMoney'));
      add(T('business.investSell'), () => {
        const value = state.investValue || 0;
        if (!value) return;
        state.money += value;
        state.investValue = 0;
        toast(T('business.investSold', { n: value }), 'ok', '💵');
        updateHUD(); save(); renderActivity('business');
      }, !state.investValue, T('business.investNone'));
    } else if (kind === 'bank') {
      const closed = (state.bankClosedUntil || 0) > state.day;
      eyebrow = T('bank.title'); title = T('bank.title');
      text = T('bank.text') + ' · ' + T('bank.cash', { n: Math.floor(state.money) }) + ' · ' + T('bank.balance', { n: Math.floor(state.bank) }) + (closed ? ' · ' + T('robbery.closedBank') : '');
      if (state.loan > 0) text += ' · ' + T('loan.status', { n: Math.floor(state.loan), day: state.loanDue });
      if (window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active && window.GAME_WORLDCOOP.bankQuest) {
        const q = window.GAME_WORLDCOOP.bankQuest;
        text += ' · ' + (q.stage >= q.steps.length ? T('world.bankDone') : T('world.bankQuest', { n: Math.floor(state.bank), next: q.steps[q.stage] }));
      }
      const cash = Math.floor(state.money), bal = Math.floor(state.bank);
      add(T('bank.deposit', { n: 100 }), () => bankMove(true, 100), closed || cash < 100, closed ? T('robbery.closedBank') : T('bank.noMoney'));
      add(T('bank.deposit', { n: 500 }), () => bankMove(true, 500), closed || cash < 500, closed ? T('robbery.closedBank') : T('bank.noMoney'));
      add(T('bank.depositAll'), () => bankMove(true, cash), closed || cash <= 0, closed ? T('robbery.closedBank') : T('bank.noMoney'));
      add(T('bank.withdraw', { n: 100 }), () => bankMove(false, 100), closed || bal < 100, closed ? T('robbery.closedBank') : T('bank.noMoney'));
      add(T('bank.withdraw', { n: 500 }), () => bankMove(false, 500), closed || bal < 500, closed ? T('robbery.closedBank') : T('bank.noMoney'));
      add(T('bank.withdrawAll'), () => bankMove(false, bal), closed || bal <= 0, closed ? T('robbery.closedBank') : T('bank.noMoney'));
      if (state.loan > 0) {
        add(T('loan.repay', { n: 500 }), () => repayLoan(500), closed || cash < 500, closed ? T('robbery.closedBank') : T('bank.noMoney'));
        add(T('loan.repayAll'), () => repayLoan(state.loan), closed || cash <= 0, closed ? T('robbery.closedBank') : T('bank.noMoney'));
      } else {
        add(T('loan.take', { n: 500 }), () => takeLoan(500), closed);
        add(T('loan.take', { n: 2000 }), () => takeLoan(2000), closed);
      }
      add(T('robbery.bank'), () => { hideSheets(); startRobbery('bank'); }, closed || !hasPistol(), closed ? T('robbery.closedBank') : T('robbery.needGun'));
      if (coopPartnerNear()) {
        add(T('coop.robberyBank'), () => { hideSheets(); openActivity('coopRobberySetup', { robberyKind: 'bank' }); }, closed || !hasPistol(), closed ? T('robbery.closedBank') : T('robbery.needGun'));
      }
    } else if (kind === 'impound') {
      eyebrow = T('impound.title'); title = T('impound.title');
      text = T('impound.text');
      if (!state.impound.length) text += ' · ' + T('impound.empty');
      state.impound.forEach((car, i) => {
        add(carModelName(car.type) + ' · ' + T('impound.fee'), () => retrieveImpound(i), state.money < 250 || garageFreeSlot() < 0, state.money < 250 ? T('impound.noMoney') : T('impound.noSlot'));
      });
    } else if (kind === 'taxiDest') {
      eyebrow = T('taxi.dest'); title = T('taxi.dest');
      text = T('taxi.destText');
      const list = D.POIS.slice().sort((a, b) => Math.hypot(a.x * TILE - player.x, a.y * TILE - player.y) - Math.hypot(b.x * TILE - player.x, b.y * TILE - player.y));
      for (const p of list) {
        const dist = Math.round(Math.hypot(p.x * TILE - player.x, p.y * TILE - player.y) / TILE * 4);
        add(poiName(p) + ' · ' + T('map.distance', { n: dist }), () => { hideSheets(); callTaxiTo(p); }, state.money < TAXI_FARE, state.money < TAXI_FARE ? T('taxi.noMoney') : '');
      }
    } else if (kind === 'inspect') {
      eyebrow = prop ? (locProp(prop, 'title') || (I.lang === 'en' ? 'Ufa' : 'Уфа')) : (I.lang === 'en' ? 'Ufa' : 'Уфа');
      title = eyebrow;
      text = prop ? ((I.lang === 'en' && prop.factEn) ? prop.factEn : (prop.fact || '')) : '';
    }
    openSheet('activity');
    els.actEyebrow.textContent = eyebrow.toUpperCase();
    els.actTitle.textContent = title;
    els.actText.textContent = text;
    els.actFoot.textContent = foot;
    els.actActions.innerHTML = '';
    for (const b of buttons) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'btn small ghost'; btn.textContent = b.label;
      btn.disabled = !!b.disabled;
      btn.title = b.hint || '';
      btn.addEventListener('click', b.fn);
      els.actActions.appendChild(btn);
    }
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'btn small primary'; close.textContent = T('common.leave');
    close.addEventListener('click', hideSheets);
    els.actActions.appendChild(close);
  }
  function renderActivity(kind) { openActivity(kind); }

  let coopMailto = '';
  async function sendCoopInvite() {
    state.coopUnlocked = true;
    save(); if (els.journal && !els.journal.hidden) renderJournal();
    const subject = 'Alice in Ufa — приглашение в кооператив';
    const text = 'Привет!\n\nПриглашаю тебя в кооператив в игре «Alice in Ufa».\nСадись за приставку — играем вдвоём.\n\n— Элис';
    coopMailto = 'mailto:maksyutoff90@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
    const base = location.protocol === 'file:' ? 'http://localhost:8790' : location.origin;
    try {
      const res = await fetch(base + '/api/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: 'maksyutoff90@gmail.com', subject, text })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) toast(T('phone.sent'), 'ok', '✉');
      else if (data.error === 'smtp_not_configured') toast(T('phone.smtp'), '', '!');
      else toast(T('phone.invited'), '', '✉');
    } catch (e) {
      toast(T('phone.serverOff'), '', '!');
    }
    toast(T('phone.coopOn'), 'ok', '🎮');
    AUDIO.sfx('ok');
    renderActivity('callRobert');
  }
  function openCoopMail() {
    if (!coopMailto) return;
    const a = document.createElement('a');
    a.href = coopMailto; a.target = '_blank'; a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    try { a.click(); } catch (e) { /* ignore */ }
    a.remove();
  }
  function openOnline() {
    if (!window.GAME_ONLINE) {
      if (window.GAME_LAZY) window.GAME_LAZY.ensure('online').then(ok => { if (ok) openOnline(); });
      return;
    }
    if (overlay) hideSheets();
    overlay = 'online';
    els.body.classList.add('modal-open');
    window.GAME_ONLINE.open(() => {
      overlay = null;
      els.body.classList.remove('modal-open');
      updateHint();
    });
  }
  function startConsoleScene(coop) {
    if (!window.GAME_CONSOLE) {
      if (window.GAME_LAZY) window.GAME_LAZY.ensure('console').then(ok => { if (ok) startConsoleScene(coop); });
      return;
    }
    overlay = 'console';
    els.body.classList.add('modal-open');
    window.GAME_CONSOLE.open(() => {
      overlay = null;
      els.body.classList.remove('modal-open');
      addTime(coop ? 45 : 30);
      state.energy = clamp(state.energy + (coop ? 8 : 5), 0, 100);
      if (coop && !state.robertLeft) {
        state.romance = clamp((state.romance || 0) + 4, 0, 100);
        reduceCorruption(3);
        toast(T('date.console'), 'ok', '❤');
      }
      toast(T('console.done'), 'ok', '🎮');
      updateHUD(); save(); updateHint();
    }, !!coop);
  }
  function hasPistol() {
    return !!(state.gun || state.weapon === 'pistol' || (state.ammo && state.ammo.pistol > 0));
  }
  function deliverFurniture() {
    if (!state.furnitureOrders || !state.furnitureOrders.length) return;
    const due = state.furnitureOrders.filter(o => o.day <= state.day);
    if (!due.length) return;
    state.furnitureOrders = state.furnitureOrders.filter(o => o.day > state.day);
    for (const o of due) {
      if (!state.furniture.includes(o.id)) state.furniture.push(o.id);
    }
    save();
    toast(T('furniture.delivered', { n: due.length }), 'ok', '🛋');
    if (state.loc === 'apartment') pendingFurnitureRefresh = true;
  }
  function reduceCorruption(n) {    const before = state.corruption || 0;
    state.corruption = clamp(before - n, 0, 100);
    save();
    if (before > state.corruption) toast(T('romance.less', { n: before - state.corruption }), 'ok', '❤');
  }
  function doRobertDate(kind) {
    if (state.robertLeft) { toast(T('phone.robertGone'), '', '!'); return; }
    if (state.dateDay === state.day) { toast(T('date.today'), '', '!'); return; }
    const conf = {
      walk: { cost: 0, energy: 15, time: 90, cor: 6, rom: 6 },
      cafe: { cost: 200, energy: 20, time: 120, cor: 10, rom: 10 },
      cinema: { cost: 120, energy: 15, time: 120, cor: 8, rom: 8 }
    }[kind] || { cost: 0, energy: 15, time: 90, cor: 6, rom: 6 };
    if (state.energy < conf.energy) { toast(T('toast.needEnergy'), '', '!'); return; }
    if (conf.cost > 0 && !spend(conf.cost)) return;
    state.energy = clamp(state.energy - conf.energy, 0, 100);
    state.dateDay = state.day;
    addTime(conf.time);
    state.romance = clamp((state.romance || 0) + conf.rom, 0, 100);
    reduceCorruption(conf.cor);
    toast(T('date.done'), 'ok', '❤');
    hideSheets(); updateHUD();
  }
  function clubStripLevel() {
    const n = state.clubShowTips || 0;
    return n >= 1600 ? 3 : n >= 800 ? 2 : n >= 300 ? 1 : 0;
  }
  function addShowTips(n) {
    const before = clubStripLevel();
    state.clubShowTips = clamp((state.clubShowTips || 0) + n, 0, 999999);
    const after = clubStripLevel();
    if (after > before) {
      toast(T('club.levelUp', { n: after }), 'ok', '★');
      AUDIO.sfx('level');
    }
    save();
  }
  function clubDancerLook(n, lvl) {
    const look = Object.assign({}, n.look);
    if (lvl <= 0) {
      look.lingerie = false;
      look.coat = n.look.dressColor || '#7a2a5a';
      look.pants = n.look.stockings || '#1a1a22';
      look.scarf = look.coat;
      look.sleeveless = false;
      look.stripLevel = 0;
    } else {
      look.lingerie = true;
      look.sleeveless = true;
      look.stripLevel = lvl;
      look.bareLegs = lvl >= 2;
      look.stockings = lvl >= 2 ? null : n.look.stockings;
    }
    return look;
  }
  function updateClubStaff(dt) {
    if (state.loc !== 'club' || mode !== 'play' || overlay || dialog.active) { clubSwap = null; return; }
    if (!scene) return;
    if (clubSwap) {
      const b = clubSwap.barman, d = clubSwap.dj;
      let done = true;
      const move = (n, tgt) => {
        const dx = tgt.x - n.x, dy = tgt.y - n.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.12) {
          const step = Math.min(dist, 5.5 * dt);
          n.x += dx / dist * step;
          n.y += dy / dist * step;
          done = false;
        }
      };
      move(b, clubSwap.bt);
      move(d, clubSwap.dt);
      if (done) {
        b.djing = !b.djing; b.bartending = !b.djing;
        d.djing = !d.djing; d.bartending = !d.djing;
        clubStaffTimer = 30;
        clubSwap = null;
        toast(T('club.staffSwap'), '', '🎧');
        if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
      }
      return;
    }
    clubStaffTimer -= dt;
    if (clubStaffTimer > 0) return;
    clubStaffTimer = 30;
    const barman = scene.npcs.find(n => n.role === 'бармен');
    const dj = scene.npcs.find(n => n.role === 'диджей');
    if (!barman || !dj) return;
    const bDjing = !!barman.djing;
    clubSwap = {
      barman, dj,
      bt: bDjing ? { x: 4, y: 1 } : { x: 11, y: 5 },
      dt: bDjing ? { x: 11, y: 5 } : { x: 4, y: 1 }
    };
  }
  function spawnClubTips(x0, y0, x1, y1, n) {
    for (let i = 0; i < n; i++) {
      clubTips.push({
        x0, y0, x1, y1,
        t: -i * 0.07,
        dur: 0.75 + Math.random() * 0.35,
        spin: Math.random() * 6,
        coin: Math.random() < 0.35,
        counted: false
      });
    }
  }
  function updateClubTips(dt) {
    if (state.loc !== 'club') {
      if (clubTips.length) clubTips = [];
      clubShout = null;
      const el = document.getElementById('clubShout');
      if (el) el.hidden = true;
      return;
    }
    if (clubShout) {
      clubShout.life -= dt;
      if (clubShout.life <= 0) {
        clubShout = null;
        const el = document.getElementById('clubShout');
        if (el) el.hidden = true;
      }
    }
    let gained = 0;
    for (const b of clubTips) {
      b.t += dt / b.dur;
      if (b.t >= 1 && !b.counted) { b.counted = true; gained += 12; }
    }
    clubTips = clubTips.filter(b => b.t <= 1);
    if (gained > 0) addShowTips(gained);
    if (mode !== 'play' || overlay) return;
    clubShoutTimer -= dt;
    if (clubShoutTimer <= 0 && !clubShout) {
      const lines = [
        'Looking good up there!',
        'Give us a spin!',
        'You’re on fire tonight!',
        'Take it slow, gorgeous!',
        'Encore! Encore!',
        'The pole loves you!',
        'What a show!',
        'Don’t stop now!'
      ];
      const clients = [[14 * TILE + 8, 11 * TILE + 6], [17 * TILE + 8, 11 * TILE + 6], [10 * TILE + 8, 9 * TILE + 8], [20 * TILE + 8, 11 * TILE + 6], [12 * TILE + 8, 6 * TILE + 6]];
      const c = clients[Math.floor(Math.random() * clients.length)];
      clubShout = { x: c[0], y: c[1], text: lines[Math.floor(Math.random() * lines.length)], life: 3.2 };
      const el = document.getElementById('clubShout');
      if (el) {
        el.textContent = clubShout.text;
        el.hidden = false;
        el.style.left = ((clubShout.x / 384) * 100).toFixed(2) + '%';
        el.style.top = (((clubShout.y - 38) / 240) * 100).toFixed(2) + '%';
      }
      clubShoutTimer = 7 + Math.random() * 9;
    }
    clubTipTimer -= dt;
    if (clubTipTimer > 0) return;
    const lvl = clubStripLevel();
    clubTipTimer = Math.max(0.7, 1.5 + Math.random() * 2.4 - lvl * 0.22);
    const clients = [[14 * TILE + 8, 11 * TILE + 6], [17 * TILE + 8, 11 * TILE + 6], [10 * TILE + 8, 9 * TILE + 8], [20 * TILE + 8, 11 * TILE + 6], [12 * TILE + 8, 6 * TILE + 6]];
    const targets = [[14 * TILE + 8, 8 * TILE + 6], [17 * TILE + 8, 8 * TILE + 6], [9 * TILE + 8, 8 * TILE + 8], [8 * TILE + 8, 8 * TILE + 6], [10 * TILE + 8, 10 * TILE + 6]];
    const a = clients[Math.floor(Math.random() * clients.length)];
    const b = targets[Math.floor(Math.random() * targets.length)];
    spawnClubTips(a[0], a[1], b[0], b[1], 3 + lvl + Math.floor(Math.random() * 3));
    if (Math.random() < 0.35) AUDIO.sfx('coin');
  }
  function drawBartender(n, t) {
    const bx = n.x * TILE + 8, by = n.y * TILE + 14;
    const ph = t % 12;
    const bob = Math.sin(t * 2.2) * 0.6;
    const skin = n.look.skin || '#e0b08a';
    const trayCount = Math.floor((t + 6) / 12) % 7;
    const trays = [
      { x: bx - 25, y: by - 18, n: Math.min(4, trayCount) },
      { x: bx + 14, y: by - 18, n: Math.max(0, trayCount - 4) }
    ];
    for (const tr of trays) {
      R(ctx, tr.x, tr.y, 18, 3, '#4a3324');
      R(ctx, tr.x, tr.y, 18, 1, '#8a6a4a');
      R(ctx, tr.x + 1, tr.y + 3, 16, 1, '#2a1a10');
      for (let i = 0; i < tr.n; i++) {
        const col = ['#3d6c99', '#5b8f6a', '#8a5a3a', '#c8443b', '#e8b45a', '#8a2a5a'][(i + Math.floor(t / 12)) % 6];
        R(ctx, tr.x + 2 + i * 4, tr.y - 5, 3, 5, col);
        R(ctx, tr.x + 2 + i * 4, tr.y - 6, 2, 1, '#d8e0e8');
      }
    }
    ART.drawPerson(ctx, bx, by + bob, n.look, 'down', 0, 1);
    // руки и работа
    ctx.strokeStyle = skin;
    ctx.lineWidth = 2;
    if (ph < 4) {
      ctx.beginPath();
      ctx.moveTo(bx - 4, by - 14 + bob);
      ctx.lineTo(bx - 8, by - 8 + bob);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx + 4, by - 14 + bob);
      ctx.lineTo(bx + 7, by - 9 + bob);
      ctx.stroke();
      ctx.save();
      ctx.translate(bx + 9, by - 14 + bob);
      ctx.rotate(-0.75);
      R(ctx, -2, -8, 4, 10, '#3d6c99');
      R(ctx, -2, -8, 1, 10, '#6aa0cc');
      R(ctx, -1, -8, 2, 1, '#1a0f1a');
      ctx.restore();
      R(ctx, bx + 6, by - 12 + bob, 1, 6, '#8ad8e8');
      R(ctx, bx + 2, by - 7 + bob, 4, 4, '#cfeefa');
      R(ctx, bx + 2, by - 3 + bob, 4, 1, '#9fd0e8');
    } else if (ph < 6) {
      const p = (ph - 4) / 2;
      const x = bx + 11 - p * 26, y = by - 10 - p * 5;
      R(ctx, x, y, 4, 7, '#5b8f6a');
      R(ctx, x + 1, y + 1, 2, 1, '#d8f0e0');
      R(ctx, x + 1, y - 1, 2, 1, '#d8e0e8');
    } else {
      const w = Math.sin(t * 7) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 4, by - 14 + bob);
      ctx.lineTo(bx - 9 + w, by - 9 + bob);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx + 4, by - 14 + bob);
      ctx.lineTo(bx + 7, by - 9 + bob);
      ctx.stroke();
      R(ctx, bx - 11 + w, by - 10 + bob, 5, 3, '#f4efe2');
      R(ctx, bx + 3, by - 8 + bob, 4, 4, '#cfeefa');
      R(ctx, bx + 3, by - 4 + bob, 4, 1, '#9fd0e8');
    }
  }
  function drawDjPerson(n, t) {
    const bx = n.x * TILE + 8, by = n.y * TILE + 14;
    const bob = Math.sin(t * 7) * 1;
    const frame = Math.floor(t * 8) % 2;
    const skin = n.look.skin || '#c98f5e';
    ctx.globalAlpha = 0.22;
    R(ctx, bx - 6, by - 1, 12, 3, '#000');
    ctx.globalAlpha = 1;
    ART.drawPerson(ctx, bx, by + bob, n.look, 'down', frame, 1);
    // наушники
    R(ctx, bx - 5, by - 27 + bob, 10, 1, '#141018');
    R(ctx, bx - 6, by - 25 + bob, 2, 3, '#141018');
    R(ctx, bx + 4, by - 25 + bob, 2, 3, '#141018');
    R(ctx, bx - 5, by - 25 + bob, 1, 2, '#5ad8ff');
    R(ctx, bx + 4, by - 25 + bob, 1, 2, '#e05a8f');
    // руки на пульте
    R(ctx, bx - 7, by - 14 + bob, 3, 2, skin);
    R(ctx, bx + 4, by - 13 + bob, 3, 2, skin);
    if (Math.sin(t * 3.2) > 0.55) {
      R(ctx, bx + 6, by - 24 + bob, 1, 1, '#ffe8b0');
      R(ctx, bx - 8, by - 20 + bob, 1, 1, '#5ad8ff');
    }
  }
  function drawShowerInmate(n, t) {
    const bx = n.x * TILE + 8, by = n.y * TILE + 14;
    const bob = Math.sin(t * 2 + (n.idx || 0)) * 0.8;
    const skin = n.look.skin || '#e8bb91';
    ART.drawPerson(ctx, bx, by + bob, n.look, 'down', 0, 1);
    ctx.strokeStyle = skin;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - 4, by - 14 + bob);
    ctx.lineTo(bx - 5 + Math.sin(t * 4) * 2, by - 24 + bob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx + 4, by - 14 + bob);
    ctx.lineTo(bx + 5 + Math.cos(t * 4) * 2, by - 24 + bob);
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    R(ctx, bx - 3, by - 28 + bob, 1, 2, '#bfe8ff');
    ctx.globalAlpha = 1;
  }
  function drawPrisonActor(n, t) {
    const bx = n.x * TILE + 8, by = n.y * TILE + 14;
    const idle = Math.sin(t * 1.6 + (n.idx || 0)) * 0.7;
    if (n.role === 'спортсмен') {
      const punch = Math.max(0, Math.sin(t * 3.2));
      ART.drawPerson(ctx, bx, by, n.look, 'right', Math.floor(t * 6) % 2, 1, { punch });
      return;
    }
    if (n.role === 'повар') {
      ART.drawPerson(ctx, bx, by + idle, n.look, 'down', 0, 1);
      const skin = n.look.skin || '#e8bb91';
      ctx.strokeStyle = skin;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 3, by - 13 + idle);
      ctx.lineTo(bx + 6 + Math.sin(t * 5) * 3, by - 7 + idle);
      ctx.stroke();
      ctx.globalAlpha = 0.18 + 0.06 * Math.sin(t * 3);
      ctx.fillStyle = '#e8f4f0';
      ctx.beginPath(); ctx.ellipse(bx + 2, by - 24 + (Math.sin(t * 2) * 3), 7, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    if (n.role === 'воровка') {
      const look = Math.sin(t * 0.9) > 0 ? 'left' : 'right';
      ART.drawPerson(ctx, bx, by + idle, n.look, look, 0, 1);
      const flip = Math.abs(Math.sin(t * 2.3));
      const cy = by - 27 - flip * 9;
      R(ctx, bx + 5, cy, 3, 3, '#ffd98a');
      R(ctx, bx + 6, cy, 1, 1, '#fff3c0');
      R(ctx, bx + 4, by - 17, 2, 5, n.look.skin || '#e8bb91');
      return;
    }
    if (n.role === 'организатор бегов') {
      ART.drawPerson(ctx, bx, by + 3, n.look, 'down', 0, 0.92);
      const tick = Math.sin(t * 3) > 0;
      R(ctx, bx + 5, by - 12, 5, 5, '#c8a060');
      R(ctx, bx + 6, by - 11, 3, 3, '#2a201a');
      R(ctx, bx + 6, by - 13, 3, 1, '#8a6242');
      R(ctx, bx + 4, by - 7, 1, 4, n.look.skin || '#e8bb91');
      if (tick) R(ctx, bx + 2, by - 1, 4, 2, '#2a1a12');
      return;
    }
    if (n.role === 'авторитет') {
      const sway = Math.sin(t * 0.7) * 1.4;
      ART.drawPerson(ctx, bx + sway, by + idle, n.look, 'down', 0, 1);
      R(ctx, bx - 6 + sway, by - 18, 13, 2, n.look.skin || '#e8bb91');
      R(ctx, bx - 5 + sway, by - 16, 11, 2, n.look.skin || '#e8bb91');
      if (Math.sin(t * 0.8) > 0.3) {
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = '#dfe8ea';
        ctx.beginPath(); ctx.ellipse(bx + 6 + sway, by - 28 - (t % 3), 4, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      return;
    }
    if (n.name === 'Охранник') {
      const pace = Math.sin(t * 0.65) * 11;
      ART.drawPerson(ctx, bx + pace, by, n.look, pace > 0 ? 'right' : 'left', Math.floor(t * 5) % 2, 1);
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = '#ffe8b0';
      ctx.beginPath();
      ctx.moveTo(bx + pace + (pace > 0 ? 8 : -8), by - 16);
      ctx.lineTo(bx + pace + (pace > 0 ? 40 : -40), by - 4);
      ctx.lineTo(bx + pace + (pace > 0 ? 40 : -40), by + 8);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    if (n.role === 'из другой банды') {
      ART.drawPerson(ctx, bx + Math.sin(t * 1.1) * 7, by, n.look, Math.sin(t * 1.1) > 0 ? 'right' : 'left', Math.floor(t * 5) % 2, 1);
      return;
    }
    ART.drawPerson(ctx, bx, by + idle, n.look, 'down', 0, 1);
    if (n.role === 'авторитет' && Math.sin(t * 0.8) > 0.3) {
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = '#dfe8ea';
      ctx.beginPath(); ctx.ellipse(bx + 6, by - 28 - (t % 3), 4, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  function drawPoleDancer(n, t) {    const lvl = clubStripLevel();
    const look = clubDancerLook(n, lvl);
    const bx = n.x * TILE + 8, by = n.y * TILE + 14;
    const ph = t * 1.8 + (n.idx || 0) * 2.2;
    const spin = ph * 1.8;
    const orbX = Math.sin(spin) * 5;
    const z = Math.cos(spin);
    const lift = 3 + (0.5 + 0.5 * Math.sin(ph * 0.53)) * (9 + lvl * 2);
    const yaw = 0.35 + 0.65 * Math.abs(z);
    const tilt = Math.sin(spin) * 0.16;
    const frame = Math.floor(t * 7 + (n.idx || 0)) % 2;
    const dir = z >= 0 ? (n.x % 2 ? 'left' : 'right') : (n.x % 2 ? 'right' : 'left');
    ctx.globalAlpha = 0.22;
    R(ctx, bx - 7, by - 1, 14, 3, '#000');
    ctx.globalAlpha = 1;
    // след вращения
    for (let k = 2; k >= 1; k--) {
      const s2 = spin - k * 0.5;
      const ox = Math.sin(s2) * 5;
      const zz = Math.cos(s2);
      ctx.save();
      ctx.globalAlpha = 0.07 * k;
      ctx.translate(bx + ox, by - lift);
      ctx.rotate(Math.sin(s2) * 0.16);
      ctx.scale(0.35 + 0.65 * Math.abs(zz), 1);
      ART.drawPerson(ctx, 0, 0, look, zz >= 0 ? dir : (dir === 'left' ? 'right' : 'left'), frame, 1.05);
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = z < 0 ? 0.68 : 1;
    ctx.translate(bx + orbX, by - lift);
    ctx.rotate(tilt);
    ctx.scale(yaw, 1);
    ART.drawPerson(ctx, 0, 0, look, dir, frame, 1.05);
    ctx.restore();
    ctx.globalAlpha = 1;
    // рука держится за шест
    const skin = look.skin || '#f0c9a5';
    ctx.strokeStyle = skin;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + orbX + (orbX >= 0 ? 2 : -2), by - lift - 18);
    ctx.quadraticCurveTo(bx + orbX * 0.4, by - lift - 25, bx, by - lift - 30);
    ctx.stroke();
    // нога обвивает шест
    if (z > -0.2) {
      ctx.strokeStyle = lvl >= 2 ? skin : (look.stockings || '#1a1a22');
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + orbX + (orbX >= 0 ? 2 : -2), by - lift - 6);
      ctx.quadraticCurveTo(bx + 3, by - lift - 4, bx + 1, by - lift - 10);
      ctx.stroke();
    }
    // когда уходит за шест — шест перекрывает тело
    if (z < 0) {
      R(ctx, bx - 2, by - lift - 32, 4, 36, '#8a939c');
      R(ctx, bx - 2, by - lift - 32, 1, 36, '#d8e0e8');
      R(ctx, bx + 1, by - lift - 32, 1, 36, '#5a6468');
    }
    if (lvl >= 2) {
      for (let i = 0; i < 3; i++) {
        const a = t * 2.4 + i * 2.1 + (n.idx || 0);
        if (Math.sin(a * 2.7) > 0.55) {
          R(ctx, Math.cos(a) * 15, -22 + Math.sin(a * 1.3) * 12, 1, 1, '#ffe8b0');
        }
      }
    }
  }
  function drawDanceFloorDancer(n, t) {
    const lvl = clubStripLevel();
    const look = clubDancerLook(n, lvl);
    const bx = n.x * TILE + 8, by = n.y * TILE + 14;
    const ph = t * 2.3 + (n.idx || 0) * 1.45;
    const bob = Math.abs(Math.sin(ph)) * 2.2;
    const sway = Math.sin(ph * 0.85) * 3;
    const tilt = Math.sin(ph * 0.55) * 0.13;
    const turn = Math.cos(ph * 0.62) >= 0 ? 1 : -1;
    const frame = Math.floor(t * 8 + (n.idx || 0)) % 2;
    ctx.globalAlpha = 0.22;
    R(ctx, bx - 6, by - 1, 12, 3, '#000');
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(bx + sway, by - bob);
    ctx.rotate(tilt);
    ctx.scale(turn, 1);
    ART.drawPerson(ctx, 0, 0, look, 'down', frame, 1.0);
    ctx.restore();
    if (lvl >= 2 && Math.sin(ph * 2.7) > 0.72) {
      R(ctx, bx + sway + 6, by - 26, 1, 1, '#ffe8b0');
    }
  }
  function drawClubTips() {
    for (const b of clubTips) {
      if (b.t < 0 || b.t > 1) continue;
      const p = b.t;
      const x = b.x0 + (b.x1 - b.x0) * p + Math.sin(p * Math.PI * 2) * 4;
      const y = b.y0 + (b.y1 - b.y0) * p - Math.sin(p * Math.PI) * 26;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(b.spin + p * 7);
      if (b.coin) {
        ctx.fillStyle = '#e8c45a';
        ctx.beginPath(); ctx.ellipse(0, 0, 2, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff0a0';
        ctx.fillRect(-1, -1, 1, 1);
      } else {
        R(ctx, -3, -2, 6, 4, '#5b9b67');
        R(ctx, -3, -2, 6, 1, '#7fc68a');
        R(ctx, 0, -1, 1, 2, '#d8f0d0');
      }
      ctx.restore();
    }
  }
  function openSlots() {
    if (!window.GAME_SLOTS) {
      if (window.GAME_LAZY) window.GAME_LAZY.ensure('slots').then(ok => { if (ok) openSlots(); });
      return;
    }
    if (overlay) hideSheets();
    overlay = 'slots';
    els.body.classList.add('modal-open');
    window.GAME_SLOTS.open({
      getMoney: () => state.money,
      spend: n => spend(n),
      win: n => earn(n, T('slot.title')),
      onExit: () => {
        overlay = null;
        els.body.classList.remove('modal-open');
        updateHUD();
        updateHint();
      }
    });
    updateHint();
  }
  function checkCorruption() {
    if (state.robertLeft || (state.corruption || 0) < 100) return;
    state.robertLeft = true;
    state.robertLetter = true;
    state.storyStep = 5;
    save();
    toast(T('letter.left'), '', '✉');
    if (mode === 'play' && !overlay && !dialog.active && !arrest) openActivity('robertLetter');
    else pendingLetter = true;
  }
  function coopPartnerNear(range) {
    const co = window.GAME_WORLDCOOP;
    if (!co || !co.active || !co.peer) return false;
    if (co.peer.loc !== state.loc) return false;
    return Math.hypot(co.peer.x - player.x, co.peer.y - player.y) < (range || 220);
  }
  function heistSend(payload) {
    if (window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active && window.GAME_WORLDCOOP.heist) {
      window.GAME_WORLDCOOP.heist(payload);
    }
  }
  function prisonSend(payload) {
    if (window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active && window.GAME_WORLDCOOP.prison) {
      window.GAME_WORLDCOOP.prison(payload);
    }
  }
  function startWedding() {
    if (state.married || (state.romance || 0) < 100) return;
    if (state.money < 1000) { toast(T('bank.noMoney'), '', '💍'); return; }
    if (!window.GAME_WEDDING) {
      if (window.GAME_LAZY) window.GAME_LAZY.ensure('wedding').then(ok => { if (ok) startWedding(); });
      return;
    }
    if (!spend(1000)) return;
    if (overlay) hideSheets();
    overlay = 'wedding';
    els.body.classList.add('modal-open');
    window.GAME_WEDDING.open(() => {
      overlay = null;
      els.body.classList.remove('modal-open');
      state.married = true;
      state.weddingDay = state.day;
      state.romance = 100;
      addTime(180);
      updateHUD(); save();
      toast(T('wedding.done'), 'ok', '💍');
      updateHint();
    });
  }
  function startRobbery(kind, partner, role) {
    if (pregnancyLocked()) return;
    if (!hasPistol()) { toast(T('robbery.needGun'), '', '!'); return; }
    if (!window.GAME_ROBBERY) {
      if (window.GAME_LAZY) window.GAME_LAZY.ensure('robbery').then(ok => { if (ok) startRobbery(kind, partner, role); });
      return;
    }
    if (overlay) hideSheets();
    overlay = 'robbery';
    els.body.classList.add('modal-open');
    if (partner) heistSend({ action: 'start', kind, role: role || 'lookout' });
    let heistTimer = 0;
    if (partner) {
      heistTimer = setInterval(() => {
        if (window.GAME_ROBBERY && window.GAME_ROBBERY.active) heistSend({ action: 'state', state: window.GAME_ROBBERY.debug });
      }, 800);
    }
    window.GAME_ROBBERY.open({
      kind,
      mask: !!state.mask,
      partner: !!partner,
      role: role || '',
      lockpick: state.lockpick || 0,
      drill: state.drill || 0,
      onDone: (res) => {
        overlay = null; els.body.classList.remove('modal-open');
        if (partner) heistSend({ action: 'end' });
        if (heistTimer) { clearInterval(heistTimer); heistTimer = 0; }
        if (res.usedDrill && state.drill > 0) state.drill--;
        if (res.loot > 0) {
          earn(res.loot, T('robbery.loot'));
          toast(T('robbery.done', { n: res.loot }), 'ok', '$');
          if (partner && window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active) {
            const cut = Math.round(res.loot * 0.4);
            if (cut > 0) {
              window.GAME_WORLDCOOP.share({ amount: cut, reason: 'robbery' });
              toast(T('coop.shareOut', { n: cut }), 'ok', '🤝');
            }
          }
        } else if (res.failed) {
          toast(T('robbery.failed'), '', '!');
        }
        if (kind === 'final') {
          if (res.loot > 0) {
            state.badPoints = 99;
            state.alignment = 'bad';
            state.badFinal = true;
            save();
            playBadEnding();
          } else {
            state.wanted = Math.min(5, Math.max(state.wanted || 0, 4));
            if (state.loc === 'street' && window.GAME_POLICE) window.GAME_POLICE.startChase(player.x, player.y, state.wanted);
            updateHUD(); save(); updateHint();
          }
          return;
        }
        if (res.loot > 0) {
          state.badPoints = Math.min(99, (state.badPoints || 0) + (kind === 'bank' ? 2 : 1));
          state.robberyCount = (state.robberyCount || 0) + 1;
          if (kind === 'bank') state.bankRobbed = 1;
          if (state.badPoints >= 3) state.alignment = 'bad';
          if (kind === 'bank') state.bankClosedUntil = state.day + 2;
          else state.storeClosedUntil = state.day + 1;
          if (state.badPoints >= 3 && !state.badFinal) toast(T('dark.unlocked'), 'ok', '☠');
        }
        const baseWanted = kind === 'bank' ? 4 : 2;
        state.wanted = Math.min(5, Math.max(state.wanted || 0, Math.max(1, baseWanted - (state.mask ? 1 : 0))));
        if (res.role === 'driver') state.wanted = Math.max(1, state.wanted - 1 - (res.getaway || 0));
        if (window.GAME_POLICE) window.GAME_POLICE.clear();
        if (state.loc === 'street' && window.GAME_POLICE) window.GAME_POLICE.startChase(player.x, player.y, state.wanted);
        toast(T('robbery.police'), '', '!');
        AUDIO.sfx('ring');
        updateHUD(); save(); updateHint();
      },
      onExit: () => { overlay = null; els.body.classList.remove('modal-open'); if (partner) heistSend({ action: 'end' }); if (heistTimer) { clearInterval(heistTimer); heistTimer = 0; } updateHint(); }
    });
  }
  function startRing() {
    if (!window.GAME_RING) return;
    hideSheets();
    overlay = 'ring';
    els.body.classList.add('modal-open');
    window.GAME_RING.open(res => {
      overlay = null;
      els.body.classList.remove('modal-open');
      updateHint();
      if (res && res.win) {
        earn(200, T('prison.gym'));
        toast(T('prison.fightWin'), 'ok', '★');
      } else {
        state.health = Math.max(15, state.health - 15);
        toast(T('prison.fightLose'), '', '!');
      }
      updateHUD(); save();
    });
  }
  function startRoachRace(choice) {
    if (roachBusy) return;
    if (!window.GAME_ROACH) {
      if (window.GAME_LAZY) window.GAME_LAZY.ensure('roach').then(ok => { if (ok) startRoachRace(choice); });
      return;
    }
    if (!spend(50)) return;
    roachBusy = true;
    hideSheets();
    overlay = 'roach';
    els.body.classList.add('modal-open');
    const names = [T('prison.roach1'), T('prison.roach2'), T('prison.roach3')];
    window.GAME_ROACH.open(choice, (winner) => {
      roachBusy = false;
      overlay = null;
      els.body.classList.remove('modal-open');
      if (winner === choice) {
        earn(150, T('prison.roach'));
        toast(T('prison.roachWin', { name: names[choice] }), 'ok', '★');
      } else {
        toast(T('prison.roachLose', { name: names[choice] }), '', '!');
      }
      updateHUD(); save(); updateHint();
      openActivity('roachRace');
    });
    updateHint();
  }
  function escapePrison(method) {
    if (!state.inPrison) return;
    let chance = method === 'tunnel' ? 0.58 : method === 'keys' ? 0.62 : 0.7;
    chance += Math.min(0.2, (state.escapePlan || 0) * 0.002);
    chance -= Math.min(0.3, (state.prisonAlert || 0) * 0.003);
    state.escapePlan = 0;
    if (method === 'tunnel' && !state.prisonTool) { toast(T('prison.needTool'), '', '!'); return; }
    if (method === 'keys' && !state.prisonKeys) { toast(T('prison.keysGot'), '', '🔑'); return; }
    if (method === 'uniform' && !state.prisonUniform) { toast(T('prison.uniformGot'), '', '▣'); return; }
    if (Math.random() < chance) {
      state.inPrison = false;
      state.prisonDays = 0;
      state.prisonAlert = 0;
      state.prisonEscaped = true;
      state.wanted = Math.min(5, Math.max(state.wanted || 0, 3));
      if (window.GAME_POLICE) window.GAME_POLICE.clear();
      changeLocation('street', [91, 50]);
      if (window.GAME_POLICE) window.GAME_POLICE.startChase(player.x, player.y, state.wanted);
      toast(T('prison.escapeOk'), 'ok', '★');
      AUDIO.sfx('level');
      updateHUD(); save();
    } else {
      state.prisonAlert = Math.min(100, (state.prisonAlert || 0) + 25);
      state.health = Math.max(15, state.health - 10);
      toast(T('prison.escapeFail'), '', '!');
      save();
      if (els.activity.hidden) hideSheets(); else renderActivity('prisonEscapeMenu');
    }
  }
  function startPostShift() {
    if (!useEnergy(20)) { toast(T('post.tooLow'), '', '⚡'); return; }
    postShift = { parcel: 0, total: 3, step: 'pack', code: '', input: '' };
    addTime(10);
    renderActivity('postActive');
    save();
  }
  function startPostGame() {
    if (!window.GAME_POST) {
      if (window.GAME_LAZY) window.GAME_LAZY.ensure('post').then(ok => { if (ok) startPostGame(); });
      return;
    }
    if (state.energy < 20) { toast(T('post.tooLow'), '', '⚡'); return; }
    if (overlay) hideSheets();
    useEnergy(20);
    addTime(90);
    overlay = 'post';
    els.body.classList.add('modal-open');
    const done = (res) => {
      overlay = null;
      els.body.classList.remove('modal-open');
      if (res && res.pay > 0) {
        earn(res.pay, T('job.post'));
        toast(T('post.done', { n: res.pay }), 'ok', '✉');
      }
      updateHUD(); save(); updateHint();
    };
    window.GAME_POST.open({ onDone: done, onExit: done });
  }
  function jointBusiness(kind) {
    const co = window.GAME_WORLDCOOP;
    if (!co || !co.active || !co.peer) return;
    const cost = kind === 'kiosk' ? 5000 : 12000;
    const half = Math.round(cost / 2);
    if (state.money < half) { toast(T('bank.noMoney'), '', '!'); return; }
    if ((Number(co.peer.money) || 0) < half) { toast(T('coop.partnerNoMoney'), '', '!'); return; }
    state.money -= half;
    co.pay({ amount: half, reason: 'business' });
    if (kind === 'kiosk') { state.businessKiosk = true; state.jointKiosk = true; }
    else { state.businessWash = true; state.jointWash = true; }
    toast(T('business.jointBought', { name: T(kind === 'kiosk' ? 'business.kioskName' : 'business.washName'), n: half }), 'ok', '🤝');
    AUDIO.sfx('level');
    updateHUD(); save(); renderActivity('business');
  }
  function takeLoan(amount) {
    amount = Math.floor(Number(amount) || 0);
    if (amount <= 0 || state.loan > 0) return;
    state.loan = amount;
    state.loanTakenDay = state.day;
    state.loanDue = state.day + 7;
    state.collectors = 0;
    state.money += amount;
    toast(T('loan.taken', { n: amount, day: state.loanDue }), 'ok', '🏦');
    AUDIO.sfx('ok');
    updateHUD(); save(); renderActivity('bank');
  }
  function repayLoan(amount) {
    if (!state.loan) return;
    const pay = Math.min(state.loan, Math.floor(Number(amount) || 0), Math.floor(state.money));
    if (pay <= 0) { toast(T('bank.noMoney'), '', '!'); return; }
    state.money -= pay;
    state.loan -= pay;
    if (state.loan <= 0) { state.loan = 0; state.loanDue = 0; state.collectors = 0; }
    toast(T('loan.repaid', { n: pay }), 'ok', '$');
    AUDIO.sfx('ok');
    updateHUD(); save(); renderActivity('bank');
  }
  function jobMultiplier() {
    return 1 + Math.min(0.5, (state.jobRep || 0) / 200);
  }
  function jobShiftDone(quality) {
    state.jobShifts = (state.jobShifts || 0) + 1;
    state.jobRep = clamp((state.jobRep || 0) + 2 + Math.max(0, quality || 0) * 3, 0, 100);
  }
  function jobPenalty() {
    state.jobRep = clamp((state.jobRep || 0) - 6, 0, 100);
  }
  function jobPay(base, label, quality) {
    const pay = Math.max(1, Math.round(base * jobMultiplier()));
    earn(pay, label);
    jobShiftDone(quality);
    if (pay > base) toast(T('job.bonus', { n: pay - base }), 'ok', '★');
    return pay;
  }
  function livingCost() {
    let c = 15;
    if (hasCar()) c += 10;
    if (state.carActive) c += 5;
    if (state.baby) c += 15;
    if (state.married) c += 5;
    if (state.businessKiosk || state.businessWash) c += 10;
    return c;
  }
  function collectBusiness() {
    const n = Math.floor(state.businessPending || 0);
    if (n <= 0) { toast(T('business.nothing'), '', '💼'); return; }
    state.businessPending = 0;
    earn(n, T('business.collect'));
    toast(T('business.collected', { n }), 'ok', '💼');
    updateHUD(); save(); renderActivity('business');
  }
  function bankMove(toBank, amount) {
    amount = Math.floor(Number(amount) || 0);
    if (amount <= 0) return;
    if (toBank) {
      if (!spend(amount)) return;
      state.bank = (state.bank || 0) + amount;
      toast(T('bank.deposited', { n: amount }), 'ok', '$');
    } else {
      if ((state.bank || 0) < amount) { toast(T('bank.noMoney'), '', '!'); return; }
      state.bank -= amount;
      state.money += amount;
      toast(T('bank.withdrew', { n: amount }), 'ok', '$');
    }
    AUDIO.sfx('ok');
    updateHUD(); save(); renderActivity('bank');
  }
  function retrieveImpound(index) {
    const car = state.impound[index];
    if (!car) return;
    if (garageFreeSlot() < 0) { toast(T('impound.noSlot'), '', '!'); return; }
    if (!spend(250)) return;
    state.impound.splice(index, 1);
    state.garage.push({ type: car.type, color: car.color, slot: garageFreeSlot() });
    syncCar();
    toast(T('impound.got'), 'ok', '▣');
    AUDIO.sfx('ok');
    updateHUD(); save(); renderActivity('impound');
  }

  function drink(nameKey, cost, addDrunk, addEnergy, addHunger, addHealth) {
    if (!spend(cost)) return;
    state.drunk = clamp(state.drunk + addDrunk, 0, 100);
    state.energy = clamp(state.energy + addEnergy, 0, 100);
    state.hunger = clamp(state.hunger + addHunger, 0, 100);
    state.health = clamp(state.health + addHealth, 0, 100);
    addTime(15);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(addDrunk > 0 ? 'ok' : 'select');
    toast(T('bar.drank', { name: T(nameKey) }), 'ok', '🍺');
    updateHUD(); save();
    renderActivity('barMenu');
  }
  function barQuestInfo() {
    if (!state.barQuest) return null;
    return D.BAR_QUESTS.find(q => q.id === state.barQuest.id) || null;
  }
  function barQuestName(q) { return I.lang === 'en' ? (q.nameEn || q.name) : q.name; }
  function barQuestDesc(q) { return I.lang === 'en' ? (q.descEn || q.desc) : q.desc; }
  function barQuestLabel(t) { return I.lang === 'en' ? (t.labelEn || t.label) : t.label; }
  function acceptBarQuest(q) {
    state.barQuest = { id: q.id, index: 0, stage: 'go' };
    waypoint = null;
    toast(T('bar.questTaken', { name: barQuestName(q) }), 'ok', '➤');
    hideSheets(); save(); updateHint();
  }
  function advanceBarQuest() {
    const q = barQuestInfo();
    if (!q || !state.barQuest || state.barQuest.stage !== 'go') return;
    state.barQuest.index++;
    if (state.barQuest.index >= q.targets.length) {
      state.barQuest.stage = 'return';
      toast(T('bar.questReturn'), 'ok', '➤');
    } else {
      toast(T('bar.questNext', { name: barQuestLabel(q.targets[state.barQuest.index]) }), 'ok', '➤');
    }
    save(); findTarget(); updateHint();
  }

  function openPhoto() {
    const buttons = [];
    openSheet('activity');
    els.actEyebrow.textContent = T('hub.photo');
    els.actTitle.textContent = T('hub.photo');
    els.actText.textContent = state.clients >= 3 ? T('hub.photoDesc') : T('toast.photoLocked');
    els.actActions.innerHTML = '';
    if (state.clients >= 3) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small primary'; b.textContent = T('hub.photo');
      b.addEventListener('click', () => { hideSheets(); startMakeup('photo'); });
      els.actActions.appendChild(b);
    }
    const c = document.createElement('button'); c.type = 'button'; c.className = 'btn small ghost'; c.textContent = T('common.leave'); c.addEventListener('click', hideSheets);
    els.actActions.appendChild(c);
  }

  /* ------------------------------ машина ------------------------------ */
  function cycleRadio() {
    if (!driving || state.loc !== 'street') return;
    radioStation = (radioStation + 1) % RADIO_STATIONS.length;
    const st = RADIO_STATIONS[radioStation];
    const name = st ? T('radio.' + st) : T('radio.off');
    if (window.GAME_AUDIO) window.GAME_AUDIO.playLocationTheme(st || (state.wanted > 0 ? 'chase' : 'street'));
    toast(name, '', '📻');
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
  }
  function enterCar() {
    if (!state.carActive || state.loc !== 'street' || driving) return;
    ensureCar();
    car.x = state.carX; car.y = state.carY; car.angle = state.carAngle || 0; car.speed = 0;
    driving = true;
    radioStation = 0;
    player.moving = false;
    target = null;
    updateHint();
    updateCamera(0.2);
    AUDIO.sfx('open');
    toast(T('car.started'), 'ok', '▣');
    save();
  }
  function exitCar(silent) {
    if (!driving) return;
    state.carX = car.x; state.carY = car.y; state.carAngle = car.angle;
    const offsets = [[0, 20], [0, -20], [20, 0], [-20, 0], [15, 15], [-15, 15], [15, -15], [-15, -15]];
    let spot = null;
    for (const [ox, oy] of offsets) {
      if (canStand(car.x + ox, car.y + oy)) { spot = { x: car.x + ox, y: car.y + oy }; break; }
    }
    if (!spot) {
      if (!silent) toast(T('car.noExit'), '', '!');
      return;
    }
    driving = false;
    car.speed = 0;
    radioStation = 0;
    if (window.GAME_AUDIO) window.GAME_AUDIO.playLocationTheme(state.wanted > 0 ? 'chase' : 'street');
    chaseThemeOn = state.wanted > 0;
    player.x = spot.x; player.y = spot.y; player.dir = 'down';
    updateCamera(0.2);
    findTarget();
    updateHint();
    save();
    if (!silent) toast(T('car.exited'), '', '▣');
  }

  function carModelName(type) {
    const m = carModel(type);
    return I.lang === 'en' ? (m.nameEn || m.name) : m.name;
  }
  function takeGarageCar(index) {
    if (state.carActive) { toast(T('car.alreadyOut'), '', '!'); return; }
    const g = state.garage[index];
    if (!g) return;
    state.garage.splice(index, 1);
    state.carType = g.type;
    state.carColor = g.color;
    state.carStolen = false;
    const sp = slotPos(g.slot);
    state.carActive = true;
    state.carX = sp.x; state.carY = sp.y; state.carAngle = 0;
    car.x = sp.x; car.y = sp.y; car.angle = 0; car.speed = 0;
    car.type = state.carType; car.color = state.carColor;
    driving = true;
    player.moving = false; target = null;
    syncCar();
    AUDIO.sfx('open');
    toast(T('car.take', { name: carModelName(g.type) }), 'ok', '▣');
    updateHUD(); updateHint(); updateCamera(.2); save();
  }
  function parkCar() {
    if (!driving) return;
    const slot = garageFreeSlot();
    if (slot < 0) { toast(T('car.garageFull'), '', '!'); return; }
    const px = car.x, py = car.y;
    state.garage.push({ type: state.carType, color: state.carColor, slot });
    state.carActive = false;
    state.carX = null; state.carY = null; state.carAngle = 0;
    driving = false;
    car.speed = 0;
    player.x = 23 * TILE + 8; player.y = 28 * TILE + 14; player.dir = 'down';
    syncCar();
    AUDIO.sfx('ok');
    toast(T('car.parked'), 'ok', '▣');
    if (state.wanted > 0 && window.GAME_POLICE && window.GAME_POLICE.nearest(px, py) > 170) {
      clearWanted(T('police.escaped'));
    }
    updateHUD(); save(); findTarget(); updateHint();
  }
  function stealCar(tc) {
    if (!tc) return;
    if (state.carActive || driving) { toast(T('car.alreadyOut'), '', '!'); return; }
    const idx = window.GAME_TRAFFIC ? window.GAME_TRAFFIC.cars.indexOf(tc) : -1;
    if (idx >= 0) window.GAME_TRAFFIC.cars.splice(idx, 1);
    state.carActive = true;
    state.car = true;
    state.carType = tc.type || 'foreign';
    state.carColor = tc.color || '#3d6c99';
    state.carStolen = true;
    state.carX = tc.x; state.carY = tc.y; state.carAngle = tc.angle || 0;
    car.x = tc.x; car.y = tc.y; car.angle = tc.angle || 0; car.speed = 0;
    car.type = state.carType; car.color = state.carColor;
    driving = true;
    player.moving = false; target = null;
    state.wanted = Math.min(5, (state.wanted || 0) + 1);
    if (window.GAME_POLICE) window.GAME_POLICE.startChase(tc.x, tc.y, state.wanted);
    AUDIO.sfx('ring');
    toast(T('car.stolen', { name: carModelName(state.carType) }), 'ok', '▣');
    updateHUD(); updateHint(); updateCamera(.2); save();
  }

  function clearWanted(msg) {
    const had = state.wanted > 0;
    state.wanted = 0;
    if (window.GAME_POLICE) window.GAME_POLICE.clear();
    if (msg && had) toast(msg, 'ok', '★');
    updateHUD(); save();
    return had;
  }
  function onCaught(force) {
    if (state.wanted === 0 && !dying) return;
    if (arrest) return;
    if (driving && !force) { startResist(); return; }
    const fromCar = driving;
    arrest = {
      t: 0, fromCar, done: false,
      fine: Math.min(state.money, 400),
      stolen: !!state.carStolen,
      car: fromCar ? { x: car.x, y: car.y, angle: car.angle, type: state.carType, color: state.carColor } : null
    };
    if (fromCar) {
      driving = false;
      car.speed = 0;
      player.x = car.x + 14;
      player.y = car.y + 4;
      player.dir = 'right';
      player.moving = false;
    }
    state.wanted = 0;
    if (window.GAME_POLICE) window.GAME_POLICE.clear();
    lastHint = ''; els.hint.innerHTML = ''; els.hint.hidden = true;
    AUDIO.sfx('err');
    updateHUD(); save();
  }
  function startResist() {
    if (resisting || resistCooldown > 0 || !window.GAME_RESIST) return;
    resisting = true;
    overlay = 'resist';
    els.body.classList.add('modal-open');
    window.GAME_RESIST.open({
      onSuccess: () => {
        overlay = null; els.body.classList.remove('modal-open');
        resisting = false; resistCooldown = 4;
        if (window.GAME_POLICE) window.GAME_POLICE.stun(4);
        car.speed = Math.max(car.speed, 85);
        toast(T('resist.ok'), 'ok', '✦');
        AUDIO.sfx('level');
        updateHUD(); save(); updateHint();
      },
      onFail: () => {
        overlay = null; els.body.classList.remove('modal-open');
        resisting = false;
        onCaught(true);
      }
    });
  }
  function updateArrest(dt) {
    if (!arrest) return;
    arrest.t += dt;
    if (arrest.t > 3.4 && !arrest.done) finishArrest();
  }
  function finishArrest() {
    if (!arrest || arrest.done) return;
    arrest.done = true;
    state.money = Math.max(0, state.money - arrest.fine);
    if (arrest.fromCar) {
      if (arrest.stolen) {
        state.carActive = false;
        state.carX = null; state.carY = null; state.carAngle = 0;
      } else {
        if (!Array.isArray(state.impound)) state.impound = [];
        state.impound.push({ type: state.carType, color: state.carColor });
        state.carActive = false;
        state.carX = null; state.carY = null; state.carAngle = 0;
      }
    }
    state.carStolen = false;
    state.health = Math.max(30, state.health);
    syncCar();
    const fine = arrest.fine;
    const stolen = arrest.stolen;
    arrest = null;
    changeLocation('street', [91, 50]);
    toast(T('police.caught', { n: fine }), '', '!');
    if (stolen) toast(T('arrest.confiscated'), '', '▣');
    else toast(T('arrest.ownCar'), '', '▣');
    updateHUD(); save();
    findTarget();
    const sentence = prisonSentence();
    const bail = Math.max(300, Math.min(5000, 300 + sentence * 250));
    setTimeout(() => playJustice('court', { sentence, bail }, () => openCourt(bail, sentence)), 900);
  }
  function prisonSentence() {
    let d = 1;
    const bp = Number(state.badPoints) || 0;
    d += Math.floor(bp / 2);
    if (bp >= 99) d = 7;
    if (state.prisonRival === 'killed') d += 2;
    if ((state.prisonAlert || 0) > 50) d += 1;
    return clamp(d, 1, 12);
  }
  function playJustice(kind, opts, cb) {
    if (!window.GAME_JUSTICE) { if (cb) cb(); return; }
    overlay = 'justice';
    els.body.classList.add('modal-open');
    const done = () => {
      overlay = null; els.body.classList.remove('modal-open'); updateHint();
      if (cb) cb();
    };
    if (kind === 'intake') window.GAME_JUSTICE.openIntake(opts, done);
    else window.GAME_JUSTICE.openCourt(opts, done);
  }
  function enterPrison(days) {
    state.inPrison = true;
    state.beenPrison = true;
    state.prisonDays = clamp(Number(days) || 1, 1, 30);
    state.prisonAlert = 0;
    save();
    changeLocation('prison', [11, 11]);
    toast(T('prison.days', { n: state.prisonDays }), '', '▣');
  }
  function releasePrison() {
    state.inPrison = false;
    state.prisonDays = 0;
    state.prisonAlert = 0;
    save();
    changeLocation('street', [91, 50]);
    toast(T('prison.release'), 'ok', '★');
  }
  function openCourt(bail, sentence) {
    openSheet('activity');
    let curBail = bail, curSentence = sentence, plea = '';
    let bribeTried = false, lawyerHired = false;
    function button(label, primary) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'btn small ' + (primary ? 'primary' : 'ghost');
      el.textContent = label;
      return el;
    }
    function drawChoice() {
      els.actEyebrow.textContent = T('court.kicker');
      els.actTitle.textContent = T('court.title');
      let text = T('court.text') + ' ' + T('court.sentence', { n: curSentence, b: curBail });
      if (plea === 'guilty') text += ' ' + T('court.pleaGuiltyText');
      else if (plea === 'win') text += ' ' + T('court.pleaWin');
      else if (plea === 'lose') text += ' ' + T('court.pleaLose');
      els.actText.textContent = text;
      els.actFoot.textContent = '';
      els.actActions.innerHTML = '';
      if (!plea) {
        const lawyerCost = 500;
        const lawyer = button(lawyerHired ? T('court.lawyerHired') : T('court.lawyer'), false);
        lawyer.disabled = lawyerHired || state.money < lawyerCost;
        lawyer.addEventListener('click', () => {
          if (lawyerHired || !spend(lawyerCost)) return;
          lawyerHired = true;
          curSentence = Math.max(1, curSentence - 1);
          curBail = Math.round(curBail * 0.7);
          toast(T('court.lawyerOk'), 'ok', '⚖');
          updateHUD(); save(); drawChoice();
        });
        els.actActions.appendChild(lawyer);
        const bribeCost = Math.round(curBail * 1.4 + 200);
        const bribe = button(T('court.bribe', { n: bribeCost }), false);
        bribe.disabled = bribeTried || state.money < bribeCost;
        bribe.addEventListener('click', () => {
          if (bribeTried || !spend(bribeCost)) return;
          bribeTried = true;
          if (Math.random() < 0.7) {
            state.wanted = 0;
            if (window.GAME_POLICE) window.GAME_POLICE.clear();
            toast(T('court.bribeOk'), 'ok', '💰');
            hideSheets(); updateHUD(); save();
          } else {
            curSentence += 1;
            curBail = Math.round(curBail * 1.2);
            toast(T('court.bribeFail'), '', '!');
            drawChoice();
          }
        });
        els.actActions.appendChild(bribe);
        const guilty = button(T('court.guilty'), true);
        guilty.addEventListener('click', () => {
          curSentence = Math.max(1, curSentence - 1);
          curBail = Math.max(0, Math.round(curBail * 0.85));
          plea = 'guilty';
          drawChoice();
        });
        els.actActions.appendChild(guilty);
        const contest = button(T('court.contest'), false);
        contest.addEventListener('click', () => {
          if (Math.random() < 0.55) {
            curBail = Math.max(0, Math.round(curBail * 0.6));
            curSentence = Math.max(1, curSentence - 1);
            plea = 'win';
          } else {
            curBail = Math.round(curBail * 1.25);
            curSentence += 1;
            plea = 'lose';
          }
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(plea === 'win' ? 'ok' : 'err');
          drawChoice();
        });
        els.actActions.appendChild(contest);
      } else {
        const pay = button(T('court.bail', { n: curBail }), true);
        pay.disabled = state.money < curBail;
        pay.addEventListener('click', () => {
          if (!spend(curBail)) return;
          hideSheets(); toast(T('court.bailed'), 'ok', '⚖'); updateHUD(); save();
        });
        els.actActions.appendChild(pay);
        const jail = button(T('court.jail') + ' · ' + T('court.days', { n: curSentence }), false);
        jail.addEventListener('click', () => {
          hideSheets();
          playJustice('intake', { sentence: curSentence }, () => enterPrison(curSentence));
        });
        els.actActions.appendChild(jail);
      }
      const close = button(T('common.close'), false);
      close.addEventListener('click', hideSheets);
      els.actActions.appendChild(close);
    }
    drawChoice();
  }

  function onEscape() {
    state.wanted = 0;
    if (window.GAME_POLICE) window.GAME_POLICE.clear();
    updateHUD(); save();
    toast(T('police.escaped'), 'ok', '★');
  }
  function startWanted(x, y) {
    const prev = state.wanted || 0;
    state.wanted = Math.min(5, prev + 1);
    if (window.GAME_POLICE) {
      if (window.GAME_POLICE.active) window.GAME_POLICE.setWanted(state.wanted);
      else window.GAME_POLICE.startChase(x, y, state.wanted);
    }
    AUDIO.sfx('ring');
    if (state.wanted > prev && state.wanted >= 2) {
      const wk = state.wanted >= 4 ? 'police.weapon45' : state.wanted === 3 ? 'police.weapon3' : 'police.weapon2';
      toast(T('police.levelUp', { n: state.wanted, weapon: T(wk) }), '', '!');
    }
    updateHUD(); save();
  }
  const WEAPON_RANK = { pistol: 1, smg: 2, rocket: 3 };
  function weaponLabel(k) { return T('weapon.' + k); }
  function dropCopWeapon(u) {
    if (!u || !u.weapon || u.weapon === 'baton') return;
    const a = Math.random() * Math.PI * 2;
    weaponDrops.push({
      x: u.x + Math.cos(a) * 4, y: u.y + 4 + Math.sin(a) * 2,
      kind: u.weapon, age: 0, life: 42
    });
  }
  function grantWeapon(kind, n) {
    if (!state.ammo) state.ammo = { pistol: 0, smg: 0, rocket: 0 };
    state.ammo[kind] = Math.min(kind === 'rocket' ? 9 : kind === 'smg' ? 199 : 99, (state.ammo[kind] || 0) + n);
    if (!state.weapon || WEAPON_RANK[kind] > WEAPON_RANK[state.weapon]) state.weapon = kind;
    toast(T('weapon.picked', { name: weaponLabel(kind) }), 'ok', '⌐');
    updateHUD(); save();
  }
  function updateWeaponDrops(dt) {
    if (state.loc !== 'street') { weaponDrops = []; return; }
    for (const d of weaponDrops) {
      d.age += dt;
      if (!driving && d.age < d.life && Math.hypot(player.x - d.x, player.y - d.y) < 12) {
        const n = d.kind === 'rocket' ? 2 : d.kind === 'smg' ? 18 : 8;
        grantWeapon(d.kind, n);
        d.age = d.life + 1;
      }
    }
    weaponDrops = weaponDrops.filter(d => d.age < d.life);
  }
  function cycleWeapon() {
    const owned = ['pistol', 'smg', 'rocket'].filter(k => (state.ammo && state.ammo[k] > 0));
    if (!owned.length) { toast(T('weapon.none'), '', '·'); return; }
    const i = owned.indexOf(state.weapon);
    state.weapon = owned[(i + 1) % owned.length];
    AUDIO.sfx('select');
    toast(T('weapon.equipped', { name: weaponLabel(state.weapon), n: state.ammo[state.weapon] }), '', '⌐');
    updateHUD(); save();
  }
  function tryFireWeapon() {
    const k = state.weapon;
    if (!k || !state.ammo || state.ammo[k] <= 0) return false;
    state.ammo[k]--;
    attackKind = 'shoot';
    attackAnim = 0.16;
    attackCool = k === 'rocket' ? 0.8 : k === 'smg' ? 0.17 : 0.3;
    const dx = player.dir === 'right' ? 1 : player.dir === 'left' ? -1 : 0;
    const dy = player.dir === 'down' ? 1 : player.dir === 'up' ? -1 : 0;
    const speed = k === 'rocket' ? 132 : k === 'smg' ? 290 : 260;
    const dmg = k === 'rocket' ? 3 : k === 'smg' ? 1 : 2;
    playerShots.push({
      kind: k, x: player.x + dx * 9, y: player.y - 7 + dy * 7,
      vx: dx * speed, vy: dy * speed, dmg,
      radius: k === 'rocket' ? 26 : 0, age: 0,
      life: k === 'rocket' ? 2.8 : 1.1
    });
    AUDIO.sfx(k === 'rocket' ? 'rocket' : k === 'smg' ? 'smg' : 'pistol');
    if (state.ammo[k] <= 0) {
      state.weapon = null;
      for (const nk of ['rocket', 'smg', 'pistol']) if (state.ammo[nk] > 0) { state.weapon = nk; break; }
      toast(T('weapon.empty', { name: weaponLabel(k) }), '', '·');
    }
    updateHUD(); save();
    return true;
  }
  function explodePlayerShot(x, y, radius, dmg) {
    playerShots.push({ kind: 'boom', x, y, age: 0, life: 0.45, radius });
    AUDIO.sfx('boom');
    if (!window.GAME_TRAFFIC) return;
    for (const w of window.GAME_TRAFFIC.walkers) {
      if (!w.visible || w.dead || Math.hypot(w.x - x, w.y - y) > radius) continue;
      const res = window.GAME_TRAFFIC.hitWalker(w, dmg, x, y);
      if (res === 'knock') dropWalkerCash(w, false);
      if (res === 'dead') { dropWalkerCash(w, true); scheduleAmbulance(w); }
    }
    if (window.GAME_POLICE) {
      for (const u of window.GAME_POLICE.units) {
        if (u.kind !== 'foot' || u.down > 0 || Math.hypot(u.x - x, u.y - y) > radius) continue;
        if (window.GAME_POLICE.hitCop(u, dmg, x, y) === 'down') dropCopWeapon(u);
      }
    }
    if (state.wanted === 0) startWanted(player.x, player.y);
  }
  function updatePlayerShots(dt) {
    if (state.loc !== 'street') { playerShots = []; return; }
    for (const s of playerShots) {
      s.age += dt;
      if (s.kind === 'boom') continue;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const solid = solidAt(Math.floor(s.x / TILE), Math.floor(s.y / TILE));
      if (solid) {
        if (s.kind === 'rocket') explodePlayerShot(s.x, s.y, s.radius, s.dmg);
        s.age = s.life + 1;
        continue;
      }
      if (s.kind === 'rocket') {
        let hit = false;
        if (window.GAME_TRAFFIC) {
          for (const w of window.GAME_TRAFFIC.walkers) {
            if (w.visible && !w.dead && Math.hypot(w.x - s.x, w.y - s.y) < 10) { hit = true; break; }
          }
        }
        if (window.GAME_POLICE) {
          for (const u of window.GAME_POLICE.units) {
            if (Math.hypot(u.x - s.x, u.y - s.y) < 12) { hit = true; break; }
          }
        }
        if (hit) {
          explodePlayerShot(s.x, s.y, s.radius, s.dmg);
          s.age = s.life + 1;
        }
        continue;
      }
      let hit = false;
      if (window.GAME_TRAFFIC) {
        let best = null;
        for (const w of window.GAME_TRAFFIC.walkers) {
          if (!w.visible || w.dead || Math.hypot(w.x - s.x, w.y - s.y) > 12) continue;
          if (!best || Math.hypot(w.x - s.x, w.y - s.y) < best.d) best = { w, d: Math.hypot(w.x - s.x, w.y - s.y) };
        }
        if (best) {
          const res = window.GAME_TRAFFIC.hitWalker(best.w, s.dmg, s.x - s.vx * 0.05, s.y - s.vy * 0.05);
          if (res === 'knock') dropWalkerCash(best.w, false);
          if (res === 'dead') { dropWalkerCash(best.w, true); scheduleAmbulance(best.w); }
          hit = true;
        }
      }
      if (!hit && window.GAME_POLICE) {
        for (const u of window.GAME_POLICE.units) {
          if (u.kind !== 'foot' || u.down > 0 || Math.hypot(u.x - s.x, u.y - s.y) > 13) continue;
          if (window.GAME_POLICE.hitCop(u, s.dmg, s.x - s.vx * 0.05, s.y - s.vy * 0.05) === 'down') dropCopWeapon(u);
          hit = true;
          break;
        }
      }
      if (hit) {
        s.age = s.life + 1;
        if (state.wanted === 0) startWanted(player.x, player.y);
      }
    }
    playerShots = playerShots.filter(s => s.age < s.life);
  }
  function drawPlayerShots(t) {
    for (const s of playerShots) {
      if (s.kind === 'boom') {
        const k = s.age / s.life;
        ctx.globalAlpha = Math.max(0, 1 - k);
        const r = 5 + k * (s.radius || 24);
        ctx.fillStyle = k < 0.35 ? '#ffe8a0' : '#ff8a4a';
        ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3a2a20'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(s.x, s.y, r + 3, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (s.kind === 'rocket') {
        const ang = Math.atan2(s.vy, s.vx);
        ctx.save();
        ctx.translate(Math.round(s.x), Math.round(s.y));
        ctx.rotate(ang);
        ctx.fillStyle = '#4a5a3a'; ctx.fillRect(-5, -2, 9, 4);
        ctx.fillStyle = '#c8443b'; ctx.fillRect(4, -2, 3, 4);
        ctx.fillStyle = '#ffd98a'; ctx.fillRect(-8 - Math.random() * 2, -1, 4, 2);
        ctx.restore();
      } else {
        ctx.fillStyle = '#fff0b0';
        ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2);
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#ffb040';
        ctx.fillRect(Math.round(s.x - s.vx * 0.012), Math.round(s.y - s.vy * 0.012), 2, 2);
        ctx.globalAlpha = 1;
      }
    }
  }
  function drawWeaponDrop(c, d, t) {
    const bob = Math.sin(t * 4 + d.x * 0.1) * 1;
    const fade = d.age > 34 ? 0.4 + 0.4 * Math.sin(t * 12) : 1;
    c.save();
    c.globalAlpha = fade;
    c.translate(Math.round(d.x), Math.round(d.y + bob));
    c.globalAlpha = 0.18 + 0.08 * Math.sin(t * 4);
    ellipsePx(c, 0, 2, 11, 4, d.kind === 'rocket' ? '#ff9a6a' : '#cfe6ff');
    c.globalAlpha = fade;
    if (d.kind === 'pistol') {
      R(c, -4, -2, 7, 2, '#6a7684');
      R(c, 1, 0, 2, 3, '#3a424c');
      R(c, -3, -1, 2, 1, '#aab4c0');
    } else if (d.kind === 'smg') {
      R(c, -6, -2, 11, 2, '#3a424c');
      R(c, -3, 0, 2, 4, '#2a3038');
      R(c, 4, -1, 3, 1, '#aab4c0');
    } else {
      R(c, -7, -2, 14, 3, '#4a5a3a');
      R(c, 6, -2, 3, 3, '#c8443b');
      R(c, -8, -1, 2, 2, '#2a3038');
    }
    c.globalAlpha = Math.max(0.1, fade * 0.5);
    c.strokeStyle = '#ffe8b0';
    c.beginPath(); c.arc(0, 1, 8 + (d.age % 1) * 2, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
  function drawCopWeapon(c, u, t) {
    if (!u || u.down > 0) return;
    const dx = u.dir === 'right' ? 6 : u.dir === 'left' ? -8 : 0;
    const dy = u.dir === 'down' ? 2 : u.dir === 'up' ? -2 : 0;
    const bx = Math.round(u.x + dx), by = Math.round(u.y - 11 + dy);
    if (u.weapon === 'baton') {
      R(c, bx, by + 2, 2, 6, '#2a201a');
    } else if (u.weapon === 'pistol') {
      R(c, bx, by, 5, 2, '#1b2026');
      R(c, bx + (u.dir === 'left' ? -1 : 5), by, 2, 2, '#0d1218');
    } else if (u.weapon === 'smg') {
      R(c, bx - 1, by, 8, 2, '#1b2026');
      R(c, bx + 1, by + 2, 2, 3, '#2a3038');
      R(c, bx + (u.dir === 'left' ? -2 : 7), by, 2, 1, '#4a5a6a');
    } else {
      R(c, bx - 2, by - 2, 12, 3, '#4a5a3a');
      R(c, bx + 9, by - 2, 3, 3, '#c8443b');
      R(c, bx - 4, by - 2, 2, 3, '#2a3038');
    }
    if (u.muzzle > 0) {
      const mx = bx + (u.dir === 'left' ? -5 : 10), my = by + 1;
      c.globalAlpha = 0.5 + Math.random() * 0.4;
      R(c, mx - 2, my - 2, 5, 4, '#ffe8a0');
      c.globalAlpha = 1;
    }
  }
  function dropWalkerCash(w, all) {
    if (!w || (w.cashDropped && !all)) return;
    const base = Math.max(0, w.money || 0);
    const amount = all ? base : Math.max(5, Math.round(base * 0.7));
    if (!amount) return;
    w.cashDropped = true;
    w.money = Math.max(0, base - amount);
    const bills = Math.max(1, Math.min(4, Math.round(amount / 12)));
    let left = amount;
    for (let i = 0; i < bills; i++) {
      const value = i === bills - 1 ? left : Math.max(1, Math.round(amount / bills));
      left -= value;
      const a = Math.random() * Math.PI * 2;
      const sp = 10 + Math.random() * 24;
      cashDrops.push({
        x: w.x + Math.cos(a) * 2, y: w.y + 3 + Math.sin(a) * 2,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.55,
        value: Math.max(1, value), age: 0, life: 26
      });
    }
  }
  function updateCashDrops(dt) {
    if (state.loc !== 'street') { cashDrops = []; return; }
    let picked = 0;
    for (const d of cashDrops) {
      d.age += dt;
      const k = Math.max(0, 1 - dt * 4);
      d.x += d.vx * dt; d.y += d.vy * dt;
      d.vx *= k; d.vy *= k;
      if (!driving && d.age < d.life && Math.hypot(player.x - d.x, player.y - d.y) < 11) {
        picked += d.value;
        d.age = d.life;
      }
    }
    cashDrops = cashDrops.filter(d => d.age < d.life);
    if (picked > 0) {
      state.money += picked; state.earned += picked;
      cashPop = { x: player.x, y: player.y - 18, value: picked, age: 0 };
      AUDIO.sfx('ok');
      updateHUD(); save(); checkGoal();
    }
    if (cashPop) {
      cashPop.age += dt;
      cashPop.y -= dt * 12;
      if (cashPop.age > 1.2) cashPop = null;
    }
  }
  function lootWalker(w) {
    if (!w || w.down <= 0) return;
    const m = window.GAME_TRAFFIC ? window.GAME_TRAFFIC.lootWalker(w) : 0;
    if (m > 0) {
      earn(m, T('job.loot'));
      toast(T('walker.looted', { n: m }), 'ok', '$');
    } else {
      toast(T('walker.emptyPockets'), '', '·');
    }
    findTarget();
  }
  function tryDodge() {
    if (!canInput() || driving || sleeping || dying || !COMBAT) return;
    let dx = 0, dy = 0;
    if (keys.KeyA || keys.ArrowLeft || touchKeys.left || padKeys.left) dx--;
    if (keys.KeyD || keys.ArrowRight || touchKeys.right || padKeys.right) dx++;
    if (keys.KeyW || keys.ArrowUp || touchKeys.up || padKeys.up) dy--;
    if (keys.KeyS || keys.ArrowDown || touchKeys.down || padKeys.down) dy++;
    if (!dx && !dy) {
      if (player.dir === 'left') dx = -1;
      else if (player.dir === 'right') dx = 1;
      else if (player.dir === 'up') dy = -1;
      else dy = 1;
    }
    if (COMBAT.dodge(dx, dy)) {
      AUDIO.sfx('skid');
      player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    }
  }

  function haptic(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) { /* ignore */ }
  }
  function attack() {
    if (!canInput() || driving || sleeping || dying) return;
    if (state.ammo && (!state.weapon || (state.ammo[state.weapon] || 0) <= 0)) {
      for (const k of ['rocket', 'smg', 'pistol']) {
        if ((state.ammo[k] || 0) > 0) { state.weapon = k; break; }
      }
    }
    if (attackCool > 0) return;
    haptic(10);
    if (state.loc === 'street' && window.GAME_TRAFFIC) {
      let downed = null;
      for (const w of window.GAME_TRAFFIC.walkers) {
        if (!w.visible || w.dead || w.down <= 0) continue;
        const d = Math.hypot(player.x - w.x, player.y - w.y);
        if (d < 26 && (!downed || d < downed.d)) downed = { w, d };
      }
      if (downed) {
        const w = downed.w;
        attackCool = 0.6;
        attackAnim = 0.34;
        attackKind = 'stomp';
        if (window.GAME_TRAFFIC.finishWalker(w)) {
          dropWalkerCash(w, true);
          scheduleAmbulance(w);
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
          if (state.wanted === 0) startWanted(player.x, player.y);
          toast(T('walker.stomped'), '', '!');
        }
        findTarget(); updateHUD(); save();
        return;
      }
    }
    if (state.weapon && state.ammo && state.ammo[state.weapon] > 0) {
      if (tryFireWeapon()) { findTarget(); return; }
    }
    attackCool = 0.42;
    attackAnim = 0.25;
    attackKind = 'punch';
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
    if (state.loc !== 'street' || !window.GAME_TRAFFIC) return;
    const reach = state.melee === 'bat' ? 42 : 32;
    let best = null;
    for (const w of window.GAME_TRAFFIC.walkers) {
      if (!w.visible || w.down > 0 || w.dead) continue;
      const d = Math.hypot(player.x - w.x, player.y - w.y);
      if (d < reach && (!best || d < best.d)) best = { w, d };
    }
    if (!best) return;
    const w = best.w;
    let dmg = 1 + (state.melee === 'bat' ? 1 : 0), heavy = false;
    if (COMBAT) {
      COMBAT.registerHit();
      dmg = COMBAT.hitDamage() + (state.melee === 'bat' ? 1 : 0);
      heavy = COMBAT.isHeavy();
    }
    attackKind = state.melee === 'bat' ? 'bat' : heavy ? 'kick' : 'punch';
    attackAnim = state.melee === 'bat' ? 0.32 : heavy ? 0.38 : 0.25;
    if (heavy && window.GAME_AUDIO) window.GAME_AUDIO.sfx('bodyHit');
    const res = window.GAME_TRAFFIC.hitWalker(w, dmg, player.x, player.y);
    if (res === 'knock' || res === 'dead') dropWalkerCash(w, res === 'dead');
    if (res === 'dead') scheduleAmbulance(w);
    if (w.robber) {
      if (res === 'dead') {
        window.GAME_TRAFFIC.resolveCrime('saved');
        earn(150, T('job.help'));
        toast(T('crime.saved'), 'ok', '★');
        if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
      } else {
        toast(T('crime.hitRobber'), '', '!');
      }
    } else if (w.cower) {
      window.GAME_TRAFFIC.resolveCrime('bad');
      if (state.wanted === 0) startWanted(player.x, player.y);
      toast(T('crime.attackedVictim'), '', '!');
    } else {
      if (state.wanted === 0) startWanted(player.x, player.y);
      if (res === 'dead' || res === 'knock') toast(res === 'dead' ? T('walker.killed') : T('walker.knocked'), '', '!');
    }
    findTarget();
  }

  function damagePlayer(n, type, source) {
    if (invuln > 0 || mode !== 'play' || sleeping || dying || jobIntroActive) return;
    if (COMBAT) {
      const res = COMBAT.absorb(n || 10, type || 'other');
      if (res.parried) {
        invuln = 0.6;
        AUDIO.sfx('punch');
        toast(T('combat.parry'), 'ok', '🛡');
        if (source && window.GAME_TRAFFIC && window.GAME_TRAFFIC.hitWalker) {
          source.attack = 0;
          source.windup = 0;
          window.GAME_TRAFFIC.hitWalker(source, 1, player.x, player.y);
        }
        return;
      }
      if (res.dodged) { AUDIO.sfx('skid'); return; }
      if (res.blocked) { AUDIO.sfx('punch'); }
      n = res.amount;
    }
    invuln = 1.1;
    damageFlash = 0.5;
    haptic(35);
    state.health = clamp(state.health - (n || 10), 0, 100);
    AUDIO.sfx('err');
    updateHUD(); save();
    if (state.health <= 0) die();
  }
  function startFaint() {
    if (fainting || !window.GAME_FAINT || !state.started) return;
    fainting = true;
    const lost = state.money <= 0 ? 0 : Math.min(state.money, Math.max(20, Math.round(state.money * 0.15)));
    overlay = 'faint';
    els.body.classList.add('modal-open');
    window.GAME_FAINT.open({
      look: currentLook(),
      amount: lost,
      onDone: () => {
        fainting = false;
        overlay = null;
        els.body.classList.remove('modal-open');
        state.money = Math.max(0, state.money - lost);
        state.energy = 30;
        state.health = Math.max(10, state.health - 8);
        addTime(120);
        updateHUD(); save(); updateHint();
        toast(lost > 0 ? T('faint.toast', { n: lost }) : T('faint.toastZero'), '', '💸');
      }
    });
  }
  function pregnancyLocked() {
    if (!state.pregnancyKnown) return false;
    toast(T('preg.easyOnly'), '', '🤰');
    return true;
  }
  function childStage() {
    if (!state.baby) return 'none';
    const d = state.day - state.babyDay;
    if (d >= 14) return 'adult';
    if (d >= 7) return 'teen';
    return 'baby';
  }
  function childLook() {
    return state.childSex === 'girl'
      ? { skin: '#f0cfb2', hair: '#3a2418', hairStyle: 'long', coat: '#d98aa8', scarf: '#fff0d8', pants: '#33414f', hatType: 'none', build: 'slim', noStar: true }
      : { skin: '#eec39a', hair: '#241a18', hairStyle: 'short', coat: '#4a6fa5', scarf: '#d9c9a3', pants: '#2f3d4d', hatType: 'none', build: 'slim', noStar: true };
  }
  function refreshApartment() {
    if (state.loc === 'apartment') build('apartment', [Math.floor(player.x / TILE), Math.floor(player.y / TILE)]);
  }
  function checkChild() {
    if (!state.baby) return;
    const stage = childStage();
    const seen = stage === 'baby' ? 0 : stage === 'teen' ? 1 : 2;
    if (seen > state.childStageSeen) {
      state.childStageSeen = seen;
      if (stage === 'teen') toast(T('child.grewTeen', { name: state.childName }), 'ok', '🧒');
      else if (stage === 'adult') toast(T('child.grewAdult', { name: state.childName }), 'ok', '🎓');
      refreshApartment();
    }
    if (state.day > state.childCareDay) {
      const days = Math.min(7, state.day - state.childCareDay);
      state.childCareDay = state.day;
      const withRobert = state.childWithRobertUntil > state.day;
      if (state.childWithRobertUntil && state.childWithRobertUntil <= state.day) {
        state.childWithRobertUntil = 0;
        toast(T('child.fromRobert', { name: state.childName }), 'ok', '🏠');
      }
      state.childCare = clamp(state.childCare - (withRobert ? 4 : (state.childSick ? 18 : 12)) * days, 0, 100);
      state.childMood = clamp(state.childMood + (withRobert ? 3 : state.childCare >= 60 ? 2 : state.childCare < 25 ? -4 : 0) * days, 0, 100);
      if (!withRobert) {
        if (state.childSick) {
          toast(T('child.stillSick', { name: state.childName }), '', '🤒');
        } else if (state.childCare < 20 && stage !== 'baby' && Math.random() < 0.5) {
          state.childSick = true;
          toast(T('child.sick', { name: state.childName }), '', '🤒');
        } else if (state.childCare <= 0) toast(T('child.cry', { name: state.childName }), '', '😢');
        else if (state.childCare < 30) toast(T('child.sad', { name: state.childName, n: Math.round(state.childCare) }), '', '😕');
      }
      if (state.childBirthday && state.day >= state.childBirthday) {
        state.childBirthday = state.day + 7;
        state.childMood = clamp(state.childMood + 12, 0, 100);
        state.childCare = clamp(state.childCare + 10, 0, 100);
        state.romance = clamp((state.romance || 0) + 3, 0, 100);
        toast(T('child.birthday', { name: state.childName }), 'ok', '🎂');
      }
      const visit = state.childChoice === 'moscow' && state.babyDay && (state.day - state.babyDay) % 10 === 0;
      if (visit) {
        state.childVisitDay = state.day;
        toast(T('child.visit', { name: state.childName }), 'ok', '🚕');
        refreshApartment();
      } else if (state.childVisitDay && state.day > state.childVisitDay) {
        state.childVisitDay = 0;
        refreshApartment();
      }
      if (state.childChoice === 'moscow' && state.day >= (state.childLetterDay || state.babyDay) + 4) {
        state.childLetterDay = state.day;
        state.childLetters = (state.childLetters || 0) + 1;
        toast(T('child.letter' + (((state.childLetters - 1) % 3) + 1), { name: state.childName }), 'ok', '✉');
      } else if (state.childChoice === 'stay' && stage !== 'baby' && Math.random() < 0.35) {
        toast(T('child.hug', { name: state.childName }), 'ok', '❤');
      }
    }
  }
  function startPregnancyTest() {
    if (overlay) return;
    if (!window.GAME_PREGNANCY) {
      if (window.GAME_LAZY) window.GAME_LAZY.ensure('pregnancy').then(ok => { if (ok) startPregnancyTest(); });
      return;
    }
    overlay = 'pregnancy';
    els.body.classList.add('modal-open');
    window.GAME_PREGNANCY.open({
      look: currentLook(),
      onDone: () => {
        overlay = null;
        els.body.classList.remove('modal-open');
        state.pregnancyKnown = true;
        applyOutfit();
        updateHUD(); save(); updateHint();
        toast(T('preg.found'), 'ok', '🤰');
      }
    });
  }
  function startBirth() {
    if (overlay) return;
    if (!window.GAME_BIRTH) {
      if (window.GAME_LAZY) window.GAME_LAZY.ensure('birth').then(ok => { if (ok) startBirth(); });
      return;
    }
    overlay = 'birth';
    els.body.classList.add('modal-open');
    window.GAME_BIRTH.open({
      look: currentLook(),
      onDone: () => {
        overlay = null;
        els.body.classList.remove('modal-open');
        state.pregnant = false;
        state.pregnancyKnown = false;
        state.pregnantDay = 0;
        state.baby = true;
        state.babyDay = state.day;
        state.childSex = Math.random() < 0.5 ? 'boy' : 'girl';
        state.childName = state.childSex === 'boy'
          ? ['Тимур', 'Рустам', 'Марат', 'Артём'][Math.floor(Math.random() * 4)]
          : ['Айгуль', 'Гульназ', 'Алиса', 'Лейла'][Math.floor(Math.random() * 4)];
        state.childCare = 100;
        state.childCareDay = state.day;
        state.childStageSeen = 0;
        state.childChoice = '';
        state.childMood = 80;
        state.childGifts = 0;
        state.childBirthday = state.day + 7;
        state.childVisitDay = 0;
        state.childWithRobertUntil = 0;
        state.romance = clamp((state.romance || 0) + 20, 0, 100);
        state.health = clamp(state.health + 10, 0, 100);
        state.energy = Math.max(50, state.energy);
        applyOutfit();
        if (state.loc === 'apartment') build('apartment', [Math.floor(player.x / TILE), Math.floor(player.y / TILE)]);
        updateHUD(); save(); updateHint();
        toast(T('preg.born'), 'ok', '👶');
      }
    });
  }
  function checkPregnancy() {
    if (!state.pregnant || state.inPrison) return;
    if (!state.pregnancyKnown) {
      if (state.day >= state.pregnantDay + 2) startPregnancyTest();
      return;
    }
    if (!state.baby && state.day >= state.pregnantDay + 7) startBirth();
  }
  function die() {
    if (dying) return;
    dying = true;
    if (driving) {
      state.carX = car.x; state.carY = car.y; state.carAngle = car.angle;
      driving = false;
      car.speed = 0;
    }
    if (dialog.active) closeDialog();
    hideSheets();
    els.body.classList.remove('modal-open');
    overlay = null;
    const d = load();
    const good = d && d.started && Number(d.health) > 0;
    toast(T('death.reload'), '', '☠');
    AUDIO.sfx('err');
    els.fade.classList.add('on');
    setTimeout(() => {
      if (good) {
        applySave(d);
        build(state.loc);
      } else {
        state.health = 50;
        state.energy = Math.max(40, state.energy);
        state.hunger = Math.max(35, state.hunger);
        state.wanted = 0;
        if (window.GAME_POLICE) window.GAME_POLICE.clear();
        changeLocation('apartment', [11, 10]);
      }
      dying = false;
      els.fade.classList.remove('on');
      updateHUD(); updateHint();
      toast(T('death.wake'), '', '☾');
    }, 900);
  }

  /* ------------------------------ доставка ------------------------------ */
  function startCourier(introDone) {
    if (pregnancyLocked()) return;
    if (state.loc !== 'street') { toast(T('courier.needCity'), '', '!'); return; }
    if (courier) { toast(T('courier.already'), '', '!'); return; }
    if (state.energy < 15) { toast(T('toast.needEnergy'), '', '⚡'); return; }
    if (!introDone) {
      runJobIntro('courier', () => startCourier(true), { title: T('hub.courier'), sub: T('hub.courierDesc') });
      return;
    }
    const coop = courierCoop;
    courierCoop = false;
    useEnergy(15);
    addTime(90);
    const pickups = D.COURIER_SPOTS.filter(s => s.kind === 'pickup');
    const drops = D.COURIER_SPOTS.filter(s => s.kind === 'drop');
    const orders = [];
    let lastDrop = '';
    for (let i = 0; i < 3; i++) {
      const pickup = pickups[Math.floor(Math.random() * pickups.length)];
      let drop = null, guard = 0;
      do {
        drop = drops[Math.floor(Math.random() * drops.length)];
        guard++;
      } while ((drop.id === pickup.id || (drop.id === lastDrop && drops.length > 1)) && guard < 30);
      const dist = Math.hypot((pickup.x - drop.x) * TILE, (pickup.y - drop.y) * TILE);
      const vip = Math.random() < 0.15;
      const pay = Math.round((120 + dist * 0.22) * (coop ? 1.35 : 1) * (vip ? 2.2 : 1) / 10) * 10;
      orders.push({ pickup, drop, pay, vip });
      lastDrop = drop.id;
    }
    courier = { orders, index: 0, phase: 'pickup', time: coop ? 140 : 110, total: 0, done: 0, failed: 0, lastKey: '', coop };
    waypoint = null;
    if (overlay) hideSheets();
    if (locTimer) clearTimeout(locTimer);
    els.locationCard.hidden = true;
    els.courier.hidden = false;
    updateCourierHud();
    toast(T('courier.started'), 'ok', '▣');
    AUDIO.sfx('open');
    save();
  }
  function startTaxiJob() {
    if (pregnancyLocked()) return;
    if (!state.carActive) { toast(T('taxiJob.needCar'), '', '🚕'); return; }
    if (state.loc !== 'street') { toast(T('courier.needCity'), '', '!'); return; }
    if (courier) { toast(T('courier.already'), '', '!'); return; }
    if (state.energy < 12) { toast(T('toast.needEnergy'), '', '⚡'); return; }
    useEnergy(12);
    addTime(60);
    const pickups = D.COURIER_SPOTS.filter(s => s.kind === 'pickup');
    const drops = D.COURIER_SPOTS.filter(s => s.kind === 'drop');
    const names = [T('taxiJob.p1'), T('taxiJob.p2'), T('taxiJob.p3'), T('taxiJob.p4'), T('taxiJob.p5')];
    const orders = [];
    for (let i = 0; i < 3; i++) {
      const pickup = pickups[Math.floor(Math.random() * pickups.length)];
      let drop = null, guard = 0;
      do { drop = drops[Math.floor(Math.random() * drops.length)]; guard++; } while (drop.id === pickup.id && guard < 30);
      const dist = Math.hypot((pickup.x - drop.x) * TILE, (pickup.y - drop.y) * TILE);
      const vip = Math.random() < 0.15;
      const pay = Math.round((210 + dist * 0.26) * (vip ? 2.2 : 1) / 10) * 10;
      orders.push({ pickup, drop, pay, vip, name: names[i % names.length] });
    }
    courier = { kind: 'taxi', orders, index: 0, phase: 'pickup', time: 95, total: 0, done: 0, failed: 0, lastKey: '', coop: false };
    waypoint = null;
    if (overlay) hideSheets();
    if (locTimer) clearTimeout(locTimer);
    els.locationCard.hidden = true;
    els.courier.hidden = false;
    updateCourierHud();
    toast(T('taxiJob.started'), 'ok', '🚕');
    AUDIO.sfx('open');
    save();
  }
  function courierInteract() {
    if (!courier) return;
    const o = courier.orders[courier.index];
    if (!o) return;
    if (courier.phase === 'pickup') {
      courier.phase = 'drop';
      courier.time = Math.min(120, courier.time + 40);
      AUDIO.sfx('ok');
      toast(courier.kind === 'taxi' ? T('taxiJob.picked', { name: o.name }) : T('courier.picked', { name: locSpot(o.pickup, 'name') }), 'ok', courier.kind === 'taxi' ? '🚕' : '▣');
      if (o.vip) toast(T('courier.vip'), 'ok', '★');
      updateCourierHud();
    } else {
      const tip = courier.time > 45 ? (courier.kind === 'taxi' ? 90 : 60) : 0;
      const pay = o.pay + tip;
      courier.total += pay;
      courier.done++;
      jobPay(pay, courier.kind === 'taxi' ? T('job.taxi') : T('job.courier'), 1);
      if (courier.kind === 'taxi') state.taxiDone = (state.taxiDone || 0) + 1;
      if (courier.coop && window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.active) {
        const cut = Math.round(pay * 0.35);
        if (cut > 0) {
          window.GAME_WORLDCOOP.share({ amount: cut, reason: 'courier' });
          toast(T('coop.shareOut', { n: cut }), 'ok', '🤝');
        }
      }
      AUDIO.sfx('level');
      toast(courier.kind === 'taxi' ? T('taxiJob.dropped', { n: pay, name: o.name, place: locSpot(o.drop, 'name') }) : T('courier.delivered', { n: pay, name: locSpot(o.drop, 'name') }), 'ok', '✓');
      courier.index++;
      if (courier.index >= courier.orders.length) finishCourier();
      else {
        courier.phase = 'pickup';
        courier.time = courier.coop ? 140 : courier.kind === 'taxi' ? 95 : 110;
        toast(courier.kind === 'taxi' ? T('taxiJob.next') : T('courier.next'), '', '▣');
        updateCourierHud();
      }
    }
    save();
  }
  function failOrder() {
    if (!courier) return;
    courier.failed++;
    courier.index++;
    AUDIO.sfx('err');
    toast(T('courier.failed'), '', '!');
    if (courier.index >= courier.orders.length) finishCourier();
    else {
      courier.phase = 'pickup';
      courier.time = courier.coop ? 140 : 110;
      updateCourierHud();
    }
    save();
  }
  function finishCourier() {
    if (!courier) return;
    const done = courier.done, failed = courier.failed, total = courier.total;
    const wasTaxi = courier.kind === 'taxi';
    courier = null;
    els.courier.hidden = true;
    addTime(30);
    updateHUD();
    save();
    openDialog(
      wasTaxi ? T('taxiJob.dispatcher') : (I.lang === 'en' ? 'Dispatcher' : 'Диспетчер'),
      wasTaxi ? T('taxiJob.role') : (I.lang === 'en' ? 'city courier service' : 'городская доставка'),
      { skin: '#e0b08a', hair: '#3b2a20', coat: '#2f5d8a', hat: '#e8b45a', hatType: 'cap', pants: '#33414f', item: 'bag' },
      [wasTaxi ? T('taxiJob.summary', { done, failed, total }) : T('courier.summary', { done, failed, total })],
      null,
      wasTaxi ? T('taxiJob.kicker') : T('courier.kicker')
    );
  }
  function cancelCourier(silent) {
    if (!courier) return;
    courier = null;
    els.courier.hidden = true;
    if (!silent) toast(T('courier.cancelled'), '', '▣');
  }
  function updateCourierHud() {
    if (!els.courier) return;
    if (!courier) { els.courier.hidden = true; return; }
    const o = courier.orders[courier.index];
    if (!o) { els.courier.hidden = true; return; }
    const spot = courier.phase === 'pickup' ? o.pickup : o.drop;
    const key = courier.index + '|' + courier.phase + '|' + Math.ceil(courier.time);
    els.courier.hidden = false;
    if (key === courier.lastKey) return;
    courier.lastKey = key;
    els.courierTask.textContent = courier.phase === 'pickup'
      ? (courier.kind === 'taxi' ? T('taxiJob.pickupTask', { name: o.name }) : T('courier.pickupTask', { name: locSpot(spot, 'name') }))
      : (courier.kind === 'taxi' ? T('taxiJob.dropTask', { name: o.name }) : T('courier.dropTask', { name: locSpot(spot, 'name') }));
    els.courierAddress.textContent = locSpot(spot, 'address');
    els.courierProgress.textContent = T('courier.progress', { n: courier.index + 1, m: courier.orders.length });
    const sec = Math.max(0, Math.ceil(courier.time));
    els.courierTimer.textContent = timeStr(sec);
    els.courierTimer.classList.toggle('low', sec < 20);
  }
  if (els.courierCancel) els.courierCancel.addEventListener('click', () => cancelCourier(false));
  if (els.merchCancel) els.merchCancel.addEventListener('click', () => finishMerch(false));

  /* ------------------------------ sheets ------------------------------ */
  function openPause() {
    if (mode !== 'play' || overlay || dialog.active) return;
    overlay = 'pause';
    els.body.classList.add('modal-open');
    const el = document.getElementById('pauseScreen');
    if (el) el.hidden = false;
    AUDIO.sfx('open');
  }
  function openSheet(name) {
    overlay = name;
    els.body.classList.add('modal-open');
    const el = name === 'hub' ? els.hub : name === 'activity' ? els.activity : name === 'journal' ? els.journal : name === 'map' ? els.map : els.help;
    el.hidden = false;
    if (name === 'hub') renderHub();
    if (name === 'journal') renderJournal();
    if (name === 'map') renderMap();
    if (name === 'help') renderSlots();
    Object.keys(keys).forEach(k => keys[k] = false);
    Object.keys(touchKeys).forEach(k => touchKeys[k] = false);
    AUDIO.sfx('open');
  }
  function hideSheets() {
    if (!overlay) return;
    if (overlay === 'slots' && window.GAME_SLOTS && window.GAME_SLOTS.spinning) return;
    if (overlay === 'post' && window.GAME_POST && window.GAME_POST.active) window.GAME_POST.abort();
    if (overlay === 'robbery' && window.GAME_ROBBERY && window.GAME_ROBBERY.active) window.GAME_ROBBERY.abort();
    if (overlay === 'console' && window.GAME_CONSOLE && window.GAME_CONSOLE.active) window.GAME_CONSOLE.abort();
    if (overlay === 'online' && window.GAME_ONLINE && window.GAME_ONLINE.active) window.GAME_ONLINE.abort();
    if (overlay === 'resist' && window.GAME_RESIST && window.GAME_RESIST.active) window.GAME_RESIST.abort();
    if (overlay === 'faint' && window.GAME_FAINT && window.GAME_FAINT.active) window.GAME_FAINT.finish();
    if (overlay === 'pregnancy' && window.GAME_PREGNANCY && window.GAME_PREGNANCY.active) window.GAME_PREGNANCY.finish();
    if (overlay === 'birth' && window.GAME_BIRTH && window.GAME_BIRTH.active) window.GAME_BIRTH.finish();
    if (overlay === 'ring' && window.GAME_RING && window.GAME_RING.active) window.GAME_RING.abort();
    if (overlay === 'slots' && window.GAME_SLOTS && window.GAME_SLOTS.active) window.GAME_SLOTS.abort();
    if (overlay === 'roach' && window.GAME_ROACH && window.GAME_ROACH.active) { window.GAME_ROACH.abort(); roachBusy = false; }
    if (overlay === 'transit' && window.GAME_TRANSIT && window.GAME_TRANSIT.active) window.GAME_TRANSIT.abort();
    [els.hub, els.activity, els.journal, els.map, els.help, document.getElementById('achScreen'), document.getElementById('weddingScreen'), document.getElementById('heistScreen'), document.getElementById('albumScreen'), document.getElementById('albumView'), document.getElementById('postScreen'), document.getElementById('robberyScreen'), document.getElementById('beachScreen'), document.getElementById('prisonScreen'), document.getElementById('consoleScreen'), document.getElementById('onlineScreen'), document.getElementById('justiceScreen'), document.getElementById('resistScreen'), document.getElementById('ringScreen'), document.getElementById('faintScreen'), document.getElementById('pregnancyScreen'), document.getElementById('birthScreen'), document.getElementById('touchTutorial'), document.getElementById('finaleScreen'), document.getElementById('slotsScreen'), document.getElementById('roachScreen'), document.getElementById('transitScreen'), document.getElementById('pauseScreen')].forEach(e => { if (e) e.hidden = true; });
    overlay = null; els.body.classList.remove('modal-open');
    AUDIO.sfx('close');
    updateHint();
  }

  /* ------------------------------ hub ------------------------------ */
  let hubTab = 'work';
  function openHub(tab) {
    if (overlay) return;
    hubTab = tab || 'work';
    openSheet('hub');
  }
  function renderHub() {
    els.hubTabs.innerHTML = '';
    [['work', T('hub.work')], ['study', T('hub.study')], ['shop', T('hub.shop')]].forEach(([k, label]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hub-tab' + (hubTab === k ? ' on' : ''); b.textContent = label;
      b.addEventListener('click', () => { hubTab = k; renderHub(); });
      els.hubTabs.appendChild(b);
    });
    els.hubHint.textContent = T('hub.energy', { n: Math.round(state.energy) }) + ' · ' + T('hub.hint');
    els.hubBody.innerHTML = '';
    const add = (title, desc, label, fn, disabled, note) => {
      const card = document.createElement('div'); card.className = 'hub-card';
      const info = document.createElement('div'); info.className = 'hub-info';
      const h = document.createElement('strong'); h.textContent = title;
      const p = document.createElement('p'); p.textContent = desc;
      info.appendChild(h); info.appendChild(p);
      if (note) { const n = document.createElement('span'); n.className = 'hub-note'; n.textContent = note; info.appendChild(n); }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small primary'; b.textContent = label; b.disabled = !!disabled; b.addEventListener('click', fn);
      card.appendChild(info); card.appendChild(b);
      els.hubBody.appendChild(card);
    };
    if (hubTab === 'work') {
      add(T('hub.salon'), T('hub.salonDesc'), state.salon === 'hired' ? T('hub.salonShift') : T('hub.salonTrial'), () => { hideSheets(); startMakeup(state.salon === 'hired' ? 'shift' : 'trial'); }, state.energy < (state.salon === 'hired' ? 30 : 15), T('hub.jobEnergy', { n: state.salon === 'hired' ? 30 : 15 }));
      add(T('hub.freelance'), T('hub.freelanceDesc'), T('hub.buy'), () => { hideSheets(); startMakeup('freelance'); }, state.energy < 12, T('hub.jobEnergy', { n: 12 }));
      add(T('hub.photo'), T('hub.photoDesc'), T('hub.start'), () => { hideSheets(); startMakeup('photo'); }, state.clients < 3 || state.energy < 18, state.clients < 3 ? T('hub.photoLocked') : T('hub.jobEnergy', { n: 18 }));
      add(T('hub.hacker'), T('hub.hackerDesc'), T('sidejob.start'), () => { hideSheets(); startSideJob({ mode: 'sequence', intro: 'hacker', title: T('hub.hacker'), text: T('hub.hackerDesc'), rounds: 1, payPerHit: 1000, energy: 20, time: 120, label: T('job.hacker'), hard: true }); }, state.pregnancyKnown || state.energy < 20, state.pregnancyKnown ? T('preg.easyOnly') : T('hub.jobEnergy', { n: 20 }));
      add(T('hub.courier'), T('hub.courierDesc'), T('courier.start'), () => { hideSheets(); startCourier(); }, state.pregnancyKnown || state.energy < 15 || state.loc !== 'street', state.pregnancyKnown ? T('preg.easyOnly') : state.loc !== 'street' ? T('courier.needCity') : T('hub.jobEnergy', { n: 15 }));
      if (courierCoopNear()) {
        add(T('coop.courier'), T('coop.courierDesc'), T('courier.start'), () => { hideSheets(); courierCoop = true; startCourier(); }, state.pregnancyKnown || state.energy < 15 || state.loc !== 'street', state.pregnancyKnown ? T('preg.easyOnly') : state.loc !== 'street' ? T('courier.needCity') : T('hub.jobEnergy', { n: 15 }));
      }
      add(T('hub.cashier'), T('hub.cashierDesc'), state.loc === 'store' ? T('store.cashier') : T('map.guide'), () => {
        hideSheets();
        if (state.loc === 'store') startStoreShift('cashier');
        else {
          waypoint = { x: 92, y: 28, name: T('map.store') };
          toast(T('store.goTo'), 'ok', '➤');
        }
      }, state.energy < 20, state.loc !== 'store' ? T('store.goTo') : T('hub.jobEnergy', { n: 20 }));
      add(T('hub.bar'), T('hub.barDesc'), T('sidejob.start'), () => { hideSheets(); startSideJob({ mode: 'timing', intro: 'bar', title: T('hub.bar'), text: T('hub.barDesc'), rounds: 3, payPerHit: 150, energy: 20, time: 90, label: T('job.bar') }); }, state.energy < 20, T('hub.jobEnergy', { n: 20 }));
      add(T('hub.mine'), T('hub.mineDesc'), T('activity.startShift'), () => { hideSheets(); startMineShift(); }, state.pregnancyKnown || state.energy < 35, state.pregnancyKnown ? T('preg.easyOnly') : T('hub.jobEnergy', { n: 35 }));
      add(T('hub.taxi'), T('hub.taxiDesc'), T('sidejob.start'), () => { hideSheets(); startSideJob({ mode: 'timing', intro: 'taxi', title: T('hub.taxi'), text: T('hub.taxiDesc'), rounds: 3, payPerHit: 180, energy: 20, time: 90, label: T('job.taxi'), hard: true }); }, state.pregnancyKnown || !state.driver || state.energy < 20, state.pregnancyKnown ? T('preg.easyOnly') : !state.driver ? T('toast.drivingLocked') : T('hub.jobEnergy', { n: 20 }));
      add(T('taxi.call'), T('taxi.callDesc'), T('taxi.call'), () => { hideSheets(); openActivity('taxiDest'); }, state.loc !== 'street' || driving || taxi || state.money < TAXI_FARE, state.loc !== 'street' ? T('taxi.needStreet') : state.money < TAXI_FARE ? T('taxi.noMoney') : '');
      add(T('hub.police'), T('hub.policeDesc'), T('sidejob.start'), () => { hideSheets(); startSideJob({ mode: 'timing', intro: 'police', title: T('hub.police'), text: T('hub.policeDesc'), rounds: 3, payPerHit: 300, energy: 25, time: 120, label: T('job.police'), hard: true }); }, state.pregnancyKnown || !state.police || state.energy < 25, state.pregnancyKnown ? T('preg.easyOnly') : !state.police ? T('hub.policeLocked') : T('hub.jobEnergy', { n: 25 }));
    } else if (hubTab === 'study') {
      add(T('hub.drivingSchool'), T('hub.drivingSchoolDesc'), state.courseDriving ? T('hub.certDone') : T('hub.buy'), () => {
        if (state.courseDriving) return;
        if (spend(300)) { state.courseDriving = true; save(); toast(T('toast.course'), 'ok', '✓'); renderHub(); }
      }, state.money < 300 || state.courseDriving, state.courseDriving ? T('hub.certDone') : '$300');
      add(T('hub.drivingExam'), T('hub.drivingExamDesc'), T('hub.start') || T('sidejob.start'), () => {
        if (!state.courseDriving) { toast(T('hub.lockedLicense'), '', '!'); return; }
        hideSheets(); startExam('driving');
      }, !state.courseDriving || state.driver, state.driver ? T('hub.licenseYes') : '');
      add(T('hub.shootingCourse'), T('hub.shootingCourseDesc'), state.courseShooting ? T('hub.certDone') : T('hub.buy'), () => {
        if (state.courseShooting) return;
        if (spend(200)) { state.courseShooting = true; save(); toast(T('toast.course'), 'ok', '✓'); renderHub(); }
      }, state.money < 200 || state.courseShooting, state.courseShooting ? T('hub.certDone') : '$200');
      add(T('hub.shootingExam'), T('hub.shootingExamDesc'), T('sidejob.start'), () => {
        if (!state.courseShooting) { toast(T('hub.lockedLicense'), '', '!'); return; }
        hideSheets(); startExam('shooting');
      }, !state.courseShooting || state.weaponLicense, state.weaponLicense ? T('hub.licenseYes') : '');
      add(T('hub.policeAcademy'), T('hub.policeAcademyDesc'), T('hub.policeTraining', { n: state.policeTraining + 1 }), () => {
        if (state.police) return;
        if (!useEnergy(20)) return;
        addTime(120); state.policeTraining++;
        if (state.policeTraining >= 3) { state.police = true; toast(T('toast.academyDone'), 'ok', '★'); }
        else toast(T('toast.academy', { n: state.policeTraining }), 'ok', '✓');
        updateHUD(); save(); renderHub();
      }, state.police || state.energy < 20, state.police ? T('hub.licenseYes') : T('hub.jobEnergy', { n: 20 }));
    } else {
      add(T('hub.food'), '+35', T('hub.buy'), () => { if (!spend(35)) return; state.hunger = clamp(state.hunger + 35, 0, 100); updateHUD(); save(); toast(T('toast.eat'), 'ok', '✚'); renderHub(); }, state.money < 35);
      add(T('hub.medicine'), '+30', T('hub.buy'), () => { if (!spend(80)) return; state.health = clamp(state.health + 30, 0, 100); updateHUD(); save(); toast(T('toast.heal'), 'ok', '✚'); renderHub(); }, state.money < 80);
      add(T('hub.energyDrink'), '+40', T('hub.buy'), () => {
        if (!spend(120)) return;
        state.energy = clamp(state.energy + 40, 0, 100);
        addTime(10); updateHUD(); save();
        toast(T('toast.energy', { n: Math.round(state.energy) }), 'ok', '⚡');
        renderHub();
      }, state.money < 120 || state.energy >= 100, state.energy >= 100 ? T('hub.fullEnergy') : T('hub.noMoney'));
      add(T('hub.scrap'), '+1', T('hub.buy'), () => { if (!spend(80)) return; state.scrap++; updateHUD(); save(); renderHub(); }, state.money < 80);
      add(T('hub.mask'), '$300', state.mask ? T('hub.owned') : T('hub.buy'), () => {
        if (state.mask) return;
        if (spend(300)) { state.mask = true; toast(T('hub.maskBought'), 'ok', '🎭'); save(); renderHub(); }
      }, state.mask || state.money < 300, state.mask ? T('hub.owned') : '');
      add(T('hub.lockpick'), '$200', T('hub.buy'), () => {
        if (state.lockpick >= 9) return;
        if (spend(200)) { state.lockpick++; toast(T('hub.lockpickBought'), 'ok', '🗝'); save(); renderHub(); }
      }, state.money < 200 || state.lockpick >= 9, T('hub.lockpickHave', { n: state.lockpick }));
      add(T('hub.drill'), '$700', T('hub.buy'), () => {
        if (state.drill >= 9) return;
        if (spend(700)) { state.drill++; toast(T('hub.drillBought'), 'ok', '🛠'); save(); renderHub(); }
      }, state.money < 700 || state.drill >= 9, T('hub.drillHave', { n: state.drill }));
      add(T('hub.car'), '$3000', garageFreeSlot() < 0 ? T('car.garageFull') : T('hub.buy'), () => {
        if (!state.driver) { toast(T('toast.drivingLocked'), '', '!'); return; }
        const slot = garageFreeSlot();
        if (slot < 0) { toast(T('car.garageFull'), '', '!'); return; }
        if (spend(3000)) {
          state.garage.push({ type: 'soviet', color: '#c9a06a', slot });
          state.carStolen = false;
          syncCar();
          toast(T('toast.car'), 'ok', '★');
          toast(T('car.parked'), 'ok', '▣');
          save(); renderHub();
        }
      }, garageFreeSlot() < 0 || !state.driver || state.money < 3000, !state.driver ? T('toast.drivingLocked') : garageFreeSlot() < 0 ? T('car.garageFull') : '');
    }
  }

  /* ------------------------------ jobs / exams ------------------------------ */
  function pickClients(n) {
    const all = window.GAME_MAKEUP.clients.slice();
    const out = [];
    for (let i = 0; i < n; i++) out.push(all[Math.floor(Math.random() * all.length)]);
    return out;
  }
  function startMakeup(kind, introDone) {
    const cost = kind === 'shift' ? 30 : kind === 'trial' ? 15 : kind === 'photo' ? 18 : 12;
    if (state.energy < cost) { toast(T('toast.needEnergy'), '', '⚡'); return; }
    if (kind === 'photo' && state.clients < 3) { toast(T('toast.photoLocked'), '', '!'); return; }
    if (!introDone) {
      runJobIntro('makeup', () => startMakeup(kind, true), { title: T('makeup.title'), sub: T('hub.salon') });
      return;
    }
    const count = kind === 'shift' ? 3 : 1;
    state.energy = clamp(state.energy - cost, 0, 100);
    addTime(kind === 'shift' ? 120 : 60);
    overlay = 'makeup'; els.body.classList.add('modal-open');
    window.GAME_MAKEUP.open({
      clients: pickClients(count),
      onDone: (res) => {
        overlay = null; els.body.classList.remove('modal-open');
        const mult = kind === 'photo' ? 2 : 1;
        const pay = Math.round(res.totalPay * mult);
        state.clients += res.clients;
        state.skill++;
        if (kind === 'trial') {
          if (res.avg >= 60) {
            state.salon = 'hired';
            toast(T('makeup.hired'), 'ok', '★');
            if ((Number(state.storyStep) || 0) === 1) storyAdvance(2, 200);
          } else toast(T('makeup.trialFail'), '', '!');
        }
        if ((Number(state.storyStep) || 0) === 2 && state.clients - (state.storyClientBase || 0) >= 3) {
          storyAdvance(3, 350);
        }
        jobPay(pay, T('job.makeup'), Math.round((res.avg || 0) / 35));
        updateHUD(); save(); checkGoal();
      },
      onExit: () => { overlay = null; els.body.classList.remove('modal-open'); updateHint(); }
    });
  }
  function startSideJob(opts, introDone) {
    if (opts.hard && pregnancyLocked()) return;
    if (state.energy < (opts.energy || 0)) { toast(T('toast.needEnergy'), '', '⚡'); return; }
    if (!introDone && opts.intro !== false) {
      runJobIntro(opts.intro || 'default', () => startSideJob(opts, true), { title: opts.title, sub: opts.text });
      return;
    }
    state.energy = clamp(state.energy - (opts.energy || 0), 0, 100);
    addTime(opts.time || 60);
    overlay = 'sidejob'; els.body.classList.add('modal-open');
    window.GAME_SIDEJOB.open({
      mode: opts.mode, title: opts.title, text: opts.text,
      rounds: opts.rounds || 3, payPerHit: opts.payPerHit || 0,
      onDone: (res) => {
        overlay = null;
        els.body.classList.remove('modal-open');
        if (opts.onDone) opts.onDone(res);
        if (res.pay) jobPay(res.pay, opts.label || '', res.hits || 0);
        else if (opts.payPerHit > 0) jobPenalty();
        if (opts.mode === 'sequence' && res.hits === 0) toast(T('toast.examFail'), '', '!');
        updateHUD(); save(); checkGoal();
      },
      onExit: () => { overlay = null; els.body.classList.remove('modal-open'); updateHint(); }
    });
  }
  function startExam(which) {
    startSideJob({
      mode: 'timing', intro: 'exam', title: which === 'driving' ? T('hub.drivingExam') : T('hub.shootingExam'),
      text: which === 'driving' ? T('hub.drivingExamDesc') : T('hub.shootingExamDesc'),
      rounds: 3, payPerHit: 0, energy: 15, time: 90,
      onDone: (res) => {
        if (res.passed) {
          if (which === 'driving') { state.driver = true; toast(T('toast.license', { name: T('hub.drivingExam') }), 'ok', '★'); }
          else { state.weaponLicense = true; toast(T('toast.license', { name: T('hub.shootingExam') }), 'ok', '★'); }
        } else toast(T('toast.examFail'), '', '!');
        updateHUD(); save();
      }
    });
  }

  /* ------------------------------ journal ------------------------------ */
  function renderJournal() {
    const row = (title, val) => '<div class="jrow"><span>' + title + '</span><strong>' + val + '</strong></div>';
    const need = (label, val, col) => '<div class="jneed"><span>' + label + '</span><i><b style="width:' +
      Math.max(0, Math.min(100, val)) + '%;background:' + col + '"></b></i><strong>' + Math.round(val) + '</strong></div>';
    els.journalBody.innerHTML =
      '<div class="jgoal"><span>' + T('journal.goal') + '</span><strong>' + T('journal.goalText') + '</strong>' +
      '<div class="jbar"><i style="width:' + Math.min(100, state.money / GOAL * 100) + '%"></i></div>' +
      '<small>' + fmtMoney(savings()) + ' / $50 000</small></div>' +
      '<div class="jneeds">' +
      need(T('journal.health'), state.health, '#ff7070') +
      need(T('journal.energy'), state.energy, '#ffc45a') +
      need(T('journal.hunger'), state.hunger, '#c98a52') +
      '</div>' +
      '<div class="jgrid">' +
      row(T('journal.money'), fmtMoney(state.money)) +
      row(T('journal.bank'), fmtMoney(state.bank)) +
      row(T('journal.earnedTotal'), fmtMoney(state.earned)) +
      row(T('journal.savings'), fmtMoney(savings())) +
      row(T('journal.clients'), state.clients) + row(T('journal.days'), state.day) +
      row(T('journal.season'), T('season.' + seasonOf(state.day))) +
      row(T('journal.rent'), fmtMoney(state.rentDue || 0)) +
      row(T('journal.expenses'), fmtMoney(livingCost())) +
      row(T('journal.jobRep'), Math.round(state.jobRep || 0) + '%') +
      row(T('journal.jobShifts'), state.jobShifts || 0) +
      (state.businessPending > 0 ? row(T('journal.businessPending'), fmtMoney(state.businessPending)) : '') +
      '</div>' +
      (state.baby || state.pregnancyKnown
        ? '<h3>' + T('journal.family') + '</h3><p id="journalFamily">' +
          (state.baby
            ? T('journal.child', { name: state.childName || '—', stage: T('child.stage_' + childStage()), place: T(state.childChoice === 'moscow' ? 'child.placeMoscow' : 'child.placeHome') }) + ' · ' + T('journal.mood', { n: Math.round(state.childMood) })
            : T('journal.pregnant', { n: Math.max(1, state.day - state.pregnantDay + 1) })) + '</p>'
        : '') +
      '<h3>' + T('journal.job') + '</h3>' +
      '<p>' + (state.salon === 'hired' ? T('journal.jobSalon') : T('journal.jobNone')) + '</p>' +
      (() => {
        const si = storyInfo();
        return '<h3>' + T('journal.story') + '</h3><div class="jstory"><strong>' + si.title + '</strong><p>' + si.text + '</p>' + (si.progress ? '<small>' + si.progress + '</small>' : '') + '</div>';
      })() +
      (state.barQuest ? (() => {
        const q = barQuestInfo();
        const t = q && q.targets[state.barQuest.index];
        const extra = state.barQuest.stage === 'return' ? T('bar.returnToBar') : (t ? barQuestLabel(t) : '');
        return '<h3>' + T('bar.activeQuest') + '</h3><p>' + (q ? barQuestName(q) : '') + ' · ' + extra + '</p>';
      })() : '') +
      '<h3>' + T('journal.licenses') + '</h3>' +
      '<div class="jgrid">' +
      row(T('journal.driver'), state.driver ? T('journal.yes') : T('journal.no')) +
      row(T('journal.weapon'), state.weaponLicense ? T('journal.yes') : T('journal.no')) +
      row(T('journal.police'), state.police ? T('journal.yes') : T('journal.no')) +
      row(T('journal.car'), hasCar() ? (T('journal.yes') + (state.garage.length ? ' · ' + state.garage.length : '')) : T('journal.no')) +
      row(T('journal.gun'), state.gun || T('journal.no')) +
      row(T('journal.scrap'), state.scrap) +
      row(T('journal.corruption'), Math.round(state.corruption || 0) + '%') +
      row(T('journal.romance'), Math.round(state.romance || 0) + '%') +
      '</div>' +
      '<h3>' + T('journal.ach', { n: (state.ach || []).length, m: ACH.length }) + '</h3>' +
      '<div class="jgrid">' +
      ACH.map(([id]) => {
        const got = (state.ach || []).indexOf(id) >= 0;
        const p = got ? null : achProgress(id);
        const val = got ? T('ach.done') : p ? p[0] + ' / ' + p[1] : '';
        return '<div class="jrow"><span>' + (got ? '🏆 ' : '🔒 ') + T('ach.' + id) + '</span><strong>' + val + '</strong></div>';
      }).join('') +
      '</div>';
  }

  /* ------------------------------ achievements ------------------------------ */
  let achFilter = 'all';
  const ACH_TITLES = [
    [40, 'ach.title5'],
    [30, 'ach.title4'],
    [20, 'ach.title3'],
    [10, 'ach.title2'],
    [0, 'ach.title1']
  ];
  function achTitleKey(n) {
    for (const [need, key] of ACH_TITLES) if (n >= need) return key;
    return 'ach.title1';
  }
  function renderAchievements() {
    const list = document.getElementById('achList');
    const summary = document.getElementById('achSummary');
    if (!list || !summary) return;
    const got = state.ach || [];
    const points = got.length * 10;
    const level = 1 + Math.floor(points / 100);
    summary.innerHTML = T('ach.summary', {
      n: got.length, m: ACH.length, points, level,
      title: T(achTitleKey(got.length))
    });
    const ids = ACH.map(x => x[0]).filter(id => {
      const has = got.indexOf(id) >= 0;
      return achFilter === 'all' || (achFilter === 'got' ? has : !has);
    });
    list.innerHTML = ids.map(id => {
      const has = got.indexOf(id) >= 0;
      const p = has ? null : achProgress(id);
      const pct = has ? 100 : p ? Math.round(p[0] / p[1] * 100) : 0;
      const val = has ? T('ach.done') : p ? p[0] + ' / ' + p[1] : '';
      return '<div class="ach-card ' + (has ? 'got' : 'locked') + '">' +
        '<div class="ach-name"><span>' + (has ? '🏆 ' : '🔒 ') + T('ach.' + id) + '</span><em>' + val + '</em></div>' +
        '<small>' + T('ach.' + id + '.hint') + '</small>' +
        '<span class="ach-bar"><b style="width:' + pct + '%"></b></span>' +
        '</div>';
    }).join('');
    ['all', 'got', 'locked'].forEach(k => {
      const b = document.getElementById('achFilter' + k.charAt(0).toUpperCase() + k.slice(1));
      if (b) b.classList.toggle('active', achFilter === k);
    });
  }
  function openAchievements() {
    const el = document.getElementById('achScreen');
    if (!el) return;
    if (overlay) hideSheets();
    overlay = 'achievements';
    els.body.classList.add('modal-open');
    el.hidden = false;
    renderAchievements();
  }

  /* ------------------------------ album ------------------------------ */
  let albumIndex = -1;
  function renderAlbum() {
    const grid = document.getElementById('albumGrid');
    const souv = document.getElementById('albumSouvenirs');
    if (!grid || !souv) return;
    const photos = state.photos || [];
    grid.innerHTML = photos.length
      ? photos.map((p, idx) => ({ p, idx })).reverse().map(({ p, idx }) => '<button type="button" class="album-shot" data-i="' + idx + '"><img src="' + p.u + '" alt=""><span>' + (p.c || ('#' + p.d + (p.l ? ' · ' + p.l : ''))) + '</span></button>').join('')
      : '<div class="album-empty">' + T('album.noPhotos') + '</div>';
    grid.onclick = e => {
      const b = e.target.closest('.album-shot');
      if (!b) return;
      const p = photos[Number(b.getAttribute('data-i'))];
      if (!p) return;
      albumIndex = Number(b.getAttribute('data-i'));
      const view = document.getElementById('albumView');
      const img = document.getElementById('albumViewImg');
      if (!view || !img) return;
      img.src = p.f || p.u;
      view.hidden = false;
      overlay = 'albumView';
      els.body.classList.add('modal-open');
    };
    souv.innerHTML = SOUVENIRS.map(id => {
      const got = (state.souvenirs || []).indexOf(id) >= 0;
      return '<div class="album-souvenir ' + (got ? 'got' : '') + '">' + (got ? '★ ' : '☆ ') + T('souvenir.' + id) + '</div>';
    }).join('');
  }
  function openAlbum() {
    const el = document.getElementById('albumScreen');
    if (!el) return;
    if (overlay) hideSheets();
    overlay = 'album';
    els.body.classList.add('modal-open');
    el.hidden = false;
    renderAlbum();
  }

  /* ------------------------------ map ------------------------------ */
  function poiName(p) { return I.lang === 'en' ? p.nameEn : p.name; }
  function renderMap() {
    const vRoads = D.ROADS.v;
    const hRoads = D.ROADS.h;
    let svg = '<svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid meet">';
    svg += '<rect x="0" y="0" width="120" height="80" fill="#081019"/>';
    svg += '<rect x="0" y="0" width="5" height="80" fill="#244a66"/>';
    svg += '<rect x="5" y="0" width="3" height="80" fill="#12242f"/>';
    for (const [x0, x1] of vRoads) svg += '<rect x="' + x0 + '" y="0" width="' + (x1 - x0 + 1) + '" height="80" fill="#2d333a"/>';
    for (const [y0, y1] of hRoads) svg += '<rect x="5" y="' + y0 + '" width="115" height="' + (y1 - y0 + 1) + '" fill="#2d333a"/>';
    for (const x0 of [14, 38, 62, 86]) {
      for (const y0 of [14, 36, 58]) {
        svg += '<rect x="' + x0 + '" y="' + y0 + '" width="18" height="16" fill="#10202c" stroke="#1c3342" stroke-width=".35"/>';
      }
    }
    // центр и парк
    svg += '<rect x="38" y="36" width="18" height="16" fill="#173626" stroke="#2c5a3c" stroke-width=".4"/>';
    svg += '<rect x="110" y="0" width="10" height="80" fill="#173626"/>';
    // маршрут
    if (waypoint) {
      const px = player.x / TILE, py = player.y / TILE;
      svg += '<line x1="' + px + '" y1="' + py + '" x2="' + waypoint.x + '" y2="' + waypoint.y + '" stroke="#e8b45a" stroke-width=".7" stroke-dasharray="1.4 1.2" opacity=".8"/>';
    }
    for (const d of D.DISTRICTS) {
      const cx = (d.x0 + d.x1) / 2, cy = (d.y0 + d.y1) / 2 - 3;
      const label = (I.lang === 'en' ? d.nameEn : d.name).toUpperCase();
      svg += '<text x="' + cx + '" y="' + cy + '" text-anchor="middle" fill="rgba(207,196,174,.42)" font-size="3" letter-spacing=".5" font-family="Golos Text, sans-serif">' + label + '</text>';
    }
    svg += '<text x="2.6" y="40" transform="rotate(-90 2.6 40)" text-anchor="middle" fill="rgba(127,192,217,.6)" font-size="2.6" font-family="Golos Text, sans-serif">' + (I.lang === 'en' ? 'BELAYA' : 'БЕЛАЯ') + '</text>';
    for (const p of D.POIS) {
      const cur = waypoint && waypoint.x === p.x && waypoint.y === p.y;
      svg += '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (cur ? 1.8 : 1.2) + '" fill="' + (cur ? '#ffd98a' : '#0e1926') + '" stroke="#e8b45a" stroke-width=".6"/>';
    }
    if (state.loc === 'street') {
      const px = player.x / TILE, py = player.y / TILE;
      svg += '<circle cx="' + px + '" cy="' + py + '" r="1.7" fill="#f4ead6" stroke="#c8443b" stroke-width=".7"/>';
      if (state.carActive) svg += '<rect x="' + (car.x / TILE - 1) + '" y="' + (car.y / TILE - 1) + '" width="2" height="2" fill="#5bd1c8"/>';
      if (window.GAME_POLICE && window.GAME_POLICE.active) {
        for (const u of window.GAME_POLICE.units) {
          const ux = (u.x / TILE).toFixed(1), uy = (u.y / TILE).toFixed(1);
          if (u.kind === 'car') svg += '<rect x="' + (ux - 1) + '" y="' + (uy - 0.7) + '" width="2" height="1.4" fill="#ff5a4a" stroke="#2a0f0f" stroke-width=".25"/>';
          else svg += '<circle cx="' + ux + '" cy="' + uy + '" r="1" fill="#ff8a6a" stroke="#2a0f0f" stroke-width=".25"/>';
        }
      }
    } else {
      const inside = state.loc === 'apartment' ? 'home' : state.loc === 'salon' ? 'salon' : state.loc === 'cafe' ? 'cafe' : state.loc === 'store' ? 'store' : state.loc === 'bakery' ? 'bakery' : state.loc === 'bar' ? 'bar' : 'cafe';
      const p = D.POIS.find(x => x.id === inside);
      if (p) svg += '<circle cx="' + p.x + '" cy="' + p.y + '" r="2.2" fill="none" stroke="#f4ead6" stroke-width=".8"/>';
    }
    if (waypoint) svg += '<rect x="' + (waypoint.x - 1) + '" y="' + (waypoint.y - 1) + '" width="2" height="2" fill="#ffd98a" stroke="#c8443b" stroke-width=".4"/>';
    svg += '</svg>';
    els.mapSvg.innerHTML = svg;

    els.mapList.innerHTML = '';
    const FILTERS = [
      { id: 'all', key: 'map.fAll' },
      { id: 'work', key: 'map.fWork' },
      { id: 'food', key: 'map.fFood' },
      { id: 'shop', key: 'map.fShop' },
      { id: 'fun', key: 'map.fFun' }
    ];
    const chips = document.createElement('div');
    chips.className = 'map-filters';
    for (const f of FILTERS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'map-chip' + (mapFilter === f.id ? ' active' : '');
      b.textContent = T(f.key);
      b.addEventListener('click', () => { mapFilter = f.id; renderMap(); });
      chips.appendChild(b);
    }
    els.mapList.appendChild(chips);
    if (state.wanted > 0 && window.GAME_POLICE && window.GAME_POLICE.active) {
      const info = window.GAME_POLICE.closestUnit(player.x, player.y);
      const dist = info ? Math.round(info.dist / TILE * 4) : 0;
      const distStr = info ? D.districtAt(info.unit.x, info.unit.y, I.lang) : '';
      const n = document.createElement('div');
      n.className = 'map-note danger';
      n.textContent = T('police.mapNote', { district: distStr, dist, n: Math.round((window.GAME_POLICE.escape || 0) * 100) });
      els.mapList.appendChild(n);
    }
    if (state.loc !== 'street') {
      const n = document.createElement('div');
      n.className = 'map-note';
      n.textContent = T('map.inside');
      els.mapList.appendChild(n);
    }
    if (waypoint) {
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'map-card current';
      reset.innerHTML = '<span><strong>' + T('map.route') + '</strong><small>' + waypoint.name + '</small></span><em>' + T('map.reset') + '</em>';
      reset.addEventListener('click', () => { waypoint = null; renderMap(); });
      els.mapList.appendChild(reset);
    }
    const list = D.POIS.slice().filter(p => {
      if (mapFilter === 'all') return true;
      const work = ['terminal', 'school', 'police', 'mine', 'gym'];
      const food = ['cafe', 'bakery', 'bar'];
      const shop = ['salon', 'store', 'pharmacy'];
      const fun = ['park', 'embankment', 'club', 'busstop', 'metro'];
      if (mapFilter === 'work') return work.includes(p.id);
      if (mapFilter === 'food') return food.includes(p.id);
      if (mapFilter === 'shop') return shop.includes(p.id);
      if (mapFilter === 'fun') return fun.includes(p.id);
      return true;
    });
    if (state.loc === 'street') {
      list.sort((a, b) => Math.hypot(a.x * TILE - player.x, a.y * TILE - player.y) - Math.hypot(b.x * TILE - player.x, b.y * TILE - player.y));
    }
    for (const p of list) {
      const b = document.createElement('button'); b.type = 'button';
      const active = waypoint && waypoint.x === p.x && waypoint.y === p.y;
      b.className = 'map-card' + (active ? ' current' : '');
      const dist = state.loc === 'street' ? Math.round(Math.hypot(p.x * TILE - player.x, p.y * TILE - player.y) / TILE * 4) : null;
      b.innerHTML = '<span><strong>' + poiName(p) + '</strong><small>' + (dist != null ? T('map.distance', { n: dist }) : T('map.poi')) + '</small></span><em>' + (active ? T('map.here') : T('map.guide')) + '</em>';
      b.addEventListener('click', () => {
        if (state.loc !== 'street') { toast(T('map.inside'), '', '!'); return; }
        waypoint = { x: p.x, y: p.y, name: poiName(p) };
        hideSheets();
        toast(T('map.routeSet', { name: poiName(p) }), 'ok', '➤');
      });
      els.mapList.appendChild(b);
    }
  }

  /* ------------------------------ ending ------------------------------ */
  function resolveEnding() {
    if (state.badFinal || state.inPrison) return 'prison';
    if (state.robertLeft) return 'airport';
    if (state.prisonEscaped) return 'escape';
    if ((state.badPoints || 0) >= 2) return 'crime';
    return 'good';
  }
  function playBadEnding() {
    state.finished = true;
    state.alignment = 'bad';
    state.storyStep = 5;
    save();
    showEnding('prison');
  }
  function showEnding(forceKind) {
    const kind = forceKind || resolveEnding();
    if (kind === 'good' && !window.GAME_BEACH && window.GAME_LAZY) {
      window.GAME_LAZY.ensure('beach').then(ok => { if (ok) showEnding(forceKind); });
      return;
    }
    if (kind === 'prison' && !window.GAME_PRISON && window.GAME_LAZY) {
      window.GAME_LAZY.ensure('prison').then(ok => { if (ok) showEnding(forceKind); });
      return;
    }
    if ((kind === 'crime' || kind === 'escape' || kind === 'airport') && !window.GAME_FINALE && window.GAME_LAZY) {
      window.GAME_LAZY.ensure('finale').then(ok => { if (ok) showEnding(forceKind); });
      return;
    }
    mode = 'ending'; overlay = 'ending';
    els.body.classList.add('modal-open');
    if (kind === 'good' && window.GAME_BEACH) {
      document.getElementById('beachScreen').hidden = false;
      window.GAME_BEACH.open(() => showCertificate(kind));
      return;
    }
    if (kind === 'prison' && window.GAME_PRISON) {
      document.getElementById('prisonScreen').hidden = false;
      window.GAME_PRISON.open(() => showCertificate(kind));
      return;
    }
    if ((kind === 'crime' || kind === 'escape' || kind === 'airport') && window.GAME_FINALE) {
      document.getElementById('finaleScreen').hidden = false;
      window.GAME_FINALE.open(kind, () => showCertificate(kind));
      return;
    }
    showCertificate(kind);
  }
  function showCertificate(kind) {
    const k = kind || resolveEnding();
    mode = 'ending'; overlay = 'ending';
    els.body.classList.add('modal-open');
    document.getElementById('beachScreen').hidden = true;
    document.getElementById('prisonScreen').hidden = true;
    document.getElementById('finaleScreen').hidden = true;
    els.ending.hidden = false;
    const setKey = (id, key) => {
      const el = document.getElementById(id);
      if (el) el.setAttribute('data-i18n', key);
    };
    setKey('certEyebrow', 'ending.eyebrow');
    setKey('certTitle', 'ending.' + k + '.certTitle');
    setKey('certLead', 'ending.' + k + '.certLead');
    setKey('certEpilogue', 'ending.' + k + '.epilogue');
    if (window.UFA_I18N) window.UFA_I18N.applyStatic();
    els.certStats.innerHTML =
      '<div><strong>$' + Math.floor(state.earned) + '</strong><span>' + T('cert.stamps') + '</span></div>' +
      '<div><strong>' + state.clients + '</strong><span>' + T('cert.knowledge') + '</span></div>' +
      '<div><strong>' + state.day + '</strong><span>' + T('cert.souvenirs') + '</span></div>' +
      '<div><strong>$' + Math.floor(state.money) + '</strong><span>' + T('cert.minutes') + '</span></div>';
    els.certFrom.textContent = I.lang === 'en' ? 'With love, Robert ♥' : 'С любовью, Роберт ♥';
    const ng = document.getElementById('btnCertNG');
    if (ng) {
      ng.hidden = savings() < GOAL;
      ng.textContent = T('cert.ng') + ' ' + ((state.ngPlus || 0) + 1);
    }
    AUDIO.sfx('level');
  }
  function closeEnding() {
    if (window.GAME_BEACH && window.GAME_BEACH.active) window.GAME_BEACH.abort();
    if (window.GAME_PRISON && window.GAME_PRISON.active) window.GAME_PRISON.abort();
    if (window.GAME_FINALE && window.GAME_FINALE.active) window.GAME_FINALE.abort();
    els.ending.hidden = true;
    document.getElementById('beachScreen').hidden = true;
    document.getElementById('prisonScreen').hidden = true;
    document.getElementById('finaleScreen').hidden = true;
    overlay = null; els.body.classList.remove('modal-open'); mode = 'play';
    updateHint();
  }

  function startNGPlus() {
    if (savings() < GOAL) return;
    const keep = {
      ach: (state.ach || []).slice(),
      clothes: (state.clothes || []).slice(),
      hairStyle: state.hairStyle || 'long',
      ngPlus: (state.ngPlus || 0) + 1
    };
    closeEnding();
    state = fresh();
    state.started = true;
    state.ach = keep.ach;
    state.clothes = keep.clothes;
    state.hairStyle = keep.hairStyle;
    state.ngPlus = keep.ngPlus;
    state.money = START_MONEY + keep.ngPlus * 500;
    state.saveVersion = 2;
    applyOutfit();
    els.title.hidden = true;
    els.body.classList.remove('is-title');
    mode = 'play';
    build('apartment');
    updateHUD(); save();
    toast(T('cert.ngStart', { n: keep.ngPlus, bonus: keep.ngPlus * 500 }), 'ok', '✨');
  }
  /* ------------------------------ title / start ------------------------------ */
  function updateTitle() {
    els.btnContinue.hidden = !hasSave();
    els.btnNew.classList.toggle('primary', !hasSave());
  }
  function startNew(withIntro) {
    if (withIntro !== false && window.GAME_INTRO && !window.GAME_INTRO.active) {
      // вступительный ролик: Гонконг → перелёт → Уфа
      els.btnNew.disabled = true;
      window.GAME_INTRO.start(() => { els.btnNew.disabled = false; beginNew(); });
      return;
    }
    beginNew();
  }
  function beginNew() {
    state = fresh(); state.started = true; storyGoalNotified = false; applyOutfit();
    smsTimer = 45; smsNagTimer = 0;
    hideSheets(); els.ending.hidden = true;
    els.title.hidden = true; els.body.classList.remove('is-title');
    els.fade.classList.add('on'); mode = 'play';
    setTimeout(() => {
      build('apartment');
      els.fade.classList.remove('on'); updateHUD(); save();
      setTimeout(() => openDialog(I.lang === 'en' ? 'Robert' : 'Роберт', I.lang === 'en' ? 'your boyfriend' : 'твой парень', current().npc.look, current().npc.greeting, null, T('dialogue.badge')), 700);
    }, 350);
  }
  function startContinue(loaded) {
    const d = loaded || load(); if (!d) { startNew(); return; }
    applySave(d);
    smsTimer = 90; smsNagTimer = 0;
    hideSheets(); els.ending.hidden = true;
    els.title.hidden = true; els.body.classList.remove('is-title');
    els.fade.classList.add('on'); mode = 'play';
    setTimeout(() => { build(state.loc); els.fade.classList.remove('on'); updateHUD(); save(); }, 350);
  }

  /* ------------------------------ touch / input ------------------------------ */
  function bindTouch() {
    if (!isTouch) return;
    els.body.classList.add('using-touch');
    els.touchPad.hidden = false;
    if (els.joystick && els.joystickKnob) {
      const joy = els.joystick, knob = els.joystickKnob;
      let joyOn = false, joyId = null, cx = 0, cy = 0, maxR = 36;
      const clearJoy = () => { touchKeys.up = touchKeys.down = touchKeys.left = touchKeys.right = false; };
      const applyJoy = e => {
        if (!joyOn || (joyId != null && e.pointerId !== joyId)) return;
        e.preventDefault();
        let dx = e.clientX - cx, dy = e.clientY - cy;
        const len = Math.hypot(dx, dy);
        if (len > maxR) { dx = dx / len * maxR; dy = dy / len * maxR; }
        knob.style.transform = 'translate(' + Math.round(dx) + 'px,' + Math.round(dy) + 'px)';
        const dead = maxR * 0.24;
        const nx = Math.abs(dx) < dead ? 0 : dx;
        const ny = Math.abs(dy) < dead ? 0 : dy;
        touchKeys.left = nx < 0;
        touchKeys.right = nx > 0;
        touchKeys.up = ny < 0;
        touchKeys.down = ny > 0;
      };
      const endJoy = e => {
        if (e && joyId != null && e.pointerId !== joyId) return;
        joyOn = false; joyId = null;
        knob.style.transform = 'translate(0px,0px)';
        clearJoy();
        joy.classList.remove('active');
      };
      joy.addEventListener('pointerdown', e => {
        e.preventDefault();
        const r = joy.getBoundingClientRect();
        cx = r.left + r.width / 2;
        cy = r.top + r.height / 2;
        maxR = r.width * 0.34;
        joyOn = true; joyId = e.pointerId;
        joy.classList.add('active');
        try { joy.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        applyJoy(e);
      });
      joy.addEventListener('pointermove', applyJoy);
      joy.addEventListener('pointerup', endJoy);
      joy.addEventListener('pointercancel', endJoy);
      joy.addEventListener('lostpointercapture', endJoy);
      window.addEventListener('blur', () => endJoy());
    }
    els.touchAction.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (dialog.active) advanceDialog();
      else if (overlay) { /* handled by sheet */ }
      else tryInteract();
      setTimeout(() => els.touchAction.classList.remove('pressed'), 120);
    });
    if (els.touchAttack) els.touchAttack.addEventListener('pointerdown', e => {
      e.preventDefault();
      attack();
      setTimeout(() => els.touchAttack.classList.remove('pressed'), 120);
    });
    if (els.touchWeapon) els.touchWeapon.addEventListener('pointerdown', e => {
      e.preventDefault();
      cycleWeapon();
      setTimeout(() => els.touchWeapon.classList.remove('pressed'), 120);
    });
    if (els.touchBlock) {
      let touchBlocking = false;
      els.touchBlock.addEventListener('pointerdown', e => {
        e.preventDefault();
        touchBlocking = !touchBlocking;
        if (COMBAT) COMBAT.setBlock(touchBlocking);
        els.touchBlock.classList.toggle('pressed', touchBlocking);
      });
    }
    if (els.touchDodge) els.touchDodge.addEventListener('pointerdown', e => {
      e.preventDefault();
      tryDodge();
      setTimeout(() => els.touchDodge.classList.remove('pressed'), 120);
    });
  }
  window.addEventListener('keydown', e => {
    if (sleeping || jobIntroActive || e.defaultPrevented) return;
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();
    if (mode === 'title') {
      if (code === 'Enter') { if (hasSave()) startContinue(); else startNew(); }
      return;
    }
    if (code === 'Escape') {
      if (overlay === 'makeup' || overlay === 'sidejob') return;
      if (overlay === 'faint') { if (window.GAME_FAINT) window.GAME_FAINT.finish(); return; }
      if (overlay === 'pregnancy') { if (window.GAME_PREGNANCY) window.GAME_PREGNANCY.finish(); return; }
      if (overlay === 'birth') { if (window.GAME_BIRTH) window.GAME_BIRTH.finish(); return; }
      if (overlay === 'ending') { closeEnding(); return; }
      if (overlay) { hideSheets(); return; }
      if (dialog.active) { advanceDialog(); return; }
      return;
    }
    if (overlay) return;
    if (dialog.active) {
      if (code === 'Space' || code === 'KeyE' || code === 'Enter') { e.preventDefault(); advanceDialog(); }
      return;
    }
    if (code === binds.journal) { openSheet('journal'); return; }
    if (code === binds.map) { openSheet('map'); return; }
    if (code === 'KeyL') { I.toggleLang(); return; }
    if (code === binds.phone) { e.preventDefault(); if (mode !== 'title' && !overlay) openActivity('phone'); return; }
    if (code === 'KeyR') { e.preventDefault(); cycleRadio(); return; }
    if (code === 'KeyY') { e.preventDefault(); if (WORLD && WORLD.active) WORLD.chat(); return; }
    if (code === 'KeyU') { e.preventDefault(); if (WORLD && WORLD.active) WORLD.leaveWorld(); return; }
    if (code === 'KeyG' && WORLD && WORLD.active) {
      e.preventDefault();
      if (state.money >= 25) {
        WORLD.gift(25);
      } else toast(T('toast.noMoney'), '', '$');
      return;
    }
    if (WORLD && WORLD.active && /^Digit[1-4]$/.test(code)) {
      e.preventDefault();
      WORLD.emote(['wave', 'wait', 'sit', 'hug'][Number(code.slice(5)) - 1]);
      return;
    }
    if (code === binds.attack) { e.preventDefault(); attack(); return; }
    if (code === binds.block) { e.preventDefault(); if (COMBAT) COMBAT.setBlock(true); return; }
    if (code === binds.dodge) { e.preventDefault(); tryDodge(); return; }
    if (code === 'KeyQ') { e.preventDefault(); cycleWeapon(); return; }
    if (code === 'Space' || code === binds.interact || code === 'Enter') { tryInteract(); return; }
    keys[code] = true;
  });
  window.addEventListener('keyup', e => {
    keys[e.code] = false;
    if (e.code === binds.block && COMBAT) COMBAT.setBlock(false);
  });
  window.addEventListener('blur', () => {
    keys = {};
    Object.keys(touchKeys).forEach(k => touchKeys[k] = false);
    if (COMBAT) COMBAT.setBlock(false);
  });
  window.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#stage,#hudBar,.touch-pad')) e.preventDefault(); });
  window.addEventListener('worldcoop:enter', () => {
    overlay = null;
    els.body.classList.remove('modal-open');
    updateHint();
    toast(T('world.enter', { name: WORLD && WORLD.role === 'p1' ? 'Robert' : 'Alice' }), 'ok', '●');
  });
  window.addEventListener('worldcoop:peer', e => {
    const name = e && e.detail && e.detail.name ? e.detail.name : 'Robert';
    toast(T('world.online', { name }), 'ok', '●');
  });
  window.addEventListener('worldcoop:leave', () => {
    toast(T('world.left', { name: WORLD && WORLD.role === 'p1' ? 'Robert' : 'Alice' }), '', '●');
  });
  window.addEventListener('worldcoop:giftSent', e => {
    const n = e && e.detail ? e.detail.amount : 25;
    toast(T('world.giftSent', { n }), 'ok', '💸');
  });
  window.addEventListener('worldcoop:gift', e => {
    if (!e || !e.detail) return;
    const n = e.detail.amount || 25;
    const name = e.detail.name || 'Robert';
    toast(T('world.giftGot', { name, n }), 'ok', '💸');
  });
  window.addEventListener('worldcoop:questDone', e => {
    const reward = e && e.detail ? e.detail.reward : 0;
    if (!reward) return;
    state.money += reward;
    updateHUD(); save();
    toast(T('world.questReward', { n: reward }), 'ok', '🎯');
  });
  function sendTrafficSnapshot() {
    const T = window.GAME_TRAFFIC;
    if (!T || !window.GAME_WORLDCOOP || !window.GAME_WORLDCOOP.active || window.GAME_WORLDCOOP.role !== 'p1') return;
    if (state.loc !== 'street') return;
    const walkers = T.walkers.filter(w => w.visible && !w.dead).slice(0, 40).map(w => ({
      x: Math.round(w.x), y: Math.round(w.y), dir: w.dir,
      frame: w.frame ? 1 : 0, down: w.down > 0 ? 1 : 0, look: w.look
    }));
    const cars = T.cars.slice(0, 16).map(c => ({
      x: Math.round(c.x), y: Math.round(c.y),
      angle: Math.round((c.angle || 0) * 100) / 100,
      color: c.color, type: c.type
    }));
    window.GAME_WORLDCOOP.traffic({ walkers, cars });
  }
  window.addEventListener('worldcoop:traffic', e => {
    if (!e || !e.detail || !window.GAME_TRAFFIC) return;
    if (!window.GAME_WORLDCOOP || window.GAME_WORLDCOOP.role !== 'p2') return;
    if (state.loc !== 'street') return;
    window.GAME_TRAFFIC.applyRemote(e.detail);
  });
  window.addEventListener('worldcoop:heist', e => {
    const d = e && e.detail;
    if (!d || !d.action) return;
    if (d.action === 'start') {
      const openHelper = () => {
        if (!window.GAME_HEIST) {
          if (window.GAME_LAZY) window.GAME_LAZY.ensure('heist').then(ok => { if (ok) openHelper(); });
          return;
        }
        window.GAME_HEIST.open({
          role: d.role || 'lookout',
          kind: d.kind || 'store',
          onHelp: ok => heistSend({ action: 'help', role: d.role || 'lookout', success: !!ok }),
          onClose: () => {
            if (overlay === 'heist') { overlay = null; els.body.classList.remove('modal-open'); updateHint(); }
          }
        });
        if (!overlay) { overlay = 'heist'; els.body.classList.add('modal-open'); }
      };
      openHelper();
      toast(T('heist.started'), 'ok', '🤝');
    } else if (d.action === 'help') {
      if (d.success && window.GAME_ROBBERY && window.GAME_ROBBERY.active && window.GAME_ROBBERY.assist) {
        window.GAME_ROBBERY.assist(d.role || 'lookout');
      }
      if (d.success) toast(T('heist.assist', { role: T('heist.role_' + (d.role || 'lookout')) }), 'ok', '🤝');
    } else if (d.action === 'state') {
      if (window.GAME_HEIST) window.GAME_HEIST.updateState(d.state);
    } else if (d.action === 'end') {
      if (window.GAME_HEIST) window.GAME_HEIST.close();
    }
  });
  window.addEventListener('worldcoop:prison', e => {
    const d = e && e.detail;
    if (!d || !d.action) return;
    if (d.action === 'start') {
      const openHelper = () => {
        if (!window.GAME_HEIST) {
          if (window.GAME_LAZY) window.GAME_LAZY.ensure('heist').then(ok => { if (ok) openHelper(); });
          return;
        }
        window.GAME_HEIST.open({
          role: 'distract',
          kind: 'prison',
          onHelp: ok => prisonSend({ action: 'help', success: !!ok }),
          onClose: () => { if (overlay === 'heist') { overlay = null; els.body.classList.remove('modal-open'); updateHint(); } }
        });
        if (!overlay) { overlay = 'heist'; els.body.classList.add('modal-open'); }
      };
      openHelper();
      toast(T('prison.coopStart'), 'ok', '🤝');
    } else if (d.action === 'help') {
      if (d.success) {
        state.escapePlan = Math.min(100, (state.escapePlan || 0) + 25);
        toast(T('prison.coopDone', { n: Math.round(state.escapePlan) }), 'ok', '🗝');
        updateHUD(); save();
      }
      if (window.GAME_HEIST) window.GAME_HEIST.close();
      prisonSend({ action: 'end' });
    } else if (d.action === 'end') {
      if (window.GAME_HEIST) window.GAME_HEIST.close();
    }
  });
  window.addEventListener('worldcoop:pay', e => {
    const d = e && e.detail;
    const amount = Math.floor(Number(d && d.amount) || 0);
    if (amount <= 0) return;
    const paid = Math.min(Math.floor(state.money), amount);
    state.money -= paid;
    toast(T('coop.payIn', { n: paid }), '', '💸');
    updateHUD(); save();
  });
  window.addEventListener('worldcoop:share', e => {
    const d = e && e.detail;
    const amount = Math.floor(Number(d && d.amount) || 0);
    if (amount <= 0) return;
    state.money += amount;
    const reason = d && d.reason === 'courier' ? T('coop.courierShare') : T('coop.robberyShare');
    toast(T('coop.shareIn', { n: amount, reason }), 'ok', '🤝');
    updateHUD(); save();
  });
  window.addEventListener('worldcoop:ride', e => {
    const d = e && e.detail;
    if (!d || !d.loc) return;
    if (state.loc !== d.from) return;
    if (d.loc === state.loc) {
      player.x = d.x; player.y = d.y;
      player.dir = 'down'; player.moving = false; player.frame = 0;
      cam.x = clamp(player.x - W / 2, 0, Math.max(0, scene.w * TILE - W));
      cam.y = clamp(player.y - H / 2, 0, Math.max(0, scene.h * TILE - H));
      findTarget(); updateHUD(); updateHint();
    } else {
      changeLocation(d.loc, [Math.floor(d.x / TILE), Math.floor(d.y / TILE)]);
    }
    toast(T('world.rideTogether'), 'ok', '🚕');
  });
  window.addEventListener('worldcoop:enter', () => {
    if (scene) scene.npcs = scene.npcs.filter(n => n.name !== 'Роберт' && n.name !== 'Robert');
    if (window.GAME_TRAFFIC && window.GAME_WORLDCOOP && window.GAME_WORLDCOOP.role === 'p2' && state.loc === 'street') {
      window.GAME_TRAFFIC.setRemote(true);
    }
    if (!window.GAME_WORLDCOOP || window.GAME_WORLDCOOP.role !== 'p2') return;
    const nx = player.x + 26;
    if (canStand(nx, player.y)) player.x = nx;
    else if (canStand(player.x, player.y - 26)) player.y -= 26;
    else if (canStand(player.x - 26, player.y)) player.x -= 26;
  });
  window.addEventListener('worldcoop:leave', () => {
    if (window.GAME_TRAFFIC) {
      window.GAME_TRAFFIC.setRemote(false);
      if (state.loc === 'street' && scene) window.GAME_TRAFFIC.build(scene);
    }
    if (state.loc === 'apartment') build('apartment', [Math.floor(player.x / TILE), Math.floor(player.y / TILE)]);
  });
  window.addEventListener('worldcoop:wallet', e => {
    if (!e || !e.detail) return;
    const money = Math.max(0, Math.round(e.detail.money || 0));
    if (money !== state.money) {
      state.money = money;
      updateHUD(); save();
    }
  });
  window.addEventListener('worldcoop:bank', e => {
    if (!e || !e.detail) return;
    const bank = Math.max(0, Math.round(e.detail.bank || 0));
    if (bank !== state.bank) {
      state.bank = bank;
      updateHUD(); save();
      toast(T('world.bankSynced', { n: bank }), '', '🏦');
    }
  });
  window.addEventListener('worldcoop:bankDone', e => {
    if (!e || !e.detail) return;
    const reward = Math.max(0, Math.round(e.detail.reward || 0));
    toast(T('world.bankReward', { n: reward }), 'ok', '🏦');
  });
  setInterval(() => {
    if (WORLD && WORLD.active) {
      WORLD.update({ x: player.x, y: player.y, loc: state.loc, dir: player.dir, frame: player.frame, moving: player.moving, day: state.day, time: state.time, weather: state.weather, money: state.money, bank: state.bank, story: state.storyStep });
      syncPeerClock();
    }
  }, 100);
  els.canvas.addEventListener('pointerdown', e => {
    if (e.button === 2 && COMBAT && canInput()) { e.preventDefault(); COMBAT.setBlock(true); }
  });
  window.addEventListener('pointerup', e => {
    if (e.button === 2 && COMBAT) COMBAT.setBlock(false);
  });
  document.addEventListener('gesturestart', e => e.preventDefault());

  /* ------------------------------ UI events ------------------------------ */
  els.btnContinue.addEventListener('click', startContinue);
  els.btnNew.addEventListener('click', startNew);
  els.btnHow.addEventListener('click', () => openSheet('help'));
  els.btnHelp.addEventListener('click', () => { if (mode !== 'title') openSheet('help'); });
  if (els.btnPause) els.btnPause.addEventListener('click', openPause);
  const pauseResume = document.getElementById('pauseResume');
  const pauseSave = document.getElementById('pauseSave');
  const pauseHelp = document.getElementById('pauseHelp');
  if (pauseResume) pauseResume.addEventListener('click', hideSheets);
  if (pauseSave) pauseSave.addEventListener('click', () => { save(); toast(T('pause.saved'), 'ok', '💾'); });
  if (pauseHelp) pauseHelp.addEventListener('click', () => { hideSheets(); openSheet('help'); });
  els.btnJournal.addEventListener('click', () => { if (mode !== 'title') openSheet('journal'); });
  els.btnMap.addEventListener('click', () => { if (mode !== 'title') openSheet('map'); });
  if (els.btnPhone) els.btnPhone.addEventListener('click', () => { if (mode !== 'title') openActivity('phone'); });
  els.btnLang.addEventListener('click', () => I.toggleLang());
  els.btnLangTitle.addEventListener('click', () => I.toggleLang());
  els.btnSound.addEventListener('click', () => { AUDIO.toggleMute(); updateHUD(); });
  function cinemaOn() { return document.body.classList.contains('cinema'); }
  function fullscreenActive() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || cinemaOn());
  }
  function updateFullscreenBtn() {
    if (!els.btnFull) return;
    const on = fullscreenActive();
    els.btnFull.classList.toggle('active', on);
    if (els.fullIcon) els.fullIcon.textContent = on ? '⤡' : '⛶';
    const label = on ? T('hud.fullscreenExit') : T('hud.fullscreen');
    els.btnFull.title = label;
    els.btnFull.setAttribute('aria-label', label);
  }
  let cinemaExitBtn = document.getElementById('cinemaExit');
  function setCinema(on) {
    document.body.classList.toggle('cinema', !!on);
    if (cinemaExitBtn) cinemaExitBtn.hidden = !on;
    updateFullscreenBtn();
    if (on) toast(T('toast.cinemaOn'), '', '⛶');
  }
  async function toggleFullscreen() {
    const doc = document;
    const el = document.documentElement;
    if (cinemaOn()) { setCinema(false); return; }
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
      } catch (e) { /* ignore */ }
      setTimeout(updateFullscreenBtn, 60);
      return;
    }
    try {
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else setCinema(true);
    } catch (e) {
      // iOS/Safari: настоящий fullscreen недоступен — включаем кинорежим
      setCinema(true);
    }
    setTimeout(updateFullscreenBtn, 60);
  }
  if (els.btnFull) els.btnFull.addEventListener('click', toggleFullscreen);
  if (cinemaExitBtn) cinemaExitBtn.addEventListener('click', () => setCinema(false));
  document.addEventListener('fullscreenchange', updateFullscreenBtn);
  document.addEventListener('webkitfullscreenchange', updateFullscreenBtn);
  updateFullscreenBtn();
  const volMusic = document.getElementById('volMusic');
  const volSfx = document.getElementById('volSfx');
  function syncVolumes() {
    if (!window.GAME_AUDIO || !volMusic || !volSfx) return;
    const v = AUDIO.volumes;
    volMusic.value = Math.round(v.music * 100);
    volSfx.value = Math.round(v.sfx * 100);
  }
  if (volMusic) volMusic.addEventListener('input', () => { AUDIO.setMusicVolume(volMusic.value / 100); });
  if (volSfx) volSfx.addEventListener('input', () => { AUDIO.setSfxVolume(volSfx.value / 100); if (volSfx.value > 0) AUDIO.sfx('select'); });
  syncVolumes();

  const joySizeEl = document.getElementById('joySize');
  const joyOpacityEl = document.getElementById('joyOpacity');
  const joyLeftBtn = document.getElementById('joyLeft');
  const joyRightBtn = document.getElementById('joyRight');
  let joyPrefs = { size: 104, opacity: 100, side: 'left' };
  try {
    const saved = JSON.parse(localStorage.getItem('alice-ufa-joy') || 'null');
    if (saved) joyPrefs = Object.assign(joyPrefs, saved);
  } catch (e) { /* ignore */ }
  function saveJoyPrefs() {
    try { localStorage.setItem('alice-ufa-joy', JSON.stringify(joyPrefs)); } catch (e) { /* ignore */ }
  }
  function applyJoyPrefs() {
    document.documentElement.style.setProperty('--joy-size', joyPrefs.size + 'px');
    document.documentElement.style.setProperty('--joy-alpha', String(joyPrefs.opacity / 100));
    els.body.classList.toggle('joy-right', joyPrefs.side === 'right');
    if (joySizeEl) joySizeEl.value = joyPrefs.size;
    if (joyOpacityEl) joyOpacityEl.value = joyPrefs.opacity;
    if (joyLeftBtn) joyLeftBtn.classList.toggle('active', joyPrefs.side !== 'right');
    if (joyRightBtn) joyRightBtn.classList.toggle('active', joyPrefs.side === 'right');
  }
  if (joySizeEl) joySizeEl.addEventListener('input', () => { joyPrefs.size = Number(joySizeEl.value) || 104; applyJoyPrefs(); saveJoyPrefs(); });
  if (joyOpacityEl) joyOpacityEl.addEventListener('input', () => { joyPrefs.opacity = Number(joyOpacityEl.value) || 100; applyJoyPrefs(); saveJoyPrefs(); });
  if (joyLeftBtn) joyLeftBtn.addEventListener('click', () => { joyPrefs.side = 'left'; applyJoyPrefs(); saveJoyPrefs(); });
  if (joyRightBtn) joyRightBtn.addEventListener('click', () => { joyPrefs.side = 'right'; applyJoyPrefs(); saveJoyPrefs(); });
  applyJoyPrefs();

  const uiLargeBtn = document.getElementById('uiLargeBtn');
  const uiScaleEl = document.getElementById('uiScale');
  let uiScale = 100;
  try { uiScale = clamp(Number(localStorage.getItem('alice-ufa-ui-scale')) || 100, 90, 130); } catch (e) { uiScale = 100; }
  function applyUiScale() {
    document.documentElement.style.setProperty('--ui-scale', String(uiScale / 100));
    if (uiScaleEl) uiScaleEl.value = uiScale;
  }
  applyUiScale();

  // Целый масштаб пикселей: 1 пиксель игры = ровно N пикселей экрана.
  // Без этого canvas растягивался на 2.5x и спрайты "мылились".
  const stageEl = document.getElementById('stage');
  const stageWrapEl = document.getElementById('stageWrap');
  let pixelScaleRaf = 0;
  function applyPixelScale() {
    if (!stageEl || !stageWrapEl) return;
    if (document.body.classList.contains('cinema')) {
      stageEl.style.width = '';
      stageEl.style.height = '';
      stageEl.style.maxHeight = '';
      stageEl.style.aspectRatio = '';
      return;
    }
    const cs = getComputedStyle(stageWrapEl);
    const availW = stageWrapEl.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const availH = stageWrapEl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    if (availW < 200 || availH < 140) return;
    const s = clamp(Math.floor(Math.min(availW / 384, availH / 240)), 1, 2);
    const bs = getComputedStyle(stageEl);
    const bw = parseFloat(bs.borderLeftWidth) + parseFloat(bs.borderRightWidth);
    const bh = parseFloat(bs.borderTopWidth) + parseFloat(bs.borderBottomWidth);
    stageEl.style.width = (384 * s + bw) + 'px';
    stageEl.style.height = (240 * s + bh) + 'px';
    stageEl.style.maxHeight = 'none';
    stageEl.style.aspectRatio = 'auto';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = Math.round(384 * s * dpr), ch = Math.round(240 * s * dpr);
    const cv = els.canvas;
    if (cv && (cv.width !== cw || cv.height !== ch)) {
      cv.width = cw;
      cv.height = ch;
    }
    pxScale = cw / 384;
    if (ctx) ctx.imageSmoothingEnabled = false;
  }
  function queuePixelScale() {
    if (pixelScaleRaf) cancelAnimationFrame(pixelScaleRaf);
    pixelScaleRaf = requestAnimationFrame(() => { pixelScaleRaf = 0; applyPixelScale(); });
  }
  applyPixelScale();
  window.addEventListener('resize', queuePixelScale);
  window.addEventListener('orientationchange', queuePixelScale);
  if (uiScaleEl) uiScaleEl.addEventListener('input', () => {
    uiScale = clamp(Number(uiScaleEl.value) || 100, 90, 130);
    try { localStorage.setItem('alice-ufa-ui-scale', String(uiScale)); } catch (e) { /* ignore */ }
    applyUiScale();
  });
  let uiLarge = false;
  try { uiLarge = localStorage.getItem('alice-ufa-ui-large') === '1'; } catch (e) { /* ignore */ }
  function applyUiLarge() {
    els.body.classList.toggle('ui-large', uiLarge);
    if (uiLargeBtn) uiLargeBtn.textContent = T(uiLarge ? 'settings.uiNormal' : 'settings.uiLarge');
  }
  applyUiLarge();
  if (uiLargeBtn) uiLargeBtn.addEventListener('click', () => {
    uiLarge = !uiLarge;
    try { localStorage.setItem('alice-ufa-ui-large', uiLarge ? '1' : '0'); } catch (e) { /* ignore */ }
    applyUiLarge();
  });
  const touchLayoutBtn = document.getElementById('touchLayoutBtn');
  const LAYOUTS = ['standard', 'actionFirst', 'attackFirst'];
  let touchLayout = 0;
  try { touchLayout = clamp(Number(localStorage.getItem('alice-ufa-touch-layout')) || 0, 0, 2); } catch (e) { touchLayout = 0; }
  function applyTouchLayout() {
    els.body.classList.toggle('touch-layout-1', touchLayout === 1);
    els.body.classList.toggle('touch-layout-2', touchLayout === 2);
    if (touchLayoutBtn) touchLayoutBtn.textContent = T('settings.touchLayout', { name: T('layout.' + LAYOUTS[touchLayout]) });
  }
  applyTouchLayout();
  if (touchLayoutBtn) touchLayoutBtn.addEventListener('click', () => {
    touchLayout = (touchLayout + 1) % 3;
    try { localStorage.setItem('alice-ufa-touch-layout', String(touchLayout)); } catch (e) { /* ignore */ }
    applyTouchLayout();
  });
  if (window.UFA_I18N && UFA_I18N.onChange) UFA_I18N.onChange(() => { applyUiLarge(); applyTouchLayout(); });
  function keyLabel(code) {
    if (!code) return '—';
    return String(code).replace(/^Key/, '').replace(/^Digit/, '').replace('Space', 'Space');
  }
  function updateTouchLabels() {
    const map = { touchBlock: binds.block, touchDodge: binds.dodge, touchAttack: binds.attack, touchAction: binds.interact };
    for (const id in map) {
      const el = document.getElementById(id);
      if (el) el.textContent = keyLabel(map[id]).slice(0, 2);
    }
  }
  updateTouchLabels();
  function renderKeybinds() {
    const box = document.getElementById('keybindList');
    if (!box) return;
    box.innerHTML = '';
    for (const action of Object.keys(DEFAULT_BINDS)) {
      const row = document.createElement('div');
      row.className = 'keybind-row';
      const label = document.createElement('span');
      label.textContent = T('keys.' + action);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = captureBind === action ? T('keys.press') : keyLabel(binds[action]);
      btn.addEventListener('click', () => {
        captureBind = action;
        renderKeybinds();
      });
      row.appendChild(label); row.appendChild(btn); box.appendChild(row);
    }
  }
  const keybindsBtn = document.getElementById('keybindsBtn');
  const keybindList = document.getElementById('keybindList');
  if (keybindsBtn && keybindList) {
    keybindsBtn.addEventListener('click', () => {
      keybindList.hidden = !keybindList.hidden;
      if (!keybindList.hidden) renderKeybinds();
    });
  }
  window.addEventListener('keydown', e => {
    if (!captureBind) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.code === 'Escape') { captureBind = ''; renderKeybinds(); return; }
    binds[captureBind] = e.code;
    captureBind = '';
    try { localStorage.setItem('alice-ufa-keybinds', JSON.stringify(binds)); } catch (err) { /* ignore */ }
    updateTouchLabels();
    renderKeybinds();
  }, true);

  function showTouchTutorial() {
    const el = document.getElementById('touchTutorial');
    if (!el || overlay) return;
    overlay = 'tutorial';
    els.body.classList.add('modal-open');
    el.hidden = false;
  }
  function closeTouchTutorial() {
    const el = document.getElementById('touchTutorial');
    if (el) el.hidden = true;
    if (overlay === 'tutorial') overlay = null;
    els.body.classList.remove('modal-open');
    try { localStorage.setItem('alice-ufa-tutorial-v2', '1'); } catch (e) { /* ignore */ }
    updateHint();
  }
  const tutorialDoneBtn = document.getElementById('tutorialDone');
  if (tutorialDoneBtn) tutorialDoneBtn.addEventListener('click', closeTouchTutorial);

  [['achFilterAll', 'all'], ['achFilterGot', 'got'], ['achFilterLocked', 'locked']].forEach(([id, key]) => {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', () => { achFilter = key; renderAchievements(); });
  });
  const albumViewClose = document.getElementById('albumViewClose');
  const closeAlbumView = () => {
    const v = document.getElementById('albumView');
    if (v) v.hidden = true;
    if (overlay === 'albumView') overlay = null;
    els.body.classList.remove('modal-open');
    updateHint();
  };
  if (albumViewClose) albumViewClose.addEventListener('click', closeAlbumView);
  const albumCaptionBtn = document.getElementById('albumCaption');
  if (albumCaptionBtn) albumCaptionBtn.addEventListener('click', () => {
    const p = (state.photos || [])[albumIndex];
    if (!p) return;
    const v = prompt(T('album.captionPrompt'), p.c || '');
    if (v == null) return;
    p.c = String(v).slice(0, 60);
    save();
    renderAlbum();
    document.getElementById('albumViewImg').alt = p.c;
  });
  const albumDeleteBtn = document.getElementById('albumDelete');
  if (albumDeleteBtn) albumDeleteBtn.addEventListener('click', () => {
    if (albumIndex < 0) return;
    state.photos.splice(albumIndex, 1);
    albumIndex = -1;
    save();
    closeAlbumView();
    renderAlbum();
  });

  const saveSlotsEl = document.getElementById('saveSlots');
  const saveExportBtn = document.getElementById('saveExport');
  const saveImportBtn = document.getElementById('saveImport');
  const saveFileInput = document.getElementById('saveFile');
  if (saveExportBtn) saveExportBtn.addEventListener('click', () => {
    if (!state.started) return;
    try {
      const blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'alice-in-ufa-save.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      toast(T('slots.exported'), 'ok', '💾');
    } catch (e) { /* ignore */ }
  });
  if (saveImportBtn && saveFileInput) {
    saveImportBtn.addEventListener('click', () => saveFileInput.click());
    saveFileInput.addEventListener('change', () => {
      const f = saveFileInput.files && saveFileInput.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const d = JSON.parse(String(reader.result || '{}'));
          if (!d || !d.started) throw new Error('bad save');
          applySave(d);
          hideSheets();
          build(state.loc);
          updateHUD();
          save();
          toast(T('slots.imported'), 'ok', '💾');
        } catch (e) {
          toast(T('slots.badFile'), '', '!');
        }
        saveFileInput.value = '';
      };
      reader.readAsText(f);
    });
  }
  function renderSlots() {
    if (!saveSlotsEl) return;
    saveSlotsEl.innerHTML = '';
    for (let n = 1; n <= 3; n++) {
      const info = slotInfo(n);
      const row = document.createElement('div');
      row.className = 'save-slot';
      const label = document.createElement('b');
      label.textContent = T('slots.slot', { n });
      const text = document.createElement('span');
      text.textContent = info
        ? ('$' + Math.round(info.money) + ' · ' + T('slots.day') + ' ' + info.day)
        : T('slots.empty');
      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn small ghost';
      saveBtn.textContent = T('slots.save');
      saveBtn.disabled = !state.started;
      saveBtn.addEventListener('click', () => {
        if (saveToSlot(n)) { toast(T('slots.saved', { n }), 'ok', '💾'); renderSlots(); }
      });
      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'btn small ghost';
      loadBtn.textContent = T('slots.load');
      loadBtn.disabled = !info;
      loadBtn.addEventListener('click', () => {
        const data = loadSlotData(n);
        if (!data) return;
        hideSheets();
        startContinue(data);
        toast(T('slots.loaded', { n }), 'ok', '💾');
      });
      row.appendChild(label); row.appendChild(text); row.appendChild(saveBtn); row.appendChild(loadBtn);
      saveSlotsEl.appendChild(row);
    }
  }
  els.btnCertJournal.addEventListener('click', () => { closeEnding(); openSheet('journal'); });
  els.btnCertContinue.addEventListener('click', closeEnding);
  const btnCertNG = document.getElementById('btnCertNG');
  if (btnCertNG) btnCertNG.addEventListener('click', startNGPlus);
  els.dlgNext.addEventListener('click', e => { e.stopPropagation(); advanceDialog(); });
  els.dialogue.addEventListener('click', e => { if (!e.target.closest('button')) advanceDialog(); });
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => hideSheets()));
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
  document.querySelectorAll('.overlay').forEach(ov => {
    ov.addEventListener('click', e => { if (e.target === ov && ov.id !== 'endingScreen') hideSheets(); });
  });
  function loop(now) {
    const dt = Math.min(.05, lastTime ? (now - lastTime) / 1000 : .016);
    lastTime = now;
    if (mode !== 'title' && scene) {
      try { update(dt); render(now / 1000); }
      catch (err) { console.error(err); }
    }
    requestAnimationFrame(loop);
  }
  I.onChange(() => {
    cities = D.getCities(I.lang);
    if (mode === 'title') { updateTitle(); return; }
    const keep = { x: player.x, y: player.y, dir: player.dir };
    hideSheets();
    if (dialog.active) closeDialog();
    if (scene) { build(state.loc); player.x = keep.x; player.y = keep.y; player.dir = keep.dir; }
    updateHUD();
    updateFullscreenBtn();
    if (overlay === 'ending') showEnding();
  });
  function boot() {
    state = fresh(); cities = D.getCities(I.lang);
    I.applyStatic();
    bindTouch();
    updateHUD(); updateTitle();
    requestAnimationFrame(loop);
  }
  window.__UFA = {
    get state() { return state; }, get target() { return target; }, get mode() { return mode; },
    get player() { return player; },
    startNew, startContinue, earn, addTime, checkGoal,
    setPos: (x, y) => { player.x = x; player.y = y; findTarget(); },
    openHub: (tab) => openHub(tab), startMakeup, startSideJob, startCourier, startTaxiJob,
    changeLocation: (id, spawn) => changeLocation(id, spawn),
    get car() { return car; }, get driving() { return driving; },
    get courier() { return courier; }, get waypoint() { return waypoint; },
    get cam() { return cam; }, get storeShoppers() { return storeShoppers; },
    get patrons() { return patrons; },
    get staff() { return staff; },
    get npcs() { return scene ? scene.npcs : []; },
    debugClubStaffSwap: () => { clubStaffTimer = 0; for (let i = 0; i < 600; i++) updateClubStaff(0.05); },
    debugRobert: action => {
      if (!scene || !robertAI) return;
      const n = scene.npcs.find(x => x.name === 'Роберт' || x.name === 'Robert');
      if (!n) return;
      const at = { sleep: [18, 9.2], tv: [5.5, 5.4], cook: [16.5, 3.2], eat: [17, 6.2] }[action];
      if (!at) return;
      n.x = at[0]; n.y = at[1];
      robertAI.action = action;
      robertAI.moving = false;
      robertAI.target = null;
      robertAI.bubble = action === 'sleep' ? '💤' : action === 'cook' ? '🍳' : action === 'tv' ? '🎮' : '🍽';
    },
    stepPatrons: (dt) => updatePatrons(dt),
    stepOwners: (dt) => { for (let i = 0; i < 200; i++) updateNpcRoutines(dt || 0.05); },
    get combat() { return COMBAT; },
    get look() { return PLAYER_LOOK; },
    get props() { return scene ? scene.props : []; },
    get childStage() { return childStage(); },
    get touchKeys() { return touchKeys; },
    damagePlayer, tryDodge,
    setAttackCooldown: v => { attackCool = Math.max(0, Number(v) || 0); },
    saveToSlot, loadSlotData, renderSlots,
    openTransit, cycleRadio, openActivity, openCourt,
    saveNow: writeSave,
    get taxi() { return taxi; }, get ambulance() { return ambulance; }, get arrest() { return arrest; },
    giveWeapon: (k, n) => grantWeapon(k, n || 8), cycleWeapon, attack,
    get shots() { return playerShots; }, get weaponDrops() { return weaponDrops; },
    get smsNagTimer() { return smsNagTimer; }, get smsTimer() { return smsTimer; },
    get clubShout() { return clubShout; }, get clubShoutTimer() { return clubShoutTimer; },
    get snowPrints() { return snowPrints; },
    showTutorial: showTouchTutorial
  };
  boot();
})();
