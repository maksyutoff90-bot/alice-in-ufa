/* Localization audit: key parity and obvious hardcoded UI strings. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const store = {};
const ctx = {
  console,
  localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
  window: {},
  document: { querySelectorAll: () => [], getElementById: () => null, documentElement: {} },
  performance: { now: () => 0 }
};
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/strings-ru.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/strings-en.js'), 'utf8'), ctx);
const ru = ctx.window.UFA_STRINGS.ru;
const en = ctx.window.UFA_STRINGS.en;
const missingEn = Object.keys(ru).filter(k => !(k in en));
const missingRu = Object.keys(en).filter(k => !(k in ru));
const cyrEn = Object.keys(en).filter(k => /[\u0400-\u04FF]/.test(String(en[k])));

const files = fs.readdirSync(path.join(ROOT, 'js')).filter(f =>
  f.endsWith('.js') && !f.startsWith('strings-') && !f.includes('.min.') && f !== 'editor.js'
);
// js/editor.js — локальный инструмент разработчика, не часть игры и не переводится.
const bad = [];
for (const f of files) {
  const text = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
  text.split(/\r?\n/).forEach((line, i) => {
    if (/toast\('[^']*[\u0400-\u04FF]|textContent\s*=\s*'[^']*[\u0400-\u04FF]|confirm\('[^']*[\u0400-\u04FF]/.test(line)) {
      bad.push(f + ':' + (i + 1) + ': ' + line.trim());
    }
  });
}

console.log(JSON.stringify({
  ruKeys: Object.keys(ru).length,
  enKeys: Object.keys(en).length,
  missingEn: missingEn.slice(0, 20),
  missingRu: missingRu.slice(0, 20),
  cyrillicInEnglish: cyrEn.slice(0, 20),
  hardcodedUi: bad.slice(0, 20)
}, null, 2));
if (missingEn.length || missingRu.length || cyrEn.length || bad.length) process.exit(1);
