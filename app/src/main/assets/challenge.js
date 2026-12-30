// Stub so the page can be previewed in a desktop browser.
if (!window.Android) {
  window.Android = {
    config: () => JSON.stringify({ count: 2, minutes: 60, modes: ['fotos', 'elegir', 'armar', 'voz'], upper: true, level: 2, prizes: { fotos: 4, elegir: 7, armar: 2, voz: 1 }, canListen: false }),
    say: (t) => console.log('say:', t), listen() {}, stopListen() {}, prize() {},
    sayThen: (t, id) => { console.log('say:', t); setTimeout(() => window.onSaid(id), 1500); },
    done: () => console.log('DONE'), home: () => console.log('HOME'), logAnswer: (j) => console.log('answer', j),
  };
}

const cfg = JSON.parse(Android.config());
I18N.set(I18N.resolve(cfg.lang, (navigator.language || '').slice(0, 2)));
setContentLang(I18N.lang);
const U = (s) => (cfg.upper ? s.toLocaleUpperCase(I18N.locale) : s);
const KNOWN = ['fotos', 'elegir', 'armar', 'voz'];
let modes = cfg.modes.filter((m) => KNOWN.includes(m) && (m !== 'voz' || cfg.canListen));
const PHOTOS = Logic.usablePhotos(typeof FOTOS !== 'undefined' ? FOTOS : []);
const NICKS = typeof APODOS !== 'undefined' ? APODOS : {};
// "{kid2} abraza a {kid1}" -> one random nickname per placeholder (APODOS lives in the local, untracked photos/fotos.js).
const withNicks = (frase) => Logic.withNicks(frase, NICKS, pick);
if (PHOTOS.length < 3) modes = modes.filter((m) => m !== 'fotos');
if (!modes.length) modes = ['elegir'];

let prizes = cfg.prizes || {};
const wonNow = []; // prize per finished challenge this time; null when an adult approved it
let done = 0;
let lastMode = null;
let busy = false;
let recent = [];

// ---- Answer log: one record per challenge, so the panel can show what's hard and what's easy ----
let round = null;
function begin(mode, item, extra = {}) {
  round = { mode, item, level: cfg.level, start: Date.now(), tries: 1, misses: 0, ...extra };
}
function record(ok, extra = {}) {
  if (!round) return;
  const entry = Logic.answerEntry(round, ok, Date.now(), cfg.trial, extra);
  round = null;
  console.log('[stat] ' + JSON.stringify(entry));
  if (Android.logAnswer) Android.logAnswer(JSON.stringify(entry));
}

const stage = $('#stage');

function renderTop(bump) {
  const box = $('#collection');
  box.innerHTML = '';
  for (const p of Logic.collectionList(prizes)) {
    const chip = h('span', { class: 'prize' + (p.n ? '' : ' none'), style: `--c:${p.color}` }, h('i', {}, p.ico), String(p.n));
    if (bump === p.mode) chip.classList.add('bump');
    box.append(chip);
  }
  const bar = $('#progress');
  bar.innerHTML = '';
  if (cfg.count > 1) bar.append(h('span', {}, t('progress', { n: Math.min(done + 1, cfg.count), total: cfg.count })));
  for (let i = 0; i < cfg.count; i++) {
    const won = i < done ? wonNow[i] : undefined;
    const ico = won ? Logic.prizeOf(won).ico : won === null ? '👍' : '★';
    bar.append(h('span', { class: 'slot-star' + (i < done ? ' on' : ''), style: won ? `--c:${Logic.prizeOf(won).color}` : '' }, ico));
  }
}

const TASK_ICO = { fotos: '📷', elegir: '📖', armar: '🔤', voz: '🎤' };
function task(mode) {
  return h('div', { class: 'task' }, h('span', { class: 'ico' }, TASK_ICO[mode]), t('task.' + mode));
}

function unlockText() {
  if (cfg.trial) return t('unlock.trial');
  return cfg.minutes > 0 ? t('unlock.minutes', { n: cfg.minutes }) : t('unlock.forever');
}

function fresh(make, key) {
  for (let i = 0; i < 20; i++) {
    const item = make();
    if (!recent.includes(key(item))) {
      recent = [key(item), ...recent].slice(0, 12);
      return item;
    }
  }
  return make();
}

function show(...els) {
  stage.innerHTML = '';
  stage.append(...els);
  stage.querySelectorAll('.prompt').forEach((p) => {
    const n = p.textContent.length;
    if (n > 20) p.classList.add('xlong');
    else if (n > 12) p.classList.add('long');
  });
  Nav.current = null;
  Nav.first();
}

// ---- Secret adult combo: ↑ ↑ ↓ ↓ approves the current challenge ----
let seq = [];
let modeKey = null;
Nav.onKey = (k) => {
  const now = Date.now();
  seq = [...seq.filter((s) => now - s.t < 4000), { k, t: now }].slice(-4);
  const combo = seq.map((s) => s.k).join(',');
  if (combo === 'up,up,down,down') { seq = []; if (!busy) { record(null, { via: 'adulto' }); win({ skipped: true }); } return true; }
  return modeKey ? modeKey(k) : false;
};

window.onBack = () => { record(null, { via: 'salió' }); Android.stopListen(); Android.home(); };

// ---- Results ----
function confetti(main) {
  const bits = [main, main, main, '🎉', '✨', '🎈'];
  for (let i = 0; i < 18; i++) {
    const c = h('div', { class: 'confetti' }, pick(bits));
    c.style.left = Math.random() * 100 + 'vw';
    c.style.animationDelay = Math.random() * 0.6 + 's';
    document.body.append(c);
    setTimeout(() => c.remove(), 3000);
  }
}

// Says `text` and calls `then` once the voice has finished, but not before `minMs` (time to see the screen).
// MAX_SPEECH_MS keeps the game going if the voice engine never reports back.
const MAX_SPEECH_MS = 12000;
let sayId = 0;
window.onSaid = () => {};
function sayThen(text, minMs, then) {
  const id = `then-${++sayId}`;
  const start = Date.now();
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    setTimeout(then, Math.max(400, minMs - (Date.now() - start)));
  };
  window.onSaid = (said) => { if (said === id) end(); };
  setTimeout(end, MAX_SPEECH_MS);
  Android.sayThen(text, id);
}

// An adult approving with ↑↑↓↓ (skipped) still counts toward unlocking, but wins no prize.
function win({ skipped = false } = {}) {
  if (busy) return;
  record(true);
  busy = true;
  Android.stopListen();
  const mode = lastMode;
  const prize = Logic.prizeOf(mode);
  const prizeName = t(`prize.${mode in Logic.PRIZES ? mode : 'elegir'}.one`);
  if (!skipped) {
    Android.prize(mode);
    prizes = Logic.addPrize(prizes, mode);
  }
  wonNow.push(skipped ? null : mode);
  done++;
  renderTop(skipped ? null : mode);
  const msg = skipped ? t('win.skipped') : pick(PRAISE);
  const following = done < cfg.count ? ' ' + t('win.next', { n: done + 1 }) : '';
  const wonText = t('win.prize', { prize: prizeName });
  $('#partyBig').textContent = skipped ? '👍' : prize.ico;
  $('#partyBig').style.setProperty('--c', skipped ? 'var(--accent)' : prize.color);
  $('#partyMsg').textContent = msg;
  $('#partySub').textContent = (skipped ? '' : wonText) + following;
  $('#party').classList.add('show');
  if (!skipped) confetti(prize.ico);
  sayThen(skipped ? msg : `${msg} ${wonText}`, 2200, () => {
    $('#party').classList.remove('show');
    if (done >= cfg.count) {
      $('#partyBig').textContent = '🍿';
      $('#partyMsg').textContent = t('win.enjoy');
      $('#partySub').textContent = unlockText();
      $('#party').classList.add('show');
      sayThen(`${t('win.enjoy')} ${unlockText()}`, 2600, () => Android.done());
    } else {
      busy = false;
      next();
    }
  });
}

function oops(after = 3500) {
  busy = true;
  setTimeout(() => { busy = false; next(); }, after);
}

// ---- Modes ----
function next(forced) {
  modeKey = null;
  const options = modes.length > 1 ? modes.filter((m) => m !== lastMode) : modes;
  const mode = forced || pick(options);
  lastMode = mode;
  ({ fotos: modePhotos, elegir: modeChoose, armar: modeBuild, voz: modeSpeak })[mode]();
}

// Read a word/phrase and pick the matching picture.
function modeChoose() {
  const item = fresh(cfg.level === 1 ? makeWordChoice : makePhrase, (i) => i.text);
  const opts = shuffle([item.ok, ...item.wrong]);
  begin('elegir', item.text);
  const buttons = opts.map((e) =>
    h('button', { class: 'opt', 'data-f': true, onclick: (ev) => choose(ev.currentTarget, e) }, e)
  );
  function choose(btn, e) {
    if (busy) return;
    if (e === item.ok) { btn.classList.add('right'); return win(); }
    btn.classList.add('wrong');
    record(false, { picked: e });
    buttons.find((b) => b.textContent === item.ok).classList.add('right');
    Android.say(`${pick(OOPS)} ${t('wrong.said', { text: item.text })}`);
    oops(4500);
  }
  show(
    task('elegir'),
    h('div', { class: 'prompt' }, U(item.text)),
    h('div', { class: 'row' }, buttons)
  );
  Android.say(t('task.elegir'));
}

// Read a phrase about the family and pick the matching photo.

function modePhotos() {
  const item = fresh(() => pick(PHOTOS), (f) => f.archivo);
  const text = withNicks(item.frase);
  // Wrong photos must not share a key word with the right phrase ("gato", "auto"...), or both could match.
  const others = shuffle(Logic.distractorPool(PHOTOS, item)).slice(0, 2);
  begin('fotos', item.frase, { photo: item.archivo });
  const buttons = shuffle([item, ...others]).map((f) =>
    h('button', { class: 'photo', 'data-f': true, 'data-file': f.archivo, onclick: (ev) => choose(ev.currentTarget, f) },
      h('img', { src: 'photos/' + f.archivo, alt: '' })));
  function choose(btn, f) {
    if (busy) return;
    if (f === item) { btn.classList.add('right'); return win(); }
    btn.classList.add('wrong');
    record(false, { picked: f.frase });
    buttons.find((b) => b.dataset.file === item.archivo).classList.add('right');
    Android.say(`${pick(OOPS)} ${t('wrong.said', { text })}`);
    oops(4500);
  }
  show(
    task('fotos'),
    h('div', { class: 'prompt' }, U(text)),
    h('div', { class: 'row' }, buttons)
  );
  Android.say(t('task.fotos'));
}

// Hear a word and build it with letter tiles (dictation).
function modeBuild() {
  const item = fresh(() => pick(spellingWords()), (i) => i.w);
  const letters = [...item.w];
  const pool = [...'aeioumpslntrdcbg'].filter((l) => !letters.includes(l));
  const tiles = shuffle([...letters, ...shuffle(pool).slice(0, 2)]);
  let pos = 0;
  let misses = 0;
  begin('armar', item.w);

  const slots = letters.map((_, i) => h('div', { class: 'slot' + (i === 0 ? ' now' : '') }));
  const tileEls = tiles.map((l) =>
    h('button', { class: 'tile', 'data-f': true, onclick: (ev) => tap(ev.currentTarget, l) }, U(l))
  );
  const speaker = h('button', { class: 'btn', 'data-f': true, onclick: () => Android.say(item.w) }, t('build.listen'));

  function tap(el, l) {
    if (busy) return;
    if (l === letters[pos]) {
      slots[pos].textContent = U(l);
      slots[pos].className = 'slot filled';
      el.classList.add('gone');
      pos++;
      misses = 0;
      if (pos === letters.length) return win();
      slots[pos].classList.add('now');
      Nav.current = el;
      const visible = Nav.items().filter((t) => t.classList.contains('tile'));
      const idx = tileEls.indexOf(el);
      const nearest = visible.sort((a, b) => Math.abs(tileEls.indexOf(a) - idx) - Math.abs(tileEls.indexOf(b) - idx))[0];
      Nav.focus(nearest);
    } else {
      el.classList.remove('wrong');
      void el.offsetWidth;
      el.classList.add('wrong');
      setTimeout(() => el.classList.remove('wrong'), 500);
      misses++;
      if (round) { round.misses++; (round.wrong = round.wrong || []).push(`${letters[pos]}→${l}`); }
      if (misses >= 2) {
        slots[pos].textContent = U(letters[pos]);
        slots[pos].className = 'slot now ghost';
      }
    }
  }

  show(
    task('armar'),
    h('div', { class: 'build-head' }, h('div', { class: 'picture' }, item.e), speaker),
    h('div', { class: 'slots' }, slots),
    h('div', { class: 'row' }, tileEls)
  );
  Android.say(t('build.say', { word: item.w }));
}

function readingText() {
  return cfg.level === 1 ? fresh(() => pick(WORDS), (i) => i.w).w : fresh(makePhrase, (i) => i.text).text;
}

function wordSpans(text) {
  return text.split(' ').map((w) => h('span', { class: 'w' }, U(w)));
}


// Read aloud into the remote's microphone.
function modeSpeak() {
  const text = readingText();
  const spans = wordSpans(text);
  let tries = 0;
  begin('voz', text, { heard: [] });
  const status = h('div', { class: 'status' }, '');
  const mic = h('button', { class: 'btn big mic', 'data-f': true, onclick: start }, '');
  const micState = (cls, label) => { mic.className = `btn big mic ${cls}${Nav.current === mic ? ' focus' : ''}`; mic.textContent = label; };
  micState('', t('mic.idle'));

  let session = 'idle'; // idle → starting → listening → thinking → idle
  const log = (m) => console.log(`[mic] ${m} (session=${session}, tries=${tries})`);
  function start() {
    if (busy || session !== 'idle') return log('start ignored');
    session = 'starting';
    log('start');
    spans.forEach((s) => (s.className = 'w'));
    status.textContent = '';
    micState('thinking', t('mic.preparing'));
    Android.listen();
  }
  window.onListening = () => { session = 'listening'; log('listening'); micState('listening', t('mic.listening')); };
  window.onThinking = () => { session = 'thinking'; log('thinking'); micState('thinking', t('mic.thinking')); };
  window.onHeard = (alts) => {
    session = 'idle';
    log('heard ' + JSON.stringify(alts));
    micState('', t('mic.again'));
    const hits = Logic.readingHits(text, alts);
    spans.forEach((s, i) => (s.className = 'w ' + (hits[i] ? 'hit' : 'miss')));
    const ok = Logic.readingPassed(hits);
    if (round) round.heard.push(alts[0] || '');
    if (ok) return win();
    tries++;
    if (round) round.tries = tries + 1;
    if (tries >= 3) {
      if (round) round.tries = tries;
      record(false);
      const msg = pick(OOPS);
      status.textContent = msg;
      Android.say(msg);
      mic.remove();
      return oops();
    }
    status.textContent = alts[0] ? t('mic.heard', { text: U(alts[0]) }) : t('mic.retry');
    Android.say(t('mic.almost'));
  };
  window.onHeardError = (code) => {
    log('error ' + code);
    if (session === 'idle') return; // late error from a cancelled session
    session = 'idle';
    micState('', t('mic.idle'));
    if (code === 9) { modes = modes.filter((m) => m !== 'voz'); if (!modes.length) modes = ['elegir']; return next(); }
    status.textContent = t('mic.noHear');
  };

  show(task('voz'), h('div', { class: 'prompt' }, spans), mic, status);
  Android.say(t('task.voz'));
}


// ---- Start ----
$('#brand').replaceWith(brandMark());
renderTop();
if (cfg.trial) next(modes[0]);
else show(
  h('div', { class: 'picture' }, '📚'),
  h('div', { class: 'prompt' }, U(t('start.title'))),
  h('div', { class: 'hint' }, cfg.count > 1 ? t('start.hintMany', { n: cfg.count }) : t('start.hintOne')),
  h('button', { class: 'btn big', 'data-f': true, onclick: () => next() }, t('start.button'))
);
// Opened by the gate because the free TV time is over: intro splash first, then the greeting.
const splashFirst = cfg.fromGate && !cfg.trial && typeof playSplash === 'function';
if (splashFirst) playSplash();
if (!cfg.trial) setTimeout(() => Android.say(t('start.say')), splashFirst ? SPLASH_MS : 0);
