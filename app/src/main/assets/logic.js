// Pure game and stats logic, shared by the challenge, the parent panel and the unit tests (Node).
// No DOM, no Android bridge, no randomness: callers pass in what they need.
const Logic = (() => {
  // ---- Prizes: each game mode gives its own collectible ----
  const PRIZES = {
    // Names live in i18n.js: prize.<mode>.one / prize.<mode>.many
    fotos: { ico: '💖', color: '#e8457a' },
    elegir: { ico: '🦉', color: '#9a6a3a' },
    armar: { ico: '🧩', color: '#2f9e6b' },
    voz: { ico: '🦜', color: '#e0712c' },
  };
  const prizeOf = (mode) => PRIZES[mode] || PRIZES.elegir;

  /** A copy of the collection with one more prize for `mode` (unknown modes are ignored). */
  function addPrize(collection, mode) {
    const next = { ...collection };
    if (PRIZES[mode]) next[mode] = (next[mode] || 0) + 1;
    return next;
  }

  /** Prizes in a fixed order, with their counts. */
  const collectionList = (collection) => Object.keys(PRIZES).map((mode) => ({ mode, ...PRIZES[mode], n: (collection && collection[mode]) || 0 }));

  // ---- Text ----
  const strip = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  /** Words of a spoken or written text, lowercase, no accents or punctuation, any language ("¡Mamá!" -> ["mama"]). */
  const norm = (s) => strip(s).replace(/[^\p{L} ]/gu, ' ').split(/\s+/).filter(Boolean);

  /** Levenshtein edit distance. */
  function lev(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }

  /**
   * Which words of the target the kid read aloud, given the recognizer's alternatives.
   * A word counts if it was heard exactly, or (4+ letters) with one letter off, since recognizers mangle kids' speech.
   */
  function readingHits(text, alternatives) {
    const heard = new Set(alternatives.flatMap(norm));
    return norm(text).map((w) => heard.has(w) || [...heard].some((x) => w.length >= 4 && lev(w, x) <= 1));
  }

  /** Reading passes when at least 75% of the words were heard. */
  const readingPassed = (hits) => hits.length > 0 && hits.filter(Boolean).length >= Math.ceil(hits.length * 0.75);

  // ---- Photo phrases ----
  /** "{kid2} hugs {kid1}" with one nickname per placeholder; fixes the Spanish contractions "a el" and "de el". */
  function withNicks(frase, nicks, choose) {
    return String(frase)
      .replace(/\{(\w+)\}/g, (_, k) => (nicks[k] && nicks[k].length ? choose(nicks[k]) : k))
      .replace(/\ba el\b/g, 'al')
      .replace(/\bde el\b/g, 'del');
  }

  /** Photos the game can use: a file name and a written sentence (the import script leaves new ones empty). */
  const usablePhotos = (list) => (Array.isArray(list) ? list : []).filter((f) => f && f.archivo && typeof f.frase === 'string' && f.frase.trim());

  /** Placeholders shown readable in the panel: "{ana} salta" -> "Ana salta". */
  const readable = (frase) => String(frase).replace(/\{(\w+)\}/g, (_, k) => k.charAt(0).toUpperCase() + k.slice(1));

  const STOP = new Set(['tiene', 'esta', 'hace', 'mira', 'para', 'como', 'todos', 'unos', 'unas', 'muy', 'con', 'del', 'los', 'las', 'una', 'que', 'sus']);
  /** Content words of a phrase (no placeholders, no short or filler words, crude plural stripping). */
  const keyWords = (frase) => strip(String(frase).replace(/\{\w+\}/g, ''))
    .split(/[^\p{L}]+/u).filter((w) => w.length > 3 && !STOP.has(w)).map((w) => w.replace(/(es|s)$/, ''));

  /**
   * Photos that can be shown as wrong answers next to `item`: not the same photo, not the same place,
   * and no key word in common with its phrase (else two photos could match the sentence).
   */
  function distractorPool(photos, item) {
    const keys = new Set(keyWords(item.frase));
    return photos.filter((f) => f !== item && !(item.lugar && f.lugar === item.lugar) && !keyWords(f.frase).some((w) => keys.has(w)));
  }

  // ---- Answer log and stats ----
  /** The record stored for one challenge round. */
  function answerEntry(round, ok, now, trial, extra = {}) {
    const { start, ...r } = round;
    return { t: start, ...r, ms: now - start, ok, first: ok === true && r.tries === 1 && r.misses === 0, trial: !!trial, ...extra };
  }

  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  const median = (xs) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  /** "4,2 s" (decimal mark per language; whole seconds from 10 s up). */
  const secs = (ms, decimal = ',') => (ms / 1000).toFixed(ms < 10000 ? 1 : 0).replace('.', decimal) + ' s';

  /** Count, first-try count and rate, and median time of the correct answers. Adult-approved or abandoned rounds (ok null) are left out. */
  function summarize(list) {
    const rated = list.filter((a) => a.ok !== null && a.ok !== undefined);
    const first = rated.filter((a) => a.first).length;
    return { n: rated.length, first, rate: pct(first, rated.length), ms: median(rated.filter((a) => a.ok).map((a) => a.ms)) };
  }

  /** [tone, i18n key of the advice] for a mode's summary. */
  function verdict(s) {
    if (s.n < 5) return ['', 'verdict.none'];
    if (s.rate >= 85 && s.ms < 8000) return ['easy', 'verdict.easy'];
    if (s.rate < 50) return ['hard', 'verdict.hard'];
    return ['ok', 'verdict.ok'];
  }

  /** Per word or phrase: attempts, first tries, times of correct answers and what the mic heard when it failed. */
  function byItem(answers) {
    const items = {};
    for (const a of answers) {
      if (a.ok === null || a.ok === undefined) continue;
      const key = a.mode + '|' + a.item;
      const it = (items[key] = items[key] || { mode: a.mode, item: a.item, n: 0, first: 0, ms: [], heard: [] });
      it.n++;
      if (a.first) it.first++;
      if (a.ok) it.ms.push(a.ms);
      if (a.mode === 'voz' && !a.ok && a.heard && a.heard.length) it.heard.push(a.heard[a.heard.length - 1]);
    }
    return Object.values(items);
  }

  /** Hardest (lowest first-try rate, then slowest) and easiest (always first try, fastest) items seen at least twice. */
  function hardAndEasy(answers, limit = 6) {
    const seen = byItem(answers).filter((i) => i.n >= 2);
    const hard = [...seen].filter((i) => i.first < i.n)
      .sort((a, b) => a.first / a.n - b.first / b.n || median(b.ms) - median(a.ms)).slice(0, limit);
    const easy = seen.filter((i) => i.first === i.n).sort((a, b) => median(a.ms) - median(b.ms)).slice(0, limit);
    return { hard, easy };
  }

  /** Letter swaps while building words ("b→d"), most frequent first. */
  function confusions(answers, limit = 8) {
    const c = {};
    for (const a of answers) for (const pair of a.wrong || []) c[pair] = (c[pair] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, limit);
  }

  /** Suggest moving the level up (single words mastered) or down (phrases too hard), or null. */
  function levelAdvice(level, answers) {
    const total = summarize(answers);
    if (total.n < 15) return null;
    const atLevel = summarize(answers.filter((a) => a.level === level));
    if (level === 1 && atLevel.rate >= 85) return 'up';
    if (level === 2 && atLevel.rate < 45) return 'down';
    return null;
  }

  return { PRIZES, prizeOf, addPrize, collectionList, norm, lev, readingHits, readingPassed, withNicks, usablePhotos, readable, keyWords, distractorPool, answerEntry, pct, median, secs, summarize, verdict, byItem, hardAndEasy, confusions, levelAdvice };
})();

if (typeof module !== 'undefined') module.exports = Logic;
