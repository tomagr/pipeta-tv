const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../app/src/main/assets/logic.js');

test('norm: lowercase words without accents or punctuation', () => {
  assert.deepEqual(L.norm('¡Mamá  come PAN!'), ['mama', 'come', 'pan']);
  assert.deepEqual(L.norm('el niño'), ['el', 'nino']);
  assert.deepEqual(L.norm(''), []);
  assert.deepEqual(L.norm('Der Bär isst. Weiß!'), ['der', 'bar', 'isst', 'weiß'], 'letters of any language survive');
  assert.deepEqual(L.norm('l’ours mange'), ['l', 'ours', 'mange']);
});

test('lev: edit distance', () => {
  assert.equal(L.lev('gato', 'gato'), 0);
  assert.equal(L.lev('gato', 'pato'), 1);
  assert.equal(L.lev('gato', 'gatos'), 1);
  assert.equal(L.lev('', 'sol'), 3);
  assert.equal(L.lev('casa', 'mesa'), 2);
});

test('readingHits: exact words, one-letter slips on long words, nothing for short ones', () => {
  assert.deepEqual(L.readingHits('la vaca tiene un globo', ['la vaca tiene un globo']), [true, true, true, true, true]);
  assert.deepEqual(L.readingHits('el gato come pan', ['el pato come pan']), [true, true, true, true], 'gato~pato on a 4-letter word');
  assert.deepEqual(L.readingHits('el sol', ['el col']), [true, false], 'no fuzzy match under 4 letters');
  assert.deepEqual(L.readingHits('la nena', ['algo', 'la nena']), [true, true], 'any alternative counts');
  assert.deepEqual(L.readingHits('mamá', ['mama']), [true], 'accents ignored');
});

test('readingPassed: needs 75% of the words', () => {
  assert.equal(L.readingPassed([true, true, true, false]), true);
  assert.equal(L.readingPassed([true, true, false, false]), false);
  assert.equal(L.readingPassed([true]), true);
  assert.equal(L.readingPassed([]), false);
});

test('withNicks: one nickname per placeholder and Spanish contractions', () => {
  const nicks = { ana: ['Ana', 'Anita'], leo: ['el León'] };
  const first = (xs) => xs[0];
  assert.equal(L.withNicks('{ana} abraza a {leo}', nicks, first), 'Ana abraza al León');
  assert.equal(L.withNicks('la pelota de {leo}', nicks, first), 'la pelota del León');
  assert.equal(L.withNicks('{nadie} salta', nicks, first), 'nadie salta', 'unknown placeholder keeps its name');
  const calls = [];
  L.withNicks('{ana} y {ana}', nicks, (xs) => { calls.push(xs); return xs[1]; });
  assert.equal(calls.length, 2, 'each placeholder picks again');
});

test('readable: placeholders become capitalized names', () => {
  assert.equal(L.readable('{ana} y {leo} saltan'), 'Ana y Leo saltan');
  assert.equal(L.readable('sin nombres'), 'sin nombres');
});

test('keyWords: content words only, no placeholders, plurals folded', () => {
  assert.deepEqual(L.keyWords('{ana} come un sándwich gigante'), ['come', 'sandwich', 'gigante']);
  assert.deepEqual(L.keyWords('Los gatos tienen pelotas'), ['gato', 'tienen', 'pelota']);
  assert.deepEqual(L.keyWords('{ana} tiene una flor'), ['flor']);
});

test('distractorPool: never the same photo, place or key word', () => {
  const item = { archivo: 'a.jpg', frase: '{ana} duerme con el gato', lugar: 'casa' };
  const photos = [
    item,
    { archivo: 'b.jpg', frase: 'el gato salta' },
    { archivo: 'c.jpg', frase: '{leo} come helado', lugar: 'casa' },
    { archivo: 'd.jpg', frase: '{leo} maneja un auto' },
    { archivo: 'e.jpg', frase: 'los gatos miran' },
  ];
  assert.deepEqual(L.distractorPool(photos, item).map((p) => p.archivo), ['d.jpg']);
  const noPlace = { archivo: 'x.jpg', frase: 'todos toman helado' };
  assert.deepEqual(L.distractorPool([noPlace, { archivo: 'y.jpg', frase: 'un perro corre' }], noPlace).map((p) => p.archivo), ['y.jpg']);
});

test('answerEntry: time taken, first-try flag and extras', () => {
  const round = { mode: 'armar', item: 'gato', level: 1, start: 1000, tries: 1, misses: 0 };
  assert.deepEqual(L.answerEntry(round, true, 4500, false), { t: 1000, mode: 'armar', item: 'gato', level: 1, tries: 1, misses: 0, ms: 3500, ok: true, first: true, trial: false });
  assert.equal(L.answerEntry({ ...round, misses: 2 }, true, 2000, false).first, false, 'misses mean not first try');
  assert.equal(L.answerEntry({ ...round, tries: 2 }, true, 2000, false).first, false, 'retries mean not first try');
  assert.equal(L.answerEntry(round, false, 2000, true, { picked: '🐶' }).picked, '🐶');
  assert.equal(L.answerEntry(round, null, 2000, true, { via: 'adulto' }).first, false);
  assert.equal(L.answerEntry(round, true, 2000, 1).trial, true);
});

test('pct, median and secs', () => {
  assert.equal(L.pct(1, 3), 33);
  assert.equal(L.pct(5, 0), 0);
  assert.equal(L.median([]), 0);
  assert.equal(L.median([5, 1, 3]), 3);
  assert.equal(L.median([4, 1, 3, 2]), 3);
  assert.equal(L.secs(4200), '4,2 s');
  assert.equal(L.secs(12400), '12 s');
  assert.equal(L.secs(4200, '.'), '4.2 s');
});

const ans = (over) => ({ mode: 'elegir', item: 'x', level: 1, ms: 3000, ok: true, first: true, ...over });

test('summarize: leaves out adult-approved and abandoned rounds', () => {
  const s = L.summarize([ans({ ms: 2000 }), ans({ ok: false, first: false, ms: 9000 }), ans({ ms: 4000 }), ans({ ok: null, via: 'adulto' })]);
  assert.deepEqual(s, { n: 3, first: 2, rate: 67, ms: 4000 });
  assert.deepEqual(L.summarize([]), { n: 0, first: 0, rate: 0, ms: 0 });
});

test('verdict: easy, hard, ok or not enough data', () => {
  assert.equal(L.verdict({ n: 4, rate: 100, ms: 1000 })[0], '');
  assert.equal(L.verdict({ n: 10, rate: 90, ms: 3000 })[0], 'easy');
  assert.equal(L.verdict({ n: 10, rate: 90, ms: 9000 })[0], 'ok', 'right but slow is not easy');
  assert.equal(L.verdict({ n: 10, rate: 40, ms: 3000 })[0], 'hard');
  assert.equal(L.verdict({ n: 10, rate: 60, ms: 3000 })[0], 'ok');
  assert.equal(L.verdict({ n: 10, rate: 40, ms: 3000 })[1], 'verdict.hard', 'advice is an i18n key');
});

test('byItem and hardAndEasy: ranks words seen at least twice', () => {
  const list = [
    ans({ item: 'dedo', ok: false, first: false }), ans({ item: 'dedo', ok: false, first: false }),
    ans({ item: 'sapo', ok: true, first: false, ms: 9000 }), ans({ item: 'sapo', ok: true, first: true, ms: 9000 }),
    ans({ item: 'casa', ms: 1000 }), ans({ item: 'casa', ms: 1200 }),
    ans({ item: 'luna', ms: 5000 }), ans({ item: 'luna', ms: 5000 }),
    ans({ item: 'sola' }),
    ans({ mode: 'voz', item: 'la nena', ok: false, first: false, heard: ['la mena', 'la lena'] }),
    ans({ item: 'nulo', ok: null }),
  ];
  const items = L.byItem(list);
  assert.equal(items.find((i) => i.item === 'la nena').heard[0], 'la lena', 'keeps the last thing the mic heard');
  assert.equal(items.find((i) => i.item === 'nulo'), undefined);
  const { hard, easy } = L.hardAndEasy(list);
  assert.deepEqual(hard.map((i) => i.item), ['dedo', 'sapo']);
  assert.deepEqual(easy.map((i) => i.item), ['casa', 'luna']);
  assert.equal(L.hardAndEasy(list, 1).easy.length, 1);
});

test('confusions: most frequent letter swaps first', () => {
  const list = [{ wrong: ['b→d'] }, { wrong: ['b→d', 's→c'] }, {}, { wrong: ['p→q'] }, { wrong: ['p→q'] }, { wrong: ['p→q'] }];
  assert.deepEqual(L.confusions(list), [['p→q', 3], ['b→d', 2], ['s→c', 1]]);
  assert.equal(L.confusions(list, 1).length, 1);
});

test('levelAdvice: up when single words are mastered, down when phrases are too hard', () => {
  const many = (n, over) => Array.from({ length: n }, () => ans(over));
  assert.equal(L.levelAdvice(1, many(10)), null, 'needs 15 answers');
  assert.equal(L.levelAdvice(1, many(20)), 'up');
  assert.equal(L.levelAdvice(1, [...many(10), ...many(10, { ok: false, first: false })]), null);
  assert.equal(L.levelAdvice(2, many(20, { level: 2, ok: false, first: false })), 'down');
  assert.equal(L.levelAdvice(2, many(20, { level: 2 })), null);
});

test('prizes: one collectible per mode, added without touching the others', () => {
  assert.deepEqual(Object.keys(L.PRIZES), ['fotos', 'elegir', 'armar', 'voz']);
  assert.equal(L.prizeOf('voz').ico, '🦜');
  assert.equal(L.prizeOf('nope'), L.PRIZES.elegir, 'unknown modes fall back');
  const start = { voz: 2 };
  const after = L.addPrize(start, 'fotos');
  assert.deepEqual(after, { voz: 2, fotos: 1 });
  assert.deepEqual(start, { voz: 2 }, 'the original is not changed');
  assert.deepEqual(L.addPrize(after, 'adulto'), after, 'not a mode: no prize');
  assert.deepEqual(L.collectionList({ armar: 3 }).map((p) => `${p.mode}:${p.n}`), ['fotos:0', 'elegir:0', 'armar:3', 'voz:0']);
  assert.equal(L.collectionList(undefined).length, 4);
});

test('usablePhotos: only photos with a file and a written sentence', () => {
  const list = [{ archivo: 'a.jpg', frase: '{ana} salta' }, { archivo: 'b.jpg', frase: '' }, { archivo: 'c.jpg', frase: '   ' }, { frase: 'sin archivo' }, null, { archivo: 'd.jpg' }];
  assert.deepEqual(L.usablePhotos(list).map((f) => f.archivo), ['a.jpg']);
  assert.deepEqual(L.usablePhotos(undefined), []);
});
