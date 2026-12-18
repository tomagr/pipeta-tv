// content.js and common.js are plain browser scripts; run them in a VM with a minimal DOM stub.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const assets = path.join(__dirname, '..', 'app', 'src', 'main', 'assets');
function load() {
  const ctx = { document: { addEventListener() {}, querySelector: () => null }, console };
  vm.createContext(ctx);
  for (const f of ['common.js', 'content.js']) vm.runInContext(fs.readFileSync(path.join(assets, f), 'utf8'), ctx, { filename: f });
  vm.runInContext('globalThis.get = () => ({ WORDS, SUBJECTS, ACTIONS, spellingWords, makePhrase, makeWordChoice, shuffle, pick, PRAISE, OOPS, setContentLang, CONTENT_LANGS, WORD_BANK, SUBJECT_BANK, ACTION_BANK });', ctx);
  return ctx.get;
}
const get = load();
const C = get();

test('every word has a picture and is a single word of letters, in every language', () => {
  assert.ok(C.WORDS.length >= 40);
  for (const bank of [C.WORD_BANK, C.SUBJECT_BANK, C.ACTION_BANK]) {
    for (const row of bank) assert.equal(row.length, 1 + C.CONTENT_LANGS.length, row[0]);
    assert.equal(new Set(bank.map((r) => r[0])).size, bank.length, 'pictures are unique, so the answer is never ambiguous');
  }
  for (const lang of C.CONTENT_LANGS) {
    get().setContentLang(lang);
    const { WORDS, PRAISE, OOPS } = get();
    for (const { w, e } of WORDS) {
      assert.match(w, /^\p{L}+$/u, `${lang}: ${w}`);
      assert.ok(e && e.length > 0, w);
    }
    assert.equal(new Set(WORDS.map((x) => x.w.toLowerCase())).size, WORDS.length, `${lang}: no two pictures share a word`);
    assert.ok(PRAISE.length && OOPS.length, lang);
  }
  get().setContentLang('xx');
  assert.equal(get().WORDS[0].w, 'gato', 'unknown languages fall back to Spanish');
  get().setContentLang('es');
});

test('makeWordChoice: the right picture plus two different wrong ones', () => {
  for (let i = 0; i < 300; i++) {
    const q = C.makeWordChoice();
    assert.equal(q.wrong.length, 2);
    assert.ok(!q.wrong.includes(q.ok));
    assert.notEqual(q.wrong[0], q.wrong[1]);
    assert.equal(get().WORDS.find((x) => x.w === q.text).e, q.ok);
  }
});

test('makePhrase: two-part answer and wrong options that never equal it, in every language', () => {
  const articles = { es: /^(el|la) /, en: /^the /, pt: /^(o|a) /, fr: /^(le |la |l’)/, de: /^(der|die|das) /, it: /^(il |la |l’)/ };
  for (let i = 0; i < 600; i++) {
    const lang = C.CONTENT_LANGS[i % C.CONTENT_LANGS.length];
    get().setContentLang(lang);
    const q = get().makePhrase();
    assert.match(q.text, articles[lang], q.text);
    assert.equal(q.wrong.length, 2);
    assert.ok(!q.wrong.includes(q.ok), q.text);
    assert.notEqual(q.wrong[0], q.wrong[1], q.text);
  }
  get().setContentLang('es');
});

test('shuffle keeps the same items; pick returns one of them', () => {
  const xs = [1, 2, 3, 4, 5];
  assert.deepEqual([...C.shuffle([...xs])].sort(), xs);
  for (let i = 0; i < 50; i++) assert.ok(xs.includes(C.pick(xs)));
  assert.ok(C.PRAISE.length > 0 && C.OOPS.length > 0);
});

test('spelling uses short words (one row of tiles) in every language', () => {
  for (const lang of C.CONTENT_LANGS) {
    get().setContentLang(lang);
    const words = get().spellingWords();
    assert.ok(words.length >= 25, `${lang}: ${words.length} short words`);
    for (const { w } of words) assert.ok([...w].length <= 6, `${lang}: ${w}`);
  }
  get().setContentLang('es');
});
