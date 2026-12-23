// Page-turn sound: soft paper when a leaf of the book turns, softer still when the cover opens or closes.
// A browser keeps a page silent until the visitor has pressed, tapped or typed something, so the sound
// starts working from that first touch. Nothing here is needed to read the site.
const FLIPS = ['assets/audio/flip-a.m4a', 'assets/audio/flip-b.m4a', 'assets/audio/flip-c.m4a'];

let ctx = null, buffers = [], last = -1, ready = false;
async function unlock() {
  removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); removeEventListener('touchend', unlock);
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  try { await ctx.resume(); } catch (e) { return; }
  buffers = await Promise.all(FLIPS.map(async u => {
    try { return await ctx.decodeAudioData(await (await fetch(u)).arrayBuffer()); } catch (e) { return null; }
  }));
  ready = true;
}
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock); addEventListener('touchend', unlock);
// silent while the tab is in the background
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

/* a paper sound, rounded off: the sharp top is filtered away, it fades in and out, and it is played a little slow */
function play(volume, rate) {
  if (!ready || ctx.state !== 'running') return;
  const ok = buffers.map((b, i) => b ? i : -1).filter(i => i >= 0);
  if (!ok.length) return;
  let i = ok[Math.floor(Math.random() * ok.length)]; if (ok.length > 1 && i === last) i = ok[(ok.indexOf(i) + 1) % ok.length];
  last = i;
  const s = ctx.createBufferSource(), soft = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  s.buffer = buffers[i]; s.playbackRate.value = rate * (.97 + Math.random() * .06);
  soft.type = 'lowpass'; soft.frequency.value = 2800; soft.Q.value = .4;
  const len = buffers[i].duration / s.playbackRate.value;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + .12); g.gain.setValueAtTime(volume, t + Math.max(.12, len - .35)); g.gain.linearRampToValueAtTime(0, t + len);
  s.connect(soft); soft.connect(g); g.connect(ctx.destination); s.start(t);
}

export const sound = {
  flip() { play(.26, .9); },       // a leaf of the book turns
  cover() { play(.15, .8); },      // the cover opens or closes: lower and quieter
};
