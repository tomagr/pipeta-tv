const test = require('node:test');
const assert = require('node:assert/strict');
const { fromLcov, fromKover, color, badge } = require('../scripts/coverage-badge.js');

test('lcov: line coverage summed over every file', () => {
  assert.equal(fromLcov('SF:a.js\nLF:10\nLH:9\nend_of_record\nSF:b.js\nLF:10\nLH:10\nend_of_record\n'), 95);
  assert.equal(fromLcov(''), 0);
});

test('kover: uses the report-wide LINE counter (the last one)', () => {
  const xml = '<report><package><counter type="LINE" missed="5" covered="5"/></package>'
    + '<counter type="BRANCH" missed="1" covered="3"/><counter type="LINE" missed="1" covered="3"/></report>';
  assert.equal(fromKover(xml), 75);
  assert.equal(fromKover('<report/>'), 0);
  assert.equal(fromKover('<counter type="LINE" missed="0" covered="0"/>'), 0);
});

test('badge: shields.io endpoint format, one decimal, color by threshold', () => {
  assert.deepEqual(badge('web coverage', 99.876), { schemaVersion: 1, label: 'web coverage', message: '99.8%', color: 'brightgreen' });
  assert.deepEqual(['brightgreen', 'green', 'yellowgreen', 'yellow', 'red'], [95, 85, 75, 65, 10].map(color));
});
