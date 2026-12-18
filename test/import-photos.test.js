const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const P = require('../scripts/import-photos.js');

test('dHash and hamming: identical images match, opposite gradients differ', () => {
  const up = Array.from({ length: 72 }, (_, i) => i % 9);
  const down = up.map((v) => 8 - v);
  assert.equal(P.dHash(up), '0000000000000000');
  assert.equal(P.dHash(down), 'ffffffffffffffff');
  assert.equal(P.hamming(P.dHash(up), P.dHash(up)), 0);
  assert.equal(P.hamming('0f', 'f0'), 8);
  assert.ok(P.isNearDuplicate('0000000000000001', ['0000000000000000']));
  assert.ok(!P.isNearDuplicate('ffffffffffffffff', ['0000000000000000']));
});

test('listImages: image files only, subfolders included, hidden files skipped', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pipeta-'));
  fs.mkdirSync(path.join(dir, 'sub'));
  for (const f of ['a.JPG', 'b.heic', 'notes.txt', '.hidden.jpg', 'sub/c.png']) fs.writeFileSync(path.join(dir, f), 'x');
  assert.deepEqual(P.listImages(dir).map((f) => path.relative(dir, f)), ['a.JPG', 'b.heic', path.join('sub', 'c.png')]);
  fs.rmSync(dir, { recursive: true });
});

test('merge keeps written sentences and adds new photos with an empty one', () => {
  const merged = P.mergeEntries([{ archivo: 'f-1.jpg', frase: '{ana} salta', lugar: 'playa' }], ['f-1.jpg', 'f-2.jpg']);
  assert.deepEqual(merged, [{ archivo: 'f-1.jpg', frase: '{ana} salta', lugar: 'playa' }, { archivo: 'f-2.jpg', frase: '' }]);
});

test('fotos.js round-trips: written, read back, quotes escaped, example nicknames when there are none', () => {
  const data = { APODOS: { ana: ['Ana', 'la "Pulga"'] }, FOTOS: [{ archivo: 'f-1.jpg', frase: "it's {ana}", lugar: 'museo' }, { archivo: 'f-2.jpg', frase: '' }] };
  const text = P.writeFotos(data);
  assert.deepEqual(P.readFotos(text), data);
  vm.runInNewContext(text); // valid browser script
  assert.deepEqual(Object.keys(P.readFotos(P.writeFotos({ APODOS: {}, FOTOS: [] })).APODOS), ['ana', 'leo']);
  assert.deepEqual(P.readFotos(''), { APODOS: {}, FOTOS: [] });
});

test('anonymous names come from the content, not the original file name', () => {
  const a = P.anonymousName(Buffer.from('one'));
  assert.match(a, /^f-[0-9a-f]{10}\.jpg$/);
  assert.equal(a, P.anonymousName(Buffer.from('one')));
  assert.notEqual(a, P.anonymousName(Buffer.from('two')));
});
