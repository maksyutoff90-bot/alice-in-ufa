/* =========================================================
   ПОДРАБОТКИ И ЭКЗАМЕНЫ — тайминг и взлом
   ========================================================= */
(function () {
  'use strict';
  const T = (k, v) => window.UFA_I18N ? window.UFA_I18N.t(k, v) : k;
  const screen = document.getElementById('sidejobScreen');
  const titleEl = document.getElementById('sidejobTitle');
  const textEl = document.getElementById('sidejobText');
  const roundEl = document.getElementById('sidejobRound');
  const hitsEl = document.getElementById('sidejobHits');
  const barEl = document.querySelector('.sidejob-bar');
  const zoneEl = document.getElementById('sidejobZone');
  const markerEl = document.getElementById('sidejobMarker');
  const seqEl = document.getElementById('sidejobSequence');
  const actionBtn = document.getElementById('sidejobAction');
  const resultEl = document.getElementById('sidejobResult');
  const exitBtn = document.getElementById('sidejobExit');

  let active = false, api = null, mode = 'timing', rounds = 3, round = 0, hits = 0, payPerHit = 0;
  let marker = 0, dir = 1, raf = 0, last = 0, running = false, phase = 'ready', timer = 0;
  let seq = [], seqInput = [], flashing = false;
  const COLORS = ['#c8443b', '#3d6c99', '#5b9b67', '#e8b45a'];

  function open(opts) {
    active = true; api = opts || {};
    mode = opts.mode || 'timing';
    rounds = opts.rounds || 3;
    payPerHit = opts.payPerHit || 0;
    titleEl.textContent = opts.title || T('sidejob.eyebrow');
    textEl.textContent = opts.text || T('sidejob.hint');
    phase = 'ready'; round = 0; hits = 0; marker = 0; dir = 1; timer = 0;
    screen.hidden = false;
    resultEl.hidden = true; resultEl.innerHTML = '';
    seqEl.hidden = mode !== 'sequence';
    actionBtn.hidden = false; actionBtn.disabled = false;
    barEl.style.display = mode === 'sequence' ? 'none' : 'block';
    zoneEl.style.display = 'none'; markerEl.style.display = 'none';
    updateStatus();
    if (mode === 'sequence') {
      actionBtn.textContent = T('sidejob.start');
      seqInput = [];
      seqEl.innerHTML = '';
      buildSequenceButtons();
      seqEl.hidden = true;
    } else {
      actionBtn.textContent = T('sidejob.start');
    }
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function close(silent) {
    active = false; running = false;
    if (raf) cancelAnimationFrame(raf);
    screen.hidden = true;
    if (!silent && api && api.onExit) api.onExit();
  }

  function updateStatus() {
    roundEl.textContent = T('sidejob.round', { n: Math.min(round + 1, rounds), m: rounds });
    hitsEl.textContent = T('sidejob.hits', { n: hits });
  }

  function startTimingRound() {
    phase = 'timing'; running = true; marker = 0; dir = 1; timer = 0;
    const zone = 0.28 + Math.random() * 0.3;
    const width = Math.max(0.14, 0.24 - round * 0.028);
    zoneEl.style.left = (zone * 100) + '%';
    zoneEl.style.width = (width * 100) + '%';
    zoneEl.dataset.left = zone; zoneEl.dataset.width = width;
    zoneEl.style.display = 'block'; markerEl.style.display = 'block';
    markerEl.style.left = '0%';
    actionBtn.textContent = T('sidejob.stop');
    textEl.textContent = T('sidejob.hint');
    updateStatus();
  }

  function stopTiming() {
    if (phase !== 'timing') return;
    const z = parseFloat(zoneEl.dataset.left || 0.5);
    const w = parseFloat(zoneEl.dataset.width || 0.2);
    const hit = marker >= z && marker <= z + w;
    if (hit) hits++;
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(hit ? 'ok' : 'err');
    textEl.textContent = hit ? T('sidejob.hit') : T('sidejob.miss');
    phase = 'pause'; running = false;
    round++;
    updateStatus();
    if (round >= rounds) {
      setResult();
    } else {
      setTimeout(() => { if (active) startTimingRound(); }, 500);
    }
  }

  function buildSequenceButtons() {
    COLORS.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sidejob-seq-btn'; b.style.background = c;
      b.setAttribute('aria-label', String(i + 1));
      b.addEventListener('click', () => {
        if (phase !== 'input' || flashing) return;
        seqInput.push(i);
        if (seqInput[seqInput.length - 1] !== seq[seqInput.length - 1]) {
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('err');
          hits = Math.max(0, hits);
          textEl.textContent = T('sidejob.miss');
          setResult();
          return;
        }
        if (seqInput.length === seq.length) {
          hits = 1;
          if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('ok');
          textEl.textContent = T('sidejob.hit');
          setResult();
        }
      });
      seqEl.appendChild(b);
    });
  }

  function startSequence() {
    seq = [];
    for (let i = 0; i < 4; i++) seq.push(Math.floor(Math.random() * COLORS.length));
    seqInput = [];
    seqEl.hidden = false;
    actionBtn.hidden = true;
    phase = 'show';
    flashing = true;
    textEl.textContent = T('sidejob.sequence');
    let i = 0;
    const tick = () => {
      if (!active) return;
      if (i >= seq.length) {
        flashing = false; phase = 'input';
        textEl.textContent = T('sidejob.repeat');
        return;
      }
      const c = COLORS[seq[i]];
      seqEl.style.boxShadow = '0 0 22px ' + c;
      if (window.GAME_AUDIO) window.GAME_AUDIO.sfx('select');
      setTimeout(() => {
        seqEl.style.boxShadow = 'none';
        i++;
        setTimeout(tick, 220);
      }, 420);
    };
    tick();
  }

  function setResult() {
    phase = 'result'; running = false;
    if (raf) cancelAnimationFrame(raf);
    actionBtn.hidden = true; barEl.style.display = 'none';
    zoneEl.style.display = 'none'; markerEl.style.display = 'none';
    const pay = hits * payPerHit;
    resultEl.hidden = false;
    resultEl.innerHTML = '<p class="sidejob-result-title">' + T('sidejob.result') + '</p>' +
      '<p>' + T('sidejob.hits', { n: hits }) + ' / ' + rounds + '</p>' +
      (pay ? '<p>' + T('sidejob.pay', { n: pay }) + '</p>' : '');
    const bt = document.createElement('button');
    bt.type = 'button'; bt.className = 'btn primary small'; bt.textContent = T('sidejob.done');
    bt.addEventListener('click', () => {
      const out = { hits, rounds, pay, passed: hits >= Math.ceil(rounds * 0.66), mode };
      active = false;
      if (raf) cancelAnimationFrame(raf);
      screen.hidden = true;
      if (api && api.onDone) api.onDone(out);
    });
    resultEl.appendChild(bt);
    if (window.GAME_AUDIO) window.GAME_AUDIO.sfx(hits ? 'level' : 'err');
  }

  function loop(now) {
    if (!active) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (phase === 'timing') {
      marker += dir * dt * (0.9 + round * 0.12);
      if (marker >= 1) { marker = 1; dir = -1; }
      if (marker <= 0) { marker = 0; dir = 1; }
      markerEl.style.left = (marker * 100) + '%';
      timer += dt;
      if (timer > 5) stopTiming();
    }
    raf = requestAnimationFrame(loop);
  }

  actionBtn.addEventListener('click', () => {
    if (mode === 'sequence' && phase === 'ready') startSequence();
    else if (phase === 'ready') { startTimingRound(); }
    else if (phase === 'timing') stopTiming();
  });
  exitBtn.addEventListener('click', () => close(false));
  window.addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (phase === 'timing') stopTiming();
      else if (phase === 'ready') actionBtn.click();
    }
  });
  function updateLanguage() {
    if (active && phase === 'ready') {
      titleEl.textContent = T('sidejob.eyebrow');
      textEl.textContent = T('sidejob.hint');
      actionBtn.textContent = T('sidejob.start');
    }
  }
  if (window.UFA_I18N) window.UFA_I18N.onChange(updateLanguage);
  window.GAME_SIDEJOB = { open, get active() { return active; } };
})();
