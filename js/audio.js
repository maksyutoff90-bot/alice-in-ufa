/* =========================================================
   ЗВУК: простая чиптюн-музыка и эффекты на WebAudio
   ========================================================= */
(function () {
  'use strict';

  let ctx = null;
  let master = null;
  let musicGain = null;
  let sfxGain = null;
  let started = false;
  let muted = false;
  let step = 0;
  let nextNote = 0;
  let timer = null;
  let transpose = 0;
  let tempo = 0.27;

  let introActive = false;
  let introStep = 0;
  let introNext = 0;
  let introTimer = null;
  let introStartedAt = 0;

  let theme = null;
  let themeStep = 0;
  let themeNext = 0;
  let themeTimer = null;
  let engineOsc = null, engineGain = null, engineFilter = null, engineOn = false;
  const THEMES = {
    beach: {
      tempo: 0.42, leadType: 'triangle', bassType: 'sine', leadVol: 0.22, bassVol: 0.28,
      lead: [
        72, 76, 79, 84, 79, 76, 74, 79,
        77, 81, 84, 88, 84, 81, 79, 76,
        72, 76, 79, 84, 86, 84, 81, 79,
        77, 76, 74, 72, 0, 0, 0, 0
      ],
      bass: [
        48, 0, 0, 0, 55, 0, 0, 0,
        53, 0, 0, 0, 60, 0, 0, 0,
        48, 0, 0, 0, 55, 0, 0, 0,
        50, 0, 0, 0, 48, 0, 0, 0
      ],
      pad: [60, 64, 67, 64, 60, 64, 67, 72]
    },
    prison: {
      tempo: 0.58, leadType: 'sawtooth', bassType: 'sine', leadVol: 0.13, bassVol: 0.24,
      lead: [
        57, 0, 60, 0, 64, 0, 60, 0,
        55, 0, 58, 0, 62, 0, 58, 0,
        53, 0, 57, 0, 60, 0, 57, 0,
        52, 0, 55, 0, 48, 0, 0, 0
      ],
      bass: [
        33, 0, 0, 0, 33, 0, 0, 0,
        31, 0, 0, 0, 31, 0, 0, 0,
        29, 0, 0, 0, 29, 0, 0, 0,
        28, 0, 0, 0, 24, 0, 0, 0
      ],
      pad: [45, 48, 52, 48, 43, 48, 52, 55]
    }
  };

  /* Оригинальная 8-битная тема вступления — ностальгический неон
     без цитат из чужой музыки. */
  const INTRO_LEAD = [
    74, 0, 77, 0, 81, 0, 79, 0,
    77, 0, 74, 0, 72, 0, 0, 0,
    69, 0, 72, 0, 77, 0, 76, 0,
    74, 0, 0, 0, 69, 0, 0, 0
  ];
  const INTRO_BASS = [
    38, 0, 0, 0, 45, 0, 0, 0,
    41, 0, 0, 0, 48, 0, 0, 0,
    43, 0, 0, 0, 50, 0, 0, 0,
    45, 0, 0, 0, 38, 0, 0, 0
  ];
  const INTRO_PAD = [62, 62, 65, 65, 69, 69, 65, 65];

  try { muted = localStorage.getItem('russia-rpg-muted') === '1'; } catch (e) { /* ignore */ }

  const MELODY = [
    69, 0, 72, 74, 76, 0, 74, 72,
    69, 0, 67, 69, 72, 0, 0, 0,
    74, 76, 77, 79, 76, 0, 74, 72,
    74, 0, 71, 72, 69, 0, 0, 0
  ];
  const BASS = [
    45, 0, 0, 0, 45, 0, 0, 0,
    48, 0, 0, 0, 48, 0, 0, 0,
    43, 0, 0, 0, 43, 0, 0, 0,
    45, 0, 0, 0, 40, 0, 0, 0
  ];
  const CITY_KEYS = {
    moscow: 0, spb: 2, kazan: -2, ekb: 3,
    nsk: -3, vlad: 5, sochi: 4, murmansk: -5
  };

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;
    master.connect(ctx.destination);

    musicGain = ctx.createGain();
    musicGain.gain.value = 0.16;
    musicGain.connect(master);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.5;
    sfxGain.connect(master);

    startMusic();
  }

  function note(freq, time, dur, type, vol, dest) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    o.connect(g);
    g.connect(dest || sfxGain);
    o.start(time);
    o.stop(time + dur + 0.02);
  }

  function scheduleStep(s, t) {
    if (introActive) return;
    const m = MELODY[s];
    const b = BASS[s];
    if (m) {
      note(midiToFreq(m + transpose), t, 0.2, 'triangle', 0.22, musicGain);
      if (s % 8 === 0) note(midiToFreq(m + 12 + transpose), t, 0.5, 'sine', 0.09, musicGain);
    }
    if (b) note(midiToFreq(b + transpose), t, 0.5, 'sine', 0.32, musicGain);
    // мягкая перкуссия
    if (s % 8 === 4) note(120, t, 0.08, 'sine', 0.18, musicGain);
    if (s % 4 === 2) note(900, t, 0.02, 'square', 0.02, musicGain);
  }

  function scheduleIntroStep(s, t) {
    const m = INTRO_LEAD[s];
    const b = INTRO_BASS[s];
    const pad = INTRO_PAD[Math.floor(s / 4) % INTRO_PAD.length];
    if (m) {
      note(midiToFreq(m), t, 0.32, 'square', 0.11, musicGain);
      note(midiToFreq(m + 12), t + 0.005, 0.22, 'triangle', 0.035, musicGain);
    }
    if (b) note(midiToFreq(b), t, 0.65, 'triangle', 0.24, musicGain);
    if (s % 4 === 0) {
      note(midiToFreq(pad), t, 0.9, 'sine', 0.07, musicGain);
      note(midiToFreq(pad + 7), t, 0.9, 'sine', 0.045, musicGain);
    }
    // мягкие "капли" и хэты
    if (s % 2 === 1) note(1800 + (s % 4) * 120, t, 0.02, 'square', 0.015, musicGain);
    if (s % 8 === 2) note(90, t, 0.14, 'sine', 0.2, musicGain);
    if (s === 0 || s === 16) note(midiToFreq(86), t, 0.5, 'sine', 0.02, musicGain);
  }

  function startIntroMusic() {
    init();
    if (!ctx) return;
    introActive = true;
    introStartedAt = ctx.currentTime;
    introStep = 0;
    introNext = ctx.currentTime + 0.1;
    if (introTimer) clearInterval(introTimer);
    introTimer = setInterval(() => {
      if (!ctx || !introActive) return;
      // не даём очереди бесконечно расти, если вкладка уснула
      if (introNext < ctx.currentTime - 1) introNext = ctx.currentTime + 0.05;
      while (introNext < ctx.currentTime + 0.4) {
        scheduleIntroStep(introStep, introNext);
        introNext += 0.31;
        introStep = (introStep + 1) % INTRO_LEAD.length;
      }
    }, 100);
    if (!timer) startMusic();
  }

  function stopIntroMusic() {
    introActive = false;
    if (introTimer) { clearInterval(introTimer); introTimer = null; }
    nextNote = ctx ? ctx.currentTime + 0.2 : 0;
  }

  function scheduleThemeStep(s, t) {
    const th = theme;
    if (!th) return;
    const m = th.lead[s];
    const b = th.bass[s];
    if (m) {
      note(midiToFreq(m), t, th.tempo * 0.92, th.leadType, th.leadVol, musicGain);
      if (s % 8 === 0) note(midiToFreq(m + 12), t + 0.01, th.tempo * 1.8, 'sine', th.leadVol * 0.35, musicGain);
    }
    if (b) note(midiToFreq(b), t, th.tempo * 1.9, th.bassType, th.bassVol, musicGain);
    if (th.pad && s % 8 === 0) {
      const p = th.pad[Math.floor(s / 8) % th.pad.length];
      note(midiToFreq(p), t, th.tempo * 3.2, 'sine', 0.05, musicGain);
      note(midiToFreq(p + 7), t, th.tempo * 3.2, 'sine', 0.03, musicGain);
    }
    if (th === THEMES.beach && s % 8 === 4) note(midiToFreq(96), t, 0.18, 'triangle', 0.04, musicGain);
    if (th === THEMES.prison && s % 16 === 0) note(70, t, 0.5, 'sine', 0.08, musicGain);
  }

  function playTheme(name) {
    init();
    if (!ctx) return;
    const th = THEMES[name];
    if (!th) return;
    if (timer) { clearInterval(timer); timer = null; }
    if (themeTimer) { clearInterval(themeTimer); themeTimer = null; }
    theme = th; themeStep = 0; themeNext = ctx.currentTime + 0.12;
    themeTimer = setInterval(() => {
      if (!ctx || !theme) return;
      if (themeNext < ctx.currentTime - 1) themeNext = ctx.currentTime + 0.05;
      while (themeNext < ctx.currentTime + 0.4) {
        scheduleThemeStep(themeStep, themeNext);
        themeNext += theme.tempo;
        themeStep = (themeStep + 1) % theme.lead.length;
      }
    }, 120);
  }

  function stopTheme() {
    if (themeTimer) { clearInterval(themeTimer); themeTimer = null; }
    theme = null;
    if (!introActive) startMusic();
  }

  function startEngine() {
    if (!ctx) init();
    if (!ctx || engineOn) return;
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 520;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0001;
    engineOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(sfxGain);
    try { engineOsc.start(); } catch (e) { /* ignore */ }
    engineOn = true;
  }
  function updateEngine(speed, max, drunk) {
    if (!ctx) init();
    if (!ctx) return;
    if (!engineOn) startEngine();
    if (!engineOn) return;
    const ratio = clamp01(Math.abs(speed) / Math.max(40, max || 190));
    const freq = 52 + ratio * 150 + (drunk ? Math.sin(ctx.currentTime * 7) * 8 : 0);
    engineOsc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.08);
    engineFilter.frequency.setTargetAtTime(380 + ratio * 900, ctx.currentTime, 0.1);
    engineGain.gain.setTargetAtTime(0.02 + ratio * 0.05, ctx.currentTime, 0.09);
  }
  function stopEngine() {
    if (!ctx || !engineOn) return;
    const osc = engineOsc, g = engineGain;
    engineOn = false; engineOsc = null; engineGain = null; engineFilter = null;
    try {
      g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      osc.stop(ctx.currentTime + 0.18);
    } catch (e) { /* ignore */ }
  }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  function startMusic() {
    if (!ctx || timer || theme) return;
    nextNote = ctx.currentTime + 0.15;
    step = 0;
    timer = setInterval(() => {
      if (!ctx) return;
      while (nextNote < ctx.currentTime + 0.5) {
        scheduleStep(step, nextNote);
        nextNote += tempo;
        step = (step + 1) % MELODY.length;
      }
    }, 120);
    started = true;
  }

  function sfx(name) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + 0.005;
    switch (name) {
      case 'talk':
        note(520 + Math.random() * 90, t, 0.035, 'square', 0.06);
        break;
      case 'select':
        note(660, t, 0.05, 'square', 0.08);
        break;
      case 'ok':
        note(523, t, 0.09, 'triangle', 0.16);
        note(659, t + 0.08, 0.09, 'triangle', 0.16);
        note(784, t + 0.16, 0.16, 'triangle', 0.18);
        break;
      case 'err':
        note(180, t, 0.12, 'sawtooth', 0.12);
        note(140, t + 0.09, 0.16, 'sawtooth', 0.1);
        break;
      case 'stamp':
        note(110, t, 0.12, 'sine', 0.4);
        note(80, t + 0.02, 0.16, 'sine', 0.3);
        note(880, t + 0.1, 0.08, 'triangle', 0.14);
        note(1320, t + 0.17, 0.14, 'triangle', 0.12);
        break;
      case 'level':
        [523, 659, 784, 1047].forEach((f, i) => note(f, t + i * 0.09, 0.22, 'triangle', 0.16));
        break;
      case 'travel':
        note(392, t, 0.12, 'triangle', 0.14);
        note(523, t + 0.11, 0.12, 'triangle', 0.14);
        note(659, t + 0.22, 0.22, 'triangle', 0.16);
        break;
      case 'open':
        note(440, t, 0.04, 'square', 0.05);
        note(660, t + 0.04, 0.05, 'square', 0.05);
        break;
      case 'close':
        note(660, t, 0.04, 'square', 0.05);
        note(440, t + 0.04, 0.05, 'square', 0.05);
        break;
      case 'step':
        note(140 + Math.random() * 30, t, 0.03, 'sine', 0.035);
        break;
      case 'scan':
        note(1240, t, 0.045, 'square', 0.09);
        note(1760, t + 0.05, 0.035, 'square', 0.05);
        break;
      case 'shot':
        note(320, t, 0.05, 'square', 0.12);
        note(140, t + 0.01, 0.09, 'sawtooth', 0.1);
        break;
      case 'pistol':
        note(880, t, 0.035, 'square', 0.17);
        note(240, t + 0.01, 0.1, 'sawtooth', 0.17);
        note(120, t + 0.04, 0.14, 'triangle', 0.12);
        break;
      case 'smg':
        note(740, t, 0.028, 'square', 0.13);
        note(560, t + 0.07, 0.03, 'square', 0.11);
        note(420, t + 0.14, 0.05, 'sawtooth', 0.1);
        break;
      case 'rocket':
        note(180, t, 0.22, 'sawtooth', 0.2);
        note(90, t + 0.04, 0.32, 'sine', 0.24);
        note(1200, t + 0.02, 0.18, 'square', 0.05);
        break;
      case 'skid':
        note(1300, t, 0.08, 'sawtooth', 0.06);
        note(980, t + 0.06, 0.1, 'sawtooth', 0.05);
        note(1500, t + 0.12, 0.07, 'square', 0.035);
        break;
      case 'boom':
        note(90, t, 0.28, 'sawtooth', 0.3);
        note(55, t + 0.03, 0.34, 'sine', 0.34);
        note(180, t + 0.02, 0.2, 'square', 0.12);
        break;
      case 'punch':
        note(240, t, 0.04, 'square', 0.07);
        note(120, t + 0.01, 0.07, 'sine', 0.12);
        break;
      case 'bodyHit':
        note(72, t, 0.09, 'sine', 0.36);
        note(140, t, 0.05, 'sawtooth', 0.16);
        note(1500, t, 0.02, 'square', 0.06);
        break;
      case 'fall':
        note(58, t, 0.2, 'sine', 0.42);
        note(96, t + 0.05, 0.14, 'triangle', 0.18);
        note(220, t + 0.02, 0.05, 'square', 0.06);
        break;
      case 'guard':
        note(520, t, 0.05, 'square', 0.1);
        note(300, t + 0.03, 0.07, 'triangle', 0.08);
        break;
      case 'coin':
        note(1180, t, 0.05, 'square', 0.08);
        note(1560, t + 0.06, 0.06, 'square', 0.07);
        note(980, t + 0.12, 0.08, 'triangle', 0.05);
        break;
      case 'reel':
        note(220, t, 0.04, 'square', 0.05);
        note(180, t + 0.05, 0.04, 'square', 0.04);
        note(260, t + 0.1, 0.04, 'square', 0.04);
        break;
      case 'jackpot':
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => note(f, t + i * 0.08, 0.24, 'triangle', 0.2));
        note(80, t, 0.3, 'sine', 0.2);
        note(120, t + 0.2, 0.3, 'sine', 0.16);
        break;
      case 'ring':
        note(740, t, 0.08, 'square', 0.08);
        note(988, t + 0.1, 0.1, 'square', 0.08);
        note(740, t + 0.24, 0.08, 'square', 0.08);
        note(988, t + 0.34, 0.1, 'square', 0.08);
        break;
      case 'message':
        note(880, t, 0.06, 'triangle', 0.12);
        note(1175, t + 0.07, 0.1, 'triangle', 0.1);
        break;
      case 'purr':
        note(92, t, 0.34, 'sine', 0.055);
        note(118, t + 0.12, 0.28, 'triangle', 0.035);
        note(88, t + 0.24, 0.3, 'sine', 0.045);
        break;
    }
  }

  function setCity(id) {
    transpose = CITY_KEYS[id] || 0;
  }

  function applyMute() {
    if (!ctx) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.05);
    try { localStorage.setItem('russia-rpg-muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
  }

  function toggleMute() {
    muted = !muted;
    applyMute();
    if (!muted) { init(); sfx('select'); }
    return muted;
  }

  function isMuted() { return muted; }

  // запускаем аудио при первом действии пользователя
  const kick = () => { init(); };
  window.addEventListener('pointerdown', kick, { once: true, passive: true });
  window.addEventListener('keydown', kick, { once: true });

  window.GAME_AUDIO = {
    init, sfx, setCity, toggleMute, isMuted, applyMute,
    startIntroMusic, stopIntroMusic, playTheme, stopTheme,
    startEngine, updateEngine, stopEngine
  };
})();
