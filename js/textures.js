// Draws every surface of the book on 2D canvases: front (Direction 1), back (Option B), spine,
// endpapers and pages. Text stays sharp at any size and one language swap = new strings here.

export const C = {
  cream: '#f7f1e8', paper: '#fbf7ef', terra: '#a5533f', terraD: '#8e4433', ink: '#1f1f1f', text: '#3d3d3d',
  serif: '"EB Garamond", Georgia, serif', sans: 'Manrope, system-ui, sans-serif',
};

export const COPY = {
  title: ['WOMEN', 'IN ISLAM'],
  sub: 'versus Women in the Judaeo-Christian Tradition',
  myth: 'The Myth & the Reality',
  author: 'Dr. Sherif Abdel Azeem',
  aboutBook: 'About the book',
  hook: 'Three traditions. One question. What do the texts really say about women?',
  blurb: 'Comparing the Bible, the Talmud and the Qur’an on Eve, education, marriage, divorce, inheritance and the veil, this short, clear study separates long-held myths from what the scriptures actually teach.',
  aboutAuthor: 'About the author',
  bio: 'Received his Ph.D. in Electrical and Computer Engineering from Queen’s University, Kingston, Ontario, in 1995, with research in pattern recognition and machine learning. He is the founder and chairman of Resala, an Egyptian charitable NGO.',
};

const asset = name => new URL('../assets/book/' + name, import.meta.url).href;

export async function loadAssets() {
  await Promise.all([
    '600 100px "EB Garamond"', '500 100px "EB Garamond"', '400 100px "EB Garamond"', 'italic 400 100px "EB Garamond"',
    '600 100px Manrope', '500 100px Manrope',
  ].map(f => document.fonts.load(f)));
  const img = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const [front, author] = await Promise.all([img(asset('cover-front.webp')), img(asset('author.webp'))]);
  return { front, author };
}

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

function font(ctx, spec, spacing = 0) { ctx.font = spec; ctx.letterSpacing = spacing + 'px'; }

function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); line = w; y += lh; } else line = t;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lh;
}

// 8-point star lattice, faded from one corner
function pattern(ctx, w, h, cell, color, fadeFrom, lw = 1.4) {
  const [pc, p] = canvas(w, h);
  p.strokeStyle = color; p.lineWidth = lw;
  const s = cell / 60;
  for (let y = 0; y < h + cell; y += cell) for (let x = 0; x < w + cell; x += cell) {
    p.save(); p.translate(x, y); p.scale(s, s); p.beginPath();
    p.rect(15, 15, 30, 30);
    p.save(); p.translate(30, 30); p.rotate(Math.PI / 4); p.rect(-15, -15, 30, 30); p.restore();
    p.moveTo(0, 9); p.lineTo(9, 0); p.moveTo(51, 0); p.lineTo(60, 9); p.moveTo(60, 51); p.lineTo(51, 60); p.moveTo(9, 60); p.lineTo(0, 51);
    p.moveTo(30, 0); p.lineTo(30, 8.8); p.moveTo(30, 51.2); p.lineTo(30, 60); p.moveTo(0, 30); p.lineTo(8.8, 30); p.moveTo(51.2, 30); p.lineTo(60, 30);
    p.restore(); p.stroke();
  }
  if (fadeFrom) {
    const [fx, fy, r] = fadeFrom;
    const g = p.createRadialGradient(fx, fy, 0, fx, fy, r);
    g.addColorStop(0, '#000'); g.addColorStop(.45, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    p.globalCompositeOperation = 'destination-in'; p.fillStyle = g; p.fillRect(0, 0, w, h);
  }
  ctx.drawImage(pc, 0, 0);
}

function band(ctx, W, H, cq) { ctx.fillStyle = C.terra; ctx.fillRect(0, H - 11 * cq, W, 11 * cq); }

// ---------- front: the original white cover, unchanged ----------
// Drawn 2x from the original artwork. Only fix: the "c" in "Azcem" is covered by the "e" glyph next to it, so it reads "Azeem".
export function drawFront(a, k = 2) {
  const [c, x] = canvas(870 * k, 1126 * k);
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(a.front, 0, 0, 870 * k, 1126 * k);
  x.drawImage(a.front, 541.6, 1040, 11.4, 21, 530.3 * k, 1040 * k, 11.4 * k, 21 * k);
  return c;
}

// CSS-like baseline for a line box: top + half-leading + ascent
const GA = [1.007, .298], MA = [1.066, .3];
const base = (top, L, F, m) => top + (L - (m[0] + m[1]) * F) / 2 + m[0] * F;
function wrapL(ctx, text, x, top, maxW, L, F, m) {
  const words = text.split(' '); let line = '', y = top;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, base(y, L, F, m)); line = w; y += L; } else line = t;
  }
  if (line) { ctx.fillText(line, x, base(y, L, F, m)); y += L; }
  return y;
}
// star lattice exactly as the SVG <pattern> in layouts/09 (60px cells, #b9b9b9, .8 stroke)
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

// ---------- back: Option B, same layout as layouts/09-book-cover (435 x 563 drawn at 4x) ----------
export function drawBack(a) {
  const k = 4, PW_ = 435, PH_ = 563, [c, x] = canvas(PW_ * k, PH_ * k);
  x.scale(k, k);
  x.fillStyle = '#fdfdfd'; x.fillRect(0, 0, PW_, PH_);
  // pattern block: right 0, top 0, 62% x 58%, opacity .55, radial mask (120% 100% at 100% 0, #000 30% -> transparent 75%)
  const ew = PW_ * .62, eh = PH_ * .58;
  const [pc, p] = canvas(ew * k, eh * k); p.scale(k, k); lattice(p, ew, eh);
  p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'destination-in';
  p.translate(ew * k, 0); p.scale(1.2 * ew * k, eh * k);
  const g = p.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(.3, '#000'); g.addColorStop(.75, 'rgba(0,0,0,0)');
  p.fillStyle = g; p.fillRect(-1, 0, 1, 1);
  x.globalAlpha = .55; x.drawImage(pc, PW_ - ew, 0, ew, eh); x.globalAlpha = 1;

  const L0 = 38, IW = PW_ - 76; let y = 40;
  const label = (t, lx, top) => { x.fillStyle = '#8e4433'; font(x, `600 9.5px ${C.sans}`, 9.5 * .16); x.fillText(t.toUpperCase(), lx, base(top, 9.5, 9.5, MA)); x.letterSpacing = '0px'; };
  label('About the book', L0, y); y += 9.5 + 12;
  x.fillStyle = '#1f1f1f'; font(x, `italic 500 25px ${C.serif}`);
  y = wrapL(x, 'Three traditions. One question. What do the texts really say about women?', L0, y, IW, 30, 25, GA) + 14;
  x.fillStyle = '#3d3d3d'; font(x, `400 13px ${C.serif}`);
  y = wrapL(x, "Comparing the Bible, the Talmud and the Qur'an on Eve, education, marriage, divorce, inheritance and the veil, this short, clear study separates long-held myths from what the scriptures actually teach.", L0, y, IW, 20.15, 13, GA) + 22;
  x.fillStyle = '#a5533f'; x.fillRect(L0, y, 44, 1.5); y += 1.5 + 20;
  // author row
  const iw = 104, ih = 122, s = Math.max(iw / a.author.width, ih / a.author.height), sw = iw / s, sh = ih / s;
  x.save(); x.filter = 'grayscale(1) contrast(1.05)';
  x.drawImage(a.author, (a.author.width - sw) / 2, (a.author.height - sh) / 2, sw, sh, L0, y, iw, ih); x.restore();
  const tx = L0 + iw + 16, tw = PW_ - 38 - tx; let ty = y;
  label('About the author', tx, ty); ty += 9.5 + 6;
  x.fillStyle = '#1f1f1f'; font(x, `600 17px ${C.serif}`); x.fillText('Dr. Sherif Abdel Azeem', tx, base(ty, 20.4, 17, GA)); ty += 20.4 + 6;
  x.fillStyle = '#3d3d3d'; font(x, `400 12px ${C.serif}`);
  wrapL(x, "Received his Ph.D. in Electrical and Computer Engineering from Queen's University, Kingston, Ontario, in 1995, with research in pattern recognition and machine learning. He is the founder and chairman of Resala, an Egyptian charitable NGO.", tx, ty, tw, 18, 12, GA);
  // band 14%
  x.fillStyle = '#a5533f'; x.fillRect(0, PH_ * .86, PW_, PH_ * .14);
  // barcode: right 22, bottom 13, 86 x 52
  const bx = PW_ - 22 - 86, by = PH_ - 13 - 52;
  x.fillStyle = '#fff'; x.fillRect(bx, by, 86, 52);
  x.fillStyle = '#111';
  for (let ox = 0; ox < 74; ox += 11) [[0, 1], [2, 4], [5, 6], [8, 9]].forEach(([a0, b0]) => { const w0 = Math.min(b0, 74 - ox) - a0; if (w0 > 0) x.fillRect(bx + 6 + ox + a0, by + 5, w0, 32); });
  x.fillStyle = '#333'; font(x, `500 6.5px ${C.sans}`, 6.5 * .04); x.textAlign = 'center';
  x.fillText('ISBN PLACEHOLDER', bx + 43, base(by + 5 + 32 + 3, 8, 6.5, MA)); x.textAlign = 'left';
  return c;
}

// ---------- spine: as layouts/09 (title + author top-to-bottom, band 14%, star mark) ----------
export function drawSpine(ratio, { band = '#a5533f', ink = '#1f1f1f', top = .86 } = {}) {
  const k = 4, PH_ = 563, sw = 435 * ratio, [c, x] = canvas(Math.round(sw * k), PH_ * k);
  x.scale(k, k);
  const g = x.createLinearGradient(0, 0, sw, 0);
  g.addColorStop(0, '#e9e9e9'); g.addColorStop(.3, '#fdfdfd'); g.addColorStop(.7, '#fdfdfd'); g.addColorStop(1, '#e4e4e4');
  x.fillStyle = g; x.fillRect(0, 0, sw, PH_);
  x.fillStyle = band; x.fillRect(0, PH_ * top, sw, PH_ * (1 - top));
  x.save(); x.translate(sw / 2, 24); x.rotate(Math.PI / 2); x.textBaseline = 'middle';
  x.fillStyle = ink; font(x, `600 15px ${C.serif}`, 15 * .08);
  const t = 'WOMAN IN ISLAM'; x.fillText(t, 0, 0); const tw = x.measureText(t).width;
  x.fillStyle = '#555'; font(x, `400 12px ${C.serif}`); x.fillText('Dr. Sherif Abdel Azeem', tw + 18, 0);
  x.restore();
  x.save(); x.translate(sw / 2, PH_ * .965 - 8); x.strokeStyle = '#fff'; x.lineWidth = 1.6 * 16 / 30;
  const r = 8 * 16 / 30; x.strokeRect(-r, -r, r * 2, r * 2); x.rotate(Math.PI / 4); x.strokeRect(-r, -r, r * 2, r * 2); x.restore();
  return c;
}

// ---------- endpaper (inside of the covers) ----------
export function drawEndpaper(W = 1024) {
  const H = Math.round(W * 1126 / 870);
  const [c, x] = canvas(W, H);
  x.fillStyle = C.terra; x.fillRect(0, 0, W, H);
  x.globalAlpha = .35; pattern(x, W, H, W / 7.25, '#e8a58c', null, 1.4);
  return c;
}

// ---------- pages ----------
const BODY = 'At a conference, a speaker suggested that Islam was not the only faith with strict views on women. The room reacted with disbelief, and the author set out to check for himself. Reading the Bible, the Talmud and the Qur’an side by side, this book compares what each tradition actually says about Eve, education, marriage, divorce, inheritance and the veil. The aim is not to attack any faith, but to let the texts speak. Many readers are surprised to find how much the three traditions share, and where they part. ';

export function drawPage(kind, n, ratio, W = 1024) {
  const H = Math.round(W * ratio), m = W * .12;
  const [c, x] = canvas(W, H);
  const g = x.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#efe7da'); g.addColorStop(.06, C.paper); g.addColorStop(1, C.paper);
  x.fillStyle = C.paper; x.fillRect(0, 0, W, H);
  x.fillStyle = g; x.fillRect(0, 0, W, H); // gutter shade on the spine side (left of the texture)
  if (kind === 'blank') return c;
  x.textBaseline = 'alphabetic';
  let y = m * 1.2;
  if (kind === 'title') {
    x.textAlign = 'center'; x.fillStyle = C.ink;
    font(x, `600 ${W * .085}px ${C.serif}`, W * .002); x.fillText('WOMAN IN ISLAM', W / 2, H * .36);
    x.fillStyle = '#555'; font(x, `italic 400 ${W * .034}px ${C.serif}`); x.fillText(COPY.sub, W / 2, H * .36 + W * .08);
    x.fillStyle = C.terra; x.fillRect(W / 2 - W * .05, H * .36 + W * .13, W * .1, 2);
    x.fillStyle = C.ink; font(x, `500 ${W * .03}px ${C.serif}`, W * .006); x.fillText(COPY.author.toUpperCase(), W / 2, H * .36 + W * .21);
    x.textAlign = 'left'; return c;
  }
  if (kind === 'chapter') {
    x.fillStyle = C.terra; font(x, `600 ${W * .022}px ${C.sans}`, W * .006); x.fillText('CHAPTER ' + n, m, y + W * .08);
    x.fillStyle = C.ink; font(x, `500 ${W * .06}px ${C.serif}`); y = wrap(x, ['The Myth of Eve', 'Beyond the Veil', 'Mothers and Daughters'][n % 3], m, y + W * .17, W - m * 2, W * .07);
    y += W * .03;
  }
  x.fillStyle = '#4a4440'; font(x, `400 ${W * .028}px ${C.serif}`);
  const lh = W * .045; let off = (n * 97) % BODY.length; let text = '';
  while (text.length < 1400) { text += BODY.slice(off) + BODY; off = 0; }
  const words = text.split(' '); let line = '', i = 0;
  while (y < H - m * 1.1 && i < words.length) {
    const t = line ? line + ' ' + words[i] : words[i];
    if (x.measureText(t).width > W - m * 2) { x.fillText(line, m, y); y += lh; line = words[i]; } else line = t;
    i++;
  }
  x.fillStyle = '#8a817b'; font(x, `400 ${W * .024}px ${C.serif}`); x.textAlign = 'center'; x.fillText(String(n + 1), W / 2, H - m * .45); x.textAlign = 'left';
  return c;
}
