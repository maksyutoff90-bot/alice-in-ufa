/* =========================================================
   Lazy modules: loaded after first paint, never on the critical path.
   ========================================================= */
(function () {
  'use strict';

  const MODULES = {
    slots: { file: 'js/slots.min.js', source: 'js/slots.js' },
    roach: { file: 'js/roach.min.js', source: 'js/roach.js' },
    beach: { file: 'js/beach.min.js', source: 'js/beach.js' },
    prison: { file: 'js/prison.min.js', source: 'js/prison.js' },
    online: { file: 'js/online.min.js', source: 'js/online.js' },
    store: { file: 'js/store.min.js', source: 'js/store.js' },
    robbery: { file: 'js/robbery.min.js', source: 'js/robbery.js' },
    post: { file: 'js/post.min.js', source: 'js/post.js' },
    console: { file: 'js/console.min.js', source: 'js/console.js' },
    pregnancy: { file: 'js/pregnancy.min.js', source: 'js/pregnancy.js' },
    birth: { file: 'js/birth.min.js', source: 'js/birth.js' },
    finale: { file: 'js/finale.min.js', source: 'js/finale.js' },
    wedding: { file: 'js/wedding.min.js', source: 'js/wedding.js' },
    heist: { file: 'js/heist.min.js', source: 'js/heist.js' }
  };
  const loading = {};

  function inject(src) {
    return new Promise(resolve => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  function load(key) {
    if (loading[key]) return loading[key];
    const m = MODULES[key];
    if (!m) return Promise.resolve(false);
    loading[key] = inject(m.file).then(ok => {
      if (ok || !m.source) return ok;
      return inject(m.source);
    }).then(ok => {
      if (!ok) delete loading[key];
      return ok;
    });
    return loading[key];
  }

  function loadAll() {
    Object.keys(MODULES).forEach(load);
  }

  window.GAME_LAZY = { ensure: load, loadAll, modules: MODULES };

  function start() {
    let done = false;
    const run = () => {
      if (done) return;
      done = true;
      loadAll();
    };
    ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, run, { once: true, passive: true }));
    setTimeout(run, 12000);
  }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();
