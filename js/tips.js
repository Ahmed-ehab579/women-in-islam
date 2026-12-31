/* Teaching tips: a small dark bubble that points at one thing the reader may not know. One sentence, shown once, one bubble at a time and two in a visit at most.
   It comes when the thing rests in front of the reader, and is not shown to someone who already uses it. What has been seen is kept in this browser only ('wii-tips').
   To look at them again and again: add ?tips to the address. Then nothing is remembered and every tip comes in turn. */
import { t } from './words.js';
const KEY = 'wii-tips', SEEN = 3000, REST = 12000, MOST = 2, TRY = new URLSearchParams(location.search).has('tips');      // SEEN: on the screen this long counts as seen. REST: quiet between two bubbles
const get = (s, k) => { try { return JSON.parse(s[k] ?? null); } catch { return null; } }, put = (s, k, v) => { try { s[k] = JSON.stringify(v); } catch {} };
const seen = () => TRY ? {} : get(localStorage, KEY) || {}, CROSS = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg>';
const store = name => { try { return window[name]; } catch { return {}; } }, visit = store('sessionStorage');
let tips = [], now = null, box = null, since = 0, startY = 0, last = -REST, timer = 0, watch = 0, moved = false, say = null;

/* spots: the things it may point at. band: how far down the screen the thing must rest [from, to], or one band for each spot. fixed: it does not scroll with the page.
   ready(): its moment has come. busy(): something else is open. below: the bubble hangs under the thing (or a function that says so). act: the whole sentence is a button. soon: it does not wait for scrolling */
export function tip(o) {
  const none = { stop() {} };
  if (self !== top || seen()[o.id] || !TRY && o.used?.()) return none;
  if (!say) {
    say = document.createElement('p'); say.className = 'sr'; say.setAttribute('role', 'status'); document.body.append(say);     // read aloud when a bubble comes
    addEventListener('scroll', () => { moved = true; look(); }, { passive: true }); addEventListener('resize', () => { if (box) place(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && box) end(now); });
  }
  tips.push(o); if (o.soon) arm(o.soon);
  return { stop: () => end(o) };
}
const arm = ms => { clearTimeout(timer); timer = setTimeout(rest, ms); };
const rect = e => (e.querySelector?.('svg') && e.classList.contains('mark') ? e.querySelector('svg') : e).getBoundingClientRect();
const seenAt = (e, [a, b]) => { const r = rect(e); return r.width > 0 && r.top >= innerHeight * a && r.top <= innerHeight * b; };
function rest() {                                                          // the page stands still
  if (now || !tips.length || document.hidden) return; if (document.documentElement.classList.contains('opening')) return arm(1200);      // the opening of the homepage comes first
  const wait = TRY ? 1200 : REST, left = last + wait - performance.now(); if (left > 0) return arm(left + 50);
  if (!TRY && (get(visit, KEY) || 0) >= MOST) return;
  for (const o of tips) {
    if (o.busy?.() || !(moved || o.soon) || o.ready && !o.ready()) continue;
    const s = o.spots.find((s, i) => seenAt(s, Array.isArray(o.band[0]) ? o.band[Math.min(i, o.band.length - 1)] : o.band)); if (s) return show(o, s);
  }
}
function show(o, s) {
  now = o; o.at = s; o.under = typeof o.below === 'function' ? o.below(s) : o.below; since = performance.now(); startY = scrollY; if (!TRY) put(visit, KEY, (get(visit, KEY) || 0) + 1);
  box = document.createElement('div'); box.className = 'teach' + (o.under ? ' below' : '') + (o.fixed ? ' fixed' : ''); box.innerHTML = `<p${o.act ? '' : ' aria-hidden="true"'}></p><button type="button" class="x">${CROSS}</button>`;
  const p = box.firstChild, x = box.lastChild; if (o.lang) p.lang = say.lang = o.lang; else say.removeAttribute('lang');
  if (o.act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.text; b.onclick = () => { end(o); o.act(); }; p.append(b); } else p.textContent = o.text;
  say.textContent = o.text; x.setAttribute('aria-label', t('Close'));
  x.onclick = e => { e.stopPropagation(); const had = document.activeElement === x; end(o); if (had) s.focus?.({ preventScroll: true }); };
  o.home = o.fixed ? document.body : s.closest('section'); if (!o.fixed) o.home.classList.add('teach-home');
  s.classList.add('tipped'); o.home.append(box); place();
  clearInterval(watch); if (o.fixed) watch = setInterval(() => { if (!there()) hide(); else if (o.life && performance.now() - since > o.life && !box.matches(':hover, :focus-within')) end(o); }, 300);
}
/* over the thing (or under it), inside the column of the text, its point always on the thing */
function place() {
  const o = now, r = rect(o.at), W = box.offsetWidth, H = box.offsetHeight, cx = r.left + r.width / 2, vw = document.documentElement.clientWidth, col = o.within?.(o.at)?.getBoundingClientRect() || { left: 12, right: vw - 12 };
  let x = Math.min(Math.max(cx - W / 2, col.left), col.right - W); x = Math.max(8, Math.min(vw - 8 - W, Math.min(cx - 19, Math.max(cx - W + 19, x))));
  const y = o.under ? r.bottom + 13 : r.top - H - 12, h = o.fixed ? { left: 0, top: 0 } : o.home.getBoundingClientRect();
  box.style.left = (x - h.left).toFixed(1) + 'px'; box.style.top = (y - h.top).toFixed(1) + 'px'; box.style.setProperty('--ax', (cx - x).toFixed(1) + 'px');
}
function there() {
  const o = now, r = rect(o.at); if (o.busy?.()) return false;
  return o.fixed ? r.width > 0 && r.top > -4 && (o.ready ? o.ready() : true) && (o.at.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true) : seenAt(o.at, [.02, .97]);
}
function look() {
  if (now && (!there() || now.fixed && !now.soon && Math.abs(scrollY - startY) > innerHeight * .8 && performance.now() - since > SEEN)) hide();
  if (!now) arm(600);
}
function hide() {                                                          // gone from the screen: seen, if there was time to read it
  const o = now, b = box; if (!o) return; if (performance.now() - since > SEEN) return end(o);
  gone(b); if (!TRY) put(visit, KEY, Math.max(0, (get(visit, KEY) || 1) - 1)); last = -REST; arm(600);
}
function gone(b) { clearInterval(watch); now.at.classList.remove('tipped'); now = box = null; say.textContent = ''; b.classList.add('out'); setTimeout(() => b.remove(), 220); }
function end(o) {                                                          // closed, or the thing has been used: never again
  if (!tips.includes(o)) return; tips = tips.filter(x => x !== o); if (!TRY) put(store('localStorage'), KEY, { ...seen(), [o.id]: 1 });
  if (now === o) { gone(box); last = performance.now(); arm(TRY ? 1300 : REST); }
}
