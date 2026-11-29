/* =========================================================
   ALICE IN UFA — i18n runtime
   String tables live in strings-ru.js / strings-en.js and are
   loaded one language at a time by i18n-boot.js.
   ========================================================= */
(function () {
  'use strict';

  const UI = window.UFA_STRINGS || (window.UFA_STRINGS = {});
  if (!UI.ru) UI.ru = {};

  const STORE_KEY = 'alice-ufa-lang';
  let lang = 'ru';
  try {
    const saved = localStorage.getItem(STORE_KEY);
    if (saved === 'en' || saved === 'ru') lang = saved;
  } catch (e) { /* ignore */ }
  if (window.__UFA_LANG === 'en' || window.__UFA_LANG === 'ru') lang = window.__UFA_LANG;
  if (!UI[lang]) lang = UI.en ? 'en' : 'ru';

  const listeners = [];
  const loading = {};

  function tIn(l, key, vars) {
    const dict = UI[l] || UI.ru;
    let s = (dict && dict[key]) || (UI.ru && UI.ru[key]) || key;
    if (vars) for (const k in vars) s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
    return s;
  }
  function t(key, vars) { return tIn(lang, key, vars); }

  function applyStatic() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const v = t(el.getAttribute('data-i18n'));
      if (v != null) el.textContent = v;
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))));
    const titles = { btnJournal: 'hud.journal', btnMap: 'hud.map', btnPhone: 'hud.phone', btnFull: 'hud.fullscreen', btnPause: 'pause.title', btnHelp: 'help.title' };
    for (const id in titles) {
      const el = document.getElementById(id);
      if (el) el.title = t(titles[id]);
    }
    document.documentElement.lang = lang;
    const label = lang.toUpperCase();
    ['btnLang', 'btnLangTitle'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.textContent = label; el.title = lang === 'ru' ? 'Switch to English' : 'Переключить на русский'; }
    });
  }

  function hasLang(l) { return !!(UI[l] && Object.keys(UI[l]).length); }

  function ensureLang(l) {
    if (hasLang(l)) return Promise.resolve(true);
    if (loading[l]) return new Promise(resolve => loading[l].push(resolve));
    return new Promise(resolve => {
      loading[l] = [resolve];
      const s = document.createElement('script');
      s.src = 'js/i18n-' + l + '.min.js';
      s.async = true;
      s.onload = () => {
        const q = loading[l] || [];
        delete loading[l];
        const ok = hasLang(l);
        q.forEach(fn => fn(ok));
      };
      s.onerror = () => {
        const q = loading[l] || [];
        delete loading[l];
        q.forEach(fn => fn(false));
      };
      document.head.appendChild(s);
    });
  }

  function commitLang(next) {
    lang = next;
    try { localStorage.setItem(STORE_KEY, lang); } catch (e) { /* ignore */ }
    applyStatic();
    listeners.forEach(fn => { try { fn(lang); } catch (e) { console.error(e); } });
  }
  function setLang(next) {
    if (next !== 'ru' && next !== 'en') return;
    if (hasLang(next)) { commitLang(next); return; }
    ensureLang(next).then(ok => { if (ok) commitLang(next); });
  }
  function toggleLang() { setLang(lang === 'ru' ? 'en' : 'ru'); }

  window.UFA_I18N = {
    get lang() { return lang; },
    t, tIn, applyStatic, setLang, toggleLang, ensureLang, hasLang,
    onChange: fn => listeners.push(fn)
  };
  window.I18N = {
    get lang() { return lang; },
    t, tIn, onChange: fn => listeners.push(fn)
  };
})();
