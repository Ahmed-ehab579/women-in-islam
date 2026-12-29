/* Bookmarks. Two things are remembered, in this browser only: the place where the reader stopped, and the sections they saved.
   Both are kept as numbers (chapter, section, block), never as words, so they also fit the same book in another language.
   The pieces: the ribbon on every section title (chapter pages), the "My bookmarks" panel (desktop header, phone menu), and "Continue" on the homepage. */
import { SECTIONS } from './sections.js';
import { t as tr, site, here as ours } from './words.js';
const KEY = 'wii-marks', PLACE = 'wii-place';
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };   // false: this browser does not let sites keep anything
const real = (c, s) => Number.isInteger(c) && Number.isInteger(s) && !!SECTIONS[c - 1]?.[s - 1];
const listeners = [], tell = () => listeners.forEach(f => f());
addEventListener('storage', e => { if (!e.key || e.key === KEY || e.key === PLACE) tell(); });   // saved in another tab
addEventListener('pageshow', e => { if (e.persisted) tell(); });

export const store = {
  list() { const v = read(KEY); return (Array.isArray(v) ? v : []).filter(m => m && real(m.c, m.s)).sort((a, b) => a.c - b.c || a.s - b.s); },   // in the order of the book
  has: (c, s) => store.list().some(m => m.c === c && m.s === s),
  set(c, s, on) { const ok = write(KEY, [...store.list().filter(m => m.c !== c || m.s !== s), ...(on ? [{ c, s }] : [])]); tell(); return ok; },
  place() { const p = read(PLACE); return p && (p.s === 0 ? !!SECTIONS[p.c - 1] : real(p.c, p.s)) ? p : null; },   // s 0 = the start of a chapter
  setPlace(p) { write(PLACE, p); tell(); },
  on(f) { listeners.push(f); f(); },
};

export const RIBBON = '<svg class="rb" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>';
const NONE = '<svg viewBox="0 0 50 50" aria-hidden="true"><path d="M2 2l46 46M16 4.500h20a5 5 0 0 1 5 5v21M9 14v34l16-11 16 11v-7"/></svg>', GO = '<svg class="go" viewBox="0 0 20 16" aria-hidden="true"><path d="M1.500 8h17M11.500 1l7 7-7 7"/></svg>';

/* ---- a short message at the foot of the screen ---- */
let box = null, timer = 0;
function toast(text, name, act, link) {
  if (!box) { box = document.createElement('div'); box.className = 'mk-toast'; box.innerHTML = '<p role="status"></p><button type="button"></button>'; document.body.append(box); box.onpointerenter = () => clearTimeout(timer); box.onpointerleave = later; }
  const p = box.firstChild, b = box.lastChild; p.textContent = text;
  if (link) { const a = document.createElement('button'); a.type = 'button'; a.textContent = link.name; a.onclick = () => { hide(); link.go(); }; p.append(' ', a); }
  b.hidden = !name; b.textContent = name || ''; b.onclick = () => { hide(); act(); };
  box.classList.add('on'); box.inert = false; later();
}
const hide = () => { if (box) { box.classList.remove('on'); box.inert = true; } }, later = () => { clearTimeout(timer); timer = setTimeout(hide, 6000); };
let openPanel = () => {};
export function toggle(c, s, inPanel) {
  const on = !store.has(c, s);
  if (!store.set(c, s, on)) return toast(tr('This browser does not let the site keep bookmarks.'));
  const undo = () => store.set(c, s, !on);
  on ? toast(tr('Saved to'), tr('Undo'), undo, inPanel ? null : { name: tr('My bookmarks'), go: () => openPanel() }) : toast(tr('Bookmark removed'), tr('Undo'), undo);
}

/* ---- the panel. The same list is drawn in the desktop panel and in the phone menu ---- */
const placeOf = (CHAPTERS, p) => `${ours}read/${CHAPTERS[p.c - 1].p}${p.b ? '#at-' + p.b : p.s ? '#s' + p.s : ''}`, where = p => p.s ? tr('Section {n} of {all}', { n: p.s, all: SECTIONS[p.c - 1].length }) : tr('From the start');
export function initMarks({ CHAPTERS, here = 0, goHere, phone, onToggle, closeIndex }) {
  const pad = n => String(n).padStart(2, '0'), url = (c, hash) => `${ours}read/${CHAPTERS[c - 1].p}${hash}`;
  const placeUrl = p => placeOf(CHAPTERS, p), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const bodies = [...document.querySelectorAll('[data-marks]')], btn = document.getElementById('marks-btn'), root = document.getElementById('dmarks'), head = document.getElementById('head');
  bodies.forEach(b => b.insertAdjacentHTML('afterend', `<p class="mk-note"><b aria-hidden="true">*</b>${tr('Kept in this browser only, on this device.')}</p>`));      // always at the foot, the list moves above it (Figma 1009:6906)
  function draw() {
    const all = store.list(), p = store.place();
    btn?.classList.toggle('has', all.length > 0);
    btn?.setAttribute('aria-label', all.length ? tr('My bookmarks, {n} saved', { n: all.length }) : tr('My bookmarks'));
    document.querySelectorAll('[data-mark-count]').forEach(n => { n.textContent = all.length || ''; n.hidden = !all.length; });
    const go = p ? `<h3>${tr('Continue reading')}</h3><a class="mk-go" href="${placeUrl(p)}"><img src="${site}read/art/${p.c}-small.webp" alt="" decoding="sync"><span><b>${CHAPTERS[p.c - 1].t}</b><small>${where(p)}</small></span>${all.length ? '' : GO}</a>` : '';
    let last = 0;
    const rows = all.map(({ c, s }) => { const t = SECTIONS[c - 1][s - 1], first = c !== last; last = c; return `${first ? `${s && c !== all[0].c ? '</ul>' : ''}<h4><span>${pad(c)}</span>${CHAPTERS[c - 1].t}</h4><ul>` : ''}<li><a href="${url(c, '#s' + s)}">${t}</a><button type="button" class="on" data-off="${c}-${s}" aria-label="${tr('Remove the bookmark: {name}', { name: t })}">${RIBBON}</button></li>`; }).join('') + (all.length ? '</ul>' : '');
    const html = `<h3>${tr('Saved sections')}</h3>` + (rows || `<p class="mk-none">${NONE}${tr('Nothing saved yet. In a chapter, press the ribbon beside a section’s title to keep it here.')}</p>`);
    bodies.forEach(b => {
      // two parts, each drawn again only when it has changed: the picture of the chapter is not touched when a bookmark goes
      if (!b.firstChild) b.append(document.createElement('div'), document.createElement('div'));
      const [top, low] = b.children; if (b.go !== go) { b.go = go; top.innerHTML = go; }
      if (b.low === html) return; b.low = html;
      const put = () => { const f = low.contains(document.activeElement); low.innerHTML = b.low; if (f) (b.querySelector('[data-off]') || b).focus({ preventScroll: true }); };   // the line that had the keyboard is gone
      const keys = new Set(all.map(m => `${m.c}-${m.s}`)), was = [...low.querySelectorAll('li')], gone = was.filter(li => !keys.has(li.querySelector('[data-off]').dataset.off)), had = new Set(was.map(li => li.querySelector('[data-off]').dataset.off));
      if (!b.offsetWidth || calm.matches || !was.length) return put();
      if (gone.length !== 1) { put(); low.querySelectorAll('li').forEach(li => { if (!had.has(li.querySelector('[data-off]').dataset.off)) li.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' }); }); return; }
      const li = gone[0], ul = li.parentNode, group = ul.children.length === 1 ? [ul.previousElementSibling, ul] : [li];      // the line folds away, with the chapter's name if it was the only one
      Promise.all(group.map(n => { const s = getComputedStyle(n); n.style.overflow = 'hidden'; n.style.pointerEvents = 'none'; return n.animate([{ height: n.offsetHeight + 'px', paddingTop: s.paddingTop, paddingBottom: s.paddingBottom, opacity: 1 }, { opacity: 0, offset: .5 }, { height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' }).finished; })).then(put, put);
    });
  }
  store.on(draw);

  /* desktop: a panel under the header, as the Index */
  let isOpen = false;
  function set(on, back) {
    if (!root || on === isOpen) return;
    if (on) { closeIndex?.(); dispatchEvent(new Event('marks-opens')); }
    isOpen = on; root.classList.toggle('is-open', on); root.inert = !on; head.classList.toggle('has-index', on); btn.setAttribute('aria-expanded', on); onToggle?.(on);
    if (on) { draw(); root.querySelector('.mk-panel').focus({ preventScroll: true }); } else if (back) btn.focus({ preventScroll: true });
  }
  btn?.addEventListener('click', () => set(!isOpen));
  root?.querySelector('.dx-scrim').addEventListener('click', () => set(false)); root?.querySelector('[data-shut]').addEventListener('click', () => set(false, true));
  addEventListener('keydown', e => { if (isOpen && e.key === 'Escape') { e.stopImmediatePropagation(); set(false, true); } }, true);
  head?.addEventListener('click', e => {
    if (!isOpen || btn.contains(e.target)) return;
    if (e.target.closest('#menu-btn')) { e.stopPropagation(); set(false, true); } else if (e.target.closest('a, button')) set(false);
  }, true);
  addEventListener('resize', () => { if (isOpen && document.documentElement.classList.contains('is-portrait')) set(false); });
  openPanel = () => document.documentElement.classList.contains('is-portrait') ? phone?.openMarks() : set(true);

  const leave = href => {                                                // the panel goes first, then the page turns
    const u = new URL(href), same = here && u.pathname === location.pathname; let wait = 60;
    if (isOpen) { set(false); wait = 260; } else if (phone?.isOpen()) { phone.close(); wait = 320; }
    setTimeout(() => same ? goHere(u.hash.slice(1)) : (window.openWith || (x => location.assign(x)))(href), wait);
  };
  bodies.forEach(b => b.addEventListener('click', e => {
    const a = e.target.closest('a'), k = e.target.closest('button'); if (!a && !k) return;
    if (a) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); return leave(a.href); }
    e.stopPropagation(); const [c, s] = k.dataset.off.split('-').map(Number);
    toggle(c, s, true);
  }));
  for (const e of ['index-opens', 'search-opens']) addEventListener(e, () => set(false));
}

/* ---- homepage: "Continue" takes the place of "Read for free" once there is somewhere to go back to ---- */
export function initContinue({ CHAPTERS }) {
  const start = document.querySelector('.hero .btn.fill'); if (!start) return;
  const go = document.createElement('a'); go.className = 'btn fill'; go.innerHTML = RIBBON + tr('Continue'); go.hidden = true; start.before(go);
  const line = document.createElement('p'); line.className = 'mk-stop'; line.hidden = true; line.innerHTML = `<span></span> <button type="button">${tr('Start again')}</button>`; start.parentNode.after(line);
  line.lastChild.onclick = () => start.click();
  store.on(() => {
    const p = store.place(); go.hidden = line.hidden = !p; start.hidden = !!p; if (!p) return;
    const t = CHAPTERS[p.c - 1].t; go.href = placeOf(CHAPTERS, p); go.setAttribute('aria-label', tr('Continue: {name}. {place}', { name: t, place: where(p) }));
    line.firstChild.innerHTML = p.s ? tr('You stopped at <b>{name}</b>, section {n}.', { name: t, n: p.s }) : tr('Next chapter: <b>{name}</b>', { name: t });
  });
}
