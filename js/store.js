/* =========================================================
   МАГАЗИН — касса со штрихкодами и мерчендайзер
   ========================================================= */
(function () {
  'use strict';

  const T = (k, v) => window.UFA_I18N ? window.UFA_I18N.t(k, v) : k;
  const screen = document.getElementById('storeScreen');
  const gameEl = document.getElementById('storeGame');
  const customerEl = document.getElementById('storeCustomer');
  const sideEl = document.getElementById('storeSide');
  const eyebrowEl = document.getElementById('storeEyebrow');
  const titleEl = document.getElementById('storeTitle');
  const timerEl = document.getElementById('storeTimer');
  const progressEl = document.getElementById('storeProgress');
  const hintEl = document.getElementById('storeHint');
  const payEl = document.getElementById('storePay');
  const exitBtn = document.getElementById('storeExit');

  const STR = {
    ru: {
      store: 'Магазин', cashier: 'Касса', merch: 'Мерчендайзер', customer: 'Покупатель', shift: 'Смена',
      scan: 'Введи штрихкод', price: 'Цена', total: 'Чек', scanned: 'Пробито',
      errors: 'Ошибки', salary: 'Заработок', check: 'Пробить чек', next: 'Следующий',
      ok: 'Пик! Товар пробит.', wrong: 'Не тот код. Попробуй ещё.',
      timeUp: 'Время вышло.', done: 'Смена окончена', collect: 'Забрать',
      hintScan: 'Смотри на штрихкод и набери 4 цифры на клавиатуре.',
      hintCheck: 'Все товары пробиты. Нажми «Пробить чек».',
      hintMerch: 'Выбери товар, затем полку с такой же категорией.',
      shelves: 'Полки', queue: 'Товар', empty: 'Пусто', placed: 'Расставлено',
      categories: { bread: 'Хлеб', dairy: 'Молочное', produce: 'Овощи', drinks: 'Напитки', sweets: 'Сладости', home: 'Бытовое' },
      product: 'Товар', result: 'Смена завершена', base: 'База', bonus: 'Бонус',
      customerN: 'Покупатель {n}/{m}', itemN: 'Товар {n}/{m}',
      restockHint: 'Выбери полку с нехваткой товара и пополни её. Чем больше пополнишь — тем больше заработаешь.',
      stockLeft: 'Осталось', restocked: 'Пополнено', boxes: 'Коробки',
      full: 'Полная', missing: 'Не хватает', addOne: 'Пополнить',
      fullShelves: 'Полных полок', noBoxes: 'Коробки закончились', noStock: 'Полки уже полны'
    },
    en: {
      store: 'Store', cashier: 'Checkout', merch: 'Merchandiser', customer: 'Customer', shift: 'Shift',
      scan: 'Enter the barcode', price: 'Price', total: 'Receipt', scanned: 'Scanned',
      errors: 'Mistakes', salary: 'Earnings', check: 'Print receipt', next: 'Next',
      ok: 'Beep! Item scanned.', wrong: 'Wrong code. Try again.',
      timeUp: 'Time is up.', done: 'Shift over', collect: 'Collect',
      hintScan: 'Look at the barcode and type the 4 digits on the keypad.',
      hintCheck: 'All items scanned. Press “Print receipt”.',
      hintMerch: 'Pick a product, then a shelf with the same category.',
      shelves: 'Shelves', queue: 'Stock', empty: 'Empty', placed: 'Stocked',
      categories: { bread: 'Bread', dairy: 'Dairy', produce: 'Produce', drinks: 'Drinks', sweets: 'Sweets', home: 'Household' },
      product: 'Product', result: 'Shift complete', base: 'Base', bonus: 'Bonus',
      customerN: 'Customer {n}/{m}', itemN: 'Item {n}/{m}',
      restockHint: 'Pick a shelf that is low on stock and restock it. The more you restock, the more you earn.',
      stockLeft: 'Stock', restocked: 'Restocked', boxes: 'Boxes',
      full: 'Full', missing: 'Missing', addOne: 'Restock',
      fullShelves: 'Full shelves', noBoxes: 'Out of boxes', noStock: 'Shelves are full'
    }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];
  const S = (k, v) => {
    let s = L()[k] || k;
    if (v) for (const key in v) s = s.replace(new RegExp('\\{' + key + '\\}', 'g'), v[key]);
    return s;
  };

  const PRODUCTS = [
    { id: 'bread', icon: '🍞', ru: 'Хлеб', en: 'Bread', price: 45, cat: 'bread' },
    { id: 'milk', icon: '🥛', ru: 'Молоко', en: 'Milk', price: 60, cat: 'dairy' },
    { id: 'apple', icon: '🍎', ru: 'Яблоки', en: 'Apples', price: 35, cat: 'produce' },
    { id: 'choc', icon: '🍫', ru: 'Шоколад', en: 'Chocolate', price: 80, cat: 'sweets' },
    { id: 'water', icon: '💧', ru: 'Вода', en: 'Water', price: 25, cat: 'drinks' },
    { id: 'soap', icon: '🧼', ru: 'Мыло', en: 'Soap', price: 50, cat: 'home' },
    { id: 'tea', icon: '🍵', ru: 'Чай', en: 'Tea', price: 70, cat: 'drinks' },
    { id: 'cheese', icon: '🧀', ru: 'Сыр', en: 'Cheese', price: 95, cat: 'dairy' },
    { id: 'cookie', icon: '🍪', ru: 'Печенье', en: 'Cookies', price: 55, cat: 'sweets' },
    { id: 'carrot', icon: '🥕', ru: 'Морковь', en: 'Carrots', price: 30, cat: 'produce' }
  ];
  const CATS = ['bread', 'dairy', 'produce', 'drinks', 'sweets', 'home'];
  const CAT_ICON = { bread: '🍞', dairy: '🥛', produce: '🍎', drinks: '🥤', sweets: '🍫', home: '🧴' };
  const CAT_COLOR = { bread: '#d9a64f', dairy: '#e8eef4', produce: '#c8443b', drinks: '#3d6c99', sweets: '#8a5a3a', home: '#5b8f6a' };
  const STOCK_MAX = 8;

  let active = false, mode = 'cashier', cb = null, exitCb = null;
  let timer = 0, timerId = 0, finished = false, result = null;
  let cashier = null, merch = null, stockRef = null;

  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function productName(p) { return window.UFA_I18N && window.UFA_I18N.lang === 'en' ? p.en : p.ru; }
  function makeBarcode() { let s = ''; for (let i = 0; i < 4; i++) s += rnd(10); return s; }

  function open(opts) {
    active = true; mode = opts.mode || 'cashier';
    cb = opts.onDone || null; exitCb = opts.onExit || null;
    stockRef = opts.stock || (window.__UFA && window.__UFA.state && window.__UFA.state.storeStock) || null;
    finished = false; result = null; timer = mode === 'cashier' ? 95 : 70; timerId = 0;
    screen.hidden = false;
    eyebrowEl.textContent = S('store');
    titleEl.textContent = mode === 'cashier' ? S('cashier') : S('merch');
    if (mode === 'cashier') initCashier(); else initMerch();
    startTimer();
    updateHud();
  }

  function close(silent) {
    if (!active) return;
    if (finished && cb) {
      const out = result;
      active = false;
      screen.hidden = true;
      const fn = cb; cb = null; exitCb = null;
      if (fn) fn(out);
      return;
    }
    active = false;
    if (timerId) clearInterval(timerId);
    timerId = 0;
    screen.hidden = true;
    if (!silent && exitCb) exitCb();
  }
  function startTimer() {
    if (timerId) clearInterval(timerId);
    timerId = setInterval(() => {
      if (!active || finished) return;
      timer -= 1;
      updateHud();
      if (timer <= 0) { timer = 0; finish('time'); }
    }, 1000);
  }
  function updateHud() {
    timerEl.textContent = String(Math.max(0, Math.floor(timer / 60))).padStart(2, '0') + ':' + String(Math.max(0, timer % 60)).padStart(2, '0');
    timerEl.classList.toggle('low', timer < 20);
    if (mode === 'cashier' && cashier) {
      progressEl.textContent = S('customerN', { n: Math.min(cashier.customer + 1, 3), m: 3 }) + ' · ' + S('itemN', { n: Math.min(cashier.item + 1, cashier.items.length), m: cashier.items.length });
      payEl.textContent = S('salary') + ': $' + salary();
    } else if (mode === 'merch' && merch) {
      progressEl.textContent = S('restocked') + ': ' + merch.restocked + ' · ' + S('boxes') + ': ' + merch.boxes;
      payEl.textContent = S('salary') + ': $' + salary();
    }
  }

  /* ------------------------------ касса ------------------------------ */
  function initCashier() {
    customerEl.innerHTML = '';
    gameEl.innerHTML = '';
    sideEl.innerHTML = '';
    cashier = { customer: 0, item: 0, items: [], scanned: 0, errors: 0, total: 0, input: '', busy: false, list: [], stage: 'scan' };
    newCustomer();
  }
  function newCustomer() {
    const names = window.UFA_I18N && window.UFA_I18N.lang === 'en'
      ? ['Anna', 'Ilya', 'Rita', 'Sofia', 'Timur', 'Lily']
      : ['Аня', 'Илья', 'Рита', 'Софья', 'Тимур', 'Лиля'];
    cashier.name = pick(names);
    cashier.items = [];
    for (let i = 0; i < 3; i++) {
      const p = pick(PRODUCTS);
      cashier.items.push({ p, code: makeBarcode() });
    }
    cashier.item = 0; cashier.input = ''; cashier.busy = false; cashier.stage = 'scan';
    renderCashier();
  }
  function drawCustomer() {
    customerEl.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'store-customer-card';
    const cv = document.createElement('canvas');
    cv.width = 72; cv.height = 88;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    const look = {
      skin: pick(['#f0c9a5', '#e8bb91', '#dda87e', '#c98d63']),
      hair: pick(['#241a18', '#3b2a20', '#8c5a33', '#5a3a26']),
      hairStyle: pick(['short', 'long', 'short']),
      coat: pick(['#3d6c99', '#8a5a4a', '#5b6b4a', '#7a4a62', '#c8443b']),
      hatType: 'none', pants: '#33414f', noStar: true
    };
    if (window.GAME_ART) window.GAME_ART.drawPerson(c, 36, 78, look, 'down', 0, 2);
    wrap.appendChild(cv);
    const name = document.createElement('strong');
    name.textContent = cashier.name;
    const role = document.createElement('span');
    role.textContent = S('customer') + ' ' + (cashier.customer + 1) + '/3';
    wrap.appendChild(name); wrap.appendChild(role);
    customerEl.appendChild(wrap);
  }
  function renderCashier() {
    drawCustomer();
    gameEl.innerHTML = '';
    if (cashier.stage === 'check') {
      const box = document.createElement('div');
      box.className = 'store-check';
      box.innerHTML = '<p>' + S('total') + ': <strong>$' + cashier.total + '</strong></p>';
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn primary'; b.textContent = S('check');
      b.addEventListener('click', () => {
        if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok');
        cashier.customer++;
        if (cashier.customer >= 3) finish('done');
        else newCustomer();
      });
      box.appendChild(b);
      gameEl.appendChild(box);
    } else {
      const item = cashier.items[cashier.item];
      const card = document.createElement('div');
      card.className = 'store-product';
      card.innerHTML = '<span class="store-product-icon">' + item.p.icon + '</span>' +
        '<span class="store-product-name">' + productName(item.p) + '</span>' +
        '<span class="store-product-price">$' + item.p.price + '</span>';
      const bars = document.createElement('div');
      bars.className = 'store-barcode';
      for (let i = 0; i < 30; i++) {
        const s = document.createElement('i');
        s.style.width = (i % 3 === 0 ? 2 : 1) + 'px';
        s.style.background = i % 4 === 0 ? '#f4ead6' : '#0a1119';
        bars.appendChild(s);
      }
      card.appendChild(bars);
      const digits = document.createElement('div');
      digits.className = 'store-barcode-num';
      digits.textContent = item.code.split('').join(' ');
      card.appendChild(digits);
      gameEl.appendChild(card);

      const input = document.createElement('div');
      input.className = 'store-code';
      for (let i = 0; i < 4; i++) {
        const b = document.createElement('span');
        b.textContent = cashier.input[i] || '·';
        b.className = cashier.input[i] ? 'filled' : '';
        input.appendChild(b);
      }
      gameEl.appendChild(input);

      const pad = document.createElement('div');
      pad.className = 'store-keypad';
      for (let i = 1; i <= 9; i++) addKey(pad, String(i));
      addKey(pad, 'C');
      addKey(pad, '0');
      addKey(pad, '⌫');
      gameEl.appendChild(pad);

      const hint = document.createElement('p');
      hint.className = 'store-inline-hint';
      hint.textContent = S('scan');
      gameEl.appendChild(hint);
    }
    renderCashierSide();
    hintEl.textContent = cashier.stage === 'check' ? S('hintCheck') : S('hintScan');
    updateHud();
  }
  function addKey(pad, label) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'store-key'; b.textContent = label;
    b.addEventListener('click', () => pressKey(label));
    pad.appendChild(b);
  }
  function pressKey(label) {
    if (!cashier || cashier.busy || cashier.stage !== 'scan') return;
    if (label === 'C') { cashier.input = ''; renderCashier(); return; }
    if (label === '⌫') { cashier.input = cashier.input.slice(0, -1); renderCashier(); return; }
    if (!/^\d$/.test(label) || cashier.input.length >= 4) return;
    cashier.input += label;
    if (cashier.input.length === 4) checkCode();
    else renderCashier();
  }
  function checkCode() {
    const item = cashier.items[cashier.item];
    cashier.busy = true;
    if (cashier.input === item.code) {
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok');
      cashier.scanned++;
      cashier.total += item.p.price;
      cashier.list.push(item.p);
      cashier.input = '';
      cashier.item++;
      setTimeout(() => {
        if (!active) return;
        cashier.busy = false;
        if (cashier.item >= cashier.items.length) { cashier.stage = 'check'; }
        renderCashier();
      }, 260);
    } else {
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
      cashier.errors++;
      gameEl.classList.add('shake');
      setTimeout(() => {
        if (!active) return;
        gameEl.classList.remove('shake');
        cashier.input = '';
        cashier.busy = false;
        renderCashier();
      }, 320);
    }
  }
  function renderCashierSide() {
    sideEl.innerHTML = '';
    const h = document.createElement('h3'); h.textContent = S('total'); sideEl.appendChild(h);
    const list = document.createElement('div'); list.className = 'store-cart-list';
    if (!cashier.list.length) {
      const e = document.createElement('p'); e.className = 'store-empty'; e.textContent = '—'; list.appendChild(e);
    }
    for (const p of cashier.list) {
      const row = document.createElement('div'); row.className = 'store-cart-row';
      row.innerHTML = '<span>' + p.icon + ' ' + productName(p) + '</span><strong>$' + p.price + '</strong>';
      list.appendChild(row);
    }
    sideEl.appendChild(list);
    const total = document.createElement('div'); total.className = 'store-total'; total.innerHTML = '<span>' + S('total') + '</span><strong>$' + cashier.total + '</strong>';
    sideEl.appendChild(total);
    const stats = document.createElement('div'); stats.className = 'store-stats';
    stats.innerHTML = '<span>' + S('scanned') + ': ' + cashier.scanned + '</span><span>' + S('errors') + ': ' + cashier.errors + '</span>';
    sideEl.appendChild(stats);
  }

  /* --------------------------- мерчендайзер --------------------------- */
  function initMerch() {
    customerEl.innerHTML = '';
    gameEl.innerHTML = '';
    sideEl.innerHTML = '';
    const stock = stockRef || {};
    for (const c of CATS) {
      if (typeof stock[c] !== 'number') stock[c] = 8;
      stock[c] = Math.max(0, Math.min(STOCK_MAX, stock[c]));
    }
    merch = { stock, boxes: 40, restocked: 0, errors: 0, full: 0, finished: false };
    renderMerch();
  }
  function renderMerch() {
    customerEl.innerHTML = '<div class="store-customer-card store-merch-head"><span class="store-big-icon">📦</span><strong>' + S('merch') + '</strong><span>' + S('restockHint') + '</span></div>';
    gameEl.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'store-restock-grid';
    for (const cat of CATS) {
      const count = merch.stock[cat];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'store-restock-card' + (count >= STOCK_MAX ? ' full' : '');
      card.style.setProperty('--cat', CAT_COLOR[cat]);
      card.disabled = count >= STOCK_MAX || merch.boxes <= 0;
      card.innerHTML =
        '<span class="store-restock-top"><span class="store-restock-icon">' + CAT_ICON[cat] + '</span>' +
        '<span class="store-restock-name">' + S('categories')[cat] + '</span></span>' +
        '<span class="store-restock-count">' + count + ' / ' + STOCK_MAX + '</span>' +
        '<span class="store-stock-bar"><i style="width:' + (count / STOCK_MAX * 100) + '%"></i></span>' +
        '<span class="store-restock-missing">' + (count >= STOCK_MAX ? S('full') : S('missing') + ': ' + (STOCK_MAX - count)) + '</span>' +
        '<span class="store-restock-btn">' + (count >= STOCK_MAX ? S('full') : '+1 · ' + S('addOne')) + '</span>';
      card.addEventListener('click', () => restock(cat));
      grid.appendChild(card);
    }
    gameEl.appendChild(grid);
    renderMerchSide();
    hintEl.textContent = S('restockHint');
    updateHud();
  }
  function restock(cat) {
    if (!merch || finished || merch.boxes <= 0) return;
    if (merch.stock[cat] >= STOCK_MAX) return;
    merch.stock[cat] = Math.min(STOCK_MAX, merch.stock[cat] + 1);
    merch.boxes--;
    merch.restocked++;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('scan');
    renderMerch();
    if (merch.boxes <= 0 || CATS.every(c => merch.stock[c] >= STOCK_MAX)) finish('done');
  }
  function renderMerchSide() {
    sideEl.innerHTML = '';
    const h = document.createElement('h3'); h.textContent = S('stockLeft'); sideEl.appendChild(h);
    const list = document.createElement('div'); list.className = 'store-side-grid';
    let full = 0;
    for (const c of CATS) {
      if (merch.stock[c] >= STOCK_MAX) full++;
      const row = document.createElement('div'); row.className = 'store-side-row';
      row.innerHTML = '<span>' + CAT_ICON[c] + ' ' + S('categories')[c] + '</span><strong>' + merch.stock[c] + '/' + STOCK_MAX + '</strong>';
      list.appendChild(row);
    }
    merch.full = full;
    sideEl.appendChild(list);
    const stats = document.createElement('div'); stats.className = 'store-stats';
    stats.innerHTML = '<span>' + S('boxes') + ': ' + merch.boxes + '</span><span>' + S('restocked') + ': ' + merch.restocked + '</span><span>' + S('fullShelves') + ': ' + full + '</span>';
    sideEl.appendChild(stats);
  }

  /* ------------------------------ итог ------------------------------ */
  function salary() {
    if (mode === 'cashier' && cashier) {
      return Math.max(0, 80 + cashier.scanned * 16 + Math.max(0, 60 - cashier.errors * 8) + Math.round(timer * 0.4));
    }
    if (mode === 'merch' && merch) {
      const full = CATS.filter(c => merch.stock[c] >= STOCK_MAX).length;
      return Math.max(0, 60 + merch.restocked * 12 + full * 18 + Math.round(timer * 0.3));
    }
    return 0;
  }
  function finish(reason) {
    if (finished) return;
    finished = true;
    if (timerId) clearInterval(timerId);
    timerId = 0;
    const pay = salary();
    const scanned = mode === 'cashier' ? cashier.scanned : merch.restocked;
    const errors = mode === 'cashier' ? cashier.errors : merch.errors;
    result = { mode, pay, scanned, errors };
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
    gameEl.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'store-result';
    box.innerHTML = '<p class="store-result-kicker">' + (reason === 'time' ? S('timeUp') : S('result')) + '</p>' +
      '<h3>$' + pay + '</h3>' +
      '<p>' + (mode === 'cashier' ? S('scanned') : S('restocked')) + ': ' + scanned + ' · ' + S('errors') + ': ' + errors + '</p>';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn primary'; b.textContent = S('collect');
    b.addEventListener('click', () => {
      const out = result;
      active = false;
      screen.hidden = true;
      if (cb) cb(out);
      cb = null; exitCb = null;
    });
    box.appendChild(b);
    gameEl.appendChild(box);
    sideEl.innerHTML = '';
    hintEl.textContent = S('done');
    progressEl.textContent = '';
    payEl.textContent = S('salary') + ': $' + pay;
  }

  exitBtn.addEventListener('click', () => close(false));
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(false); return; }
    if (mode === 'cashier' && !finished) {
      if (/^\d$/.test(e.key)) pressKey(e.key);
      else if (e.key === 'Backspace') pressKey('⌫');
      else if (e.key === 'Enter') pressKey('C');
    }
  });

  window.GAME_STORE = { open, get active() { return active; } };
})();
