/* Alice in Ufa build: one minified core bundle, minified lazy modules,
   minified per-language string tables, plus a size budget check. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const esbuild = require('esbuild');

const ROOT = path.resolve(__dirname, '..');
const CHECK = process.argv.includes('--check');

const CORE = [
  'js/audio.js',
  'js/art.js',
  'js/ufa-data.js',
  'js/ufa-i18n.js',
  'js/lazy.js',
  'js/intro.js',
  'js/makeup.js',
  'js/sidejob.js',
  'js/sleep.js',
  'js/traffic.js',
  'js/police.js',
  'js/mine.js',
  'js/bakery.js',
  'js/justice.js',
  'js/transit.js',
  'js/combat.js',
  'js/resist.js',
  'js/ring.js',
  'js/faint.js',
  'js/worldcoop.js',
  'js/wanted.js',
  'js/jobintro.js',
  'js/ufa-game.js'
];
const LAZY = ['js/slots.js', 'js/roach.js', 'js/beach.js', 'js/prison.js', 'js/online.js', 'js/store.js', 'js/robbery.js', 'js/post.js', 'js/console.js', 'js/pregnancy.js', 'js/birth.js', 'js/finale.js', 'js/wedding.js', 'js/heist.js'];
const LANGS = [
  { src: 'js/strings-ru.js', out: 'js/i18n-ru.min.js' },
  { src: 'js/strings-en.js', out: 'js/i18n-en.min.js' }
];

const BUDGET = {
  bundle: 560 * 1024,
  lang: 80 * 1024,
  audio: 3.3 * 1024 * 1024
};

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}
function minify(code, sourcefile, sourcemap) {
  return esbuild.transformSync(code, {
    minify: true,
    target: 'es2019',
    charset: 'utf8',
    sourcefile,
    sourcemap: sourcemap ? 'external' : false,
    legalComments: 'none'
  });
}
function write(rel, data) {
  fs.writeFileSync(path.join(ROOT, rel), data);
}
function compressed(rel, data, check) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  const br = zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } });
  const gz = zlib.gzipSync(buf, { level: 9 });
  if (check) return '';
  write(rel + '.br', br);
  write(rel + '.gz', gz);
  return '';
}
function same(rel, data) {
  try { return read(rel) === data; } catch (e) { return false; }
}
function sameBinary(rel, buf) {
  try { return fs.readFileSync(path.join(ROOT, rel)).equals(buf); } catch (e) { return false; }
}
function kb(n) { return Math.round(n / 1024) + ' KB'; }

const report = [];
const outputs = {};
let failed = false;

// 1. Core bundle
const coreCode = CORE.map(read).join('\n;\n');
const coreOut = minify(coreCode, 'bundle.js', true);
outputs['js/bundle.min.js'] = coreOut.code;
report.push('bundle: ' + CORE.length + ' files -> ' + kb(Buffer.byteLength(coreOut.code)));
if (Buffer.byteLength(coreOut.code) > BUDGET.bundle) {
  report.push('BUDGET FAIL bundle > ' + kb(BUDGET.bundle));
  failed = true;
}
if (CHECK) {
  if (!same('js/bundle.min.js', coreOut.code)) { report.push('STALE js/bundle.min.js'); failed = true; }
  if (coreOut.map && !same('js/bundle.min.js.map', coreOut.map)) { report.push('STALE js/bundle.min.js.map'); failed = true; }
} else {
  write('js/bundle.min.js', coreOut.code);
  if (coreOut.map) write('js/bundle.min.js.map', coreOut.map);
}

// 2. Lazy modules
for (const rel of LAZY) {
  const out = rel.replace(/\.js$/, '.min.js');
  const res = minify(read(rel), path.basename(rel), false);
  outputs[out] = res.code;
  report.push(path.basename(out) + ': ' + kb(Buffer.byteLength(res.code)));
  if (CHECK) {
    if (!same(out, res.code)) { report.push('STALE ' + out); failed = true; }
  } else {
    write(out, res.code);
  }
}

// 3. Language tables
for (const l of LANGS) {
  const res = minify(read(l.src), path.basename(l.src), false);
  outputs[l.out] = res.code;
  const size = Buffer.byteLength(res.code);
  report.push(path.basename(l.out) + ': ' + kb(size));
  if (size > BUDGET.lang) { report.push('BUDGET FAIL ' + l.out); failed = true; }
  if (CHECK) {
    if (!same(l.out, res.code)) { report.push('STALE ' + l.out); failed = true; }
  } else {
    write(l.out, res.code);
  }
}

// 4. Stylesheets
const CSS = [
  ['css/style.css', 'css/style.min.css'],
  ['assets/fonts/fonts.css', 'assets/fonts/fonts.min.css']
];
for (const [src, out] of CSS) {
  const res = esbuild.transformSync(read(src), { loader: 'css', minify: true, charset: 'utf8' });
  outputs[out] = res.code;
  report.push(path.basename(out) + ': ' + kb(Buffer.byteLength(res.code)));
  if (CHECK) {
    if (!same(out, res.code)) { report.push('STALE ' + out); failed = true; }
  } else {
    write(out, res.code);
  }
}

// 5. Versioned asset URLs in index.html
function shortHash(data) {
  return crypto.createHash('sha1').update(data).digest('hex').slice(0, 10);
}
const cssCodes = {};
for (const [src, out] of CSS) {
  cssCodes[out] = esbuild.transformSync(read(src), { loader: 'css', minify: true, charset: 'utf8' }).code;
}
function inlineStyle(html, id, href, css) {
  const link = new RegExp('<link rel="stylesheet" href="' + href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:\\?v=[^"\\\']*)?">');
  const block = '<style id="' + id + '">' + css + '</style>';
  if (link.test(html)) return html.replace(link, () => block);
  const existing = new RegExp('<style id="' + id + '">[\\s\\S]*?</style>');
  return html.replace(existing, () => block);
}
function versionedIndex() {
  let s = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const put = (file, hash) => {
    const re = new RegExp(file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\?v=[^"\\\']*)?');
    s = s.replace(re, file + '?v=' + hash);
  };
  put('js/i18n-boot.js', shortHash(read('js/i18n-boot.js')));
  put('js/bundle.min.js', shortHash(coreOut.code));
  const fontCss = cssCodes['assets/fonts/fonts.min.css'].replace(/url\(([^)]+)\)/g, (m, p) => 'url(assets/fonts/' + p.replace(/^['"]|['"]$/g, '') + ')');
  s = inlineStyle(s, 'inlineFonts', 'assets/fonts/fonts.min.css', fontCss);
  s = inlineStyle(s, 'inlineAppCss', 'css/style.min.css', cssCodes['css/style.min.css']);
  return s;
}
const versioned = versionedIndex();
if (CHECK) {
  if (fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') !== versioned) {
    report.push('STALE index.html asset versions');
    failed = true;
  }
} else {
  fs.writeFileSync(path.join(ROOT, 'index.html'), versioned, 'utf8');
  outputs['index.html'] = versioned;
}

// 6. Precompressed assets (.br / .gz)
for (const rel of Object.keys(outputs)) {
  const msg = compressed(rel, outputs[rel], CHECK);
  if (msg) { report.push(msg); failed = true; }
}

// 7. Asset budget
try {
  const audio = fs.statSync(path.join(ROOT, 'assets/audio/intro-hongkong.mp3')).size;
  report.push('intro audio: ' + kb(audio));
  if (audio > BUDGET.audio) { report.push('BUDGET FAIL intro audio'); failed = true; }
} catch (e) { report.push('intro audio: missing'); failed = true; }

console.log(report.join('\n'));
if (failed) process.exit(1);
