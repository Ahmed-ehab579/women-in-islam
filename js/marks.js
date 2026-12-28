/* Bookmarks. Two things are remembered, in this browser only: the place where the reader stopped, and the sections they saved.
   Both are kept as numbers (chapter, section, block), never as words, so they also fit the same book in another language.
   The pieces: the ribbon on every section title (chapter pages), the "My bookmarks" panel (desktop header, phone menu), and "Continue" on the homepage. */
import { SECTIONS } from './sections.js';
const base = new URL('..', import.meta.url).href, KEY = 'wii-marks', PLACE = 'wii-place';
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
const LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/></svg>', TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';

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
  if (!store.set(c, s, on)) return toast('This browser does not let the site keep bookmarks.');
  const undo = () => store.set(c, s, !on);
  on ? toast('Saved to', 'Undo', undo, inPanel ? null : { name: 'My bookmarks', go: () => openPanel() }) : toast('Bookmark removed', 'Undo', undo);
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; t.readOnly = true; document.body.append(t); t.select();   // older phones, and pages without https
  let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
}

/* ---- the panel. The same list is drawn in the desktop panel and in the phone menu ---- */
const placeOf = (CHAPTERS, p) => `${base}read/${CHAPTERS[p.c - 1].p}${p.b ? '#at-' + p.b : p.s ? '#s' + p.s : ''}`, where = p => p.s ? `Section ${p.s} of ${SECTIONS[p.c - 1].length}` : 'From the start';
export function initMarks({ CHAPTERS, here = 0, goHere, phone, onToggle, closeIndex }) {
  const pad = n => String(n).padStart(2, '0'), url = (c, hash) => `${base}read/${CHAPTERS[c - 1].p}${hash}`;
  const placeUrl = p => placeOf(CHAPTERS, p), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const bodies = [...document.querySelectorAll('[data-marks]')], btn = document.getElementById('marks-btn'), root = document.getElementById('dmarks'), head = document.getElementById('head');
  function draw() {
    const all = store.list(), p = store.place();
    btn?.classList.toggle('has', all.length > 0);
    btn?.setAttribute('aria-label', all.length ? `My bookmarks, ${all.length} saved` : 'My bookmarks');
    document.querySelectorAll('[data-mark-count]').forEach(n => { n.textContent = all.length || ''; n.hidden = !all.length; });
    const go = p ? `<h3>Continue reading</h3><a class="mk-go" href="${placeUrl(p)}"><img src="${base}read/art/${p.c}-small.webp" alt="" decoding="sync"><span><b>${CHAPTERS[p.c - 1].t}</b><small>${where(p)}</small></span></a>` : '';
    let last = 0;
    const rows = all.map(({ c, s }) => { const t = SECTIONS[c - 1][s - 1], first = c !== last; last = c; return `${first ? `${s && c !== all[0].c ? '</ul>' : ''}<h4><span>${pad(c)}</span>${CHAPTERS[c - 1].t}</h4><ul>` : ''}<li><a href="${url(c, '#s' + s)}">${t}</a><button type="button" data-copy="${c}-${s}" aria-label="Copy the link to ${t}">${LINK}</button><button type="button" class="on" data-off="${c}-${s}" aria-label="Remove the bookmark: ${t}">${RIBBON}</button></li>`; }).join('') + (all.length ? '</ul>' : '');
    const html = '<h3>Saved sections</h3>' + (rows || `<p class="mk-none">${RIBBON}Nothing saved yet. In a chapter, press the ribbon beside a section’s title to keep it here.</p>`) + '<p class="mk-note">Kept in this browser only, on this device.</p>';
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
    if (on) closeIndex?.();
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
  bodies.forEach(b => b.addEventListener('click', async e => {
    const a = e.target.closest('a'), k = e.target.closest('button'); if (!a && !k) return;
    if (a) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); return leave(a.href); }
    e.stopPropagation(); const [c, s] = (k.dataset.copy || k.dataset.off).split('-').map(Number);
    if (k.dataset.off) return toggle(c, s, true);
    if (await copy(url(c, '#s' + s))) { k.innerHTML = TICK; k.classList.add('done'); toast('Link copied'); setTimeout(() => { k.innerHTML = LINK; k.classList.remove('done'); }, 1800); } else toast('The link could not be copied.');
  }));
  addEventListener('index-opens', () => set(false));
}

/* ---- homepage: "Continue" takes the place of "Read for free" once there is somewhere to go back to ---- */
export function initContinue({ CHAPTERS }) {
  const start = document.querySelector('.hero .btn.fill'); if (!start) return;
  const go = document.createElement('a'); go.className = 'btn fill'; go.innerHTML = RIBBON + 'Continue'; go.hidden = true; start.before(go);
  const line = document.createElement('p'); line.className = 'mk-stop'; line.hidden = true; line.innerHTML = '<span></span> <button type="button">Start again</button>'; start.parentNode.after(line);
  line.lastChild.onclick = () => start.click();
  store.on(() => {
    const p = store.place(); go.hidden = line.hidden = !p; start.hidden = !!p; if (!p) return;
    const t = CHAPTERS[p.c - 1].t; go.href = placeOf(CHAPTERS, p); go.setAttribute('aria-label', `Continue: ${t}. ${where(p)}`);
    line.firstChild.innerHTML = p.s ? `You stopped at <b>${t}</b>, section ${p.s}.` : `Next chapter: <b>${t}</b>`;
  });
}
