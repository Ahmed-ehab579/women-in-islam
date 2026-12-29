/* Search in the book: a panel under the header (desktop). It looks in the names of the chapters and sections and in every paragraph and quote,
   and the results can be narrowed to one source. The words come from js/search-data.json, made by read-build/chapter.py, loaded when the panel first opens.
   A result opens its chapter at that very paragraph (#at-12). */
const base = new URL('..', import.meta.url).href;
const KINDS = [['', 'All'], ['a', 'Author'], ['q', 'Qur’an'], ['h', 'Prophet'], ['b', 'Bible'], ['t', 'Talmud']];
const NAME = { q: 'The Qur’an', h: 'Saying of the Prophet', b: 'The Bible', t: 'The Talmud' };
const TRY = ['divorce', 'inheritance', 'mothers', 'the veil', 'education'], MAX = 60;
const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/* "Quran" finds "Qur’an": small letters, no accents, no apostrophes. at[i] = where letter i stands in the real text */
function plain(t) {
  let s = ''; const at = [];
  for (let i = 0; i < t.length; i++) { const c = t[i].normalize('NFD').replace(/[\u0300-\u036f'’‘`]/g, '').toLowerCase(); for (const x of c) { s += x; at.push(i); } }
  return { s, at };
}
const wordsOf = q => [...new Set(plain(q).s.split(/[^\p{L}\p{N}:]+/u).filter(Boolean))].map(w => new RegExp(`(?<![\\p{L}\\p{N}])${w}`, 'gu'));      // from the start of a word: "veil" finds "veiled", "law" does not find "flaw"
/* the words may also stand in the name of the source: "quran divorce", "matthew" */
const some = (p, words) => words.flatMap(w => [...p.s.matchAll(w)].map(x => [p.at[x.index], p.at[x.index + x[0].length - 1] + 1])).sort((a, b) => a[0] - b[0]);
const has = (p, w) => p.s.search(w) >= 0;
const hits = (p, words) => { const out = []; for (const w of words) { const m = [...p.s.matchAll(w)]; if (!m.length) return null; for (const x of m) out.push([p.at[x.index], p.at[x.index + x[0].length - 1] + 1]); } return out.sort((a, b) => a[0] - b[0]); };
function mark(t, spots, from = 0, to = t.length) {
  let out = '', i = from;
  for (const [a, b] of spots) { if (a < i || b > to) continue; out += esc(t.slice(i, a)) + '<mark>' + esc(t.slice(a, b)) + '</mark>'; i = b; }
  return (from ? '… ' : '') + out + esc(t.slice(i, to)) + (to < t.length ? ' …' : '');
}
function piece(t, spots) {                                                // the words around the first place found
  let from = Math.max(0, spots[0][0] - 60), to = Math.min(t.length, from + 190);
  if (from) from = t.indexOf(' ', from) + 1; if (to < t.length) to = Math.max(spots[0][1], t.lastIndexOf(' ', to));
  return mark(t, spots, from, to);
}

export function initSearch({ CHAPTERS, here = 0, goHere, onToggle, phone }) {
  const root = document.getElementById('dsearch'), btn = document.getElementById('search-btn'), head = document.getElementById('head');
  if (!root || !btn) return null;
  const input = root.querySelector('input'), clear = root.querySelector('.sr-clear'), chips = root.querySelector('.sr-chips'), out = root.querySelector('.sr-out'), say = root.querySelector('[role="status"]');
  const pad = n => String(n).padStart(2, '0');
  let isOpen = false, data = null, kind = '', failed = false;
  chips.innerHTML = KINDS.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${!k}">${t} <i></i></button>`).join('');
  async function load() {
    if (data) return; failed = false;
    try {
      const r = await fetch(new URL('search-data.json', import.meta.url)); if (!r.ok) throw r.status; const raw = await r.json();
      data = raw.map((c, i) => ({ n: i + 1, t: CHAPTERS[i].t, p: plain(CHAPTERS[i].t), s: c.s.map(t => ({ t, p: plain(t) })), b: c.b.map(([id, sec, k, src, t]) => ({ id, sec, k, src, t, p: plain(t), ps: plain(k === 'a' ? '' : NAME[k] + ' ' + src) })) }));
    } catch { failed = true; }
    draw();
  }
  function draw() {
    const q = input.value.trim(), words = wordsOf(q); clear.hidden = !input.value; chips.hidden = !words.length || !data; out.scrollTop = 0;
    if (failed) { out.innerHTML = '<p class="sr-none">The search could not be loaded. <button type="button" data-again>Try again</button></p>'; say.textContent = 'The search could not be loaded.'; return; }
    if (!words.length) { out.innerHTML = `<div class="sr-try"><h3>Try</h3>${TRY.map(t => `<button type="button" data-try="${t}">${t}</button>`).join('')}</div>`; say.textContent = ''; return; }
    if (!data) { out.innerHTML = '<p class="sr-none">Searching…</p>'; return; }
    const count = { '': 0, a: 0, q: 0, h: 0, b: 0, t: 0 }, names = [], found = [];
    for (const c of data) {
      const h = hits(c.p, words); if (h) names.push(`<a class="sr-name" href="${base}read/${CHAPTERS[c.n - 1].p}" data-c="${c.n}"><span>${pad(c.n)}</span><b>${mark(c.t, h)}</b><small>Chapter</small></a>`);
      c.s.forEach((s, i) => { const h = hits(s.p, words); if (h) names.push(`<a class="sr-name" href="${base}read/${CHAPTERS[c.n - 1].p}#s${i + 1}" data-c="${c.n}"><span>${pad(c.n)}</span><b>${mark(s.t, h)}</b><small>Section in ${c.t}</small></a>`); });
      for (const b of c.b) {
        if (!words.every(w => has(b.p, w) || has(b.ps, w))) continue; const h = some(b.p, words);
        count[b.k]++; count['']++; found.push({ c, b, h });
      }
    }
    if (kind && !count[kind]) kind = '';
    chips.querySelectorAll('button').forEach(k => { const n = count[k.dataset.k]; k.setAttribute('aria-pressed', k.dataset.k === kind); k.disabled = !n && !!k.dataset.k; k.querySelector('i').textContent = n; });
    const list = found.filter(f => !kind || f.b.k === kind), shown = list.slice(0, MAX); let last = 0;
    const rows = shown.map(({ c, b, h }) => { const first = c.n !== last; last = c.n; return `${first ? `<h3><span>${pad(c.n)}</span>${c.t}</h3>` : ''}<a class="sr-hit" href="${base}read/${CHAPTERS[c.n - 1].p}#at-${b.id}" data-c="${c.n}"><small>${b.k === 'a' ? esc(c.s[b.sec - 1].t) : `<i class="k-${b.k}">${NAME[b.k]}</i> ${esc(b.src)}`}</small><p>${h.length ? piece(b.t, h) : esc(b.t.length > 190 ? b.t.slice(0, b.t.lastIndexOf(' ', 190)) + ' …' : b.t)}</p></a>`; }).join('');
    const top = !kind && names.length ? `<h3>Chapters and sections</h3>${names.join('')}` : '';
    out.innerHTML = top + rows + (list.length > MAX ? `<p class="sr-more">The first ${MAX} of ${list.length} places are shown. Add a word to find fewer.</p>` : '') || `<p class="sr-none">Nothing found for “${esc(q)}”. Try another word, or fewer words.</p>`;
    const total = list.length + (kind ? 0 : names.length); say.textContent = total ? `${total} result${total === 1 ? '' : 's'}` : 'Nothing found';
  }
  function set(on, back) {
    if (on === isOpen) return;
    if (on) dispatchEvent(new Event('search-opens'));                     // the Index and My bookmarks make room
    isOpen = on; root.classList.toggle('is-open', on); root.inert = !on; head.classList.toggle('has-index', on); btn.setAttribute('aria-expanded', on); onToggle?.(on);
    if (on) { load(); draw(); input.focus({ preventScroll: true }); input.select(); } else if (back) btn.focus({ preventScroll: true }); else if (root.contains(document.activeElement)) document.activeElement.blur();
  }
  /* one panel, two places: under the header on a wide screen, a full screen of the menu on a phone */
  const panel = root.querySelector('.sr-panel'), screen = document.querySelector('.pm-search'), port = () => document.documentElement.classList.contains('is-portrait');
  const seat = () => { const to = port() && screen ? screen : root; if (panel.parentNode !== to) { if (to === screen) set(false); to.append(panel); } };
  seat(); new MutationObserver(seat).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  addEventListener('phone-search', () => { load(); draw(); input.focus({ preventScroll: true }); });
  out.addEventListener('touchmove', () => { if (port()) input.blur(); }, { passive: true });       // the keyboard makes room for the results
  btn.addEventListener('click', () => set(!isOpen));
  for (const e of ['pointerenter', 'focus']) btn.addEventListener(e, () => { if (!data) load(); }, { once: true });
  let wait = 0; input.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(draw, 120); });
  clear.addEventListener('click', () => { input.value = ''; kind = ''; draw(); input.focus(); });
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { kind = b.dataset.k; draw(); } });
  out.addEventListener('click', e => {
    const b = e.target.closest('button'), a = e.target.closest('a');
    if (b) { if (b.dataset.try) { input.value = b.dataset.try; kind = ''; draw(); input.focus(); } else load(); return; }
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); set(false); const u = new URL(a.href), small = port(); if (small) phone?.close();
    setTimeout(() => +a.dataset.c === here ? goHere(u.hash.slice(1)) : (window.openWith || (x => location.assign(x)))(a.href), small ? 320 : 260);      // the panel goes first, then the page turns
  });
  /* Enter goes to the first result, the arrows walk through them */
  panel.addEventListener('keydown', e => {
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key) || chips.contains(document.activeElement)) return;
    const all = [...out.querySelectorAll('a')], i = all.indexOf(document.activeElement);
    if (e.key === 'Enter') { if (document.activeElement === input && !e.isComposing) { clearTimeout(wait); draw(); port() ? input.blur() : out.querySelector('a')?.click(); } return; }
    e.preventDefault(); const to = i + (e.key === 'ArrowDown' ? 1 : -1); (to < 0 ? input : all[Math.min(to, all.length - 1)])?.focus();
  });
  root.querySelector('.dx-scrim').addEventListener('click', () => set(false)); panel.querySelector('[data-shut]').addEventListener('click', () => set(false, true));
  addEventListener('keydown', e => { if (isOpen && e.key === 'Escape') { e.stopImmediatePropagation(); set(false, true); } }, true);
  head.addEventListener('click', e => { if (!isOpen || btn.contains(e.target)) return; if (e.target.closest('#menu-btn')) { e.stopPropagation(); set(false, true); } else if (e.target.closest('a, button')) set(false); }, true);
  for (const e of ['index-opens', 'marks-opens']) addEventListener(e, () => set(false));
  addEventListener('resize', () => { if (isOpen && document.documentElement.classList.contains('is-portrait')) set(false); });
  return { close: () => set(false) };
}
