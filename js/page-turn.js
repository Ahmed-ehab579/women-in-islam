/* Turning a page by its corner. Forwards, a still copy of the page on the screen is folded over, words and all, along a line that moves
   with the corner, and the next page already lies under it, in a frame. Backwards, the frame itself is laid over this page.
   When the fold is over the browser really opens that page, which looks exactly the same, so nothing jumps (js/transitions.js holds
   the last picture until the new page is drawn). */
import { CHAPTERS } from './chapters.js';
import { sound } from './sound.js';
import { here } from './words.js';
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => t * t * (3 - 2 * t);
const soft = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const el = (cls, parent, css) => { const d = document.createElement('div'); d.className = cls; if (css) d.style.cssText = css; parent?.append(d); return d; };
const frames = ms => new Promise(r => setTimeout(r, ms));
let busy = false, waiting = null;

/* ---- the next page, opened out of sight ---- */
function under(url) {
  if (waiting?.url === url) return waiting;
  waiting?.frame.remove();
  const frame = document.createElement('iframe'); frame.className = 'pt-under'; frame.tabIndex = -1; frame.setAttribute('aria-hidden', 'true'); frame.src = url;
  frame.style.cssText = `width:${innerWidth}px;height:${innerHeight}px;left:-200vw`;
  const ready = new Promise(ok => frame.addEventListener('load', async () => {
    try { const d = frame.contentDocument; await Promise.race([Promise.all([d.fonts.ready, ...[...d.querySelectorAll('.art, .still img, .hero-flowers')].map(i => i.decode())]), frames(400)]); } catch {}
    ok(true);
  }, { once: true }));
  document.body.append(frame);
  return waiting = { url, frame, ready };
}

/* ---- a still copy of what is on the screen ---- */
function copy(doc) {
  const win = doc.defaultView, W = doc.documentElement.clientWidth, H = win.innerHeight, sy = win.scrollY, skip = /^(SCRIPT|STYLE|IFRAME|NOSCRIPT|TEMPLATE)$/;
  const shot = win === window && window.story?.snap?.() || null, fix = [];   // the 3D book as a flat picture
  const view = document.createElement('div'); view.className = 'pt-view'; view.style.cssText = `width:${W}px;height:${H}px`;
  const flow = el('pt-flow', view, `top:${-sy}px;width:${W}px`);
  (function walk(from, to) {
    for (const n of from.childNodes) {
      if (n.nodeType === 3) { to.append(document.importNode(n)); continue; }
      if (n.nodeType !== 1 || skip.test(n.tagName) || n.classList.contains('pt')) continue;
      const cs = win.getComputedStyle(n), r = n.getBoundingClientRect(); if (cs.display === 'none') continue;
      if (n.tagName === 'CANVAS' && shot) { shot.id = n.id; shot.className = n.className; shot.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;max-width:none`; to.append(shot); continue; }
      if (cs.position === 'fixed' && (cs.visibility === 'hidden' || +cs.opacity === 0)) continue;
      const c = document.importNode(n, n.namespaceURI.endsWith('svg')); to.append(c);
      if (c.tagName === 'IMG') { c.loading = 'eager'; c.decoding = 'sync'; c.src = n.currentSrc || n.src; c.removeAttribute('srcset'); }
      if (c.style.viewTransitionName) c.style.viewTransitionName = '';
      if (cs.position === 'sticky') fix.push([c, r]);
      if (n.scrollTop) fix.push([c, null, n.scrollTop]);
      if (n.namespaceURI.endsWith('svg')) continue;
      const away = r.height && (r.bottom < -80 || r.top > H + 80);                                                  // off the screen: only its size is kept
      if (away && cs.display === 'block' && cs.position === 'static') { c.style.cssText += `;box-sizing:border-box;height:${r.height}px;padding:0;border:0;overflow:hidden`; continue; }
      walk(n, c);
    }
  })(doc.body, flow);
  const paint = win.getComputedStyle(doc.body).backgroundColor, ground = win.getComputedStyle(doc.documentElement).backgroundColor;
  view.style.background = !/, 0\)$|transparent/.test(paint) ? paint : !/, 0\)$|transparent/.test(ground) ? ground : '#fdfdfc';
  // what sticks to the screen while scrolling is put where it stands now
  const test = el('pt pt-test', document.body); test.append(view);
  for (const [c, r, s] of fix) { if (r) { c.style.position = 'relative'; c.style.top = '0'; const n = c.getBoundingClientRect(), o = view.getBoundingClientRect(); c.style.top = r.top - (n.top - o.top) + 'px'; } if (s) c.dataset.scroll = s; }
  view.remove(); test.remove();
  return view;
}
const settle = box => box.querySelectorAll('[data-scroll]').forEach(n => n.scrollTop = n.dataset.scroll);

/* a slow computer makes the turn a little longer; it never jumps over a part of it */
const play = (ms, draw) => new Promise(done => { let at = 0, was = 0; const tick = now => { at += was ? Math.min(34, now - was) : 0; was = now; const k = clamp(at / ms); draw(k); k < 1 ? requestAnimationFrame(tick) : done(); }; requestAnimationFrame(tick); });
async function corner(c) {
  const { stage, W, H, on } = c, D = Math.hypot(W, H);
  const cast = el('pt-fold', stage), flat = c.top || el('pt-flat', stage), back = el('pt-flat pt-over', stage), glow = el('pt-glow', back);
  if (!c.top) { flat.append(c.view); settle(flat); flat.style.width = W + 'px'; flat.style.height = H + 'px'; }
  back.style.width = W + 'px'; back.style.height = H + 'px';
  const box = [[0, 0], [W, 0], [W, H], [0, H]];
  const cut = (mx, my, nx, ny, side) => {                              // the part of the page on one side of the fold
    const out = [], at = p => ((p[0] - mx) * nx + (p[1] - my) * ny) * side;
    box.forEach((p, i) => { const q = box[(i + 1) % 4], a = at(p), b = at(q); if (a >= 0) out.push(p); if (a * b < 0) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } });
    return out.length ? 'polygon(' + out.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')' : 'polygon(0 0,0 0,0 0)';
  };
  const draw = k => {
    // the corner in the hand: up and in first, then across to the other side of the book
    const px = W - 2.08 * W * k - 2, py = H - Math.sin(Math.PI * Math.min(1, k * 1.08)) * H * (W < 600 ? .3 : .42) * (1 - k * .35) - 2 * (1 - k);
    const dx = W - px, dy = H - py, d = Math.hypot(dx, dy), nx = dx / d, ny = dy / d, mx = (W + px) / 2, my = (H + py) / 2, off = mx * nx + my * ny;
    flat.style.clipPath = cut(mx, my, nx, ny, -1); back.style.clipPath = cut(mx, my, nx, ny, 1);
    back.style.transform = `matrix(${1 - 2 * nx * nx},${-2 * nx * ny},${-2 * nx * ny},${1 - 2 * ny * ny},${2 * nx * off},${2 * ny * off})`;
    const turn = `rotate(${Math.atan2(ny, nx)}rad)`, r = Math.min(170, d * .5);
    glow.style.cssText = `width:${r}px;height:${2 * D}px;left:${mx}px;top:${my - D}px;transform-origin:0 50%;transform:${turn}`;
    cast.style.cssText = `width:${Math.min(W * .4, d * .55)}px;height:${2 * D}px;left:${mx}px;top:${my - D}px;transform-origin:0 50%;transform:${turn};opacity:${clamp(d / 160) * (1 - clamp((k - .85) / .15))}`;
  };
  draw(on ? 0 : 1); await c.show(); sound.turn();
  await play(1200, t => draw(on ? .55 * soft(t) + .45 * smooth(t) : 1 - smooth(1 - (1 - t) ** 1.5)));
}

/* ================= go ================= */
const numberOf = url => { const f = new URL(url).pathname.split('/').pop(), i = CHAPTERS.findIndex(c => c.p.split('/').pop() === f); return i + 1; };   // 0 = the homepage
const known = url => { const u = new URL(url); return u.origin === location.origin && (numberOf(url) > 0 || u.pathname === new URL(here).pathname || u.pathname === new URL(here).pathname + 'index.html'); };
/* the homepage at its first screen can lie in a frame like any chapter; its later screens (the author, the contact form) belong to the story and cannot */
const later = url => !numberOf(url) && new URL(url).hash.length > 1;
export function warm(url) { url = new URL(url, location.href).href.replace(/#hero$/, ''); if (!busy && known(url) && !later(url) && url.split('#')[0] !== location.href.split('#')[0]) under(url); }
export async function turnTo(url) {
  url = new URL(url, location.href).href.replace(/#hero$/, '');
  if (busy) return; if (!known(url) || later(url)) return location.assign(url);
  busy = true;
  const W = root.clientWidth, H = innerHeight, from = numberOf(location.href), to = numberOf(url), on = to > from;
  const next = under(url), F = next.frame;                               // as wide as the window: a page with a scroll bar has its own in there, one without it uses all of it
  if (!await Promise.race([next.ready, frames(2500)])) { sessionStorage.setItem('turned', ''); return location.assign(url); }           // a slow line: the page simply opens
  const stage = el('pt pt-stage', document.body); stage.setAttribute('aria-hidden', 'true'); stage.style.opacity = '.001';   // not visibility: parts of the homepage set their own, and the flowers flashed over the book
  F.style.cssText = `width:${innerWidth}px;height:${H}px;left:0;opacity:.001`;                                   // in its place but not to be seen: it gets drawn now, not in the middle of the turn
  const view = on ? copy(document) : null;
  const show = async () => {
    await Promise.all([...stage.querySelectorAll('img')].map(i => i.complete ? 0 : i.decode().catch(() => {})));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    stage.style.opacity = '';                                                                        // it looks just like the page behind it: time to get it drawn
    F.style.opacity = '1';                                                             // forwards: under the leaf, above the old page. Backwards: it is the leaf
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30))));
  };
  try { await corner({ stage, view, top: on ? null : F, W, H, on, show }); } catch (e) { console.error(e); }
  F.style.cssText = `width:${innerWidth}px;height:${H}px;left:0;z-index:9002`;
  try { sessionStorage.setItem('turned', '1'); } catch {}
  location.assign(url);
}
addEventListener('pageshow', e => { if (e.persisted) { busy = false; waiting?.frame.remove(); waiting = null; document.querySelectorAll('.pt').forEach(n => n.remove()); } });   // the browser's own Back
