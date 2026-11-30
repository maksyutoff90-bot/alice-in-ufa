/* =========================================================
   ОНЛАЙН-КООП — комнаты через WebSocket, серверная игра
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('onlineScreen');
  const statusEl = document.getElementById('onlineStatus');
  const nameEl = document.getElementById('onlineName');
  const codeEl = document.getElementById('onlineCode');
  const createBtn = document.getElementById('onlineCreate');
  const joinBtn = document.getElementById('onlineJoin');
  const roomEl = document.getElementById('onlineRoom');
  const roomCodeEl = document.getElementById('onlineRoomCode');
  const copyBtn = document.getElementById('onlineCopy');
  const startBtn = document.getElementById('onlineStart');
  const inviteBtn = document.getElementById('onlineInvite');
  const worldEnterBtn = document.getElementById('onlineWorldEnter');
  const modeBtns = Array.from(document.querySelectorAll('.online-mode-btn'));
  const roomsEl = document.getElementById('onlineRooms');
  const refreshBtn = document.getElementById('onlineRefresh');
  const rejoinBtn = document.getElementById('onlineRejoin');
  const myCodeEl = document.getElementById('onlineMyCode');
  const copyCodeBtn = document.getElementById('onlineCopyCode');
  const friendCodeInput = document.getElementById('friendCode');
  const friendAddBtn = document.getElementById('friendAdd');
  const friendListEl = document.getElementById('friendList');
  const roomsHead = document.querySelector('.online-rooms-head span');
  const accCodeEl = document.getElementById('accCode');
  const accPassEl = document.getElementById('accPass');
  const accNameEl = document.getElementById('accName');
  const accLoginBtn = document.getElementById('accLogin');
  const accRegisterBtn = document.getElementById('accRegister');
  const accLogoutBtn = document.getElementById('accLogout');
  const accStatusEl = document.getElementById('accStatus');
  const accWhoEl = document.getElementById('accWho');
  const accountForms = document.getElementById('accountForms');
  const accCloudEl = document.getElementById('accCloud');
  const cloudSaveBtn = document.getElementById('cloudSaveBtn');
  const cloudLoadBtn = document.getElementById('cloudLoadBtn');
  const cloudStatusEl = document.getElementById('cloudStatus');
  const accountBlock = document.getElementById('accountBlock');
  const hintEl = document.getElementById('onlineHint');
  const lobbyEl = document.getElementById('onlineLobby');
  const gameWrap = document.getElementById('onlineGameWrap');
  const cv = document.getElementById('onlineCanvas');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const roleEl = document.getElementById('onlineRole');
  const scoreEl = document.getElementById('onlineScore');
  const timeEl = document.getElementById('onlineTime');
  const overEl = document.getElementById('onlineGameOver');
  const finalEl = document.getElementById('onlineFinal');
  const restartBtn = document.getElementById('onlineRestart');
  const leaveBtn = document.getElementById('onlineLeave');
  const serverSetBtn = document.getElementById('onlineServerSet');
  const closeBtn = document.getElementById('onlineClose');
  const serverEl = document.getElementById('onlineServer');

  const ALICE = { skin: '#f0cfb2', hair: '#241a18', hairStyle: 'long', eyes: 'almond', lips: '#c85a6a', blush: '#e8a0a8', coat: '#e08aa8', scarf: '#fff0d8', hatType: 'none', pants: '#2f3d4d', pin: 'heart', noStar: true };
  const ROBERT = { skin: '#e3b48d', hair: '#3b2a20', coat: '#c8443b', scarf: '#a83232', hatType: 'none', pants: '#315f8f', noStar: true };

  const STR = {
    ru: {
      connecting: 'Подключение…',
      serverDown: 'Сервер недоступен. Запусти npm start.',
      waking: 'Сервер просыпается, подожди 30–60 секунд…',
      online: 'Онлайн',
      closed: 'Соединение закрыто. Перезапусти сервер.',
      created: 'Комната создана. Ждём второго игрока.',
      joined: 'Ты в комнате. Ждём старта.',
      peerJoined: 'Второй игрок подключился. Можно начинать.',
      playing: 'Игра идёт',
      youAlice: 'Ты — Элис (A/D/W)',
      youRobert: 'Ты — Роберт (A/D/W)',
      gameOver: 'Игра окончена',
      scoreLabel: 'Счёт',
      stopped: 'Игра остановлена.',
      peerLeft: 'Напарник вышел.',
      notFound: 'Комната не найдена.',
      full: 'Комната заполнена.',
      serverErr: 'Ошибка сервера.',
      offline: 'Оффлайн',
      noConn: 'Нет соединения с сервером.',
      code4: 'Введи 4-значный код комнаты.',
      inviteSending: 'Отправляю приглашение…',
      mailSent: 'Письмо отправлено на maksyutoff90@gmail.com',
      mailSmtp: 'SMTP не настроен на сервере. Добавь SMTP_HOST/USER/PASS в .env.',
      mailFail: 'Не удалось отправить письмо: ',
      mailDown: 'Сервер недоступен для отправки письма.',
      copied: 'Код скопирован.',
      code: 'Код: ',
      leftRoom: 'Ты вышел из комнаты.',
      alice: 'ЭЛИС',
      robert: 'РОБЕРТ',
      you: 'ТЫ',
      seconds: 'с',
      emailSubject: 'Alice in Ufa — онлайн-кооп, комната ',
      emailBody: 'Привет!\n\nПриглашаю тебя в онлайн-кооператив Alice in Ufa.\nКомната: ',
      emailBody2: '\nОткрой игру на сервере ',
      emailBody3: ' и введи код комнаты.\n\n— Элис',
      nameAlice: 'Элис',
      nameRobert: 'Роберт',
      kicker: 'КОМНАТА · КООПЕРАТИВ',
      title: 'Играем вдвоём',
      nameLabel: 'Твоё имя',
      codeLabel: 'Код комнаты',
      create: 'Создать комнату',
      join: 'Войти',
      roomLabel: 'Комната:',
      copy: 'Скопировать',
      start: 'Начать игру',
      invite: 'Пригласить по email',
      hint: 'Создай комнату и отправь код Роберту. Или введи код, чтобы присоединиться.',
      serverLabel: 'Сервер:',
      leave: 'Выйти из комнаты',
      restart: 'Ещё раз',
      modeGame: 'Мини-игра',
      modeWorld: 'Открытый мир',
      enterWorld: 'Войти в мир',
      worldReady: 'Партнёр в сети. Можно гулять по Уфе вместе.',
      worldWaiting: 'Открытый мир: ждём второго игрока.',
      worldHint: 'Открытый мир работает на локальном сервере (npm start).',
      pagesBlocked: 'На GitHub Pages сервера нет. Запусти игру через npm start — онлайн заработает.',
      serverBtn: 'Сервер',
      serverPrompt: 'Адрес сервера (https://...). Пусто — локальный сервер.',
      serverSaved: 'Сервер сохранён. Подключаюсь…',
      rooms: 'Открытые комнаты',
      refresh: 'Обновить',
      noRooms: 'Пока нет открытых комнат.',
      joinRoom: 'Войти',
      rejoin: 'Вернуться · {code}',
      reconnected: 'Снова в комнате. Ждём партнёра.',
      rejoinFail: 'Комната уже закрыта.',
      noFriends: 'Пока нет друзей. Добавь код партнёра.',
      offline: 'офлайн',
      copyCode: 'Копировать',
      onlineWord: 'в сети',
      accLogged: 'Вы вошли в аккаунт.',
      accBadLogin: 'Неверный код или пароль.',
      accRegistered: 'Аккаунт создан.',
      accOffline: 'Сервер аккаунтов недоступен.',
      accNeedName: 'Введите имя и пароль (от 4 символов).',
      cloudSave: 'В облако',
      cloudLoad: 'Из облака',
      cloudEmpty: 'Облачного сохранения пока нет.',
      cloudEmptyLocal: 'Сначала сохрани игру локально.',
      cloudSaved: 'Сохранено в облако: {t}',
      cloudLoaded: 'Загружено из облака.',
      cloudConfirm: 'Загрузить облачное сохранение? Текущий прогресс будет заменён.',
      cloudDate: 'В облаке: {t}',
      cloudNewer: 'облако новее',
      cloudOlder: 'локальное новее',
      cloudConflictLocal: 'Локальное сохранение новее облачного. Всё равно загрузить облако и заменить прогресс?',
      cloudConflictCloud: 'Облачное сохранение новее локального. Загрузить его и заменить текущий прогресс?',
      cloudError: 'Облако недоступно.'
    },
    en: {
      connecting: 'Connecting…',
      serverDown: 'Server is offline. Run npm start.',
      waking: 'Waking the server, wait 30–60 seconds…',
      online: 'Online',
      closed: 'Connection closed. Restart the server.',
      created: 'Room created. Waiting for the second player.',
      joined: 'You are in the room. Waiting to start.',
      peerJoined: 'The second player joined. Ready to start.',
      playing: 'Game on',
      youAlice: 'You — Alice (A/D/W)',
      youRobert: 'You — Robert (A/D/W)',
      gameOver: 'Game over',
      scoreLabel: 'Score',
      stopped: 'Game stopped.',
      peerLeft: 'Your partner left.',
      notFound: 'Room not found.',
      full: 'Room is full.',
      serverErr: 'Server error.',
      offline: 'Offline',
      noConn: 'No connection to the server.',
      code4: 'Enter a 4-digit room code.',
      inviteSending: 'Sending an invite…',
      mailSent: 'Invite sent to maksyutoff90@gmail.com',
      mailSmtp: 'SMTP is not configured on the server. Add SMTP_HOST/USER/PASS to .env.',
      mailFail: 'Could not send the email: ',
      mailDown: 'Server is unavailable for email.',
      copied: 'Code copied.',
      code: 'Code: ',
      leftRoom: 'You left the room.',
      alice: 'ALICE',
      robert: 'ROBERT',
      you: 'YOU',
      seconds: 's',
      emailSubject: 'Alice in Ufa — online co-op, room ',
      emailBody: 'Hi!\n\nI invite you to Alice in Ufa online co-op.\nRoom: ',
      emailBody2: '\nOpen the game on the server ',
      emailBody3: ' and enter the room code.\n\n— Alice',
      nameAlice: 'Alice',
      nameRobert: 'Robert',
      kicker: 'ROOM · CO-OP',
      title: 'Playing together',
      nameLabel: 'Your name',
      codeLabel: 'Room code',
      create: 'Create a room',
      join: 'Join',
      roomLabel: 'Room:',
      copy: 'Copy',
      start: 'Start game',
      invite: 'Invite by email',
      hint: 'Create a room and send the code to Robert. Or enter a code to join.',
      serverLabel: 'Server:',
      leave: 'Leave the room',
      restart: 'Again',
      modeGame: 'Mini-game',
      modeWorld: 'Open world',
      enterWorld: 'Enter the world',
      worldReady: 'Partner is online. Explore Ufa together.',
      worldWaiting: 'Open world: waiting for the second player.',
      worldHint: 'Open world runs on the local server (npm start).',
      pagesBlocked: 'There is no server on GitHub Pages. Run the game with npm start to play online.',
      serverBtn: 'Server',
      serverPrompt: 'Server address (https://...). Empty for the local server.',
      serverSaved: 'Server saved. Connecting…',
      rooms: 'Open rooms',
      refresh: 'Refresh',
      noRooms: 'No open rooms yet.',
      joinRoom: 'Join',
      rejoin: 'Return · {code}',
      reconnected: 'Back in the room. Waiting for your partner.',
      rejoinFail: 'This room is already closed.',
      noFriends: 'No friends yet. Add your partner’s code.',
      offline: 'offline',
      copyCode: 'Copy',
      onlineWord: 'online',
      accLogged: 'Signed in.',
      accBadLogin: 'Wrong code or password.',
      accRegistered: 'Account created.',
      accOffline: 'Account server is unavailable.',
      accNeedName: 'Enter a name and a password (4+ chars).',
      cloudSave: 'To cloud',
      cloudLoad: 'From cloud',
      cloudEmpty: 'No cloud save yet.',
      cloudEmptyLocal: 'Save the game locally first.',
      cloudSaved: 'Saved to cloud: {t}',
      cloudLoaded: 'Loaded from cloud.',
      cloudConfirm: 'Load the cloud save? Current progress will be replaced.',
      cloudDate: 'In cloud: {t}',
      cloudNewer: 'cloud is newer',
      cloudOlder: 'local is newer',
      cloudConflictLocal: 'The local save is newer than the cloud. Load the cloud and replace progress anyway?',
      cloudConflictCloud: 'The cloud save is newer than the local one. Load it and replace current progress?',
      cloudError: 'Cloud is unavailable.'
    }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];

  let active = false, ws = null, role = null, room = null, state = null, started = false;
  let raf = 0, keys = {}, peerReady = false, closeCb = null;
  let lobbyMode = 'game', roomMode = 'game', worldActive = false;
  let recent = null, pendingRejoin = false;
  const RECENT_KEY = 'alice-ufa-recent-room';
  try { recent = JSON.parse(localStorage.getItem(RECENT_KEY) || 'null'); } catch (e) { recent = null; }
  const PROFILE_KEY = 'alice-ufa-profile';
  const FRIENDS_KEY = 'alice-ufa-friends';
  const ACCOUNT_KEY = 'alice-ufa-account';
  let account = null;
  try { account = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || 'null'); } catch (e) { account = null; }
  let accountFriends = [];
  function makePlayerCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }
  let profile = null;
  try { profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (e) { profile = null; }
  if (!profile || !profile.code) {
    profile = { code: makePlayerCode(), name: '' };
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (e) { /* ignore */ }
  }
  if (account && account.code) {
    profile.code = account.code;
    profile.name = account.name || profile.name;
  }
  let friends = [];
  try { friends = JSON.parse(localStorage.getItem(FRIENDS_KEY) || '[]') || []; } catch (e) { friends = []; }
  let lastRooms = [];
  function saveFriends() {
    try { localStorage.setItem(FRIENDS_KEY, JSON.stringify(friends)); } catch (e) { /* ignore */ }
    renderFriends();
  }
  function setAccStatus(text, bad) {
    if (!accStatusEl) return;
    accStatusEl.textContent = text || '';
    accStatusEl.style.color = bad ? '#ff9a8a' : '';
  }
  function renderAccount() {
    const logged = !!account;
    if (accWhoEl) {
      accWhoEl.hidden = !logged;
      if (logged) accWhoEl.textContent = (account.name || '') + ' · ' + account.code;
    }
    if (accLogoutBtn) accLogoutBtn.hidden = !logged;
    if (accountForms) accountForms.hidden = logged;
    if (accCloudEl) accCloudEl.hidden = !logged;
    if (logged) refreshCloudMeta(); else setCloudStatus('');
    if (logged && myCodeEl) myCodeEl.textContent = account.code;
  }
  function useAccount(a) {
    account = { token: a.token, code: a.code, name: a.name };
    try { localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account)); } catch (e) { /* ignore */ }
    accountFriends = Array.isArray(a.friends) ? a.friends : [];
    profile.code = a.code;
    profile.name = a.name || profile.name;
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (e) { /* ignore */ }
    if (nameEl) nameEl.value = a.name || nameEl.value;
    renderAccount();
    setAccStatus(L().accLogged, false);
    renderFriends();
    fetchAccountFriends();
  }
  async function accountApi(path, body) {
    const res = await fetch(base() + path, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    return await res.json().catch(() => ({}));
  }
  async function fetchAccountFriends() {
    if (!account) return;
    try {
      const data = await accountApi('/api/friends?token=' + encodeURIComponent(account.token));
      if (data && data.ok && Array.isArray(data.friends)) {
        accountFriends = data.friends;
        renderFriends();
      }
    } catch (e) { /* ignore */ }
  }
  function setCloudStatus(text, bad) {
    if (!cloudStatusEl) return;
    cloudStatusEl.textContent = text || '';
    cloudStatusEl.style.color = bad ? '#ff9a8a' : '';
  }
  function cloudDate(ts) {
    try { return new Date(ts).toLocaleString(); } catch (e) { return ''; }
  }
  function localSavedAt() {
    try {
      const s = JSON.parse(localStorage.getItem('alice-ufa-save-v2') || 'null');
      return s && Number(s.savedAt) || 0;
    } catch (e) { return 0; }
  }
  async function refreshCloudMeta() {
    if (!account) { setCloudStatus(''); return; }
    try {
      const data = await accountApi('/api/save/meta?token=' + encodeURIComponent(account.token));
      if (data && data.ok && data.hasSave) {
        const local = localSavedAt();
        let suffix = '';
        if (local && data.updatedAt > local + 60000) suffix = ' · ' + L().cloudNewer;
        else if (local && local > data.updatedAt + 60000) suffix = ' · ' + L().cloudOlder;
        setCloudStatus(L().cloudDate.replace('{t}', cloudDate(data.updatedAt)) + suffix);
      } else setCloudStatus(L().cloudEmpty);
    } catch (e) { setCloudStatus(L().cloudError, true); }
  }
  async function cloudUpload() {
    if (!account) return;
    let save = null;
    try { save = JSON.parse(localStorage.getItem('alice-ufa-save-v2') || 'null'); } catch (e) { save = null; }
    if (!save || !save.started) { setCloudStatus(L().cloudEmptyLocal, true); return; }
    try {
      const data = await accountApi('/api/save', { token: account.token, save });
      if (data && data.ok) setCloudStatus(L().cloudSaved.replace('{t}', cloudDate(data.updatedAt)));
      else setCloudStatus(L().cloudError, true);
    } catch (e) { setCloudStatus(L().cloudError, true); }
  }
  async function cloudDownload() {
    if (!account) return;
    try {
      const data = await accountApi('/api/save?token=' + encodeURIComponent(account.token));
      if (!data || !data.ok || !data.hasSave || !data.save) { setCloudStatus(L().cloudEmpty, true); return; }
      const local = localSavedAt();
      const msg = local && local > (data.updatedAt || 0) + 60000
        ? L().cloudConflictLocal
        : (data.updatedAt || 0) > local + 60000 ? L().cloudConflictCloud : L().cloudConfirm;
      if (!window.confirm(msg)) return;
      screen.hidden = true;
      document.body.classList.remove('modal-open');
      if (window.__UFA && window.__UFA.startContinue) {
        window.__UFA.startContinue(data.save);
        setCloudStatus(L().cloudLoaded);
      } else setCloudStatus(L().cloudError, true);
    } catch (e) { setCloudStatus(L().cloudError, true); }
  }
  function addFriend(code, name) {
    const c = String(code || '').trim().toUpperCase();
    if (!c) return;
    const i = friends.findIndex(f => f.code === c);
    if (i === -1) friends.push({ code: c, name: name || '' });
    else if (name) friends[i].name = name;
    saveFriends();
  }
  function rememberPartner(code, name) {
    if (account) {
      accountApi('/api/friends/add', { token: account.token, code }).then(data => {
        if (data && data.ok && Array.isArray(data.friends)) {
          accountFriends = data.friends;
          renderFriends();
        }
      }).catch(() => {});
    } else addFriend(code, name);
  }
  function renderFriends() {
    if (!friendListEl) return;
    friendListEl.innerHTML = '';
    const src = account ? accountFriends : friends;
    if (!src.length) {
      const p = document.createElement('div');
      p.className = 'room-empty';
      p.textContent = L().noFriends;
      friendListEl.appendChild(p);
      return;
    }
    for (const f of src) {
      const online = lastRooms.find(r => r.hostCode === f.code);
      const row = document.createElement('div');
      row.className = 'friend-row';
      const info = document.createElement('span');
      info.innerHTML = '<b>' + (f.name || f.code) + '</b> · ' + f.code + (online ? ' · ' + L().onlineWord : '');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn small ghost';
      btn.textContent = online ? L().joinRoom : L().offline;
      btn.disabled = !online;
      if (online) btn.addEventListener('click', () => {
        codeEl.value = online.code;
        joinRoom();
      });
      row.appendChild(info); row.appendChild(btn);
      friendListEl.appendChild(row);
    }
  }

  const SERVER_KEY = 'alice-ufa-server';
  const savedServer = () => {
    try {
      const q = new URLSearchParams(location.search).get('server');
      if (q) { localStorage.setItem(SERVER_KEY, q); return q; }
      return localStorage.getItem(SERVER_KEY) || '';
    } catch (e) { return ''; }
  };
  const remoteServer = () => {
    const s = String(savedServer() || '').trim();
    if (!s) return '';
    return (/^https?:\/\//i.test(s) ? s : 'https://' + s).replace(/\/+$/, '');
  };
  const base = () => remoteServer() || (location.protocol === 'file:' ? 'http://localhost:8790' : location.origin);
  const wsUrl = () => base().replace(/^http/, 'ws') + '/ws';
  const staticHost = () => !remoteServer() && (location.protocol === 'file:' || /(^|\.)github\.io$/i.test(location.hostname));

  function setStatus(text, bad) {
    statusEl.textContent = text;
    statusEl.classList.toggle('bad', !!bad);
  }
  function requestRooms() {
    if (ws && ws.readyState === 1) {
      try { ws.send(JSON.stringify({ type: 'list_rooms' })); } catch (e) { /* ignore */ }
    }
  }
  function saveProfileName() {
    profile.name = nameEl.value || L().nameAlice;
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (e) { /* ignore */ }
  }
  function saveRecent(data) {
    recent = data;
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
    if (rejoinBtn) {
      rejoinBtn.hidden = !data || staticHost();
      if (data) rejoinBtn.textContent = L().rejoin.replace('{code}', data.code);
    }
  }
  function renderRooms(list) {
    if (!roomsEl) return;
    roomsEl.innerHTML = '';
    if (!list || !list.length) {
      const p = document.createElement('div');
      p.className = 'room-empty';
      p.textContent = L().noRooms;
      roomsEl.appendChild(p);
      return;
    }
    for (const r of list) {
      const row = document.createElement('div');
      row.className = 'room-row';
      const info = document.createElement('span');
      info.innerHTML = '<b>' + r.code + '</b> · ' + (r.mode === 'world' ? L().modeWorld : L().modeGame) + ' · ' + r.players + '/2';
      const j = document.createElement('button');
      j.type = 'button';
      j.textContent = L().joinRoom;
      j.addEventListener('click', () => {
        codeEl.value = r.code;
        joinRoom();
      });
      if (r.hostCode && r.hostCode !== profile.code) {
        const star = document.createElement('button');
        star.type = 'button';
        star.textContent = '☆';
        star.title = 'friend';
        star.addEventListener('click', () => {
          addFriend(r.hostCode, r.host);
          star.textContent = '★';
        });
        row.appendChild(info); row.appendChild(star); row.appendChild(j);
      } else {
        row.appendChild(info); row.appendChild(j);
      }
      roomsEl.appendChild(row);
    }
  }
  function roleLine() {
    return role === 'p1' ? L().youAlice : L().youRobert;
  }
  function applyLabels() {
    const q = sel => screen.querySelector(sel);    const eyebrow = q('.online-head .eyebrow');
    const h2 = q('.online-head h2');
    const serverLabel = document.getElementById('onlineServerLabel');
    if (eyebrow) eyebrow.textContent = L().kicker;
    if (h2) h2.textContent = L().title;
    const nameSpan = nameEl.closest('label') && nameEl.closest('label').querySelector('span');
    const codeSpan = codeEl.closest('label') && codeEl.closest('label').querySelector('span');
    if (nameSpan) nameSpan.textContent = L().nameLabel;
    if (codeSpan) codeSpan.textContent = L().codeLabel;
    if (cloudSaveBtn) cloudSaveBtn.textContent = L().cloudSave;
    if (cloudLoadBtn) cloudLoadBtn.textContent = L().cloudLoad;
    createBtn.textContent = L().create;
    joinBtn.textContent = L().join;
    const roomSpan = roomEl.querySelector('span');
    if (roomSpan) roomSpan.textContent = L().roomLabel;
    copyBtn.textContent = L().copy;
    startBtn.textContent = L().start;
    inviteBtn.textContent = L().invite;
    hintEl.textContent = L().hint;
    if (serverLabel) serverLabel.textContent = L().serverLabel;
    if (serverSetBtn) serverSetBtn.textContent = L().serverBtn || 'Сервер';
    leaveBtn.textContent = L().leave;
    restartBtn.textContent = L().restart;
    for (const b of modeBtns) b.textContent = b.dataset.mode === 'world' ? L().modeWorld : L().modeGame;
    if (worldEnterBtn) worldEnterBtn.textContent = L().enterWorld;
    if (roomsHead) roomsHead.textContent = L().rooms;
    if (refreshBtn) refreshBtn.textContent = L().refresh;
    if (rejoinBtn && recent && recent.code) rejoinBtn.textContent = L().rejoin.replace('{code}', recent.code);
    if (myCodeEl) myCodeEl.textContent = profile.code;
    if (copyCodeBtn) copyCodeBtn.textContent = L().copyCode;
    if (!nameEl.value || nameEl.value === 'Элис' || nameEl.value === 'Alice') nameEl.value = L().nameAlice;
  }
  function open(onClose) {
    active = true;
    closeCb = onClose || null;
    screen.hidden = false;
    applyLabels();
    lobbyMode = 'game'; roomMode = 'game'; worldActive = false;
    setMode('game');
    if (worldEnterBtn) worldEnterBtn.hidden = true;
    pendingRejoin = false;
    if (rejoinBtn) {
      rejoinBtn.hidden = !(recent && recent.code) || staticHost();
      if (recent && recent.code) rejoinBtn.textContent = L().rejoin.replace('{code}', recent.code);
    }
    if (myCodeEl) myCodeEl.textContent = profile.code;
    renderFriends();
    renderAccount();
    if (account) fetchAccountFriends();
    serverEl.textContent = base();
    setStatus(L().connecting);
    lobbyEl.hidden = false; gameWrap.hidden = true; overEl.hidden = true;
    roomEl.hidden = true; startBtn.hidden = true; inviteBtn.hidden = true;
    if (staticHost()) {
      setStatus(L().pagesBlocked, true);
      createBtn.disabled = true; joinBtn.disabled = true;
      for (const b of modeBtns) b.disabled = true;
      if (worldEnterBtn) worldEnterBtn.hidden = true;
      hintEl.textContent = L().pagesBlocked;
      serverEl.textContent = 'npm start';
      if (accountForms) accountForms.hidden = true;
      if (accountBlock) accountBlock.hidden = true;
      setAccStatus(L().pagesBlocked, true);
      return;
    }
    connect();
  }
  function setMode(mode) {
    lobbyMode = mode === 'world' ? 'world' : 'game';
    for (const b of modeBtns) b.classList.toggle('active', b.dataset.mode === lobbyMode);
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function wakeServer() {
    for (let i = 0; i < 15; i++) {
      setStatus(L().waking);
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 4500);
        const res = await fetch(base() + '/healthz', { cache: 'no-store', signal: ctrl.signal });
        clearTimeout(timer);
        if (res.ok) return true;
      } catch (e) { /* keep waiting */ }
      await sleep(2000);
    }
    return false;
  }
  async function connect() {
    if (staticHost()) { setStatus(L().pagesBlocked, true); return; }
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    setStatus(L().waking);
    if (!(await wakeServer())) { setStatus(L().serverDown, true); return; }
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    try { ws = new WebSocket(wsUrl()); } catch (e) { setStatus(L().serverDown, true); return; }
    ws.onopen = () => {
      setStatus(L().online);
      createBtn.disabled = false; joinBtn.disabled = false;
      requestRooms();
      if (pendingRejoin && recent) {
        pendingRejoin = false;
        try { ws.send(JSON.stringify({ type: 'rejoin', room: recent.code, token: recent.token })); } catch (e) { /* ignore */ }
      }
    };
    ws.onclose = () => {
      setStatus(L().closed, true);
      started = false; state = null; role = null; room = null;
      if (window.GAME_WORLDCOOP && worldActive) { window.GAME_WORLDCOOP.detach(true); worldActive = false; }
    };
    ws.onerror = () => setStatus(L().serverDown, true);
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (err) { return; }
      if (m.type === 'hello') { setStatus(L().online); return; }
      if (m.type === 'rooms') { lastRooms = m.rooms || []; renderRooms(lastRooms); renderFriends(); return; }
      if (m.type === 'rejoined') {
        room = m.room; role = m.role; peerReady = false;
        roomMode = m.mode === 'world' ? 'world' : 'game';
        saveRecent({ code: room, token: m.token, role: role, mode: roomMode });
        roomEl.hidden = false; roomCodeEl.textContent = room;
        inviteBtn.hidden = false;
        startBtn.hidden = roomMode === 'world' ? true : role !== 'p1';
        if (worldEnterBtn) worldEnterBtn.hidden = true;
        setStatus(L().reconnected);
        return;
      }
      if (m.type === 'created' || m.type === 'joined') {
        room = m.room; role = m.role; peerReady = false;
        roomMode = m.mode === 'world' ? 'world' : 'game';
        saveRecent({ code: room, token: m.token, role: role, mode: roomMode });
        roomEl.hidden = false; roomCodeEl.textContent = room;
        inviteBtn.hidden = false;
        startBtn.hidden = roomMode === 'world' ? true : role !== 'p1';
        if (worldEnterBtn) worldEnterBtn.hidden = roomMode !== 'world';
        setStatus(roomMode === 'world' ? (role === 'p1' ? L().worldWaiting : L().joined) : (role === 'p1' ? L().created : L().joined));
        return;
      }
      if (m.type === 'ready') {
        peerReady = true;
        if (Array.isArray(m.players)) {
          for (const p of m.players) {
            if (p && p.code && p.code !== profile.code) rememberPartner(p.code, p.name);
          }
        }
        if (roomMode === 'world' && worldEnterBtn) worldEnterBtn.hidden = false;
        if (roomMode === 'world') enterWorldNow();
        setStatus(roomMode === 'world' ? L().worldReady : L().peerJoined);
        requestRooms();
        return;
      }
      if (m.type === 'world_state') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onState(m);
        return;
      }
      if (m.type === 'world_chat') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onChat(m);
        return;
      }
      if (m.type === 'world_emote') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onEmote(m);
        return;
      }
      if (m.type === 'world_gift') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onGift(m);
        return;
      }
      if (m.type === 'world_quest') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onQuest(m);
        return;
      }
      if (m.type === 'world_quest_done') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onQuestDone(m);
        return;
      }
      if (m.type === 'world_wallet') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onWallet(m);
        return;
      }
      if (m.type === 'world_bank') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onBank(m);
        return;
      }
      if (m.type === 'world_bank_done') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onBankDone(m);
        return;
      }
      if (m.type === 'world_traffic') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onTraffic(m);
        return;
      }
      if (m.type === 'world_ride') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onRide(m);
        return;
      }
      if (m.type === 'world_share') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onShare(m);
        return;
      }
      if (m.type === 'world_pay') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onPay(m);
        return;
      }
      if (m.type === 'world_heist') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onHeist(m);
        return;
      }
      if (m.type === 'world_prison') {
        if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.onPrison(m);
        return;
      }
      if (m.type === 'started') {
        started = true; state = m.state; keys = {};
        lobbyEl.hidden = true; gameWrap.hidden = false; overEl.hidden = true;
        roleEl.textContent = roleLine();
        setStatus(L().playing);
        if (!raf) raf = requestAnimationFrame(renderLoop);
        return;
      }
      if (m.type === 'snap') {
        state = m.state;
        if (!started) {
          started = true; lobbyEl.hidden = true; gameWrap.hidden = false; overEl.hidden = true;
          roleEl.textContent = roleLine();
          if (!raf) raf = requestAnimationFrame(renderLoop);
        }
        return;
      }
      if (m.type === 'gameover') {
        started = false; state = null;
        overEl.hidden = false; finalEl.textContent = L().scoreLabel + ': ' + m.score;
        restartBtn.hidden = role !== 'p1';
        setStatus(L().gameOver);
        return;
      }
      if (m.type === 'stopped' || m.type === 'peer_left') {
        started = false; state = null;
        gameWrap.hidden = true; lobbyEl.hidden = false; overEl.hidden = true;
        startBtn.hidden = role !== 'p1';
        if (worldActive && window.GAME_WORLDCOOP) { window.GAME_WORLDCOOP.detach(true); worldActive = false; }
        setStatus(m.type === 'peer_left' ? L().peerLeft : L().stopped, true);
        return;
      }
      if (m.type === 'error') {
        if (m.error === 'seat_not_found' || m.error === 'room_not_found') {
          if (recent) saveRecent(null);
          setStatus(L().rejoinFail, true);
          return;
        }
        const text = m.error === 'room_full' ? L().full : m.error === 'seat_taken' ? L().rejoinFail : L().serverErr;
        setStatus(text, true);
      }
    };
  }
  function close(silent) {
    active = false;
    if (window.GAME_WORLDCOOP && worldActive) { window.GAME_WORLDCOOP.detach(true); worldActive = false; }
    if (ws) { try { ws.send(JSON.stringify({ type: 'leave' })); ws.close(); } catch (e) {} }
    ws = null; started = false; state = null; role = null; room = null;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    screen.hidden = true;
    const f = closeCb; closeCb = null;
    if (f) f();
    if (!silent) setStatus(L().offline);
  }
  function abort() { close(true); }

  function createRoom() {
    if (!ws || ws.readyState !== 1) return setStatus(L().noConn, true);
    saveProfileName();
    ws.send(JSON.stringify({ type: 'create', name: nameEl.value || L().nameAlice, mode: lobbyMode, code: profile.code }));
  }
  function joinRoom() {
    const code = (codeEl.value || '').trim().toUpperCase();
    if (code.length !== 4) return setStatus(L().code4, true);
    if (!ws || ws.readyState !== 1) return setStatus(L().noConn, true);
    saveProfileName();
    ws.send(JSON.stringify({ type: 'join', room: code, name: nameEl.value || L().nameRobert, code: profile.code }));
  }
  async function invite() {
    if (!room) return;
    setStatus(L().inviteSending);
    try {
      const res = await fetch(base() + '/api/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: 'maksyutoff90@gmail.com',
          subject: L().emailSubject + room,
          text: L().emailBody + room + L().emailBody2 + base() + L().emailBody3
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) setStatus(L().mailSent);
      else if (data.error === 'smtp_not_configured') setStatus(L().mailSmtp, true);
      else setStatus(L().mailFail + (data.error || res.status), true);
    } catch (e) {
      setStatus(L().mailDown, true);
    }
  }

  function sendMove() {
    if (!ws || ws.readyState !== 1 || !started) return;
    ws.send(JSON.stringify({ type: 'move', left: !!keys.KeyA, right: !!keys.KeyD }));
  }
  function keyDown(e) {
    if (!active || !started) return;
    if (['KeyA', 'KeyD', 'KeyW', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.KeyA = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.KeyD = true;
    if ((e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') && !e.repeat) {
      if (ws && ws.readyState === 1 && started) ws.send(JSON.stringify({ type: 'jump' }));
    }
    sendMove();
  }
  function keyUp(e) {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.KeyA = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.KeyD = false;
    sendMove();
  }

  function renderLoop() {
    raf = 0;
    if (!active) return;
    if (state) draw(state);
    if (started) raf = requestAnimationFrame(renderLoop);
  }
  function draw(st) {
    c.fillStyle = '#7fc6d4'; c.fillRect(0, 0, 480, 270);
    c.fillStyle = '#5b8f4a'; c.fillRect(0, 190, 480, 80);
    c.fillStyle = '#7ab86a'; c.fillRect(0, 190, 480, 5);
    c.fillStyle = '#4a753c'; c.fillRect(0, 238, 480, 32);
    for (let i = 0; i < 10; i++) { c.fillStyle = '#8ac47a'; c.fillRect(i * 52, 212, 22, 3); }
    for (const it of st.items || []) {
      if (it.kind === 'coin') {
        c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(it.x, it.y, 7, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e8b45a'; c.beginPath(); c.arc(it.x, it.y, 5, 0, Math.PI * 2); c.fill();
      } else if (it.kind === 'heart') {
        c.fillStyle = '#ff6a8a'; heart(it.x, it.y, 1.3);
      } else {
        c.fillStyle = '#1b2026'; c.beginPath(); c.arc(it.x, it.y, 7, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#8a5a32'; c.fillRect(it.x - 1, it.y - 10, 2, 4);
        c.fillStyle = '#ffb040'; c.fillRect(it.x + 1, it.y - 12, 3, 2);
      }
    }
    if (window.GAME_ART) {
      window.GAME_ART.drawPerson(c, st.p1.x, st.p1.y, ALICE, st.p1.dir, st.p1.frame, 1.25);
      window.GAME_ART.drawPerson(c, st.p2.x, st.p2.y, ROBERT, st.p2.dir, st.p2.frame, 1.25);
    }
    c.fillStyle = 'rgba(8,14,21,.68)'; c.fillRect(8, 8, 150, 22); c.fillRect(330, 8, 142, 22);
    c.font = '700 8px "Golos Text", sans-serif'; c.textAlign = 'left';
    c.fillStyle = '#9fe0a8'; c.fillText(L().alice + (role === 'p1' ? ' · ' + L().you : ''), 14, 22);
    c.fillStyle = '#ffd98a'; c.fillText(L().scoreLabel.toUpperCase() + ' ' + (st.score || 0), 168, 22);
    c.fillStyle = '#cfe6ff'; c.fillText(Math.ceil(st.time || 0) + L().seconds, 342, 22);
    c.fillStyle = '#9fd0e8'; c.fillText(L().robert + (role === 'p2' ? ' · ' + L().you : ''), 394, 22);
    scoreEl.textContent = L().scoreLabel + ': ' + (st.score || 0);
    timeEl.textContent = Math.ceil(st.time || 0) + L().seconds;
  }
  function heart(x, y, s) {
    c.beginPath();
    c.moveTo(x, y + 3 * s);
    c.bezierCurveTo(x - 6 * s, y - 2 * s, x - 4 * s, y - 8 * s, x, y - 4 * s);
    c.bezierCurveTo(x + 4 * s, y - 8 * s, x + 6 * s, y - 2 * s, x, y + 3 * s);
    c.fill();
  }

  for (const b of modeBtns) {
    b.addEventListener('click', () => {
      if (room || started) return;
      setMode(b.dataset.mode);
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
    });
  }
  if (refreshBtn) refreshBtn.addEventListener('click', requestRooms);
  if (friendAddBtn) friendAddBtn.addEventListener('click', () => {
    const code = friendCodeInput ? friendCodeInput.value.trim().toUpperCase() : '';
    if (!code) return;
    if (account) {
      accountApi('/api/friends/add', { token: account.token, code }).then(data => {
        if (data && data.ok && Array.isArray(data.friends)) {
          accountFriends = data.friends;
          renderFriends();
          setAccStatus(L().accLogged, false);
        } else setAccStatus(L().accBadLogin, true);
      }).catch(() => setAccStatus(L().accOffline, true));
    } else {
      addFriend(code, '');
    }
    if (friendCodeInput) friendCodeInput.value = '';
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok');
  });
  if (copyCodeBtn) copyCodeBtn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(profile.code); setStatus(profile.code); } catch (e) { setStatus(profile.code); }
  });
  if (accLoginBtn) accLoginBtn.addEventListener('click', async () => {
    const code = (accCodeEl && accCodeEl.value || '').trim().toUpperCase();
    const pass = accPassEl ? accPassEl.value : '';
    if (!code || !pass) return setAccStatus(L().accBadLogin, true);
    try {
      const data = await accountApi('/api/login', { code, password: pass });
      if (data && data.ok) useAccount(data);
      else setAccStatus(L().accBadLogin, true);
    } catch (e) { setAccStatus(L().accOffline, true); }
  });
  if (accRegisterBtn) accRegisterBtn.addEventListener('click', async () => {
    const name = (accNameEl && accNameEl.value || '').trim();
    const pass = accPassEl ? accPassEl.value : '';
    if (name.length < 2 || pass.length < 4) return setAccStatus(L().accNeedName, true);
    try {
      const data = await accountApi('/api/register', { name, password: pass });
      if (data && data.ok) { useAccount(data); setAccStatus(L().accRegistered, false); }
      else setAccStatus(L().accBadLogin, true);
    } catch (e) { setAccStatus(L().accOffline, true); }
  });
  if (accLogoutBtn) accLogoutBtn.addEventListener('click', async () => {
    if (account) {
      try { await accountApi('/api/logout', { token: account.token }); } catch (e) { /* ignore */ }
    }
    account = null;
    accountFriends = [];
    try { localStorage.removeItem(ACCOUNT_KEY); } catch (e) { /* ignore */ }
    renderAccount();
    renderFriends();
    setAccStatus('', false);
  });
  if (cloudSaveBtn) cloudSaveBtn.addEventListener('click', cloudUpload);
  if (cloudLoadBtn) cloudLoadBtn.addEventListener('click', cloudDownload);
  if (rejoinBtn) rejoinBtn.addEventListener('click', () => {
    if (!recent) return;
    if (ws && ws.readyState === 1) {
      try { ws.send(JSON.stringify({ type: 'rejoin', room: recent.code, token: recent.token })); } catch (e) { /* ignore */ }
    } else {
      pendingRejoin = true;
      connect();
    }
  });
  function enterWorldNow() {
    if (!ws || ws.readyState !== 1 || roomMode !== 'world' || !room) return false;
    if (worldActive) { screen.hidden = true; return true; }
    worldActive = true;
    if (window.GAME_WORLDCOOP) window.GAME_WORLDCOOP.attach(ws, { role, room, peerName: role === 'p1' ? 'Robert' : 'Alice' });
    screen.hidden = true;
    return true;
  }
  if (worldEnterBtn) worldEnterBtn.addEventListener('click', () => {
    enterWorldNow();
  });
  createBtn.addEventListener('click', createRoom);
  joinBtn.addEventListener('click', joinRoom);
  startBtn.addEventListener('click', () => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'start' })); });
  restartBtn.addEventListener('click', () => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'restart' })); });
  inviteBtn.addEventListener('click', invite);
  copyBtn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(room || ''); setStatus(L().copied); } catch (e) { setStatus(L().code + room); }
  });
  if (serverSetBtn) serverSetBtn.addEventListener('click', () => {
    const next = window.prompt(L().serverPrompt, remoteServer() || '');
    if (next === null) return;
    const v = next.trim();
    try {
      if (v) localStorage.setItem(SERVER_KEY, v);
      else localStorage.removeItem(SERVER_KEY);
    } catch (e) { /* ignore */ }
    setStatus(L().serverSaved);
    if (serverEl) serverEl.textContent = base();
    close(false);
    open();
  });
  leaveBtn.addEventListener('click', () => {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'leave' }));
    started = false; state = null; role = null; room = null;
    roomEl.hidden = true; startBtn.hidden = true; inviteBtn.hidden = true;
    lobbyEl.hidden = false; gameWrap.hidden = true; overEl.hidden = true;
    setStatus(L().leftRoom);
  });
  closeBtn.addEventListener('click', () => close(false));
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  if (window.UFA_I18N) window.UFA_I18N.onChange(() => {
    if (!active) return;
    applyLabels();
    if (!started) setStatus(role ? (role === 'p1' ? L().created : L().joined) : L().connecting);
    else { roleEl.textContent = roleLine(); if (state) draw(state); }
  });

  window.GAME_ONLINE = { open, abort, get active() { return active; } };
})();
