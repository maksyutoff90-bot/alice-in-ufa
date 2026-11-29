/* =========================================================
   ЗНАКОМСТВО С РОССИЕЙ — движок пиксельной RPG
   ========================================================= */
(function () {
  'use strict';

  const D = window.GAME_DATA;
  const ART = window.GAME_ART;
  const AUDIO = window.GAME_AUDIO;
  const I18N = window.I18N;
  const T = (key, vars) => I18N.t(key, vars);
  let cities = D.getCities(I18N.lang);

  const W = 384, H = 240, TILE = 16;
  const SAVE_KEY = 'russia-rpg-save-v1';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  /* ------------------------------- DOM ------------------------------- */
  const $ = (id) => document.getElementById(id);
  const els = {
    body: document.body,
    hudCity: $('hudCity'), hudTag: $('hudTag'), hudXp: $('hudXp'), hudStamps: $('hudStamps'),
    hudLvl: $('hudLvl'), hudLvlName: $('hudLvlName'), hudXpBar: $('hudXpBar'), hudStampDots: $('hudStampDots'),
    hudMoney: $('hudMoney'), hudTime: $('hudTime'),
    title: $('titleScreen'), btnNew: $('btnNew'), btnContinue: $('btnContinue'), btnHow: $('btnHow'),
    locationCard: $('locationCard'), locName: $('locName'), locTag: $('locTag'),
    hint: $('hint'),
    dialogue: $('dialogue'), dlgName: $('dlgName'), dlgRole: $('dlgRole'), dlgBadge: $('dlgBadge'),
    dlgText: $('dlgText'), dlgOptions: $('dlgOptions'), dlgNext: $('dlgNext'), dlgPortrait: $('dlgPortrait'),
    toasts: $('toasts'),
    btnPassport: $('btnPassport'), btnTravel: $('btnTravel'), btnSound: $('btnSound'), btnHelp: $('btnHelp'),
    btnPhone: $('btnPhone'), btnLang: $('btnLang'), btnLangTitle: $('btnLangTitle'),
    phoneBadge: $('phoneBadge'), phoneScreen: $('phoneScreen'), phoneChat: $('phoneChat'),
    arcadeScreen: $('arcadeScreen'), gopnikScreen: $('gopnikScreen'),
    btnReels: $('btnReels'), reelBadge: $('reelBadge'), reelsScreen: $('reelsScreen'),
    phoneActions: $('phoneActions'), phoneAccept: $('phoneAccept'), phoneLater: $('phoneLater'),
    phoneClose: $('phoneClose'), phoneStatus: $('phoneStatus'), phoneTime: $('phoneTime'), phoneCaller: $('phoneCaller'),
    passportScreen: $('passportScreen'), passportList: $('passportList'),
    pXp: $('pXp'), pStamps: $('pStamps'), pFacts: $('pFacts'), pSouvenirs: $('pSouvenirs'), pRank: $('pRank'),
    travelScreen: $('travelScreen'), travelMap: $('travelMap'), travelList: $('travelList'),
    helpScreen: $('helpScreen'),
    ending: $('endingScreen'), certStats: $('certStats'), certFrom: $('certFrom'),
    btnCertPassport: $('btnCertPassport'), btnCertAgain: $('btnCertAgain'),
    trainOverlay: $('trainOverlay'), trainLabel: $('trainLabel'),
    fade: $('fade'), soundIcon: $('soundIcon'), touchPad: $('touchPad'), touchAction: $('touchAction'),
    helpTitle: $('helpTitle'), rotateHint: $('rotateHint')
  };

  /* ------------------------------- state ------------------------------- */
  function emptyProgress() {
    const o = {};
    for (const c of cities) o[c.id] = { q: [false, false], fact: false, stamp: false, souvenir: false };
    return o;
  }
  function freshState() {
    return {
      cityId: 'moscow',
      score: 0,
      progress: emptyProgress(),
      visited: {},
      introSeen: false,
      finished: false,
      finishedAt: null,
      startedAt: null,
      started: false,
      playSeconds: 0,
      chats: {},
      phoneIndex: 0,
      phoneUnread: false,
      heart: 0,
      money: 150,
      timeMinutes: 17 * 60 + 30,
      arcade: {},
      quests: {},
      reels: [],
      reelNext: 0,
      reelUnread: false
    };
  }
  let state = freshState();
  let scene = null;
  let particles = [];
  let player = { x: 0, y: 0, dir: 'down', anim: 0, moving: false, walkFrame: 0 };
  let overlayOpen = null;
  let lastTarget = null;
  let lastHintHTML = '';
  let locTimer = null;
  let stepTimer = 0;
  let lastTime = 0;
  let mode = 'title';
  let traveling = false;
  let phoneCountdown = 85;
  let gopnikCountdown = 80;
  let reelCountdown = 115;
  let phoneState = 'incoming';
  let phoneBusy = false;
  let phoneAwaitingReply = false;
  let phoneCurrentMessage = '';
  let introWasShown = false;

  /* ------------------------------- save ------------------------------- */
  function readSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !data.started) return null;
      return data;
    } catch (e) { return null; }
  }
  function saveState() {
    if (!state.started) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 1,
        cityId: state.cityId,
        score: state.score,
        progress: state.progress,
        visited: state.visited,
        introSeen: state.introSeen,
        finished: state.finished,
        finishedAt: state.finishedAt,
        startedAt: state.startedAt,
        started: state.started,
        chats: state.chats,
        phoneIndex: state.phoneIndex,
        phoneUnread: state.phoneUnread,
        heart: state.heart,
        money: state.money,
        timeMinutes: state.timeMinutes,
        arcade: state.arcade,
        quests: state.quests,
        reels: state.reels,
        reelNext: state.reelNext,
        reelUnread: state.reelUnread
      }));
    } catch (e) { /* ignore */ }
  }
  function applySave(data) {
    const st = freshState();
    st.started = true;
    st.cityId = cities.some(c => c.id === data.cityId) ? data.cityId : 'moscow';
    st.score = Math.max(0, Number(data.score) || 0);
    st.introSeen = !!data.introSeen;
    st.finished = !!data.finished;
    st.finishedAt = data.finishedAt || null;
    st.startedAt = data.startedAt || Date.now();
    st.visited = data.visited && typeof data.visited === 'object' ? data.visited : {};
    st.chats = data.chats && typeof data.chats === 'object' ? data.chats : {};
    st.phoneIndex = Math.max(0, Number(data.phoneIndex) || 0);
    st.phoneUnread = !!data.phoneUnread;
    st.heart = Math.max(0, Number(data.heart) || 0);
    st.money = data.money === undefined ? 150 : Math.max(0, Number(data.money) || 0);
    st.timeMinutes = Number.isFinite(data.timeMinutes) ? data.timeMinutes : 17 * 60 + 30;
    st.arcade = data.arcade && typeof data.arcade === 'object' ? data.arcade : {};
    st.quests = data.quests && typeof data.quests === 'object' ? data.quests : {};
    st.reels = Array.isArray(data.reels) ? data.reels : [];
    st.reelNext = Math.max(0, Number(data.reelNext) || 0);
    st.reelUnread = !!data.reelUnread;
    const prog = emptyProgress();
    if (data.progress && typeof data.progress === 'object') {
      for (const c of cities) {
        const p = data.progress[c.id];
        if (!p) continue;
        prog[c.id] = {
          q: [!!(p.q && p.q[0]), !!(p.q && p.q[1])],
          fact: !!p.fact,
          stamp: !!p.stamp,
          souvenir: !!p.souvenir
        };
      }
    }
    st.progress = prog;
    state = st;
  }
  function resetState() {
    state = freshState();
    state.started = true;
    state.startedAt = Date.now();
    state.cityId = 'moscow';
    state.visited = { moscow: true };
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  }

  /* ------------------------------- helpers ------------------------------- */
  const cityById = (id) => cities.find(c => c.id === id) || cities[0];
  const currentCity = () => cityById(state.cityId);
  const progressOf = (id) => {
    if (!state.progress[id]) state.progress[id] = { q: [false, false], fact: false, stamp: false, souvenir: false };
    return state.progress[id];
  };
  function cityQuest(city) {
    const idx = (city.visitors || []).findIndex(v => v.quest);
    if (idx < 0) return null;
    const visitor = city.visitors[idx];
    const chatId = visitor.chatId || visitor.id || (city.id + '-visitor-' + idx);
    return { visitor: Object.assign({}, visitor, { chatId }), quest: visitor.quest, status: state.quests[city.id] || 'none' };
  }
  const stampCount = () => cities.reduce((n, c) => n + (progressOf(c.id).stamp ? 1 : 0), 0);
  const factCount = () => cities.reduce((n, c) => n + (progressOf(c.id).fact ? 1 : 0), 0);
  const allStamped = () => cities.every(c => progressOf(c.id).stamp);
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isTouch = isIOS || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const actionKey = () => (els.body.classList.contains('using-touch') ? 'A' : 'E');
  if (isIOS) els.body.classList.add('ios');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const delay = (ms) => new Promise(r => setTimeout(r, ms));
  const TRAVEL_COST = 50;

  function timeString(mins) {
    const m = Math.floor(mins + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }
  function timePhase() {
    const h = ((state.timeMinutes % 1440) + 1440) % 1440 / 60;
    if (h >= 5 && h < 8) return 'morning';
    if (h >= 8 && h < 17) return 'day';
    if (h >= 17 && h < 21) return 'evening';
    return 'night';
  }
  function addMoney(n) {
    if (!n) return;
    state.money = Math.max(0, state.money + n);
    updateHUD();
    saveState();
    if (n > 0) toast('+' + n + ' ₽', 'ok', '₽');
    else toast('−' + Math.abs(n) + ' ₽', '', '₽');
  }

  function levelIndex(score) {
    let idx = 0;
    for (let i = 0; i < D.LEVELS.length; i++) if (score >= D.LEVELS[i].xp) idx = i;
    return idx;
  }
  function levelInfo() {
    const idx = levelIndex(state.score);
    const cur = D.LEVELS[idx];
    const next = D.LEVELS[idx + 1] || null;
    const pct = next ? clamp((state.score - cur.xp) / (next.xp - cur.xp), 0, 1) : 1;
    return { idx, name: I18N.levelName(idx), next, pct };
  }

  /* ------------------------------- HUD ------------------------------- */
  function updateHUD() {
    const city = currentCity();
    els.hudCity.textContent = city.name;
    els.hudCity.title = city.name;
    els.hudTag.textContent = city.tag;
    els.hudXp.textContent = state.score;
    const stamps = stampCount();
    els.hudStamps.textContent = stamps + '/8';
    if (els.hudStampDots.childElementCount !== 8) {
      els.hudStampDots.innerHTML = '<i></i>'.repeat(8);
    }
    [...els.hudStampDots.children].forEach((el, i) => el.classList.toggle('on', i < stamps));
    const li = levelInfo();
    els.hudLvlName.textContent = li.name;
    els.hudLvl.textContent = T('hud.level', { n: li.idx + 1 });
    els.hudXpBar.style.width = Math.round(li.pct * 100) + '%';
    els.hudMoney.textContent = state.money + ' ₽';
    els.hudTime.textContent = timeString(state.timeMinutes);
    const ph = timePhase();
    els.hudTime.title = T('hud.' + ph);
    const muted = AUDIO.isMuted();
    els.btnSound.classList.toggle('muted', muted);
    els.btnSound.setAttribute('aria-pressed', String(!muted));
    els.soundIcon.textContent = '♪';
    els.btnSound.title = muted ? T('hud.soundOn') : T('hud.soundOff');
    els.btnPassport.setAttribute('aria-label', T('hud.passportAria'));
    els.btnTravel.setAttribute('aria-label', T('hud.routeAria'));
    els.btnPhone.setAttribute('aria-label', T('hud.phoneAria'));
    els.btnPhone.classList.toggle('has-unread', !!state.phoneUnread);
    els.phoneBadge.hidden = !state.phoneUnread;
    els.btnReels.setAttribute('aria-label', T('hud.reelsAria'));
    els.btnReels.classList.toggle('has-unread', !!state.reelUnread);
    els.reelBadge.hidden = !state.reelUnread;
  }

  /* ------------------------------- toasts ------------------------------- */
  function toast(text, kind, icon) {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    const ico = document.createElement('span');
    ico.className = 't-ico';
    ico.textContent = icon || (kind === 'stamp' ? '◉' : kind === 'ok' ? '✦' : '•');
    const body = document.createElement('span');
    body.textContent = text;
    el.appendChild(ico);
    el.appendChild(body);
    els.toasts.appendChild(el);
    while (els.toasts.childElementCount > 3) els.toasts.firstElementChild.remove();
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 320);
    }, 3000);
  }

  /* ------------------------------- level/xp ------------------------------- */
  function addXp(amount, label) {
    const before = levelIndex(state.score);
    state.score += amount;
    const after = levelIndex(state.score);
    updateHUD();
    if (amount > 0) {
      toast(label ? T('toast.xpLabel', { n: amount, label }) : T('toast.xp', { n: amount }), 'ok', '✦');
    }
    if (after > before) {
      AUDIO.sfx('level');
      setTimeout(() => toast(T('toast.rank', { name: I18N.levelName(after) }), 'ok', '★'), 500);
    }
  }

  /* ------------------------------- scene build ------------------------------- */
  const SOLID_CHARS = '~#tpPlbxmgf';

  function buildCity(id, opts) {
    opts = opts || {};
    const city = cityById(id);
    state.cityId = city.id;
    state.visited[city.id] = true;

    const solids = new Uint8Array(D.MAP_W * D.MAP_H);
    for (let y = 0; y < city.map.length; y++) {
      for (let x = 0; x < city.map[y].length; x++) {
        const ch = city.map[y][x];
        if (SOLID_CHARS.indexOf(ch) !== -1) solids[y * D.MAP_W + x] = 1;
      }
    }
    for (const p of city.props) {
      for (let yy = p.y; yy < p.y + p.h; yy++) {
        for (let xx = p.x; xx < p.x + p.w; xx++) {
          if (xx >= 0 && yy >= 0 && xx < D.MAP_W && yy < D.MAP_H) solids[yy * D.MAP_W + xx] = 1;
        }
      }
    }

    const keeper = Object.assign({}, city.npc, { isKeeper: true, chatId: null });
    const visitors = (city.visitors || []).map((v, i) => Object.assign({}, v, {
      isKeeper: false,
      chatId: v.id || (city.id + '-visitor-' + i)
    }));

    scene = {
      city,
      ground: ART.buildGround(city),
      entities: ART.mapEntities(city),
      props: city.props.map(p => Object.assign({}, p)),
      keeper,
      npcs: [keeper].concat(visitors),
      cat: city.cat ? { x: city.cat[0], y: city.cat[1] } : null,
      birds: [],
      solids,
      drawables: []
    };
    buildDrawables();
    makeBirds(city);

    const [sx, sy] = opts.spawn || city.spawn;
    if (opts.keepPos) {
      player.x = opts.keepPos.x;
      player.y = opts.keepPos.y;
      player.dir = opts.keepPos.dir || player.dir;
    } else {
      player.x = sx * TILE + TILE / 2;
      player.y = sy * TILE + 14;
      player.dir = 'down';
    }
    player.anim = 0;
    player.moving = false;

    resetWeather();
    AUDIO.setCity(city.id);
    updateHUD();
    lastTarget = null;
    lastHintHTML = '';
    if (!opts.silent) showLocationCard();
    if (state.started) saveState();
  }

  function buildDrawables() {
    scene.drawables = [];
    for (const e of scene.entities) {
      scene.drawables.push({ kind: 'entity', ref: e, base: (e.y + 1) * TILE });
    }
    for (const p of scene.props) {
      scene.drawables.push({ kind: 'prop', ref: p, base: (p.y + p.h) * TILE });
    }
    for (const npc of scene.npcs) {
      scene.drawables.push({ kind: 'npc', ref: npc, base: npc.y * TILE + 14 });
    }
    if (scene.cat) {
      scene.drawables.push({ kind: 'cat', ref: scene.cat, base: scene.cat.y * TILE + 16 });
    }
  }

  function makeBirds(city) {
    const spots = [];
    for (let y = 4; y < 11; y++) {
      for (let x = 2; x < D.MAP_W - 2; x++) {
        if (walkableTile(x, y)) spots.push([x, y]);
      }
    }
    scene.birds = [];
    if (!spots.length) return;
    for (let i = 0; i < 3; i++) {
      const idx = (i * 37 + city.id.length * 13 + city.id.charCodeAt(0)) % spots.length;
      const [bx, by] = spots[idx];
      scene.birds.push({ x: bx * TILE + 5, y: by * TILE + 12, seed: i + city.id.length });
    }
  }

  function resetWeather() {
    const amb = scene.city.ambient;
    const count = amb === 'rain' ? 90 : amb === 'none' ? 0 : 58;
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push(makeParticle(amb, true));
    }
  }
  function makeParticle(amb, initial) {
    const p = {
      x: Math.random() * W,
      y: initial ? Math.random() * H : -6,
      spd: 0.5 + Math.random() * 0.8,
      a: 0.35 + Math.random() * 0.55,
      s: Math.random() > 0.72 ? 2 : 1,
      sway: Math.random() * Math.PI * 2
    };
    if (amb === 'leaves') p.c = ['#d9a64f', '#c8443b', '#e8b45a', '#8a9b4a'][Math.floor(Math.random() * 4)];
    if (amb === 'petals') p.c = ['#f4c3d2', '#f4ead6', '#e8a0b8'][Math.floor(Math.random() * 3)];
    return p;
  }

  /* ------------------------------- collision ------------------------------- */
  function walkableTile(tx, ty) {
    if (!scene || tx < 0 || ty < 0 || tx >= D.MAP_W || ty >= D.MAP_H) return false;
    if (scene.solids[ty * D.MAP_W + tx]) return false;
    return true;
  }
  function canStand(x, y) {
    const left = x - 5, right = x + 5, top = y - 6, bottom = y - 1;
    const pts = [[left, top], [right, top], [left, bottom], [right, bottom]];
    for (const [px, py] of pts) {
      if (!walkableTile(Math.floor(px / TILE), Math.floor(py / TILE))) return false;
    }
    // NPCs
    for (const npc of scene.npcs) {
      const nx = npc.x * TILE + 8, ny = npc.y * TILE + 12;
      if (Math.hypot(x - nx, y - ny) < 11) return false;
    }
    return true;
  }

  /* ------------------------------- update ------------------------------- */
  const keys = {};
  const touchKeys = { up: false, down: false, left: false, right: false };

  function canInput() {
    return mode === 'play' && !Dlg.active && !overlayOpen && !traveling;
  }

  let lastHudMinute = -1;
  function update(dt) {
    if (state.started && mode === 'play' && !overlayOpen) state.playSeconds += dt;
    if (state.started && mode === 'play' && !overlayOpen) {
      state.timeMinutes = (state.timeMinutes + dt * 2.0) % 1440;
      const mm = Math.floor(state.timeMinutes);
      if (mm !== lastHudMinute) {
        lastHudMinute = mm;
        updateHUD();
        if (mm % 30 === 0) saveState();
      }
    }
    if (state.started && mode === 'play' && !overlayOpen && !Dlg.active && !traveling) {
      phoneCountdown -= dt;
      if (phoneCountdown <= 0) {
        phoneCountdown = 115 + Math.random() * 55;
        triggerIncomingCall();
      }
      gopnikCountdown -= dt;
      if (gopnikCountdown <= 0) {
        gopnikCountdown = 75 + Math.random() * 80;
        const ph = timePhase();
        if (ph === 'night' || (ph === 'evening' && Math.random() < 0.45)) openGopnik();
      }
      reelCountdown -= dt;
      if (reelCountdown <= 0) {
        reelCountdown = 130 + Math.random() * 70;
        if (!overlayOpen) receiveReel();
      }
    }
    // weather
    const amb = scene ? scene.city.ambient : 'none';
    for (const p of particles) {
      if (amb === 'rain') {
        p.y += (150 + p.spd * 90) * dt;
        p.x -= 26 * dt;
        if (p.y > H + 8) { p.y = -6; p.x = Math.random() * (W + 40); }
        if (p.x < -8) p.x = W + 8;
      } else if (amb === 'snow') {
        p.y += (12 + p.spd * 22) * dt;
        p.x += Math.sin(state.playSeconds * 0.8 + p.sway) * 7 * dt;
        if (p.y > H + 4) { p.y = -3; p.x = Math.random() * W; }
      } else if (amb === 'leaves' || amb === 'petals') {
        p.y += (10 + p.spd * 14) * dt;
        p.x += Math.sin(state.playSeconds * 1.1 + p.sway) * 15 * dt;
        if (p.y > H + 4) { p.y = -3; p.x = Math.random() * W; }
        if (p.x < -4) p.x = W + 4;
        if (p.x > W + 4) p.x = -4;
      }
    }

    if (!canInput()) {
      player.moving = false;
      return;
    }

    let dx = 0, dy = 0;
    if (keys['KeyA'] || keys['ArrowLeft'] || touchKeys.left) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight'] || touchKeys.right) dx += 1;
    if (keys['KeyW'] || keys['ArrowUp'] || touchKeys.up) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown'] || touchKeys.down) dy += 1;
    const moving = dx !== 0 || dy !== 0;
    player.moving = moving;

    if (moving) {
      const len = Math.hypot(dx, dy) || 1;
      const running = keys['ShiftLeft'] || keys['ShiftRight'];
      const speed = running ? 102 : 66;
      dx /= len; dy /= len;
      if (Math.abs(dx) > Math.abs(dy)) player.dir = dx > 0 ? 'right' : 'left';
      else player.dir = dy > 0 ? 'down' : 'up';

      const nx = player.x + dx * speed * dt;
      if (canStand(nx, player.y)) player.x = nx;
      const ny = player.y + dy * speed * dt;
      if (canStand(player.x, ny)) player.y = ny;

      player.anim += dt * (running ? 10 : 7);
      player.walkFrame = Math.floor(player.anim) % 2;
      stepTimer -= dt;
      if (stepTimer <= 0) {
        stepTimer = running ? 0.24 : 0.36;
        AUDIO.sfx('step');
      }
    } else {
      player.anim = 0;
      player.walkFrame = 0;
      stepTimer = 0;
    }

    findTarget();
    updateHint();
  }

  /* ------------------------------- targeting & prompt ------------------------------- */
  const propRect = (p) => ({
    left: p.x * TILE + 4, right: (p.x + p.w) * TILE - 4,
    top: p.y * TILE + 4, bottom: (p.y + p.h) * TILE - 2
  });

  function findTarget() {
    if (!scene) { lastTarget = null; return; }
    let best = null;
    for (const npc of scene.npcs) {
      const nx = npc.x * TILE + 8, ny = npc.y * TILE + 13;
      const nd = Math.hypot(player.x - nx, player.y - ny);
      if (nd < 34 && (!best || nd < best.dist)) {
        best = {
          kind: 'npc', dist: nd, npc, city: scene.city,
          marker: { x: nx, y: npc.y * TILE - 18 },
          prompt: T('prompt.talk', { name: npc.name })
        };
      }
    }
    const qinfo = cityQuest(scene.city);
    if (qinfo && qinfo.status === 'active') {
      const qx = qinfo.quest.x * TILE + 8;
      const qy = qinfo.quest.y * TILE + 10;
      const qd = Math.hypot(player.x - qx, player.y - qy);
      if (qd < 30 && (!best || qd < best.dist)) {
        best = {
          kind: 'quest', dist: qd, quest: qinfo.quest, city: scene.city,
          marker: { x: qx, y: qinfo.quest.y * TILE - 6 },
          prompt: T('quest.prompt', { item: qinfo.quest.item })
        };
      }
    }
    for (const p of scene.props) {
      const isLandmark = !!p.landmark;
      const isStation = p.type === 'station';
      const isArcade = p.type === 'arcade';
      if (!isLandmark && !isStation && !isArcade) continue;
      const r = propRect(p);
      const cx = clamp(player.x, r.left, r.right);
      const cy = clamp(player.y, r.top, r.bottom);
      const d = Math.hypot(player.x - cx, player.y - cy);
      if (d < 32 && (!best || d < best.dist)) {
        const isArcade = p.type === 'arcade';
        const mx = isStation || isArcade ? p.x * TILE + 10 : p.x * TILE + p.w * TILE / 2;
        const my = isStation || isArcade ? p.y * TILE - 8 : (p.y + p.h) * TILE - 34;
        best = {
          kind: isArcade ? 'arcade' : isStation ? 'station' : 'landmark',
          dist: d, prop: p, city: scene.city,
          marker: { x: mx, y: my },
          prompt: isArcade ? T('arcade.playPrompt') : isStation ? T('prompt.route') : T('prompt.inspect', { title: p.title })
        };
      }
    }
    lastTarget = best;
  }

  function updateHint() {
    let html = '';
    if (lastTarget && canInput()) {
      html = '<kbd>' + actionKey() + '</kbd><span>' + lastTarget.prompt + '</span>';
    }
    if (html !== lastHintHTML) {
      lastHintHTML = html;
      els.hint.innerHTML = html;
      els.hint.hidden = !html;
    }
  }

  /* ------------------------------- dialogue engine ------------------------------- */
  const Dlg = {
    active: false, token: 0, mode: 'say', typing: false,
    full: '', shown: 0, timer: null, onAdvance: null, onPick: null,
    locked: false, speaker: null
  };

  function setBadge(key, quiz) {
    els.dlgBadge.textContent = key.indexOf('.') !== -1 ? T(key) : key;
    els.dlgBadge.classList.toggle('quiz', !!quiz);
  }

  function showNextBtn(show) {
    els.dlgNext.classList.toggle('hiddenNext', !show);
  }

  function dialogueOpen(speaker, badge, isFact) {
    Dlg.active = true;
    Dlg.token++;
    Dlg.locked = false;
    Dlg.speaker = speaker;
    els.body.classList.add('in-dialogue');
    els.dialogue.hidden = false;
    els.hint.hidden = true;
    els.dlgName.textContent = speaker.name;
    els.dlgRole.textContent = speaker.role || '';
    setBadge(badge || 'badge.talk', badge === 'badge.quiz');
    if (isFact) ART.drawFactPortrait(els.dlgPortrait);
    else ART.drawPortrait(els.dlgPortrait, speaker.look || {}, scene ? scene.city.theme.accent : '#e8b45a');
    els.dlgOptions.innerHTML = '';
    els.dlgText.textContent = '';
    showNextBtn(true);
    els.dlgNext.disabled = true;
    keys && Object.keys(keys).forEach(k => { keys[k] = false; });
    Object.keys(touchKeys).forEach(k => { touchKeys[k] = false; });
  }

  function closeDialogue() {
    if (!Dlg.active) return;
    Dlg.active = false;
    Dlg.token++;
    Dlg.mode = 'say';
    if (Dlg.timer) { clearInterval(Dlg.timer); Dlg.timer = null; }
    Dlg.typing = false;
    const adv = Dlg.onAdvance; Dlg.onAdvance = null;
    const pick = Dlg.onPick; Dlg.onPick = null;
    els.dialogue.hidden = true;
    els.body.classList.remove('in-dialogue');
    els.dlgOptions.innerHTML = '';
    if (adv) { try { adv(false); } catch (e) { /* ignore */ } }
    if (pick) { try { pick(-1); } catch (e) { /* ignore */ } }
    lastHintHTML = '';
    updateHint();
  }

  function finishTyping() {
    if (!Dlg.typing) return;
    if (Dlg.timer) { clearInterval(Dlg.timer); Dlg.timer = null; }
    Dlg.typing = false;
    els.dlgText.textContent = Dlg.full;
    els.dlgNext.disabled = false;
    if (Dlg.mode === 'say') showNextBtn(true);
  }

  function typeOut(text) {
    Dlg.mode = 'say';
    Dlg.full = text;
    Dlg.shown = 0;
    Dlg.typing = true;
    Dlg.locked = false;
    els.dlgText.textContent = '';
    els.dlgOptions.innerHTML = '';
    showNextBtn(true);
    els.dlgNext.disabled = false;
    els.dlgNext.firstElementChild.textContent = T('dialogue.next');
    if (Dlg.timer) clearInterval(Dlg.timer);
    Dlg.timer = setInterval(() => {
      Dlg.shown += 2;
      if (Dlg.shown >= text.length) {
        finishTyping();
        return;
      }
      els.dlgText.textContent = text.slice(0, Dlg.shown);
      if (Dlg.shown % 10 === 0) AUDIO.sfx('talk');
    }, 24);
  }

  function say(text) {
    return new Promise((resolve) => {
      if (!Dlg.active) { resolve(false); return; }
      Dlg.onAdvance = () => resolve(true);
      Dlg.onPick = null;
      typeOut(text);
    });
  }

  function advance() {
    if (!Dlg.active) return;
    if (Dlg.typing) { finishTyping(); return; }
    if (Dlg.mode === 'quiz') return;
    if (Dlg.onAdvance) {
      const fn = Dlg.onAdvance;
      Dlg.onAdvance = null;
      fn(true);
    }
  }

  function ask(q) {
    return new Promise((resolve) => {
      if (!Dlg.active) { resolve(-1); return; }
      Dlg.mode = 'quiz';
      Dlg.onAdvance = null;
      Dlg.onPick = (idx) => resolve(idx);
      Dlg.locked = false;
      els.dlgText.textContent = q.q;
      els.dlgOptions.innerHTML = '';
      showNextBtn(false);
      q.options.forEach((text, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dlg-opt';
        const num = document.createElement('span');
        num.className = 'num';
        num.textContent = String(i + 1);
        const label = document.createElement('span');
        label.className = 'opt-text';
        label.textContent = text;
        b.appendChild(num);
        b.appendChild(label);
        b.addEventListener('click', () => chooseOption(q, i, b));
        els.dlgOptions.appendChild(b);
      });
      const tip = document.createElement('div');
      tip.className = 'dlg-quiz-tip';
      tip.textContent = T('dialogue.chooseTip');
      els.dlgOptions.appendChild(tip);
    });
  }

  function chooseOption(q, index, btn) {
    if (Dlg.mode !== 'quiz' || Dlg.locked) return;
    Dlg.locked = true;
    const buttons = [...els.dlgOptions.querySelectorAll('.dlg-opt')];
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (i !== index) b.classList.add('dim');
    });
    const correct = index === q.correct;
    btn.classList.add(correct ? 'correct' : 'wrong');
    btn.classList.remove('dim');
    AUDIO.sfx(correct ? 'ok' : 'err');
    setTimeout(() => {
      if (!Dlg.active) return;
      Dlg.mode = 'say';
      Dlg.locked = false;
      const pick = Dlg.onPick;
      Dlg.onPick = null;
      if (pick) pick(index);
    }, correct ? 420 : 560);
  }

  /* ------------------------------- quests ------------------------------- */
  function awardStamp(city, prog) {
    prog.stamp = true;
    prog.souvenir = true;
    saveState();
    updateHUD();
    AUDIO.sfx('stamp');
    toast(T('toast.stamp', { city: city.name }), 'stamp', '◉');
    setTimeout(() => toast(T('toast.souvenir', { name: city.souvenir }), 'ok', '◈'), 420);
    addXp(5, T('label.stamp'));
    saveState();
    if (allStamped()) {
      setTimeout(() => toast(T('toast.allStamps'), 'stamp', '★'), 1300);
    }
  }

  async function talkToNpc(city, npc) {
    if (Dlg.active || overlayOpen) return;
    const prog = progressOf(city.id);
    dialogueOpen({ name: npc.name, role: npc.role, look: npc.look }, 'badge.talk');
    const token = Dlg.token;
    const alive = () => Dlg.active && Dlg.token === token;

    if (!state.introSeen) { state.introSeen = true; saveState(); }

    // финальная сцена
    if (city.id === 'moscow' && allStamped()) {
      for (const line of npc.final) {
        if (!alive()) return;
        if (!(await say(line))) return;
      }
      if (!alive()) return;
      closeDialogue();
      setTimeout(showEnding, 320);
      return;
    }

    // уже есть штамп
    if (prog.stamp) {
      const lines = (npc.after || []).slice();
      if (!allStamped()) lines.push(T('dialogue.remaining', { n: 8 - stampCount() }));
      else lines.push(T('dialogue.allStampsReturn'));
      for (const line of lines) {
        if (!alive()) return;
        if (!(await say(line))) return;
      }
      if (alive()) closeDialogue();
      return;
    }

    // знакомство
    for (const line of (npc.greeting || [])) {
      if (!alive()) return;
      if (!(await say(line))) return;
    }

    // вопросы
    for (let qi = 0; qi < npc.questions.length; qi++) {
      if (prog.q[qi]) continue;
      const q = npc.questions[qi];
      let wrongOnce = false;
      while (true) {
        if (!alive()) return;
        setBadge('badge.quiz', true);
        const pick = await ask(q);
        if (!alive()) return;
        if (pick === q.correct) {
          AUDIO.sfx('ok');
          prog.q[qi] = true;
          saveState();
          addXp(wrongOnce ? 6 : 10, T('label.answer'));
          setBadge('badge.talk', false);
          if (!(await say(q.ok))) return;
          break;
        } else if (pick === -1) {
          return;
        } else {
          wrongOnce = true;
          setBadge('badge.hint', false);
          if (!(await say(T('dialogue.wrong') + q.hint))) return;
        }
      }
    }

    if (alive() && prog.q.every(Boolean) && !prog.stamp) {
      awardStamp(city, prog);
      setBadge('badge.stamp', true);
      for (const line of (npc.outro || [])) {
        if (!alive()) return;
        if (!(await say(line))) return;
      }
      if (alive() && city.id === 'moscow' && allStamped()) {
        closeDialogue();
        setTimeout(showEnding, 450);
        return;
      }
    }

    if (alive()) closeDialogue();
  }

  async function inspectProp(prop) {
    if (Dlg.active || overlayOpen) return;
    const prog = progressOf(state.cityId);
    dialogueOpen({ name: prop.title || T('role.landmark'), role: T('role.landmark') }, 'badge.fact', true);
    const token = Dlg.token;
    const alive = () => Dlg.active && Dlg.token === token;

    if (!(await say(prop.fact))) return;
    if (!alive()) return;
    if (!prog.fact) {
      prog.fact = true;
      addXp(5, T('label.fact'));
      toast(T('toast.fact'), 'ok', '✦');
      saveState();
      if (!(await say(T('dialogue.factAdded')))) return;
    } else {
      if (!(await say(T('dialogue.factAlready')))) return;
    }
    if (alive()) closeDialogue();
  }

  async function talkToVisitor(city, visitor) {
    if (Dlg.active || overlayOpen) return;
    dialogueOpen({ name: visitor.name, role: visitor.role, look: visitor.look }, 'badge.chat');
    const token = Dlg.token;
    const alive = () => Dlg.active && Dlg.token === token;
    const count = state.chats[visitor.chatId] || 0;
    const lines = visitor.lines || [];
    const qinfo = cityQuest(city);
    const isGiver = !!(qinfo && qinfo.visitor.chatId === visitor.chatId);

    if (isGiver && qinfo.status === 'active') {
      if (!(await say(T('quest.remind', { item: qinfo.quest.item })))) return;
      if (alive()) closeDialogue();
      return;
    }
    if (isGiver && qinfo.status === 'found') {
      const base = qinfo.quest.reward || 60;
      const bonus = state.arcade[city.id] && state.arcade[city.id].best > 0 ? 30 : 0;
      const reward = base + bonus;
      state.quests[city.id] = 'done';
      addMoney(reward);
      addXp(5, T('label.quest'));
      saveState();
      if (!(await say(T('quest.thanks', { item: qinfo.quest.item, n: reward })))) return;
      if (bonus) {
        if (!alive()) return;
        if (!(await say(T('quest.arcadeBonus', { n: bonus })))) return;
      }
      toast(T('toast.questDone', { n: reward }), 'ok', '★');
      if (alive()) closeDialogue();
      return;
    }
    if (isGiver && qinfo.status === 'done') {
      if (!(await say(T('quest.after', { item: qinfo.quest.item })))) return;
      if (alive()) closeDialogue();
      return;
    }

    if (!lines.length) { closeDialogue(); return; }
    if (count === 0 && visitor.hello) {
      if (!(await say(visitor.hello))) return;
    }
    if (!alive()) return;
    if (!(await say(lines[count % lines.length]))) return;
    if (!alive()) return;
    state.chats[visitor.chatId] = count + 1;
    if (count === 0) addXp(2, T('label.chat'));

    if (isGiver && qinfo.status === 'none') {
      if (!(await say(T('quest.ask', { item: qinfo.quest.item })))) return;
      state.quests[city.id] = 'active';
      toast(T('toast.questNew', { item: qinfo.quest.item }), 'ok', '◇');
      saveState();
    }
    if (alive()) closeDialogue();
  }

  function tryInteract() {
    if (!canInput()) return;
    const t = lastTarget;
    if (!t) return;
    if (t.kind === 'npc') {
      const fn = t.npc.isKeeper ? talkToNpc : talkToVisitor;
      fn(t.city, t.npc).catch(err => { console.error(err); closeDialogue(); });
    } else if (t.kind === 'landmark') {
      inspectProp(t.prop).catch(err => { console.error(err); closeDialogue(); });
    } else if (t.kind === 'station') {
      openOverlay('travel');
    } else if (t.kind === 'arcade') {
      openArcade();
    } else if (t.kind === 'quest') {
      const city = currentCity();
      const q = cityQuest(city);
      if (!q || q.status !== 'active') return;
      state.quests[city.id] = 'found';
      saveState();
      AUDIO.sfx('ok');
      toast(T('toast.questFound', { item: q.quest.item }), 'ok', '◇');
    }
  }

  function receiveReel() {
    if (!window.GAME_REELS) return;
    const id = (state.reelNext || 0) % window.GAME_REELS.total;
    state.reelNext = (state.reelNext || 0) + 1;
    state.reels = state.reels || [];
    state.reels.push(id);
    state.reelUnread = true;
    saveState();
    updateHUD();
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('message');
    toast(T('toast.reel'), 'ok', '▶');
  }

  function openReels() {
    if (Dlg.active || overlayOpen) return;
    if (!state.reels || !state.reels.length) {
      toast(T('reels.empty'), '', '▶');
      return;
    }
    overlayOpen = 'reels';
    els.reelsScreen.hidden = false;
    els.body.classList.add('modal-open');
    state.reelUnread = false;
    saveState();
    updateHUD();
    if (window.GAME_REELS) {
      window.GAME_REELS.open({
        reels: state.reels,
        index: state.reels.length - 1,
        onExit: () => closeOverlays()
      });
    }
    Object.keys(keys).forEach(k => { keys[k] = false; });
    Object.keys(touchKeys).forEach(k => { touchKeys[k] = false; });
  }

  function openGopnik() {
    if (Dlg.active || overlayOpen || mode !== 'play') return;
    overlayOpen = 'gopnik';
    els.gopnikScreen.hidden = false;
    els.body.classList.add('modal-open');
    if (window.GAME_GOPNIK) {
      window.GAME_GOPNIK.open({
        money: state.money,
        onMoney: (delta) => {
          state.money = Math.max(0, state.money + delta);
          updateHUD();
          saveState();
          if (delta > 0) toast('+' + delta + ' ₽', 'ok', '₽');
          else if (delta < 0) toast('−' + Math.abs(delta) + ' ₽', '', '₽');
        },
        onXp: (n) => addXp(n, T('gopnik.title')),
        onExit: () => closeOverlays()
      });
    }
    Object.keys(keys).forEach(k => { keys[k] = false; });
    Object.keys(touchKeys).forEach(k => { touchKeys[k] = false; });
  }

  function openArcade() {
    if (Dlg.active || overlayOpen) return;
    const city = currentCity();
    overlayOpen = 'arcade';
    els.arcadeScreen.hidden = false;
    els.body.classList.add('modal-open');
    const rec = state.arcade[city.id] || { wins: 0, best: 0 };
    if (window.GAME_ARCADE) {
      window.GAME_ARCADE.open(city, {
        best: rec.best || 0,
        onFinish: (res) => arcadeResult(city, res),
        onExit: () => closeOverlays()
      });
    }
    Object.keys(keys).forEach(k => { keys[k] = false; });
    Object.keys(touchKeys).forEach(k => { touchKeys[k] = false; });
  }

  function arcadeResult(city, res) {
    if (!res || !res.win) return;
    const rec = state.arcade[city.id] || { wins: 0, best: 0 };
    const first = rec.wins === 0;
    const newBest = res.score > (rec.best || 0);
    rec.wins += 1;
    rec.best = Math.max(rec.best || 0, res.score);
    state.arcade[city.id] = rec;
    state.money += first ? 50 : newBest ? 20 : 8;
    saveState();
    updateHUD();
    if (first) addXp(8, T('arcade.label'));
    else if (newBest) addXp(2, T('arcade.label'));
    if (first) toast(T('arcade.reward', { n: 8 }), 'ok', '★');
    else if (newBest) toast(T('arcade.rewardBest', { n: 2 }), 'ok', '★');
    saveState();
  }

  /* ------------------------------- overlays ------------------------------- */
  const overlayEl = (name) => ({
    passport: els.passportScreen,
    travel: els.travelScreen,
    help: els.helpScreen,
    phone: els.phoneScreen,
    arcade: els.arcadeScreen,
    gopnik: els.gopnikScreen,
    reels: els.reelsScreen
  }[name]);

  function openOverlay(name) {
    if (Dlg.active) return;
    if (overlayOpen === name) return;
    closeOverlays(true);
    overlayOpen = name;
    const el = overlayEl(name);
    if (!el) return;
    el.hidden = false;
    els.body.classList.add('modal-open');
    if (name === 'passport') renderPassport();
    if (name === 'travel') renderTravel();
    if (name === 'phone') renderPhone(!!state.phoneUnread || phoneAwaitingReply);
    AUDIO.sfx('open');
    Object.keys(keys).forEach(k => { keys[k] = false; });
    Object.keys(touchKeys).forEach(k => { touchKeys[k] = false; });
  }

  function closeOverlays(silent) {
    if (!overlayOpen) return;
    const el = overlayEl(overlayOpen);
    if (el) el.hidden = true;
    if (overlayOpen === 'arcade' && window.GAME_ARCADE) window.GAME_ARCADE.close();
    if (overlayOpen === 'gopnik' && window.GAME_GOPNIK) window.GAME_GOPNIK.stop();
    if (overlayOpen === 'reels' && window.GAME_REELS) window.GAME_REELS.stop();
    if (overlayOpen === 'phone' && !silent) {
      phoneCountdown = 100 + Math.random() * 60;
      phoneBusy = false;
    }
    overlayOpen = null;
    els.body.classList.remove('modal-open');
    if (!silent) AUDIO.sfx('close');
  }

  /* ------------------------------- phone (Robert) ------------------------------- */
  function phoneMessage(index) {
    const pack = I18N.phone();
    const raw = pack.messages[index % pack.messages.length];
    return raw.replace(/\{city\}/g, currentCity().name);
  }

  function phoneFollowUp() {
    const pack = I18N.phone();
    return pack.follow[Math.floor(Math.random() * pack.follow.length)];
  }

  function phoneTime() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function bubble(who, text) {
    const el = document.createElement('div');
    el.className = 'bubble ' + who;
    const name = document.createElement('span');
    name.className = 'bname';
    name.textContent = who === 'robert' ? (I18N.lang === 'en' ? 'Robert' : 'Роберт') : T('phone.you');
    const body = document.createElement('span');
    body.textContent = text;
    el.appendChild(name);
    el.appendChild(body);
    els.phoneChat.appendChild(el);
    els.phoneChat.scrollTop = els.phoneChat.scrollHeight;
    return el;
  }

  function typingIndicator() {
    const el = document.createElement('div');
    el.className = 'phone-typing';
    el.innerHTML = '<i></i><i></i><i></i>';
    els.phoneChat.appendChild(el);
    els.phoneChat.scrollTop = els.phoneChat.scrollHeight;
    return el;
  }

  function makeAction(label, handler, primary) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'phone-btn ' + (primary ? 'primary' : 'ghost');
    b.textContent = label;
    b.addEventListener('click', handler);
    els.phoneActions.appendChild(b);
    return b;
  }

  function renderReplyOptions() {
    const pack = I18N.phone();
    els.phoneActions.innerHTML = '';
    els.phoneActions.hidden = false;
    pack.replies.forEach((r, i) => {
      makeAction(r, () => sendReply(r), i === 0);
    });
  }

  function renderPhone(incoming) {
    const pack = I18N.phone();
    els.phoneTime.textContent = phoneTime();
    els.phoneCaller.textContent = I18N.lang === 'en' ? 'Robert' : 'Роберт';
    els.phoneChat.innerHTML = '';
    els.phoneActions.innerHTML = '';
    els.phoneActions.hidden = false;
    els.phoneClose.hidden = true;
    els.phoneStatus.textContent = T('phone.incoming');
    const call = els.phoneScreen.querySelector('.phone-call');
    call.classList.remove('ringing');
    if (state.phoneUnread || (incoming && !phoneAwaitingReply)) {
      phoneState = 'incoming';
      phoneCurrentMessage = phoneMessage(state.phoneIndex);
      call.classList.add('ringing');
      makeAction(T('phone.accept'), phoneAcceptCall, true);
      makeAction(T('phone.later'), phoneDecline, false);
      return;
    }
    call.classList.remove('ringing');
    els.phoneStatus.textContent = T('phone.online');
    if (phoneAwaitingReply) {
      phoneState = 'message';
      bubble('robert', phoneCurrentMessage || phoneMessage(state.phoneIndex));
      renderReplyOptions();
      return;
    }
    phoneState = 'idle';
    els.phoneActions.hidden = true;
    els.phoneClose.hidden = false;
    if (state.phoneIndex > 0) {
      bubble('robert', phoneMessage(state.phoneIndex - 1));
    } else {
      const note = document.createElement('div');
      note.className = 'phone-empty';
      note.textContent = T('phone.empty');
      els.phoneChat.appendChild(note);
    }
  }

  function triggerIncomingCall() {
    if (mode !== 'play' || Dlg.active || overlayOpen || traveling || phoneAwaitingReply) {
      phoneCountdown = 15;
      return;
    }
    state.phoneUnread = true;
    state.phoneIndex = state.phoneIndex; // no-op, kept for clarity
    phoneAwaitingReply = false;
    updateHUD();
    saveState();
    AUDIO.sfx('ring');
    openOverlay('phone');
  }

  function phoneAcceptCall() {
    if (!state.phoneUnread && !phoneAwaitingReply) return;
    state.phoneUnread = false;
    phoneAwaitingReply = true;
    updateHUD();
    saveState();
    AUDIO.sfx('message');
    phoneCurrentMessage = phoneCurrentMessage || phoneMessage(state.phoneIndex);
    els.phoneActions.innerHTML = '';
    els.phoneActions.hidden = true;
    els.phoneStatus.textContent = T('phone.online');
    els.phoneScreen.querySelector('.phone-call').classList.remove('ringing');
    els.phoneChat.innerHTML = '';
    const typing = typingIndicator();
    setTimeout(() => {
      if (typing.parentNode) typing.remove();
      if (overlayOpen !== 'phone') return;
      bubble('robert', phoneCurrentMessage);
      renderReplyOptions();
    }, 650);
  }

  function sendReply(reply) {
    if (phoneBusy) return;
    phoneBusy = true;
    els.phoneActions.innerHTML = '';
    els.phoneActions.hidden = true;
    bubble('mei', reply);
    state.heart = Math.min(100, state.heart + 7);
    AUDIO.sfx('message');
    const typing = typingIndicator();
    setTimeout(() => {
      if (typing.parentNode) typing.remove();
      if (overlayOpen !== 'phone') { phoneBusy = false; return; }
      bubble('robert', phoneFollowUp());
      state.phoneIndex += 1;
      phoneAwaitingReply = false;
      state.phoneUnread = false;
      phoneBusy = false;
      phoneCountdown = 100 + Math.random() * 60;
      saveState();
      updateHUD();
      els.phoneClose.hidden = false;
      els.phoneStatus.textContent = T('phone.online');
      if (reelCountdown > 25) reelCountdown = 18;
    }, 700);
  }

  function phoneDecline() {
    phoneAwaitingReply = false;
    closeOverlays();
    updateHUD();
  }

  /* ------------------------------- passport ------------------------------- */
  function renderPassport() {
    els.pXp.textContent = state.score;
    els.pStamps.textContent = stampCount() + '/8';
    els.pFacts.textContent = factCount() + '/8';
    els.pSouvenirs.textContent = stampCount();
    if (els.pRank) {
      const li = levelInfo();
      els.pRank.textContent = li.name + ' · ' + T('hud.level', { n: li.idx + 1 }) + ' · ' + state.money + ' ₽';
    }
    els.passportList.innerHTML = cities.map(c => {
      const p = progressOf(c.id);
      const qDone = p.q.filter(Boolean).length;
      const stamp = p.stamp
        ? '<div class="stamp-slot on">' + c.stampLabel + '<span class="stamp-year">2026</span></div>'
        : '<div class="stamp-slot">' + T('passport.empty') + '</div>';
      const current = c.id === state.cityId;
      const qinfo = cityQuest(c);
      const qStatus = qinfo ? qinfo.status : 'none';
      const qLabel = qStatus === 'done' ? T('quest.chipDone') : qStatus === 'found' ? T('quest.chipFound') : qStatus === 'active' ? T('quest.chipActive') : T('quest.chipNone');
      const arc = state.arcade[c.id];
      const arcLabel = arc && arc.best ? T('arcade.chip', { n: arc.best }) : T('arcade.noChip');
      return '' +
        '<div class="passport-row' + (current ? ' current' : '') + '">' +
          stamp +
          '<div class="passport-info">' +
            '<strong>' + c.name + (current ? ' · ' + T('passport.youHere') : '') + '</strong>' +
            '<div class="p-tag">' + c.tag + '</div>' +
            '<div class="passport-quests">' +
              '<span class="qchip' + (qDone === 2 ? ' done' : '') + '">' + T('passport.questTest', { n: qDone }) + '</span>' +
              '<span class="qchip' + (p.fact ? ' done' : '') + '">' + (p.fact ? T('passport.factFound') : T('passport.landmark')) + '</span>' +
              '<span class="qchip' + (p.stamp ? ' done' : '') + '">' + (p.stamp ? T('passport.stampYes') : T('passport.stampNo')) + '</span>' +
              '<span class="qchip' + (qStatus === 'done' ? ' done' : qStatus === 'found' ? ' done' : '') + '">' + qLabel + '</span>' +
              '<span class="qchip' + (arc && arc.best ? ' done' : '') + '">' + arcLabel + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="passport-souvenir' + (p.souvenir ? '' : ' empty') + '">' +
            (p.souvenir ? '<b>' + c.souvenir + '</b>' + T('passport.souvenir') : T('passport.noSouvenir')) +
          '</div>' +
        '</div>';
    }).join('');
  }

  /* ------------------------------- travel ------------------------------- */
  const SHORT_NAME = {
    ru: { moscow: 'МСК', spb: 'СПб', kazan: 'КЗН', ekb: 'ЕКБ', nsk: 'НСК', vlad: 'ВЛД', sochi: 'СЧИ', murmansk: 'МРМ' },
    en: { moscow: 'MSK', spb: 'SPB', kazan: 'KZN', ekb: 'EKB', nsk: 'NSK', vlad: 'VLD', sochi: 'SCH', murmansk: 'MRM' }
  };
  const LABEL_DX = { spb: -3.4, ekb: 1.2, vlad: 0.4, sochi: 0.6, murmansk: 0.4 };

  function renderTravel() {
    const rails = D.RAILS.map(([a, b]) => {
      const A = D.MAP_POINTS[a], B = D.MAP_POINTS[b];
      if (!A || !B) return '';
      return '<line class="rail-glow" x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '"/>' +
             '<line class="rail" x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '"/>';
    }).join('');

    const shortNames = SHORT_NAME[I18N.lang] || SHORT_NAME.ru;
    const dots = cities.map(c => {
      const pt = D.MAP_POINTS[c.id];
      if (!pt) return '';
      const p = progressOf(c.id);
      const cls = ['city-dot'];
      if (state.visited[c.id]) cls.push('visited');
      if (p.stamp) cls.push('stamped');
      if (c.id === state.cityId) cls.push('current');
      const lx = pt[0] + (LABEL_DX[c.id] || 0);
      const ly = pt[1] + 5.6;
      return '<g class="' + cls.join(' ') + '" data-city="' + c.id + '">' +
        '<title>' + c.name + ' — ' + (p.stamp ? T('passport.stampYes') : T('passport.stampNo')) + '</title>' +
        '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="2.1"/>' +
        '<text x="' + lx + '" y="' + ly + '" text-anchor="middle">' + (shortNames[c.id] || c.name) + '</text>' +
        '</g>';
    }).join('');

    els.travelMap.innerHTML =
      '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + T('travel.mapTitle') + '">' +
        '<text class="map-label" x="50" y="6" text-anchor="middle">' + T('travel.mapTitle') + '</text>' +
        rails + dots +
        '<text class="map-compass" x="92" y="13" text-anchor="middle">N</text>' +
        '<path d="M90 15 l2 4 l-2 -1 l-2 1 z" fill="rgba(232,180,90,.55)"/>' +
        '<text class="map-label" x="50" y="92" text-anchor="middle">' + Object.values(shortNames).join(' · ') + '</text>' +
        '<text class="map-label" x="50" y="97" text-anchor="middle">' + T('travel.mapFooter') + '</text>' +
      '</svg>';

    [...els.travelMap.querySelectorAll('.city-dot')].forEach(g => {
      g.addEventListener('click', () => {
        const id = g.getAttribute('data-city');
        if (id && id !== state.cityId) travelTo(id);
      });
    });

    const wallet = '<div class="travel-wallet">' + T('travel.wallet', { n: state.money }) + ' · ' + T('travel.cost', { n: TRAVEL_COST }) + '</div>';
    els.travelList.innerHTML = wallet + cities.map(c => {
      const p = progressOf(c.id);
      const cur = c.id === state.cityId;
      const poor = !cur && state.money < TRAVEL_COST;
      return '<button type="button" class="city-card' + (cur ? ' current' : '') + (p.stamp ? ' stamped' : '') + (poor ? ' expensive' : '') + '" data-travel="' + c.id + '"' + (cur ? ' disabled' : '') + '>' +
        '<span class="cc-main"><strong>' + c.name + '</strong><span>' + c.tag + (state.visited[c.id] ? '' : ' · ' + T('travel.notVisited')) + '</span></span>' +
        '<span class="cc-side">' +
          '<span class="cc-stamp">' + (p.stamp ? T('travel.stamp') : T('travel.noStamp')) + '</span>' +
          '<span class="cc-go">' + (cur ? T('travel.here') : T('travel.go') + ' · ' + TRAVEL_COST + ' ₽') + '</span>' +
        '</span>' +
      '</button>';
    }).join('');

    [...els.travelList.querySelectorAll('[data-travel]')].forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-travel');
        if (id && id !== state.cityId) travelTo(id);
      });
    });
  }

  async function travelTo(id) {
    if (traveling || Dlg.active) return;
    const from = currentCity();
    const to = cityById(id);
    if (from.id === to.id) { closeOverlays(); return; }
    if (state.money < TRAVEL_COST) {
      toast(T('toast.noMoney', { n: TRAVEL_COST }), '', '₽');
      return;
    }
    state.money -= TRAVEL_COST;
    updateHUD();
    saveState();
    toast('−' + TRAVEL_COST + ' ₽', '', '₽');
    traveling = true;
    closeOverlays(true);
    AUDIO.sfx('travel');
    els.trainLabel.textContent = T('travel.train', { from: from.name, to: to.name });
    els.trainOverlay.hidden = false;
    els.fade.classList.add('on');
    await delay(420);
    state.visited[to.id] = true;
    buildCity(to.id, { silent: true });
    saveState();
    await delay(120);
    els.fade.classList.remove('on');
    await delay(760);
    els.trainOverlay.hidden = true;
    traveling = false;
    state.timeMinutes = (state.timeMinutes + 75) % 1440;
    showLocationCard();
    toast(T('toast.welcome', { city: to.name }), 'ok', '✦');
    setTimeout(() => {
      if (!Dlg.active && !overlayOpen) toast(T('toast.keeper', { name: to.npc.name }), '', '◈');
    }, 900);
    if (allStamped() && to.id === 'moscow') {
      setTimeout(() => toast(T('toast.allStampsMoscow'), 'stamp', '★'), 1700);
    }
  }

  /* ------------------------------- location card ------------------------------- */
  function showLocationCard() {
    const city = currentCity();
    els.locName.textContent = city.name;
    els.locTag.textContent = city.tag;
    els.locationCard.hidden = false;
    if (locTimer) clearTimeout(locTimer);
    locTimer = setTimeout(() => { els.locationCard.hidden = true; }, 3200);
  }

  /* ------------------------------- ending ------------------------------- */
  function showEnding() {
    if (mode === 'ending') return;
    mode = 'ending';
    if (!state.finished) {
      state.finished = true;
      state.finishedAt = Date.now();
      const before = levelIndex(state.score);
      state.score += 20;
      if (levelIndex(state.score) > before) {
        setTimeout(() => AUDIO.sfx('level'), 500);
      }
      saveState();
      updateHUD();
    }
    closeOverlays(true);
    const stamps = stampCount();
    const minutes = Math.max(1, Math.round(state.playSeconds / 60));
    els.certStats.innerHTML =
      '<div><strong>' + stamps + '/8</strong><span>' + T('cert.statStamps') + '</span></div>' +
      '<div><strong>' + state.score + '</strong><span>' + T('cert.statKnowledge') + '</span></div>' +
      '<div><strong>' + stamps + '</strong><span>' + T('cert.statSouvenirs') + '</span></div>' +
      '<div><strong>' + minutes + '</strong><span>' + T('cert.statMinutes') + '</span></div>';
    if (els.certFrom) els.certFrom.textContent = T('cert.from');
    els.ending.hidden = false;
    AUDIO.sfx('level');
    els.fade.classList.remove('on');
  }

  /* ------------------------------- rendering ------------------------------- */
  function render(time) {
    if (!scene) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(scene.ground, 0, 0);
    ART.drawWaterAnim(ctx, scene.city, time);
    if (scene.city.id === 'murmansk') ART.drawAurora(ctx, time);

    if (scene.city.bunting) {
      for (const line of scene.city.bunting) ART.drawBunting(ctx, line, scene.city.theme, time);
    }
    for (const b of scene.birds) ART.drawBird(ctx, b.x, b.y, time, b.seed);
    const qinfo = cityQuest(scene.city);
    if (qinfo && qinfo.status === 'active' && ART.drawQuestItem) {
      ART.drawQuestItem(ctx, qinfo.quest.itemType, qinfo.quest.x * TILE, qinfo.quest.y * TILE, time);
    }

    const list = scene.drawables.slice();
    list.push({ kind: 'player', base: player.y });
    list.sort((a, b) => a.base - b.base);

    for (const item of list) {
      if (item.kind === 'entity') {
        ART.drawEntity(ctx, item.ref, scene.city.theme, time);
      } else if (item.kind === 'prop') {
        ART.drawProp(ctx, item.ref, scene.city.theme, time);
      } else if (item.kind === 'npc') {
        const npc = item.ref;
        const npcPx = npc.x * TILE + 8, npcPy = npc.y * TILE + 14;
        let dir = 'down';
        const ddx = player.x - npcPx, ddy = player.y - npcPy;
        if (Math.hypot(ddx, ddy) < 58) {
          if (Math.abs(ddx) > Math.abs(ddy)) dir = ddx > 0 ? 'right' : 'left';
          else dir = ddy > 0 ? 'down' : 'up';
        }
        ART.drawPerson(ctx, npcPx, npcPy, npc.look, dir, 0, 1);
        const prog = progressOf(scene.city.id);
        const markerColor = npc.isKeeper ? '#e8b45a' : '#f4ead6';
        if ((npc.isKeeper && !prog.stamp) || (!npc.isKeeper && !state.chats[npc.chatId])) {
          const bob = Math.round(Math.sin(time * 3.2 + npc.x) * 1.5);
          const dy = npcPy - 42 + bob;
          ctx.fillStyle = markerColor;
          ctx.fillRect(npcPx - 1, dy, 2, 1);
          ctx.fillRect(npcPx - 2, dy + 1, 4, 1);
          ctx.fillRect(npcPx - 1, dy + 2, 2, 1);
          ctx.fillStyle = npc.isKeeper ? 'rgba(232,180,90,.25)' : 'rgba(244,234,214,.18)';
          ctx.fillRect(npcPx - 3, dy + 3, 6, 1);
        }
      } else if (item.kind === 'cat') {
        ART.drawCat(ctx, item.ref.x * TILE, item.ref.y * TILE + 2, time);
      } else if (item.kind === 'player') {
        ART.drawPerson(ctx, player.x, player.y, PLAYER_LOOK, player.dir, player.walkFrame, 1, { player: true });
      }
    }

    const ph = timePhase();
    if (ph === 'night') { ctx.fillStyle = 'rgba(7,14,38,.32)'; ctx.fillRect(0, 0, W, H); }
    else if (ph === 'evening') { ctx.fillStyle = 'rgba(255,140,70,.06)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(30,20,60,.1)'; ctx.fillRect(0, 0, W, H); }
    else if (ph === 'morning') { ctx.fillStyle = 'rgba(255,190,160,.07)'; ctx.fillRect(0, 0, W, H); }

    // маркер взаимодействия
    if (lastTarget && canInput()) {
      const m = lastTarget.marker;
      ART.drawMarker(ctx, m.x - 6, Math.max(14, m.y), time, actionKey());
    }

    ART.drawWeather(ctx, particles, scene.city.ambient, time);
    ART.drawTint(ctx, scene.city.id);
  }

  const PLAYER_LOOK = {
    skin: '#f0c9a5', hair: '#241a18', hairStyle: 'long',
    coat: '#d9a64f', hat: '#e8b45a', hatType: 'none', scarf: '#c8443b',
    pants: '#2f3d4d', backpack: true, pin: 'heart', noStar: true
  };

  /* ------------------------------- main loop ------------------------------- */
  function loop(now) {
    const t = now / 1000;
    const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016);
    lastTime = now;
    update(dt);
    render(t);
    requestAnimationFrame(loop);
  }

  /* ------------------------------- interaction dispatch ------------------------------- */
  function advanceOrInteract() {
    if (Dlg.active) { advance(); return; }
    if (overlayOpen) return;
    if (mode === 'play') tryInteract();
  }

  /* ------------------------------- keyboard ------------------------------- */
  function keyToCode(key) {
    if (!key) return '';
    if (key.length === 1) {
      const c = key.toLowerCase();
      if ('wasd'.includes(c)) return 'Key' + c.toUpperCase();
      if ('123'.includes(c)) return 'Digit' + c;
      if (c === ' ') return 'Space';
    }
    const special = {
      Enter: 'Enter', Escape: 'Escape', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown',
      ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', Shift: 'ShiftLeft',
      Tab: 'Tab', Backspace: 'Backspace'
    };
    return special[key] || '';
  }

  window.addEventListener('keydown', (e) => {
    const code = e.code || keyToCode(e.key);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();

    if (mode === 'title' || document.body.classList.contains('is-title')) {
      if (code === 'Escape' && overlayOpen) { closeOverlays(); return; }
      if (overlayOpen) return;
      if (code === 'Enter') {
        if (readSave()) { startFromTitle(true); }
        else { startFromTitle(false); }
      }
      return;
    }

    if (mode === 'intro') return;

    if (code === 'Escape') {
      if (overlayOpen) { closeOverlays(); return; }
      if (Dlg.active) { return; }
      return;
    }

    if (overlayOpen) return;
    if (mode === 'ending') return;

    if (Dlg.active) {
      if (code === 'Space' || code === 'KeyE' || code === 'Enter') {
        e.preventDefault();
        if (Dlg.typing) finishTyping();
        else if (Dlg.mode === 'quiz' && /^Digit[1-3]$/.test(code)) { /* handled below */ }
        else advance();
        return;
      }
      if (Dlg.mode === 'quiz' && /^(Digit|Numpad)[1-3]$/.test(code)) {
        const idx = parseInt(code.slice(-1), 10) - 1;
        const btns = els.dlgOptions.querySelectorAll('.dlg-opt');
        if (btns[idx]) btns[idx].click();
      }
      return;
    }

    if (code === 'KeyP') { e.preventDefault(); openOverlay('passport'); return; }
    if (code === 'KeyM') { e.preventDefault(); openOverlay('travel'); return; }
    if (code === 'KeyH') { e.preventDefault(); openOverlay('help'); return; }
    if (code === 'KeyR') { e.preventDefault(); openOverlay('phone'); if (state.phoneUnread) AUDIO.sfx('ring'); return; }
    if (code === 'KeyV') { e.preventDefault(); openReels(); return; }
    if (code === 'KeyL') { e.preventDefault(); I18N.toggleLang(); return; }
    if (code === 'KeyE' || code === 'Space' || code === 'Enter') {
      if (e.repeat) return;
      e.preventDefault();
      tryInteract();
      return;
    }
    keys[code] = true;
  });

  window.addEventListener('keyup', (e) => { keys[e.code || keyToCode(e.key)] = false; });
  window.addEventListener('blur', () => {
    Object.keys(keys).forEach(k => { keys[k] = false; });
    Object.keys(touchKeys).forEach(k => { touchKeys[k] = false; });
  });

  // iPhone / touch hardening
  window.addEventListener('contextmenu', (e) => {
    if (e.target.closest && e.target.closest('#stage,#hudBar,.touch-pad,.arcade-touch')) e.preventDefault();
  });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => {
    if (e.target.closest && e.target.closest('#game,.touch-pad,.arcade-touch')) e.preventDefault();
  }, { passive: false });

  /* ------------------------------- touch ------------------------------- */
  function bindTouch() {
    if (!isTouch) return;
    els.body.classList.add('using-touch');
    els.touchPad.hidden = false;
    [...els.touchPad.querySelectorAll('[data-move]')].forEach(btn => {
      const dir = btn.getAttribute('data-move');
      const on = (e) => { e.preventDefault(); touchKeys[dir] = true; btn.classList.add('pressed'); };
      const off = (e) => { if (e) e.preventDefault(); touchKeys[dir] = false; btn.classList.remove('pressed'); };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('pointerleave', off);
    });
    els.touchAction.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      els.touchAction.classList.add('pressed');
      if (Dlg.active) { if (Dlg.typing) finishTyping(); else advance(); }
      else if (overlayOpen) { /* noop */ }
      else if (mode === 'play') tryInteract();
      setTimeout(() => els.touchAction.classList.remove('pressed'), 140);
    });
  }

  /* ------------------------------- UI bindings ------------------------------- */
  function bindUI() {
    els.btnPassport.addEventListener('click', () => { if (mode === 'title' || mode === 'intro') return; openOverlay('passport'); });
    els.btnTravel.addEventListener('click', () => { if (mode === 'title' || mode === 'intro') return; openOverlay('travel'); });
    els.btnHelp.addEventListener('click', () => openOverlay('help'));
    els.btnSound.addEventListener('click', () => {
      AUDIO.toggleMute();
      updateHUD();
    });
    els.btnPhone.addEventListener('click', () => {
      if (mode !== 'play') return;
      openOverlay('phone');
      if (state.phoneUnread) AUDIO.sfx('ring');
    });
    els.btnReels.addEventListener('click', () => {
      if (mode !== 'play') return;
      openReels();
    });
    els.phoneAccept.addEventListener('click', phoneAcceptCall);
    els.phoneLater.addEventListener('click', phoneDecline);
    els.phoneClose.addEventListener('click', () => closeOverlays());
    els.phoneScreen.addEventListener('click', (e) => {
      if (e.target === els.phoneScreen) closeOverlays();
    });
    els.btnLang.addEventListener('click', () => I18N.toggleLang());
    els.btnLangTitle.addEventListener('click', () => I18N.toggleLang());

    els.btnNew.addEventListener('click', () => {
      const save = readSave();
      if (save && !confirm(T('confirm.newGame'))) return;
      startFromTitle(false);
    });
    els.btnContinue.addEventListener('click', () => startFromTitle(true));
    els.btnHow.addEventListener('click', () => openOverlay('help'));

    els.dlgNext.addEventListener('click', (e) => { e.stopPropagation(); advance(); });
    els.dialogue.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      advance();
    });

    // закрытие оверлеев
    for (const screen of [els.passportScreen, els.travelScreen, els.helpScreen]) {
      screen.addEventListener('click', (e) => {
        if (e.target === screen) closeOverlays();
      });
      [...screen.querySelectorAll('[data-close]')].forEach(b => b.addEventListener('click', () => closeOverlays()));
    }

    els.btnCertPassport.addEventListener('click', () => {
      els.ending.hidden = true;
      mode = 'play';
      openOverlay('passport');
    });
    els.btnCertAgain.addEventListener('click', () => {
      if (!confirm(T('cert.confirmAgain'))) return;
      els.ending.hidden = true;
      startFromTitle(false);
    });

    // финальный оверлей нельзя закрыть кликом мимо
    els.trainOverlay.addEventListener('click', (e) => e.stopPropagation());
  }

  /* ------------------------------- title / start ------------------------------- */
  function updateTitleButtons() {
    const save = readSave();
    els.btnContinue.hidden = !save;
    els.btnNew.classList.toggle('primary', !save);
    if (save) els.btnNew.classList.remove('primary');
  }

  function startFromTitle(fromSave) {
    const data = fromSave ? readSave() : null;
    if (!data) {
      resetState();
      els.title.hidden = true;
      els.body.classList.remove('is-title');
      closeOverlays(true);
      phoneCountdown = 85;
      gopnikCountdown = 80;
      reelCountdown = 115;
      phoneAwaitingReply = false;
      phoneBusy = false;
      mode = 'intro';
      updateHUD();
      if (window.GAME_INTRO) {
        window.GAME_INTRO.start(beginNewGame);
      } else {
        beginNewGame();
      }
      return;
    }
    applySave(data);
    els.title.hidden = true;
    els.body.classList.remove('is-title');
    els.fade.classList.add('on');
    mode = 'play';
    phoneCountdown = 80;
    gopnikCountdown = 75;
    reelCountdown = 110;
    phoneAwaitingReply = false;
    phoneBusy = false;
    closeOverlays(true);
    updateHUD();

    setTimeout(() => {
      buildCity(state.cityId || 'moscow', { silent: true });
      els.fade.classList.remove('on');
      showLocationCard();
      updateHUD();
      toast(T('toast.return'), 'ok', '✦');
      maybeMobileHint();
      if (allStamped()) {
        setTimeout(() => toast(T('toast.allStampsMoscow'), 'stamp', '★'), 900);
      }
    }, 400);
  }

  function beginNewGame() {
    mode = 'play';
    els.title.hidden = true;
    els.body.classList.remove('is-title');
    els.fade.classList.add('on');
    closeOverlays(true);
    phoneCountdown = 85;
    gopnikCountdown = 80;
    reelCountdown = 115;
    phoneAwaitingReply = false;
    phoneBusy = false;
    setTimeout(() => {
      state.cityId = 'moscow';
      state.visited = { moscow: true };
      state.startedAt = Date.now();
      state.started = true;
      buildCity('moscow', { silent: true });
      els.fade.classList.remove('on');
      updateHUD();
      saveState();
      showLocationCard();
      maybeMobileHint();
      setTimeout(() => {
        if (!Dlg.active) talkToNpc(currentCity(), currentCity().npc).catch(console.error);
      }, 750);
    }, 420);
  }

  let mobileHintShown = false;
  function maybeMobileHint() {
    if (mobileHintShown || !isTouch) return;
    if (window.innerHeight > window.innerWidth) {
      mobileHintShown = true;
      setTimeout(() => toast(T('rotate.hint'), '', '↻'), 1300);
    }
  }

  /* ------------------------------- boot ------------------------------- */
  window.__RPG = {
    get state() { return state; },
    get target() { return lastTarget; },
    get player() { return player; },
    get mode() { return mode; },
    get dialog() { return { active: Dlg.active, mode: Dlg.mode, typing: Dlg.typing, token: Dlg.token }; },
    get phone() { return { open: overlayOpen === 'phone', state: phoneState, unread: state.phoneUnread, index: state.phoneIndex, awaiting: phoneAwaitingReply }; },
    canInput,
    triggerCall: () => { phoneCountdown = 0.01; },
    triggerGopnik: () => openGopnik(),
    triggerReel: () => receiveReel(),
    openReels: () => openReels(),
    finish: () => showEnding(),
    openPhone: () => openOverlay('phone'),
    toggleLang: () => I18N.toggleLang()
  };

  function boot() {
    I18N.applyStatic();
    cities = D.getCities(I18N.lang);
    bindUI();
    bindTouch();
    updateHUD();
    updateTitleButtons();
    // фоновая сцена для заставки
    state = freshState();
    buildCity('moscow', { silent: true });
    updateHUD();

    const muted = AUDIO.isMuted();
    els.btnSound.classList.toggle('muted', muted);
    els.soundIcon.textContent = '♪';

    I18N.onChange(() => {
      cities = D.getCities(I18N.lang);
      if (mode === 'intro') {
        updateHUD();
        return;
      }
      if (mode === 'title') {
        updateHUD();
        updateTitleButtons();
        return;
      }
      const keep = { x: player.x, y: player.y, dir: player.dir };
      const endingWasOpen = !els.ending.hidden;
      els.toasts.innerHTML = '';
      closeOverlays(true);
      closeDialogue();
      if (scene) buildCity(state.cityId, { silent: true, keepPos: keep });
      updateHUD();
      lastTarget = null;
      lastHintHTML = '';
      updateHint();
      if (!els.locationCard.hidden) {
        els.locName.textContent = currentCity().name;
        els.locTag.textContent = currentCity().tag;
      }
      if (endingWasOpen || mode === 'ending') {
        mode = 'play';
        showEnding();
      }
      setTimeout(() => toast(T('toast.lang'), 'ok', '✦'), 350);
    });

    requestAnimationFrame(loop);
  }

  boot();
})();
