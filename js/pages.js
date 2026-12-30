// The printed content of the open pages, drawn on canvases in Figma's own page coordinates (576 x 755.39),
// so the ink belongs to the paper and bends with it when a page turns. Also the back cover.
// Every string is here: one language swap = one file.

import { CHAPTERS } from './chapters.js';
import { t, lang } from './words.js';
export { CHAPTERS };

export const PAGE_W = 576, PAGE_H = 755.387;
const SERIF = '"EB Garamond", Georgia, serif', SANS = 'Manrope, system-ui, sans-serif';
const HEAD = '#5e3d32', INK = '#4d4845', PRIMARY = '#953d25', TITLE = '#4a2a20', MUTED = '#6d6763';

export const SUMMARY = {
  kicker: t('Book Summary'),
  title: t('What’s it about ?'),
  body: t('A conference, a bold claim, and the question that started this book. What do religious texts say about women’s rights, and how have custom and interpretation shaped the answers? The chapters that follow explore those questions through marriage, inheritance, and the veil.'),
};
export const BACK = {
  label: t('About the book'),
  hook: t('Three traditions. One question. What do the texts really say about women?'),
  blurb: t('Comparing the Bible, the Talmud and the Qur’an on Eve, education, marriage, divorce, inheritance and the veil, this short, clear study separates long-held myths from what the scriptures actually teach.'),
  authorLabel: t('About the author'),
  author: 'Dr. Sherif Abdel Azeem',
  bio: t('Received his Ph.D. in Electrical and Computer Engineering from Queen’s University, Kingston, Ontario, in 1995, with research in pattern recognition and machine learning. He is the founder and chairman of Resala, an Egyptian charitable NGO.'),
};

const url = n => new URL('../assets/book/' + n, import.meta.url).href;
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function loadArt() {
  await Promise.all(['400 40px "EB Garamond"', '500 40px "EB Garamond"', '600 40px "EB Garamond"', 'italic 500 40px "EB Garamond"',
    '400 40px Manrope', '500 40px Manrope', '600 40px Manrope'].map(f => document.fonts.load(f)));
  const names = { leaf: 'deco-a', berries: 'deco-b', cloud: 'deco-c', blossom: 'blossom' };
  const art = {};
  await Promise.all(Object.entries(names).map(async ([k, f]) => { art[k] = await load(url('qb/' + f + '.webp')); }));
  art.author = await load(url('author.webp'));
  return art;
}

function make(w, h, k) {
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext('2d'); x.scale(k, k);
  return [c, x];
}

// CSS-like line box: baseline = top + half-leading + ascent
const GA = [1.007, .298], MA = [1.066, .3];
const base = (top, L, F, m) => top + (L - (m[0] + m[1]) * F) / 2 + m[0] * F;
function lines(x, text, maxW) {
  const out = []; let line = '';
  for (const w of text.split(' ')) {
    const t = line ? line + ' ' + w : w;
    if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
function para(x, text, left, top, maxW, L, F, m) {
  lines(x, text, maxW).forEach((l, i) => x.fillText(l, left, base(top + i * L, L, F, m)));
  return top + lines(x, text, maxW).length * L;
}
/* the phone's own type (bigger, Garamond throughout, one left edge); wide screens keep what they had */
const phone = () => innerWidth / innerHeight < .9;
const font = (x, spec, spacing = 0) => { x.font = spec; x.letterSpacing = spacing + 'px'; };

/* one watercolour: box in page px, opacity, mirrored, rotation (degrees) */
function deco(x, img, [dx, dy, w, h], alpha, { flip = false, rot = 0 } = {}) {
  x.save(); x.globalAlpha = alpha; x.translate(dx + w / 2, dy + h / 2);
  if (rot) x.rotate(rot * Math.PI / 180);
  if (flip) x.scale(-1, 1);
  const k = rot ? .82 : 1;                       // a rotated picture sits inside its bounding box
  const r = Math.min(w * k / img.width, h * k / img.height);
  x.drawImage(img, -img.width * r / 2, -img.height * r / 2, img.width * r, img.height * r);
  x.restore();
}

function paper(x, side) {
  const g = x.createLinearGradient(0, 0, PAGE_W, 0);
  const stops = side === 'left'
    ? [[0, '#f0f0ee'], [.07, '#fcfcfb'], [.55, '#fefefd'], [.88, '#f4f4f3'], [.97, '#e6e6e4'], [1, '#cbcbc9']]
    : [[0, '#c4c4c2'], [.012, '#d9d9d7'], [.055, '#efefee'], [.14, '#fdfdfc'], [.85, '#fefefd'], [1, '#f4f4f2']];
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  x.fillStyle = g; x.fillRect(0, 0, PAGE_W, PAGE_H);
}

// the decorations of the right-hand page (same on the summary and the chapter page)
function rightDecos(x, a, leaves = true) {
  deco(x, a.cloud, [-133, -54, 443, 245], .19);
  deco(x, a.cloud, [150, 93, 443, 245], .16);
  deco(x, a.cloud, [385, 313, 293, 162], .2);
  deco(x, a.cloud, [12, 369, 446, 247], .15);
  deco(x, a.cloud, [-120, 558, 371, 205], .14);
  deco(x, a.cloud, [328, 647, 333, 190], .27);
  if (!leaves) return;
  deco(x, a.leaf, [534, 202, 61, 94], .22, { flip: true });
  deco(x, a.leaf, [89, 475, 61, 94], .22);
}

function summaryPage(x, a) {
  rightDecos(x, a, !phone());
  deco(x, a.blossom, [284, 629, 73, 72], .18);
  const L = 61.5;
  if (phone()) {
    x.fillStyle = PRIMARY; font(x, `400 22px ${SERIF}`, -.66); x.fillText(SUMMARY.kicker, L, base(217, 18, 22, GA));
    x.fillStyle = TITLE; font(x, `500 35.55px ${SERIF}`, -1.12); x.fillText(SUMMARY.title, L, base(246, 40.5, 35.55, GA));
    x.fillStyle = '#2f2c2a'; font(x, `400 24.9px ${SERIF}`); para(x, SUMMARY.body, L, 320, 471, 38.4, 24.9, GA);
    return;
  }
  x.fillStyle = PRIMARY; font(x, `400 20px ${SERIF}`, -.6); x.fillText(SUMMARY.kicker, L, base(220.5, 16, 20, GA));
  x.fillStyle = TITLE; font(x, `500 38px ${SERIF}`, -1.14); x.fillText(SUMMARY.title, L, base(248.5, 39.5, 38, GA));
  // the same letter as the chapter page after it, with the phone's open line spacing
  x.fillStyle = '#5a5755'; font(x, `400 22px ${SERIF}`); para(x, SUMMARY.body, L, 320, 471, 34, 22, GA);
}

/* where each title sits on the contents page (page px): two columns, nine rows */
export const ENTRY = i => ({ x: 40.5 + (i < 9 ? 0 : 1) * 275, y: 170.2 + (i % 9) * 61 });

function contentsPage(x, a, selected, hover) {
  deco(x, a.cloud, [1, 139, 371, 212], .2);
  deco(x, a.cloud, [215, -2, 371, 212], .19);
  deco(x, a.cloud, [-105, 516, 518, 296], .2);
  // the leaves and the berries are not printed: they are HTML over the page, so they can move
  x.fillStyle = HEAD; font(x, `500 32px ${SERIF}`, -.64); x.fillText(t('Contents'), 41, base(91, 32, 32, GA));
  CHAPTERS.forEach(({ t: name }, i) => {
    const { x: cx, y: top } = ENTRY(i), on = i === selected, lit = on || i === hover, n = String(i + 1).padStart(2, '0');
    const title = base(top + (on ? .9 : 0), on ? 22 : 19, 20, GA);
    x.fillStyle = lit ? PRIMARY : INK; font(x, `${on ? 600 : 500} 20px ${SERIF}`);
    x.fillText(name, cx + 24, title);
    const cap = x.measureText('H').actualBoundingBoxAscent;
    // the small number sits half way up the title's capitals
    x.fillStyle = lit ? PRIMARY : MUTED; font(x, `500 ${on ? 12.8 : 11}px ${SANS}`);
    x.fillText(n, cx, title - (cap - x.measureText('0').actualBoundingBoxAscent) / 2);
  });
}

/* The chapter's words are their own transparent layer over the right-hand page, so they can fade from one
   chapter to the next without repainting the paper. Box in page px: */
export const INK_BOX = { x: 40, y: 100, w: 520, h: 560 };
export const inkEnd = { y: 0 };   // where the chapter's last line ends (page px), so the link can sit right under it
/* the phone's 'Read the chapter' is printed on the page itself, so it turns with it. It stands in one place on every
   page: under the longest summary. The link in the HTML lies over it, unseen, and takes the tap. */
function linkPlace(x) {
  if (inkEnd.low) return inkEnd.low;
  x.save(); x.globalAlpha = 0;
  CHAPTERS.forEach(c => {
    font(x, `500 19px ${SERIF}`); const timeW = x.measureText(t('{n} min read', { n: c.m })).width;
    font(x, `500 35.55px ${SERIF}`, -1.12); const after = para(x, c.t, 61.5, 262.9, 471 - timeW - 14, 50.6, 35.55, GA);
    font(x, `400 24.9px ${SERIF}`); inkEnd.low = Math.max(inkEnd.low || 0, para(x, c.s, 61.5, after + 22.3, 471, 38.4, 24.9, GA));
  });
  x.restore();
  return inkEnd.low;
}
function drawLink(x) {
  const top = linkPlace(x) + 28, words = t('Read the chapter'); font(x, `600 22.6px ${SERIF}`);
  const more = lang === 'en' ? 0 : x.measureText(words).width - x.measureText('Read the chapter').width, left = 340 - more;      // it ends in the same place in every language
  x.fillStyle = PRIMARY; x.fillText(words, left, base(top + 8.5, 27, 22.6, GA));
  x.save(); x.translate(left + more + 164, top + 14.5 + 8.5); x.scale(1.34, 1.34); x.translate(4, 4 - 8.5);
  x.fill(new Path2D('M0 5.1V3.72H11.13L8.26.85L9.11 0L13.52 4.41L9.11 8.83L8.26 7.98L11.14 5.1H0Z'));
  x.restore();
  x.fillStyle = '#4d4845'; x.fillRect(left, top + 43, 188 + more, 1);
}
/* wide screens: the link stands in one place on every page, under the longest summary */
const DESK = { L: 118, W: 379, num: 134, title: 233, link: 24 };
const deskTitle = (x, t) => { font(x, `500 47px ${SERIF}`, -1.41); return para(x, t, DESK.L, DESK.title, DESK.W, 48.9, 47, GA); };
function deskLow(x) {
  if (inkEnd.desk) return inkEnd.desk;
  x.save(); x.globalAlpha = 0; let low = 0;
  for (const c of CHAPTERS) { const after = deskTitle(x, c.t); font(x, `400 21px ${SERIF}`); low = Math.max(low, para(x, c.s, DESK.L, after + 26, DESK.W, 30.5, 21, GA)); }
  x.restore(); inkEnd.link = low + DESK.link;
  return inkEnd.desk = low;
}
export function drawChapterInk(canvas, k, i) {
  const x = canvas.getContext('2d'), c = CHAPTERS[i];
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height);
  x.setTransform(k, 0, 0, k, -INK_BOX.x * k, -INK_BOX.y * k);
  if (phone()) {
    const L = 61.5, RIGHT = 532.5;   // the same left edge as the summary: 61.5 page px = 43 design px
    // sizes and baselines from the Figma frame (Section 6), in page px
    x.fillStyle = PRIMARY; font(x, `400 129.3px ${SERIF}`, -7); x.fillText(String(i + 1).padStart(2, '0'), 51.5, 232.8);
    font(x, `500 19px ${SERIF}`);
    const time = t('{n} min read', { n: c.m }), timeW = x.measureText(time).width;
    x.fillStyle = HEAD; font(x, `500 35.55px ${SERIF}`, -1.12);
    const after = para(x, c.t, L, 262.9, RIGHT - L - timeW - 14, 50.6, 35.55, GA);
    x.fillStyle = MUTED; font(x, `500 19px ${SERIF}`);
    x.fillText(time, 527 - timeW, 300);   // ends where 'Read the chapter' ends
    x.fillStyle = '#2f2c2a'; font(x, `400 24.9px ${SERIF}`);
    inkEnd.y = para(x, c.s, L, after + 22.3, RIGHT - L, 38.4, 24.9, GA);
    drawLink(x);
    return;
  }
  // wide screens (Figma 178:1616): a pale 100px number, a 47px title, a 21px text (sizes from the user, 2026-12-30), and the reading time on the same line as 'Read the chapter'
  const top = deskLow(x) + DESK.link;
  x.save(); x.globalAlpha = .28; x.fillStyle = PRIMARY; font(x, `400 100px ${SERIF}`, -6); x.fillText(String(i + 1).padStart(2, '0'), DESK.L - 3, base(DESK.num, 80, 100, GA)); x.restore();
  x.fillStyle = HEAD; const after = deskTitle(x, c.t);
  x.fillStyle = '#5a5755'; font(x, `400 21px ${SERIF}`); para(x, c.s, DESK.L, after + 26, DESK.W, 30.5, 21, GA);
  const time = t('{n} min read', { n: c.m }); x.fillStyle = MUTED; font(x, `500 12.5px ${SANS}`); x.fillText(time, DESK.L + DESK.W - x.measureText(time).width, base(top + 10, 23, 18, GA));
}

function chapterPage(x, a) {
  deco(x, a.cloud, [-133, -54, 443, 245], .19);
  deco(x, a.cloud, [150, 93, 443, 245], .16);
  deco(x, a.cloud, [385, 313, 293, 162], .2);
  deco(x, a.cloud, [12, 369, 446, 247], .15);
  deco(x, a.cloud, [19, 532, 371, 205], .14);
  deco(x, a.cloud, [291, 604, 333, 190], .19);
  deco(x, a.blossom, [467, 656, 73, 72], .18);
}

/* kind: 'contents' | 'summary' | 'chapter'; canvas is reused when the chosen chapter changes */
export function drawPage(art, kind, k, selected = 0, canvas, hover = -1) {
  let c = canvas, x;
  if (c) { x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); }
  else [c, x] = make(PAGE_W, PAGE_H, k);
  paper(x, kind === 'contents' ? 'left' : 'right');
  if (kind === 'summary') summaryPage(x, art);
  if (kind === 'contents') contentsPage(x, art, selected, hover);
  if (kind === 'chapter') chapterPage(x, art);
  return c;
}

// ---------- back cover (435 x 563 design units, "Option B": author first) ----------
export const BACK_W = 435, BACK_H = 563;

function lattice(x, w, h) {
  x.strokeStyle = '#b9b9b9'; x.lineWidth = .8;
  for (let oy = 0; oy < h; oy += 60) for (let ox = 0; ox < w; ox += 60) {
    x.save(); x.translate(ox, oy); x.beginPath(); x.rect(15, 15, 30, 30);
    x.save(); x.translate(30, 30); x.rotate(Math.PI / 4); x.rect(-15, -15, 30, 30); x.restore();
    [[0, 9, 9, 0], [51, 0, 60, 9], [60, 51, 51, 60], [9, 60, 0, 51], [30, 0, 30, 8.8], [30, 51.2, 30, 60], [0, 30, 8.8, 30], [51.2, 30, 60, 30]]
      .forEach(([a, b, c, d]) => { x.moveTo(a, b); x.lineTo(c, d); });
    x.stroke(); x.restore();
  }
}

/* The author block is its own layer (y 250..475) so it can fill in while the camera moves closer. */
export const AUTHOR_BOX = { y: 262, h: 213 };

export function drawBackBase(k) {
  const [c, x] = make(BACK_W, BACK_H, k);
  x.fillStyle = '#f2eee9'; x.fillRect(0, 0, BACK_W, BACK_H);
  const ew = BACK_W * .62, eh = BACK_H * .58;
  const [pc, p] = make(ew, eh, k); lattice(p, ew, eh);
  p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'destination-in';
  p.translate(pc.width, 0); p.scale(1.2 * pc.width, pc.height);
  const g = p.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(.3, '#000'); g.addColorStop(.75, 'rgba(0,0,0,0)');
  p.fillStyle = g; p.fillRect(-1, 0, 1, 1);
  x.globalAlpha = .55; x.drawImage(pc, BACK_W - ew, 0, ew, eh); x.globalAlpha = 1;

  const L = 38, IW = BACK_W - 76; let y = 40;
  x.fillStyle = '#8e4433'; font(x, `600 9.5px ${SANS}`, 1.5); x.fillText(BACK.label.toUpperCase(), L, base(y, 9.5, 9.5, MA)); y += 21.5;
  x.fillStyle = '#1f1f1f'; font(x, `italic 500 25px ${SERIF}`); y = para(x, BACK.hook, L, y, IW, 30, 25, GA) + 14;
  x.fillStyle = '#3d3d3d'; font(x, `400 13px ${SERIF}`); y = para(x, BACK.blurb, L, y, IW, 20.15, 13, GA) + 22;
  x.fillStyle = '#a5533f'; x.fillRect(L, y, 44, 1.5);
  x.fillRect(0, BACK_H * .86, BACK_W, BACK_H * .14);
  const bx = BACK_W - 22 - 86, by = BACK_H - 13 - 52;
  x.fillStyle = '#fff'; x.fillRect(bx, by, 86, 52); x.fillStyle = '#111';
  for (let ox = 0; ox < 74; ox += 11) [[0, 1], [2, 4], [5, 6], [8, 9]].forEach(([a, b]) => { const w = Math.min(b, 74 - ox) - a; if (w > 0) x.fillRect(bx + 6 + ox + a, by + 5, w, 32); });
  x.fillStyle = '#333'; font(x, `500 6.5px ${SANS}`, .26); x.textAlign = 'center'; x.fillText('ISBN PLACEHOLDER', bx + 43, base(by + 40, 8, 6.5, MA)); x.textAlign = 'left';
  return c;
}

const clamp = v => Math.max(0, Math.min(1, v));

/* f = 0..1: the photo develops in place (fades up, sharpens, settles), then the words take their ink one after another */
export function drawAuthor(art, canvas, k, f) {
  const x = canvas.getContext('2d');
  x.setTransform(k, 0, 0, k, 0, -AUTHOR_BOX.y * k);
  x.clearRect(0, AUTHOR_BOX.y, BACK_W, AUTHOR_BOX.h);
  const L = 38, top = 280, iw = 104, ih = 122, img = art.author;
  const t = clamp(f / .55), e = t * t * (3 - 2 * t);          // slow in, slow out
  if (e > 0) {
    const zoom = 1.08 - .08 * e, blur = 5 * (1 - e) * k, pad = 12 * (1 - e);   // drawn a little past its frame so the blur has no soft edge
    const s = Math.max(iw / img.width, ih / img.height) * zoom, sw = (iw + 2 * pad) / s, sh = (ih + 2 * pad) / s;
    x.save(); x.beginPath(); x.rect(L, top, iw, ih); x.clip();
    x.globalAlpha = e;
    x.filter = `grayscale(1) contrast(1.05)${blur > .3 ? ` blur(${blur.toFixed(1)}px)` : ''}`;
    x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, L - pad, top - pad, iw + 2 * pad, ih + 2 * pad);
    x.restore();
  }

  // the text: every word goes from faint to full ink, in reading order
  const tx = L + iw + 16, tw = BACK_W - 38 - tx;
  const items = [];
  const add = (str, spec, spacing, color, left, t, maxW, lh, F, m) => {
    font(x, spec, spacing);
    lines(x, str, maxW).forEach((line, i) => {
      let at = left;
      line.split(' ').forEach(w => { items.push({ w, at, y: base(t + i * lh, lh, F, m), spec, spacing, color }); at += x.measureText(w + ' ').width; });
    });
  };
  add(BACK.authorLabel.toUpperCase(), `600 9.5px ${SANS}`, 1.5, '#8e4433', tx, top, 300, 9.5, 9.5, MA);
  add(BACK.author, `600 17px ${SERIF}`, 0, '#1f1f1f', tx, top + 15.5, 300, 20.4, 17, GA);
  add(BACK.bio, `400 12px ${SERIF}`, 0, '#3d3d3d', tx, top + 42, tw, 18, 12, GA);
  const front = clamp((f - .15) / .85) * (items.length + 6);
  items.forEach((it, i) => {
    font(x, it.spec, it.spacing); x.fillStyle = it.color;
    x.globalAlpha = .84 * clamp((front - i) / 6) + (f > .02 ? .16 * clamp((f - .02) / .1) : 0);
    x.fillText(it.w, it.at, it.y);
  });
  x.globalAlpha = 1;
}
