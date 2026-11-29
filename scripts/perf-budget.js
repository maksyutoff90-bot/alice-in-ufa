/* Performance budget for the shipped game shell. Run: npm run perf */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const BUDGET = {
  bundle: 640 * 1024,
  lang: 90 * 1024,
  initialRaw: 780 * 1024,
  initialBrotli: 240 * 1024,
  audio: 3.3 * 1024 * 1024,
  scripts: 3
};

function size(rel) {
  try { return fs.statSync(path.join(ROOT, rel)).size; } catch (e) { return -1; }
}
function br(buf) {
  try { return zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } }).length; } catch (e) { return 0; }
}
function gz(buf) {
  try { return zlib.gzipSync(buf, { level: 9 }).length; } catch (e) { return 0; }
}
function kb(n) { return (n / 1024).toFixed(1) + ' KB'; }

const bundleSize = size('js/bundle.min.js');
const langSize = Math.max(size('js/i18n-ru.min.js'), size('js/i18n-en.min.js'));
const audioSize = size('assets/audio/intro-hongkong.mp3');
const cssSize = size('css/style.min.css');
const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scriptTags = (index.match(/<script\b[^>]*\bsrc=/g) || []).length;

const rows = [];
let failed = false;
function check(name, value, budget, extra) {
  const ok = value >= 0 && value <= budget;
  if (!ok) failed = true;
  rows.push((ok ? 'OK   ' : 'FAIL ') + name + ': ' + (value < 0 ? 'missing' : kb(value)) + ' / ' + kb(budget) + (extra || ''));
}

check('core bundle', bundleSize, BUDGET.bundle);
check('active language table', langSize, BUDGET.lang);
check('initial JS raw', bundleSize + langSize, BUDGET.initialRaw);
check('intro audio', audioSize, BUDGET.audio);
check('minified css', cssSize, 115 * 1024);
if (scriptTags > BUDGET.scripts) { failed = true; rows.push('FAIL script requests: ' + scriptTags + ' / ' + BUDGET.scripts); }
else rows.push('OK   script requests: ' + scriptTags + ' / ' + BUDGET.scripts);

try {
  const bundle = fs.readFileSync(path.join(ROOT, 'js/bundle.min.js'));
  const lang = fs.readFileSync(path.join(ROOT, 'js/i18n-ru.min.js'));
  rows.push('INFO bundle gzip ' + kb(gz(bundle)) + ', brotli ' + kb(br(bundle)));
  rows.push('INFO initial JS brotli ' + kb(br(bundle) + br(lang)) + ' / budget ' + kb(BUDGET.initialBrotli));
  if (br(bundle) + br(lang) > BUDGET.initialBrotli) { failed = true; rows.push('FAIL initial brotli budget'); }
} catch (e) { failed = true; rows.push('FAIL cannot read built assets'); }

if (bundleSize > 0) {
  const code = fs.readFileSync(path.join(ROOT, 'js/bundle.min.js'), 'utf8');
  if (!code.includes('__UFA')) { failed = true; rows.push('FAIL bundle does not expose __UFA'); }
  if (!code.includes('GAME_LAZY')) { failed = true; rows.push('FAIL bundle does not include lazy loader'); }
}

console.log(rows.join('\n'));
if (failed) process.exit(1);
