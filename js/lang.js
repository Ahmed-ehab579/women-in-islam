/* The language of the site. A button in the header opens the bookshelf (languages/, laid over the page in a frame), a book is picked, and the site speaks that language.
   A finished language (FULL) has its own pages, made by read-build/translate.py: picking it opens the same page there. For the others only the menu, the first screen
   and the cover are translated, on the English pages, and the site says so (NOTE in languages/langs.js).
   Remembered in this browser only ('wii-lang'). */
const base = new URL('..', import.meta.url).href, KEY = 'wii-lang', root = document.documentElement;
const home = !document.body.dataset.chapter, head = document.getElementById('head');
const FULL = ['es', 'de', 'ru', 'it', 'fr'], PAGE = document.documentElement.lang || 'en';           // the language this page is written in
const saved = () => { try { return localStorage.getItem(KEY) || 'en'; } catch { return 'en'; } };
if (PAGE !== 'en') try { localStorage.getItem(KEY) || localStorage.setItem(KEY, PAGE); } catch {}      // came straight to a page of this language, from a search for example: it stays the language
let cur = PAGE, data = null;
import { tip } from './tips.js';
const words = () => data ||= import(base + 'languages/langs.js');

/* ---------- the button: beside the menu button, so it is one tap away on every page ---------- */
const btn = document.createElement('button');
btn.type = 'button'; btn.className = 'lang-btn'; btn.id = 'lang-btn'; btn.setAttribute('aria-haspopup', 'dialog');
btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h7M9 3v2m-4.5 9c2.5-1.3 4.8-4.4 5.5-9M5 9c.9 2.3 2.8 4.1 5 5.2M11 20l4-9 4 9m-6.8-2.5h5.6"/></svg><b style="font-weight:500">En</b><span>English</span>';
btn.setAttribute('aria-label', 'Choose your language (English)');
/* wide screens: in the capsule, between the search and the bookmark. Phones: at the foot of the menu, with the name of the language */
const slot = head.querySelector('.lang-slot'), slotM = document.querySelector('.lang-slot-m'), seat = () => { const to = root.classList.contains('is-portrait') ? slotM : slot; if (btn.parentNode !== to) to.append(btn); };
seat(); new MutationObserver(seat).observe(root, { attributes: true, attributeFilter: ['class'] });

/* ---------- the words ---------- */
const own = new Map();                                    // the English words, to come back to
/* only the words change: icons, counters and small lines inside the same button stay */
function put(el, words, l) {
  if (!el) return;
  const rich = el.matches('h1, h1 + p'), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let node = rich ? null : walk.nextNode();
  while (node && !node.data.trim()) node = walk.nextNode();
  if (!rich && !node) return;
  if (!own.has(el)) own.set(el, rich ? el.innerHTML : node.data);
  const text = l ? words : own.get(el); if (rich) el.innerHTML = text; else node.data = l && / $/.test(own.get(el)) ? text + ' ' : text;
  if (l) { el.lang = l.id; el.dir = l.rtl ? 'rtl' : 'ltr'; el.dataset.langOn = ''; } else { el.removeAttribute('lang'); el.removeAttribute('dir'); delete el.dataset.langOn; }
}
const FONTS = { ar: 'Amiri:wght@400;700', ur: 'Amiri:wght@400;700', bn: 'Noto+Serif+Bengali:wght@400;500', zh: 'Noto+Serif+SC:wght@400;500', ja: 'Noto+Serif+JP:wght@400;500' };
let note = document.querySelector('.lang-note');        // a finished language has its note in the page
const sign = name => { btn.querySelector('b').textContent = name.code[0] + name.code.slice(1).toLowerCase(); btn.querySelector('span').textContent = name.name; btn.lang = name.id; btn.setAttribute('aria-label', `${name.t[0]} (${name.name})`); };
async function apply(id) {
  const { LANGS, SITE, NOTE } = await words(), l = LANGS.find(x => x.id === id && x.id !== 'en'), t = l?.t, w = l && SITE[id];
  cur = l ? id : 'en'; const name = l || LANGS[0];
  sign(name);
  root.classList.toggle('lang-other', !!l);
  if (FONTS[cur] && !document.getElementById('font-' + cur)) { const f = document.createElement('link'); f.id = 'font-' + cur; f.rel = 'stylesheet'; f.href = `https://fonts.googleapis.com/css2?family=${FONTS[cur]}&display=swap`; document.head.append(f); }
  const say = (q, x) => put(typeof q === 'string' ? document.querySelector(q) : q, x, l), links = document.querySelectorAll('.links .lnk');
  if (links.length === 4) [w?.[0], t?.[1], t?.[2], t?.[3]].forEach((x, i) => say(links[i], x));
  say('.menu-label', w?.[5]);
  const p = q => `.pm-main .pm-link${q}`, first = document.querySelector(p('')); say(first, w?.[0]); say(p('[data-index]'), t?.[1]); say('.pm-foot [data-bookmarks] span', w?.[4]);
  [...document.querySelectorAll(p(''))].filter(b => b !== first).forEach(b => { const to = b.dataset.to || b.getAttribute('href')?.split('#')[1]; if (to === 'author') say(b, t?.[2]); if (to === 'contact') say(b, t?.[3]); });
  if (home) {
    const h = document.querySelector('.hero'), btns = h.querySelector('.btns');
    say(h.querySelector('h1'), t?.[4]); say(h.querySelector('h1 + p'), t?.[5]);
    say(btns.querySelector('.btn.line'), w?.[1]); say(btns.querySelector('.btn.fill[data-go="summary"]'), t?.[6]);
    say(btns.querySelector('.btn.fill:not([data-go])'), w?.[6]);                    // "Continue", for a returning reader (js/marks.js)
    btns.toggleAttribute('data-lang-on', !!l); btns.dir = l?.rtl ? 'rtl' : 'ltr';
    if (l && !note) { note = document.createElement('p'); note.className = 'lang-note'; btns.after(note); }
    if (note) { note.hidden = !l || FULL.includes(id); if (l) { note.lang = id; note.dir = l.rtl ? 'rtl' : 'ltr'; note.textContent = NOTE[id]; } }
    fit(); document.fonts.ready.then(fit); face();
  }
  root.classList.remove('lang-soon');
}
/* long words and long buttons get a little smaller instead of running out of their place */
function fit() {
  const h = document.querySelector('.hero h1'), btns = document.querySelector('.hero .btns'), port = root.classList.contains('is-portrait');
  for (const e of [h, btns]) e.style.removeProperty('--fit');
  const hero = h.parentElement; hero.classList.remove('lang-tight');
  if (cur === 'en') return;
  const r = document.createRange(); r.selectNodeContents(h); const k = r.getBoundingClientRect().width / (h.getBoundingClientRect().width / h.offsetWidth || 1), room = port ? 390 : 560;
  if (k > room) h.style.setProperty('--fit', (room / k).toFixed(3));
  if (port) { const b = [...btns.children].filter(x => x.offsetWidth), sum = b.reduce((a, x) => a + x.offsetWidth, 12 * (b.length - 1)); if (sum > 392) btns.style.setProperty('--fit', Math.max(.7, 392 / sum).toFixed(3)); }
  if (port && [note, hero.querySelector('.mk-stop')].some(e => e?.offsetWidth && e.getBoundingClientRect().bottom > innerHeight - 8)) hero.classList.add('lang-tight');
}
if (home) addEventListener('resize', () => setTimeout(fit, 60));
if (home && PAGE !== 'en') document.fonts.ready.then(fit);      // before the page is shown (js/transitions.js waits for the letters too)
/* the page gets its real size together with the 3D book: measure once more then */
if (home) { let n = 0; const wait = setInterval(() => { if (window.story || ++n > 80) { clearInterval(wait); requestAnimationFrame(fit); } }, 100); }
/* the 3D book wears the cover of the language (js/book.js) */
const face = () => { if (window.story) window.story.face?.(cur); };       // when the book is made later, it asks for the language itself

/* ---------- the shelf ---------- */
let view = null, state = '', wasInert = [], turn = 0;
const post = m => view?.contentWindow?.postMessage(m, location.origin);
const port = () => root.classList.contains('is-portrait'), atHero = () => home && window.story?.at === 'hero';
function make() {                                         // prepared before the click: when the phone's menu opens, or the pointer comes over the button
  if (view) return;
  const dialog = document.createElement('iframe');
  dialog.className = 'lang-view'; dialog.title = PAGE === 'en' ? 'Choose your language' : btn.getAttribute('aria-label'); dialog.tabIndex = -1; dialog.setAttribute('aria-hidden', true);
  dialog.src = `${base}languages/?n=${++turn}&lang=${cur}&full=en,${FULL}${home ? '&home=1' : ''}${atHero() && !port() ? '&hero=1' : ''}`; view = dialog; state = 'loading'; document.body.append(dialog);
}
let wanted = false, shown = false, slow = 0, ask = 0;
const ready = () => { if (state !== 'loading') return; state = 'ready'; if (wanted) start(); };
function show() {
  if (wanted) return;
  make(); wanted = true; btn.classList.add('is-busy'); clearTimeout(slow); slow = setTimeout(() => { if (wanted && state === 'loading') location.assign(base + 'languages/?lang=' + cur); }, port() ? 20000 : 9000);
  if (port()) { reveal(); post('wait'); }                 // a phone answers the tap at once: the page and its title first, the books as soon as they are there
  if (state === 'ready') start(); else ask = setInterval(() => { if (state !== 'loading') return clearInterval(ask); try { if (view.contentWindow.shelfReady) ready(); } catch {} }, 120);      // does not depend on the message alone
}
function reveal() {
  if (shown) return; shown = true;
  if (!history.state?.lang) history.pushState({ ...history.state, lang: 1 }, '');      // the phone's Back closes the shelf
  wasInert = [...document.body.children].filter(e => e !== view && !e.inert && !/SCRIPT|STYLE/.test(e.tagName)); wasInert.forEach(e => { e.inert = true; });
  root.classList.add('lang-lock'); view.removeAttribute('aria-hidden'); view.classList.add('on'); view.focus();
}
function start() {
  state = 'open'; clearTimeout(slow); btn.classList.remove('is-busy'); reveal();
  const how = atHero() && !port() ? 'open-hero' : 'open'; port() ? post(how) : setTimeout(() => post(how), 160);
}
function end() {
  if (!shown) return; shown = wanted = landing = false; state = ''; clearTimeout(slow); btn.classList.remove('is-busy'); const v = view; view = null;
  wasInert.forEach(e => { e.inert = false; }); root.classList.remove('lang-lock'); window.story?.wake?.(); v.classList.remove('on'); setTimeout(() => v.remove(), 400);
  if (history.state?.lang) history.back();
  (btn.closest('[inert]') ? document.getElementById('menu-btn') : btn).focus({ preventScroll: true });      // the menu may have folded meanwhile
  if (!home && picked) toast(); picked = false;
}
/* A new language was picked and its book has landed. The shelf stays on top, with the book in its place, until the page under it is completely ready:
   a language with its own pages is opened from here (the browser holds this picture until the new page is drawn, js/transitions.js), for the others the words and the cover change behind it. */
let landing = false, told = null;
async function land() {
  landing = true;
  // the page under the shelf already looks like the next one: its words come in now, around the landed book. The rest happens behind that still picture
  if (moveTo && window.langStaged) { view.classList.remove('on'); await new Promise(r => setTimeout(r, 300)); }
  const steps = (history.state?.lang ? 1 : 0) + (history.state?.pm || 0);      // the shelf, and the phone's menu under it: closed in one step, unseen (never during the flight: the browser stops drawing for a moment)
  if (steps) await new Promise(r => { addEventListener('popstate', () => setTimeout(r), { once: true }); setTimeout(r, 600); history.go(-steps); });
  if (moveTo) { const to = moveTo; moveTo = ''; setTimeout(window.langStaged ? () => location.reload() : end, 12000); return location.replace(to); }      // still here after 12 s: no connection, so back to the page
  await Promise.race([told, new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  if (steps > 1) await new Promise(r => setTimeout(r, 450));                       // the menu has slid away
  end();
}
/* While the book is in the air, the first screen of the next page is got ready: its header, its words, the picture of its book. When the book has landed they take the place
   of the old ones under the shelf (not earlier: it stops the browser for a moment), so they are there at once, however long the next page takes to load. That page then looks exactly the same */
const texts = {}, text = url => texts[url] ||= fetch(url).then(r => r.ok ? r.text() : '').catch(() => '');
async function stage(id, to) {
  if (!home || !window.story || !document.querySelector('.stage.is-live')) return;
  const [html, ui] = await Promise.race([Promise.all([text(to), id === 'en' ? '' : text(`${base}${id}/words.js`), words()]), new Promise(r => setTimeout(r, 900, []))]);
  if (!html || !shown) return;
  const page = new DOMParser().parseFromString(html, 'text/html'), hero = page.querySelector('.hero'), top = page.getElementById('head'), old = document.querySelector('.hero');
  if (!hero || !top) return;
  const pic = new Image(); pic.alt = ''; pic.src = stillOf(id);
  for (const e of [top, hero]) e.querySelectorAll('[src], [srcset]').forEach(x => { for (const a of ['src', 'srcset']) if (x.hasAttribute(a)) x.setAttribute(a, new URL(x.getAttribute(a), to).href); });
  let ok = false; await Promise.race([Promise.all([pic, ...[...top.querySelectorAll('img')].map(i => { const n = new Image(); n.src = i.src; return n; })].map(i => i.decode())).then(() => { ok = true; }, () => {}), new Promise(r => setTimeout(r, 500))]);
  if (!ok || !shown) return;
  // a returning reader has "Continue" and the place where the reading stopped (js/marks.js)
  const go = old.querySelector('.btns .btn.fill:not([data-go]):not([hidden])'), line = old.querySelector('.mk-stop:not([hidden])');
  if (go) {
    const W = ui ? JSON.parse(ui.slice(ui.indexOf('{', ui.indexOf('window.WII')), ui.lastIndexOf('}') + 1)) : {}, say = x => W.ui?.[x] ?? x, { store } = await import('./marks.js'), { ENGLISH } = await import('./chapters.js'), p = store.place();
    const start = hero.querySelector('.btn.fill'), g = go.cloneNode(true); g.removeAttribute('lang'); g.lastChild.data = say('Continue'); start.before(g); start.hidden = true;
    if (line && p) { const l = line.cloneNode(true); l.innerHTML = say(p.s ? 'Start from “<b>{name}</b>”, section {n}' : 'Start from “<b>{name}</b>”').replace('{name}', W.chapters?.[p.c - 1]?.t ?? ENGLISH[p.c - 1].t).replace('{n}', p.s); start.parentNode.after(l); }
  }
  // the letters of the new language, asked for during the flight: the buttons are measured with them (fit)
  const letters = hero.querySelector('.btns').textContent + (hero.querySelector('.lang-note')?.textContent || '');
  await Promise.race([Promise.all(['500 19px "EB Garamond"', '400 14px Manrope'].map(f => document.fonts.load(f, letters))).catch(() => {}), new Promise(r => setTimeout(r, 600))]);
  return async () => {
  // only these two parts change: a new class or language on the whole page would make the browser work it all out again
  window.story.show(0); for (const c of ['deep', 'lang-other', 'lang-soon']) if (root.classList.contains(c)) root.classList.remove(c); old.lang = head.lang = id;
  old.innerHTML = hero.innerHTML; head.className = top.className; head.innerHTML = top.innerHTML;
  document.querySelector('.still').replaceChildren(pic); document.querySelector('.stage').classList.remove('is-live'); document.querySelector('.hero-flowers').style.translate = '';
  note = old.querySelector('.lang-note'); cur = id; fit(); document.getElementById('pmenu').classList.add('lang-staged'); window.langStaged = true;
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));      // drawn once, under the shelf
  };
}
/* the shelf calls these: when a book is picked, and when it has landed */
let prepared = null;
window.langStage = id => { prepared = (FULL.includes(id) || id === 'en') && id !== PAGE ? stage(id, pageIn(id)).catch(() => {}) : null; };
window.langSwap = async () => { const swap = await prepared; if (swap && shown) await swap(); };
let picked = false, moveTo = '';
/* the same page in another language. A chapter that is not there yet: the homepage */
const pageIn = id => { const link = document.querySelector(`link[rel="alternate"][hreflang="${id}"]`); return base + (id === 'en' ? '' : id + '/') + (home || !link ? '' : 'read/' + location.pathname.split('/').pop()); };
/* the page of a language that is likely to be picked is fetched before it is asked for: its words and the picture of its book */
const ahead = new Set(), stillOf = id => `${base}${id === 'en' ? 'assets/book' : id + '/img'}/still-${port() ? 'port' : 'land'}.webp`;
function fetchAhead(id) {
  if (!FULL.includes(id) && id !== 'en' || id === PAGE || ahead.has(id)) return; ahead.add(id);
  text(pageIn(id)); if (id !== 'en') text(`${base}${id}/words.js`);
  if (home) new Image().src = stillOf(id);
}
addEventListener('message', async e => {
  // the shelf is known by its number, not by e.source: Safari gives another e.source for a message sent after a promise, and the books never came
  if (!view || e.origin !== location.origin || !e.data?.shelf || e.data.n && +e.data.n !== turn) return;
  const m = e.data.shelf;
  if (m === 'hello') { if (shown && state === 'loading') post('wait'); }
  else if (m === 'ready') ready();
  else if (m === 'done') picked ? land() : end();
  else if (m.near) fetchAhead(m.near);
  else if (m.choose && m.choose !== cur) {
    picked = true; try { localStorage.setItem(KEY, m.choose); } catch {}
    const to = FULL.includes(m.choose) ? m.choose : 'en';
    if (to !== PAGE) { moveTo = pageIn(to); fetchAhead(m.choose); return; }      // nothing else to do here: this page is left as soon as the book lands
    if (home) window.story?.show(0);                       // behind the shelf: the first screen, in the new language
    // painting the new cover is heavy, so it waits until the flight is over (land waits for it)
    told = new Promise(r => setTimeout(r, home && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 1250 : 0)).then(() => PAGE === 'en' ? apply(m.choose) : 0).then(() => home && window.story?.face?.(m.choose));
  }
});
addEventListener('popstate', () => { if (shown && !landing && !history.state?.lang) state === 'open' ? post('close') : end(); });
if (history.state?.lang) history.replaceState(null, '');
btn.addEventListener('click', show);
btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') make(); }); btn.addEventListener('pointerdown', make);
document.querySelector('.head-nav')?.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !port()) make(); });      // a computer: when the pointer reaches the menu, so the shelf is ready before it gets to the button
document.getElementById('pburger')?.addEventListener('click', () => setTimeout(() => { if (port()) make(); }, 500));      // after the menu has slid in, so it stays smooth

/* on a chapter page the words of the book stay English, so the new language says it once */
let note2;
async function toast() {
  const { NOTE, LANGS } = await words(); note2?.remove(); if (cur === 'en') return;
  const n = note2 = document.createElement('p'); n.className = 'lang-toast off'; n.lang = cur; n.dir = LANGS.find(l => l.id === cur).rtl ? 'rtl' : 'ltr'; n.setAttribute('role', 'status'); document.body.append(n);
  requestAnimationFrame(() => { n.textContent = NOTE[cur]; n.classList.remove('off'); }); setTimeout(() => { n.classList.add('off'); setTimeout(() => n.remove(), 400); }, 6000);
}
if (PAGE !== 'en') words().then(({ LANGS }) => sign(LANGS.find(l => l.id === PAGE)));
else if (saved() !== 'en') apply(saved()); else root.classList.remove('lang-soon');
/* a first visit with a browser in one of the finished languages: a tip on the language button (the menu button on a phone) offers it, in that language */
if (PAGE === 'en') {
  const OFFER = { es: 'Leer el libro en español', de: 'Das Buch auf Deutsch lesen', ru: 'Читать книгу на русском', it: 'Leggi il libro in italiano', fr: 'Lire le livre en français' }, test = new URLSearchParams(location.search).get('tips');
  const mine = test !== null ? (OFFER[test] ? test : 'es') : (navigator.languages || [navigator.language]).map(l => l.slice(0, 2).toLowerCase()).find(l => l === 'en' || OFFER[l]);
  let chosen = null; try { chosen = localStorage.getItem(KEY); } catch {}
  if (OFFER[mine] && (!chosen || test !== null)) {
    const offer = tip({ id: 'language', text: OFFER[mine], lang: mine, spots: [btn, document.getElementById('pburger')].filter(Boolean), band: [0, .3], fixed: true, below: true, soon: 2600, life: 20000,
      busy: () => shown || head.classList.contains('has-index') || root.classList.contains('menu-open') || !!document.querySelector('.pmenu.open, .is-open'), act: () => { try { localStorage.setItem(KEY, mine); } catch {} location.assign(pageIn(mine)); } });
    btn.addEventListener('click', offer.stop);
  }
}
/* another tab, or a page kept by the browser's Back, may have changed it */
addEventListener('pageshow', e => { if (e.persisted && PAGE === 'en' && saved() !== cur) FULL.includes(saved()) ? location.replace(pageIn(saved())) : apply(saved()); });
