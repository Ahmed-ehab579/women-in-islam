// One 3D book for the whole story: closed hardback, open spread (the Figma mockup), a turning leaf,
// and the back cover. Units are Figma pixels: at depth 0, one unit = one design pixel on screen.
import * as THREE from 'three';
import { loadAssets, drawFront } from './textures.js';
import { loadArt, drawPage, drawChapterInk, drawBackBase, drawAuthor, BACK_W, BACK_H, AUTHOR_BOX, INK_BOX, PAGE_W, PAGE_H, inkEnd, CHAPTERS } from './pages.js';

export const CW = 590, CH = 763.6;        // closed cover, the ratio of the artwork (870 x 1126)
const BW = 607, BH = 724;                 // open boards, as drawn in Figma
const BT = 8;                             // board thickness
const BHX = PAGE_H + 17;                  // boards around an unturned book: they overhang the pages
const TURN_IN = 13;                       // how far the cover's wrap folds in over the board
const PW = PAGE_W;
const TOP = 12.6;                         // z of the top page
const DIST = 2600;
const SPINE_BULGE = 9;                    // how far the rounded spine stands out while the book is closed

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* The page outline from Figma (right-hand page, x = 0 at the gutter): top and bottom edges are curves. */
const bez = (p, t) => { const u = 1 - t; return u * u * u * p[0] + 3 * u * u * t * p[1] + 3 * u * t * t * p[2] + t * t * t * p[3]; };
function sampleCurve(segments) {
  const pts = [];
  for (const [xs, ys] of segments) for (let i = 0; i <= 40; i++) pts.push([bez(xs, i / 40), bez(ys, i / 40)]);
  pts.sort((a, b) => a[0] - b[0]);
  return x => {
    let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++;
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return x1 === x0 ? y1 : lerp(y0, y1, clamp((x - x0) / (x1 - x0)));
  };
}
const topY = sampleCurve([[[0, 18, 54, 122.4], [26.39, 11.99, 2.99, 1.19]], [[122.4, 234, 396, 576], [1.19, -2.41, 2.99, 6.59]]]);
const botY = sampleCurve([[[576, 396, 198, 108], [749.99, 753.59, 755.39, 755.39]], [[108, 54, 18, 0], [755.39, 755.39, 751.79, 742.79]]]);

// rows are dense near the top and bottom edges, where the curve lives
const ROWS = [0, .012, .026, .045, .07, .1, .125, .25, .4, .55, .7, .875, .9, .93, .955, .974, .988, 1];
const COLS = 48;

/* where (u from the gutter, v from the top) of a page is, curve = 0 flat rectangle .. 1 Figma outline */
function pageY(u, v, curve, h) {
  const x = u * PW, d = v * PAGE_H;
  const top = topY(x) * Math.max(0, 1 - d / 95), bot = (botY(x) - PAGE_H) * Math.max(0, 1 - (PAGE_H - d) / 95);
  const svgY = d + curve * (top + bot);
  return (PAGE_H / 2 - svgY) * (h / PAGE_H);
}

/* a page surface. mirrored: the texture's left edge is the outer edge (left-hand pages) */
function pageGeometry(mirrored) {
  const g = new THREE.BufferGeometry();
  const n = (COLS + 1) * ROWS.length, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  ROWS.forEach((v, r) => {
    for (let j = 0; j <= COLS; j++) {
      const i = r * (COLS + 1) + j, u = j / COLS;
      uv[i * 2] = mirrored ? 1 - u : u; uv[i * 2 + 1] = 1 - v;
      if (r < ROWS.length - 1 && j < COLS) idx.push(i, i + COLS + 1, i + 1, i + 1, i + COLS + 1, i + COLS + 2);
    }
  });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
function shapePage(g, { curve, h, w = PW, z, x0 = 0, y0 = 0 }) {
  const pos = g.attributes.position.array;
  ROWS.forEach((v, r) => {
    for (let j = 0; j <= COLS; j++) {
      const i = (r * (COLS + 1) + j) * 3, u = j / COLS;
      pos[i] = x0 + u * w; pos[i + 1] = y0 + pageY(u, v, curve, h); pos[i + 2] = z;
    }
  });
  g.attributes.position.needsUpdate = true; g.computeBoundingSphere();
}

/* the sides of a page block: a wall that follows the outline down to the board, striped like paper */
function wallGeometry() {
  const pts = [];                                   // outline, clockwise from the gutter's top
  for (let j = 0; j <= COLS; j++) pts.push([j / COLS, 0]);
  ROWS.slice(1).forEach(v => pts.push([1, v]));
  for (let j = COLS - 1; j >= 0; j--) pts.push([j / COLS, 1]);
  const g = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(pts.length * 4);
  pts.forEach((p, i) => {
    uv.set([i / 8, 0, i / 8, 1], i * 4);
    if (i < pts.length - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  });
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts.length * 6), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.userData.pts = pts;
  return g;
}
function shapeWall(g, { curve, h, w, zTop, zBot, x0, y0 = 0 }) {
  const pos = g.attributes.position.array;
  g.userData.pts.forEach(([u, v], i) => {
    const x = x0 + u * w, y = y0 + pageY(u, v, curve, h);
    pos.set([x, y, zTop, x, y, zBot], i * 6);
  });
  g.attributes.position.needsUpdate = true; g.computeBoundingSphere();
}

/* a board: square along the hinge (left), softly rounded at the fore edge */
function boardShape(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x, y); s.lineTo(-x, -y);
  return s;
}


/* the hinge of a case-bound book, from the spine outward: a bright lip, then a soft slope. One ridge, one shade, no flat step. */
function hingeStops(mirrored) {
  const st = [[0, 'rgba(255,255,255,0)'], [.004, 'rgba(255,255,255,.34)'], [.011, 'rgba(255,255,255,.24)'], [.02, 'rgba(60,40,30,.08)'], [.034, 'rgba(60,40,30,.13)'], [.052, 'rgba(60,40,30,.04)'], [.08, 'rgba(60,40,30,0)']];
  return mirrored ? st.map(([o, c]) => [1 - o, c]).reverse() : st;
}

/* the average colour of a patch of a canvas */
function avgColor(src, sx, sy, sw, sh) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const g = c.getContext('2d'); g.drawImage(src, sx, sy, sw, sh, 0, 0, 16, 16);
  const d = g.getImageData(0, 0, 16, 16).data; let r = 0, gg = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4; return [r / n, gg / n, b / n];
}
const rgb = ([r, g, b], a = 1) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;

export async function createBook(canvas, opts = {}) {
  const [assets, art] = await Promise.all([loadAssets(), loadArt()]);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const DPR = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.autoClear = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 200, 8000);
  camera.position.set(0, 0, DIST);

  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; };
  // everything is unlit: the colours on screen are exactly the colours of the design
  const mat = o => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });

  // ---- textures ----
  const k = Math.min(2.6, DPR * 1.35);                        // texture px per page px
  const T = Object.fromEntries(['summary', 'contents', 'chapter'].map(n => [n, tex(drawPage(art, n, k))]));
  const inkC = document.createElement('canvas'); inkC.width = Math.round(INK_BOX.w * k); inkC.height = Math.round(INK_BOX.h * k);
  drawChapterInk(inkC, k, 0);
  const inkT = tex(inkC);
  const art2x = drawFront(assets, 2);
  const paintFront = (x, picture) => {
    const w = x.canvas.width, h = x.canvas.height;
    x.save(); x.clearRect(0, 0, w, h); x.beginPath(); x.roundRect(0, 0, w, h, [0, 11, 11, 0]); x.clip();
    x.imageSmoothingQuality = 'high'; x.drawImage(picture, 0, 0, w, h);
    // the joint, as on the reference hardback: one raised lip against the spine, then one soft slope down to the flat board
    const g = x.createLinearGradient(0, 0, w, 0);
    hingeStops(false).forEach(([o, c]) => g.addColorStop(o, c));
    g.addColorStop(.8, 'rgba(60,40,30,0)'); g.addColorStop(1, 'rgba(60,40,30,.06)');
    x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
  };
  const front = cv(1180, Math.round(1180 * CH / CW), x => paintFront(x, art2x));
  /* the same wrap as the front, stretched sideways: it carries on round the spine and folds inside the boards */
  const wrapSkin = (x, w, h) => x.drawImage(art2x, 10, 0, 3, art2x.height, 0, 0, w, h);
  // u: 0 at the back board, 1 where the spine meets the front cover (no step in tone there)
  // the spine is made of the cover's own cloth: colours are read from the artwork, so it can never drift to another white
  const AW = art2x.width, AH = art2x.height;
  const coverCream = avgColor(art2x, 8, AH * .04, 4, AH * .3), backCream = [242, 238, 233];
  let bandTop = .86;
  { const g = art2x.getContext('2d'); for (let y = Math.round(AH * .6); y < AH; y++) { const d = g.getImageData(AW / 2, y, 1, 1).data; if (d[0] - d[2] > 40) { bandTop = y / AH; break; } } }
  const bandCol = avgColor(art2x, 8, AH * (bandTop + .02), 4, AH * .06);
  const paintSpine = (x, title = 'WOMAN IN ISLAM', latin = true) => {
    const W = 160, H = 1850, sc = H / 563;
    // cloth: the back's cream on the back side, the cover's on the front side
    const base = x.createLinearGradient(0, 0, W, 0); base.addColorStop(0, rgb(backCream)); base.addColorStop(1, rgb(coverCream));
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    const bandY = H * bandTop;
    x.fillStyle = rgb(bandCol); x.fillRect(0, bandY, W, H - bandY);
    // rounded shading over the cloth: it turns away toward both boards, a soft light along the crown
    const sh = x.createLinearGradient(0, 0, W, 0);
    [[0, 'rgba(60,40,30,.22)'], [.14, 'rgba(60,40,30,.08)'], [.42, 'rgba(255,255,255,.16)'], [.62, 'rgba(60,40,30,.02)'], [.86, 'rgba(60,40,30,.12)'], [1, 'rgba(60,40,30,.2)']].forEach(([o, c]) => sh.addColorStop(o, c));
    x.fillStyle = sh; x.fillRect(0, 0, W, H);
    if (opts.spineText !== false) {
    x.save(); x.translate(W / 2, 24 * sc); x.rotate(Math.PI / 2); x.textBaseline = 'middle'; x.textAlign = 'left';
    x.fillStyle = '#3a2a24'; x.font = `600 ${15 * sc}px "EB Garamond", Amiri, "Noto Serif Bengali", "Noto Serif SC", "Noto Serif JP", Georgia, serif`; if ('letterSpacing' in x) x.letterSpacing = `${latin ? 15 * sc * .08 : 0}px`;
    const t = title; x.fillText(t, 0, 0); const tw = x.measureText(t).width;
    x.fillStyle = '#6a5a52'; x.font = `400 ${12 * sc}px "EB Garamond", Georgia, serif`; if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillText('Dr. Sherif Abdel Azeem', tw + 18 * sc, 0);
    x.restore();
    }
    x.save(); x.translate(W / 2, bandY + (H - bandY) / 2); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.6 * 16 / 30 * sc;
    const r = 8 * 16 / 30 * sc; x.strokeRect(-r, -r, r * 2, r * 2); x.rotate(Math.PI / 4); x.strokeRect(-r, -r, r * 2, r * 2); x.restore();
  };
  const spineSkin = cv(160, 1850, x => paintSpine(x));
  /* the inside of a board, seen from above: the wrap turned in round three edges, the endpaper pasted over it */
  const inside = hingeRight => cv(Math.round(BW * 1.6), Math.round(BHX * 1.6), x => {
    const k = 1.6, w = BW, h = BHX, t = TURN_IN;
    if (!hingeRight) { x.translate(x.canvas.width, 0); x.scale(-1, 1); }      // drawn as a left-hand board: hinge at the right
    x.scale(k, k);
    x.beginPath(); x.roundRect(0, 0, w, h, [5.4, 0, 0, 5.4]); x.clip();
    wrapSkin(x, w, h);
    x.fillStyle = 'rgba(70,52,40,.07)'; x.fillRect(0, 0, w, h);
    // mitred corners, where the folded wrap overlaps
    x.strokeStyle = 'rgba(70,45,32,.3)'; x.lineWidth = .8; x.beginPath(); x.moveTo(1.5, 1.5); x.lineTo(t, t); x.moveTo(1.5, h - 1.5); x.lineTo(t, h - t); x.stroke();
    // the pasted sheet, a hair thick, running on into the hinge
    x.save(); x.shadowColor = 'rgba(50,35,25,.28)'; x.shadowBlur = 3 * k; x.shadowOffsetY = 1 * k; x.fillStyle = '#f8f6f1'; x.fillRect(t, t, w - t, h - t * 2); x.restore();
    // the hinge: the paper dips into the joint and rises again into the fold
    const g = x.createLinearGradient(w - 70, 0, w, 0);
    [[0, 'rgba(70,52,40,0)'], [.45, 'rgba(70,52,40,.09)'], [.6, 'rgba(255,255,255,.55)'], [.78, 'rgba(70,52,40,.02)'], [1, 'rgba(70,52,40,.2)']].forEach(([o, c]) => g.addColorStop(o, c));
    x.fillStyle = g; x.fillRect(w - 70, t, 70, h - t * 2);
    // the board's edge
    x.strokeStyle = 'rgba(70,52,40,.22)'; x.lineWidth = 1.6; x.beginPath(); x.roundRect(0, 0, w + 4, h, [5.4, 0, 0, 5.4]); x.stroke();
  });
  const backK = 3.6;
  const backBase = tex((() => {
    const src = drawBackBase(backK);
    return cv(src.width, src.height, x => {
      const w = src.width, h = src.height;
      x.beginPath(); x.roundRect(0, 0, w, h, [5.6 * backK * BACK_W / CW, 0, 0, 5.6 * backK * BACK_W / CW]); x.clip(); x.drawImage(src, 0, 0);
      // the same lip and slope as the front, beside the spine (the right edge, seen from behind)
      const g = x.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(60,40,30,.05)'); g.addColorStop(.2, 'rgba(60,40,30,0)');
      hingeStops(true).forEach(([o, c]) => g.addColorStop(o, c));
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
  })());
  const authorC = document.createElement('canvas'); authorC.width = Math.round(BACK_W * backK); authorC.height = Math.round(AUTHOR_BOX.h * backK);
  let authorAt = -1; drawAuthor(art, authorC, backK, 0);
  const authorT = tex(authorC);
  const edgeLayer = tex(cv(576, 756, x => {
    x.fillStyle = '#f3f3f1'; x.fillRect(0, 0, 576, 756);
    x.strokeStyle = '#c9c9c6'; x.lineWidth = 2.4; x.strokeRect(0, 0, 576, 756);
  }));
  const stripes = tex(cv(8, 16, x => { x.fillStyle = '#f4f3f0'; x.fillRect(0, 0, 8, 16); x.fillStyle = '#dedcd7'; x.fillRect(0, 5, 8, 1); x.fillRect(0, 11, 8, 1); }));
  stripes.wrapS = THREE.RepeatWrapping;

  const holder = new THREE.Group(); scene.add(holder);      // position + size on screen
  const turner = new THREE.Group(); holder.add(turner);     // how the book is turned
  const book = new THREE.Group(); turner.add(book);         // parts, hinge at x = 0

  // ---- boards ----
  const boardGeo = new THREE.ExtrudeGeometry(boardShape(BW, BH, 5.4), { depth: BT, bevelEnabled: false, curveSegments: 6 });
  boardGeo.translate(0, 0, -BT / 2);
  const rimPts = boardShape(BW, BH, 5.4).getPoints(6).map(p => new THREE.Vector3(p.x, p.y, 0));
  // the board's edge wears the cover's terracotta foot too (closed book), so no cream sliver shows beside the spine's band
  const edgeBandY = -BH / 2 + BH * (1 - bandTop);
  {
    const pos = boardGeo.attributes.position, col = new Float32Array(pos.count * 3).fill(1);
    boardGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const terraLin = new THREE.Color().setRGB(bandCol[0] / 255, bandCol[1] / 255, bandCol[2] / 255, THREE.SRGBColorSpace);
  let edgeBandAt = -1;
  function paintEdgeBand(closed, edgeColor) {
    const k = Math.round(closed * 50); if (k === edgeBandAt) return; edgeBandAt = k;
    const pos = boardGeo.attributes.position, col = boardGeo.attributes.color.array, t = k / 50;
    const tint = [terraLin.r / Math.max(.05, edgeColor.r), terraLin.g / Math.max(.05, edgeColor.g), terraLin.b / Math.max(.05, edgeColor.b)];
    for (let i = 0; i < pos.count; i++) {
      const inBand = pos.getY(i) < edgeBandY;
      for (let c = 0; c < 3; c++) col[i * 3 + c] = inBand ? 1 + (Math.min(1, tint[c]) - 1) * t : 1;
    }
    boardGeo.attributes.color.needsUpdate = true;
  }
  function makeBoard() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(boardGeo, [mat({ color: 0xd9d9d6 }), mat({ color: 0xc4c3bf, vertexColors: true })]);
    const rim = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(rimPts), new THREE.LineBasicMaterial({ color: 0xb9b9b5, transparent: true, toneMapped: false }));
    g.add(body, rim);
    return { g, body, rim };
  }
  const back = makeBoard(); book.add(back.g);
  const pivot = new THREE.Group(); book.add(pivot);
  const cover = makeBoard(); pivot.add(cover.g);

  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), mat({ map: tex(front), transparent: true }));
  pivot.add(frontFace);
  const backFace = new THREE.Group(); backFace.rotation.y = Math.PI; book.add(backFace);
  backFace.add(new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), mat({ map: backBase, transparent: true })));
  const authorFace = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH * AUTHOR_BOX.h / BACK_H), mat({ map: authorT, transparent: true, depthWrite: false }));
  authorFace.renderOrder = 1;                                   // always painted over the back, never cuts a hole in it
  authorFace.position.set(0, CH / 2 - CH * (AUTHOR_BOX.y + AUTHOR_BOX.h / 2) / BACK_H, .3);
  backFace.add(authorFace);
  // a phone, close up: all of 'About the book' steps back, under a veil of the cover's own colour
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH * 236 / BACK_H),
    mat({ map: tex(cv(4, 4, x => { x.fillStyle = '#f2eee9'; x.fillRect(0, 0, 4, 4); })), transparent: true, depthWrite: false }));
  veil.position.set(0, CH * (.5 - 140 / BACK_H), .4); veil.renderOrder = 1;
  backFace.add(veil);

  // ---- spine: one surface from the back board to the front cover, so the cover never comes away from it ----
  const SA = 24;
  const spineGeo = new THREE.BufferGeometry();
  {
    const uv = [], idx = [];
    for (let i = 0; i <= SA; i++) {
      uv.push(i / SA, 0, i / SA, 1);
      if (i < SA) { const n = i * 2; idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
    }
    spineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SA + 1) * 6), 3));
    spineGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); spineGeo.setIndex(idx);
  }
  const spine = new THREE.Mesh(spineGeo, mat({ map: tex(spineSkin), side: THREE.DoubleSide }));
  spine.frustumCulled = false; book.add(spine);
  /* from (x0, z0) on the back board to (x1, z1) on the front one, bulging outward */
  function bendSpine(x0, z0, x1, z1, bulge, h, y) {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    spine.visible = len > 1.5;
    if (!spine.visible) return;
    const nx = -dz / len, nz = dx / len, b = bulge * Math.min(1, len / 44), pos = spineGeo.attributes.position.array;
    for (let i = 0; i <= SA; i++) {
      const f = -Math.PI / 2 + Math.PI * i / SA, along = (Math.sin(f) + 1) / 2, out = b * Math.cos(f) + .9;   // a hair proud of the board edges, so they never show through
      const px = x0 + dx * along + nx * out, pz = z0 + dz * along + nz * out;
      pos.set([px, y - h / 2, pz, px, y + h / 2, pz], i * 6);
    }
    spineGeo.attributes.position.needsUpdate = true;
  }

  // ---- pages ----
  const page = (parent, map, mirrored, side = THREE.FrontSide) => {
    const m = new THREE.Mesh(pageGeometry(mirrored), mat({ map, side }));
    parent.add(m); return m;
  };
  const edges = (parent, mirrored, side) => [3, 2, 1].map(i => ({ i, m: page(parent, edgeLayer, mirrored, side) }));
  const wall = parent => { const m = new THREE.Mesh(wallGeometry(), mat({ map: stripes, side: THREE.DoubleSide })); parent.add(m); return m; };

  const rightPage = page(book, T.summary, false);
  const rightEdges = edges(book, false);
  const rightWall = wall(book);
  // the left page rides inside the front cover: in the cover's own frame it lies to the right and faces back
  const leftPage = page(pivot, T.contents, true, THREE.BackSide);
  // what you see when the cover opens: the inside of both boards. The right one shows only round the page block.
  const lining = (parent, hingeRight, side) => {
    const map = tex(inside(hingeRight));
    if (side === THREE.BackSide) { map.wrapS = THREE.RepeatWrapping; map.repeat.x = -1; map.offset.x = 1; }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(BW, BHX), mat({ map, side, transparent: true }));
    parent.add(m); return m;
  };
  const endpaper = lining(pivot, true, THREE.BackSide), backLining = lining(book, false, THREE.FrontSide);
  // the chapter's words, floating a hair above the right-hand page
  const ink = new THREE.Mesh(new THREE.PlaneGeometry(INK_BOX.w, INK_BOX.h), mat({ map: inkT, transparent: true, depthWrite: false }));
  book.add(ink);
  const leftEdges = edges(pivot, true, THREE.BackSide).filter(e => { if (e.i > 1) pivot.remove(e.m); return e.i === 1; });

  // the gutter: the fine dark line where the two pages meet
  const gutter = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 716.4), mat({ color: 0x8d8d8a, transparent: true }));
  gutter.position.set(0, -.8, TOP + .25); book.add(gutter);

  // ---- the leaf that turns: front and back share one bendable surface ----
  const SEG = COLS;
  const leaf = new THREE.Group(); book.add(leaf);
  const leafGeo = pageGeometry(false);
  leafGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((SEG + 1) * ROWS.length * 3).fill(1), 3));
  const leafFront = new THREE.Mesh(leafGeo, mat({ map: T.summary, vertexColors: true }));
  const contentsBack = T.contents.clone(); contentsBack.wrapS = THREE.RepeatWrapping; contentsBack.repeat.x = -1; contentsBack.offset.x = 1; contentsBack.needsUpdate = true;
  const leafBack = new THREE.Mesh(leafGeo, mat({ map: contentsBack, side: THREE.BackSide, vertexColors: true }));
  leafFront.frustumCulled = leafBack.frustumCulled = false;
  leaf.add(leafFront, leafBack);
  /* a turn from one chapter to the next (a phone): the leaf carries a whole chapter page, words and all */
  const turnC = document.createElement('canvas'); turnC.width = T.chapter.image.width; turnC.height = T.chapter.image.height;
  const turnT = tex(turnC), tmpInk = document.createElement('canvas'); tmpInk.width = inkC.width; tmpInk.height = inkC.height;
  const turn = { on: false, f: 0 };
  let leafMode = 0;
  function leafPage(i) {                                           // paint chapter i's page (paper + words) onto the leaf
    const keep = inkEnd.y;
    drawChapterInk(tmpInk, k, i); inkEnd.y = keep;
    const x = turnC.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(T.chapter.image, 0, 0); x.drawImage(tmpInk, Math.round(INK_BOX.x * k), Math.round(INK_BOX.y * k));
    turnT.needsUpdate = true; renderer.initTexture(turnT);
  }
  // the soft shade the lifted leaf drops on the page beneath it
  const castT = tex(cv(256, 4, x => { const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(50,38,30,.55)'); g.addColorStop(.55, 'rgba(50,38,30,.3)'); g.addColorStop(1, 'rgba(50,38,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 4); }));
  const cast = new THREE.Mesh(new THREE.PlaneGeometry(1, 716), mat({ map: castT, transparent: true, depthWrite: false }));
  cast.position.z = TOP + .2; book.add(cast);

  /* a hand-turned leaf: the free edge leads on the way up, passes upright, trails on the way down */
  const xs = new Float32Array(SEG + 1), zs = new Float32Array(SEG + 1), shade = new Float32Array(SEG + 1);
  function bend(theta) {
    const pos = leafGeo.attributes.position.array, col = leafGeo.attributes.color.array, du = PW / SEG;
    const slack = Math.sin(theta), lead = Math.sin(2 * theta) * .9 + slack * .12;
    ROWS.forEach((v, r) => {
      const rowK = 1 + .26 * (v * 2 - 1);                       // the bottom corner is the one you hold
      xs[0] = 0; zs[0] = 0; shade[0] = 1 - .14 * slack;
      for (let j = 1; j <= SEG; j++) {
        const u = (j - .5) / SEG;
        const ang = clamp(theta + lead * rowK * Math.pow(u, 1.5) * slack + .06 * slack * u * u, .001, Math.PI - .001);
        xs[j] = xs[j - 1] + Math.cos(ang) * du; zs[j] = zs[j - 1] + Math.sin(ang) * du;
        shade[j] = 1 - .16 * Math.abs(Math.sin(ang));
      }
      for (let j = 0; j <= SEG; j++) {
        const i = (r * (SEG + 1) + j) * 3;
        pos[i] = xs[j]; pos[i + 1] = pageY(j / SEG, v, 1, PAGE_H); pos[i + 2] = TOP + .35 + zs[j] * .62;
        col[i] = col[i + 1] = col[i + 2] = shade[j];
      }
    });
    leafGeo.attributes.position.needsUpdate = leafGeo.attributes.color.needsUpdate = true;
  }

  // ---- the shadow the book leaves on the screen: painted once, then only stretched and cross-faded ----
  const SW = 1900, SH = 1300;
  // its own layer, painted before the book, so a turning book can never dip behind its own shadow
  const behind = new THREE.Scene(), under = new THREE.Group(); behind.add(under);
  function shadowPlane(width, height, layers) {
    const c = document.createElement('canvas'); c.width = SW / 2; c.height = SH / 2;
    const x = c.getContext('2d'), off = c.width * 2;
    for (const [color, alpha, blur, drop, spread] of layers) {
      x.save(); x.shadowColor = `rgba(${color},${alpha})`; x.shadowBlur = blur / 2; x.shadowOffsetX = off; x.shadowOffsetY = drop / 2; x.fillStyle = '#000';
      x.fillRect(c.width / 2 - width / 4 - spread - off, c.height / 2 - height / 4 - spread, width / 2 + spread * 2, height / 2 + spread * 2); x.restore();
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), mat({ map: tex(c), transparent: true, depthWrite: false }));
    m.userData.width = width; under.add(m); return m;
  }
  // closed: warm, falling down; open: the two layers drawn in Figma
  const shadowClosed = shadowPlane(CW, CH, [['82,46,33', .24, 36, 26, -5], ['82,46,33', .2, 90, 46, -14], ['70,40,30', .42, 9, 0, 0], ['70,40,30', .2, 22, 2, 1]]   /* the last two: a close halo, so the pale cover never melts into the page */);
  const shadowOpen = shadowPlane(2 * BW, BH, [['43,37,34', .34, 16, 15, -2], ['43,37,34', .26, 42, 47, -2]]);
  function placeShadow(open, x0, x1, tall) {
    for (const [m, alpha] of [[shadowClosed, 1 - open], [shadowOpen, open]]) {
      m.visible = alpha > .01; m.material.opacity = alpha;
      m.scale.set((x1 - x0) / m.userData.width, m === shadowOpen ? tall : 1, 1);
      m.position.set((x0 + x1) / 2, -3.3 * open, m === shadowOpen ? -61 : -60);
    }
  }

  let size = '';
  /* s = { x, y, scale, rx, ry, open 0..1, flip 0..1, author 0..1 }, view = { w, h, px: css px per unit } */
  function render(s, view) {
    const key = view.w + 'x' + view.h + 'x' + view.px;
    if (key !== size) {
      size = key; renderer.setSize(view.w, view.h, false);
      camera.aspect = view.w / view.h;
      camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(view.h / view.px / 2 / DIST));
      camera.updateProjectionMatrix();
    }
    const o = s.open, a = Math.PI * o, half = (1 - Math.cos(a)) / 2;
    holder.position.set(s.x, s.y, 0); holder.scale.setScalar(s.scale);
    turner.rotation.set(s.rx, s.ry, 0);
    book.position.x = -lerp(CW / 2, 0, half);

    // boards overhang the pages until the leaf turns, then settle to the open mockup's size
    const boardH = lerp(BHX, BH, view.w / view.h < .9 ? 0 : s.flip),   // phone: the boards keep their overhang, so the cloth edge shows on every page
          bw = lerp(CW, BW, o), bh = lerp(CH, boardH, o);
    const by = -3.3 * o;
    const zBack = lerp(-22 + BT / 2, 3.2 + BT / 2, o);
    back.g.position.set(bw / 2, by, zBack); back.g.scale.set(bw / BW, bh / BH, 1);
    pivot.rotation.y = -a; pivot.position.z = 25.2 * half;
    cover.g.position.set(bw / 2, by, 22 - BT / 2); cover.g.scale.set(bw / BW, bh / BH, 1);
    // closed boards are the cover's white, open ones the grey rim of the mockup
    for (const b of [back, cover]) {
      b.body.material[0].color.set(0xf4f3f0).lerp(new THREE.Color(0xd9d9d6), o);
      b.body.material[1].color.set(0xe3ded8).lerp(new THREE.Color(0xc4c3bf), o);
      paintEdgeBand(1 - o, b.body.material[1].color);
      b.rim.material.opacity = o; b.rim.position.z = b === back ? BT / 2 + .1 : -BT / 2 - .1;
    }
    frontFace.position.set(CW / 2, 0, 22.15); frontFace.visible = o < .985;
    frontFace.scale.set(bw / CW, bh / CH, 1); frontFace.position.x = bw / 2;
    frontFace.material.color.setScalar(1 - .14 * Math.sin(a));
    backFace.position.set(bw / 2, by, zBack - BT / 2 - .2); backFace.scale.set(bw / CW, bh / CH, 1);
    backFace.visible = o < .5;

    // the spine follows the front cover's hinge edge wherever it goes
    // it runs a hair onto the front cover, so no seam shows between the two
    bendSpine(0, zBack - BT / 2, -22 * Math.sin(a) + 1.6 * Math.cos(a), 22 * Math.cos(a) + pivot.position.z + 1.6 * Math.sin(a) + .3, SPINE_BULGE * (1 - o), bh, by);
    spine.material.color.setScalar(1 - .08 * Math.sin(a));

    // pages: a rectangle tucked inside the boards while closed, the Figma outline when open
    const curve = o, pw = lerp(CW - 9, PW, o), ph = lerp(CH - 16, PAGE_H, o), y0 = lerp(0, 0, o);
    const flip = s.flip, turning = flip > .001 && flip < .999, turned = flip >= .999;
    rightPage.material.map = flip > .001 ? T.chapter : T.summary;
    leftPage.visible = turned;
    const lined = view.w / view.h < .9 ? 1 : 1 - clamp((s.flip - .35) / .6);                 // fades to the mockup's plain rim as the leaf lands
    for (const m of [endpaper, backLining]) {
      m.visible = o > .02 && lined > .01; m.material.opacity = lined; m.scale.set(bw / BW, bh / BHX, 1);
      m.material.color.setScalar(1 - .14 * Math.sin(a));
    }
    endpaper.position.set(bw / 2, by, 22 - BT - .15);
    backLining.position.set(bw / 2, by, zBack + BT / 2 + .1);
    ink.visible = flip > .001;
    ink.position.set(INK_BOX.x + INK_BOX.w / 2, PAGE_H / 2 - INK_BOX.y - INK_BOX.h / 2 - inkState.dy, TOP + .12);
    ink.material.opacity = inkState.a;
    shapePage(rightPage.geometry, { curve, h: ph, w: pw, z: TOP, y0 });
    shapeWall(rightWall.geometry, { curve, h: ph, w: pw, zTop: TOP - .1, zBot: zBack + BT / 2, x0: 0, y0 });
    shapePage(leftPage.geometry, { curve, h: ph, w: pw, z: TOP, y0 });
    for (const { i, m } of rightEdges) {
      m.visible = o > .02;
      shapePage(m.geometry, { curve, h: ph, w: pw, z: TOP - .3 * i, x0: 5.4 * i * o, y0: -2.7 * i * o });
    }
    for (const { i, m } of leftEdges) {
      m.visible = turned;
      shapePage(m.geometry, { curve, h: ph, w: pw, z: TOP + .3 * i, x0: 5.4 * i * o, y0: -2.7 * i * o });
    }
    gutter.material.opacity = .75 * clamp((o - .8) / .2); gutter.visible = o > .8;

    const lm = turn.on ? 2 : 1;
    if (lm !== leafMode) {
      leafMode = lm;
      leafFront.material.map = lm === 2 ? turnT : T.summary;
      leafFront.material.needsUpdate = true;
    }
    const spin = turn.on ? clamp(turn.f, .003, .997) : flip, going = turn.on || turning;
    leaf.visible = going;
    cast.visible = going;
    if (going) {
      const th = Math.PI * spin;
      bend(th);
      const reach = Math.cos(th) * PW * .92, w = Math.abs(reach) + 40 * Math.sin(th);
      cast.scale.x = reach >= 0 ? w : -w; cast.position.x = cast.scale.x / 2;
      cast.material.opacity = .42 * Math.sin(th); cast.material.side = THREE.DoubleSide;
    }

    veil.material.opacity = .5 * (s.close || 0); veil.visible = s.close > 0;
    authorFace.visible = s.author > .002;                       // a fully empty picture would draw as a white slab
    if (Math.abs(s.author - authorAt) > .004 || (s.author !== authorAt && (s.author === 0 || s.author === 1))) {
      authorAt = s.author; drawAuthor(art, authorC, backK, authorAt); authorT.needsUpdate = true;
    }

    const facing = Math.max(.16, Math.abs(Math.cos(s.ry)));
    const x0 = (book.position.x - bw * Math.max(0, -Math.cos(a))) * facing, x1 = (book.position.x + bw) * facing;
    placeShadow(o, x0 + 7 * o, x1 - 7 * o, bh / boardH * lerp(1, boardH / BH, o));
    under.position.copy(holder.position); under.scale.copy(holder.scale);
    renderer.clear(); renderer.render(behind, camera); renderer.clearDepth(); renderer.render(scene, camera);
  }


  // send every picture to the graphics card now, so nothing stalls the first time it comes into view
  [...Object.values(T), contentsBack, inkT, backBase, authorT].forEach(t => renderer.initTexture(t));
  scene.traverse(m => { if (m.material) [m.material].flat().forEach(mm => mm.map && renderer.initTexture(mm.map)); });
  renderer.compile(scene, camera); renderer.compile(behind, camera);

  /* the chosen chapter: the red mark moves in the contents, the right-hand words are repainted */
  let picked = 0, over = -1;
  const contents = () => { drawPage(art, 'contents', k, picked, T.contents.image, over); T.contents.needsUpdate = contentsBack.needsUpdate = true; };
  function chapter(i) {
    picked = i; contents();
    drawChapterInk(inkC, k, i); inkT.needsUpdate = true;
  }
  /* the pointer over a title in the contents: its words take the red */
  function hover(i) { if (i !== over) { over = i; contents(); } }
  const inkState = { a: 1, dy: 0 };
  /* the closed book in another language: its cover (a picture, or nothing for the original) and the title on its spine */
  function face(picture, title, latin) {
    paintFront(front.getContext('2d'), picture || art2x); paintSpine(spineSkin.getContext('2d'), title, latin);
    frontFace.material.map.needsUpdate = spine.material.map.needsUpdate = true;
  }
  return { render, chapter, hover, ink: inkState, turn, leafPage, face };
}
