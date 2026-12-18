// Spatial navigation for the TV remote's D-pad.
// Focusable elements carry the `data-f` attribute.
const Nav = {
  items() {
    return [...document.querySelectorAll('[data-f]')].filter(
      (el) => el.offsetParent !== null && !el.disabled && !el.classList.contains('gone')
    );
  },
  focus(el) {
    if (!el) return;
    document.querySelectorAll('.focus').forEach((e) => e.classList.remove('focus'));
    el.classList.add('focus');
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    Nav.current = el;
  },
  first() {
    Nav.focus(Nav.items()[0]);
  },
  move(dir) {
    const items = Nav.items();
    const cur = items.includes(Nav.current) ? Nav.current : null;
    if (!cur) return Nav.first();
    const a = cur.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bestScore = Infinity;
    for (const el of items) {
      if (el === cur) continue;
      const b = el.getBoundingClientRect();
      const bx = b.left + b.width / 2, by = b.top + b.height / 2;
      const dx = bx - ax, dy = by - ay;
      let main, side;
      if (dir === 'left') { main = -dx; side = Math.abs(dy); }
      if (dir === 'right') { main = dx; side = Math.abs(dy); }
      if (dir === 'up') { main = -dy; side = Math.abs(dx); }
      if (dir === 'down') { main = dy; side = Math.abs(dx); }
      if (main <= 4) continue;
      const score = main + side * 2.5;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) Nav.focus(best);
  },
  onKey: null,
};

const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

document.addEventListener('keydown', (e) => {
  const dir = KEYMAP[e.key];
  if (Nav.onKey && Nav.onKey(dir || e.key) === true) { e.preventDefault(); return; }
  if (dir) { e.preventDefault(); Nav.move(dir); return; }
  if (e.key === 'Enter' || e.keyCode === 13 || e.keyCode === 23) {
    e.preventDefault();
    // One press = one click: the TV can resend OK without the repeat flag while the mic starts.
    const fire = !!Nav.current && !e.repeat && !okDown;
    console.log(`[key] OK down code=${e.keyCode} repeat=${e.repeat} okDown=${okDown} -> ${fire ? 'click' : 'ignored'}`);
    okDown = true;
    if (fire) Nav.current.click();
  }
});
let okDown = false;
document.addEventListener('keyup', (e) => {
  if (e.key === 'Enter' || e.keyCode === 13 || e.keyCode === 23) { okDown = false; console.log(`[key] OK up code=${e.keyCode}`); }
});
// The WebView can turn OK into a native click on the focused element too; only our own click() counts.
document.addEventListener('click', (e) => { if (e.isTrusted && e.detail === 0) { console.log('[key] native OK click blocked'); e.stopPropagation(); e.preventDefault(); } }, true);

function $(sel) { return document.querySelector(sel); }

// "Pipeta TV" with the family-photo icon; the icon file is gitignored, so fall back to the book emoji.
function brandMark(sub) {
  const img = document.createElement('img');
  img.className = 'brand-icon';
  img.alt = '';
  img.src = 'brand/icono.png';
  // Your own icon (brand/icono.png, kept out of git) if there is one, else the default logo.
  img.onerror = () => { img.onerror = null; img.src = 'logo.svg'; };
  return h('div', { class: 'brand' }, img, h('div', { class: 'brand-text' }, h('b', {}, 'Pipeta TV'), sub ? h('small', {}, sub) : null));
}
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'onclick') el.addEventListener('click', v);
    else if (k === 'class') el.className = v;
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null) el.append(k);
  return el;
}
function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
