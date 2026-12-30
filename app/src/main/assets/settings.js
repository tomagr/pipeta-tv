if (!window.Android) {
  const cfg = { blocked: ['com.google.android.youtube.tv'], minutes: 60, count: 1, modes: ['fotos', 'elegir', 'armar', 'voz'], upper: true, level: 2 };
  window.Android = {
    state: () => JSON.stringify({
      cfg,
      apps: [{ pkg: 'com.google.android.youtube.tv', label: 'YouTube' }, { pkg: 'com.netflix.ninja', label: 'Netflix' }, { pkg: 'com.disney.disneyplus', label: 'Disney+' }, { pkg: 'com.spotify.tv', label: 'Spotify' }],
      prizes: { fotos: 4, elegir: 7, armar: 2, voz: 1 }, hasPin: true, serviceOn: false, unlocked: true, unlockedUntil: Date.now() + 23 * 60000, canListen: true,
    }),
    checkPin: (p) => p === '1234', setPin() {}, save: (j) => console.log('save', j), lockNow() {}, openA11y: () => true, test: (m) => console.log('test', m || 'todos'), exit() {}, say() {},
  };
}

const root = $('#root');
let st = JSON.parse(Android.state());
I18N.set(I18N.resolve(st.cfg.lang, (navigator.language || '').slice(0, 2)));
// The PIN is optional: cfg.pinOn turns it on from the panel's Security section.
const pinOn = () => !!st.cfg.pinOn && st.hasPin;
let authed = false;
// Off is a saved setting, so it survives reboots; the accessibility service itself stays on.
const gateOn = () => st.serviceOn && st.cfg.enabled !== false;

function turnOn() {
  st.cfg.enabled = true;
  Android.save(JSON.stringify(st.cfg));
  Android.lockNow();
  const active = Android.openA11y();
  window.refresh();
  if (active) toast(t('action.activated'));
}

function turnOff() {
  st.cfg.enabled = false;
  Android.lockNow(); // ends grown-up mode, so nothing is left running when it is turned on again
  Android.save(JSON.stringify(st.cfg));
  window.refresh();
  toast(t('gate.off'));
}

function render(...els) {
  const keep = Nav.current && Nav.current.dataset.id;
  const oldMain = root.querySelector('.main');
  const scroll = oldMain ? oldMain.scrollTop : 0;
  root.innerHTML = '';
  root.append(...els);
  const main = root.querySelector('.main');
  if (main) main.scrollTop = scroll;
  const again = keep && root.querySelector(`[data-id="${CSS.escape(keep)}"]`);
  again ? Nav.focus(again) : Nav.first();
}

let toastTimer;
function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1600);
}

// ---------- PIN ----------

function pinScreen({ title, sub, error, onDone, onBack }) {
  let pin = '';
  const dots = h('div', { class: 'pin-dots' });
  const msg = h('div', { class: 'pin-msg' }, error || '');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].map((k) =>
    h('button', { 'data-f': true, 'data-id': 'k' + k, class: k === '✓' ? 'ok dim' : '', onclick: () => press(k) }, k)
  );
  const okKey = keys[11];

  function paint() {
    dots.innerHTML = '';
    for (let i = 0; i < Math.max(4, pin.length); i++) dots.append(h('i', { class: i < pin.length ? 'on' : '' }));
    okKey.classList.toggle('dim', pin.length < 4);
  }
  function fail(text) {
    msg.textContent = text;
    dots.classList.remove('err');
    void dots.offsetWidth;
    dots.classList.add('err');
    setTimeout(() => { pin = ''; dots.classList.remove('err'); paint(); }, 600);
  }
  function press(k) {
    if (k === '⌫') pin = pin.slice(0, -1);
    else if (k === '✓') {
      if (pin.length < 4) { msg.textContent = t('pin.short'); return; }
      return onDone(pin, fail);
    } else if (pin.length < 6) pin += k;
    msg.textContent = '';
    paint();
  }

  Nav.onKey = (k) => {
    if (/^[0-9]$/.test(k)) { press(k); return true; }
    if (k === 'Backspace' || k === 'Delete') { press('⌫'); return true; }
    return false;
  };
  window.onBack = onBack || (() => Android.exit());
  paint();
  Nav.current = null;
  render(h('div', { class: 'pin' },
    brandMark(),
    h('h1', {}, title),
    sub ? h('p', { class: 'sub' }, sub) : null,
    dots, msg,
    h('div', { class: 'pad' }, keys),
    h('div', { class: 'tip' }, t('pin.tip'))));
}

function newPin({ onCancel, error, onSaved } = {}) {
  pinScreen({
    title: st.hasPin ? t('pin.newChange') : t('pin.newCreate'),
    sub: t('pin.newSub'),
    error,
    onBack: onCancel,
    onDone: (p) => pinScreen({
      title: t('pin.repeat'),
      sub: t('pin.repeatSub'),
      onBack: onCancel,
      onDone: (p2) => {
        if (p2 !== p) { Android.say(t('pin.mismatchTitle')); return newPin({ onCancel, onSaved, error: t('pin.mismatch') }); }
        Android.setPin(p);
        const changed = st.hasPin;
        st.hasPin = true;
        authed = true;
        panel();
        if (onSaved) return onSaved();
        toast(changed ? t('pin.changed') : t('pin.created'));
      },
    }),
  });
}

function askPin() {
  if (!st.hasPin) return newPin();
  pinScreen({
    title: t('pin.title'),
    sub: t('pin.sub'),
    onDone: (p, fail) => {
      if (Android.checkPin(p)) { authed = true; panel(); }
      else { fail(t('pin.wrong')); Android.say(t('pin.wrong')); }
    },
  });
}

// ---------- Panel ----------

function save(msg = t('saved')) { Android.save(JSON.stringify(st.cfg)); panel(); toast(msg); }
function toggleIn(list, v) { const i = list.indexOf(v); i >= 0 ? list.splice(i, 1) : list.push(v); }

function seg(prefix, options, current, set) {
  return h('div', { class: 'seg' }, options.map(([v, label]) =>
    h('button', { 'data-f': true, 'data-id': prefix + v, class: v === current ? 'on' : '', onclick: () => { if (v !== current) set(v); } }, label)));
}

function check(id, label, on, onclick) {
  return h('button', { class: 'check' + (on ? ' on' : ''), 'data-f': true, 'data-id': id, onclick },
    h('span', { class: 'box' }, '✓'), label);
}

function field(title, count, ...body) {
  return h('div', { class: 'field' },
    h('div', { class: 'field-head' }, h('h3', {}, title), count ? h('span', { class: 'count' }, count) : null),
    ...body);
}

function section(title, ...body) {
  return h('section', { class: 'section' }, h('h2', {}, title), h('div', { class: 'card' }, ...body));
}

function untilClock() {
  return new Date(st.unlockedUntil).toLocaleTimeString(I18N.locale, { hour: '2-digit', minute: '2-digit' });
}

function unlockStatus() {
  if (st.adultMode && st.unlocked) return ['🛋️', t('status.adult'), t('status.adultUntil', { time: untilClock() }), 'good'];
  if (!st.unlocked) return ['🔒', t('status.locked'), t('status.lockedSub'), ''];
  if (st.cfg.minutes <= 0) return ['🔓', t('status.free'), t('status.untilSleep'), 'good'];
  const left = Math.max(1, Math.ceil((st.unlockedUntil - Date.now()) / 60000));
  return ['🔓', t('status.free'), t('status.left', { n: left }), 'good'];
}

function stat([ico, title, detail, tone]) {
  return h('div', { class: 'stat ' + (tone || '') }, h('div', { class: 'ico' }, ico), h('div', {}, h('b', {}, title), h('span', {}, detail)));
}

function action(id, ico, label, onclick, primary) {
  return h('button', { class: 'action' + (primary ? ' primary' : ''), 'data-f': true, 'data-id': id, onclick },
    h('span', { class: 'ico' }, ico), label);
}

const MODE_ICO = [['fotos', '📷'], ['elegir', '📖'], ['armar', '🔤'], ['voz', '🎤']];
// [key, icon, title, description] in the current language
const modes = () => MODE_ICO.map(([k, ico]) => [k, ico, t('mode.' + k), t(`mode.${k}.desc`)]);

function gateStatus() {
  if (gateOn()) return ['🛡️', t('gate.on'), t('gate.onSub'), 'good'];
  return st.cfg.enabled === false ? ['💤', t('gate.off'), t('gate.offSub'), ''] : ['⚠️', t('gate.off'), t('gate.offSub'), 'bad'];
}

function sidebar() {
  const on = gateOn();
  return h('aside', { class: 'side' },
    brandMark(t('brand.sub')),
    h('div', { class: 'status-list' },
      stat(gateStatus()),
      on ? stat(unlockStatus()) : null,
      h('div', { class: 'stat collection-stat' }, h('div', { class: 'ico' }, '🏆'),
        h('div', {}, h('b', {}, t('collection')),
          h('span', { class: 'prize-row' }, Logic.collectionList(st.prizes).map((p) => h('span', { title: t(`prize.${p.mode}.many`) }, `${p.ico} ${p.n}`)))))),
    h('div', { class: 'actions' },
      !on ? action('power', '🛡️', t('action.activate'), turnOn, true) : st.adultMode && st.unlocked
        ? h('div', { class: 'adult-row' },
          action('adult-more', '➕', t('adult.more'), () => adult(60, true, t('adult.moreToast'))),
          action('adult-off', '🔒', t('adult.off'), () => { Android.lockNow(); window.refresh(); toast(t('adult.offToast')); }))
        : action('adult', '🛋️', t('adult.on'), () => adult(180, false, t('adult.onToast')), true),
      action('test', '▶', t('action.test'), () => Android.test('')),
      on && st.unlocked && !st.adultMode ? action('lock', '🔒', t('action.lock'), () => { Android.lockNow(); st.unlocked = false; panel(); toast(t('action.locked')); }) : null,
      on ? action('power', '💤', t('action.turnOff'), turnOff) : null));
}

// ---- Stats: built from every answer the challenge logged (Answers.kt). Parent "Probar" runs don't count. ----
const DAY = 86400000;
const modeName = (k) => `${Object.fromEntries(MODE_ICO)[k] || '•'} ${t('mode.' + k)}`;
const { pct, readable, summarize, verdict } = Logic;
const secs = (ms) => I18N.secs(I18N.lang, ms);

function statsSection() {
  let all;
  try { all = JSON.parse(Android.answers ? Android.answers() : '[]'); } catch { all = []; }
  const real = all.filter((a) => !a.trial);
  if (!real.length) {
    return section(t('stats.title'), h('p', { class: 'help' }, t('stats.empty')));
  }
  const now = Date.now();
  const week = real.filter((a) => a.t > now - 7 * DAY);
  const prev = real.filter((a) => a.t <= now - 7 * DAY && a.t > now - 14 * DAY);
  const w = summarize(week), p = summarize(prev), tot = summarize(real);
  const helped = week.filter((a) => a.via === 'adulto').length;
  const trend = (a, b) => (b.n < 3 ? '' : a.rate > b.rate + 4 ? ' ▲' : a.rate < b.rate - 4 ? ' ▼' : ' =');

  const cards = h('div', { class: 'kpis' },
    kpi(String(w.n), t('stats.week'), p.n ? t('stats.prev', { value: p.n }) : ''),
    kpi(`${w.rate}%${trend(w, p)}`, t('stats.first'), p.n ? t('stats.prev', { value: p.rate + '%' }) : ''),
    kpi(w.ms ? secs(w.ms) : '–', t('stats.time'), t('stats.timeSub')),
    kpi(String(helped), t('stats.helped'), t('stats.helpedSub')));

  const byMode = h('div', { class: 'stat-rows' }, MODE_ICO.map(([k]) => {
    const list = real.filter((a) => a.mode === k);
    if (!list.length) return null;
    const s = summarize(list), sw = summarize(list.filter((a) => a.t > now - 7 * DAY));
    const [tone, key] = verdict(s);
    return h('div', { class: 'stat-row' },
      h('b', {}, modeName(k)),
      h('div', { class: 'bar' }, h('i', { style: `width:${s.rate}%` })),
      h('span', { class: 'num' }, `${s.rate}%`),
      h('span', { class: 'sub' }, t('stats.modeLine', { n: s.n, time: s.ms ? secs(s.ms) : '–' }) + (sw.n ? t('stats.modeWeek', { rate: sw.rate }) : '')),
      h('span', { class: 'chip ' + tone }, t(key)));
  }));

  const { hard, easy } = Logic.hardAndEasy(real);
  const itemRow = (i) => h('li', {},
    h('span', { class: 'ico' }, modeName(i.mode).split(' ')[0]),
    h('span', { class: 'txt' }, readable(i.item), i.heard.length ? h('small', {}, t('stats.heard', { text: i.heard[i.heard.length - 1] })) : null),
    h('span', { class: 'num' }, `${pct(i.first, i.n)}% · ${i.ms.length ? secs(Logic.median(i.ms)) : '–'}`));

  const topConf = Logic.confusions(real);

  const days = [];
  for (let d = 13; d >= 0; d--) {
    const from = new Date(now - d * DAY); from.setHours(0, 0, 0, 0);
    const list = real.filter((a) => a.t >= from.getTime() && a.t < from.getTime() + DAY);
    days.push({ label: from.toLocaleDateString(I18N.locale, { weekday: 'narrow' }), ...summarize(list) });
  }
  const maxN = Math.max(1, ...days.map((d) => d.n));

  const tip = Logic.levelAdvice(st.cfg.level, real);
  let advice = null;
  if (tip === 'up') {
    advice = h('div', { class: 'advice' }, h('span', {}, t('advice.up')),
      h('button', { class: 'check', 'data-f': true, 'data-id': 'lvl-up', onclick: () => { st.cfg.level = 2; save(t('advice.upToast')); } }, t('advice.upBtn')));
  } else if (tip === 'down') {
    advice = h('div', { class: 'advice' }, h('span', {}, t('advice.down')),
      h('button', { class: 'check', 'data-f': true, 'data-id': 'lvl-down', onclick: () => { st.cfg.level = 1; save(t('advice.downToast')); } }, t('advice.downBtn')));
  }

  return section(t('stats.title'),
    cards,
    advice,
    field(t('stats.byMode'), t('stats.total', { n: tot.n }), byMode),
    field(t('stats.days'), t('stats.daysSub'),
      h('div', { class: 'days' }, days.map((d) => h('div', { class: 'day', title: `${d.n} · ${d.rate}%` },
        h('i', { style: `height:${Math.max(d.n ? 8 : 2, (100 * d.n) / maxN)}%; --ok:${d.n ? d.rate : 0}%` }),
        h('span', {}, d.label))))),
    h('div', { class: 'two' },
      field(t('stats.hard'), t('stats.hardSub'), hard.length ? h('ul', { class: 'items' }, hard.map(itemRow)) : h('p', { class: 'help' }, t('stats.nothing'))),
      field(t('stats.easy'), t('stats.easySub'), easy.length ? h('ul', { class: 'items' }, easy.map(itemRow)) : h('p', { class: 'help' }, t('stats.nothing')))),
    topConf.length ? field(t('stats.letters'), t('stats.lettersSub'),
      h('div', { class: 'conf' }, topConf.map(([pair, n]) => h('span', { class: 'pair' }, U2(pair), h('small', {}, `×${n}`))))) : null);
}
const U2 = (s) => (st.cfg.upper ? s.toLocaleUpperCase(I18N.locale) : s);
function kpi(value, label, sub) {
  return h('div', { class: 'kpi' }, h('b', {}, value), h('span', {}, label), sub ? h('small', {}, sub) : null);
}

function adult(minutes, extend, msg) {
  if (Android.adultMode) Android.adultMode(minutes, extend);
  window.refresh();
  toast(msg);
}

function settings() {
  const c = st.cfg;
  const blockedCount = st.apps.filter((a) => c.blocked.includes(a.pkg)).length;
  const sample = c.upper ? t('sample.word').toLocaleUpperCase(I18N.locale) : t('sample.word');

  return h('main', { class: 'main' },
    statsSection(),
    section(t('sec.block'),
      field(t('f.apps'), blockedCount ? t('f.appsCount', { n: blockedCount, total: st.apps.length }) : t('f.appsNone'),
        h('div', { class: 'checks' }, st.apps.map((a) =>
          check('app:' + a.pkg, a.label, c.blocked.includes(a.pkg), () => { toggleIn(c.blocked, a.pkg); save(); })))),
      field(t('f.count'), null,
        seg('n', [[1, '1'], [2, '2'], [3, '3']], c.count, (v) => { c.count = v; save(); })),
      field(t('f.minutes'), null,
        seg('min', [[15, '15 min'], [30, '30 min'], [60, '1 h'], [90, '1 h 30'], [120, '2 h'], [0, t('min.forever')]], c.minutes,
          (v) => { c.minutes = v; save(); }))),

    section(t('sec.challenge'),
      field(t('f.lang'), t('f.langSub'),
        seg('lang', Object.entries(I18N.LANGS).map(([k, l]) => [k, l.name]), I18N.lang, (v) => {
          c.lang = v;
          I18N.set(v);
          save(t('lang.toast', { name: I18N.LANGS[v].name }));
        })),
      field(t('f.modes'), t('f.modesSub'),
        h('div', { class: 'modes' }, modes().map(([k, ico, title, desc]) => {
          const on = c.modes.includes(k);
          const note = k === 'voz' && !st.canListen ? t('modes.noMic') : desc;
          return h('button', {
            class: 'mode' + (on ? ' on' : ''), 'data-f': true, 'data-id': 'mode:' + k,
            onclick: () => {
              if (on && c.modes.length === 1) return toast(t('modes.atLeastOne'));
              toggleIn(c.modes, k);
              save();
            },
          }, h('span', { class: 'ico' }, ico), h('div', {}, h('b', {}, title), h('span', {}, note)), h('span', { class: 'box' }, '✓'));
        }))),
      field(t('f.try'), t('f.trySub'),
        h('div', { class: 'checks' }, modes().map(([k, ico, title]) =>
          h('button', { class: 'check try', 'data-f': true, 'data-id': 'try:' + k, onclick: () => Android.test(k) },
            h('span', { class: 'ico' }, ico), title)))),
      field(t('f.level'), null,
        seg('lv', [[1, t('level.words')], [2, t('level.phrases')]], c.level, (v) => { c.level = v; save(); })),
      field(t('f.case'), t('f.caseSample', { sample }),
        seg('up', [[true, t('case.upper')], [false, t('case.lower')]], c.upper, (v) => { c.upper = v; save(); }))),

    section(t('sec.security'),
      field(t('f.pin'), null,
        h('p', { class: 'help' }, pinOn() ? t('pin.onHelp') : t('pin.offHelp')),
        seg('pin', [[true, t('on')], [false, t('off')]], pinOn(), (v) => {
          if (!v) { c.pinOn = false; return save(t('pin.offToast')); }
          if (st.hasPin) { c.pinOn = true; return save(t('pin.onToast')); }
          newPin({ onCancel: panel, onSaved: () => { c.pinOn = true; save(t('pin.onToast')); } });
        }),
        pinOn() ? h('div', { class: 'checks' }, h('button', { class: 'check try', 'data-f': true, 'data-id': 'pin', onclick: () => newPin({ onCancel: panel }) },
          h('span', { class: 'ico' }, '🔑'), t('action.changePin'))) : null)),

    section(t('sec.shortcuts'),
      h('div', { class: 'keys' },
        h('p', {}, h('span', { class: 'combo' }, h('kbd', {}, '↑'), h('kbd', {}, '↑'), h('kbd', {}, '↓'), h('kbd', {}, '↓')),
          t('shortcut.combo')),
        h('p', {}, h('span', { class: 'combo' }, h('kbd', {}, t('key.back'))),
          t('shortcut.back')))));
}

function panel() {
  Nav.onKey = null;
  window.onBack = () => Android.exit();
  render(h('div', { class: 'layout' }, sidebar(), settings()));
}

window.refresh = () => {
  st = JSON.parse(Android.state());
  if (authed) panel();
};

// Keep the remaining-time line honest while the panel stays open.
setInterval(() => { if (authed && st.unlocked && document.querySelector('.layout')) window.refresh(); }, 30000);

if (pinOn()) askPin();
else { authed = true; panel(); }
