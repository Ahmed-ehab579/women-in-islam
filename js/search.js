/* Search in the book: a panel under the header (desktop), a full screen of the menu (phone). It looks in the names of the chapters and sections and in every
   paragraph and quote, and can be narrowed to one of the three faiths the book compares. The words come from js/search-data.json, made by read-build/chapter.py,
   loaded when the panel first opens. A result opens its chapter at that very paragraph (#at-12). */
import { reader, SMALL, wrong } from './search-words.js?v=2';
const SMART = ['en', 'es', 'de', 'ru', 'it', 'fr'];                                                     // languages with a list of how people ask: js/search-topics-<language>.json
import { t as tr, site, here as ours, lang } from './words.js';
const FAITHS = [['', tr('All')], ['i', tr('Islam')], ['c', tr('Christianity')], ['j', tr('Judaism')]];
const NAME = { q: tr('The Qur’an'), h: tr('Saying of the Prophet Muhammad'), b: tr('The Bible'), t: tr('The Talmud') };
/* what to try: whole questions where they are understood, single words elsewhere */
const ASK = { en: ['Can a wife keep her own money?', 'Why do Muslim women wear a veil?', 'What does Islam say about divorce?'], es: ['¿Puede una esposa tener su propio dinero?', '¿Por qué las musulmanas llevan velo?', '¿Qué dice el islam sobre el divorcio?'],
  de: ['Darf eine Ehefrau ihr eigenes Geld behalten?', 'Warum tragen Musliminnen Kopftuch?', 'Was sagt der Islam über Scheidung?'], ru: ['Может ли жена иметь свои деньги?', 'Почему мусульманки носят хиджаб?', 'Что говорит ислам о разводе?'],
  it: ['Una moglie può tenere i propri soldi?', 'Perché le musulmane portano il velo?', 'Che cosa dice l’Islam sul divorzio?'], fr: ['Une épouse peut-elle garder son argent ?', 'Pourquoi les musulmanes portent-elles le voile ?', 'Que dit l’islam sur le divorce ?'] }[lang];
const TRY = ASK || tr('divorce, inheritance, mothers, hijab, education').split(', '), FEW = 3;
/* the last searches, kept on this device only */
const PAST = 'wii-searches', MANY = 6;
const past = () => { try { const l = JSON.parse(localStorage.getItem(PAST)); return Array.isArray(l) ? l.filter(t => typeof t === 'string').slice(0, MANY) : []; } catch { return []; } };
const keep = l => { try { l.length ? localStorage.setItem(PAST, JSON.stringify(l.slice(0, MANY))) : localStorage.removeItem(PAST); } catch {} };
/* the pictures of the two messages: a page with nothing under the glass, and a book without a connection */
const PIC = {
  none: '<svg class="sr-pic" viewBox="0 0 126 102" fill="none" stroke="#953d25" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 45v45c17-3 34-1 46 6 12-7 29-9 46-6V45" fill="#f3ddd3"/><path d="M60 89C49 81 35 79 20 82V39c15-3 29-1 40 7 11-8 25-10 40-7v43c-15-3-29-1-40 7z" fill="#fefdfb"/><path d="M60 46v43"/><path d="M29 51c8-1 15 0 22 3M29 60c8-1 15 0 22 3M29 69c8-1 15 0 22 3" stroke="#d9a894" stroke-width="1.6"/><g stroke="#7f8f76" stroke-width="1.5"><path d="M107 97c5-9 6-17 5-27"/><path d="M112 82c5-1 8-5 8-10-5 0-8 4-8 10z" fill="#dfe5d8"/><path d="M110 91c-5-2-7-6-6-11 5 1 7 5 6 11z" fill="#dfe5d8"/><path d="M112 70c-3-3-3-8 0-12 3 4 3 9 0 12z" fill="#dfe5d8"/></g><circle cx="72" cy="38" r="21" fill="#fbf3ee"/><path d="M87.500 53.500L101 67" stroke-width="4.500"/><path d="M66 32l12 12M78 32L66 44"/></svg>',
  off: '<svg class="sr-pic" viewBox="0 0 126 102" fill="none" stroke="#953d25" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 45v45c17-3 34-1 46 6 12-7 29-9 46-6V45" fill="#f3ddd3"/><path d="M60 89C49 81 35 79 20 82V39c15-3 29-1 40 7 11-8 25-10 40-7v43c-15-3-29-1-40 7z" fill="#fefdfb"/><path d="M60 46v43"/><path d="M29 58c8-1 15 0 22 3M29 67c8-1 15 0 22 3M91 58c-8-1-15 0-22 3M91 67c-8-1-15 0-22 3" stroke="#d9a894" stroke-width="1.6"/><g stroke="#7f8f76" stroke-width="1.5"><path d="M107 97c5-9 6-17 5-27"/><path d="M112 82c5-1 8-5 8-10-5 0-8 4-8 10z" fill="#dfe5d8"/><path d="M110 91c-5-2-7-6-6-11 5 1 7 5 6 11z" fill="#dfe5d8"/><path d="M112 70c-3-3-3-8 0-12 3 4 3 9 0 12z" fill="#dfe5d8"/></g><path d="M39 17c12-11 30-11 42 0M46.500 25c8-7 19-7 27 0M54 33c4-3 8-3 12 0" stroke-width="2.600"/><path d="M47 30L78 3" stroke="#fdfbf9" stroke-width="7.500"/><path d="M46 31L77 4" stroke-width="2.600"/></svg>',
};
const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function mark(t, spots, from = 0, to = t.length) {
  let out = '', i = from;
  for (const [a, b] of spots) { if (a < i || b > to) continue; out += esc(t.slice(i, a)) + '<mark>' + esc(t.slice(a, b)) + '</mark>'; i = b; }
  return (from ? '… ' : '') + out + esc(t.slice(i, to)) + (to < t.length ? ' …' : '');
}
function piece(t, spots) {                                                // the words around the first place found
  if (!spots.length) return esc(t.length > 190 ? t.slice(0, t.lastIndexOf(' ', 190)) + ' …' : t);
  let from = Math.max(0, spots[0][0] - 60), to = Math.min(t.length, from + 190);
  if (from) from = t.indexOf(' ', from) + 1; if (to < t.length) to = Math.max(spots[0][1], t.lastIndexOf(' ', to));
  return mark(t, spots, from, to);
}

export function initSearch({ CHAPTERS, here = 0, goHere, onToggle, phone }) {
  const root = document.getElementById('dsearch'), btn = document.getElementById('search-btn'), head = document.getElementById('head');
  if (!root || !btn) return null;
  const input = root.querySelector('input'), clear = root.querySelector('.sr-clear'), chips = root.querySelector('.sr-chips'), out = root.querySelector('.sr-out'), say = root.querySelector('[role="status"]');
  const pad = n => String(n).padStart(2, '0');
  let wise = null, rules, isOpen = false, data = null, read = null, faith = '', failed = false, asked = '', good = '', mine = ''; const open = new Set();
  chips.innerHTML = `<h3><span>${tr('What the book says about')}</span><b></b><span>${tr('in')}</span></h3>` + FAITHS.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${!k}">${t}</button>`).join('');
  const echo = () => { const v = input.value.trim().replace(/\s+/g, ' '), long = wise && v.split(' ').length > 3, [a, z] = chips.querySelectorAll('h3 span'); a.textContent = long ? tr('Look for the answer in') : tr('What the book says about'); chips.querySelector('b').textContent = long ? '' : v; z.textContent = long ? '' : tr('in'); };      // the title and the filters read as one sentence, with the letters of the field in it as they are typed
  async function load() {
    if (data) return; failed = false;
    try {
      const r = await fetch(lang === 'en' ? new URL('search-data.json?v=3', import.meta.url) : ours + 'search-data.json?v=1'); if (!r.ok) throw r.status; const raw = await r.json();
      rules = lang === 'en' ? undefined : (await import(`./search-${lang}.js?v=2`)).default; read = reader(rules);
      data = raw.map((c, i) => ({ n: i + 1, t: CHAPTERS[i].t, w: read.words(CHAPTERS[i].t, true), s: c.s.map(t => ({ t, w: read.words(t, true) })), b: c.b.map(([id, sec, k, src, t, f = '']) => ({ id, sec, k, src, t, f, w: read.words(t, true), ws: read.words(k === 'a' ? '' : NAME[k] + ' ' + src, true) })) }));
    } catch { failed = true; }
    if (data && SMART.includes(lang)) try {                                 // whole questions (js/search-smart.js); without it the search works as before
      const [{ smart }, topics] = await Promise.all([import('./search-smart.js?v=3'), fetch(new URL(`search-topics-${lang}.json?v=1`, import.meta.url)).then(r => r.ok ? r.json() : Promise.reject())]);
      wise = smart(read, data, topics, rules?.small || SMALL, wrong);
    } catch {}
    draw();
  }
  /* a search is kept when it found something and the reader stays with it, opens a result or leaves; "divo" gives way to "divorce" */
  function remember() {
    const q = good, low = q.toLowerCase(), old = mine.toLowerCase(); if (!q || q !== input.value.trim() || old && old !== low && old.startsWith(low)) return;
    keep([q, ...past().filter(t => { const l = t.toLowerCase(); return l !== low && !(old && l === old && low.startsWith(old)); })]); mine = q;
  }
  const start = () => {
    const l = past(), icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7.500v5l3.200 2"/></svg>';
    return (l.length ? `<div class="sr-past"><div class="sr-past-top"><h3>${tr('Recent searches')}</h3><button type="button" data-forget>${tr('Clear all')}</button></div>${l.map((t, i) => `<div><button type="button" data-past="${i}">${icon}<span>${esc(t)}</span></button><button type="button" data-drop="${i}" aria-label="${tr('Remove {name}', { name: esc(t) })}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg></button></div>`).join('')}</div>` : '')
      + `<div class="sr-try${ASK ? ' ask' : ''}"><h3>${ASK ? tr('Ask a question, for example') : tr('Try')}</h3>${TRY.map(t => `<button type="button" data-try="${t}">${t}</button>`).join('')}</div>`;
  };
  const link = c => `${ours}read/${CHAPTERS[c.n - 1].p}`;
  function nothing(q) {
    chips.querySelectorAll('button').forEach(k => { k.disabled = !!k.dataset.k; k.setAttribute('aria-pressed', !k.dataset.k); });
    out.innerHTML = `<div class="sr-none">${PIC.none}<p>${tr('Nothing found for “{q}”. Try another word, or fewer words.', { q: esc(q) })}</p></div>`; say.textContent = tr('Nothing found');
  }
  /* the paragraphs of a section that say the most about the question; the first one when none uses its words */
  function closest({ p }, about) {
    const l = p.b.map(b => { let worth = 0; const at = about.words.flatMap(w => { const f = about.fits(b, w); if (f.length) worth += w.rare; return f; }).map(x => [x[0], x[1]]).sort((a, b) => a[0] - b[0]); return { c: p.c, b, at, worth, part: p }; });
    return (l.some(x => x.worth) ? l.filter(x => x.worth).sort((a, b) => b.worth - a.worth).slice(0, 2) : l.slice(0, 1)).sort((a, b) => a.b.id - b.b.id);
  }
  function draw() {
    const q = input.value.trim(); good = ''; clear.hidden = !input.value; if (q !== asked) { asked = q; open.clear(); }
    const ask = data && q ? read.ask(q) : null; chips.hidden = !q || failed; echo();
    if (q && data && !ask.terms.length) chips.querySelectorAll('button').forEach(k => { k.disabled = !!k.dataset.k; });
    if (failed) { out.innerHTML = `<div class="sr-none">${PIC.off}<p>${tr('The search could not be loaded.')} <button type="button" data-again>${tr('Try again')}</button></p></div>`; say.textContent = tr('The search could not be loaded.'); return; }
    if (!q || data && !ask.terms.length) { out.innerHTML = start(); say.textContent = ''; return; }
    if (!data) { out.innerHTML = `<div class="sr-none"><p>${tr('Searching…')}</p></div>`; return; }
    /* every word has to be there; when no paragraph has them all, the ones that have the most */
    const { terms } = ask, all = []; let need = terms.length, about = null;
    for (const c of data) for (const b of c.b) { const got = terms.filter(t => t.kind === b.k && b.k !== 'a' || t.in(b.w) || t.in(b.ws)).length; if (got) all.push({ c, b, got }); }
    const names = data.map(c => ({ c, title: terms.every(t => t.in(c.w)), parts: c.s.map((s, i) => ({ s, i })).filter(({ s }) => terms.every(t => t.in(s.w))) }));
    const full = all.some(x => x.got === need) || names.some(n => n.title || n.parts.length); if (!full) need = Math.max(0, ...all.map(x => x.got));
    /* one word, or two that stand together in the book, are looked up as they are; a question goes to the sections that are about it */
    const said = q.split(/\s+/).length > 3 ? read.words(q).map(x => x[2]).join(' ') : '', quote = said && all.filter(x => (' ' + x.b.w.map(y => y[2]).join(' ') + ' ').includes(' ' + said + ' '));      // a sentence of the book itself
    if (quote.length) { need = 0; all.length = 0; all.push(...quote.map(x => ({ ...x, got: 0 }))); }
    const answer = quote.length || full && !/\S\s+\S/.test(q) ? null : wise?.(q);
    if (answer?.empty && !names.some(n => n.title || n.parts.length)) { out.innerHTML = start(); say.textContent = ''; return; }
    if (answer?.none && !full) return nothing(q);
    if (answer?.list && !(full && answer.long < 3 && !answer.faith.size)) about = answer;
    const found = about ? about.list.flatMap(x => closest(x, about)) : all.filter(x => x.got === need); if (!about) found.forEach(x => { x.at = read.spots(x.b.w, terms); });
    const has = Object.fromEntries(FAITHS.map(([k]) => [k, found.some(x => x.b.f.includes(k))])); if (faith && !has[faith]) faith = '';
    chips.querySelectorAll('button').forEach(k => { const f = k.dataset.k; k.setAttribute('aria-pressed', f === faith); k.disabled = !!f && !has[f]; });
    /* the chapter that is about the word comes first, then the chapters that speak of it most */
    const list = found.filter(x => !faith || x.b.f.includes(faith));
    const groups = about ? about.list.reduce((l, x) => {
      const hits = list.filter(h => h.part === x.p); if (faith && !hits.length) return l;
      let g = l.find(g => g.c === x.p.c); if (!g) l.push(g = { c: x.p.c, hits: [], name: { parts: [] } });
      g.hits.push(...hits); if (x !== about.list[0] || !about.sure || faith) g.name.parts.push({ s: x.p.s, i: x.p.i }); return l;
    }, []) : data.map((c, i) => ({ c, hits: list.filter(x => x.c === c), name: names[i] })).map(g => ({ ...g, worth: g.hits.length + (g.name.title ? 100 : 0) + g.name.parts.length * 4 }))
      .filter(g => g.hits.length || !faith && (g.name.title || g.name.parts.length)).sort((a, b) => b.worth - a.worth || a.c.n - b.c.n);
    const lead = about?.sure && !faith ? about.list[0].p : null, best = about ? (lead ? groups[0] : null) : !faith && !terms.some(t => t.kind) && groups.length > 1 && (groups[0].name.title || groups[0].hits.length >= 3 && groups[0].worth > groups[1].worth) ? groups[0] : null;
    const row = ({ c, b, at }) => `<a class="sr-hit" href="${link(c)}#at-${b.id}" data-c="${c.n}"><small>${b.k === 'a' ? esc(c.s[b.sec - 1].t) : `<i>${NAME[b.k]}</i>${b.k === 'h' ? '' : ' ' + esc(b.src)}`}</small><p>${piece(b.t, at)}</p></a>`;
    const body = groups.map(g => {
      const parts = faith ? '' : g.name.parts.map(({ s, i }) => `<a class="sr-name" href="${link(g.c)}#s${i + 1}" data-c="${g.c.n}"><b>${mark(s.t, read.spots(s.w, terms))}</b><small>${tr('Section')}</small></a>`).join('');
      const short = !about && !open.has(g.c.n) && g.hits.length > FEW + 1 && groups.length > 1;
      const top = short ? [...g.hits].sort((a, b) => b.at.length + (b.b.k !== 'a') - a.at.length - (a.b.k !== 'a')).slice(0, FEW).sort((a, b) => a.b.id - b.b.id) : g.hits;
      return `<h3><span>${pad(g.c.n)}</span>${g.c.t}</h3>${parts}${top.map(row).join('')}${short ? `<button type="button" class="sr-all" data-all="${g.c.n}">${tr('Show all {n} in this chapter', { n: g.hits.length })}</button>` : ''}`
        + (!g.hits.length && !parts ? `<a class="sr-name" href="${link(g.c)}" data-c="${g.c.n}"><b>${mark(g.c.t, read.spots(g.c.w, terms))}</b><small>${tr('Chapter')}</small></a>` : '');
    }).join('');
    const card = best ? `<a class="sr-best" href="${link(best.c)}${lead ? '#s' + (lead.i + 1) : ''}" data-c="${best.c.n}"><img src="${site}read/art/${best.c.n}-small.webp" alt="" decoding="sync"><span class="sr-txt"><small>${tr('Best place to start')}</small><b><span>${pad(best.c.n)}</span>${best.c.t}</b>${lead ? `<em>${esc(lead.s.t)}</em>` : best.hits.length ? `<em>${tr(best.hits.length === 1 ? '{n} place in this chapter' : '{n} places in this chapter', { n: best.hits.length })}</em>` : ''}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6l6 6-6 6"/></svg></a>` : '';
    const tell = about ? (about.sure ? '' : `<p class="sr-note">${tr('The book may not answer this directly. These are the closest parts.')}</p>`) : [...ask.notes, ...(full || quote.length || !groups.length ? [] : [tr('No paragraph has all of these words. These are the closest.')])].map(t => `<p class="sr-note">${t}</p>`).join('');
    if (groups.length) good = q;
    if (!groups.length) return nothing(q);
    out.innerHTML = tell + card + body;
    say.textContent = `${tr(list.length === 1 ? '{n} result' : '{n} results', { n: list.length })}. ${about ? '' : ask.notes.map(t => t.replace(/<[^>]+>/g, '')).join(' ')}`;
  }
  function set(on, back) {
    if (on === isOpen) return; if (!on) remember();
    if (on) dispatchEvent(new Event('search-opens'));                     // the Index and My bookmarks make room
    isOpen = on; root.classList.toggle('is-open', on); root.inert = !on; head.classList.toggle('has-index', on); btn.setAttribute('aria-expanded', on); onToggle?.(on);
    if (on) { load(); draw(); input.focus({ preventScroll: true }); input.select(); } else if (back) btn.focus({ preventScroll: true }); else if (root.contains(document.activeElement)) document.activeElement.blur();
  }
  /* one panel, two places: under the header on a wide screen, a full screen of the menu on a phone */
  const panel = root.querySelector('.sr-panel'), screen = document.querySelector('.pm-search'), port = () => document.documentElement.classList.contains('is-portrait');
  const seat = () => { const to = port() && screen ? screen : root; if (panel.parentNode !== to) { if (to === screen) set(false); to.append(panel); } };
  seat(); new MutationObserver(seat).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  addEventListener('phone-search', () => { load(); draw(); input.focus({ preventScroll: true }); });
  out.addEventListener('scroll', () => chips.classList.toggle('over', out.scrollTop > 2), { passive: true });
  out.addEventListener('touchmove', () => { if (port()) input.blur(); }, { passive: true });       // the keyboard makes room for the results
  btn.addEventListener('click', () => set(!isOpen));
  for (const e of ['pointerenter', 'focus']) btn.addEventListener(e, () => { if (!data) load(); }, { once: true });
  let wait = 0, stay = 0; input.addEventListener('input', () => { echo(); if (!failed) chips.hidden = !input.value.trim(); clearTimeout(wait); clearTimeout(stay); stay = setTimeout(remember, 2000); if (!input.value) mine = ''; wait = setTimeout(() => { draw(); out.scrollTop = 0; }, 120); });
  clear.addEventListener('click', () => { remember(); mine = ''; input.value = ''; faith = ''; draw(); input.focus(); });
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { faith = b.dataset.k; open.clear(); draw(); out.scrollTop = 0; } });
  out.addEventListener('click', e => {
    const b = e.target.closest('button'), a = e.target.closest('a');
    if (b) { if (b.dataset.try || b.dataset.past) { input.value = b.dataset.try || past()[b.dataset.past] || ''; faith = ''; mine = ''; draw(); remember(); out.scrollTop = 0; port() ? input.blur() : input.focus(); }
      else if (b.dataset.drop || 'forget' in b.dataset) { keep(b.dataset.drop ? past().filter((_, i) => i !== +b.dataset.drop) : []); draw(); (out.querySelectorAll('[data-drop]')[b.dataset.drop] || out.querySelector('[data-drop], [data-try]'))?.focus({ preventScroll: true }); }
      else if (b.dataset.all) { const n = +b.dataset.all, seen = out.querySelectorAll(`.sr-hit[data-c="${n}"]`).length; open.add(n); draw(); out.querySelectorAll(`.sr-hit[data-c="${n}"]`)[seen]?.focus({ preventScroll: true }); } else load(); return; }
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); remember(); set(false); const u = new URL(a.href), small = port(); if (small) phone?.close();
    setTimeout(() => +a.dataset.c === here ? goHere(u.hash.slice(1)) : (window.openWith || (x => location.assign(x)))(a.href), small ? 320 : 260);      // the panel goes first, then the page turns
  });
  /* Enter goes to the first result, the arrows walk through them */
  panel.addEventListener('keydown', e => {
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key) || chips.contains(document.activeElement)) return;
    const all = [...out.querySelectorAll('a, [data-past]')], i = all.indexOf(document.activeElement);
    if (e.key === 'Enter') { if (document.activeElement === input && !e.isComposing) { clearTimeout(wait); draw(); remember(); port() ? input.blur() : out.querySelector('a')?.click(); } return; }
    e.preventDefault(); const to = i + (e.key === 'ArrowDown' ? 1 : -1); (to < 0 ? input : all[Math.min(to, all.length - 1)])?.focus();
  });
  root.querySelector('.dx-scrim').addEventListener('click', () => set(false)); panel.querySelector('[data-shut]').addEventListener('click', () => set(false, true));
  addEventListener('keydown', e => { if (isOpen && e.key === 'Escape') { e.stopImmediatePropagation(); set(false, true); } }, true);
  head.addEventListener('click', e => { if (!isOpen || btn.contains(e.target)) return; if (e.target.closest('#menu-btn')) { e.stopPropagation(); set(false, true); } else if (e.target.closest('a, button')) set(false); }, true);
  for (const e of ['index-opens', 'marks-opens']) addEventListener(e, () => set(false));
  addEventListener('resize', () => { if (isOpen && document.documentElement.classList.contains('is-portrait')) set(false); });
  return { close: () => set(false) };
}
