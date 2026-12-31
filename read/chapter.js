// Chapter page: sections that open and close, progress, side menu / round button on the phone, the header, the last part with the footer, and the small reference window.
// Without this file every section is open and references are ordinary links.
import { CHAPTERS } from '../js/chapters.js';
import { THEMES } from '../js/themes.js';
import { initPhoneMenu } from '../js/phone-menu.js';
import { initDeskIndex } from '../js/desk-index.js';
import { initMarks, store, toggle } from '../js/marks.js';
import { initSearch } from '../js/search.js';
import { t } from '../js/words.js';
import { tip } from '../js/tips.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const toc = $('#toc'), btn = $('#toc-btn'), list = $('#toc-card'), pop = $('#pop');
const sections = $$('article > section'), titles = sections.map(s => s.querySelector('.acc b').textContent), body = s => s.querySelector('.body');

/* open and close */
const isOpen = s => !body(s).hasAttribute('hidden');
function set(s, v) {
  // until-found: the browser's own "find in page" can still find words in a closed section
  v ? body(s).removeAttribute('hidden') : body(s).setAttribute('hidden', 'until-found');
  s.querySelector('.acc').setAttribute('aria-expanded', v);
  closeRef(); ask();
}
const byId = id => { const k = /^at-(\d+)$/.exec(id); return k ? $(`[data-b="${k[1]}"]`) : document.getElementById(id); };   // at-12 = block 12, the place where the reader stopped
const sectionOf = id => { const t = id && byId(id); return t && t.closest('article > section'); };
function goTo(id) {
  const t = byId(id), s = sectionOf(id); if (!t) return; if (s) set(s, true); if (t.closest('#refs')) $('#refs').open = true;
  if (t.dataset.b) return arrive(t, 'smooth');
  t.scrollIntoView(); history.replaceState(null, '', '#' + id);
  const f = t.matches('section') ? t.querySelector('.acc') : t; f.focus({ preventScroll: true });
}
sections.forEach(s => { s.querySelector('.acc').onclick = () => set(s, !isOpen(s)); body(s).addEventListener('beforematch', () => set(s, true)); });

const pn = $('#pn'), halves = $$('.pn a'), page = $('#page'), foot = $('#foot'), head = $('#head'), calm = matchMedia('(prefers-reduced-motion: reduce)');
if (!calm.matches) halves.forEach(a => a.classList.add('wait'));

/* progress: each section is an equal part, so opening one does not move the line backwards */
let queued = false;
function ask() { if (!queued) { queued = true; requestAnimationFrame(update); } }
function update() {
  queued = false;
  const line = innerHeight * .35, end = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  const cur = end ? sections.length - 1 : sections.findLastIndex(s => s.getBoundingClientRect().top <= line); let p = end ? 1 : 0;
  if (cur >= 0 && !end) {
    const s = sections[cur], r = s.getBoundingClientRect(), rest = cur === sections.length - 1 ? innerHeight * .9 - line : 0;
    p = (cur + (isOpen(s) ? Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height - rest))) : 0)) / sections.length;
  }
  const ring = $('#prog'); ring.style.strokeDashoffset = 1 - p; ring.style.opacity = p > .004 ? 1 : 0; $('#side-prog').style.transform = `scaleX(${p})`; $('#side-of').textContent = cur < 0 ? t('{n} sections', { n: sections.length }) : t('Section {n} of {all}', { n: cur + 1, all: sections.length });
  // the round button: from the end of the banner until the next chapter comes up, so it never covers that arrow
  const show = $('.banner').getBoundingClientRect().bottom < innerHeight * .5 && pn.getBoundingClientRect().top > innerHeight - 40;
  if (show !== toc.classList.contains('on')) { toc.classList.toggle('on', show); toc.inert = !show; if (!show) openList(false); }
  $$('.side a, #toc-card a').forEach(a => { const k = +a.hash.slice(2) - 1, on = k === cur; a.classList.toggle('read', k < cur); a.classList.toggle('now', on); on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'); });
  const now = cur < 0 ? t('Sections') : t('Sections. You are in {n} of {all}: {name}', { n: cur + 1, all: sections.length, name: titles[cur] }); if ($('#toc-now').textContent !== now) $('#toc-now').textContent = now;
  // the name beside the button: from the moment a section starts until its beginning has gone off the top
  const at = cur < 0 || end ? 1e9 : sections[cur].getBoundingClientRect().top; nameTag(show && at > -innerHeight * .3 && at < 1e9 ? titles[cur] : '');
  ending(); remember(cur);
}
const tag = $('#toc-tag'); let tagNow = '', tagWait = 0;
function nameTag(t) {
  if (t === tagNow) return; tagNow = t; clearTimeout(tagWait); const was = tag.classList.contains('on'); tag.classList.remove('on');
  if (t) tagWait = setTimeout(() => { tag.textContent = t; tag.classList.add('on'); }, was ? 200 : 0);   // the old name leaves before the new one comes
}
tag.onclick = () => openList(true);
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { closeRef(); ask(); });

function openList(v) { toc.classList.toggle('open', v); list.inert = !v; btn.setAttribute('aria-expanded', v); }
btn.onclick = () => openList(!toc.classList.contains('open'));
list.querySelectorAll('li').forEach((li, i, all) => li.style.setProperty('--n', all.length - 1 - i));   // the line nearest the thumb comes first
addEventListener('pointerdown', e => { if (!e.target.closest('#toc')) openList(false); });

/* reference window: a small frame beside the number */
let from = null;
function closeRef(back) { if (!from) return; pop.hidden = true; from.classList.remove('on'); if (back) from.focus({ preventScroll: true }); from = null; }
function openRef(a) {
  const same = from === a; closeRef(); if (same) return;
  from = a; a.classList.add('on'); $('#pop-t').textContent = t('Reference {n}', { n: a.textContent }); $('#pop-b').innerHTML = $(a.hash + ' .nt').innerHTML;
  pop.hidden = false; $('#pop-b').scrollTop = 0;
  const r = a.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, mid = r.left + r.width / 2, W = document.documentElement.clientWidth;
  const left = Math.min(W - w - 16, Math.max(16, mid - w / 2)), up = r.bottom + 14 + h > innerHeight && r.top - h - 14 > 90;
  pop.classList.toggle('up', up); pop.style.left = left + scrollX + 'px'; pop.style.top = scrollY + (up ? r.top - h - 14 : r.bottom + 14) + 'px';
  pop.style.setProperty('--tip', Math.min(w - 20, Math.max(20, mid - left)) + 'px'); pop.focus({ preventScroll: true });
}
$('#pop-x').onclick = () => closeRef(true);

document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (a && a.classList.contains('fn')) { e.preventDefault(); openRef(a); }
  else { if (a && a.hash.length > 1) { e.preventDefault(); goTo(a.hash.slice(1)); } if (from && !e.target.closest('#pop')) closeRef(); }
  if (!e.target.closest('#toc') || a) openList(false);
});
addEventListener('keydown', e => { if (e.key !== 'Escape') return; closeRef(true); if (toc.classList.contains('open')) { openList(false); btn.focus(); } });
addEventListener('beforeprint', () => sections.forEach(s => set(s, true)));

addEventListener('hashchange', () => { const i = location.hash.slice(1); if (byId(i)) goTo(i); });

/* where the reader stopped: the first lines near the eye in an open section. Written down when the scrolling pauses, and when the page is left.
   At the end of the chapter (with its last section open) the next chapter becomes the place. Never from the hidden frame that js/page-turn.js uses */
const blocks = $$('article [data-b]'), top_ = self === top; let moved = false, spot = 0, keep = 0;
if (top_) for (const t of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(t, () => { moved = true; }, { passive: true });
function remember(cur) { if (moved && cur >= 0) { spot = 1; clearTimeout(keep); keep = setTimeout(note, 400); } }
function note() {
  if (!spot) return; spot = 0; clearTimeout(keep);
  const line = innerHeight * .35, cur = sections.findLastIndex(s => s.getBoundingClientRect().top <= line), c = document.body.dataset.chapter * 1; if (cur < 0) return;
  if (isOpen(sections.at(-1)) && pn.getBoundingClientRect().top < innerHeight * .75) return store.setPlace(c < CHAPTERS.length ? { c: c + 1, s: 0 } : null);
  if (!isOpen(sections[cur])) return;                                   // only passing by a closed title
  const b = blocks.find(b => sections[cur].contains(b) && b.getBoundingClientRect().bottom > line); store.setPlace({ c, s: cur + 1, ...(b ? { b: +b.dataset.b } : {}) });
}
addEventListener('pagehide', note);
/* coming to a place. The window is moved, not the element: this page may be in a frame beside another one */
function arrive(t, behavior) {
  const at = t.dataset.b, gap = at ? innerHeight * .25 : parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  scrollTo({ top: t.getBoundingClientRect().top + scrollY - gap, behavior });
  if (at && top_) { t.classList.add('mk-here'); t.addEventListener('animationend', () => t.classList.remove('mk-here'), { once: true }); history.replaceState(history.state, '', location.pathname + location.search); }
}

/* the end of the page. Each half of the previous / next part comes in when it is well on the screen, and goes out when it leaves at the bottom.
   Then the page lifts like a sheet: its lower corners get round and the footer shows under it (as paintEnd in js/main.js) */
function ending() {
  const vh = innerHeight, small = document.documentElement.classList.contains('is-portrait'), w = document.documentElement.clientWidth;
  if (!calm.matches) halves.forEach(a => { const t = a.getBoundingClientRect().top / vh; if (t < .84) a.classList.remove('wait'); else if (t > .97) a.classList.add('wait'); });
  const fs = small ? Math.min(1.2, w / 393) : Math.min(1.15, (w - 96) / 1300), under = foot.offsetHeight - (small ? 56 : 110) * fs, lift = Math.min(1, Math.max(0, (vh - page.getBoundingClientRect().bottom) / Math.min(vh, under || 1)));
  foot.style.setProperty('--fs', fs.toFixed(4)); foot.style.setProperty('--drift', calm.matches ? '0px' : (70 * fs * (1 - lift)).toFixed(1) + 'px');
  page.style.setProperty('--round', ((small ? 56 : 110) * fs * Math.min(1, lift * 3)).toFixed(1) + 'px');
  if (lift > .15) foot.classList.add('is-in'); else if (lift < .05) foot.classList.remove('is-in');
}
$$('[data-social]').forEach(a => a.addEventListener('click', e => e.preventDefault()));   // no accounts given yet

/* header: away while reading down, back on the way up, and back when the reader stops. 8px of movement decides, so a resting thumb changes nothing */
let lastY = scrollY, still = 0;
let byTab = false;                                                     // only someone moving with the Tab key keeps it there. The browser's own :focus-visible also counts a tapped menu button, and held the header for good
addEventListener('keydown', e => { if (e.key === 'Tab') byTab = true; }, true); for (const t of ['pointerdown', 'wheel', 'touchmove']) addEventListener(t, () => { byTab = false; }, { passive: true, capture: true });
function away(v) {
  if (v && ((byTab && head.contains(document.activeElement)) || head.classList.contains('has-index'))) v = false;
  head.classList.toggle('away', v); document.documentElement.classList.toggle('head-on', !v && head.classList.contains('solid'));
}
function header() {
  const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
  head.classList.toggle('solid', y > 12);
  if (y < 60) { away(false); lastY = y; } else if (Math.abs(y - lastY) > 8) { away(y > lastY); lastY = y; }
  clearTimeout(still); still = setTimeout(() => { away(false); lastY = scrollY; }, 450);
}
addEventListener('scroll', header, { passive: true }); head.addEventListener('focusin', () => { if (byTab) away(false); }); header();

$$('.pn a').forEach(a => a.addEventListener('touchstart', () => {}, { passive: true })); // lets iPhones show the pressed look
/* near the end of the chapter the next one is made ready, so its page turns at once */
if (self === top) { const near = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; near.disconnect(); const a = $('.pn .nx'); if (a) (window.requestIdleCallback || setTimeout)(() => window.warmUp?.(a.href)); }, { rootMargin: '0px 0px 60% 0px' }); near.observe(pn); }

/* header: folds to a square like on the homepage. Every chapter page starts with it closed */
const menuBtn = $('#menu-btn');
function setMenu(open) {
  if (head.classList.contains('nav-open')) return;      // as on the homepage: the links are always shown
  head.classList.toggle('is-collapsed', !open); menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? t('Close menu') : t('Open menu')); $('#nav-body').inert = !open;
}
setMenu(false); menuBtn.onclick = () => setMenu(head.classList.contains('is-collapsed')); $('.menu-label').onclick = () => setMenu(true);
const fitPanel = () => document.body.style.setProperty('--s', Math.min(1, (document.documentElement.clientWidth - 96) / 1300, innerHeight / 724)); fitPanel(); addEventListener('resize', fitPanel);
const HERE = document.body.dataset.chapter - 1;
const openChapter = i => i === HERE ? scrollTo({ top: 0 }) : (window.openWith || (u => location.assign(u)))(CHAPTERS[i].p), menus = { CHAPTERS, THEMES, current: () => HERE, openChapter };
const phoneMenu = initPhoneMenu({ ...menus, jump: to => (window.openWith || (u => location.assign(u)))('../index.html#' + to), onToggle: on => { document.documentElement.classList.toggle('menu-open', on); $('main').inert = foot.inert = on; closeRef(); } });
$('#pm-here').onclick = () => $('.pm-list .on').scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
const deskIndex = initDeskIndex({ ...menus, onToggle: closeRef });

/* bookmarks: a ribbon on every section title (js/marks.js keeps the list) */
initMarks({ CHAPTERS, here: HERE + 1, goHere: id => id ? goTo(id) : scrollTo({ top: 0 }), phone: phoneMenu, closeIndex: deskIndex?.close, onToggle: closeRef });
initSearch({ CHAPTERS, phone: phoneMenu, here: HERE + 1, goHere: id => id ? goTo(id) : scrollTo({ top: 0 }), onToggle: closeRef });
const ribbons = sections.map((s, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'mark'; b.setAttribute('aria-label', t('Bookmark this section: {name}', { name: titles[i] }));
  b.innerHTML = '<svg viewBox="0 0 20 44" aria-hidden="true"><path d="M.7 0h18.6v32l-9.3-7.500-9.300 7.500z"/></svg>'; b.onclick = () => toggle(HERE + 1, i + 1);
  s.querySelector('h2').append(b); s.querySelector('.acc b').id = `t${i + 1}`; s.setAttribute('aria-labelledby', `t${i + 1}`); return b;
});
store.on(() => sections.forEach((s, i) => { const on = store.has(HERE + 1, i + 1); ribbons[i].setAttribute('aria-pressed', on); $$(`.side a[href="#s${i + 1}"], #toc-card a[href="#s${i + 1}"]`).forEach(a => a.classList.toggle('saved', on)); }));

/* teaching tips (js/tips.js): the ribbon and the small numbers are signs without words, and so is the round button of a phone */
{
  const busy = () => !!from || toc.classList.contains('open') || head.classList.contains('has-index') || document.documentElement.classList.contains('menu-open') || !!document.querySelector('.is-open'), used = [];
  // at the first title only when it stands high enough: "In short" above it has been read by then
  const ribbonTip = tip({ id: 'ribbon', text: t('Press the ribbon to save this section.'), spots: ribbons, band: [[.16, .5], [.2, .8]], within: r => r.closest('h2'), used: () => store.list().length > 0, busy });
  ribbons.forEach(r => r.addEventListener('click', ribbonTip.stop));
  const numbers = $$('article .fn'), numberTip = tip({ id: 'source', text: t('Press the number to see the source.'), spots: numbers, band: [.25, .75], within: a => a.closest('[data-b]'),
    below: a => a.parentElement.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom < 30, busy });
  numbers.forEach(a => a.addEventListener('click', numberTip.stop));
  const listTip = tip({ id: 'sections', text: t('All the sections of this chapter are here.'), spots: [btn], band: [.3, 1], fixed: true, ready: () => toc.classList.contains('on') && scrollY > innerHeight * 1.5, busy });
  btn.addEventListener('click', listTip.stop);
}

/* start: the first section open, plus the one named in the address */
const id = location.hash.slice(1), named = sectionOf(id);
sections.forEach((s, i) => set(s, !i || s === named)); if (named) document.fonts.ready.then(() => arrive(byId(id), 'instant'));
update();
