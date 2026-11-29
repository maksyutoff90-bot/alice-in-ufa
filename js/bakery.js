/* =========================================================
   ПЕКАРНЯ — кондитер: ингредиенты, замес, печь и украшение
   ========================================================= */
(function () {
  'use strict';

  const screen = document.getElementById('bakeryScreen');
  const orderEl = document.getElementById('bakeryOrder');
  const gameEl = document.getElementById('bakeryGame');
  const sideEl = document.getElementById('bakerySide');
  const eyebrowEl = document.getElementById('bakeryEyebrow');
  const titleEl = document.getElementById('bakeryTitle');
  const timerEl = document.getElementById('bakeryTimer');
  const progressEl = document.getElementById('bakeryProgress');
  const hintEl = document.getElementById('bakeryHint');
  const payEl = document.getElementById('bakeryPay');
  const exitBtn = document.getElementById('bakeryExit');

  const STR = {
    ru: {
      bakery: 'Пекарня', confectioner: 'Кондитер', order: 'Заказ', mix: 'Смешай ингредиенты',
      need: 'Нужно', have: 'В миске', bowl: 'Миска', knead: 'Замесить', bake: 'В печь',
      stop: 'Стоп!', bakeNow: 'В печь', decorate: 'Украшение', serve: 'Подать',
      cream: 'Крем', berries: 'Ягоды', chocolate: 'Шоколад', glaze: 'Глазурь',
      quality: 'Качество', errors: 'Ошибки', salary: 'Заработок', timeUp: 'Время вышло.',
      done: 'Смена окончена', collect: 'Забрать', timing: 'Останови в зелёной зоне!',
      mixed: 'Тесто замешано.', baked: 'Выпечка готова!', topped: 'Украшено!',
      wrong: 'Не по рецепту!', extra: 'Лишний ингредиент!', orderN: 'Заказ {n}/{m}',
      flour: 'Мука', sugar: 'Сахар', eggs: 'Яйца', milk: 'Молоко', butter: 'Масло', yeast: 'Дрожжи',
      cake: 'Торт «Уфа»', bun: 'Булочки', eclair: 'Пирожные',
      cakeDesc: 'Торт с кремом и ягодами', bunDesc: 'Сдобные булочки с глазурью', eclairDesc: 'Пирожные с шоколадом'
    },
    en: {
      bakery: 'Bakery', confectioner: 'Pastry chef', order: 'Order', mix: 'Mix the ingredients',
      need: 'Need', have: 'In the bowl', bowl: 'Bowl', knead: 'Knead', bake: 'Bake',
      stop: 'Stop!', bakeNow: 'Into the oven', decorate: 'Decorate', serve: 'Serve',
      cream: 'Cream', berries: 'Berries', chocolate: 'Chocolate', glaze: 'Glaze',
      quality: 'Quality', errors: 'Mistakes', salary: 'Earnings', timeUp: 'Time is up.',
      done: 'Shift over', collect: 'Collect', timing: 'Stop in the green zone!',
      mixed: 'Dough kneaded.', baked: 'Pastry is ready!', topped: 'Decorated!',
      wrong: 'Not in the recipe!', extra: 'Too much!', orderN: 'Order {n}/{m}',
      flour: 'Flour', sugar: 'Sugar', eggs: 'Eggs', milk: 'Milk', butter: 'Butter', yeast: 'Yeast',
      cake: 'Ufa cake', bun: 'Buns', eclair: 'Éclairs',
      cakeDesc: 'Cake with cream and berries', bunDesc: 'Sweet buns with glaze', eclairDesc: 'Chocolate éclairs'
    }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];
  const S = (k, v) => {
    let s = L()[k] || k;
    if (v) for (const key in v) s = s.replace(new RegExp('\\{' + key + '\\}', 'g'), v[key]);
    return s;
  };

  const ING = {
    flour: { icon: '🌾', color: '#e8ddc8' }, sugar: { icon: '🍬', color: '#f4ead6' },
    eggs: { icon: '🥚', color: '#f0d8b8' }, milk: { icon: '🥛', color: '#e8eef4' },
    butter: { icon: '🧈', color: '#f2d878' }, yeast: { icon: '🫧', color: '#d8c8a8' }
  };
  const RECIPES = [
    { id: 'cake', icon: '🎂', need: { flour: 2, sugar: 1, eggs: 2, milk: 1, butter: 1 }, topping: 'cream' },
    { id: 'bun', icon: '🥐', need: { flour: 2, milk: 1, sugar: 1, yeast: 1 }, topping: 'glaze' },
    { id: 'eclair', icon: '🍰', need: { flour: 1, butter: 2, sugar: 1, eggs: 1 }, topping: 'chocolate' }
  ];
  const TOPPINGS = ['cream', 'berries', 'chocolate', 'glaze'];

  let active = false, cb = null, exitCb = null, finished = false, result = null;
  let timer = 0, timerId = 0, index = 0, orders = [], cur = null;
  let phase = 'mix', added = {}, errors = 0, quality = 100, totalPay = 0, results = [];
  let marker = 0, dir = 1, raf = 0, last = 0, zone = 0, zoneW = 0, timing = null, timingScore = 0;

  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];

  function open(opts) {
    active = true; cb = opts && opts.onDone || null; exitCb = opts && opts.onExit || null;
    finished = false; result = null; timer = 120; timerId = 0; index = 0;
    errors = 0; totalPay = 0; results = [];
    orders = RECIPES.slice().sort(() => Math.random() - .5).slice(0, 3);
    screen.hidden = false;
    eyebrowEl.textContent = S('bakery');
    titleEl.textContent = S('confectioner');
    startOrder();
    timerId = setInterval(() => {
      if (!active || finished) return;
      timer--;
      updateHud();
      if (timer <= 0) { timer = 0; finish('time'); }
    }, 1000);
    updateHud();
  }
  function close(silent) {
    if (!active) return;
    if (finished && cb) {
      const out = result;
      active = false; screen.hidden = true;
      const fn = cb; cb = null; exitCb = null; if (fn) fn(out);
      return;
    }
    active = false;
    if (timerId) clearInterval(timerId);
    timerId = 0; cancelAnimationFrame(raf);
    screen.hidden = true;
    if (!silent && exitCb) exitCb();
  }
  function startOrder() {
    if (index >= orders.length) { finish('done'); return; }
    cur = orders[index];
    added = {}; for (const k in cur.need) added[k] = 0;
    cur.added = added;
    phase = 'mix'; timingScore = 0; quality = 100; marker = 0; dir = 1;
    render();
  }
  function updateHud() {
    timerEl.textContent = String(Math.max(0, Math.floor(timer / 60))).padStart(2, '0') + ':' + String(Math.max(0, timer % 60)).padStart(2, '0');
    timerEl.classList.toggle('low', timer < 20);
    progressEl.textContent = S('orderN', { n: Math.min(index + 1, 3), m: 3 }) + ' · ' + S('quality') + ': ' + quality;
    payEl.textContent = S('salary') + ': $' + Math.max(0, totalPay + estimate());
  }
  function estimate() {
    return 60 + Math.max(0, quality) * 2;
  }
  function allMixed() {
    for (const k in cur.need) if ((added[k] || 0) < cur.need[k]) return false;
    return true;
  }
  function render() {
    renderOrder();
    gameEl.innerHTML = '';
    if (phase === 'mix') renderMix();
    else if (phase === 'knead' || phase === 'bake') renderTiming();
    else if (phase === 'bakeReady') renderBakeReady();
    else if (phase === 'top') renderToppings();
    else if (phase === 'serve') renderServe();
    renderSide();
    hintEl.textContent = phase === 'mix' ? S('mix') : phase === 'knead' || phase === 'bake' ? S('timing') : phase === 'top' ? S('decorate') : S('serve');
    updateHud();
  }
  function renderOrder() {
    orderEl.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'bakery-order-card';
    card.innerHTML = '<span class="bakery-order-icon">' + cur.icon + '</span>' +
      '<strong>' + S(cur.id) + '</strong><span>' + S(cur.id + 'Desc') + '</span>' +
      '<em>' + S('order') + ' ' + (index + 1) + '/3</em>';
    orderEl.appendChild(card);
  }
  function renderMix() {
    const bowl = document.createElement('div');
    bowl.className = 'bakery-bowl';
    const icons = [];
    for (const k in added) for (let i = 0; i < added[k]; i++) icons.push(ING[k].icon);
    bowl.innerHTML = '<span class="bakery-bowl-label">' + S('bowl') + '</span><span class="bakery-bowl-items">' + (icons.join(' ') || '·') + '</span>';
    gameEl.appendChild(bowl);

    const grid = document.createElement('div');
    grid.className = 'bakery-ingredients';
    for (const k in ING) {
      const need = cur.need[k] || 0;
      const have = added[k] || 0;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bakery-ing' + (need ? ' needed' : '') + (have >= need && need ? ' done' : '');
      b.innerHTML = '<span>' + ING[k].icon + '</span><strong>' + S(k) + '</strong><small>' + have + (need ? '/' + need : '') + '</small>';
      b.addEventListener('click', () => addIngredient(k));
      grid.appendChild(b);
    }
    gameEl.appendChild(grid);

    const act = document.createElement('button');
    act.type = 'button'; act.className = 'btn primary bakery-action';
    act.textContent = S('knead'); act.disabled = !allMixed();
    act.addEventListener('click', () => startTiming('knead'));
    gameEl.appendChild(act);
  }
  function addIngredient(k) {
    if (phase !== 'mix') return;
    const need = cur.need[k] || 0;
    const have = added[k] || 0;
    if (!need || have >= need) {
      errors++; quality = Math.max(0, quality - 8);
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
      gameEl.classList.add('shake');
      setTimeout(() => { if (active) gameEl.classList.remove('shake'); }, 240);
      hintEl.textContent = need ? S('extra') : S('wrong');
      renderSide(); updateHud();
      return;
    }
    added[k] = have + 1;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
    render();
    if (allMixed()) hintEl.textContent = S('mixed');
  }
  function startTiming(kind) {
    timing = kind; phase = kind; marker = 0; dir = 1;
    zone = 0.3 + Math.random() * 0.35;
    zoneW = kind === 'bake' ? 0.19 : 0.24;
    render();
    if (raf) cancelAnimationFrame(raf);
    last = 0;
    raf = requestAnimationFrame(loop);
  }
  function stopTiming() {
    if (phase !== 'knead' && phase !== 'bake') return;
    const hit = marker >= zone && marker <= zone + zoneW;
    timingScore += hit ? 14 : -12;
    quality = Math.max(0, Math.min(100, quality + (hit ? 10 : -10)));
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(hit ? 'ok' : 'err');
    cancelAnimationFrame(raf); raf = 0;
    if (phase === 'knead') { phase = 'bakeReady'; render(); }
    else { phase = 'top'; render(); }
  }
  function renderTiming() {
    const bar = document.createElement('div');
    bar.className = 'bakery-timing';
    bar.innerHTML = '<span class="bakery-zone" style="left:' + (zone * 100) + '%;width:' + (zoneW * 100) + '%"></span><i class="bakery-marker" style="left:' + (marker * 100) + '%"></i>';
    gameEl.appendChild(bar);
    const p = document.createElement('p');
    p.className = 'bakery-inline-hint';
    p.textContent = S('stop');
    gameEl.appendChild(p);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn primary bakery-action'; b.textContent = S('stop');
    b.addEventListener('click', stopTiming);
    gameEl.appendChild(b);
  }
  function renderBakeReady() {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn primary bakery-action'; b.textContent = S('bakeNow');
    b.addEventListener('click', () => startTiming('bake'));
    gameEl.appendChild(b);
    const p = document.createElement('p'); p.className = 'bakery-inline-hint'; p.textContent = S('mixed'); gameEl.appendChild(p);
  }
  function renderToppings() {
    const grid = document.createElement('div');
    grid.className = 'bakery-toppings';
    for (const t of TOPPINGS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bakery-topping';
      b.innerHTML = '<span>' + ({ cream: '🍦', berries: '🍓', chocolate: '🍫', glaze: '🍯' })[t] + '</span><strong>' + S(t) + '</strong>';
      b.addEventListener('click', () => chooseTopping(t));
      grid.appendChild(b);
    }
    gameEl.appendChild(grid);
    const p = document.createElement('p'); p.className = 'bakery-inline-hint'; p.textContent = S('decorate'); gameEl.appendChild(p);
  }
  function chooseTopping(t) {
    if (phase !== 'top') return;
    if (t === cur.topping) {
      quality = Math.min(100, quality + 12);
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok');
      hintEl.textContent = S('topped');
    } else {
      errors++; quality = Math.max(0, quality - 15);
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
      hintEl.textContent = S('wrong');
    }
    phase = 'serve';
    render();
  }
  function renderServe() {
    const p = document.createElement('p'); p.className = 'bakery-inline-hint';
    p.textContent = S('quality') + ': ' + quality;
    gameEl.appendChild(p);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn primary bakery-action'; b.textContent = S('serve');
    b.addEventListener('click', serveOrder);
    gameEl.appendChild(b);
  }
  function serveOrder() {
    if (phase !== 'serve') return;
    const pay = 60 + Math.max(0, quality) * 2;
    totalPay += pay;
    results.push(quality);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
    index++;
    if (index >= orders.length) finish('done');
    else startOrder();
  }
  function renderSide() {
    sideEl.innerHTML = '';
    const h = document.createElement('h3'); h.textContent = S('need'); sideEl.appendChild(h);
    const list = document.createElement('div'); list.className = 'bakery-need-list';
    for (const k in cur.need) {
      const row = document.createElement('div'); row.className = 'bakery-need-row';
      row.innerHTML = '<span>' + ING[k].icon + ' ' + S(k) + '</span><strong>' + (added[k] || 0) + '/' + cur.need[k] + '</strong>';
      list.appendChild(row);
    }
    sideEl.appendChild(list);
    const stats = document.createElement('div'); stats.className = 'store-stats';
    stats.innerHTML = '<span>' + S('quality') + ': ' + Math.max(0, quality) + '</span><span>' + S('errors') + ': ' + errors + '</span>';
    sideEl.appendChild(stats);
  }
  function loop(now) {
    if (!active || (phase !== 'knead' && phase !== 'bake')) { raf = 0; return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    marker += dir * dt * 0.95;
    if (marker >= 1) { marker = 1; dir = -1; }
    if (marker <= 0) { marker = 0; dir = 1; }
    const m = gameEl.querySelector('.bakery-marker');
    if (m) m.style.left = (marker * 100) + '%';
    raf = requestAnimationFrame(loop);
  }
  function finish(reason) {
    if (finished) return;
    finished = true;
    if (timerId) clearInterval(timerId); timerId = 0;
    cancelAnimationFrame(raf); raf = 0;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
    const pay = totalPay;
    result = { pay, quality: results.length ? Math.round(results.reduce((a, b) => a + b, 0) / results.length) : 0, orders: results.length };
    gameEl.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'bakery-result';
    box.innerHTML = '<p class="store-result-kicker">' + (reason === 'time' ? S('timeUp') : S('done')) + '</p>' +
      '<h3>$' + pay + '</h3><p>' + S('quality') + ': ' + result.quality + ' · ' + S('order') + ': ' + result.orders + '</p>';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn primary'; b.textContent = S('collect');
    b.addEventListener('click', () => {
      const out = result; active = false; screen.hidden = true;
      const fn = cb; cb = null; exitCb = null; if (fn) fn(out);
    });
    box.appendChild(b); gameEl.appendChild(box);
    sideEl.innerHTML = ''; progressEl.textContent = '';
    payEl.textContent = S('salary') + ': $' + pay;
    hintEl.textContent = S('done');
  }

  exitBtn.addEventListener('click', () => close(false));
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(false); }
    else if (e.code === 'Space' || e.code === 'Enter') {
      if (phase === 'knead' || phase === 'bake') { e.preventDefault(); stopTiming(); }
    }
  });
  window.GAME_BAKERY = { open, get active() { return active; } };
})();
