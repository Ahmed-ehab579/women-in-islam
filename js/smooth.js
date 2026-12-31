// Soft scrolling for the reading pages: the page glides after the wheel or the trackpad and slows down gently.
// Fingers on a phone, the keyboard, the scroll bar and links keep the browser's own scrolling. Off for readers who ask for less motion.
const SOFT = 4.5;                                                   // smaller = slower and softer (4.5 chosen by the user, 10 is quick)
const calm = matchMedia('(prefers-reduced-motion: reduce)'), root = document.documentElement;
let at = 0, to = 0, raf = 0, last = 0;

const end = () => root.scrollHeight - innerHeight;
const stop = () => { cancelAnimationFrame(raf); raf = 0; };
// a panel or list under the pointer that can still scroll keeps the wheel for itself
function inner(e) {
  for (let n = e.target; n instanceof Element && n !== document.body && n !== root; n = n.parentElement) {
    if (n.scrollHeight <= n.clientHeight + 1) continue;
    const s = getComputedStyle(n); if (!/auto|scroll/.test(s.overflowY)) continue;
    if (s.overscrollBehaviorY !== 'auto' || (e.deltaY > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0)) return true;
  }
}
function step(now) {
  if (Math.abs(scrollY - at) > 2) return stop();                   // something else moved the page: let it
  const dt = Math.max(0, Math.min(50, now - last)) / 1000; last = now;
  to = Math.max(0, Math.min(end(), to));
  at += (to - at) * (1 - Math.exp(-SOFT * dt));                    // the same speed on 60 and 120 Hz screens
  if (Math.abs(to - at) < .4) at = to;
  scrollTo({ top: at, behavior: 'instant' });
  raf = at === to ? 0 : requestAnimationFrame(step);
}
addEventListener('wheel', e => {
  if (calm.matches || e.defaultPrevented || !e.cancelable || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  if (getComputedStyle(root).overflowY === 'hidden' || getComputedStyle(document.body).overflowY === 'hidden' || inner(e)) return stop();
  e.preventDefault();
  if (!raf) at = to = scrollY;
  to = Math.max(0, Math.min(end(), to + e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1)));
  if (!raf && Math.abs(to - at) > .4) { last = performance.now(); raf = requestAnimationFrame(step); }
}, { passive: false });
for (const t of ['pointerdown', 'click', 'keydown', 'touchstart']) addEventListener(t, stop, { passive: true, capture: true });
