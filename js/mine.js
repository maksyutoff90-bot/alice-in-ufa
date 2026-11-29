/* =========================================================
   ШАХТА — кирка, руда и разные металлы
   ========================================================= */
(function () {
  'use strict';

  const T = (k, v) => window.UFA_I18N ? window.UFA_I18N.t(k, v) : k;
  const screen = document.getElementById('mineScreen');
  const wallEl = document.getElementById('mineWall');
  const sideEl = document.getElementById('mineSide');
  const timerEl = document.getElementById('mineTimer');
  const staminaEl = document.getElementById('mineStamina');
  const hintEl = document.getElementById('mineHint');
  const payEl = document.getElementById('minePay');
  const exitBtn = document.getElementById('mineExit');

  const STR = {
    ru: {
      title: 'Руда', shift: 'Смена', stamina: 'Сила', value: 'Стоимость',
      hit: 'Бей киркой по камню. В не каждом камне есть металл.',
      empty: 'Пустая порода', coal: 'Уголь', copper: 'Медь', iron: 'Железо', silver: 'Серебро', gold: 'Золото',
      found: 'Нашла: {name} (+${n})', dust: 'Только пыль…', timeUp: 'Время вышло.',
      result: 'Смена окончена', collect: 'Забрать', ores: 'Добыто', hits: 'Удары',
      pick: 'Удар!', noStamina: 'Силы кончились.', again: 'Ещё удар'
    },
    en: {
      title: 'Ore', shift: 'Shift', stamina: 'Stamina', value: 'Value',
      hit: 'Hit the rock with your pickaxe. Not every rock has metal.',
      empty: 'Empty rock', coal: 'Coal', copper: 'Copper', iron: 'Iron', silver: 'Silver', gold: 'Gold',
      found: 'Found: {name} (+${n})', dust: 'Only dust…', timeUp: 'Time is up.',
      result: 'Shift over', collect: 'Collect', ores: 'Mined', hits: 'Hits',
      pick: 'Hit!', noStamina: 'Out of stamina.', again: 'Hit again'
    }
  };
  const L = () => STR[window.UFA_I18N && window.UFA_I18N.lang === 'en' ? 'en' : 'ru'];
  const S = (k, v) => {
    let s = L()[k] || k;
    if (v) for (const key in v) s = s.replace(new RegExp('\\{' + key + '\\}', 'g'), v[key]);
    return s;
  };

  const ORES = [
    { id: 'coal', icon: '⚫', color: '#4a4a4a', value: 15, weight: 22 },
    { id: 'copper', icon: '🟠', color: '#c8783b', value: 35, weight: 18 },
    { id: 'iron', icon: '⚙️', color: '#8a939c', value: 60, weight: 12 },
    { id: 'silver', icon: '⚪', color: '#c9d0d8', value: 100, weight: 6 },
    { id: 'gold', icon: '🟡', color: '#e8b45a', value: 200, weight: 2 }
  ];

  let active = false, rocks = [], stamina = 0, timer = 0, timerId = 0;
  let collected = [], value = 0, hits = 0, finished = false, cb = null, exitCb = null;

  const rnd = n => Math.floor(Math.random() * n);
  function rollOre() {
    const total = 100;
    let r = Math.random() * total;
    if (r < 42) return null;
    r -= 42;
    for (const o of ORES) {
      if (r < o.weight) return o;
      r -= o.weight;
    }
    return ORES[0];
  }
  function makeRock(i) {
    return { i, hp: 2, ore: rollOre(), revealed: false, hit: 0 };
  }

  function open(opts) {
    active = true; finished = false;
    cb = opts.onDone || null; exitCb = opts.onExit || null;
    stamina = 20; timer = 90; value = 0; hits = 0; collected = [];
    rocks = Array.from({ length: 24 }, (_, i) => makeRock(i));
    screen.hidden = false;
    timerId = setInterval(() => {
      if (!active || finished) return;
      timer -= 1;
      updateHud();
      if (timer <= 0) { timer = 0; finish('time'); }
    }, 1000);
    renderWall();
    renderSide();
    updateHud();
  }
  function close(silent) {
    if (!active) return;
    if (finished && cb) {
      const out = { pay: value, ores: collected.slice(), hits };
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
  function updateHud() {
    timerEl.textContent = String(Math.max(0, Math.floor(timer / 60))).padStart(2, '0') + ':' + String(Math.max(0, timer % 60)).padStart(2, '0');
    timerEl.classList.toggle('low', timer < 20);
    staminaEl.textContent = '⛏ ' + stamina;
    payEl.textContent = S('value') + ': $' + value;
    hintEl.textContent = finished ? S('result') : S('hit');
  }
  function renderWall() {
    wallEl.innerHTML = '';
    rocks.forEach(r => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mine-rock' + (r.revealed ? ' revealed' : '') + (r.hit ? ' cracked' : '');
      if (r.revealed && r.ore) b.style.setProperty('--ore', r.ore.color);
      if (r.revealed) {
        b.innerHTML = r.ore ? '<span class="mine-ore">' + r.ore.icon + '</span>' : '<span class="mine-dust">·</span>';
      } else {
        b.innerHTML = '<span class="mine-crack">' + (r.hit ? '✧' : '') + '</span>';
      }
      b.addEventListener('click', () => swing(r, b));
      wallEl.appendChild(b);
    });
  }
  function swing(rock, el) {
    if (!active || finished || rock.revealed) return;
    if (stamina <= 0) { hintEl.textContent = S('noStamina'); return; }
    stamina--; hits++;
    rock.hp--; rock.hit = 1;
    if (el) {
      const pick = document.createElement('span');
      pick.className = 'mine-pick';
      pick.textContent = '⛏';
      el.appendChild(pick);
      setTimeout(() => pick.remove(), 300);
    }
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('step');
    if (rock.hp <= 0) {
      rock.revealed = true;
      if (rock.ore) {
        collected.push(rock.ore);
        value += rock.ore.value;
        hintEl.textContent = S('found', { name: S(rock.ore.id), n: rock.ore.value });
        if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
      } else {
        hintEl.textContent = S('dust');
        if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
      }
      renderSide();
    } else {
      hintEl.textContent = S('pick') + ' ' + S('again');
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
    }
    updateHud();
    renderSide();
    renderWall();
    if (stamina <= 0) setTimeout(() => { if (active && !finished) finish('stamina'); }, 350);
  }
  function renderSide() {
    sideEl.innerHTML = '';
    const h = document.createElement('h3'); h.textContent = S('ores'); sideEl.appendChild(h);
    const counts = {};
    for (const o of collected) counts[o.id] = (counts[o.id] || 0) + 1;
    const list = document.createElement('div'); list.className = 'mine-list';
    let any = false;
    for (const o of ORES) {
      if (!counts[o.id]) continue;
      any = true;
      const row = document.createElement('div'); row.className = 'mine-row';
      row.innerHTML = '<span>' + o.icon + ' ' + S(o.id) + ' ×' + counts[o.id] + '</span><strong>$' + (counts[o.id] * o.value) + '</strong>';
      list.appendChild(row);
    }
    if (!any) { const p = document.createElement('p'); p.className = 'mine-empty'; p.textContent = '—'; list.appendChild(p); }
    sideEl.appendChild(list);
    const total = document.createElement('div'); total.className = 'mine-total';
    total.innerHTML = '<span>' + S('value') + '</span><strong>$' + value + '</strong>';
    sideEl.appendChild(total);
    const stats = document.createElement('div'); stats.className = 'mine-stats';
    stats.innerHTML = '<span>' + S('stamina') + ': ' + stamina + '</span><span>' + S('hits') + ': ' + hits + '</span>';
    sideEl.appendChild(stats);
  }
  function finish(reason) {
    if (finished) return;
    finished = true;
    if (timerId) clearInterval(timerId);
    timerId = 0;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('level');
    wallEl.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'mine-result';
    box.innerHTML = '<p class="mine-result-kicker">' + (reason === 'time' ? S('timeUp') : S('result')) + '</p>' +
      '<h3>$' + value + '</h3><p>' + S('hits') + ': ' + hits + ' · ' + S('ores') + ': ' + collected.length + '</p>';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn primary'; b.textContent = S('collect');
    b.addEventListener('click', () => {
      const out = { pay: value, ores: collected.slice(), hits };
      active = false;
      screen.hidden = true;
      if (cb) cb(out);
      cb = null; exitCb = null;
    });
    box.appendChild(b);
    wallEl.appendChild(box);
    hintEl.textContent = S('result');
    updateHud();
  }

  exitBtn.addEventListener('click', () => close(false));
  window.addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(false); }
  });

  window.GAME_MINE = { open, get active() { return active; } };
})();
