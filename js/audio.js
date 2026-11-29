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
  let musicVol = 0.16, sfxVol = 0.5;
  try {
    const s = JSON.parse(localStorage.getItem('alice-ufa-audio') || 'null');
    if (s && typeof s.music === 'number') musicVol = Math.max(0, Math.min(1, s.music));
    if (s && typeof s.sfx === 'number') sfxVol = Math.max(0, Math.min(1, s.sfx));
  } catch (e) { /* ignore */ }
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

  // Готовая инструментальная тема вступления (файл в assets/audio).
  // Играет через musicGain, поэтому громкость и mute работают как у остальной музыки.
  let introTrackEl = null;
  let introTrackNode = null;
  let introTrackGain = null;
  let introTrackDirect = false;
  let introTrackOn = false;
  let introTrackToken = 0;
  const INTRO_TRACK_BOOST = 2.8;

  let theme = null;
  let themeStep = 0;
  let themeNext = 0;
  let themeTimer = null;
  let engineOsc = null, engineGain = null, engineFilter = null, engineOn = false;
  let liveName = '';
  let liveTimer = null;
  let liveStep = 0;
  let liveNext = 0;
  let liveStepDur = 0.125;
  let reverb = null;
  let reverbGain = null;
  let noiseBuf = null;
  const LIVE_THEMES = {
    apartment: { bpm: 70, prog: [45, 41, 48, 43], minor: true, style: 'lofi', drums: 0.2, pad: 0.045, bass: 0.13, lead: 0.045, mel: [0, null, 2, null, 4, null, 3, null, 2, null, 4, null, 3, null, 2, null] },
    street: { bpm: 104, prog: [50, 48, 45, 43], minor: false, style: 'city', drums: 0.55, pad: 0.035, bass: 0.14, lead: 0.055, mel: [0, null, 2, 4, null, 3, 2, null, 4, null, 5, 4, 2, null, 0, null] },
    cafe: { bpm: 86, prog: [48, 53, 50, 55], minor: false, style: 'jazz', drums: 0.3, pad: 0.04, bass: 0.13, lead: 0.05, mel: [0, null, 2, null, 4, 3, null, 2, 4, null, 6, 4, 2, null, 0, null] },
    bar: { bpm: 92, prog: [45, 45, 48, 43], minor: true, style: 'blues', drums: 0.4, pad: 0.035, bass: 0.15, lead: 0.05, mel: [0, null, 2, 3, null, 2, 0, null, 4, 3, null, 2, 3, null, 0, null] },
    club: { bpm: 124, prog: [45, 48, 43, 50], minor: true, style: 'club', drums: 0.8, pad: 0.04, bass: 0.16, lead: 0.04, mel: [0, null, 2, 4, null, 3, null, 2, 4, null, 6, null, 4, 3, 2, null] },
    store: { bpm: 96, prog: [48, 50, 45, 53], minor: false, style: 'soft', drums: 0.2, pad: 0.04, bass: 0.1, lead: 0.04, mel: [0, null, 2, 4, null, 2, 3, null, 4, null, 2, 0, null, 2, null, 4] },
    salon: { bpm: 84, prog: [50, 48, 45, 53], minor: false, style: 'soft', drums: 0.15, pad: 0.045, bass: 0.1, lead: 0.04, mel: [0, 2, null, 4, 3, null, 2, 0, 4, null, 3, 2, null, 0, null, 2] },
    bakery: { bpm: 106, prog: [48, 53, 50, 55], minor: false, style: 'soft', drums: 0.3, pad: 0.03, bass: 0.1, lead: 0.045, mel: [0, null, 2, 3, 4, null, 2, 0, 4, null, 5, 4, 2, 0, null, 2] },
    prison: { bpm: 66, prog: [40, 40, 38, 36], minor: true, style: 'prison', drums: 0.15, pad: 0.03, bass: 0.12, lead: 0.035, mel: [0, null, null, 2, null, null, 4, null, 3, null, null, 2, null, null, 0, null] },
    prisonShower: { bpm: 70, prog: [45, 43, 41, 40], minor: true, style: 'soft', drums: 0.08, pad: 0.045, bass: 0.08, lead: 0.03, mel: [0, null, 2, null, 3, null, 2, null, 0, null, 2, null, 4, null, 3, null] }
  };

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
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 18;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    master.connect(limiter);
    limiter.connect(ctx.destination);

    musicGain = ctx.createGain();
    musicGain.gain.value = musicVol;
    musicGain.connect(master);

    reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse();
    reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.22;
    reverb.connect(reverbGain);
    reverbGain.connect(musicGain);
    noiseBuf = makeNoise();

    sfxGain = ctx.createGain();
    sfxGain.gain.value = sfxVol;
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

  function makeImpulse() {
    const len = Math.floor(ctx.sampleRate * 1.7);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
    }
    return buf;
  }
  function makeNoise() {
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  function liveNote(freq, time, dur, type, vol, attack, cut, send) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, time);
    if (type === 'sawtooth' || type === 'square') o.detune.value = (Math.random() - 0.5) * 8;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cut || 2400, time);
    f.Q.value = 0.7;
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + (attack || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(f); f.connect(g); g.connect(musicGain);
    if (reverb && send) {
      const s = ctx.createGain();
      s.gain.value = send;
      g.connect(s); s.connect(reverb);
    }
    o.start(time);
    o.stop(time + dur + 0.06);
  }
  function noiseHit(time, dur, vol, type, freq, q, send) {
    if (!ctx || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type || 'highpass';
    f.frequency.value = freq || 3000;
    f.Q.value = q || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(f); f.connect(g); g.connect(musicGain);
    if (reverb && send) {
      const s = ctx.createGain();
      s.gain.value = send;
      g.connect(s); s.connect(reverb);
    }
    src.start(time);
    src.stop(time + dur + 0.02);
  }
  function kickDrum(time, vol) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(125, time);
    o.frequency.exponentialRampToValueAtTime(44, time + 0.16);
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
    o.connect(g); g.connect(musicGain);
    o.start(time); o.stop(time + 0.24);
  }
  function padChord(root, minor, time, dur, vol) {
    const ints = minor ? [0, 3, 7, 10] : [0, 4, 7, 11];
    for (const i of ints) {
      liveNote(midiToFreq(root + i), time, dur, 'triangle', vol * 0.55, 0.28, 850, 0.35);
      liveNote(midiToFreq(root + i + 12), time, dur, 'sine', vol * 0.22, 0.35, 1200, 0.3);
    }
  }
  function bassNote(root, time, dur, vol) {
    const f = midiToFreq(root);
    liveNote(f, time, dur, 'sine', vol, 0.012, 420, 0.12);
    liveNote(f, time, dur * 0.9, 'triangle', vol * 0.32, 0.008, 300, 0.08);
  }
  function scheduleLiveStep(step, t) {
    const th = LIVE_THEMES[liveName];
    if (!th) return;
    const barStep = step % 16;
    const bar = Math.floor(step / 16);
    const root = th.prog[bar % th.prog.length];
    const scale = th.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    if (barStep === 0) padChord(root, th.minor, t, liveStepDur * 15.5, th.pad);
    const bassAt = th.style === 'club' ? [0, 4, 8, 12]
      : th.style === 'jazz' ? [0, 6, 8, 14]
        : th.style === 'lofi' ? [0, 8, 11]
          : th.style === 'blues' ? [0, 3, 6, 8, 12]
            : th.style === 'prison' ? [0, 8] : [0, 8];
    if (bassAt.includes(barStep)) {
      const oct = th.style === 'club' ? -12 : -12;
      bassNote(root + oct, t, liveStepDur * 3.2, th.bass);
      if (th.style === 'club' && barStep === 14) bassNote(root, t, liveStepDur * 1.6, th.bass * 0.7);
    }
    if (th.style === 'club') {
      if (barStep % 2 === 0) {
        const arp = [0, 3, 7, 10, 12, 10, 7, 3];
        const n = root + 24 + arp[Math.floor(barStep / 2) % arp.length];
        liveNote(midiToFreq(n), t, liveStepDur * 1.35, 'square', th.lead * 0.8, 0.005, 3200, 0.4);
      }
    } else if (th.mel[barStep] != null) {
      const deg = th.mel[barStep] % 7;
      const n = root + 12 + scale[deg];
      liveNote(midiToFreq(n), t, liveStepDur * 2.2, 'triangle', th.lead, 0.008, 1900, 0.35);
    }
    const d = th.drums;
    if (th.style === 'club') {
      if (barStep % 4 === 0) kickDrum(t, 0.15 * d);
      if (barStep === 4 || barStep === 12) noiseHit(t, 0.12, 0.08 * d, 'bandpass', 1750, 1.2, 0.18);
      if (barStep % 2 === 0) noiseHit(t, 0.04, 0.03 * d, 'highpass', 7000, 1, 0);
    } else if (th.style === 'city' || th.style === 'soft') {
      if (barStep === 0 || barStep === 8) kickDrum(t, 0.11 * d);
      if (barStep === 4 || barStep === 12) noiseHit(t, 0.1, 0.05 * d, 'highpass', 2300, 1, 0.12);
      if (barStep % 2 === 0) noiseHit(t, 0.03, 0.022 * d, 'highpass', 6500, 1, 0);
    } else if (th.style === 'jazz') {
      if (barStep === 0) kickDrum(t, 0.07 * d);
      if (barStep === 4 || barStep === 12) noiseHit(t, 0.08, 0.035 * d, 'bandpass', 2500, 0.9, 0.15);
      if ([2, 6, 10, 14].includes(barStep)) noiseHit(t, 0.05, 0.022 * d, 'highpass', 6000, 1, 0);
    } else if (th.style === 'lofi') {
      if (barStep === 0 || barStep === 10) kickDrum(t, 0.09 * d);
      if (barStep === 8) noiseHit(t, 0.1, 0.04 * d, 'bandpass', 1800, 1, 0.15);
      if ([2, 6, 10, 14].includes(barStep)) noiseHit(t, 0.03, 0.018 * d, 'highpass', 5000, 1, 0);
    } else if (th.style === 'blues') {
      if (barStep === 0 || barStep === 8) kickDrum(t, 0.09 * d);
      if (barStep === 4 || barStep === 12) noiseHit(t, 0.09, 0.04 * d, 'bandpass', 2200, 1, 0.12);
      if (barStep % 2 === 0) noiseHit(t, 0.03, 0.02 * d, 'highpass', 6000, 1, 0);
    } else if (th.style === 'prison') {
      if (barStep === 0) noiseHit(t, 0.2, 0.06, 'highpass', 1400, 2.5, 0.4);
      if (barStep === 8) kickDrum(t, 0.05);
    }
  }
  function stopLiveTheme() {
    if (liveTimer) { clearInterval(liveTimer); liveTimer = null; }
    liveName = '';
  }
  function playLocationTheme(name) {
    if (!LIVE_ARR[name]) return;
    init();
    if (!ctx) return;
    if (liveName === name && liveTimer) return;
    startAcousticTheme(name);
  }

  /* =========================================================
     ЖИВОЙ ОРКЕСТР: щипковые струны, электропиано, сакс,
     контрабас, щётки, винил. Всё синтезируется на WebAudio.
     ========================================================= */
  const CHORD_SHAPES = {
    maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], min7: [0, 3, 7, 10],
    m9: [0, 3, 7, 10, 14], min6: [0, 3, 7, 9], dom7: [0, 4, 7, 10],
    sus4: [0, 5, 7, 12], sus2: [0, 2, 7, 12], min: [0, 3, 7], maj: [0, 4, 7]
  };

  const LIVE_ARR = {
    apartment: {
      bpm: 72, swing: 0.12, style: 'lofi', texture: 'vinyl',
      prog: [[53, 'maj7'], [48, 'min7'], [55, 'maj9'], [50, 'min7']],
      lead: 'ep', comp: 0.032, pad: 0.028, bass: 0.15, drums: 0.42,
      mel: [0, null, null, 2, null, 4, null, null, 3, null, 2, null, null, null, 0, null]
    },
    street: {
      bpm: 100, swing: 0.08, style: 'city', texture: 'city',
      prog: [[50, 'maj7'], [47, 'min7'], [43, 'maj9'], [45, 'dom7']],
      lead: 'pluck', comp: 0.036, pad: 0.018, bass: 0.16, drums: 0.62,
      mel: [0, null, 4, 7, null, 9, 7, null, 4, null, 2, 4, null, 0, null, null]
    },
    cafe: {
      bpm: 88, swing: 0.22, style: 'jazz', texture: 'cafe',
      prog: [[48, 'maj9'], [45, 'min7'], [41, 'maj7'], [43, 'dom7']],
      lead: 'sax', comp: 0.036, pad: 0.014, bass: 0.17, drums: 0.5,
      mel: [0, null, 2, 4, 7, null, 4, 2, 4, null, 7, 9, 7, null, 4, null]
    },
    bar: {
      bpm: 84, swing: 0.18, style: 'blues', texture: 'vinyl',
      prog: [[45, 'dom7'], [45, 'dom7'], [48, 'dom7'], [43, 'dom7']],
      lead: 'pluck', comp: 0.03, pad: 0.03, bass: 0.17, drums: 0.48,
      mel: [0, null, 3, 5, 6, null, 5, 3, 0, null, 3, 5, 7, 6, 5, null]
    },
    club: {
      bpm: 124, swing: 0, style: 'club', texture: 'crowd',
      prog: [[45, 'min7'], [48, 'maj7'], [43, 'maj7'], [50, 'min7']],
      lead: 'stab', comp: 0.04, pad: 0.05, bass: 0.18, drums: 0.9,
      mel: [0, null, null, 3, null, 7, null, 10, 7, null, 3, null, 0, null, 7, null]
    },
    chase: {
      bpm: 146, swing: 0, style: 'chase', texture: 'city',
      prog: [[45, 'min7'], [43, 'maj7'], [41, 'min7'], [40, 'min7']],
      lead: 'stab', comp: 0.045, pad: 0.028, bass: 0.2, drums: 0.95,
      mel: [0, null, 0, 3, null, 7, null, 3, 7, null, 10, null, 7, 3, 0, null]
    },
    store: {
      bpm: 94, swing: 0.06, style: 'soft', texture: 'soft',
      prog: [[48, 'maj7'], [50, 'min7'], [53, 'maj7'], [55, 'dom7']],
      lead: 'pluck', comp: 0.032, pad: 0.02, bass: 0.13, drums: 0.36,
      mel: [0, null, 2, 4, null, 2, 3, null, 4, null, 2, 0, null, 2, null, 4]
    },
    salon: {
      bpm: 82, swing: 0.16, style: 'bossa', texture: 'soft',
      prog: [[50, 'maj7'], [48, 'min7'], [46, 'min7'], [45, 'dom7']],
      lead: 'pluck', comp: 0.03, pad: 0.022, bass: 0.13, drums: 0.34,
      mel: [0, 2, null, 4, 3, null, 2, 0, 4, null, 3, 2, null, 0, null, 2]
    },
    bakery: {
      bpm: 104, swing: 0.05, style: 'soft', texture: 'soft',
      prog: [[48, 'maj7'], [53, 'maj7'], [50, 'min7'], [55, 'dom7']],
      lead: 'pluck', comp: 0.03, pad: 0.018, bass: 0.13, drums: 0.42,
      mel: [0, null, 2, 3, 4, null, 2, 0, 4, null, 5, 4, 2, 0, null, 2]
    },
    prison: {
      bpm: 64, swing: 0, style: 'prison', texture: 'clank',
      prog: [[40, 'min7'], [40, 'min7'], [38, 'maj7'], [36, 'min7']],
      lead: 'sax', comp: 0, pad: 0.035, bass: 0.14, drums: 0.16,
      mel: [0, null, null, 2, null, null, 4, null, 3, null, null, 2, null, null, 0, null]
    },
    prisonShower: {
      bpm: 70, swing: 0, style: 'shower', texture: 'water',
      prog: [[45, 'min7'], [43, 'maj7'], [41, 'maj7'], [40, 'min7']],
      lead: 'ep', comp: 0.022, pad: 0.03, bass: 0.09, drums: 0.1,
      mel: [0, null, 2, null, 3, null, 2, null, 0, null, 2, null, 4, null, 3, null]
    }
  };

  const pluckCache = new Map();
  function pluckBuffer(freq) {
    const key = Math.round(freq * 4);
    if (pluckCache.has(key)) return pluckCache.get(key);
    const sr = ctx.sampleRate;
    const N = Math.max(2, Math.round(sr / freq));
    const len = Math.min(Math.floor(sr * 1.4), Math.floor(N * 620));
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const ring = new Float32Array(N);
    let warm = 0;
    for (let i = 0; i < N; i++) { warm = warm * 0.55 + (Math.random() * 2 - 1) * 0.45; ring[i] = warm; }
    let idx = 0;
    for (let i = 0; i < len; i++) {
      const cur = ring[idx];
      const nxt = ring[(idx + 1) % N];
      d[i] = cur * (1 - i / len * 0.35);
      ring[idx] = (cur + nxt) * 0.5 * 0.9975;
      idx = (idx + 1) % N;
    }
    pluckCache.set(key, buf);
    return buf;
  }

  function sendNode(g, send) {
    if (!reverb || !send) return;
    const s = ctx.createGain();
    s.gain.value = send;
    g.connect(s);
    s.connect(reverb);
  }

  function pluckNote(freq, time, dur, vol, send, cut) {
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = pluckBuffer(freq);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cut || 3400, time);
    f.frequency.exponentialRampToValueAtTime(1100, time + Math.max(0.08, Math.min(dur, 0.6)));
    f.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(f); f.connect(g); g.connect(musicGain);
    sendNode(g, send || 0.25);
    src.start(time);
    src.stop(time + dur + 0.05);
  }

  function epNote(freq, time, dur, vol, send) {
    if (!ctx) return;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    const o1 = ctx.createOscillator();
    o1.type = 'sine'; o1.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = 'sine'; o2.frequency.value = freq * 2.004;
    const g2 = ctx.createGain(); g2.gain.value = 0.22;
    const o3 = ctx.createOscillator();
    o3.type = 'sine'; o3.frequency.value = freq * 3.01;
    const g3 = ctx.createGain(); g3.gain.value = 0.07;
    const trem = ctx.createOscillator();
    trem.frequency.value = 4.6 + Math.random();
    const tg = ctx.createGain(); tg.gain.value = vol * 0.12;
    trem.connect(tg); tg.connect(g.gain);
    o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g);
    g.connect(musicGain);
    sendNode(g, send || 0.3);
    const t0 = time, t1 = time + dur + 0.05;
    o1.start(t0); o1.stop(t1); o2.start(t0); o2.stop(t1); o3.start(t0); o3.stop(t1);
    trem.start(t0); trem.stop(t1);
  }

  function saxNote(freq, time, dur, vol, send) {
    if (!ctx) return;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 3.2;
    f.frequency.setValueAtTime(2100, time);
    f.frequency.linearRampToValueAtTime(900, time + dur * 0.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol * 0.9, time + 0.05);
    g.gain.setValueAtTime(vol, time + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.1;
    const vg = ctx.createGain(); vg.gain.value = freq * 0.006;
    vib.connect(vg);
    for (const det of [-4, 4]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      o.detune.value = det;
      vg.connect(o.detune);
      o.connect(f);
      o.start(time); o.stop(time + dur + 0.05);
    }
    f.connect(g); g.connect(musicGain);
    sendNode(g, send || 0.4);
    vib.start(time); vib.stop(time + dur + 0.05);
  }

  function organNote(freq, time, dur, vol, send) {
    if (!ctx) return;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 1500; f.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.06);
    g.gain.setValueAtTime(vol, time + Math.max(0.08, dur - 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    const parts = [[1, 1], [2, 0.45], [3, 0.2], [4, 0.08]];
    for (const [mul, amp] of parts) {
      const o = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = freq * mul;
      const pg = ctx.createGain(); pg.gain.value = amp;
      o.connect(pg); pg.connect(f);
      o.start(time); o.stop(time + dur + 0.05);
    }
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.7;
    const lg = ctx.createGain(); lg.gain.value = freq * 0.0025;
    lfo.connect(lg); lg.connect(f.frequency);
    lfo.start(time); lfo.stop(time + dur + 0.05);
    f.connect(g); g.connect(musicGain);
    sendNode(g, send || 0.35);
  }

  function stabNote(freq, time, dur, vol) {
    if (!ctx) return;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 6;
    f.frequency.setValueAtTime(2400, time);
    f.frequency.exponentialRampToValueAtTime(420, time + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    for (const det of [-7, 0, 7]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      o.detune.value = det;
      o.connect(f);
      o.start(time); o.stop(time + dur + 0.05);
    }
    f.connect(g); g.connect(musicGain);
    sendNode(g, 0.18);
  }

  function uprightBass(freq, time, dur, vol) {
    if (!ctx) return;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.01);
    g.gain.exponentialRampToValueAtTime(vol * 0.28, time + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    const o1 = ctx.createOscillator();
    o1.type = 'triangle'; o1.frequency.setValueAtTime(freq * 1.01, time);
    o1.frequency.exponentialRampToValueAtTime(freq, time + 0.07);
    const o2 = ctx.createOscillator();
    o2.type = 'sine'; o2.frequency.value = freq;
    const g2 = ctx.createGain(); g2.gain.value = 0.7;
    o1.connect(f); o2.connect(g2); g2.connect(f);
    f.connect(g); g.connect(musicGain);
    sendNode(g, 0.12);
    o1.start(time); o1.stop(time + dur + 0.05);
    o2.start(time); o2.stop(time + dur + 0.05);
  }

  function brushHit(time, vol, tone) {
    if (!ctx || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = tone || 1700;
    f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);
    src.connect(f); f.connect(g); g.connect(musicGain);
    sendNode(g, 0.1);
    src.start(time); src.stop(time + 0.24);
  }
  function rideHit(time, vol) {
    if (!ctx || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 5200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.5);
    src.connect(f); f.connect(g); g.connect(musicGain);
    sendNode(g, 0.14);
    src.start(time); src.stop(time + 0.55);
  }
  function hatHit(time, vol) {
    if (!ctx || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 8200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    src.connect(f); f.connect(g); g.connect(musicGain);
    src.start(time); src.stop(time + 0.08);
  }
  function kickSoft(time, vol) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(108, time);
    o.frequency.exponentialRampToValueAtTime(43, time + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.3);
    o.connect(g); g.connect(musicGain);
    o.start(time); o.stop(time + 0.32);
  }
  function clapHit(time, vol) {
    for (let i = 0; i < 3; i++) {
      const t = time + i * 0.012;
      if (!ctx || !noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 1250; f.Q.value = 1.3;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      src.connect(f); f.connect(g); g.connect(musicGain);
      sendNode(g, 0.2);
      src.start(t); src.stop(t + 0.14);
    }
  }
  function clankHit(time, vol) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(187, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * 0.5, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.9);
    o.connect(g); g.connect(musicGain);
    sendNode(g, 0.6);
    o.start(time); o.stop(time + 0.95);
    if (noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 8;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(vol * 0.35, time);
      ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.35);
      src.connect(f); f.connect(ng); ng.connect(musicGain);
      sendNode(ng, 0.5);
      src.start(time); src.stop(time + 0.4);
    }
  }

  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10]
  };
  function chordNotes(root, type, oct, count) {
    const shape = CHORD_SHAPES[type] || CHORD_SHAPES.maj7;
    return shape.slice(0, count || shape.length).map(i => root + 12 + (oct || 0) + i);
  }

  function swingTime(t, s, stepDur, swing) {
    return (s % 2 === 1) ? t + stepDur * (swing || 0) : t;
  }

  function bassLine(style, s, root) {
    if (style === 'jazz') {
      if (s % 4 !== 0) return null;
      const walk = [0, 5, 7, 10];
      return root - 12 + walk[(s / 4) % 4];
    }
    if (style === 'city') {
      if (s === 0 || s === 8) return root - 12;
      if (s === 4 || s === 12) return root - 5;
      if (s === 14) return root - 7;
      return null;
    }
    if (style === 'blues') {
      if (s === 0 || s === 2 || s === 8 || s === 10) return root - 12;
      if (s === 4) return root - 5;
      if (s === 6) return root - 7;
      if (s === 12) return root - 3;
      if (s === 14) return root - 2;
      return null;
    }
    if (style === 'club') {
      if (s === 0 || s === 4 || s === 8 || s === 12) return root - 12;
      if (s === 2 || s === 6 || s === 10 || s === 14) return root - 24;
      return null;
    }
    if (style === 'chase') {
      if (s % 2 === 0) return root - 12 - ((s % 4 === 0) ? 0 : 12);
      return null;
    }
    if (style === 'lofi') {
      if (s === 0) return root - 12;
      if (s === 6) return root - 5;
      if (s === 10) return root - 3;
      if (s === 12) return root - 7;
      return null;
    }
    if (style === 'bossa') {
      if (s === 0) return root - 12;
      if (s === 6) return root - 7;
      if (s === 10) return root - 5;
      return null;
    }
    if (style === 'prison') {
      if (s === 0) return root - 12;
      if (s === 8) return root - 19;
      return null;
    }
    if (style === 'shower') {
      if (s === 0) return root - 12;
      return null;
    }
    if (s === 0) return root - 12;
    if (s === 8) return root - 5;
    return null;
  }

  function compStep(style, s) {
    if (style === 'jazz') return s === 2 || s === 6 || s === 10 || s === 14;
    if (style === 'city') return s === 3 || s === 7 || s === 11 || s === 15;
    if (style === 'blues') return s === 2 || s === 6 || s === 10 || s === 14;
    if (style === 'lofi') return s === 4 || s === 12;
    if (style === 'bossa') return s === 3 || s === 7 || s === 11 || s === 15;
    return s === 4 || s === 12;
  }

  function drumStep(style, s, t, level) {
    const d = level || 0.5;
    if (style === 'club') {
      if (s % 4 === 0) kickSoft(t, 0.24 * d);
      if (s % 4 === 2) hatHit(t, 0.05 * d);
      if (s === 4 || s === 12) clapHit(t, 0.07 * d);
      if (s === 0) clapHit(t, 0.03 * d);
      return;
    }
    if (style === 'chase') {
      if (s % 4 === 0) kickSoft(t, 0.22 * d);
      if (s % 2 === 0) hatHit(t, (s % 4 === 0 ? 0.045 : 0.028) * d);
      if (s === 4 || s === 12) clapHit(t, 0.08 * d);
      if (s === 14 || s === 15) brushHit(t, 0.06 * d, 2600);
      return;
    }
    if (style === 'city' || style === 'soft') {
      if (s === 0 || s === 8) kickSoft(t, 0.16 * d);
      if (s === 4 || s === 12) brushHit(t, 0.09 * d, 1900);
      if (s % 2 === 0) hatHit(t, 0.022 * d);
      return;
    }
    if (style === 'jazz') {
      if (s === 0) kickSoft(t, 0.1 * d);
      if (s % 2 === 0) rideHit(t, (s % 4 === 0 ? 0.055 : 0.032) * d);
      if (s === 4 || s === 12) brushHit(t, 0.1 * d, 1500);
      if (s === 6 || s === 14) brushHit(t, 0.035 * d, 2600);
      return;
    }
    if (style === 'blues') {
      if (s === 0 || s === 8) kickSoft(t, 0.15 * d);
      if (s === 4 || s === 12) brushHit(t, 0.1 * d, 1750);
      if (s % 2 === 0) hatHit(t, 0.018 * d);
      return;
    }
    if (style === 'lofi') {
      if (s === 0 || s === 10) kickSoft(t, 0.13 * d);
      if (s === 8) brushHit(t, 0.08 * d, 1600);
      if (s === 4 || s === 12) hatHit(t, 0.015 * d);
      return;
    }
    if (style === 'bossa') {
      if (s === 0 || s === 8) kickSoft(t, 0.1 * d);
      if (s % 2 === 0) hatHit(t, 0.014 * d);
      if (s === 3 || s === 7 || s === 11 || s === 15) brushHit(t, 0.05 * d, 2200);
      return;
    }
    if (style === 'prison') {
      if (s === 0 && Math.random() < 0.5) kickSoft(t, 0.08);
      return;
    }
    if (style === 'shower') {
      if (s === 0) kickSoft(t, 0.04);
      return;
    }
  }

  function textureStep(th, s, bar, t) {
    if (th.texture === 'vinyl' && (s === 0 || s === 7 || s === 13)) {
      if (!noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'highpass'; f.frequency.value = 2600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.006 + Math.random() * 0.005, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      src.connect(f); f.connect(g); g.connect(musicGain);
      src.start(t); src.stop(t + 0.07);
    } else if (th.texture === 'crowd' && s === 0 && bar % 4 === 0) {
      if (!noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 780; f.Q.value = 0.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.012, t + 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      src.connect(f); f.connect(g); g.connect(musicGain);
      src.start(t); src.stop(t + 2.3);
    } else if (th.texture === 'clank' && s === 0 && bar % 2 === 1) {
      clankHit(t, 0.05);
    } else if (th.texture === 'water' && (s === 3 || s === 11) && Math.random() < 0.5) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(1200 + Math.random() * 500, t);
      o.frequency.exponentialRampToValueAtTime(500, t + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.02, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g); g.connect(musicGain);
      sendNode(g, 0.4);
      o.start(t); o.stop(t + 0.18);
    } else if (th.texture === 'cafe' && s === 9 && Math.random() < 0.18) {
      const o = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = 2100 + Math.random() * 600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.012, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(g); g.connect(musicGain);
      o.start(t); o.stop(t + 0.1);
    }
  }

  function scheduleAcousticStep(step, t) {
    const th = LIVE_ARR[liveName];
    if (!th || !ctx) return;
    const s = step % 16;
    const bar = Math.floor(step / 16);
    const chord = th.prog[bar % th.prog.length];
    const root = chord[0];
    const type = chord[1];
    const scale = type.indexOf('min') === 0 || type === 'm9' ? SCALES.minor : SCALES.major;
    const dur = liveStepDur;
    const st = swingTime(t, s, dur, th.swing);
    const human = 1 + (Math.random() - 0.5) * 0.12;

    if (th.pad > 0 && s === 0) {
      for (const n of chordNotes(root, type, 0, 4)) organNote(midiToFreq(n), t, dur * 15, th.pad * human, 0.4);
    }
    if (th.comp > 0 && compStep(th.style, s)) {
      for (const n of chordNotes(root, type, 0, 4)) epNote(midiToFreq(n), st, dur * 2.6, th.comp * human, 0.3);
    }
    const bass = bassLine(th.style, s, root);
    if (bass != null && th.bass > 0) {
      const bd = th.style === 'jazz' ? dur * 3.2 : th.style === 'club' ? dur * 2 : dur * 4;
      uprightBass(midiToFreq(bass), st, bd, th.bass * human);
    }

    if (th.lead === 'stab') {
      if (s === 2 || s === 6 || s === 10 || s === 14) {
        for (const n of chordNotes(root, type, 1, 3)) stabNote(midiToFreq(n), st, dur * 1.4, th.comp * 0.55);
      }
      if (th.mel[s] != null) {
        const n = root + 24 + scale[th.mel[s] % 7];
        pluckNote(midiToFreq(n), t, dur * 1.2, 0.035, 0.35, 5200);
      }
    } else if (th.mel[s % th.mel.length] != null) {
      const deg = th.mel[s % th.mel.length];
      const n = root + 12 + scale[deg % 7];
      const vol = th.lead === 'sax' ? 0.042 : th.lead === 'ep' ? 0.05 : 0.045;
      if (th.lead === 'sax') saxNote(midiToFreq(n - (th.style === 'prison' ? 12 : 0)), st, dur * 3.6, vol, 0.4);
      else if (th.lead === 'ep') epNote(midiToFreq(n), st, dur * 3, vol, 0.35);
      else pluckNote(midiToFreq(n), st, dur * 3, vol, 0.3);
    }

    drumStep(th.style, s, t, th.drums);
    textureStep(th, s, bar, t);
  }

  function startAcousticTheme(name) {
    const th = LIVE_ARR[name];
    if (!th) return;
    if (liveTimer) { clearInterval(liveTimer); liveTimer = null; }
    if (timer) { clearInterval(timer); timer = null; }
    if (themeTimer) { clearInterval(themeTimer); themeTimer = null; }
    if (introTimer) { clearInterval(introTimer); introTimer = null; }
    introActive = false;
    theme = null;
    liveName = name;
    liveStep = 0;
    liveStepDur = 60 / th.bpm / 4;
    liveNext = ctx.currentTime + 0.15;
    liveTimer = setInterval(() => {
      if (!ctx || !liveName) return;
      if (liveNext < ctx.currentTime - 1) liveNext = ctx.currentTime + 0.05;
      while (liveNext < ctx.currentTime + 0.35) {
        scheduleAcousticStep(liveStep, liveNext);
        liveNext += liveStepDur;
        liveStep = (liveStep + 1) % 64;
      }
    }, 80);
  }

  function scheduleStep(s, t) {
    if (introActive || introTrackOn) return;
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
    stopLiveTheme();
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

  function introTrackError() {
    if (!introTrackOn) return;
    introTrackOn = false;
    startIntroMusic();
  }

  function ensureIntroTrack(url) {
    if (!introTrackEl) {
      introTrackEl = new Audio();
      introTrackEl.preload = 'auto';
      introTrackEl.loop = true;
      introTrackEl.addEventListener('error', introTrackError);
    }
    const abs = new URL(url, location.href).href;
    if (introTrackEl.src !== abs) {
      introTrackEl.src = abs;
      introTrackEl.load();
    }
    return introTrackEl;
  }

  function preloadIntroTrack(url) {
    if (!url) return;
    ensureIntroTrack(url);
  }

  function playIntroTrack(url, offset) {
    if (!url) return false;
    introTrackOn = true;
    init();
    if (!ctx) { introTrackOn = false; return false; }

    ensureIntroTrack(url);
    if (introTrackEl.error) { introTrackOn = false; return false; }

    if (!introTrackNode && !introTrackDirect) {
      try {
        introTrackNode = ctx.createMediaElementSource(introTrackEl);
        introTrackGain = ctx.createGain();
        introTrackGain.gain.value = 0.0001;
        introTrackNode.connect(introTrackGain);
        introTrackGain.connect(musicGain);
      } catch (e) {
        introTrackDirect = true;
        introTrackNode = null;
        introTrackGain = null;
      }
    }

    const startAt = Math.max(0, Number(offset) || 0);
    const token = ++introTrackToken;

    const begin = () => {
      if (token !== introTrackToken) return;
      try { introTrackEl.currentTime = startAt; } catch (e) { /* ignore */ }
      if (introTrackGain) {
        const t = ctx.currentTime;
        introTrackGain.gain.cancelScheduledValues(t);
        introTrackGain.gain.setValueAtTime(0.0001, t);
        introTrackGain.gain.linearRampToValueAtTime(INTRO_TRACK_BOOST, t + 2.2);
      } else if (introTrackEl) {
        introTrackEl.muted = muted;
        introTrackEl.volume = Math.min(1, musicVol * INTRO_TRACK_BOOST);
      }

      const p = introTrackEl.play();
      if (p && p.catch) {
        p.catch(() => {
          if (token !== introTrackToken) return;
          const retry = () => {
            if (token !== introTrackToken) return;
            const again = introTrackEl.play();
            if (again && again.catch) again.catch(() => {});
          };
          window.addEventListener('pointerdown', retry, { once: true });
        });
      }
    };

    if (startAt >= 0.02 && introTrackEl.readyState < 1) {
      introTrackEl.addEventListener('loadedmetadata', begin, { once: true });
    } else {
      begin();
    }
    return true;
  }

  function stopIntroTrack(fade) {
    if (!introTrackEl || !introTrackOn) return;
    const token = ++introTrackToken;
    const el = introTrackEl;
    const dur = fade == null ? 1.2 : Math.max(0, Number(fade) || 0);
    const pause = () => {
      if (token !== introTrackToken) return;
      introTrackOn = false;
      try { el.pause(); } catch (e) { /* ignore */ }
    };
    if (introTrackGain && ctx && dur > 0) {
      const t = ctx.currentTime;
      const g = introTrackGain.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0001, g.value), t);
      g.linearRampToValueAtTime(0.0001, t + dur);
      setTimeout(pause, dur * 1000 + 40);
    } else {
      pause();
    }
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
    stopLiveTheme();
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
      case 'gavel':
        note(190, t, 0.06, 'triangle', 0.3);
        note(120, t + 0.005, 0.1, 'sine', 0.34);
        note(72, t + 0.02, 0.16, 'sine', 0.26);
        note(980, t, 0.02, 'square', 0.05);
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
    if (introTrackEl && introTrackDirect) introTrackEl.muted = muted;
    try { localStorage.setItem('russia-rpg-muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
  }

  function toggleMute() {
    muted = !muted;
    applyMute();
    if (!muted) { init(); sfx('select'); }
    return muted;
  }

  function isMuted() { return muted; }

  function saveAudioSettings() {
    try { localStorage.setItem('alice-ufa-audio', JSON.stringify({ music: musicVol, sfx: sfxVol })); } catch (e) { /* ignore */ }
  }
  function setMusicVolume(v) {
    musicVol = Math.max(0, Math.min(1, Number(v) || 0));
    if (ctx && musicGain) musicGain.gain.setTargetAtTime(musicVol, ctx.currentTime, 0.05);
    if (introTrackEl && introTrackDirect) introTrackEl.volume = Math.min(1, musicVol * INTRO_TRACK_BOOST);
    saveAudioSettings();
  }
  function setSfxVolume(v) {
    sfxVol = Math.max(0, Math.min(1, Number(v) || 0));
    if (ctx && sfxGain) sfxGain.gain.setTargetAtTime(sfxVol, ctx.currentTime, 0.05);
    saveAudioSettings();
  }

  // запускаем аудио при первом действии пользователя
  const kick = () => { init(); };
  window.addEventListener('pointerdown', kick, { once: true, passive: true });
  window.addEventListener('keydown', kick, { once: true });

  window.GAME_AUDIO = {
    init, sfx, setCity, toggleMute, isMuted, applyMute,
    setMusicVolume, setSfxVolume,
    get volumes() { return { music: musicVol, sfx: sfxVol }; },
    startIntroMusic, stopIntroMusic, playTheme, stopTheme,
    playIntroTrack, stopIntroTrack, preloadIntroTrack,
    playLocationTheme, stopLocationTheme: stopLiveTheme,
    get locationTheme() { return liveName; },
    get introTrackPlaying() { return !!(introTrackOn && introTrackEl && !introTrackEl.paused); },
    get introTrackTime() { return introTrackEl ? introTrackEl.currentTime : 0; },
    startEngine, updateEngine, stopEngine
  };
})();
