// Turns a coverage report into a shields.io "endpoint" badge, so the README can show coverage
// without any external coverage service. Usage:
//   node scripts/coverage-badge.js lcov coverage/lcov.info "web coverage" > badge.json
//   node scripts/coverage-badge.js kover app/build/reports/kover/reportApp.xml "android coverage" > badge.json
const fs = require('node:fs');

/** Line coverage (%) of an lcov file: sum of LH over sum of LF. */
function fromLcov(text) {
  let found = 0, hit = 0;
  for (const line of text.split('\n')) {
    if (line.startsWith('LF:')) found += Number(line.slice(3));
    else if (line.startsWith('LH:')) hit += Number(line.slice(3));
  }
  return found ? (100 * hit) / found : 0;
}

/** Line coverage (%) of a Kover/JaCoCo XML report: the report-wide LINE counter is the last one. */
function fromKover(xml) {
  const all = [...xml.matchAll(/<counter type="LINE" missed="(\d+)" covered="(\d+)"\s*\/>/g)];
  if (!all.length) return 0;
  const [, missed, covered] = all[all.length - 1].map(Number);
  return missed + covered ? (100 * covered) / (missed + covered) : 0;
}

/** Badge color by coverage. */
const color = (pct) => (pct >= 90 ? 'brightgreen' : pct >= 80 ? 'green' : pct >= 70 ? 'yellowgreen' : pct >= 60 ? 'yellow' : 'red');

/** shields.io endpoint JSON (https://shields.io/badges/endpoint-badge). */
function badge(label, pct) {
  return { schemaVersion: 1, label, message: `${Math.floor(pct * 10) / 10}%`, color: color(pct) };
}

if (require.main === module) {
  const [kind, file, label = 'coverage'] = process.argv.slice(2);
  const text = fs.readFileSync(file, 'utf8');
  const pct = kind === 'kover' ? fromKover(text) : fromLcov(text);
  process.stdout.write(JSON.stringify(badge(label, pct)) + '\n');
}

module.exports = { fromLcov, fromKover, color, badge };
