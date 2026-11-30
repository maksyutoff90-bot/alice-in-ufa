/* Runs Lighthouse only on CI (GitHub Actions sets CI=true). */
const { spawnSync } = require('child_process');
const path = require('path');

if (process.env.CI !== 'true' || process.env.LH_CI === '0') {
  process.exit(0);
}
const run = spawnSync(process.execPath, [path.join(__dirname, 'lighthouse.js')], {
  stdio: 'inherit',
  env: { ...process.env, LH_MIN: process.env.LH_MIN || '55' }
});
process.exit(run.status || 0);
