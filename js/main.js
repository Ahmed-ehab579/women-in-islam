// The story is one fixed screen. Scrolling only picks the scene; each change then plays on its own clock,
// so a hard flick cannot make the book jump, and going back takes the same path in reverse.
import { meet, bookIsThere } from './home-menu.js';
import { initAnswers } from './answers.js';
import { createBook } from './book.js';
import { CHAPTERS, ENTRY, PAGE_W, PAGE_H, inkEnd } from './pages.js';
import { sound } from './sound.js';
import { THEMES } from './themes.js';
import { t, lang } from './words.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const smooth = t => t * t * (3 - 2 * t);

const root = document.documentElement, stage = document.getElementById('stage'), canvas = document.getElementById('book');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* ---- the scenes: where the book is (design px from the screen centre, y up) and what state it is in ---- */
const base = { x: 0, y: 0, scale: 1, rx: 0, ry: 0, open: 0, flip: 0, author: 0 };
const pose = p => ({ ...base, ...p });
// every stop is one scroll: the five questions are five stops with the book standing still
const asking = p => ['q1'].map(n => [n, pose(p)]);   // one stop: the questions write themselves, no scrolling
// the reviews: the book stands still while the cards come up, one stop per card
const reading = p => [1, 2, 3].map(n => ['r' + n, pose(p)]);
// the contact sheet covers the story, then lifts to show the footer; the book only drifts up underneath
const closing = p => ['contact', 'footer'].map(n => [n, pose(p)]);
// the book keeps its place from the first screen to the title; only then does it glide to the left
const SIDE = .779;                      // the one size of the book wherever it stands beside words
const HERO = pose({ x: 297, y: -19, scale: SIDE, rx: .02, ry: .36 });
const LAND = [
  // Figma 422:2039: beside the bigger title the book stands further right, as far from its edge as the words are from theirs
  ['hero', HERO], ['title', pose({ x: 379, y: -39, scale: SIDE, rx: .02, ry: .36 })],
  ...asking({ x: -409, y: -33, scale: SIDE, rx: .01, ry: .28 }),
  ['summary', pose({ y: 3.9, open: 1 })],
  ['contents', pose({ y: 3.9, open: 1, flip: 1 })],
  // the back stands on the right at the same size as every other side-by-side screen, its author block still blank
  // (Figma 422:8981: 117 px between the author's name and the book)
  ['back', pose({ x: 325, y: -38, scale: SIDE, rx: .03, ry: Math.PI - .46, flip: 1 })],
  ['author', pose({ y: 151, scale: 1.75, ry: Math.PI - .03, flip: 1, author: 1 })],
  ...reading({ x: -395, y: -22, scale: .78, rx: .02, ry: .3, flip: 1, author: 1 }),
  ...closing({ x: -395, y: 110, scale: .78, rx: .02, ry: .3, flip: 1, author: 1 }),
];
const HERO_P = pose({ y: 113.5, scale: .458, rx: .02, ry: .34 });      // Figma M01 (665:924): the book on top, the words under it
const TITLE_P = pose({ y: -133.5, scale: .495, rx: .02, ry: .34 });          // Figma M02: the book a little bigger, lower on the page
const PORT = [
  ['hero', HERO_P], ['title', TITLE_P],
  // Figma M06: the book in the middle of the screen, four questions above it and four below
  ...asking({ y: -17, scale: .369, ry: .28 }),
  ['summary', pose({ x: -203, open: 1, scale: .709 })],
  // the page turns where it lies: the summary goes, the first chapter is under it (the index is a sheet, not a page)
  ['chapter', pose({ x: -203, open: 1, scale: .709, flip: 1 })],
  // Figma M11: the back cover bigger, standing a little low, spine on the right
  ['back', pose({ y: -76, scale: .589, rx: .03, ry: Math.PI - .46, flip: 1 })],
  // Figma M12: the author close-up; a slight turn shows the thickness of the boards
  ['author', pose({ y: -63, scale: .865, rx: .05, ry: Math.PI - .11, flip: 1, author: 1 })],
  // Figma M13: the readers have no book; it is set down below the screen
  ...reading({ y: -640, scale: .4, ry: Math.PI, flip: 1, author: 1 }),
  ...closing({ y: -640, scale: .4, ry: Math.PI, flip: 1, author: 1 }),
];

/* hero layout previews (phone only): ?hero=1..6 picks a layout, 0 or nothing keeps the current one */
const HV = +new URLSearchParams(location.search).get('hero') || 0;
const HEROV = {
  1: pose({ x: 30, y: -185, scale: .72, rx: .05, ry: .5 }),
  2: pose({ y: -150, scale: .36, rx: .02, ry: .3 }),
  3: pose({ y: 45, scale: .3, open: 1 }),
  4: pose({ y: -190, scale: .5, rx: .02, ry: .34 }),
  5: pose({ y: 235, scale: .28, rx: .02, ry: .32 }),
  6: pose({ x: 80, y: 130, scale: .56, rx: .1, ry: .55 }),
};
if (HV && HEROV[HV]) PORT[0][1] = HEROV[HV];
const HP = new URLSearchParams(location.search).get('hp'); if (HP) { const [x, y, sc, rx, ry, op] = HP.split(',').map(Number); PORT[0][1] = pose({ x, y, scale: sc, rx, ry, open: op }); }
if (HV) root.classList.add('hv' + HV);
// an open book on the very first frame needs its shadow painted once: flip through a stop and back
if (HV === 3) setTimeout(() => { story.show('summary'); story.show('hero'); }, 900);
const hxRot = document.querySelector('.hx-rot');
if (hxRot) {
  const QS = [t('Did Eve cause the fall?'), t('Is the hijab protection or control?'), t('Why do daughters inherit less?'), t('Does Islam oppress women?')];
  let qi = 0; hxRot.textContent = QS[0];
  setInterval(() => { hxRot.classList.add('out'); setTimeout(() => { qi = (qi + 1) % QS.length; hxRot.textContent = QS[qi]; hxRot.classList.remove('out'); }, 450); }, 2800);
}

/* how long each change takes, and when inside it each property moves (0..1) */
const CHANGES = {
  // a long, unhurried glide: soft start, soft end, and never sped up by further scrolling
  // the words leave, the title arrives; on a wide screen the book makes room for it
  'hero>title': { ms: 1500 },
  'title>q1': { ms: 2100, calm: true, x: [0, 1], y: [0, 1], scale: [0, 1], ry: [0, 1] },
  'q1>summary': { ms: 2100, x: [0, .6], y: [0, .6], scale: [0, .6], ry: [0, .42], rx: [0, .42], open: [.25, 1] },
  'summary>contents': { ms: 1500, flip: [0, 1], x: [.1, .9] },
  'contents>chapter': { ms: 900 },
  'summary>chapter': { ms: 1900, flip: [0, 1] },
  'contents>back': { ms: 2800, open: [0, .45], x: [.2, .8], scale: [.12, .7], y: [.22, .78], ry: [.26, .8], rx: [.3, .8] },
  'chapter>back': { ms: 2800, open: [0, .45], x: [.1, .8], scale: [.12, .7], y: [.22, .78], ry: [.26, .8], rx: [.3, .8] },
  // the camera comes in first, then the photo is uncovered and the words take their ink, slowly
  'back>author': { ms: 4600, calm: true, x: [0, .4], y: [0, .4], scale: [0, .4], ry: [0, .4], rx: [0, .4], author: [.44, 1] },
  // half a turn, spine passing in front, while it draws back and is set down on the left
  'author>r1': { ms: 2600, steady: true, scale: [0, .62], y: [.04, .8], ry: [.12, .86], rx: [.12, .86], x: [.3, .95] },
  'r1>r2': { ms: 700 }, 'r2>r3': { ms: 700 },
  'r3>contact': { ms: 1150 }, 'contact>footer': { ms: 950 },
};

let scenes = LAND, portrait = false, view = { w: 0, h: 0, px: 1 }, fit = 1;
const names = () => scenes.map(s => s[0]);
const at = name => { const i = names().indexOf(name); return i < 0 && name === 'contents' ? names().indexOf('chapter') : i; };   // on a phone the contents are a sheet over the chapter

/* A click on the book of the first screen opens it where it stands: the same change as from the questions to the open book, but it starts from the first screen's place.
   The title and the questions are passed over; scrolling back from the open book still shows them. */
let direct = false, peek = 0, peeking = false;                      // peek: under the mouse the cover lifts a little
function openBook() {
  if (direct || now > .5 || target > .5) return;
  direct = true; glide = false; now = at('q1'); target = at('summary'); syncCues(); headGo(1); wake();
}
function poseAt(s) {
  const i = Math.min(Math.floor(s), scenes.length - 2), t = clamp(s - i);
  const na = scenes[i][0], a = direct && na === 'q1' ? scenes[0][1] : scenes[i][1], [nb, b] = scenes[i + 1], change = CHANGES[na + '>' + nb];
  const out = {};
  for (const key in a) {
    const [from, to] = change[key] || [0, 1], k = clamp((t - from) / (to - from));
    const e = key === 'author' ? k : key === 'flip' ? smooth(k) : change.calm ? .5 * (.5 - .5 * Math.cos(Math.PI * k)) + .5 * inOut(k) : inOut(k);
    out[key] = a[key] + (b[key] - a[key]) * e;
  }
  if (portrait && na === 'author' && nb === 'r1') {                // a phone: it sinks away shut and face on, and fades
    const k = smooth(clamp(t / .6));
    Object.assign(out, { x: 0, y: a.y - 210 * k, scale: a.scale + (.42 - a.scale) * k, rx: a.rx * (1 - k), ry: a.ry + (Math.PI - a.ry) * k });
    if (t >= 1) Object.assign(out, b);
  }
  if (!portrait && na === 'author' && nb === 'r1') {              // it lifts a little as it turns, then settles
    const lift = Math.sin(Math.PI * clamp((t - .1) / .82));
    out.y += 48 * lift; out.rx += .09 * lift;
  }
  if (!portrait) { const k = 1 + (fit - 1) * out.open; out.scale *= k; }
  return out;
}

/* ---- words around the book ---- */
document.querySelectorAll('[data-split]').forEach((el, block) => {
  const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = el.textContent;
  const shown = document.createElement('span'); shown.setAttribute('aria-hidden', 'true'); shown.append(...el.childNodes);
  let i = 0;
  const split = node => [...node.childNodes].forEach(child => {
    if (child.nodeType !== 3) return split(child);
    child.replaceWith(...child.textContent.split(/(\s+)/).filter(Boolean).map(word => {
      const w = document.createElement('span'); w.className = /^\s+$/.test(word) ? 'sp' : 'wd';
      if (w.className === 'sp') return document.createTextNode(' ');
      for (const c of word) {
        const s = document.createElement('span'); s.className = 'ch'; s.textContent = c;
        s.style.setProperty('--d', (i++ * 13) + 'ms'); w.append(s);
      }
      return w;
    }));
  });
  split(shown); el.append(sr, shown);
});

const layers = [...document.querySelectorAll('[data-layer]')];
/* the title: its letters write themselves; the big ? rises behind it, and both go up and away when the book sets off */
const intro = document.querySelector('.intro');
const easeOut = t => 1 - Math.pow(1 - t, 3);
function paintIntro(s) {
  const ti = at('title');
  const inn = easeOut(clamp((s - .38) / .56)), out = smooth(clamp((s - ti) / .5));
  intro.style.setProperty('--qa', (inn * (1 - out)).toFixed(3));
  intro.style.setProperty('--qy', ((1 - inn) * 52 - out * 90).toFixed(1) + 'px');
  intro.style.setProperty('--qs', (.92 + .08 * inn - .06 * out).toFixed(4));
  intro.classList.toggle('is-on', s > .55 && s < ti + .35);
  intro.classList.toggle('is-out', s >= ti + .35);
}
const written = document.querySelector('.written');
function paintWritten(s) {
  const b = at('back'), end = portrait ? at('author') : b;         // on a phone the name stays over the close-up too
  // the same as the title: the letters start when the words can be seen, and lift away as soon as the reader goes on, before the book comes over them
  written.classList.toggle('is-on', s > b - .3 && s < end + .04);
  written.classList.toggle('is-out', s >= end + .04);
  written.classList.toggle('is-close', portrait && s > b + .4);
}
const questions = [...document.querySelectorAll('[data-q]')];
/* the questions start on their own, in a fixed but scrambled order, close behind each other: all eight can be read about a second after the first letter */
{
  let a = 7; const rnd = () => (a = (a * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const order = [3, 0, 5, 2, 7, 4, 1, 6]; let t = 0;
  order.forEach(n => { questions[n].style.setProperty('--qd', (t / 1000).toFixed(2) + 's'); t += 45 + rnd() * 70; });
}
const QTOP = [198, 272, 346, 420, 494, 568, 642, 734];   // the questions' own heights in the frame (Figma y + 50)
/* how visible a scene's own things are when the story stands at s: they leave early and arrive late */
function presence(name, s) {
  if (direct) { if (name === 'hero') return clamp(1 - (s - at('q1')) / .28); if (name === 'title' || name === 'tdecor' || name === 'questions') return 0; }
  // the way out of the chapters stays up wherever they are turning
  if (name === 'skip') return Math.max(presence('contents', s), portrait ? presence('chapter', s) : 0);
  if (name === 'reviews') return s > at('r3') + .98 ? 0 : clamp((s - (at('r1') - .42)) / .22);
  const ti = at('title');
  if (name === 'back') { const b = at('back'), end = portrait ? at('author') : b; return Math.min(clamp((s - b + .42) / .12), clamp(1 - (s - end - .16) / .2)); }
  // the first screen's words leave quickly, so the title can arrive on a clear page
  if (name === 'hero') return clamp(1 - s / .5);
  // the title stays while the book is still, and goes as the book sets off to the left
  if (name === 'title') return Math.min(clamp((s - .3) / .12), clamp(1 - (s - ti - .35) / .3));
  // the leaves of the two screens change places while the book glides
  if (name === 'tdecor') return Math.min(clamp((s - .12) / .6), clamp(1 - (s - ti - .1) / .6));
  if (name === 'adecor') { const b = at('back'); return Math.min(clamp((s - (b - .7)) / .6), clamp(1 - (s - (portrait ? at('author') : b) - .3) / .6)); }
  if (name === 'questions') return Math.min(clamp((s - ti - .3) / .5), clamp(1 - (s - at('q1')) / .22));
  let i = at(name);
  if (i < 0) i = at('contents');                                   // wide screens: chapter 00 shares that spread
  const d = s - i;
  return d < 0 ? clamp((d + .22) / .22) : clamp(1 - d / .26);
}
function paintLayers(s) {
  for (const el of layers) {
    const name = el.dataset.layer, a = presence(name, s);
    el.style.setProperty('--a', a.toFixed(3));
    el.style.setProperty('--v', a > .01 ? 'visible' : 'hidden');
    if (el.classList.contains('q-decor') || el.classList.contains('r-decor') || el.classList.contains('t-decor') || el.classList.contains('a-decor')) el.classList.toggle('is-run', a > .01);
    if (name === 'hero') { const g = smooth(clamp(direct ? (s - at('q1')) / .28 : s / .5)); el.style.setProperty('--g', g.toFixed(3)); el.style.setProperty('--lift', (-44 * g).toFixed(1) + 'px'); el.style.setProperty('--bl', (4 * g).toFixed(1) + 'px'); }
  }
  if (s > .6) root.classList.add('moved');                         // they know how to go on: the first screen's "Scroll" has done its work
  paintCards(s);
  paintEnd(s);
  // the title writes itself as the book arrives; each scroll then writes the next question
  const inScene = !direct && s < at('q1') + .12;
  paintIntro(s);
  paintWritten(s);
  // seven questions on five stops: some arrive in pairs
  questions.forEach(li => li.classList.toggle('is-on', s > at('q1') - (portrait ? .33 : .5) && inScene));
}
/* each card rides up from below the screen, comes to rest, and the next one lands a little lower on top of it */
const cards = [...document.querySelectorAll('[data-card]')];
const TILT = [-2.4, 1.9, -1.1];
function paintCards(s) {
  const first = at('r1');
  const up = cards.map((_, i) => i ? clamp(s - (first + i - 1)) : clamp((s - (first - .42)) / .42));
  cards.forEach((card, i) => {
    const p = up[i], e = i ? p : smooth(p), depth = up.slice(i + 1).reduce((a, b) => a + b, 0);
    const rest = i * (portrait ? 16 : 30), away = portrait ? 300 : 720, turn = portrait ? 2 : 5, grow = portrait ? .97 + .03 * e : 1;
    card.style.transform = `translateY(${(rest + (1 - e) * away).toFixed(1)}px) rotate(${(TILT[i] + (1 - e) * turn).toFixed(2)}deg) scale(${(grow * (1 - .045 * depth)).toFixed(4)})`;
    card.style.opacity = portrait ? clamp(p * 2.2).toFixed(3) : '';
    card.style.filter = depth ? `brightness(${(1 - .035 * depth).toFixed(3)})` : '';
    card.style.visibility = p > .002 ? '' : 'hidden';
  });
}
/* the last two screens: the sheet rises over the story, then lifts to show the footer under it */
const sheet = document.getElementById('contact'), foot = document.getElementById('foot'), headOver = document.getElementById('head');
function paintEnd(s) {
  const c = at('contact'), rise = inOut(clamp(s - (c - 1))), lift = inOut(clamp(s - c));
  const under = (portrait ? 572 : 440) * view.px, round = (portrait ? 56 : 110) * view.px;
  sheet.style.visibility = rise > .001 ? 'visible' : 'hidden';
  sheet.style.transform = `translate3d(0, ${((1 - rise) * view.h - lift * under).toFixed(1)}px, 0)`;
  const top = (44 * view.px * (1 - rise)).toFixed(1), bottom = (round * clamp(lift * 3)).toFixed(1);
  sheet.style.borderRadius = `${top}px ${top}px ${bottom}px ${bottom}px`;
  sheet.classList.toggle('is-in', s > c - .4);
  foot.style.visibility = lift > .001 ? 'visible' : 'hidden';
  foot.style.setProperty('--drift', (70 * view.px * (1 - lift)).toFixed(1) + 'px');
  foot.classList.toggle('is-in', s > c + .3);
  headOver.classList.toggle('over-sheet', rise > .001);             // the header stays above the sheet
}
/* keep the clickable parts exactly on the paper */
const spread = document.getElementById('spread');
function placeSpread(p) {
  spread.style.transform = `translate(${p.x * view.px}px, ${-p.y * view.px}px) scale(${p.scale * view.px})`;
}

/* ---- the chapters: choose one in the contents, the right-hand page changes ---- */
const pcur = document.getElementById('pcur');
const toc = document.getElementById('toc'), read = document.getElementById('read'), picked = document.getElementById('picked');
let chosen = 0, swapping = 0;
CHAPTERS.forEach((c, i) => {
  const b = document.createElement('button'), e = ENTRY(i);
  b.type = 'button'; b.style.left = (e.x - PAGE_W - 8) + 'px'; b.style.top = (e.y - PAGE_H / 2 - 14) + 'px';
  b.innerHTML = `<span class="sr">${String(i + 1).padStart(2, '0')} ${c.t}</span>`;
  if (!i) b.setAttribute('aria-current', 'true');
  b.addEventListener('click', () => choose(i));
  const light = n => { if (book) { book.hover(n); redraw(); } };
  b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && light(i));
  b.addEventListener('pointerleave', () => light(-1));
  b.addEventListener('focus', () => b.matches(':focus-visible') && light(i));
  b.addEventListener('blur', () => light(-1));
  toc.append(b);
  const li = document.createElement('li'); li.textContent = c.t + '. ' + c.s; document.getElementById('printed-list').append(li);
});
const tween = (ms, f) => new Promise(done => {
  const t0 = performance.now();
  requestAnimationFrame(function tick(t) {
    const k = reduced.matches ? 1 : clamp((t - t0) / ms); f(k); redraw();
    k < 1 ? requestAnimationFrame(tick) : done();
  });
});
function choose(i) {
  show(i);
  if (portrait) goTo('chapter');
}
/* on a phone the link to the chapter stays in one place on every page: under the longest summary */
function placeRead() { const y = portrait ? inkEnd.low + 28 : inkEnd.link; read.style.top = y ? (y - PAGE_H / 2).toFixed(1) + 'px' : ''; }
async function show(i, instant) {
  if (!book || i === chosen) return;
  const turn = ++swapping;
  chosen = i;
  [...toc.children].forEach((b, n) => b.toggleAttribute('aria-current', n === i));
  read.href = 'read/' + CHAPTERS[i].p;
  pcur.textContent = i + 1;
  picked.textContent = `${CHAPTERS[i].t}. ${CHAPTERS[i].s}`;
  if (instant) { book.chapter(i); placeRead(); book.ink.a = 1; book.ink.dy = 0; redraw(); return; }
  const from = book.ink.a;
  await tween(170, k => { if (turn === swapping) { book.ink.a = from * (1 - k); book.ink.dy = -8 * k; } });
  if (turn !== swapping) return;
  book.chapter(i); placeRead();
  await tween(420, k => { if (turn === swapping) { const e = 1 - Math.pow(1 - k, 3); book.ink.a = e; book.ink.dy = 16 * (1 - e); } });
}

/* ---- one scroll, one stop. The page itself never scrolls; the gesture only says "next" or "back". ---- */
let target = 0, now = 0;
/* At the open contents each scroll turns one chapter, and only past the first or last does the story move on.
   On a phone the two pages are separate stops, so the chapters turn on the right-hand page. */
const reader = () => at(portrait ? 'chapter' : 'contents');
const atReader = () => Math.round(target) === reader();
function move(dir) {
  const stop = Math.round(target) + dir;
  if (stop > 0 && stop < scenes.length || atReader() && CHAPTERS[chosen + dir]) headGo(dir);   // turning a chapter counts too, also where the open book is the last stop
  if (turnBusy) { queued = dir; return; }
  if (glide) return;                                               // the way to the author plays through
  const here = Math.round(target);
  if (portrait && dir < 0 && here === at('author')) { show(CHAPTERS.length - 1, true); glideTo('chapter'); return; }
  if (here === reader()) {
    const i = chosen + dir;
    if (i >= 0 && i < CHAPTERS.length) { if (Math.abs(target - now) < .05) portrait ? turnOne(i) : show(i); return; }   // not while still arriving
  }
  const next = clamp(here + dir, 0, scenes.length - 1);
  if (Math.abs(next - now) > 2) return;                            // do not run far ahead of the picture
  if (portrait && here === reader() && next === at('back')) { glideTo('author'); return; }
  if (next === at('contents') && here < next) show(0, true);       // coming down: start at the introduction
  else if (next === reader() && here > next) show(CHAPTERS.length - 1, true);   // coming back up: start at the end
  target = next; wake();
}
/* a phone: one scroll between the chapters and the author. The book shows its back, rests, then comes close. */
let glide = false, holdUntil = 0, vel = 0;
function glideTo(name) { target = at(name); glide = true; holdUntil = 0; wake(); }
function goTo(name) { if (portrait && name === 'back' && atReader()) return glideTo('author'); glide = false; const i = at(name) < 0 ? at('contents') : at(name); target = i; wake(); }
/* a footer link may be many screens away: fade, cut there, fade back, instead of replaying the whole story */
function jumpTo(name) {
  glide = false;
  const i = at(name);
  if (i < 0 || reduced.matches || Math.abs(i - now) <= 1.5) return goTo(name);
  stage.classList.add('is-fading', 'is-cut');
  setTimeout(() => {
    direct = false; now = target = i; syncCues(); paintLayers(now); draw(poseAt(now)); wake();
    stage.classList.remove('is-cut'); setTimeout(() => stage.classList.remove('is-fading'), 320);
  }, 280);
}
/* a long message scrolls inside its own box before the gesture reaches the story */
const scrollsItself = (el, dir) => {
  const box = el.closest && el.closest('textarea');
  return !!box && box.scrollHeight > box.clientHeight + 1 && (!dir || (dir > 0 ? box.scrollTop + box.clientHeight < box.scrollHeight - 1 : box.scrollTop > 0));
};

/* Steps follow the distance scrolled: keep scrolling and the stops keep coming. A single flick is still one
   stop, because the trackpad's dying tail (far weaker than its own peak) is not counted. */
const PACE = 340, MORE = 150;          // at least this long, and this much further, between two stops of one gesture
let lastWheel = 0, stepped = 0, travelled = 0, peak = 0, level = 0, dirNow = 0;
const arrived = () => Math.abs(target - now) < .4;                 // a long change (the cover opening) is seen first
/* Among the cards one swipe brings one card, at once: it never waits for the hand, or the trackpad's dying tail, to stop. */
const PER_CARD = 300;                  // a hand that keeps scrolling: this much further brings the next card
let single = false;                    // this gesture has had its one step among the chapters
let free = false, sent = false, spare = 0, began = 0;
const lastCard = () => at('r3');
const inCards = v => v >= at('r1') - 1e-6 && v <= lastCard() + 1e-6;
const onCards = dir => inCards(target) && !(dir < 0 && target <= at('r1')) && !(dir > 0 && target >= lastCard());
function card(dir) { target = clamp(Math.round(target) + dir, at('r1'), lastCard()); wake(); }
addEventListener('wheel', e => {
  if (e.ctrlKey) return;
  if (sheetOpen) return;                                           // pinch zoom stays the browser's
  if (scrollsItself(e.target, Math.sign(e.deltaY))) return;
  e.preventDefault();
  const t = e.timeStamp, d = e.deltaY * (e.deltaMode === 1 ? 32 : 1), size = Math.abs(d), dir = Math.sign(d);
  if (size < 1) return;
  // among the chapters a new gesture has to be unmistakable: a pause, a turn back, or a flick after the last one died
  const fresh = single
    ? t - lastWheel > 180 || dir !== dirNow || (t - stepped > 450 && level < peak * .4 && size > 40 && size > level * 2.5)
    : t - lastWheel > 160 || dir !== dirNow || (t - stepped > 200 && size > 30 && size > level * 1.8);
  // a new gesture that starts once the cards are on screen moves them directly
  if (fresh) free = onCards(dir) && arrived();
  if (free) {
    if (fresh) { sent = false; spare = 0; peak = size; began = t; }
    peak = Math.max(size, peak * .99);
    lastWheel = t; dirNow = dir; level = fresh ? size : level * .7 + size * .3; stepped = 0; travelled = 0;
    spare += size;
    if (!sent) { if (spare >= 8) { card(dir); sent = true; spare = 0; } }
    else if (size < peak * .6 || t - began < 600) spare = 0;       // momentum, not the hand
    else if (spare > PER_CARD && arrived()) { card(dir); spare = 0; }
    return;
  }
  lastWheel = t; level = fresh ? size : level * .7 + size * .3;
  peak = fresh ? size : Math.max(size, peak * .99);
  if (fresh) { dirNow = dir; travelled = 0; stepped = 0; single = false; }
  if (!stepped) {                                                  // first stop of a gesture: at once
    travelled += size;
    if (travelled >= 12) { const was = atReader(); move(dir); single = was || atReader(); stepped = t; travelled = 0; }
    return;
  }
  if (single) return;                                              // one scroll, one chapter
  if (size < peak * .6) return;                                    // momentum, not the hand
  travelled += size;
  // the last question gets a longer beat before the book starts to move
  const stop = Math.round(target), next = scenes[clamp(stop + dir, 0, scenes.length - 1)][0], here = scenes[stop][0];
  const beat = [here, next].includes('summary') && [here, next].includes('q1') ? PACE * 2.5 : PACE;
  if (travelled >= MORE && t - stepped >= beat && arrived()) { move(dir); single = atReader(); stepped = t; travelled = 0; }
}, { passive: false });

// a finger: the first stop after a short swipe, then another for each further stretch it keeps dragging
let touch = null, dragged = 0, dragAt = 0, swipe = null;   // swipe: where a finger started, for turning the book's pages sideways
let grip = null;                                                   // where a finger took hold of the cards
addEventListener('touchstart', e => {
  if (sheetOpen) { touch = null; return; }
  touch = e.touches.length === 1 && !scrollsItself(e.target) ? e.touches[0].clientY : null; dragged = 0; dragAt = 0;
  swipe = touch !== null && portrait ? { x: e.touches[0].clientX, y: e.touches[0].clientY, lock: '', mode: '' } : null;
  grip = touch !== null && inCards(target) && arrived() ? { y: touch } : null;
}, { passive: true });
addEventListener('touchmove', e => {
  if (sheetOpen) return;
  if (e.touches.length > 1 || scrollsItself(e.target)) return;
  e.preventDefault();
  if (touch === null) return;
  const y = e.touches[0].clientY, t = performance.now();
  // the first few pixels decide the direction: a finger that starts sideways stays a sideways swipe however much it drifts up or down
  if (swipe) {
    const dx = e.touches[0].clientX - swipe.x, dy = y - swipe.y;
    if (!swipe.lock && Math.max(Math.abs(dx), Math.abs(dy)) > 10) swipe.lock = Math.abs(dx) > Math.abs(dy) * 1.1 ? 'x' : 'y';
    if (swipe.lock === 'x') { swipe.dx = dx; if (!swipe.done && Math.abs(dx) > 40) { swipe.done = true; flip(dx < 0 ? 1 : -1); } return; }
  }
  if (grip) {
    const d = grip.y - y;                                         // a short swipe is enough: the card goes the whole way by itself
    if (Math.abs(d) < 18) return;
    if (onCards(Math.sign(d))) card(Math.sign(d)); else move(Math.sign(d));
    grip = null; touch = null;
    return;
  }
  const d = touch - y, need = dragAt ? 110 : 36;
  if (Math.abs(d) > need && (!dragAt || (t - dragAt >= PACE && arrived()))) {
    const was = atReader(); move(Math.sign(d)); touch = y; dragAt = t;
    if (was || atReader()) touch = null;                           // one swipe, one chapter
  }
}, { passive: false });
addEventListener('touchend', () => {
  grip = null;
  if (swipe && !swipe.done && swipe.lock === 'x' && Math.abs(swipe.dx) > 22) flip(swipe.dx < 0 ? 1 : -1);   // a short flick counts too
  swipe = null;
}, { passive: true });
addEventListener('touchcancel', () => { grip = null; swipe = null; }, { passive: true });

/* ---- turning the chapters (a phone): the very turn that takes the summary to chapter 00, whatever asks for it ---- */
let turnBusy = false, queued = 0, goal = null;                                  // one more turn asked for while a leaf is in the air
function turnTo(i, ms = CHANGES['summary>chapter'].ms * .7, ease = smooth, sounds = true) {
  const forward = i > chosen;
  let sounded = !sounds;
  turnBusy = true; book.turn.on = true;
  book.turn.f = forward ? 0 : 1;
  book.leafPage(forward ? chosen : i);
  if (forward) show(i, true);
  return tween(ms, k => {
    const f = forward ? ease(k) : 1 - ease(k);
    book.turn.f = f;
    if (!sounded && (forward ? f >= .12 : f <= .88)) { sounded = true; sound.flip(); }
  }).then(() => {
    if (!forward) show(i, true);
    book.turn.on = false; turnBusy = false; redraw();
  });
}
/* one swipe, one page; then whatever was asked for while the leaf was in the air */
function turnOne(i) {
  turnTo(i).then(() => {
    if (goal !== null) return travel();
    const next = queued; queued = 0;
    if (next && !sheetOpen) flip(next);
  });
}
/* a chapter picked in the index: leaf through every page on the way there, about two seconds at the most */
function pick(i) {
  if (!book) return;
  if (!portrait) return show(i);
  goal = i;
  if (!turnBusy) travel();
}
async function travel() {
  const n = Math.abs(goal - chosen), one = n === 1;
  const ms = one ? CHANGES['summary>chapter'].ms * .7 : clamp(1900 / n - 40, 90, 600);
  let step = 0;
  while (goal !== chosen) {
    if (Math.round(target) !== reader()) { show(goal, true); break; }      // the reader has left the page
    const i = chosen + Math.sign(goal - chosen);
    await turnTo(i, ms, one || i === goal ? smooth : k => k, ms >= 250 || step++ % 2 === 0);
  }
  goal = null; queued = 0;
}
function flip(dir) {                                               // one swipe
  if (turnBusy) { queued = dir; return; }
  if (!arrived()) return;
  const here = Math.round(target);
  if (here === at('summary') || here === reader()) move(dir);
}

addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.closest && e.target.closest('input, textarea')) return;   // typing is typing
  if (sheetOpen) { if (e.key === 'Escape') closeSheet(); return; }
  if (e.key === ' ' && e.target.closest('button, a')) return;
  const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (dir) { e.preventDefault(); if (!(e.repeat && atReader())) move(dir); }
  if (e.key === 'Home') { e.preventDefault(); target = 0; wake(); }
  if (e.key === 'End') { e.preventDefault(); target = scenes.length - 1; wake(); }
});

/* ---- sound cues: paper as a leaf turns, a softer note as the cover opens or closes ---- */
let cueFlip = 0, cueOpen = 0;
function syncCues() { const p = poseAt(now); cueFlip = p.flip; cueOpen = p.open; }
function cues(p) {
  if ((cueFlip < .12 && p.flip >= .12) || (cueFlip > .88 && p.flip <= .88)) sound.flip();
  if ((cueOpen < .3 && p.open >= .3) || (cueOpen > .3 && p.open <= .3)) sound.cover();
  cueFlip = p.flip; cueOpen = p.open;
}

/* ---- the header: gone while the story moves on, back when it goes back, when it comes to rest, or when the pointer comes to the top ---- */
const head = document.getElementById('head');
let headFrom = 0, headAway = false, headPeek = false, headRest = 0, byTab = false;
/* every scroll says it, also one that only turns a chapter or that asks for more than there is */
function headGo(dir) {
  headAway = dir > 0; headPeek = false; clearTimeout(headRest);     // a mouse resting at the top does not hold it: it has to move there again
  const rest = (ms = 450) => { headRest = setTimeout(() => { if (now !== target || turnBusy || performance.now() - lastWheel < 430) return rest(80); headAway = false; syncHead(); }, ms); };   // the same pause as on the chapter pages, counted from the last bit of scrolling
  if (headAway) rest(); syncHead();
}
function syncHead() {
  if (target !== headFrom) { const dir = target - headFrom; headFrom = target; return headGo(dir); }
  if (target < .5) headAway = false;                                // the first screen always has it
  head.classList.toggle('at-foot', target > at('contact'));         // the form runs behind it there: it takes a background
  head.classList.toggle('at-summary', target === at('summary'));    // it sits a little lower there on a phone
  head.classList.toggle('is-away', headAway && !headPeek && !(byTab && head.contains(document.activeElement)));   // only the Tab key holds it; a click or a tap on the button must not
}
/* the capsule starts folded to a square, as on the chapter pages, and opens when asked */
const menuBtn = document.getElementById('menu-btn'), navBody = document.getElementById('nav-body');
function setMenu(open) {
  if (head.classList.contains('nav-open')) return;      // a computer always shows the links; phones have their own menu
  head.classList.toggle('is-collapsed', !open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? t('Close menu') : t('Open menu'));
  navBody.inert = !open;
}
menuBtn.addEventListener('click', () => setMenu(head.classList.contains('is-collapsed')));
document.querySelector('.menu-label').addEventListener('click', () => setMenu(true));
addEventListener('keydown', e => { if (e.key === 'Escape' && !head.classList.contains('is-collapsed') && head.contains(document.activeElement)) { setMenu(false); menuBtn.focus(); } });
addEventListener('keydown', e => { if (e.key === 'Tab') byTab = true; }, true); for (const t of ['pointerdown', 'wheel', 'touchmove']) addEventListener(t, () => { byTab = false; }, { passive: true, capture: true });
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || Math.abs(e.movementX) + Math.abs(e.movementY) < 3) return; const peek = e.clientY < 96; if (peek !== headPeek) { headPeek = peek; syncHead(); } }, { passive: true });
head.addEventListener('focusin', syncHead); head.addEventListener('focusout', () => setTimeout(syncHead));


/* ---- phones: the index is a bottom sheet over the chapter page. Half open, drag it up for full, drag down to close. ---- */
const csheet = document.getElementById('csheet'), cscrim = document.getElementById('cscrim'), tchips = document.getElementById('tchips'), clist = document.getElementById('clist'), csc = document.getElementById('csc'), psel = document.getElementById('psel');
let sheetOpen = false, flt = -1;
const themeOf = i => THEMES.findIndex(t => t[1].includes(i));
const pad2 = i => String(i + 1).padStart(2, '0');
function drawList() {
  // the first group has no header (as in the design); every row shows its reading time
  clist.innerHTML = THEMES.map((t, ti) => (flt === -1 || flt === ti) ? (ti ? `<li class="cgh"><b>${t[0]}</b></li>` : '') + t[1].map(i => `<li data-i="${i}" class="${i === chosen ? 'on' : ''}"><button class="crow" type="button" data-i="${i}"${i === chosen ? ' aria-current="true"' : ''}><span class="cno">${pad2(i)}</span><span class="ctt">${CHAPTERS[i].t}</span><span class="cmn">${CHAPTERS[i].m} min</span></button></li>`).join('') : '').join('');
}
function drawChips() {
  const cur = themeOf(chosen);
  tchips.innerHTML = `<button class="tchip${flt === -1 ? ' on' : ''}" type="button" data-f="-1">${t('All')}<small>${CHAPTERS.length}</small></button>` + THEMES.map((t, i) => `<button class="tchip${flt === i ? ' on' : ''}${cur === i ? ' cur' : ''}" type="button" data-f="${i}">${t[0]}<small>${t[1].length}</small></button>`).join('');
  tchips.querySelectorAll('.tchip').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('on')));
}
let byKey = false;
function openSheet(e) {
  if (sheetOpen) return;
  byKey = !!e && e.detail === 0 && e.pointerType !== 'touch' && e.pointerType !== 'mouse';
  sheetOpen = true; queued = 0; flt = -1; drawChips(); drawList(); tchips.scrollLeft = 0;
  csheet.classList.remove('full'); csheet.style.height = ''; csheet.classList.add('on'); cscrim.classList.add('on');
  setTimeout(() => {   // bring the chapter being read to the middle of the list
    const r = clist.querySelector('li.on');
    if (r) csc.scrollTop = Math.max(0, r.getBoundingClientRect().top - csc.getBoundingClientRect().top + csc.scrollTop - csc.clientHeight / 2 + 30);
    csheet.focus({ preventScroll: true });
  }, 80);
}
function closeSheet() {
  if (!sheetOpen) return;
  sheetOpen = false; csheet.classList.remove('on', 'full'); csheet.style.height = ''; cscrim.classList.remove('on');
  if (byKey) psel.focus({ preventScroll: true });
}
const cbar = document.getElementById('cbar');
let barTimer = 0;
csc.addEventListener('scroll', () => {
  const view = csc.clientHeight, all = csc.scrollHeight;
  if (!sheetOpen || all <= view) return;
  const track = view - 8, size = Math.max(36, track * view / all), at01 = Math.min(1, Math.max(0, csc.scrollTop / (all - view)));
  cbar.style.height = size + 'px';
  cbar.style.transform = `translateY(${csc.offsetTop + 4 + (track - size) * at01}px)`;
  cbar.classList.add('on'); clearTimeout(barTimer); barTimer = setTimeout(() => cbar.classList.remove('on'), 700);
}, { passive: true });
/* the menus are there already (js/home-menu.js) */
meet({ current: () => chosen, jump: jumpTo, ready: () => !!book || root.classList.contains('no-webgl'), hold: on => { sheetOpen = on; queued = 0; } });
initAnswers({ CHAPTERS, isPhone: () => portrait, onToggle: on => { sheetOpen = on; queued = 0; } });   // a short answer for each question
psel.addEventListener('click', openSheet);                          // two indexes on purpose: this button keeps its own sheet
/* from another screen: fade, cut to the chapter page, then leaf to the one asked for */
function openChapter(i) {
  if (atReader() && Math.abs(target - now) < .05) return pick(i);
  glide = false;
  stage.classList.add('is-fading', 'is-cut');
  setTimeout(() => {
    now = target = reader(); syncCues(); paintLayers(now); draw(poseAt(now)); wake();
    stage.classList.remove('is-cut'); setTimeout(() => { stage.classList.remove('is-fading'); pick(i); }, 320);
  }, 280);
}
cscrim.addEventListener('click', closeSheet);
document.getElementById('sclose').addEventListener('click', closeSheet);
tchips.addEventListener('click', e => { const b = e.target.closest('.tchip'); if (!b) return; flt = +b.dataset.f; drawChips(); drawList(); csc.scrollTo({ top: 0 }); const nb = tchips.querySelector('.tchip.on'); if (nb) nb.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); });
clist.addEventListener('click', e => { const b = e.target.closest('.crow'); if (!b) return; closeSheet(); setTimeout(() => pick(+b.dataset.i), 260); });   // the pages turn as the sheet goes down
csheet.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
let gy = null, gh0 = 0, gt = 0, gl = 0;
const grab = document.getElementById('sgrab');
grab.addEventListener('pointerdown', e => { if (e.target.closest('.x')) return; gy = e.clientY; gh0 = csheet.getBoundingClientRect().height; gt = e.timeStamp; gl = gy; csheet.classList.add('drag'); grab.setPointerCapture(e.pointerId); });
grab.addEventListener('pointermove', e => { if (gy === null) return; csheet.style.height = Math.max(90, Math.min(innerHeight - 16, gh0 - (e.clientY - gy))) + 'px'; gl = e.clientY; });
const gend = e => {
  if (gy === null) return;
  const vy = (gl - gy) / Math.max(1, e.timeStamp - gt), h = csheet.getBoundingClientRect().height;
  gy = null; csheet.classList.remove('drag'); csheet.style.height = '';
  if (h < innerHeight * .36 || vy > .9) closeSheet(); else if (h > innerHeight * .72 || vy < -.5) csheet.classList.add('full'); else csheet.classList.remove('full');
};
grab.addEventListener('pointerup', gend); grab.addEventListener('pointercancel', gend);

/* the first screen on a computer: the book leans a little towards the mouse, and the flowers behind it slide the other way */
const mouse = { x: 0, y: 0, tx: 0, ty: 0 }, flowers = document.querySelector('.hero-flowers');
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.tx = clamp((e.clientX - view.w * .7) / (view.w * .5), -1, 1); mouse.ty = clamp((e.clientY / view.h - .5) * 2, -1, 1); } }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { mouse.tx = mouse.ty = 0; });
function lean(p, dt) {
  const near = portrait || direct ? 0 : 1 - smooth(clamp(now / .8)), k = 1 - Math.exp(-dt / 190);
  mouse.x += (mouse.tx * near - mouse.x) * k; mouse.y += (mouse.ty * near - mouse.y) * k;
  if (Math.abs(mouse.x) + Math.abs(mouse.y) < .0005 && !near) return;
  p.ry += mouse.x * .15; p.rx += mouse.y * .085; p.x += mouse.x * 7; p.y -= mouse.y * 5;
  flowers.style.translate = `${(-mouse.x * 9).toFixed(2)}px ${(-mouse.y * 6).toFixed(2)}px`;
}

/* ---- the clock ---- */
let book = null, running = false, last = 0, born = 0, drawnAt = null;
function frame(t) {
  if (root.classList.contains('lang-lock')) { running = false; last = 0; return; }      // the language shelf covers everything: the whole computer is for its books (js/lang.js wakes the story again)
  syncHead();
  const dt = Math.min(100, t - (last || t)); last = t;
  if (now !== target && inCards(now) && inCards(target)) {   // among the cards: follow softly, ease to rest
    if (!reduced.matches) {                                        // a soft spring, about 0.4 s for a card: gentle off the mark, gentle to rest, never faster than one card's worth
      const w = .0105, aim = now + clamp(target - now, -1, 1), x = now - aim, k = (vel + w * x) * dt, fall = Math.exp(-w * dt);
      now = aim + (x + k) * fall; vel = (vel - w * k) * fall;
      if (Math.abs(now - target) < .002 && Math.abs(vel) < .00005) { now = target; vel = 0; }
    } else now = target;
  } else if (now !== target && !(glide && t < holdUntil)) {
    vel = 0;
    const dir = Math.sign(target - now), i = dir > 0 ? Math.floor(now + 1e-6) : Math.ceil(now - 1e-6) - 1;
    const change = CHANGES[scenes[i][0] + '>' + scenes[i + 1][0]], ms = change.ms * (glide && scenes[i][0] === 'back' ? .6 : portrait ? .7 : 1);
    const hurry = glide ? (dir > 0 ? 1 : 1.4) : change.calm || change.steady ? 1 : 1 + 1.6 * Math.max(0, Math.abs(target - now) - 1);        // stops behind: catch up
    const next = now + dir * dt * hurry / ms;
    const before = now, b = at('back');
    now = reduced.matches ? target : dir > 0 ? Math.min(next, target) : Math.max(next, target);
    if (glide && dir > 0 && before < b && now >= b && target > b && !reduced.matches) { now = b; holdUntil = t + 650; }
  }
  if (direct && now >= at('summary')) direct = false;
  else if (direct && now <= at('q1') && target <= at('q1')) { direct = false; now = target = 0; }      // turned back half way: shut again, on the first screen
  paintLayers(now);
  const p = poseAt(now);
  cues(p);
  // a closed book standing still breathes a little
  const still = !reduced.matches && p.open < .001 && now < at('contact') - .001;   // not while covered
  born ||= t; const rise = smooth(clamp((t - born) / 2400));          // from complete rest: the still picture that stood here before is in that pose
  if (still) { p.y += Math.sin(t / 1300) * 4 * rise; p.ry += Math.sin(t / 2100) * .014 * rise; }
  if (still) lean(p, dt);
  if (!direct) peek += ((peeking && now < .02 && !reduced.matches ? 1 : 0) - peek) * (1 - Math.exp(-dt / 210));      // after the click it opens on from there, it does not fall shut first
  if (peek > .002) {                                                 // ajar: the book turns to face the reader, so the pages show behind the cover
    const k = smooth(peek) * (1 - p.open); p.ry += (-.12 + mouse.x * .04 - p.ry) * k; p.open += .18 * k;
  }
  draw(p);
  if (now === target) { glide = false; syncHead(); }
  if (now !== target || still) requestAnimationFrame(frame); else { running = false; last = 0; }
}
/* a phone, on the author: the camera comes in close. The page above the name's foot is cut away with a clean edge,
   and the book gets a rim and a shadow so it stands off the background. */
const bookCanvas = document.getElementById('book'), cutEdge = document.getElementById('cut-edge');
let edged = '';
function nearness(p) {
  const b = at('back'), a = at('author');
  const close = !portrait ? 0 : now <= a ? smooth(clamp((now - b) / .4)) : clamp(1 - (now - a) / .15);
  const rim = !portrait ? 0 : now <= a ? clamp((now - b + .25) / .25) : clamp(1 - (now - a) / .3);
  p.close = close;
  const seen = !portrait || now <= a ? '' : (1 - clamp((now - a - .1) / .42)).toFixed(3);   // gone before the first review
  if (bookCanvas.style.opacity !== seen) bookCanvas.style.opacity = seen;
  let cut = 0;
  if (close) {                                                     // the name has moved 14 up; the book's edge stays
    const h = written.querySelector('h2'), r = h.getBoundingClientRect();
    cut = (r.bottom + 14 * r.height / h.offsetHeight) * close;
  }
  const key = rim.toFixed(2) + '/' + cut.toFixed(1);
  if (key === edged) return;
  edged = key;
  bookCanvas.style.filter = rim ? `drop-shadow(0 0 1px rgba(62,42,30,${(.6 * rim).toFixed(2)})) drop-shadow(0 7px 16px rgba(62,42,30,${(.3 * rim).toFixed(2)}))` : '';
  bookCanvas.style.clipPath = cut ? `inset(${cut.toFixed(1)}px 0 0 0)` : '';
  cutEdge.style.opacity = close.toFixed(2); cutEdge.style.top = cut.toFixed(1) + 'px';
}
function draw(p) { drawnAt = p; nearness(p); book.render(p, view); placeSpread(p); }
function redraw() { if (!running) draw(poseAt(now)); }
function wake() { if (book && !running) { running = true; requestAnimationFrame(frame); } }

let lastWidth = 0;
function layout() {
  const w = stage.clientWidth, h = stage.clientHeight;
  // a phone keyboard shrinks the window while someone is typing: that must not rearrange the page
  if (w === lastWidth && matchMedia('(pointer: coarse)').matches && document.activeElement?.matches('input, textarea')) return;
  lastWidth = w;
  const keep = direct ? 'summary' : scenes[Math.round(now)][0]; direct = false;
  portrait = w / h < .9;
  root.classList.toggle('is-portrait', portrait);
  scenes = portrait ? PORT : LAND;
  // the Figma frame is 1440 wide: that width is 100%. Only a short window makes it smaller.
  // reference screen is 1440x800 (what a laptop really shows): width or height decides, whichever is tighter
  const s = portrait ? Math.min(w / 430, h / 780) : Math.min(w / 1440, h / 800);
  fit = Math.min(1, h / (792 * s));                                 // the open spread is the tallest thing
  stage.style.setProperty('--s', s.toFixed(4));
  sheet.style.setProperty('--photo-top', Math.max(16, (66 - (h - 780 * s) / 2) / s).toFixed(1) + 'px');      // on a short phone the photo of the contact form starts under the header
  // the window's height in design pixels, and where the top of the screen falls inside the 900 px frame
  const H = h / s, off = 450 - H / 2;
  stage.style.setProperty('--H', H.toFixed(1)); stage.style.setProperty('--off', off.toFixed(1));
  // title and questions sit at their Figma positions inside the frame (nothing depends on the window height)
  questions.forEach((li, n) => { li.style.top = portrait ? '' : QTOP[n] + 'px'; });
  // leaves already hang where the design puts them: each one starts part-way through its fall
  document.querySelectorAll('.q-decor .leaf, .t-decor .leaf, .a-decor .leaf').forEach(l => {
    const D = +l.dataset.d || 44, y = +l.dataset.y, from = off - 130, span = H + 200;
    l.style.setProperty('--D', D + 's');
    l.style.setProperty('--t', (-D * clamp((y - from) / span, 0, .97)).toFixed(2) + 's');
  });
  view = { w, h, px: s };
  placeRead();
  const i = at(keep) >= 0 ? at(keep) : Math.max(0, at('contents'));
  now = target = i; syncCues();
  paintLayers(now);
}

/* the book in the language of the site: cover and spine (js/lang.js, pictures: languages/covers) */
let faced = 'en', facing = null;
function face(id, b = book) { if (id !== faced) { faced = id; facing = paintFace(id, b); } return facing; }
async function paintFace(id, b) {
  if (id === 'en') { b.face(); return wake(); }
  const { LANGS } = await import('../languages/langs.js'), l = LANGS.find(x => x.id === id); if (!l) return;
  const pic = new Image(); pic.src = new URL(`../languages/covers/${id}.webp`, import.meta.url).href;
  const title = l.title.replace('<br>', /zh|ja/.test(id) ? '' : ' ').toLocaleUpperCase(id); await Promise.all([pic.decode(), document.fonts.load('600 20px "EB Garamond"', title), l.rtl && document.fonts.load('700 20px Amiri', title)]).catch(() => {});
  if (faced === id && pic.naturalWidth) { b.face(pic, title, !/^(ar|ur|bn|zh|ja)$/.test(id)); wake(); }
}
createBook(canvas).then(async b => {
  let mine = lang; if (lang === 'en') try { mine = localStorage.getItem('wii-lang') || 'en'; } catch {}
  if (mine !== 'en') await Promise.race([face(mine, b), new Promise(r => setTimeout(r, lang === 'en' ? 2500 : 9000))]);     // it appears with the right cover at once (a language with its own pages shows its own picture of the book meanwhile)
  book = b;
  layout();
  addEventListener('resize', () => { layout(); wake(); redraw(); });
  stage.addEventListener('scroll', () => { stage.scrollTop = stage.scrollLeft = 0; });   // focusing a field must not nudge the screen
  document.querySelectorAll('[data-jump]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); if (a.dataset.jump === 'contents') show(0, true); jumpTo(a.dataset.jump); }));
  document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goTo(a.dataset.go); }));
  const cover = document.getElementById('open-book');
  cover.addEventListener('click', openBook);
  cover.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') peeking = true; }); cover.addEventListener('pointerleave', () => { peeking = false; });
  cover.addEventListener('focus', () => { if (cover.matches(':focus-visible')) peeking = true; }); cover.addEventListener('blur', () => { peeking = false; });
  // jump straight to a stop (for review and testing): story.show('contents') or story.show(2.5)
  window.story = {
    show(s) { direct = false; if (typeof s === 'string') s = at(s); now = target = clamp(s, 0, scenes.length - 1); syncHead(); syncCues(); paintLayers(now); draw(poseAt(now)); },
    get at() { return scenes[Math.round(now)][0]; },
    face,
    wake() { born = 0; last = 0; wake(); },                          // from rest, where the flying book has just landed
    snap() { draw(drawnAt || poseAt(now)); const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); return c; },   // a still picture of the book, for the page that turns (js/page-turn.js)
  };
  // a chapter page links back here: #author, #contact, #q1, #r1, or #chapter-4 for that chapter in the book
  const to = location.hash.slice(1), ch = /^chapter-(\d+)$/.exec(to);
  if (ch && CHAPTERS[ch[1]]) openChapter(+ch[1]); else if (at(to) > 0) window.story.show(to);
  wake(); bookIsThere();
  setTimeout(() => requestAnimationFrame(() => stage.classList.add('is-live')), 180);   // the 3D book is drawn: the picture that stood in for it goes
}).catch(err => { console.error(err); root.classList.add('no-webgl'); bookIsThere(); });
