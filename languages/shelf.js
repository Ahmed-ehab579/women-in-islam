/* The language bookshelf. js/lang.js lays this page over the site: the book of the homepage flies to its place on the shelf, and the chosen one flies back.
   ?lang= the language now, ?home=1 opened from the homepage, ?hero=1 its first screen is showing (so the book can take off from it).
   It tells the site: 'ready', { choose: id } the moment a book is picked, 'done' when everything has left. Opened by its own address it simply goes to the homepage. */
import { LANGS, FIND } from './langs.js';
import { find } from './search.js';
const $ = s => document.querySelector(s), app = $('#app'), scene = $('#scene'), slots = $('#slots');
// Safari may run this before the styles are there; the shelf could not be swiped to its place then, and it opened at the first book instead of the current language
{ const css = $('link[href^="shelf.css"]'); if (!css.sheet) await new Promise(r => { css.addEventListener('load', r); css.addEventListener('error', r); setTimeout(r, 6000); }); }
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const q = new URLSearchParams(location.search), want = q.get('lang');
const inside = parent !== self, tell = m => parent.postMessage({ shelf: m, n: q.get('n') }, location.origin);
let hero = q.has('hero'), air = !inside || hero;       // the book travels between the homepage and the shelf; otherwise it stays with the others
const cover = l => l.id === 'en' ? '../assets/book/cover-front.webp' : `covers/${l.id}.webp`;      // English: the very cover of the homepage's book
const dots = document.createElement('div'); dots.className = 'dots'; dots.setAttribute('aria-hidden', true); dots.innerHTML = LANGS.map(() => '<i></i>').join(''); $('#shelf').append(dots);
let cur = Math.max(0, LANGS.findIndex(l => l.id === want)), hov = -1, mode = 'hero', busy = false, W, V, s, phone, floor;
let swipe, sc = 0; // swipe: on a phone the shelf is one long row, sc: how far it is swiped

// ---------- build ----------
slots.innerHTML = '<div class="track"></div>';
const board = document.createElement('div'); board.className = 'board'; board.innerHTML = '<i class="top"></i><i class="under"></i><i class="edge"></i>'; scene.append(board);
const books = LANGS.map((l, i) => {
  const el = document.createElement('div'); el.className = 'bk'; el.lang = l.id;
  el.style.cssText = `--cs:${l.cs}`;
  const plain = l.title.replace('<br>', /zh|ja/.test(l.id) ? '' : ' ');
  const small = `<div class="face sp"><span class="tt"><b>${plain}</b></span><div class="foot"></div><svg viewBox="-8 -8 16 16"><path d="M-4.3-4.3h8.6v8.6h-8.6zM0-6.1L6.1 0 0 6.1-6.1 0z"/></svg></div><img class="face rb" alt="" decoding="async">`;
  // the parts seen only when a book leaves the shelf. A phone makes them for the chosen book alone: 14 whole books are far too much for it to draw
  const rest = `<div class="face hm"><div class="in"><span><b>${plain}</b><i>Dr. Sherif Abdel Azeem</i></span><svg viewBox="-8 -8 16 16"><path d="M-4.3-4.3h8.6v8.6h-8.6zM0-6.1L6.1 0 0 6.1-6.1 0z"/></svg></div></div>
    <div class="face co"></div>
    <div class="face ba"></div><div class="face tp"></div><div class="face bt"></div><div class="face fo"></div>`;
  el.innerHTML = small + '<i class="face sd"></i>';
  scene.append(el);
  const b = document.createElement('button'); b.type = 'button'; b.lang = l.id; b.setAttribute('aria-label', l.name === l.en ? l.name : `${l.name} (${l.en})`);
  b.onpointerenter = e => { if (e.pointerType === 'mouse' && !swipe) lift(i); };
  b.onpointerleave = e => { if (e.pointerType === 'mouse' && !swipe && hov === i) lift(-1); };
  b.onpointerdown = e => { if (e.pointerType !== 'mouse' && !swipe) lift(i); };
  b.onpointercancel = () => swipe || lift(-1);
  b.onfocus = () => { if (!b.matches(':focus-visible')) return; el.classList.add('key'); if (swipe) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); else lift(i); };
  b.onblur = () => el.classList.remove('key');
  b.onclick = () => choose(i);
  slots.firstChild.append(b);
  const rb = el.querySelector('.rb'); rb.onload = () => { rb.classList.add('got'); if (!scene.matches('.soon, .come')) { rb.classList.add('late'); setTimeout(() => rb.classList.remove('late'), 400); } };
  return { l, el, b, i, pos: i, p: null, tw: null, rb, sd: el.querySelector('.sd'), hm: null, rest };
});
const shelf = { el: board, p: null, tw: null };
const whole = b => { if (b.hm) return; b.rb.insertAdjacentHTML('afterend', b.rest); b.hm = b.el.querySelector('.hm'); b.el.classList.add('whole'); b.c = null; };
const pic = b => { if (!b.rb.src) b.rb.src = `ribbons/${b.l.id}.webp`; };
const flowers = () => { const f = $('.flowers'); if (!f.src) f.src = f.dataset.src; };

// ---------- where things stand ----------
const rad = a => a * Math.PI / 180;
// a pose is given by the middle of the spine, so a book turns on its spine and not on its centre
const fromSpine = (b, x, y, z, rz, ry, k = 1) => ({ x: x - Math.sin(rad(ry)) * b.D / 2 * k, y, z: z - Math.cos(rad(ry)) * b.D / 2 * k, rz, rx: 0, ry, k });
// the book under the pointer rises and comes straight towards the eye. Coming nearer would also push it sideways over its
// neighbour (perspective), so f takes that push back: it stays exactly above its own place on the shelf
function slot(b) {
  const on = b.i === hov, x = b.sx - sc;
  if (on) { const z = 70 * s, f = 1 - z / 2000; return fromSpine(b, W / 2 + (x - W / 2) * f, V * .44 + (b.sy - 26 * s - V * .44) * f, z, 0, 0); }
  return fromSpine(b, x + (hov < 0 ? 0 : Math.sign(b.pos - books[hov].pos) * 9 * s), b.sy, 0, 0, 0);
}
// the homepage's book, measured on its own picture (read-build/tests/fitpose.mjs): the landed book covers it to the pixel, so nothing moves or changes when the page takes over.
// x, y: from the middle of the screen; h: its height; thin: its spine; all in design pixels
const LAND = { x: 296.73, y: 19.08, z: -18.5, ry: 71.188, rx: .339, h: 596.77, thin: .08229 }, PORT = { x: -1.81, y: -112.49, z: 25.9, ry: 70.456, rx: -.157, h: 344.47, thin: .09143 };
const home = () => phone ? PORT : LAND;
const heroPose = b => { const h = home(); return { x: W / 2 + h.x * s, y: V / 2 + h.y * s, z: h.z * s, rz: 0, rx: h.rx, ry: -h.ry, k: h.h * s / b.H }; };
const sunk = p => ({ ...p, y: p.y + V * 1.11 - floor + 480 * s });
let left = false;                                      // a phone's books wait in their places; they go down only when one was chosen
const goal = b => mode === 'shelf' || phone && !left ? slot(b) : b.i === cur && air ? heroPose(b) : sunk(slot(b));

function layout() {
  W = innerWidth; V = innerHeight; phone = W / V < .8; s = phone ? Math.min(W / 430, V / 780) : Math.min(W / 1440, V / 800);
  swipe = phone; app.classList.toggle('phone', phone); if (!phone) { books.forEach(b => { whole(b); pic(b); }); flowers(); } app.style.setProperty('--s', s);
  const n = books.length, gap = 2.5 * s; const fl = phone ? 304 : 322; floor = V / 2 + fl * s; app.style.setProperty('--fl', fl);
  books.forEach(b => { b.H = b.l.H * s; b.T = b.l.T * 1.14 * s; b.D = b.H * .7727; for (const k of 'HTD') b.el.style.setProperty('--' + k, b[k] + 'px'); b.el.style.setProperty('--thin', b.H * home().thin + 'px'); b.el.style.setProperty('--sq', b.T / (b.H * home().thin));
    b.pos = swipe ? (b.i - cur + 6 + n) % n : b.i; }); // the swiped shelf starts with the current language in the middle, so there are books on both sides
  const line = [...books].sort((a, b) => a.pos - b.pos); line.forEach(b => slots.firstChild.append(b.b));
  let x = swipe ? W / 2 - line[0].T / 2 : (W - books.reduce((a, b) => a + b.T + gap, -gap)) / 2;
  line.forEach(b => { b.sx = x + b.T / 2; b.sy = floor - b.H / 2; Object.assign(b.b.style, { left: x - gap / 2 + 'px', top: floor - b.H - 14 * s + 'px', width: b.T + gap + 'px', height: b.H + 14 * s + 'px' }); x += b.T + gap; });
  slots.firstChild.style.width = swipe ? x - gap + W / 2 - line[n - 1].T / 2 + 'px' : '';
  sc = swipe ? books[near >= 0 && mode === 'shelf' ? near : cur].sx - W / 2 : 0; if (swipe) { slots.scrollLeft = sc; } else slots.scrollLeft = 0;
  // painted from the edges to the middle of the view, so a book never covers a neighbour that stands nearer to the eye
  [...books].sort((a, b) => Math.abs(b.sx - W / 2) - Math.abs(a.sx - W / 2)).forEach(b => scene.append(b.el));
  back.forEach(({ el }) => { const e = seen(heroPose(books[cur]), books[cur]); el.style.transformOrigin = `${e.x - el.offsetLeft}px ${e.y - el.offsetTop}px`; });
  books.forEach(b => { b.p = goal(b); b.tw?.done(); b.tw = null; draw(b); });
  shelf.p = { y: mode === 'shelf' || phone && !left ? floor : V + 480 * s }; shelf.tw?.done(); shelf.tw = null; draw(shelf);
  stack(); awake();
}
const dress = i => { const b = books[i]; if (b?.hm && !b.dressed) { b.dressed = true; b.el.querySelector('.co').style.backgroundImage = `url(${cover(b.l)})`; } };   // a cover is loaded only when it may be seen

// ---------- movement ----------
const io = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 3, mix = (a, b, t) => a + (b - a) * t;
const soft = (v, a, b) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
// one book, two spines. Everything follows the angle: while the spine turns away from the eye it gets thin, the ribbon and the
// shelf spine fade, and the published spine (.hm) takes their place. Turning back plays the same thing the other way round.
function draw(o) {
  const p = o.p; if (o === shelf) { o.el.style.transform = `translate3d(0,${p.y}px,0)`; return; }
  if (o.i === cur) bloom(o);
  if (swipe) {      // only the books on the screen (and one more at each side) are drawn; each shows the one side that faces the middle
    const off = Math.abs(p.x - W / 2) > W / 2 + 130 * s, l = p.x > W / 2;
    if (off !== o.off) { o.off = off; o.el.style.display = off ? 'none' : ''; if (!off) pic(o); }
    if (off) return; if (l !== o.sl) { o.sl = l; o.sd.classList.toggle('l', l); }
  }
  const c = Math.abs(p.ry) / home().ry, kx = p.k * mix(1, o.H * home().thin / o.T, soft(c, .05, .95));
  o.el.style.transform = `translate3d(${p.x}px,${p.y}px,${p.z}px) rotateZ(${p.rz}deg) rotateX(${p.rx}deg) rotateY(${p.ry}deg) scale3d(${kx},${p.k},${p.k})`;
  if (c !== o.c && o.hm) { o.c = c; const a = 1 - soft(c, .12, .55), h = soft(c, .3, .8); o.rb.style.opacity = a; o.rb.style.visibility = a ? '' : 'hidden'; o.hm.style.opacity = h; o.hm.style.visibility = h ? 'visible' : 'hidden'; }
}
// the flowers belong to the homepage: they never move, they only come (all there well before the book arrives) and go (as soon as it leaves).
// The shadow belongs to the book: it travels behind it and keeps to its width as it turns
const blooms = $('.flowers'), back = [['.hshadow', .8, 1]].map(([q, k, n]) => ({ el: $(q), k, n }));      // k: how small it begins, n: how closely it keeps to the width of the turning book
const seen = (p, o) => { const f = 2000 / (2000 - p.z); return { x: W / 2 + (p.x - W / 2) * f, y: V * .44 + (p.y - V * .44) * f, size: f * p.k * o.H }; };      // where the middle of a book appears on the screen, and how tall
function bloom(o) {
  const c = air ? Math.abs(o.p.ry) / home().ry : 0, at = seen(o.p, o), end = seen(heroPose(o), o), a = Math.max(.002, soft(c, .12, .42)), g = soft(c, .08, .5), wide = v => o.D * Math.sin(rad(v)) + o.H * home().thin * Math.cos(rad(v)), slim = Math.min(1, wide(Math.abs(o.p.ry)) / wide(home().ry));
  blooms.style.opacity = Math.max(.002, mode === 'shelf' ? soft(c, .45, .97) : soft(c, .03, .4));
  for (const { el, k, n } of back) { const z = at.size / end.size * (k + (1 - k) * g); el.style.transform = `translate3d(${at.x - end.x}px,${at.y - end.y}px,0) scale(${z * mix(1, slim, n)},${z})`; el.style.opacity = a; }
}
// via: the point a flying book bends towards, so it leaves (or enters) its slot straight before it travels
function go(o, to, ms, { ease = out, delay = 0, via, turn = [0, 1] } = {}) { return new Promise(done => { o.tw?.done(); o.tw = { a: { ...o.p }, to, ms: calm ? 1 : ms, t0: performance.now() + (calm ? 0 : delay), ease, via, turn, done }; if (!raf) raf = requestAnimationFrame(tick); }); }
let raf = 0;
function tick(now) {
  let live = false;
  for (const o of [shelf, ...books]) {
    const w = o.tw; if (!w) continue; live = true;
    const r = Math.min(1, Math.max(0, (now - w.t0) / w.ms)), t = w.ease(r), tr = io(Math.min(1, Math.max(0, (r - w.turn[0]) / (w.turn[1] - w.turn[0]))));
    for (const k in w.to) {
      if (w.via && k in w.via) o.p[k] = (1 - t) ** 2 * w.a[k] + 2 * (1 - t) * t * w.via[k] + t * t * w.to[k];
      else o.p[k] = mix(w.a[k], w.to[k], w.via && (k === 'ry' || k === 'rz' || k === 'rx') ? tr : t);
    }
    draw(o); if (r === 1) { o.tw = null; w.done(); }
  }
  raf = live ? requestAnimationFrame(tick) : 0;
}
let ready = false; // once the page has settled, the other books wait just below the screen, already drawn, so the first opening does not stutter
const awake = () => swipe ? books.forEach(b => { b.off = null; draw(b); }) : books.forEach(b => b.el.style.display = ready || mode === 'shelf' || b.i === cur ? '' : 'none');
setTimeout(() => { ready = true; awake(); }, 900);

// ---------- phone: swipe along one shelf; the book in the middle comes forward ----------
let near = -1;
function stack() { books.forEach(b => b.el.style.zIndex = swipe ? 40 - Math.abs(b.pos - books[near < 0 ? cur : near].pos) : ''); dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === books[near < 0 ? cur : near].pos)); }
function centre() { if (!swipe || mode !== 'shelf') return; const m = sc + W / 2; near = books.reduce((a, b) => Math.abs(b.sx - m) < Math.abs(books[a].sx - m) ? b.i : a, 0); stack(); lift(near); }
slots.addEventListener('scroll', () => {
  if (!swipe) return; const d = slots.scrollLeft - sc; sc += d; if (mode !== 'shelf') return;
  books.forEach(b => { b.p.x -= d; if (b.tw) { b.tw.a.x -= d; if ('x' in b.tw.to) b.tw.to.x -= d; if (b.tw.via) b.tw.via.x -= d; } draw(b); }); centre();
}, { passive: true });

// ---------- what the visitor does ----------
// the cover and the flowers of a likely choice are fetched and unpacked beforehand, so nothing appears late or stops the flight
const full = (q.get('full') || '').split(','), still = i => air && full.includes(LANGS[i].id) ? new URL(`../${LANGS[i].id === 'en' ? 'assets/book' : LANGS[i].id + '/img'}/still-${phone ? 'port' : 'land'}.webp`, location.href).href : '';
const made = {}, ahead = i => made[i] ||= (flowers(), Promise.all([cover(LANGS[i]), $('.flowers').src, still(i)].filter(Boolean).map(u => { const p = new Image(); p.src = u; return p.decode().catch(() => {}); })));
let rested = 0;
function lift(i, ms = 340) { if (i < 0) i = match; if (busy || mode !== 'shelf' || i === hov) return; hov = i; clearTimeout(rested); if (i >= 0) rested = setTimeout(() => { ahead(i); if (inside) tell({ near: LANGS[i].id }); }, swipe ? 500 : 180); if (!swipe) dress(i); books.forEach(b => go(b, slot(b), ms)); say(i); }      // on a phone the cover is fetched only when the swipe has come to rest
// the big title is the search field. Its placeholder is the question, or the name of the language under the pointer (on a phone: of the book in the middle)
function say(i) {
  if (field.dataset.i == i) return; field.dataset.i = i; const l = LANGS[i], f = l || LANGS[cur];
  field.placeholder = l ? l.name : f.t[0]; field.lang = f.id; field.classList.toggle('named', !!l); field.classList.remove('in'); void field.offsetWidth; field.classList.add('in');
}

// ---------- search: the best match rises, the others fade, Enter opens it at once ----------
const field = $('#q'); let match = -1, fits = [];
function search() {
  const typed = field.value.trim(); fits = find(typed);
  $('#find').classList.toggle('typed', !!typed); $('#find').classList.toggle('empty', !!typed && !fits.length);
  books.forEach(b => b.el.classList.toggle('dim', !!typed && fits.length > 0 && !fits.includes(b.i)));
  aim(typed && fits.length ? fits[0] : -1);
}
function aim(i) {
  match = i; const l = LANGS[i]; $('#go').hidden = !l; if (l) { $('#go b').textContent = l.name; $('#go').lang = l.id; $('#go').setAttribute('aria-label', l.name); $('#live').textContent = l.name; }
  if (mode !== 'shelf') return; if (swipe) { if (l) slots.scrollTo({ left: books[i].sx - W / 2, behavior: calm ? 'auto' : 'smooth' }); } else lift(i);
}
field.oninput = search;
$('#find').onsubmit = e => { e.preventDefault(); if (match >= 0) choose(match); };

// phone: the shelf is there at once and the books appear on it, from the middle outwards, each rising a little (shelf.css, .come); then the middle one steps forward
function appear() {
  mode = 'shelf'; app.dataset.mode = 'shelf'; hov = near = -1; field.value = ''; layout(); search();
  slots.scrollLeft = sc = Math.round(books[cur].sx - W / 2); sc = slots.scrollLeft; books.forEach(b => { b.p = slot(b); draw(b); b.el.style.setProperty('--d', Math.abs(b.pos - books[cur].pos) * 55 + 'ms'); });
  $('#shelf').inert = false; $('#shelf').focus({ preventScroll: true }); say(cur);
  // until the visitor touches it, the current language stays in the middle
  const till = performance.now() + 1500, stop = new AbortController(); let mine = true; for (const t of ['pointerdown', 'touchstart', 'wheel', 'keydown']) addEventListener(t, () => { mine = false; }, { passive: true, capture: true, signal: stop.signal });
  const keep = () => { if (!mine || !swipe || mode !== 'shelf' || match >= 0 || performance.now() > till) return stop.abort(); const to = Math.round(books[cur].sx - W / 2); if (Math.abs(slots.scrollLeft - to) > 2) slots.scrollLeft = to; requestAnimationFrame(keep); }; requestAnimationFrame(keep);
  scene.classList.remove('soon'); scene.classList.add('come');
  setTimeout(() => { if (mode === 'shelf' && hov < 0) { near = cur; stack(); lift(cur, 620); } }, calm ? 0 : 420);
  setTimeout(() => { scene.classList.remove('come'); books.forEach(pic); }, 1300);
}
async function open() {
  if (phone && mode !== 'shelf' && !busy) return appear();
  if (busy || mode === 'shelf') return; busy = true; hov = near = -1;
  if (swipe) { layout(); sc = Math.round(books[cur].sx - W / 2); slots.scrollLeft = sc; sc = slots.scrollLeft; stack(); }
  field.value = ''; search(); say(-1);
  mode = app.dataset.mode = 'shelf'; awake();
  const c = books[cur], end = slot(c); books.forEach(b => b.el.classList.toggle('flat', b !== c));
  const ms = phone ? 460 : 720; go(shelf, { y: floor }, ms); books.forEach(b => b !== c && go(b, slot(b), ms));
  const fly = !air ? go(c, end, ms) : go(c, end, 1000, { ease: io, turn: [0, .8], via: { x: end.x, y: end.y - 40 * s, z: end.z + 560 * s } });
  $('#shelf').inert = false; (matchMedia('(hover:hover)').matches && !phone ? field : $('#shelf')).focus({ preventScroll: true });
  await fly; busy = false; c.el.classList.add('flat'); const h = books.find(b => b.b.matches(':hover')); if (h && matchMedia('(hover:hover)').matches) lift(h.i); centre();
}
async function choose(i) {
  if (busy || mode !== 'shelf') return; busy = true;
  field.blur(); books.forEach(o => o.el.classList.remove('dim'));
  const changed = i !== cur, b = books[i]; cur = i; hov = -1; mode = 'hero';
  air = !inside || q.has('home') && (changed || hero);       // a new language always lands on the first screen
  left = true; scene.classList.remove('come'); if (air) { whole(b); flowers(); void b.el.offsetWidth; }
  dress(i); if (air && swipe) b.el.style.zIndex = 60;
  if (inside) tell({ choose: LANGS[i].id }); else try { localStorage.setItem('wii-lang', LANGS[i].id); } catch {}
  $('#shelf').inert = true; app.dataset.mode = 'leaving'; if (changed) $('#live').textContent = LANGS[i].name;
  books.forEach(o => o.el.classList.toggle('flat', !air || o !== b)); // moving away: spines only
  if (air && changed && inside) parent.langStage?.(LANGS[i].id);
  if (air && !calm) await Promise.race([ahead(i), new Promise(r => setTimeout(r, 400))]);
  const gone = [go(shelf, { y: V + 480 * s }, 620, { ease: io, delay: 90 }), ...books.filter(o => o !== b || !air).map(o => go(o, sunk(slot(o)), 620, { ease: io, delay: 90 }))];
  if (air) {
    setTimeout(() => { app.dataset.mode = 'hero'; }, calm ? 0 : 400);      // the flowers are all there when the book lands
    const p = b.p; await go(b, heroPose(b), 1150, { ease: io, turn: [.12, .95], via: { x: p.x, y: p.y - 30 * s, z: p.z + 620 * s } });
    // The next page begins with a flat picture of this book, in this very place. It takes over here already: Safari leaves 3D things out of the picture it keeps between two pages
    if (changed && inside) await parent.langSwap?.();      // the page under the shelf changes now, while everything stands still
    if (changed && still(i) && !parent.langStaged) { const p = new Image(); p.className = 'stillbook'; p.alt = ''; p.src = still(i); let ok = true; await Promise.race([p.decode().catch(() => { ok = false; }), new Promise(r => setTimeout(() => { ok &&= p.complete; r(); }, 1500))]);
      if (ok) { app.append(p); void p.offsetWidth; app.classList.add('landed'); await new Promise(r => setTimeout(r, calm ? 0 : 190)); scene.style.visibility = 'hidden'; $('.hshadow').style.visibility = 'hidden'; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); } }
  } else await Promise.all(gone);
  if (inside) tell('done'); else location.assign('../');
}
function speak() {
  const l = LANGS[cur]; app.lang = document.documentElement.lang = l.id; app.dir = l.rtl ? 'rtl' : 'ltr';
  const w = FIND[l.id]; $('#ask').textContent = l.t[0]; field.setAttribute('aria-label', w[0]); $('#hint').textContent = w[0]; $('#none').textContent = w[1]; delete field.dataset.i;
}
$('#close').onclick = () => mode === 'shelf' ? choose(cur) : tell('done');
addEventListener('keydown', e => {
  if (mode !== 'shelf') return;
  const typing = e.target === field;
  if (e.key === 'Escape') { if (field.value) { field.value = ''; return search(); } return choose(cur); }
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], at = books.findIndex(b => b.b === document.activeElement);
  if (typing && e.key === 'ArrowDown') { e.preventDefault(); return books[match < 0 ? cur : match].b.focus(); }
  if (step && !typing) { e.preventDefault(); books[(at + step + books.length) % books.length].b.focus(); }
  // start typing anywhere: the letters go to the search
  if (!typing && e.key.length === 1 && e.key !== ' ' && !e.metaKey && !e.ctrlKey && !e.altKey) field.focus();
  if (e.key === 'Tab') { const all = [...document.querySelectorAll('#shelf button, #shelf input')].filter(x => x.offsetWidth && x.tabIndex >= 0), a = all[0], z = all[all.length - 1]; if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } }
});

books.forEach(b => b.el.classList.toggle('flat', b.i !== cur)); if (!air) app.dataset.mode = 'leaving'; speak(); layout(); dress(cur); if (phone) scene.classList.add('soon');
// the other alphabets: only the letters used on this page, not the whole fonts (a few KB instead of hundreds)
{ const odd = ['ar', 'ur', 'bn', 'zh', 'ja'], used = LANGS.filter(l => odd.includes(l.id)).map(l => l.title.replace('<br>', '') + l.name + l.t[0] + FIND[l.id].join('')).join('');
  const f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Amiri&family=Noto+Serif+Bengali:wght@500&family=Noto+Serif+JP:wght@500&family=Noto+Serif+SC:wght@500&display=swap&text=' + encodeURIComponent([...new Set(used)].sort().join('')); document.head.append(f); }
addEventListener('resize', () => { if (document.activeElement === field && innerWidth === W) return; layout(); }); /* a phone keyboard is not a new screen size */
addEventListener('message', e => { if (inside && e.origin === location.origin) { if (e.data === 'wait' && mode !== 'shelf') { app.dataset.mode = 'wait'; $('#shelf').inert = false; say(phone ? cur : -1); }
  if (e.data === 'open' || e.data === 'open-hero') { const h = e.data === 'open-hero'; if (h !== hero) { hero = air = h; app.dataset.mode = h ? 'hero' : 'leaving'; layout(); } open(); }
  if (e.data === 'close') leave(); } });
if (inside) tell('hello');
function leave() { if (mode === 'shelf') busy ? setTimeout(leave, 60) : choose(cur); }     // Back pressed while it was still opening: it closes as soon as it can
// ready. A phone never waits: the books are drawn with what is there, and letters and ribbons slip in when they come.
// Wide screens: the words in their own letters, the book that flies and the ribbons, but not longer than a moment
const latin = $('#latin'), letters = () => Promise.race([latin.media === 'all' ? Promise.resolve() : new Promise(r => latin.addEventListener('load', () => setTimeout(r))), new Promise(r => setTimeout(r, 1200))]).then(() => document.fonts.load('500 30px "EB Garamond"')).catch(() => {});
const pics = () => [...books.map(b => b.rb.src), cover(LANGS[cur])].map(u => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); });
(phone ? Promise.resolve() : Promise.race([Promise.all([letters(), ...pics()]), new Promise(r => setTimeout(r, 2500))])).then(async () => {
  // wide screens: all the books stand ready, already drawn, before the shelf says so; laying them out while the first one flies would hold it back
  if (!phone) { ready = true; awake(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
  window.shelfReady = true; inside ? tell('ready') : open(); });
