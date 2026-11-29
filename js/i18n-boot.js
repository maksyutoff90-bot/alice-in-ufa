/* Alice in Ufa - picks one language table before the main bundle runs. */
(function () {
  'use strict';
  var lang = 'ru';
  try {
    var saved = localStorage.getItem('alice-ufa-lang');
    if (saved === 'en' || saved === 'ru') lang = saved;
  } catch (e) { /* ignore */ }
  window.__UFA_LANG = lang;
  document.write('<script src="js/i18n-' + lang + '.min.js"><\/script>');
})();
