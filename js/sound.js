// Page-turn sound: soft paper when a page or a leaf of the book turns, softer still when the cover opens or closes.
// A browser keeps a page silent until the visitor has pressed, tapped or typed something, so the sound
// starts working from that first touch. The recordings are made ready before it, because on a chapter page the first
// touch is often the one that turns the page. Nothing here is needed to read the site.
const FLIPS = ['a', 'b', 'c'].map(n => new URL(`../assets/audio/flip-${n}.m4a`, import.meta.url).href);
const AC = window.AudioContext || window.webkitAudioContext, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;

let ctx = null, buffers = [], last = -1, loading = null;
const load = () => loading ||= (async () => {
  if (!AC || !OAC) return;
  const reader = new OAC(1, 1, 44100);
  buffers = await Promise.all(FLIPS.map(async u => {
    try { return await reader.decodeAudioData(await (await fetch(u)).arrayBuffer()); } catch (e) { return null; }
  }));
})();
document.readyState === 'complete' ? load() : addEventListener('load', load);

const TOUCH = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];     // browsers differ in which of these they accept
/* asked for on every touch, not only the first: a phone stops the sound after a call, a locked screen or another app, and it has to be started again */
let tries = 0;
function unlock(e) {
  if (!AC || self !== top) return;
  if (!ctx && e?.target?.closest?.('#head, #pmenu')) return;      // the first start stops the browser for up to a quarter of a second: not while the menu or the language shelf opens. The next press starts it
  load();
  if (ctx && (ctx.state === 'closed' || (ctx.state !== 'running' && e && ++tries > 6))) { ctx.close?.().catch?.(() => {}); ctx = null; }   // it does not come back: a new one
  ctx ||= new AC();
  if (ctx.state === 'running') { tries = 0; return; }
  ctx.resume().catch(() => {});
}
TOUCH.forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));
/* coming from another page of the site, where something was pressed, most browsers let the sound go on without a new touch: so it is ready before the first scroll */
if (navigator.userActivation?.hasBeenActive || document.referrer.startsWith(location.origin)) document.readyState === 'complete' ? unlock() : addEventListener('load', () => unlock());
addEventListener('pageshow', e => { if (e.persisted && ctx) ctx.resume().catch(() => {}); });
// silent while the tab is in the background
document.addEventListener('visibilitychange', () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });

/* a paper sound, rounded off: the sharp top is filtered away, it fades in and out, and it is played a little slow */
async function play(volume, rate, most = 9) {
  if (!ctx) return;
  const asked = performance.now(), late = new Promise(r => setTimeout(r, 700));
  await Promise.race([Promise.all([load(), ctx.state === 'running' || ctx.resume().catch(() => {})]), late]);
  if (ctx.state !== 'running' || performance.now() - asked > 750) return;         // too late: better silent than out of step
  const ok = buffers.map((b, i) => b ? i : -1).filter(i => i >= 0);
  if (!ok.length) return;
  let i = ok[Math.floor(Math.random() * ok.length)]; if (ok.length > 1 && i === last) i = ok[(ok.indexOf(i) + 1) % ok.length];
  last = i;
  const s = ctx.createBufferSource(), soft = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  s.buffer = buffers[i]; s.playbackRate.value = rate * (.97 + Math.random() * .06);
  soft.type = 'lowpass'; soft.frequency.value = 2800; soft.Q.value = .4;
  const len = Math.min(most, buffers[i].duration / s.playbackRate.value);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + .12); g.gain.setValueAtTime(volume, t + Math.max(.12, len - .35)); g.gain.linearRampToValueAtTime(0, t + len);
  s.connect(soft); soft.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + len);
}

export const sound = {
  flip() { play(.26, .9); },         // a leaf of the book turns
  cover() { play(.15, .8); },        // the cover opens or closes: lower and quieter
  turn() { play(.3, .95, 1.2); },    // a whole page is folded over (js/page-turn.js): it has faded out before the next page opens
};
