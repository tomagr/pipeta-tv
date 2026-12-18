const test = require('node:test');
const assert = require('node:assert/strict');
const { I18N, t } = require('../app/src/main/assets/i18n.js');

const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const langs = Object.keys(I18N.LANGS);

test('the main languages are offered, each with a locale', () => {
  assert.deepEqual(langs, ['es', 'en', 'pt', 'fr', 'de', 'it']);
  for (const l of langs) assert.match(I18N.LANGS[l].locale, /^[a-z]{2}-[A-Z]{2}$/);
  assert.deepEqual(Object.keys(I18N.STRINGS), langs);
});

test('every language has exactly the Spanish keys, non-empty, with the same placeholders', () => {
  const ref = I18N.STRINGS.es;
  for (const l of langs) {
    const tr = I18N.STRINGS[l];
    assert.deepEqual(Object.keys(tr).sort(), Object.keys(ref).sort(), `keys of ${l}`);
    for (const k of Object.keys(ref)) {
      assert.ok(tr[k].trim(), `${l}.${k} is empty`);
      assert.deepEqual(placeholders(tr[k]), placeholders(ref[k]), `${l}.${k} placeholders`);
    }
  }
});

test('translate fills placeholders and falls back to Spanish, then to the key', () => {
  assert.equal(I18N.translate('en', 'progress', { n: 1, total: 3 }), '1 of 3');
  assert.equal(I18N.translate('xx', 'progress', { n: 1, total: 3 }), '1 de 3');
  assert.equal(I18N.translate('de', 'no.such.key'), 'no.such.key');
  assert.equal(I18N.translate('fr', 'win.prize'), 'Tu as gagné {prize} !', 'a missing value leaves the placeholder visible');
});

test('resolve: saved language, else the device one, else Spanish', () => {
  assert.equal(I18N.resolve('it', 'en'), 'it');
  assert.equal(I18N.resolve(undefined, 'pt'), 'pt');
  assert.equal(I18N.resolve('xx', 'ja'), 'es');
});

test('set switches the current language and locale; unknown means Spanish', () => {
  assert.equal(I18N.set('de'), 'de');
  assert.equal(I18N.locale, 'de-DE');
  assert.equal(I18N.set('zz'), 'es');
  assert.equal(I18N.lang, 'es');
});

test('seconds use each language’s decimal mark', () => {
  assert.equal(I18N.secs('en', 4200), '4.2 s');
  assert.equal(I18N.secs('fr', 4200), '4,2 s');
  assert.equal(I18N.secs('xx', 12400), '12 s');
});

test('every game mode has a prize name in every language', () => {
  for (const l of langs) for (const m of ['fotos', 'elegir', 'armar', 'voz']) {
    assert.ok(I18N.STRINGS[l][`prize.${m}.one`], `${l} ${m}`);
    assert.ok(I18N.STRINGS[l][`prize.${m}.many`], `${l} ${m}`);
  }
});

test('t() translates into the current language', () => {
  I18N.set('it');
  assert.equal(t('progress', { n: 2, total: 2 }), '2 di 2');
  I18N.set('es');
  assert.equal(t('progress', { n: 2, total: 2 }), '2 de 2');
});
