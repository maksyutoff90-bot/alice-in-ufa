/* =========================================================
   ОТКРЫТЫЙ МИР: совместная прогулка по Уфе (WebSocket)
   ========================================================= */
(function () {
  'use strict';

  const ALICE = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', coat: '#e08aa8', scarf: '#fff0d8', hatType: 'none', pants: '#2f3d4d', noStar: true };
  const ROBERT = { skin: '#e3b48d', hair: '#3b2a20', coat: '#c8443b', scarf: '#a83232', hatType: 'none', pants: '#315f8f', noStar: true };
  const CHAT = ['world.chat1', 'world.chat2', 'world.chat3', 'world.chat4'];

  let active = false, ws = null, ownRole = 'p1', room = null, peerName = '';
  let peer = null, ownChat = null, peerChat = null, chatIndex = 0;
  let ownEmote = null, peerEmote = null;
  let quest = null;
  let lastSentMoney = null;
  let bank = null, lastSentBank = null, bankQuest = null;
  let sendTimer = null, lastSnap = null, joinedAt = 0;

  const T = (k, v) => window.UFA_I18N ? window.UFA_I18N.t(k, v) : k;

  function attach(socket, opts) {
    detach(true);
    ws = socket;
    ownRole = opts.role === 'p2' ? 'p2' : 'p1';
    room = opts.room || '';
    peerName = opts.peerName || (ownRole === 'p1' ? 'Robert' : 'Alice');
    active = true;
    joinedAt = Date.now();
    peer = null;
    ownChat = null; peerChat = null; chatIndex = 0;
    ownEmote = null; peerEmote = null;
    lastSnap = null;
    lastSentMoney = null;
    bank = null; lastSentBank = null; bankQuest = null;
    sendTimer = setInterval(sendState, 120);
    window.dispatchEvent(new CustomEvent('worldcoop:enter', { detail: { room } }));
  }

  function detach(silent) {
    if (!active && !sendTimer) return;
    active = false;
    if (sendTimer) { clearInterval(sendTimer); sendTimer = null; }
    if (ws && ws.readyState === 1) {
      try { ws.send(JSON.stringify({ type: 'world_leave' })); } catch (e) { /* ignore */ }
    }
    ws = null;
    peer = null; ownChat = null; peerChat = null; lastSnap = null;
    ownEmote = null; peerEmote = null; quest = null; lastSentMoney = null;
    bank = null; lastSentBank = null; bankQuest = null;
    if (!silent) window.dispatchEvent(new CustomEvent('worldcoop:leave'));
  }

  function leaveWorld() {
    if (!active) return;
    const sock = ws;
    detach();
    if (sock) { try { sock.send(JSON.stringify({ type: 'leave' })); sock.close(); } catch (e) { /* ignore */ } }
  }

  function update(snap) {
    if (!active) return;
    lastSnap = snap;
    if (snap && snap.money != null && snap.money !== lastSentMoney && ws && ws.readyState === 1) {
      lastSentMoney = snap.money;
      try { ws.send(JSON.stringify({ type: 'world_money', money: Math.max(0, Math.round(snap.money)) })); } catch (e) { /* ignore */ }
    }
    if (snap && snap.bank != null && snap.bank !== lastSentBank && ws && ws.readyState === 1) {
      lastSentBank = snap.bank;
      try { ws.send(JSON.stringify({ type: 'world_bank', bank: Math.max(0, Math.round(snap.bank)) })); } catch (e) { /* ignore */ }
    }
  }

  function sendState() {
    if (!active || !ws || ws.readyState !== 1 || !lastSnap) return;
    try { ws.send(JSON.stringify({ type: 'world_state', state: lastSnap })); } catch (e) { /* ignore */ }
  }

  function onState(m) {
    if (!active || !m || !m.state) return;
    const s = m.state;
    if (!peer) {
      peer = { x: s.x, y: s.y, tx: s.x, ty: s.y, loc: s.loc, dir: s.dir, frame: s.frame, name: peerName };
      window.dispatchEvent(new CustomEvent('worldcoop:peer', { detail: { name: peerName } }));
    }
    peer.tx = s.x; peer.ty = s.y;
    peer.loc = s.loc;
    peer.dir = s.dir || 'down';
    peer.frame = s.frame ? 1 : 0;
    peer.moving = !!s.moving;
    peer.day = s.day;
    peer.time = s.time;
    peer.weather = s.weather;
    peer.money = s.money;
    peer.story = s.story;
    peer.updated = Date.now();
    // мягкая интерполяция между пакетами
    peer.x += (peer.tx - peer.x) * 0.45;
    peer.y += (peer.ty - peer.y) * 0.45;
  }

  function onChat(m) {
    if (!active || !m) return;
    if (!peer) onState({ state: { x: lastSnap ? lastSnap.x : 0, y: lastSnap ? lastSnap.y : 0, loc: lastSnap ? lastSnap.loc : 'street', dir: 'down', frame: 0 } });
    peerChat = { text: String(m.text || ''), t: 4.5 };
  }

  function tick(dt) {
    if (ownChat) { ownChat.t -= dt; if (ownChat.t <= 0) ownChat = null; }
    if (peerChat) { peerChat.t -= dt; if (peerChat.t <= 0) peerChat = null; }
    if (ownEmote) { ownEmote.t -= dt; if (ownEmote.t <= 0) ownEmote = null; }
    if (peerEmote) { peerEmote.t -= dt; if (peerEmote.t <= 0) peerEmote = null; }
    if (peer) {
      peer.x += (peer.tx - peer.x) * Math.min(1, dt * 8);
      peer.y += (peer.ty - peer.y) * Math.min(1, dt * 8);
    }
  }

  const EMOTES = ['wave', 'wait', 'sit', 'hug'];
  function emote(kind) {
    if (!active || !ws || ws.readyState !== 1) return false;
    if (EMOTES.indexOf(kind) === -1) return false;
    ownEmote = { kind, t: 2.2 };
    try { ws.send(JSON.stringify({ type: 'world_emote', emote: kind })); } catch (e) { /* ignore */ }
    return true;
  }
  function onEmote(m) {
    if (!active || !m || EMOTES.indexOf(m.emote) === -1) return;
    peerEmote = { kind: m.emote, t: 2.4 };
  }
  function gift(amount) {
    if (!active || !ws || ws.readyState !== 1) return false;
    const n = Math.max(1, Math.min(500, Math.round(Number(amount) || 0)));
    if (!n) return false;
    try { ws.send(JSON.stringify({ type: 'world_gift', amount: n })); } catch (e) { return false; }
    window.dispatchEvent(new CustomEvent('worldcoop:giftSent', { detail: { amount: n } }));
    return true;
  }
  function traffic(snapshot) {
    if (!active || !ws || ws.readyState !== 1 || !snapshot) return false;
    try { ws.send(JSON.stringify({ type: 'world_traffic', traffic: snapshot })); } catch (e) { return false; }
    return true;
  }
  function ride(payload) {
    if (!active || !ws || ws.readyState !== 1 || !payload) return false;
    try {
      ws.send(JSON.stringify({
        type: 'world_ride',
        from: String(payload.from || ''),
        loc: String(payload.loc || ''),
        x: Math.max(0, Math.round(Number(payload.x) || 0)),
        y: Math.max(0, Math.round(Number(payload.y) || 0))
      }));
    } catch (e) { return false; }
    return true;
  }
  function onRide(m) {
    if (!active || !m) return;
    const d = m.ride || m;
    window.dispatchEvent(new CustomEvent('worldcoop:ride', { detail: d }));
  }
  function share(payload) {
    if (!active || !ws || ws.readyState !== 1 || !payload) return false;
    try {
      ws.send(JSON.stringify({
        type: 'world_share',
        amount: Math.max(0, Math.round(Number(payload.amount) || 0)),
        reason: String(payload.reason || '')
      }));
    } catch (e) { return false; }
    return true;
  }
  function onShare(m) {
    if (!active || !m) return;
    const d = m.share || m;
    window.dispatchEvent(new CustomEvent('worldcoop:share', { detail: d }));
  }
  function pay(payload) {
    if (!active || !ws || ws.readyState !== 1 || !payload) return false;
    try {
      ws.send(JSON.stringify({
        type: 'world_pay',
        amount: Math.max(0, Math.round(Number(payload.amount) || 0)),
        reason: String(payload.reason || '')
      }));
    } catch (e) { return false; }
    return true;
  }
  function onPay(m) {
    if (!active || !m) return;
    const d = m.pay || m;
    window.dispatchEvent(new CustomEvent('worldcoop:pay', { detail: d }));
  }
  function heist(payload) {
    if (!active || !ws || ws.readyState !== 1 || !payload) return false;
    try {
      ws.send(JSON.stringify({
        type: 'world_heist',
        action: String(payload.action || ''),
        role: String(payload.role || ''),
        kind: String(payload.kind || ''),
        success: !!payload.success
      }));
    } catch (e) { return false; }
    return true;
  }
  function onHeist(m) {
    if (!active || !m) return;
    const d = m.heist || m;
    window.dispatchEvent(new CustomEvent('worldcoop:heist', { detail: d }));
  }
  function prison(payload) {
    if (!active || !ws || ws.readyState !== 1 || !payload) return false;
    try {
      ws.send(JSON.stringify({
        type: 'world_prison',
        action: String(payload.action || ''),
        success: !!payload.success
      }));
    } catch (e) { return false; }
    return true;
  }
  function onPrison(m) {
    if (!active || !m) return;
    const d = m.prison || m;
    window.dispatchEvent(new CustomEvent('worldcoop:prison', { detail: d }));
  }
  function onTraffic(m) {
    if (!active || !m || !m.traffic) return;
    window.dispatchEvent(new CustomEvent('worldcoop:traffic', { detail: m.traffic }));
  }
  function onGift(m) {
    if (!active || !m) return;
    const amount = Math.max(1, Math.min(500, Math.round(Number(m.amount) || 0)));
    if (amount) window.dispatchEvent(new CustomEvent('worldcoop:gift', { detail: { amount, name: m.name || peerName } }));
  }
  function onQuest(m) {
    if (!active || !m) return;
    quest = {
      stage: Number(m.stage) || 0,
      walk: Number(m.walk) || 0,
      steps: Array.isArray(m.steps) ? m.steps : [],
      rewards: Array.isArray(m.rewards) ? m.rewards : []
    };
    window.dispatchEvent(new CustomEvent('worldcoop:quest', { detail: quest }));
  }
  function onQuestDone(m) {
    if (!active || !m) return;
    const reward = Math.max(0, Math.round(Number(m.reward) || 0));
    window.dispatchEvent(new CustomEvent('worldcoop:questDone', { detail: { stage: Number(m.stage) || 0, reward } }));
  }
  function onWallet(m) {
    if (!active || !m) return;
    const money = Math.max(0, Math.round(Number(m.money) || 0));
    lastSentMoney = money;
    window.dispatchEvent(new CustomEvent('worldcoop:wallet', { detail: { money } }));
  }
  function onBank(m) {
    if (!active || !m) return;
    bank = Math.max(0, Math.round(Number(m.bank) || 0));
    lastSentBank = bank;
    bankQuest = {
      stage: Number(m.stage) || 0,
      steps: Array.isArray(m.steps) ? m.steps : [],
      rewards: Array.isArray(m.rewards) ? m.rewards : []
    };
    window.dispatchEvent(new CustomEvent('worldcoop:bank', { detail: { bank, quest: bankQuest } }));
  }
  function onBankDone(m) {
    if (!active || !m) return;
    const reward = Math.max(0, Math.round(Number(m.reward) || 0));
    window.dispatchEvent(new CustomEvent('worldcoop:bankDone', { detail: { stage: Number(m.stage) || 0, reward, bank: Number(m.bank) || 0 } }));
  }

  function chat() {
    if (!active || !ws || ws.readyState !== 1) return false;
    const text = T(CHAT[chatIndex % CHAT.length]);
    chatIndex++;
    ownChat = { text, t: 4.5 };
    try { ws.send(JSON.stringify({ type: 'world_chat', text })); } catch (e) { /* ignore */ }
    return true;
  }

  function lookForPeer() { return ownRole === 'p1' ? ROBERT : ALICE; }
  function selfLook() { return ownRole === 'p2' ? ROBERT : ALICE; }
  function peerLook() { return ownRole === 'p2' ? ALICE : ROBERT; }

  window.GAME_WORLDCOOP = {
    attach, detach, leaveWorld, update, tick, chat, emote, gift, traffic, ride, share, pay, heist, prison, onState, onChat, onEmote, onGift, onQuest, onQuestDone, onWallet, onBank, onBankDone, onTraffic, onRide, onShare, onPay, onHeist, onPrison,
    lookForPeer, peerLook, selfLook,
    get active() { return active; },
    get peer() { return peer; },
    get ownChat() { return ownChat; },
    get peerChat() { return peerChat; },
    get ownEmote() { return ownEmote; },
    get peerEmote() { return peerEmote; },
    get quest() { return quest; },
    get bank() { return bank; },
    get bankQuest() { return bankQuest; },
    get role() { return ownRole; },
    get room() { return room; },
    get onlineFor() { return Date.now() - joinedAt; }
  };
})();
