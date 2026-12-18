// Il cantiere di luis.al: tutto disegnato a codice su un canvas, nessuna dipendenza.
// Le unità sono "di mondo": la scena è alta almeno 900 e larga almeno 520, poi si scala allo schermo.
(() => {
'use strict';
const cv = document.getElementById('cantiere');
let c = cv.getContext('2d');

/* ───────── utilità ───────── */
const TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, hypot, atan2 } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[floor(Math.random() * a.length)];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { a = hex(a); b = hex(b); return '#' + a.map((v, i) => Math.round(lerp(v, b[i], t)).toString(16).padStart(2, '0')).join(''); };
function seeded(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; }

const INK = '#211c3b', YEL = '#ffc531', ORA = '#ff7a2f', RED = '#ee4b3a', WHI = '#fffaf0', STEEL = '#a9b8cf',
  WOOD = '#dd9b55', TEAL = '#5fe0c0', PINK = '#ffa3b5', BLU = '#2650b5', BLUD = '#1d4199', SAND = '#efc07e';

/* ───────── alfabeto disegnato a mano (riquadro alto 14) ───────── */
const G_ = {
  A: [10, 'M0 14L5 0L10 14M2 9.500H8'], B: [10, 'M0 0V14H5.500C8.500 14 10 12.500 10 10.200C10 8 8.500 6.800 6 6.800H0M0 0H5C8 0 9 1.600 9 3.400C9 5.400 7.800 6.800 5.500 6.800'],
  C: [10, 'M10 3C9 1 7.300 0 5.300 0C2 0 0 3 0 7C0 11 2 14 5.300 14C7.300 14 9 13 10 11'], D: [10, 'M0 0V14H4C8 14 10 11 10 7C10 3 8 0 4 0Z'],
  E: [9, 'M9 0H0V14H9M0 7H7.500'], F: [9, 'M9 0H0V14M0 7H7.500'], G: [10, 'M10 3C9 1 7.300 0 5.300 0C2 0 0 3 0 7C0 11 2 14 5.300 14C8 14 10 12.500 10 10V7.800H6'],
  H: [10, 'M0 0V14M10 0V14M0 7H10'], I: [0, 'M0 0V14'], J: [8, 'M8 0V10C8 12.800 6.500 14 4.300 14C2 14 .5 12.800 0 11'], K: [10, 'M0 0V14M9.500 0L0 8.500M3.700 5.500L10 14'],
  L: [8, 'M0 0V14H8'], M: [12, 'M0 14V0L6 9L12 0V14'], N: [10, 'M0 14V0L10 14V0'], O: [10.6, 'M5.300 0C2 0 0 3 0 7C0 11 2 14 5.300 14C8.600 14 10.600 11 10.600 7C10.600 3 8.600 0 5.300 0Z'],
  P: [10, 'M0 14V0H5.500C8.500 0 10 1.700 10 4.200C10 6.700 8.500 8.400 5.500 8.400H0'], Q: [10.6, 'M5.300 0C2 0 0 3 0 7C0 11 2 14 5.300 14C8.600 14 10.600 11 10.600 7C10.600 3 8.600 0 5.300 0ZM6.500 10L11 14.800'],
  R: [10, 'M0 14V0H5.500C8.500 0 10 1.700 10 4.200C10 6.700 8.500 8.400 5.500 8.400H0M5 8.400L10 14'], S: [9.7, 'M9.500 2.600C8.600 .9 7 0 5 0C2.400 0 .6 1.400 .6 3.600C.6 6 2.600 6.600 5 7C7.600 7.500 9.700 8.200 9.700 10.500C9.700 12.800 7.700 14 5 14C2.600 14 .8 13 0 11.200'],
  T: [10, 'M0 0H10M5 0V14'], U: [10, 'M0 0V9C0 12.300 2 14 5 14C8 14 10 12.300 10 9V0'], V: [10, 'M0 0L5 14L10 0'], W: [13, 'M0 0L3.200 14L6.500 3L9.800 14L13 0'],
  X: [10, 'M0 0L10 14M10 0L0 14'], Y: [10, 'M0 0L5 7.500L10 0M5 7.500V14'], Z: [9.5, 'M0 0H9.500L0 14H9.500'],
  0: [9, 'M4.500 0C1.500 0 0 3 0 7C0 11 1.500 14 4.500 14C7.500 14 9 11 9 7C9 3 7.500 0 4.500 0Z'], 1: [4, 'M0 3L4 0V14'], 2: [9, 'M0 3.500C.5 1.200 2.300 0 4.500 0C7.200 0 9 1.600 9 4C9 7 5 9.500 0 14H9'],
  3: [9, 'M.5 0H8.500L4.500 5.500C7.500 5.500 9 7.300 9 9.700C9 12.300 7 14 4.300 14C2 14 .5 13 0 11.200'], 4: [9.5, 'M7 14V0L0 10H9.500'], 5: [9, 'M8.500 0H1L.5 6.200C1.500 5.500 3 5.200 4.500 5.200C7.200 5.200 9 7 9 9.500C9 12.300 7 14 4.300 14C2.300 14 .8 13.200 0 11.700'],
  6: [9, 'M8 1C3 1 0 5 0 9.500C0 12.300 1.800 14 4.500 14C7.200 14 9 12.300 9 9.800C9 7.300 7.200 5.800 4.700 5.800C2.500 5.800 .5 7 0 9.500'], 7: [9, 'M0 0H9L3 14'],
  8: [9, 'M4.500 0C2 0 .6 1.500 .6 3.400C.6 5.400 2.200 6.600 4.500 6.600C6.800 6.600 8.400 5.400 8.400 3.400C8.400 1.500 7 0 4.500 0ZM4.500 6.600C1.700 6.600 0 8 0 10.300C0 12.600 1.800 14 4.500 14C7.200 14 9 12.600 9 10.300C9 8 7.300 6.600 4.500 6.600Z'],
  9: [9, 'M1 13C6 13 9 9 9 4.500C9 1.700 7.200 0 4.500 0C1.800 0 0 1.700 0 4.200C0 6.700 1.800 8.200 4.300 8.200C6.500 8.200 8.500 7 9 4.500'],
  '.': [0, 'M0 13.800V14'], ',': [1, 'M1 13.300L0 16'], '!': [0, 'M0 0V9M0 13.800V14'], '?': [8, 'M0 3C.5 1 2 0 4 0C6.400 0 8 1.400 8 3.600C8 6.400 4 6.500 4 9.500M4 13.800V14'],
  "'": [0, 'M0 0V3'], ':': [0, 'M0 5V5.200M0 12V12.200'], ';': [1, 'M1 5V5.200M1 12L0 15'], '/': [6, 'M0 15L6 -1'], '-': [5, 'M0 8H5'], '<': [7, 'M7 2L0 7.500L7 13'], '>': [7, 'M0 2L7 7.500L0 13'],
  '%': [11, 'M10 0L1 14M2.500 .5C1 .5 0 1.700 0 3C0 4.300 1 5.500 2.500 5.500C4 5.500 5 4.300 5 3C5 1.700 4 .5 2.500 .5ZM8.500 8.500C7 8.500 6 9.700 6 11C6 12.300 7 13.500 8.500 13.500C10 13.500 11 12.300 11 11C11 9.700 10 8.500 8.500 8.500Z'],
  ' ': [3.5, ''],
  'I#': [6, 'M0 0H6M3 0V14M0 14H6'],
};
const ACC = { 'À': 'A', 'È': 'E', 'É': 'E', 'Ì': 'I', 'Ò': 'O', 'Ù': 'U' };
for (const [k, b] of Object.entries(ACC)) { const [w, d] = G_[b], m = w / 2; G_[k] = [w, d + (k === 'É' ? `M${m - 1} -3L${m + 2} -5` : `M${m - 2} -5L${m + 1} -3`)]; }
const GL = {}; for (const k in G_) GL[k] = { w: G_[k][0], p: new Path2D(G_[k][1]) };
const GAP = 4.4;
const textW = (s, h) => { let w = -GAP; for (const ch of s) w += (GL[ch] || GL[' ']).w + GAP; return w * h / 14; };
function text(s, x, y, h, col = INK, o = {}) { // y = centro
  const k = h / 14, w = textW(s, h); c.save(); c.translate(o.left ? x : x - w / 2, y - h / 2); c.scale(k, k);
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = o.b || 2.7;
  for (const ch of s) { const g = GL[ch] || GL[' ']; c.stroke(g.p); c.translate(g.w + GAP, 0); }
  c.restore();
}

/* ───────── forme base con contorno a inchiostro ───────── */
function box(x, y, w, h, r, fill, lw = 3) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } }
function poly(p, fill, lw = 3, open) { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (!open) c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; c.stroke(); } }
function disc(x, y, r, fill, lw = 3) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } }
function bar(p, w, col, lw = 2.6, cap = 'round') { c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.strokeStyle = INK; c.lineWidth = w + lw * 2; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
function stroke(p, w, col) { c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
function lattice(x1, x2, y1, y2, step, col) { // traliccio
  const horiz = abs(x2 - x1) > abs(y2 - y1), n = max(1, Math.round((horiz ? x2 - x1 : y2 - y1) / step));
  const z = []; for (let i = 0; i <= n; i++) { const t = i / n; z.push(horiz ? [lerp(x1, x2, t), i % 2 ? y1 : y2] : [i % 2 ? x1 : x2, lerp(y1, y2, t)]); }
  bar(z, 3.5, col, 2);
  if (horiz) { bar([[x1, y1], [x2, y1]], 5, col, 2.4); bar([[x1, y2], [x2, y2]], 5, col, 2.4); }
  else { bar([[x1, y1], [x1, y2]], 5, col, 2.4); bar([[x2, y1], [x2, y2]], 5, col, 2.4); }
}
function stripes(x, y, w, h, a, b, step = 14) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.fillStyle = a; c.fill(); c.clip(); c.fillStyle = b; for (let i = -h; i < w + h; i += step * 2) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + step, y + h); c.lineTo(x + i + step + h, y); c.lineTo(x + i + h, y); c.fill(); } c.restore(); c.lineWidth = 3; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeRect(x, y, w, h); }
function ik(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = hypot(dx, dy) || .01; const m = (l1 + l2) * .995;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const a = atan2(dy, dx) + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [[ax + cos(a) * l1, ay + sin(a) * l1], [ax + dx, ay + dy]];
}

/* ───────── stato ───────── */
let W, H, S, DPR, L, T = 0, skyT = .12, night = 0, layerSky, layerSet;
let hits = [], parts = [], pieces = [], bubbles = [];
let slots = [], phraseI = 0, days = 12, dayT = 0;
const PHRASES = [['WORK IN', 'PROGRESS'], ['LAVORI', 'IN CORSO'], ['WORK IN', 'PROGRESS'], ['QUASI', 'PRONTO']];
const LCOL = [YEL, WHI, ORA, TEAL, PINK];
const big = ch => GL[ch === 'I' ? 'I#' : ch];
const BGAP = 6.3, BSP = 6;

function dust(x, y, n = 6, col = '#e8c594', sp = 60) { for (let i = 0; i < n; i++) parts.push({ k: 'd', x: x + rnd(-8, 8), y, vx: rnd(-sp, sp), vy: rnd(-sp * .9, -5), r: rnd(3, 8), t: 0, l: rnd(.4, .9), col }); }
function sparks(x, y, n = 5) { for (let i = 0; i < n; i++) parts.push({ k: 's', x, y, vx: rnd(-190, 190), vy: rnd(-230, 20), t: 0, l: rnd(.25, .55), col: pick(['#fff3b0', YEL, WHI]) }); }
function chips(x, y, n, col, dir = 1) { for (let i = 0; i < n; i++) parts.push({ k: 'c', x, y, vx: rnd(20, 130) * dir, vy: rnd(-190, -40), r: rnd(2, 5), a: rnd(6), t: 0, l: rnd(.5, .9), col }); }
function confetti(x, y, n) { for (let i = 0; i < n; i++) parts.push({ k: 'f', x, y, vx: rnd(-330, 330), vy: rnd(-560, -160), r: rnd(4, 8), a: rnd(6), t: 0, l: rnd(1.6, 3), col: pick([YEL, ORA, TEAL, PINK, WHI, RED]) }); }

/* ───────── layout ───────── */
function layout() {
  const vw = cv.clientWidth || innerWidth, vh = cv.clientHeight || innerHeight;
  DPR = min(devicePixelRatio || 1, 2, max(1, Math.sqrt(5e6 / (vw * vh)))); S = min(vh / 900, vw / 520); W = vw / S; H = vh / S;
  cv.width = Math.round(vw * DPR); cv.height = Math.round(vh * DPR);
  const wide = W > 1180, l = L = { wide };
  l.G = wide ? H - 235 : H - max(235, H * .27); l.cut = l.G + 84;
  l.jib = wide ? 66 : 70; l.fy = l.jib + 118;
  l.fw = wide ? min(W * .56, 860) : W - 32; l.fx = wide ? (W - l.fw) / 2 : 16;
  l.stilt = wide ? 46 : 92; l.fb = l.G - l.stilt; l.fh = l.fb - l.fy;
  l.tower = wide ? l.fx + l.fw + 132 : W - 84; l.crate = wide ? l.fx + l.fw + 58 : W - 62;
  l.jibL = l.fx - 14; l.jibR = min(W + 60, l.tower + (wide ? 165 : 110));
  // titolo
  const units = r => { let u = 0; for (const ch of r) u += ch === ' ' ? BSP : big(ch).w + BGAP; return u; };
  const mu = max(...PHRASES.flat().map(units)), top = l.fy + 36, deck = 13, lowMin = 140;
  l.k = min((l.fw - (wide ? 64 : 62)) / mu, (l.fb - top - lowMin - 2 * deck - 18) / 2 / 19.6);
  l.lh = 19.6 * l.k; l.row = [0, 1].map(i => top + 10 + i * (l.lh + deck + 3) + l.lh / 2); l.deck = l.row.map(y => y + l.lh / 2 + 1);
  l.units = units; l.ls = clamp(l.lh / 112, .62, .86); // scala degli omini sui ponteggi
  // zona bassa della pagina
  const x = l.fx + 14, y = l.deck[1] + deck + 12, w = l.fw - 28, h = l.fb - y - 12; l.low = { x, y, w, h };
  if (h > 300) { const h1 = h * .5; l.img = { x, y, w, h: h1 - 10 }; l.txt = { x, y: y + h1 + 4, w: w * .5 - 8, h: h - h1 - 4 }; l.btn = { x: x + w * .5 + 8, y: y + h1 + 4, w: w * .5 - 8, h: h - h1 - 4 }; }
  else { const a = w * .32, b = w * .37, g = 14; l.img = { x, y, w: a, h }; l.txt = { x: x + a + g, y, w: b - g, h }; l.btn = { x: x + a + b + g, y, w: w - a - b - g, h }; }
  l.es = wide ? 1 : .8; l.ex = wide ? max(88, l.fx - 232) : 54; l.pit = l.ex + 152 * l.es; l.dump = l.ex + 232 * l.es;
  l.tun = { y: wide ? l.cut + 42 : l.cut + 54, h: 88, x: wide ? W * .4 : W * .36 };
  l.tun2 = H - l.cut > 285 ? { y: l.tun.y + 128, h: 78 } : null;
}

function makeSlots(filled) {
  const ph = PHRASES[phraseI % PHRASES.length]; slots = []; let n = 0;
  ph.forEach((r, ri) => {
    let x = L.fx + L.fw / 2 - (L.units(r) - BGAP) * L.k / 2;
    for (const ch of r) { if (ch === ' ') { x += BSP * L.k; continue; } const w = big(ch).w * L.k; slots.push({ ch, row: ri, x: x + w / 2, y: L.row[ri], w: w + 5 * L.k, st: 0, pop: 1, col: LCOL[(n * 3 + ri) % 5], n: n++ }); x += w + BGAP * L.k; }
  });
  if (filled) slots.forEach((s, i) => { s.st = filled.has(i) ? 0 : 2; });
}

/* ───────── lettere giganti ───────── */
function letter(ch, x, y, k, col, a = 0, sc = 1) {
  const g = big(ch); c.save(); c.translate(x, y); c.rotate(a); c.scale(k * sc, k * sc); c.translate(-g.w / 2, -7); c.lineCap = 'round'; c.lineJoin = 'round';
  c.translate(.9, 1.1); c.strokeStyle = INK; c.lineWidth = 5.1; c.stroke(g.p); c.strokeStyle = mix(col, INK, .42); c.lineWidth = 3.8; c.stroke(g.p);
  c.translate(-.9, -1.1); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(g.p); c.strokeStyle = col; c.lineWidth = 3.7; c.stroke(g.p);
  c.translate(-.55, -.6); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .55; c.setLineDash([3.5, 2.2]); c.stroke(g.p); c.restore();
}
function ghost(ch, x, y, k) {
  const g = big(ch); c.save(); c.translate(x, y); c.scale(k, k); c.translate(-g.w / 2, -7); c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = '#b9d0ff'; c.lineWidth = 4.7; c.stroke(g.p); c.strokeStyle = '#2f5cc6'; c.lineWidth = 3.9; c.stroke(g.p); c.restore();
}
function ballDraw(x, y, r) { disc(x, y, r, '#4a4568', 4); c.beginPath(); c.arc(x - r * .25, y - r * .3, r * .45, Math.PI * .95, Math.PI * 1.6); c.strokeStyle = '#8d88b0'; c.lineWidth = 4; c.stroke(); }

/* ───────── omini ───────── */
const SKIN = ['#ffd3ac', '#e8a877', '#b87547', '#8a5232', '#f4bd92'];
let seedN = 1;
const worker = (role, o) => Object.assign({ role, x: 0, y: 0, f: 1, s: 1, jy: 0, jv: 0, seed: seedN++ * 1.7, skin: SKIN[seedN % 5], hat: YEL, vest: ORA, shirt: '#3d6fd1', pants: '#39406e', say: null }, o);
function speak(o, txt, l = 2.8) { o.say = { txt, t: 0, l }; }
function hop(o, v = 230) { if (o.jy <= 0) o.jv = v; }
function man(o, p = {}) {
  const w = p.walk, cr = p.crouch || 0, lean = p.lean || 0, f = p.f || o.f;
  hits.push({ x: o.x - 20 * o.s, y: o.y - o.jy - 72 * o.s, w: 40 * o.s, h: 74 * o.s, o });
  c.save(); c.translate(o.x, o.y - o.jy); c.scale(o.s * f, o.s); if (p.rot) { c.translate(0, -30); c.rotate(p.rot); c.translate(0, 30); }
  const bob = w != null ? abs(cos(w)) * 2.2 : sin(T * 2.6 + o.seed) * .7, hy = -19 + cr * 9 - (w != null ? bob : 0), air = o.jy > 2;
  const leg = i => { if (p.sit) return [15 + i * 3, 0]; if (p.feet) return p.feet[i]; if (air) return [i ? 9 : -8, -1 - 5 * i]; if (w != null) { const a = w + i * Math.PI; return [sin(a) * 11, -max(0, cos(a)) * 6.5]; } return [i ? 7 : -6, 0]; };
  const sx = sin(lean) * 21, sy = hy - cos(lean) * 20 - (w == null ? bob : 0), sw = w != null ? sin(w) * 9 : 0;
  const rh = p.rh || [sx + 5 - sw, hy + 1 + (air ? -34 : 0)], lh = p.lh || [sx - 3 + sw, hy + 1 + (air ? -36 : 0)];
  const arm = (h, b, col) => { const [e, q] = ik(sx + b * 2, sy + 3, h[0], h[1], 13, 13, b > 0 ? 1 : 1); bar([[sx + b * 2, sy + 3], e, q], 6.5, col, 2.4); disc(q[0], q[1], 4.8, o.glove || WHI, 2.4); return q; };
  const doLeg = i => { const ft = leg(i), [kn] = ik(i ? 4 : -4, hy, ft[0], ft[1] - 5, 9.5, 9.5, -1); bar([[i ? 4 : -4, hy], kn, [ft[0], ft[1] - 5]], 7.5, i ? o.pants : mix(o.pants, INK, .35), 2.4); c.beginPath(); c.roundRect(ft[0] - 6, ft[1] - 8, 16, 8, [4, 6, 2, 2]); c.fillStyle = o.boots || '#7a4a2c'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); };
  if (p.back) p.back(c);
  const lq = arm(lh, -1, mix(o.shirt, INK, .25)); doLeg(0); doLeg(1);
  // corpo
  c.save(); c.translate(0, hy + 3); c.rotate(lean); c.beginPath(); c.roundRect(-11.5, -27, 23, 29, [10, 10, 7, 7]); c.fillStyle = o.vest; c.fill();
  if (!o.civil) { c.save(); c.clip(); c.fillStyle = '#f6ff9a'; c.fillRect(-13, -13, 26, 4.5); c.fillRect(1, -30, 4.5, 18); c.restore(); } else { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(5, -24); c.lineTo(5, 1); c.stroke(); }
  c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke(); if (!o.civil) { c.beginPath(); c.roundRect(-11.5, -27, 23, 29, [10, 10, 7, 7]); c.stroke(); }
  c.restore();
  // testa
  c.save(); c.translate(sx + 2, sy - 13); c.rotate((p.head || 0) + lean * .3);
  if (o.hair) { disc(-7, 4, 6, o.hair, 2.4); }
  disc(0, 0, 12.5, o.skin, 2.8);
  const blink = (T * .9 + o.seed) % 3.4 < .12 || p.sleep; c.strokeStyle = c.fillStyle = INK; c.lineWidth = 2;
  for (const ex of [3, 9]) { c.beginPath(); if (blink) { c.moveTo(ex - 1.6, -.5); c.lineTo(ex + 1.6, -.5); c.stroke(); } else { c.ellipse(ex, -1, 1.5, 2.2, 0, 0, TAU); c.fill(); } }
  if (o.glasses) { c.lineWidth = 1.6; for (const ex of [2.5, 10]) { c.beginPath(); c.arc(ex, -1, 4.2, 0, TAU); c.stroke(); } }
  disc(13, 2.6, 3.4, mix(o.skin, RED, .25), 2.2);
  if (o.baffi) { c.beginPath(); c.ellipse(8.5, 6.3, 6, 2.8, .1, 0, TAU); c.fillStyle = o.baffi; c.fill(); c.lineWidth = 1.8; c.stroke(); }
  else { c.beginPath(); c.lineWidth = 2; if (p.mouth || air || (o.say && sin(T * 20) > 0)) { c.arc(7, 6.2, 2.6, 0, Math.PI); c.closePath(); c.fillStyle = '#8c2f3c'; c.fill(); } else c.arc(6.5, 4.6, 3, .3, 2); c.stroke(); }
  if (o.cap) { c.beginPath(); c.moveTo(-12.500, -5); c.quadraticCurveTo(-12, -16, 2, -15); c.quadraticCurveTo(12, -14, 18, -6); c.closePath(); c.fillStyle = o.cap; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
  else { c.beginPath(); c.arc(0, -4, 13.5, Math.PI, 0); c.lineTo(20, -3.500); c.quadraticCurveTo(20, -1, 17, -1.500); c.lineTo(-13.500, -2); c.closePath(); c.fillStyle = o.hat; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.beginPath(); c.roundRect(-3.500, -20, 7, 11, 3); c.fillStyle = mix(o.hat, WHI, .35); c.fill(); c.lineWidth = 2.2; c.stroke();
    if (o.lamp) { disc(13, -8, 4, '#fff6c0', 2.2); } }
  c.restore();
  const rq = arm(rh, 1, o.shirt); if (p.tool) p.tool(rq, lq); c.restore();
}

/* cast */
const bolt = [worker('bolt', { hat: YEL, vest: ORA, baffi: '#6b3b22' }), worker('bolt', { hat: WHI, vest: '#ff5d5d', hair: '#3b2417' })];
const painter = worker('paint', { hat: PINK, vest: WHI, shirt: TEAL, pants: '#e9e3f5', hair: '#c94f2c' });
const mason = worker('mason', { hat: ORA, vest: YEL, shirt: '#e0503d', baffi: '#2b2036' });
const puller = worker('pull', { hat: TEAL, vest: ORA, shirt: '#7b4fc9' });
const hauA = worker('haul', { hat: YEL, vest: ORA }), hauB = worker('haul', { hat: '#6fb5ff', vest: YEL, hair: '#e7b94c', shirt: '#2f9e7d' });
const boss = worker('boss', { hat: WHI, vest: RED, shirt: WHI, pants: '#51497a', baffi: '#e8e2ea', skin: SKIN[0] });
const uma = worker('uma', { civil: 1, vest: '#b99a72', shirt: '#b99a72', pants: '#6c6f86', cap: '#7f6a52', glasses: 1, hair: '#f2eef0', skin: SKIN[0], glove: SKIN[0], boots: '#4b3a38' });
const miner = worker('mine', { hat: ORA, vest: '#5aa7e8', lamp: 1, baffi: '#b5532a' }), cart = worker('cart', { hat: YEL, vest: '#8d6be0', lamp: 1 }), miner2 = worker('mine', { hat: TEAL, vest: ORA, lamp: 1 });
const coffee = worker('coffee', { hat: '#6fb5ff', vest: YEL, baffi: '#3b2417', shirt: '#c9563f' });
const CAST = () => [bolt[0], bolt[1], painter, mason, puller, hauA, hauB, boss, uma, miner, cart].concat(L.wide ? [coffee] : [], L.tun2 ? [miner2] : []);
const LINES = {
  bolt: ['REGGE, REGGE.', 'A OCCHIO È DRITTA.', 'MARTELLO!', 'UN PO\' A DESTRA... L\'ALTRA DESTRA!', 'CHI HA PRESO LE VITI?'],
  paint: ['È ARTE MODERNA.', 'HO FINITO I PIXEL.', 'UNA MANO E VIA.', 'QUESTO ERA BLU?'],
  mason: ['LOREM... IPSUM... DOLOR...', 'QUI MANCA UN PUNTO E VIRGOLA.', 'PASSAMI UN PARAGRAFO.', 'TESTO A PIOMBO!'],
  pull: ['CI SIAMO QUASI!', 'DAI... CHE... CARICA!', 'È SEMPRE L\'ULTIMO 1%.'],
  haul: ['PIANO, È UN PULSANTE!', 'PESA COME UN POPUP.', 'DOVE LO METTO?', 'OCCHIO ALLO SPIGOLO!'],
  boss: ['DOMANI È PRONTO!', 'SU SU SU!', 'CHI HA APPROVATO QUESTO?', 'PIÙ GRANDE IL LOGO!', 'CASCO IN TESTA!'],
  uma: ['AI MIEI TEMPI SI FACEVA IN HTML.', 'QUELLA GRU È STORTA.', 'IO AVREI FATTO DIVERSO.', 'CI VUOLE PIÙ CEMENTO.', 'MAH.', 'E LO CHIAMANO CENTRATO?'],
  mine: ['HO TROVATO UN COOKIE!', 'QUI SOTTO È TUTTO LEGACY.', 'SCAVA, SCAVA...', 'C\'È UN BUG. GROSSO.'],
  cart: ['PISTA!', 'UN ALTRO CARICO DI DATI.', 'CHI HA SPENTO LA LUCE?'],
  coffee: ['CINQUE MINUTI.', 'IN PAUSA DAL 1998.', 'SENZA CAFFÈ NON COMPILA.'],
};

/* ───────── sfondo fisso ───────── */
function layer(draw) { const k = document.createElement('canvas'); k.width = cv.width; k.height = cv.height; const old = c; c = k.getContext('2d'); c.setTransform(S * DPR, 0, 0, S * DPR, 0, 0); draw(); c = old; return k; }
function drawSkyline() {
  const r = seeded(77), base = L.G + 4;
  for (const [a, hh, sw] of [[.1, .42, 120], [.15, .27, 86]]) {
    c.fillStyle = `rgba(38,44,110,${a})`; let x = -30;
    while (x < W + 30) { const w = sw * (.6 + r() * .8), h = L.G * hh * (.45 + r() * .75);
      c.fillRect(x, base - h, w, h);
      if (r() < .45) { for (let i = 0; i < 4; i++) c.fillRect(x + w * (.12 + i * .24), base - h - 16 - r() * 16, 3, 34); } // ferri d'attesa
      else if (r() < .5) { c.fillRect(x + w * .5, base - h - 80, 5, 80); c.fillRect(x + w * .5 - 24, base - h - 80, 96, 4); c.fillRect(x + w * .5 + 58, base - h - 80, 2, 26); }
      c.save(); c.fillStyle = 'rgba(255,255,255,.13)'; for (let yy = base - h + 14; yy < base - 20; yy += 24) for (let xx = x + 10; xx < x + w - 14; xx += 20) if (r() < .5) c.fillRect(xx, yy, 9, 11); c.restore();
      x += w + 4 + r() * 18; }
  }
}
function drawTower() {
  const x = L.tower, j = L.jib;
  lattice(x - 15, x + 15, j, L.G + 6, 30, YEL);
  bar([[x, j - 46], [L.jibL + (x - L.jibL) * .35, j - 4]], 2, STEEL, 1.8); bar([[x, j - 46], [L.jibR - 20, j - 4]], 2, STEEL, 1.8);
  poly([[x - 15, j - 4], [x, j - 50], [x + 15, j - 4]], YEL); lattice(L.jibL, L.jibR, j - 16, j, 26, YEL);
  box(L.jibR - 62, j - 10, 44, 42, 4, '#8f98ad'); box(L.jibR - 62, j + 8, 44, 5, 0, INK, 0);
  stripes(L.jibL - 4, j - 20, 12, 24, RED, WHI, 8);
}
function drawFrame() {
  const { fx, fy, fw, fb, G } = L;
  for (const x of [fx + 18, fx + fw * .34, fx + fw * .66, fx + fw - 18]) bar([[x, fb - 4], [x, G + 6]], 9, STEEL, 2.8, 'butt');
  for (const [a, b] of [[18 / fw, .34], [.34, .66], [.66, 1 - 18 / fw]]) { bar([[fx + fw * a, fb], [fx + fw * b, G]], 3, STEEL, 2); bar([[fx + fw * b, fb], [fx + fw * a, G]], 3, STEEL, 2); }
  for (const x of [fx + 18, fx + fw * .34, fx + fw * .66, fx + fw - 18]) box(x - 13, G, 26, 9, 2, '#8f98ad');
  box(fx, fy, fw, fb - fy, 12, BLU, 4);
  c.save(); c.beginPath(); c.roundRect(fx + 2, fy + 2, fw - 4, fb - fy - 4, 10); c.clip();
  c.lineWidth = 1; for (let i = 0, x = fx + 12; x < fx + fw; x += 18, i++) { c.strokeStyle = i % 5 ? 'rgba(190,212,255,.13)' : 'rgba(190,212,255,.28)'; c.beginPath(); c.moveTo(x, fy); c.lineTo(x, fb); c.stroke(); }
  for (let i = 0, y = fy + 44; y < fb; y += 18, i++) { c.strokeStyle = i % 5 ? 'rgba(190,212,255,.13)' : 'rgba(190,212,255,.28)'; c.beginPath(); c.moveTo(fx, y); c.lineTo(fx + fw, y); c.stroke(); }
  c.fillStyle = WHI; c.fillRect(fx, fy, fw, 34); c.restore();
  stroke([[fx + 2, fy + 34], [fx + fw - 2, fy + 34]], 3.5, INK); box(fx, fy, fw, fb - fy, 12, null, 4);
  [RED, YEL, '#3fc380'].forEach((k, i) => disc(fx + 20 + i * 20, fy + 17, 6.5, k, 2.6));
  box(fx + 82, fy + 7, fw - 82 - 46, 20, 10, '#e7e9f5', 2.6); text('LUIS.AL', fx + 98, fy + 17.5, 8.5, INK, { left: 1 });
  for (let i = 0; i < 3; i++) stroke([[fx + fw - 32, fy + 11 + i * 6], [fx + fw - 16, fy + 11 + i * 6]], 2.8, INK);
  for (const y of L.deck) { // ponteggi
    box(fx + 6, y, fw - 12, 10, 2, WOOD, 2.8); for (let x = fx + 70; x < fx + fw - 20; x += 96) stroke([[x, y + 1], [x, y + 9]], 1.8, INK);
    for (let x = fx + 34; x < fx + fw - 12; x += 120) { disc(x, y + 5, 1.6, INK, 0); disc(x + 9, y + 5, 1.6, INK, 0); }
  }
}
function drawSoil() {
  const { G, cut, pit, es } = L, r = seeded(912);
  c.fillStyle = SAND; c.fillRect(-5, G, W + 10, cut - G + 4); stroke([[-5, G], [W + 5, G]], 3.5, INK);
  c.fillStyle = 'rgba(160,96,44,.28)'; for (let i = 0; i < W / 14; i++) { c.beginPath(); c.ellipse(r() * W, G + 8 + r() * 70, 3 + r() * 9, 1.6 + r() * 1.5, 0, 0, TAU); c.fill(); }
  c.strokeStyle = 'rgba(150,88,40,.5)'; c.lineWidth = 3; c.setLineDash([9, 7]); for (const y of [G + 30, G + 66]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.setLineDash([]);
  const cols = ['#c9623f', '#a94a36', '#87382f', '#652a2b'], n = cols.length, d = (H - cut) / n;
  cols.forEach((k, i) => { c.fillStyle = k; c.beginPath(); const y = cut + i * d; c.moveTo(-5, H + 5); c.lineTo(-5, y); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y + (i ? sin(x * .011 + i * 2) * 9 + sin(x * .037 + i) * 4 : 0)); c.lineTo(W + 5, H + 5); c.fill(); });
  c.fillStyle = 'rgba(33,28,59,.16)'; for (let i = 0; i < W * (H - cut) / 5200; i++) { c.beginPath(); c.ellipse(r() * W, cut + 14 + r() * (H - cut), 3 + r() * 8, 2 + r() * 4, r() * 3, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(255,214,160,.2)'; for (let i = 0; i < W * (H - cut) / 6000; i++) { c.beginPath(); c.arc(r() * W, cut + 10 + r() * (H - cut), 1.5 + r() * 2.5, 0, TAU); c.fill(); }
  stroke([[-5, cut], [W + 5, cut]], 3.5, INK);
  // scavo
  const py = G + 58, pd = L.wide ? 66 : 72, e = es;
  poly([[pit - 46 * e, py], [pit - 38 * e, py + 34], [pit - 40 * e, py + pd * .7], [pit - 22 * e, py + pd], [pit + 8 * e, py + pd - 4], [pit + 30 * e, py + pd + 2], [pit + 42 * e, py + pd * .6], [pit + 38 * e, py + 24], [pit + 48 * e, py]], '#4e2129', 3.5);
  poly([[pit - 46 * e, py], [pit - 40 * e, py + 12], [pit + 41 * e, py + 10], [pit + 48 * e, py]], '#6d2f2f', 0);
  // galleria
  const tunnel = (x0, x1, y, h, open) => { c.beginPath(); c.moveTo(x1, y); for (let x = x1; x > x0 + 26; x -= 34) c.lineTo(x, y + (r() - .5) * 7); c.quadraticCurveTo(x0 - 6, y + 4, x0, y + h * .5); c.lineTo(x0 + 4, y + h); c.lineTo(x1, y + h); if (!open) c.closePath(); c.fillStyle = '#3a1a2a'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
    for (let x = x0 + 90; x < x1; x += 128) { bar([[x, y + h - 2], [x, y + 9]], 7, WOOD, 2.4, 'butt'); bar([[x - 22, y + 7], [x + 22, y + 7]], 7, WOOD, 2.4); } };
  const t = L.tun; tunnel(t.x, W + 30, t.y, t.h, 1);
  for (let x = t.x + 62; x < W; x += 20) box(x, t.y + t.h - 5, 9, 5, 1, WOOD, 1.8); stroke([[t.x + 56, t.y + t.h - 7], [W + 5, t.y + t.h - 7]], 3.5, STEEL);
  if (L.tun2) { const q = L.tun2; tunnel(-40, W * .62, q.y, q.h, 1); c.save(); c.restore(); }
  // reperti sepolti
  const bury = (x, y, a, fn) => { c.save(); c.translate(x, y); c.rotate(a); fn(); c.restore(); };
  const by = L.wide ? H - 34 : H - 40;
  if (L.wide) {
    bury(L.ex - 18, H - 62, -.16, () => { box(-22, -22, 44, 44, 4, '#5a78c9', 2.8); box(-12, -22, 22, 14, 1, STEEL, 2.2); box(-14, 1, 28, 21, 1, WHI, 2.2); });
    bury(L.ex + 92, H - 34, .12, () => { text('<MARQUEE>', 0, 0, 13, '#f1cf9d', { b: 3 }); });
    bury(t.x - 92, by - 34, .3, () => { disc(0, 0, 21, '#dd9b55', 2.8); for (const [a, b] of [[-8, -6], [6, -9], [2, 5], [-9, 8], [11, 4]]) disc(a, b, 2.8, '#5b2b22', 0); });
  } else if (L.tun2) bury(W * .82, L.tun2.y + 44, .2, () => { box(-22, -22, 44, 44, 4, '#5a78c9', 2.8); box(-12, -22, 22, 14, 1, STEEL, 2.2); box(-14, 1, 28, 21, 1, WHI, 2.2); });
  bury(L.wide ? t.x - 196 : W * .16, L.wide ? H - 92 : t.y + t.h * .62, -.25, () => { bar([[-16, 0], [16, 0]], 6, WHI, 2.4); for (const [a, b] of [[-18, -4], [-18, 5], [18, -4], [18, 5]]) disc(a, b, 5, WHI, 2.4); box(-14, -3, 28, 6, 0, WHI, 0); });
}
function drawProps() {
  const { G, fx, fw, tower, wide } = L;
  if (wide) { // cartello avviso + wc + baracca
    if (fx > 250) wc(fx - 262 > 30 ? fx - 285 : 40, G + 8);
    if (W - tower > 330) { const x = tower + 190; box(x, G - 88, 150, 96, 5, '#57b8c9', 3.2); for (let i = 1; i < 6; i++) stroke([[x + i * 25, G - 84], [x + i * 25, G + 4]], 1.6, 'rgba(33,28,59,.35)'); box(x - 6, G - 98, 162, 13, 4, WHI); box(x + 14, G - 62, 34, 70, 3, YEL); box(x + 66, G - 64, 62, 34, 3, '#ffe9a3'); stroke([[x + 97, G - 62], [x + 97, G - 32]], 2.6, INK); text('UFFICIO', x + 98, G - 76, 8); }
  }
}
function wc(x, y) { box(x, y - 96, 50, 96, 5, '#3aa7a0', 3.2); box(x - 4, y - 104, 58, 13, 5, WHI); box(x + 8, y - 76, 34, 72, 3, '#7fdcd0', 2.8); text('WC', x + 25, y - 58, 11); disc(x + 36, y - 34, 2.6, RED, 1.8); hitsStatic.push({ x, y: y - 100, w: 50, h: 100, fn: () => { wcSay.say = { txt: 'OCCUPATO!', t: 0, l: 2 }; wcSay.x = x + 25; wcSay.y = y - 34; } }); }
let hitsStatic = []; const wcSay = { x: 0, y: 0, jy: 0, s: 1, say: null };
function rebuild() { hitsStatic = []; layerSky = layer(drawSkyline); layerSet = layer(() => { drawTower(); drawProps(); drawFrame(); drawSoil(); }); }

/* ───────── gru: pendolo vero, carica e scarica ───────── */
const crane = { x: 0, v: 0, rope: 60, rv: 0, a: 0, av: 0, st: 'next', t: 0, load: null, slot: null, src: null, sweep: null };
let wreckAsked = false;
const ropeY = y => y - L.jib - 10;
function drive(tx, tr, dt, vx = 430, vr = 400) {
  const go = (p, v, t, m, a) => { const want = clamp((t - p) * 4, -m, m); return v + clamp(want - v, -a * dt, a * dt); };
  const ov = crane.v; crane.v = go(crane.x, crane.v, tx, vx, 1100); crane.rv = go(crane.rope, crane.rv, tr, vr, 1500);
  crane.x += crane.v * dt; crane.rope = max(24, crane.rope + crane.rv * dt); crane.acc = (crane.v - ov) / max(dt, .001);
  return abs(crane.x - tx) < 2.5 && abs(crane.rope - tr) < 3 && abs(crane.v) < 24 && abs(crane.rv) < 24;
}
const hook = () => [crane.x + sin(crane.a) * crane.rope, L.jib + 10 + cos(crane.a) * crane.rope];
const topOf = 15; // distanza gancio -> cima lettera
function knock(s, vx, vy) { if (s.st !== 2) return; s.st = 1; days = 0; dayT = 0; const p = { ch: s.ch, col: s.col, x: s.x, y: s.y, vx, vy, a: 0, va: rnd(-4, 4), rest: false, slot: s, fl: L.G + 26 + rnd(16) }; pieces.push(p); sparks(s.x, s.y, 8); return p; }
function updCrane(dt) {
  const k = crane, travel = 46; k.t += dt; k.acc = 0;
  const hang = L.lh / 2 + topOf, low = (tx, tr) => drive(tx, abs(k.x - tx) < 90 ? tr : min(tr, travel), dt);
  const to = st => { k.st = st; k.t = 0; };
  if (k.st === 'next') {
    drive(k.x, travel, dt);
    if (wreckAsked) { wreckAsked = false; speakLater = []; return to('ballGet'); }
    const p = pieces.find(p => p.rest && p.slot), s = p ? p.slot : slots.find(s => s.st === 0);
    if (s) { k.slot = s; k.src = p || null; to('fetch'); } else if (slots.every(s => s.st === 2)) { to('party'); party(); }
  } else if (k.st === 'fetch') {
    const p = k.src; if (p && !pieces.includes(p)) return to('next');
    const x = p ? p.x : L.crate, y = p ? p.y - L.lh * .3 : L.G - 34;
    if (low(x, ropeY(y))) to('grab');
  } else if (k.st === 'grab') {
    drive(k.x, k.rope, dt); if (k.t > .3) { if (k.src) pieces.splice(pieces.indexOf(k.src), 1); k.slot.st = 1; k.load = { ch: k.slot.ch, col: k.slot.col, a0: k.src ? k.src.a : 0, t: 0 }; to('carry'); }
  } else if (k.st === 'carry') { if (low(k.slot.x, ropeY(k.slot.y - hang)) && abs(k.a) < .035) to('fix'); }
  else if (k.st === 'fix') {
    drive(k.slot.x, ropeY(k.slot.y - hang), dt); k.a *= .9; if (k.t > 1.15) { k.slot.st = 2; k.slot.pop = 0; k.load = null; sparks(k.slot.x, k.slot.y + L.lh * .3, 12); to('next'); }
  } else if (k.st === 'party') { drive(L.fx + L.fw * .5, travel, dt); if (k.t > 8.5) to('ballGet'); }
  else if (k.st === 'ballGet') { if (low(L.crate, ropeY(L.G - 46))) { k.load = { ball: 1 }; speak(boss, 'CAMBIO DI PROGRAMMA!', 3); hop(boss); to('ballUp'); } }
  else if (k.st === 'ballUp') { if (drive(min(L.crate, L.fx + L.fw + 40), ropeY(L.row[0] - 22), dt)) to('sweep0'); }
  else if (k.st === 'sweep0' || k.st === 'sweep1') {
    const r1 = k.st === 'sweep1', tx = r1 ? L.fx + L.fw - 30 : L.fx + 30; const ok = drive(tx, ropeY(L.row[r1 ? 1 : 0] - 18), dt, 620, 520);
    const [hx, hy] = hook(); for (const s of slots) if (s.st === 2 && hypot(s.x - hx, s.y - hy - 22) < 34 + L.lh * .42) { const p = knock(s, clamp(k.v * .5, -300, 300) + rnd(-70, 70), rnd(-330, -90)); p.slot = null; s.st = 1; parts.push({ k: 'w', x: s.x, y: s.y, t: 0, l: .45 }); }
    if (ok || k.t > 6) { if (r1) { slots.forEach(s => { if (s.st === 2) { const p = knock(s, rnd(-60, 60), -80); p.slot = null; } }); clearPage(); to('ballBack'); } else to('sweep1'); }
  } else if (k.st === 'ballBack') { if (low(L.crate, ropeY(L.G - 46))) { k.load = null; dozer.on = true; dozer.x = -190; to('wait'); } }
  else if (k.st === 'wait') { drive(k.x, travel, dt); if (!dozer.on) { pieces = []; phraseI++; makeSlots(); to('next'); } }
  // pendolo
  const len = max(60, k.rope + 30); k.av += (-(1500 / len) * sin(k.a) - k.acc / len * .55) * dt; k.av *= Math.exp(-dt * (k.st === 'carry' && abs(k.x - k.slot.x) < 60 ? 5.5 : 1.7)); k.a = clamp(k.a + k.av * dt, -.6, .6);
  if (k.load) k.load.t = min(1, (k.load.t || 0) + dt * 2.2);
}
let speakLater = [];
function party() {
  confetti(L.fx + L.fw * .2, L.fy + 60, 46); confetti(L.fx + L.fw * .8, L.fy + 60, 46); CAST().forEach(o => hop(o, rnd(190, 280)));
  speakLater = [[.3, boss, 'FINITO!'], [2.6, uma, 'MANCA UN PIXEL.'], [5, boss, '...'], [6.6, boss, 'SI RIFÀ TUTTO!']];
}
function clearPage() { for (const b of btns) if (b.st === 2) { b.st = 3; b.vx = rnd(-120, 120); b.vy = rnd(-260, -80); b.a = 0; b.va = rnd(-3, 3); } for (const q of bricks) if (q.on) { q.on = 0; parts.push({ k: 'b', x: q.x + q.w / 2, y: q.y, w: q.w, vx: rnd(-60, 60), vy: rnd(-160, -30), a: 0, va: rnd(-5, 5), t: 0, l: 1.3 }); } brickI = 0; msT = 0; }
function drawCrane() {
  const k = crane, [hx, hy] = hook(), x = k.x; // operatore
  const bx = L.tower - 40, by = L.jib + 4; box(bx - 22, by, 40, 44, 5, ORA); box(bx - 17, by + 6, 24, 22, 3, '#c9f1f5', 2.4); c.save(); c.beginPath(); c.rect(bx - 16, by + 7, 22, 20); c.clip(); disc(bx - 4, by + 24, 9, SKIN[1], 2.2); c.beginPath(); c.arc(bx - 4, by + 20, 9.5, Math.PI, 0); c.fillStyle = WHI; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); c.restore();
  stroke([[x - 5, L.jib + 8], [hx - 3, hy - 8]], 1.8, INK); stroke([[x + 5, L.jib + 8], [hx + 3, hy - 8]], 1.8, INK);
  box(x - 17, L.jib - 1, 34, 11, 3, RED, 2.8); disc(x - 9, L.jib + 1, 3.5, STEEL, 2); disc(x + 9, L.jib + 1, 3.5, STEEL, 2);
  c.save(); c.translate(hx, hy); c.rotate(-k.a * .9);
  if (k.load && !k.load.ball) { const y = topOf + L.lh / 2, t = smooth(k.load.t), w = big(k.load.ch).w * L.k * .36 + 6; stroke([[0, 4], [-w, topOf + 4]], 2.2, INK); stroke([[0, 4], [w, topOf + 4]], 2.2, INK); letter(k.load.ch, 0, y, L.k, k.load.col, lerp(k.load.a0, 0, t)); }
  if (k.load && k.load.ball) { stroke([[0, 0], [0, 14]], 5, INK); ballDraw(0, 42, 30); }
  box(-8, -10, 16, 13, 4, YEL, 2.6); c.beginPath(); c.arc(0, 8, 5, -1.2, 2.6); c.lineWidth = 3.4; c.strokeStyle = INK; c.stroke(); c.restore();
}

/* ───────── pulsanti ───────── */
const LABELS = ['CLICCA QUI', 'OK', 'NON PREMERE', 'INVIA', 'ANNULLA', 'ACCETTO', 'SCOPRI', 'ANCORA']; let btns = [], labI = 0;
const haul = { st: 'rest', t: 2, x: 0, b: null };
function makeBtns(fill) { const r = L.btn, n = clamp(floor(r.h / 46), 2, 3), g = 9, h = min(46, (r.h - g * (n - 1)) / n), off = (r.h - n * h - (n - 1) * g) / 2; btns = []; for (let i = 0; i < n; i++) btns.push({ x: r.x + r.w / 2, y: r.y + off + h / 2 + (n - 1 - i) * (h + g), w: min(r.w, 190), h, st: 0, lab: '', col: [ORA, TEAL, YEL][i], press: 0 }); if (fill) { btns[0].st = 2; btns[0].lab = LABELS[labI++]; } }
function btnDraw(x, y, w, h, lab, col, a = 0, press = 0) { c.save(); c.translate(x, y); c.rotate(a); box(-w / 2, -h / 2 + 5, w, h - 4, h * .3, mix(col, INK, .4), 3); box(-w / 2, -h / 2 + press * 4, w, h - 5, h * .3, col, 3); stroke([[-w / 2 + h * .3, -h / 2 + 6 + press * 4], [w / 2 - h * .5, -h / 2 + 6 + press * 4]], 2, 'rgba(255,255,255,.6)'); const th = min(h * .34, (w - 22) / (textW(lab, 1) || 1)); text(lab, 0, -1 + press * 4, th, INK); c.restore(); }
function updHaul(dt) {
  const q = haul; q.t -= dt; const ly = L.G + 44; hauA.y = hauB.y = ly; const sp = 128;
  const b = q.b, half = b ? b.w * .3 : 40;
  if (q.st === 'rest') { q.x = W + 130; if (q.t < 0 && !['ballGet', 'ballUp', 'sweep0', 'sweep1', 'ballBack', 'wait', 'party'].includes(crane.st)) { const s = btns.find(b => b.st === 0); if (s) { s.st = 1; s.lab = LABELS[labI++ % LABELS.length]; q.b = s; q.st = 'in'; } } }
  else if (q.st === 'in') { q.x -= sp * dt; if (q.x <= b.x) { q.st = 'swing'; q.t = 1.5; speak(hauA, 'OH... ISSA!', 1.8); } }
  else if (q.st === 'swing') { if (q.t < 0) { q.st = 'fly'; q.t = .75; } }
  else if (q.st === 'fly') { if (q.t < 0) { b.st = 2; b.press = 1; sparks(b.x - b.w * .4, b.y, 5); sparks(b.x + b.w * .4, b.y, 5); q.st = 'ok'; q.t = 1; hop(hauA); hop(hauB, 200); } }
  else if (q.st === 'ok') { if (q.t < 0) q.st = 'out'; }
  else if (q.st === 'out') { q.x += sp * 1.15 * dt; if (q.x > W + 120) { q.st = 'rest'; q.t = rnd(2, 5); q.b = null; } }
  hauA.x = q.x - half; hauB.x = q.x + half;
  for (const b of btns) { b.press = max(0, b.press - dt * 4); if (b.st === 3) { b.vy += 900 * dt; b.fx = (b.fx ?? b.x) + b.vx * dt; b.fyy = (b.fyy ?? b.y) + b.vy * dt; b.a += b.va * dt; if (b.fyy > L.G + 30) { dust(b.fx, L.G + 34, 8); b.st = 0; b.fx = b.fyy = undefined; } } }
}
function drawHaul() {
  const q = haul, b = q.b, ly = L.G + 44; if (q.st === 'rest') return;
  if (q.st === 'in' || q.st === 'swing') {
    const sw = q.st === 'swing' ? sin((1.5 - q.t) / 1.5 * TAU * 2 - 1.5) * .5 + .5 : 0, up = q.st === 'in' ? abs(sin(T * 9)) * 2 : -sw * 15, wk = q.st === 'in' ? T * 9 : null;
    const pose = (i) => ({ walk: wk == null ? null : wk + i, crouch: sw * 1.2, rh: [6, -58 + sw * 14], lh: [-6, -58 + sw * 14], f: -1 }); man(hauA, pose(0)); man(hauB, pose(2));
    btnDraw(q.x, ly - 62 - b.h / 2 - up, b.w, b.h, b.lab, b.col, sin(T * 9) * .015);
  } else if (q.st === 'fly') { man(hauA, { rh: [8, -64], lh: [-6, -64], f: -1, mouth: 1 }); man(hauB, { rh: [8, -64], lh: [-6, -64], f: -1, mouth: 1 }); }
  else { const wk = q.st === 'out' ? T * 10 : null; man(hauA, { walk: wk, f: q.st === 'out' ? 1 : -1 }); man(hauB, { walk: wk == null ? null : wk + 2, f: q.st === 'out' ? 1 : -1 }); }
}
function drawBtns() {
  for (const b of btns) {
    if (b.st === 0 || b.st === 1) { c.save(); c.setLineDash([7, 6]); c.beginPath(); c.roundRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, b.h * .3); c.strokeStyle = '#b9d0ff'; c.lineWidth = 2; c.stroke(); c.restore(); }
    if (b.st === 2) { btnDraw(b.x, b.y, b.w, b.h, b.lab, b.col, 0, b.press); hits.push({ x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h, fn: () => { b.press = 1; if (b.lab === 'NON PREMERE') { if (!['ballGet', 'ballUp', 'sweep0', 'sweep1', 'ballBack', 'wait'].includes(crane.st)) { wreckAsked = true; if (crane.st === 'party') { crane.st = 'next'; } speak(boss, 'CHI HA PREMUTO?!', 3); hop(boss, 300); } } else confetti(b.x, b.y, 16); } }); }
  }
}
function drawFlyingBtns() { const q = haul; if (q.st === 'fly') { const b = q.b, t = 1 - q.t / .75, y0 = L.G - 20 - b.h / 2; btnDraw(lerp(q.x, b.x, t), lerp(y0, b.y, t) - sin(t * Math.PI) * 60, b.w, b.h, b.lab, b.col, TAU * smooth(t)); } for (const b of btns) if (b.st === 3) btnDraw(b.fx ?? b.x, b.fyy ?? b.y, b.w, b.h, b.lab, b.col, b.a); }

/* ───────── imbianchino ───────── */
const pnt = { p: 0, wait: 0, v: 0 }; const ART = [['#ffd98a', RED, '#3aa7a0', '#1f6f78', WHI], ['#2b2f78', '#fff0b8', '#7b4fc9', '#4d2f99', '#ffd0e0'], ['#ffc2cf', YEL, '#ff7a2f', '#c9452f', WHI]];
function art(r, a) { c.fillStyle = a[0]; c.fillRect(r.x, r.y, r.w, r.h); const m = min(r.w, r.h); c.fillStyle = a[1]; c.beginPath(); c.arc(r.x + r.w * .72, r.y + r.h * .32, m * .16, 0, TAU); c.fill(); c.fillStyle = a[2]; c.beginPath(); c.moveTo(r.x, r.y + r.h); c.lineTo(r.x + r.w * .34, r.y + r.h * .3); c.lineTo(r.x + r.w * .72, r.y + r.h); c.fill(); c.fillStyle = a[4]; c.beginPath(); c.moveTo(r.x + r.w * .34, r.y + r.h * .3); c.lineTo(r.x + r.w * .26, r.y + r.h * .465); c.lineTo(r.x + r.w * .33, r.y + r.h * .42); c.lineTo(r.x + r.w * .37, r.y + r.h * .5); c.lineTo(r.x + r.w * .43, r.y + r.h * .465); c.fill(); c.fillStyle = a[3]; c.beginPath(); c.moveTo(r.x + r.w * .4, r.y + r.h); c.lineTo(r.x + r.w * .72, r.y + r.h * .52); c.lineTo(r.x + r.w, r.y + r.h * .9); c.lineTo(r.x + r.w, r.y + r.h); c.fill(); }
const PR = 5;
function updPaint(dt) { if (pnt.wait > 0) { pnt.wait -= dt; if (pnt.wait <= 0) { pnt.p = 0; pnt.v++; } } else { pnt.p += dt / 21; if (pnt.p >= 1) { pnt.p = 1; pnt.wait = 7; speak(painter, pick(['CAPOLAVORO.', 'FATTO! ANZI NO.'])); hop(painter); } } }
function drawPaint() {
  const r = L.img, rh = r.h / PR, q = min(pnt.p * PR, PR - .0001), i = floor(q), fr = smooth(q - i), dir = i % 2, x = r.x + r.w * (dir ? 1 - fr : fr), done = pnt.wait > 0;
  c.save(); c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 6); c.clip();
  if (pnt.v === 0) { c.fillStyle = '#d5dcf0'; c.fillRect(r.x, r.y, r.w, r.h); c.strokeStyle = '#a9b4d6'; c.lineWidth = 3; c.beginPath(); c.moveTo(r.x, r.y); c.lineTo(r.x + r.w, r.y + r.h); c.moveTo(r.x + r.w, r.y); c.lineTo(r.x, r.y + r.h); c.stroke(); } else art(r, ART[(pnt.v - 1) % 3]);
  c.beginPath(); if (done) c.rect(r.x, r.y, r.w, r.h); else { c.rect(r.x, r.y, r.w, i * rh + .6); if (dir) c.rect(x, r.y + i * rh, r.x + r.w - x, rh); else c.rect(r.x, r.y + i * rh, x - r.x, rh); } c.clip(); art(r, ART[pnt.v % 3]); c.restore();
  box(r.x, r.y, r.w, r.h, 6, null, 3.4);
  const s = painter.s = clamp(r.h / 190, .58, .82), ty = r.y + (i + .5) * rh, want = clamp(ty + 46 * s, r.y + 60 * s, r.y + r.h - 5); pnt.y = pnt.y === undefined ? want : lerp(pnt.y, done ? r.y + r.h - 5 : want, .06); const py = pnt.y;
  for (const px of [r.x + 14, r.x + r.w - 14]) stroke([[px, L.deck[1] + 11], [px, py]], 2.2, INK);
  const rx = clamp(x, r.x + 8, r.x + r.w - 8); painter.y = py; const side = rx > r.x + r.w * .5 ? 1 : -1; pnt.sx = pnt.sx === undefined ? side : lerp(pnt.sx, side, .05); painter.x = clamp(rx - pnt.sx * 30 * s, r.x + 18 * s, r.x + r.w - 18 * s); const f = rx >= painter.x ? 1 : -1; painter.f = f;
  const hx = abs(rx - painter.x) / s, hyy = (ty - py) / s;
  man(painter, done ? { rh: [10, -24], lh: [-8, -24] } : { walk: abs(sin(fr * Math.PI)) > .05 ? T * 7 : null, rh: [clamp(hx * .6, 8, 22), clamp(hyy, -62, -18)], tool: h => { stroke([h, [hx - 3, hyy + 4]], 3.4, INK); box(hx - 5, hyy - 9, 9, 18, 3, ART[pnt.v % 3][1], 2.4); } });
  box(r.x + 5, py, r.w - 10, 7, 2, WOOD, 2.6); box(r.x + 22, py - 12, 13, 12, 2, STEEL, 2.2); c.fillStyle = ART[pnt.v % 3][1]; c.fillRect(r.x + 24, py - 13, 9, 4);
}

/* ───────── muratore del testo ───────── */
let bricks = [], brickI = 0, msT = 0;
function makeBricks(n = 0) { const r = L.txt, rows = clamp(floor(r.h / 25), 3, 6), h = 15, r2 = seeded(31 + phraseI); bricks = []; const st = min(25, (r.h - 10) / rows); for (let i = 0; i < rows; i++) { let x = r.x; const end = r.x + r.w * (i === 0 ? .62 : .93 + r2() * .07); while (x < end - 16) { let w = min(r.w * (.2 + r2() * .22), end - x); if (end - x - w < 24) w = end - x; bricks.push({ x, y: r.y + r.h - 6 - h / 2 - i * st, w: w - 5, h, on: 0, pop: 1, c: r2() }); x += w; } } brickI = min(n, bricks.length); for (let i = 0; i < brickI; i++) bricks[i].on = 1; }
function updMason(dt) { mason.s = L.ls * .92; mason.y = L.txt.y + L.txt.h + 10; if (brickI >= bricks.length) { msT = 0; return; } msT += dt / 2; if (msT >= 1) { const b = bricks[brickI]; b.on = 1; b.pop = 0; dust(b.x + b.w / 2, b.y + 6, 4, '#dfe6fa', 30); brickI++; msT = 0; } for (const b of bricks) b.pop = min(1, b.pop + dt * 4); }
function brick(x, y, w, h, k) { box(x, y - h / 2, w, h, 4, k > .8 ? TEAL : k > .65 ? YEL : WHI, 2.6); stroke([[x + 6, y], [x + w - 6, y]], 2.4, 'rgba(33,28,59,.35)'); }
function drawMason() {
  const r = L.txt; c.save(); c.setLineDash([4, 6]); for (const b of bricks) if (!b.on) stroke([[b.x + 4, b.y], [b.x + b.w - 4, b.y]], 2, 'rgba(185,208,255,.65)'); c.restore();
  for (const b of bricks) if (b.on) { const o = (1 - smooth(b.pop)) * -5; brick(b.x, b.y + o, b.w, b.h, b.c); }
  const home = r.x + r.w - 14 * mason.s, b = bricks[brickI], s = mason.s;
  if (!b) { mason.x = home; mason.f = -1; man(mason, { rh: [12, -32], lh: [-6, -18], tool: h => { box(h[0] - 4, h[1] - 8, 10, 10, 2, WHI, 2.2); } }); return; }
  const tx = clamp(b.x + b.w / 2, r.x + 8, r.x + r.w - 10), t = msT; let x, hold = t > .12, f, up = 0;
  if (t < .5) { x = lerp(home, tx, smooth((t - .12) / .38)); f = -1; } else if (t < .72) { x = tx; f = -1; up = smooth((t - .5) / .18); } else { x = lerp(tx, home, smooth((t - .72) / .28)); f = 1; hold = false; }
  if (t < .12) x = home; mason.x = x; mason.f = f; const hy = lerp(-30, clamp((b.y - mason.y) / s, -62, -10), up), moving = (t > .12 && t < .5 || t >= .72) && abs(tx - home) > 12;
  man(mason, { walk: moving ? T * 11 : null, rh: hold || up ? [12, hy] : null, lh: hold || up ? [4, hy] : null, crouch: t < .12 ? 1 : 0 });
  if (hold || (up && t < .72)) brick(x + f * 12 * s - b.w / 2, lerp(mason.y - 32 * s, b.y, up), b.w, b.h, b.c);
}

/* ───────── barra di caricamento elastica ───────── */
const prog = { p: .58, st: 'go', t: 0 };
function updProg(dt) { const q = prog; q.t += dt; if (q.st === 'go') { q.p += dt * (.045 + .035 * sin(T * 5)) * (q.p > .9 ? .45 : 1); if (q.p >= .99) { q.p = .99; q.st = 'strain'; q.t = 0; speak(puller, pick(['CI SIAMO QUASI!', 'GNNNNN!', 'L\'ULTIMO 1%...']), 2.4); } } else if (q.st === 'strain') { if (q.t > 3.2) { q.st = 'snap'; q.t = 0; q.from = q.p; speak(puller, 'NOOOOO!', 1.6); } } else if (q.st === 'snap') { const t = min(1, q.t / .7); q.p = lerp(q.from, .07, 1 - (1 - t) ** 3); if (t >= 1) { q.st = 'sad'; q.t = 0; dust(puller.x, L.fy, 8, '#fff'); } } else if (q.t > 2) { q.st = 'go'; } }
function drawProg() {
  const q = prog, x0 = L.fx + 24, x1 = L.fx + L.fw - 86, y = L.fy - 22, w = x1 - x0, jig = q.st === 'strain' ? sin(T * 45) * 1.4 : 0, ex = x0 + w * q.p + jig;
  box(x0 - 4, y, w + 8, 18, 9, '#3a3561', 3); c.save(); c.beginPath(); c.roundRect(x0, y + 3, max(12, ex - x0), 12, 6); c.clip(); c.fillStyle = '#58d68d'; c.fillRect(x0, y, w, 20); c.fillStyle = '#8ff0b5'; const st = 22 * (.35 + q.p); for (let x = x0 - 30; x < ex; x += st) { c.beginPath(); c.moveTo(x, y + 18); c.lineTo(x + st * .4, y + 18); c.lineTo(x + st * .4 + 10, y); c.lineTo(x + 10, y); c.fill(); } c.restore();
  box(x1 + 18, y - 18, 54, 25, 4, INK, 3); text(Math.round(q.p * 100) + '%', x1 + 45, y - 5.5, 11, q.p > .9 ? '#ffb35c' : '#8ff0b5'); stroke([[x1 + 45, y + 8], [x1 + 45, L.fy - 2]], 4, INK);
  const s = puller.s = .8; puller.x = ex + 21 * s; puller.y = L.fy - 2; puller.f = 1; const pull = [[(ex - puller.x) / s + 3, -14], [(ex - puller.x) / s + 6, -18]];
  if (q.st === 'go') man(puller, { walk: T * 6, lean: .42, rh: pull[0], lh: pull[1] }); else if (q.st === 'strain') man(puller, { walk: T * 22, lean: .62, rh: pull[0], lh: pull[1], mouth: 1 });
  else if (q.st === 'snap') man(puller, { rot: -q.t * 8, rh: pull[0], lh: pull[1], mouth: 1 }); else man(puller, { sit: 1, crouch: 1.2, head: .35, rh: [12, -8], lh: [8, -8] });
}

/* ───────── ruspe e camion ───────── */
const KF = [[0, 146, -52, .2], [.9, 160, 16, -.2], [1.5, 168, 22, .1], [2.4, 140, 24, 1.2], [3.2, 138, -66, 1.5], [4.3, 226, -122, 1.45], [4.75, 228, -120, 1.4], [5.15, 230, -116, -.5], [5.7, 226, -118, -.5], [6.8, 146, -52, .2]];
const exc = { t: 0, load: 0, item: null }, dmp = { x: 0, st: 'park', load: 0, t: 0 };
const FIND = [null, null, 'bone', null, 'boot', null, 'html', null, 'fish'];
function updExc(dt) {
  const wait = exc.t > 3.15 && exc.t < 3.3 && dmp.st !== 'park'; if (!wait) { const a = exc.t; exc.t += dt; const pass = v => a < v && exc.t >= v;
    if (pass(1.5)) dust(L.pit, L.G + 66, 6, '#b5653f'); if (pass(2.4)) { exc.load = 1; exc.item = pick(FIND); dust(L.pit, L.G + 60, 7, '#b5653f'); } if (pass(5.1)) { exc.load = 0; dmp.load++; dust(dmp.x, L.G - 2, 8, '#b5653f', 40); if (dmp.load >= 3) { dmp.st = 'wait'; dmp.t = .9; } } if (exc.t >= 6.8) exc.t -= 6.8; }
  if (dmp.st === 'wait') { dmp.t -= dt; if (dmp.t < 0) { dmp.st = 'out'; dmp.v = 0; } } else if (dmp.st === 'out') { dmp.v = min(230, dmp.v + 150 * dt); dmp.x += dmp.v * dt; if (rnd() < dt * 14) dust(dmp.x - 44 * L.es, L.G + 72, 1); if (dmp.x > W + 130) { dmp.st = 'away'; dmp.t = 2.5; dmp.load = 0; } } else if (dmp.st === 'away') { dmp.t -= dt; if (dmp.t < 0) dmp.st = 'back'; } else if (dmp.st === 'back') { const d = dmp.x - L.dump; dmp.x -= clamp(d * 1.6, 14, 150) * dt; if (d < 2) { dmp.x = L.dump; dmp.st = 'park'; } }
}
function dirt(x, y, w, h) { c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x - w * .3, y - h, x - w * .08, y - h * .85); c.quadraticCurveTo(x + w * .1, y - h * 1.25, x + w * .25, y - h * .7); c.quadraticCurveTo(x + w * .45, y - h * .5, x + w / 2, y); c.closePath(); c.fillStyle = '#b5653f'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke(); }
function drawExc() {
  const s = L.es; let i = 0; while (i < KF.length - 2 && KF[i + 1][0] < exc.t) i++; const a = KF[i], b = KF[i + 1], t = smooth((exc.t - a[0]) / (b[0] - a[0])), tx = lerp(a[1], b[1], t), ty = lerp(a[2], b[2], t), ba = lerp(a[3], b[3], t), digging = exc.t > 1 && exc.t < 2.6, sh = digging ? sin(T * 50) * .7 : sin(T * 30) * .25;
  hits.push({ x: L.ex - 60 * s, y: L.G - 50, w: 120 * s, h: 110, fn: () => { excSay.say = { txt: 'BEEP BEEP!', t: 0, l: 1.6 }; } }); excSay.x = L.ex; excSay.y = L.G + 70 - 70 * s;
  c.save(); c.translate(L.ex, L.G + 70); c.scale(s, s); box(-56, -25, 112, 25, 12.5, '#4a4568', 3.2); for (let k = -2; k <= 2; k++) disc(k * 20, -12.5, 7, STEEL, 2.4); box(-18, -33, 36, 9, 2, '#6a6590', 2.8); c.translate(0, sh);
  if (rnd() < .12) parts.push({ k: 'd', x: L.ex - 38 * s, y: L.G + 70 - 108 * s, vx: rnd(-22, -5), vy: rnd(-44, -24), r: 4, t: 0, l: 1, col: '#8d88a8' });
  bar([[-38, -78], [-38, -100]], 6, STEEL, 2.4); box(-60, -80, 70, 48, [10, 4, 4, 12], YEL, 3.2); stripes(-58, -46, 30, 10, INK, YEL, 6);
  box(0, -108, 46, 74, [8, 14, 4, 4], YEL, 3.2); box(9, -100, 30, 36, [4, 9, 3, 3], '#c9f1f5', 2.8); c.save(); c.beginPath(); c.rect(10, -99, 28, 34); c.clip(); disc(22, -76, 10, SKIN[2], 2.4); c.beginPath(); c.arc(22, -80, 10.5, Math.PI, 0); c.lineTo(38, -79); c.lineTo(12, -78); c.fillStyle = ORA; c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); disc(26, -76, 1.5, INK, 0); c.restore();
  const px = 40, py = -46, [el, tip] = ik(px, py, tx, ty, 126, 98, -1);
  stroke([[18, -40], [lerp(px, el[0], .45), lerp(py, el[1], .45) + 4]], 8, INK); stroke([[18, -40], [lerp(px, el[0], .45), lerp(py, el[1], .45) + 4]], 4, STEEL);
  bar([el, tip], 11, YEL, 2.8); bar([[px, py], el], 16, YEL, 3); disc(el[0], el[1], 6, STEEL, 2.6); disc(px, py, 6, STEEL, 2.6);
  c.translate(tip[0], tip[1]); c.rotate(ba); if (exc.load) { c.save(); c.translate(-2, 8); dirt(2, 2, 34, 13); find(exc.item, 4, -10); c.restore(); }
  c.beginPath(); c.moveTo(-18, 6); c.lineTo(-6, -4); c.lineTo(8, -2); c.lineTo(22, 8); c.quadraticCurveTo(22, 34, -2, 34); c.quadraticCurveTo(-20, 32, -18, 6); c.closePath(); c.fillStyle = '#6a6590'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); for (const q of [18, 10]) poly([[q, q === 18 ? 20 : 29], [q + 11, q === 18 ? 23 : 35], [q - 1, q === 18 ? 28 : 34]], STEEL, 2); disc(0, 0, 4.5, STEEL, 2.4); c.restore();
}
const excSay = { x: 0, y: 0, jy: 0, s: 1, say: null };
function find(k, x, y) { if (!k) return; c.save(); c.translate(x, y); c.rotate(-.5); if (k === 'bone') { bar([[-9, 0], [9, 0]], 4, WHI, 2); for (const q of [-10, 10]) { disc(q, -3, 3, WHI, 2); disc(q, 3, 3, WHI, 2); } } if (k === 'boot') { poly([[-5, -10], [4, -10], [4, 0], [12, 3], [12, 8], [-5, 8]], '#7a4a2c', 2.2); } if (k === 'html') { c.rotate(.3); text('</>', 0, 0, 11, WHI, { b: 3 }); } if (k === 'fish') { bar([[-8, 0], [8, 0]], 2, WHI, 1.6); poly([[8, 0], [14, -5], [14, 5]], WHI, 1.8); disc(-10, 0, 4, WHI, 1.8); for (const q of [-3, 2]) bar([[q, -5], [q, 5]], 1.5, WHI, 1.4); } c.restore(); }
function wheel(x, y, r, a) { disc(x, y, r, '#4a4568', 3.2); disc(x, y, r * .48, YEL, 2.4); c.save(); c.translate(x, y); c.rotate(a); stroke([[-r * .3, 0], [r * .3, 0]], 2, INK); stroke([[0, -r * .3], [0, r * .3]], 2, INK); c.restore(); }
function drawDump() {
  if (dmp.st === 'away') return; const s = L.es, a = dmp.x / 17; hits.push({ x: dmp.x - 50 * s, y: L.G, w: 110 * s, h: 74, fn: () => speak(dmpSay, 'PO-POOO!', 1.6) }); dmpSay.x = dmp.x + 20 * s; dmpSay.y = L.G + 64;
  c.save(); c.translate(dmp.x, L.G + 78 + (dmp.st === 'out' || dmp.st === 'back' ? abs(sin(T * 16)) * -1.5 : 0)); c.scale(s, s);
  if (dmp.load) dirt(-12, -50, 66, 8 + dmp.load * 7); box(-48, -22, 104, 11, 3, '#6a6590', 3);
  poly([[-54, -56], [32, -56], [22, -22], [-38, -22]], ORA, 3.2); stroke([[-42, -46], [20, -46]], 3, '#ffa366'); box(28, -62, 28, 46, [5, 9, 3, 3], ORA, 3.2); box(36, -55, 16, 18, [2, 5, 2, 2], '#c9f1f5', 2.4); disc(55, -20, 3.4, '#fff2a8', 2); wheel(-26, -13, 14, a); wheel(34, -13, 14, a); c.restore();
  if (dmp.st === 'back' && (T * 2 % 1) < .5) text('BIP', dmp.x - 62 * s, L.G + 20, 10, RED, { b: 3 });
}
const dmpSay = { x: 0, y: 0, jy: 0, s: 1, say: null };
const dozer = { on: false, x: 0 };
function updDozer(dt) { if (!dozer.on) return; dozer.x += 270 * dt; const bl = dozer.x + 66; let n = 0; for (const p of pieces) if (p.x < bl + 26) { p.x = bl + 26 + (n++ % 3) * 14; p.y += sin(T * 20 + n) * .4; if (!p.rest) p.y = min(p.y, p.fl); } if (rnd() < dt * 20) dust(dozer.x - 50, L.G + 30, 1); for (const o of [boss, uma]) if (o.x - dozer.x > 60 && o.x - dozer.x < 130) { hop(o, 330); if (!o.say) speak(o, o === boss ? 'PISTAAA!' : 'ECCO, APPUNTO.', 2); } if (dozer.x > W + 260) dozer.on = false; }
function drawDozer() { if (!dozer.on) return; c.save(); c.translate(dozer.x, L.G + 36 + sin(T * 40) * .6); box(-48, -24, 92, 24, 12, '#4a4568', 3.2); for (let k = -1; k <= 2; k++) disc(k * 21 - 12, -12, 6.5, STEEL, 2.4); bar([[0, -16], [58, -14]], 6, STEEL, 2.4); box(-44, -50, 84, 28, [6, 10, 3, 3], YEL, 3.2); box(-32, -88, 42, 42, [7, 9, 2, 2], YEL, 3.2); box(-18, -81, 22, 24, 3, '#c9f1f5', 2.6); bar([[26, -50], [26, -68]], 5, STEEL, 2.2); c.beginPath(); c.moveTo(60, -50); c.quadraticCurveTo(50, -22, 70, 2); c.lineTo(60, 2); c.quadraticCurveTo(40, -22, 52, -50); c.closePath(); c.fillStyle = RED; c.fill(); c.lineWidth = 3.2; c.strokeStyle = INK; c.stroke(); c.restore(); }

/* ───────── sottoterra ───────── */
const mine = { t: 0, load: 1, cx: 0, st: 'fill' };
function updMine(dt) {
  const a = mine.t; mine.t = (mine.t + dt / .85) % 1; const hit = a < .6 && mine.t >= .6; const t = L.tun; if (hit) { chips(t.x + 10, t.y + t.h * .5, 5, pick(['#c9623f', '#87382f', '#f1cf9d']), 1); if (mine.st === 'fill') { mine.load += .28; if (mine.load >= 3) mine.st = 'out'; } }
  const near = t.x + 112; if (mine.st === 'out') { mine.cx += 105 * dt; if (mine.cx > W + 90) { mine.st = 'in'; mine.load = 0; } } else if (mine.st === 'in') { mine.cx -= 125 * dt; if (mine.cx < near) { mine.cx = near; mine.st = 'fill'; } }
  if (L.tun2 && hit) chips(W * .62 - 16, L.tun2.y + L.tun2.h * .5, 4, '#c9623f', -1);
}
function pickPose(t) { const a = t < .6 ? lerp(-2.5, .5, smooth(t / .6) ** 2.2) : lerp(.5, -2.5, smooth((t - .6) / .4)); const hx = 4 + cos(a) * 18, hy = -34 + sin(a) * 18; return { lean: .18 + (a + 1) * .08, rh: [hx, hy], lh: [hx - 4, hy + 5], tool: h => { c.save(); c.translate(h[0], h[1]); c.rotate(a + .1); bar([[-10, 0], [20, 0]], 3.5, WOOD, 2); c.beginPath(); c.moveTo(16, -16); c.quadraticCurveTo(28, 0, 16, 16); c.quadraticCurveTo(21, 0, 16, -16); c.fillStyle = STEEL; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); c.restore(); } }; }
function drawMine() {
  const t = L.tun, fl = t.y + t.h - 2; lamp(t.x + 154, t.y + 14); if (t.x + 400 < W) lamp(t.x + 410, t.y + 14);
  miner.x = t.x + 44; miner.y = fl; miner.f = -1; miner.s = .92; man(miner, pickPose(mine.t));
  const cx = mine.cx, cy = fl - 8; if (cx < W + 80) { const mv = mine.st !== 'fill', out = mine.st === 'out'; cart.s = .9; cart.y = fl; cart.x = cx + (out ? -42 : 42); cart.f = out ? 1 : -1; man(cart, mv ? { walk: T * 9, lean: .3, rh: [17, -24], lh: [15, -22] } : { rh: [12, -26], head: -.1 }); if (mine.load > .3) dirt(cx, cy - 27, 46, 5 + mine.load * 5); poly([[cx - 28, cy - 30], [cx + 28, cy - 30], [cx + 20, cy - 7], [cx - 20, cy - 7]], '#6a6590', 3); wheel(cx - 12, cy - 4, 6, cx / 6); wheel(cx + 12, cy - 4, 6, cx / 6); }
  if (L.tun2) { const q = L.tun2; miner2.x = W * .62 - 52; miner2.y = q.y + q.h - 2; miner2.f = 1; miner2.s = .88; lamp(W * .24, q.y + 14); man(miner2, pickPose((mine.t + .45) % 1)); }
}
function lamp(x, y) { stroke([[x, y - 8], [x, y]], 2, INK); disc(x, y + 5, 5, '#fff2a8', 2.2); const g = c.createRadialGradient(x, y + 6, 2, x, y + 6, 70); g.addColorStop(0, 'rgba(255,220,130,.42)'); g.addColorStop(1, 'rgba(255,220,130,0)'); c.fillStyle = g; c.fillRect(x - 70, y - 12, 140, 84); }
const mole = { t: 9, x: 0 };
function drawMole() { if (mole.t > 2.6) return; const u = smooth(mole.t / .25) * (1 - smooth((mole.t - 2.2) / .4)), x = mole.x, y = mole.y; c.save(); c.beginPath(); c.rect(x - 40, y - 60, 80, 60); c.clip(); c.translate(x, y + 34 * (1 - u)); c.beginPath(); c.roundRect(-15, -34, 30, 50, 15); c.fillStyle = '#6b5570'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke(); disc(-5, -20, 1.6, INK, 0); disc(5, -20, 1.6, INK, 0); disc(0, -14, 4.5, PINK, 2.2); c.beginPath(); c.arc(0, -25, 14, Math.PI, 0); c.lineTo(18, -24); c.lineTo(-18, -24); c.closePath(); c.fillStyle = YEL; c.fill(); c.lineWidth = 2.8; c.stroke(); c.restore(); dirt(x, y + 5, 52, 8); }

/* ───────── capo, pensionato, oggetti in primo piano ───────── */
const bossS = { dir: -1, wait: 0 };
function updBoss(dt) { const a = L.wide ? L.fx + L.fw * .42 : W * .5, b = L.wide ? L.fx + L.fw * .86 : W * .74; if (!boss.x || boss.x < a - 40 || boss.x > b + 40) boss.x = b; boss.y = L.G + 22; boss.s = .94; if (boss.say || bossS.wait > 0) { bossS.wait -= dt; return; } boss.x += bossS.dir * 38 * dt; boss.f = bossS.dir; if (boss.x < a || boss.x > b) { boss.x = clamp(boss.x, a, b); bossS.dir *= -1; bossS.wait = rnd(1, 3); } }
function drawBoss() { const mv = !boss.say && bossS.wait <= 0; man(boss, { walk: mv ? T * 6.5 : null, rh: boss.say ? [15, -38] : [12, -22], lh: boss.say ? null : [9, -20], tool: h => { if (boss.say) { poly([[h[0] - 1, h[1] - 8], [h[0] + 15, h[1] - 15], [h[0] + 15, h[1] + 5], [h[0] - 1, h[1] - 1]], WHI, 2.4); } else { c.save(); c.translate(h[0], h[1]); c.rotate(-.15); box(-5, -8, 20, 15, 1, '#5b86e8', 2.2); stroke([[-1, -3], [10, -3]], 1.5, WHI); stroke([[-1, 2], [6, 2]], 1.5, WHI); c.restore(); } } }); }
function drawUma() {
  const x = L.wide ? L.tower - 6 : W * .735, y = L.G + 74; uma.x = x + sin(T * .23) * 10; uma.y = y - 4; uma.f = -1; const nod = sin(T * .7) > .55 ? sin(T * 9) * .12 : 0;
  man(uma, { rh: [-12, -20], lh: [-13, -18], lean: .1, head: -.18 + nod }); // mani dietro la schiena
  const bx = x - 64; for (const q of [bx, bx + 76]) { bar([[q, y + 4], [q, y - 24]], 4, STEEL, 2.2); } stripes(bx - 8, y - 28, 92, 13, RED, WHI, 10);
}
function cone(x, y, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); poly([[-5, -32], [5, -32], [12, -4], [-12, -4]], ORA, 2.8); poly([[-7.4, -23], [7.4, -23], [9.7, -14], [-9.7, -14]], WHI, 2.4); box(-17, -5, 34, 7, 2, ORA, 2.8); c.restore(); }
function drawCrate() { const x = L.crate, y = L.G + 18; box(x - 48, y - 66, 96, 20, 2, '#8c5a2e', 3); if (crane.st !== 'grab') { const s = slots.find(s => s.st === 0), b = crane.load && crane.load.ball || 0; if (s && !crane.src) letter(s.ch, x, y - 62, L.k * .55, s.col, .12); if (!b) ballDraw(x + 33, y - 62, 14); } }
function drawCrateFront() { const x = L.crate, y = L.G + 18; box(x - 48, y - 54, 96, 54, 3, WOOD, 3.2); stroke([[x - 46, y - 36], [x + 46, y - 36]], 2.2, INK); stroke([[x - 46, y - 18], [x + 46, y - 18]], 2.2, INK); bar([[x - 40, y - 48], [x - 40, y - 6]], 5, '#b97a3c', 2); bar([[x + 40, y - 48], [x + 40, y - 6]], 5, '#b97a3c', 2); text('LETTERE', x, y - 27, 9.5); }
function drawBoard() { // giorni senza incidenti
  const w = 118, h = 62, x = L.wide ? L.fx - 88 : L.fx + L.fw * .5, y = L.wide ? L.G - 176 : L.fb + 4; if (L.wide) { for (const q of [-40, 40]) bar([[x + q, y + h - 4], [x + q, L.G + 8]], 5, WOOD, 2.4, 'butt'); } else for (const q of [-40, 40]) stroke([[x + q, y - 4], [x + q, y + 10]], 2.4, INK);
  const yy = L.wide ? y : y + 9; box(x - w / 2, yy, w, h, 5, WHI, 3.2); text('GIORNI SENZA', x, yy + 12, 7); text('INCIDENTI', x, yy + 23, 7); box(x - 21, yy + 31, 42, 25, 3, INK, 0); text(String(days), x, yy + 43.5, 14, days ? '#8ff0b5' : '#ff8a7a', { b: 3 });
}
function drawMixer() { if (!L.wide) return; const x = L.tower + 92, y = L.G + 40; if (x > W - 10) return; stroke([[x - 22, y], [x, y - 28], [x + 22, y]], 9, INK); stroke([[x - 22, y], [x, y - 28], [x + 22, y]], 4.5, RED); c.save(); c.translate(x, y - 46); c.rotate(-.45); c.beginPath(); c.moveTo(-15, -27); c.lineTo(15, -27); c.quadraticCurveTo(34, -4, 18, 20); c.lineTo(-18, 20); c.quadraticCurveTo(-34, -4, -15, -27); c.closePath(); c.fillStyle = ORA; c.fill(); c.save(); c.clip(); c.strokeStyle = '#ffb27d'; c.lineWidth = 6; for (let i = 0; i < 4; i++) { const q = ((T * .6 + i / 4) % 1) * 90 - 45; c.beginPath(); c.moveTo(q, -30); c.lineTo(q + 14, 24); c.stroke(); } c.restore(); c.lineWidth = 3.2; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.ellipse(0, -27, 15, 5, 0, 0, TAU); c.fillStyle = '#4a4568'; c.fill(); c.stroke(); c.restore(); if (rnd() < .03) dust(x - 14, y - 72, 1, '#e8e3ee', 12);
  const px = min(W - 30, x + 66); if (px - x > 34) { box(px - 22, y + 4, 44, 14, 2, WOOD, 2.8); coffee.x = px; coffee.y = y + 18; coffee.f = -1; man(coffee, { sit: 1, crouch: .1, rh: [13, -32 - max(0, sin(T * .8)) * 10], lh: [6, -14], tool: h => { box(h[0] - 1, h[1] - 9, 9, 10, 2, WHI, 2.2); } }); } }
function drawBolt() {
  bolt.forEach((o, i) => { const k = crane, act = k.slot && k.slot.row === i && ['carry', 'fix'].includes(k.st) && k.load, rest = i ? L.fx + L.fw - 22 : L.fx + 24; o.s = L.ls; o.y = L.deck[i] - 1; if (!o.x) o.x = rest; const side = act && k.slot.x - L.fx < 90 ? 1 : -1, tx = act ? k.slot.x + side * (k.slot.w * .5 + 4) : rest, d = tx - o.x; const mv = abs(d) > 3; if (mv) { o.x += clamp(d, -1, 1) * min(abs(d), o.dt * 240); o.f = d > 0 ? 1 : -1; } else if (act) o.f = -side; else o.f = i ? -1 : 1;
    if (mv) man(o, { walk: o.x / 9 }); else if (act && k.st === 'fix') { const h = (k.t * 5) % 1, a = lerp(-1.9, .2, h < .5 ? smooth(h * 2) : smooth(2 - h * 2)); if (h < .5 && !(o.h < .5)) sparks(o.x + o.f * 22 * o.s, o.y - 34 * o.s, 4); o.h = h; man(o, { rh: [12 + cos(a) * 6, -34 + sin(a) * 14], lh: [16, -26], tool: q => { c.save(); c.translate(q[0], q[1]); c.rotate(a); bar([[-3, 0], [14, 0]], 3, WOOD, 2); box(10, -8, 8, 16, 2, STEEL, 2.2); c.restore(); } }); } else man(o, act ? { rh: [13, -52 + sin(T * 8) * 4], lh: [-6, -52 - sin(T * 8) * 4], head: -.3 } : { rh: [9, -22], lh: [-2, -18] }); });
}

/* ───────── cielo ───────── */
const SKY = [[0, '#8edbe0', '#e6f5d8', '#ffffff', 0], [.5, '#8edbe0', '#e6f5d8', '#ffffff', 0], [.6, '#f08a78', '#ffd596', '#ffd9bd', .25], [.68, '#262766', '#5b4aa0', '#8385cc', 1], [.88, '#262766', '#5b4aa0', '#8385cc', 1], [.95, '#f4a9a4', '#ffe9b8', '#ffe6d6', .2], [1, '#8edbe0', '#e6f5d8', '#ffffff', 0]];
let tint = '#ffffff'; const clouds = [...Array(6)].map((_, i) => ({ x: i / 6, y: .1 + (i * .37 % .42), s: .7 + (i * .53 % .7), v: 5 + i * 1.6 % 6 }));
const stars = (() => { const r = seeded(5); return [...Array(70)].map(() => [r(), r() * .6, .8 + r() * 1.6, r() * 6]); })();
function drawSky() {
  let i = 0; while (SKY[i + 1][0] < skyT) i++; const a = SKY[i], b = SKY[i + 1], t = (skyT - a[0]) / (b[0] - a[0]); tint = mix(a[3], b[3], t); night = lerp(a[4], b[4], t);
  const g = c.createLinearGradient(0, 0, 0, L.G); g.addColorStop(0, mix(a[1], b[1], t)); g.addColorStop(1, mix(a[2], b[2], t)); c.fillStyle = g; c.fillRect(0, 0, W, L.G + 10);
  if (night > .3) { c.fillStyle = '#fff6d0'; for (const s of stars) { c.globalAlpha = (night - .3) * (.5 + .5 * sin(T * 1.5 + s[3])); c.beginPath(); c.arc(s[0] * W, s[1] * L.G, s[2], 0, TAU); c.fill(); } c.globalAlpha = 1; }
  const body = (u, moon) => { const x = lerp(-60, W + 60, u), y = L.G * .62 - sin(u * Math.PI) * L.G * .5; const r = L.wide ? 38 : 30; hits.push({ x: x - r, y: y - r, w: r * 2, h: r * 2, fn: () => { skyT = moon ? .9 : .58; } });
    if (moon) { disc(x, y, r * .85, '#fff3c9', 3.2); for (const [p, q, e] of [[-9, -6, 5], [8, 5, 7], [6, -13, 3.5]]) disc(x + p, y + q, e, '#ecd9a0', 0); }
    else { c.save(); c.translate(x, y); c.rotate(T * .15); for (let k = 0; k < 10; k++) { c.rotate(TAU / 10); bar([[r + 9, 0], [r + 19, 0]], 5, YEL, 2.4); } c.restore(); disc(x, y, r, '#ffd95e', 3.4); for (const e of [-10, 10]) disc(x + e, y - 1, 2.8, INK, 0); c.beginPath(); c.arc(x, y + 6, 8, .2, Math.PI - .2); c.lineWidth = 3; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); c.beginPath(); c.arc(x, y - 12, r * .78, Math.PI, 0); c.lineTo(x + r * 1.1, y - 11); c.lineTo(x - r * 1.1, y - 11); c.closePath(); c.fillStyle = ORA; c.fill(); c.lineJoin = 'round'; c.stroke(); box(x - 5, y - 12 - r * .86, 10, 14, 4, '#ffa366', 2.8); } };
  if (skyT < .64) body(clamp((skyT + .06) / .68, 0, 1), 0); else if (skyT > .93) body((skyT - .94) / .68, 0); if (skyT > .63 && skyT < .95) body((skyT - .63) / .32, 1);
  c.fillStyle = `rgba(255,255,255,${lerp(.85, .16, night)})`; for (const q of clouds) { const x = q.x * (W + 260) - 130, y = q.y * L.G; c.beginPath(); c.ellipse(x, y, 52 * q.s, 13 * q.s, 0, 0, TAU); c.ellipse(x - 16 * q.s, y - 11 * q.s, 23 * q.s, 18 * q.s, 0, 0, TAU); c.ellipse(x + 13 * q.s, y - 15 * q.s, 27 * q.s, 22 * q.s, 0, 0, TAU); c.fill(); }
}
function pigeons() { for (let i = 0; i < 3; i++) { const x = L.jibL + 46 + i * 34 + (i === 2 ? 20 : 0), y = L.jib - 19, p = sin(T * .9 + i * 2.1) > .6 ? abs(sin(T * 8)) * 5 : 0, f = i % 2 ? -1 : 1; c.save(); c.translate(x, y); c.scale(f, 1); stroke([[-1, 0], [-1, -4]], 1.8, ORA); stroke([[3, 0], [3, -4]], 1.8, ORA); c.beginPath(); c.ellipse(0, -9, 9, 6, -.2, 0, TAU); c.fillStyle = '#b9bfd6'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); disc(8, -16 + p, 4.3, '#8f98ba', 2.2); poly([[11, -17 + p], [17, -15 + p], [11, -14 + p]], ORA, 1.6); disc(9, -17 + p, 1, INK, 0); c.restore(); } }

/* ───────── particelle, fumetti, luci ───────── */
function drawParts(dt) {
  for (const p of parts) { p.t += dt; const u = p.t / p.l; if (u >= 1) continue; c.globalAlpha = 1;
    if (p.k === 'd') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy *= .96; c.globalAlpha = (1 - u) * .85; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r * (1 + u * 1.3), 0, TAU); c.fill(); }
    else if (p.k === 's') { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; stroke([[p.x, p.y], [p.x - p.vx * .035, p.y - p.vy * .035]], 2.6, p.col); }
    else if (p.k === 'c') { p.vy += 640 * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.a + p.t * 9); box(-p.r, -p.r, p.r * 2, p.r * 2, 1, p.col, 1.6); c.restore(); }
    else if (p.k === 'f') { p.vy += 520 * dt; p.vx *= .985; p.vy = min(p.vy, 170); p.x += p.vx * dt + sin(p.t * 7 + p.a) * .8; p.y += p.vy * dt; c.globalAlpha = min(1, (1 - u) * 3); c.save(); c.translate(p.x, p.y); c.rotate(p.a + p.t * 4); c.scale(1, cos(p.t * 9 + p.a)); c.fillStyle = p.col; c.fillRect(-p.r / 2, -p.r, p.r, p.r * 1.7); c.restore(); }
    else if (p.k === 'b') { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; if (p.y > L.G + 34) { p.t = p.l; dust(p.x, L.G + 34, 3); } c.save(); c.translate(p.x, p.y); c.rotate(p.a); brick(-p.w / 2, 0, p.w, 15, .1); c.restore(); }
    else if (p.k === 'w') { const r = 20 + u * 34; c.save(); c.translate(p.x, p.y); c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? r : r * .55; c.lineTo(cos(a) * q, sin(a) * q); } c.closePath(); c.globalAlpha = 1 - u; c.fillStyle = WHI; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.restore(); } }
  c.globalAlpha = 1; parts = parts.filter(p => p.t < p.l); if (parts.length > 420) parts.splice(0, parts.length - 420);
}
function bubble(o) {
  const m = o.say; if (!m) return; const h = L.wide ? 10.5 : 11.5, words = m.txt.split(' '), lines = ['']; for (const w of words) { const t = lines[lines.length - 1]; if (t && (t + ' ' + w).length > 17) lines.push(w); else lines[lines.length - 1] = t ? t + ' ' + w : w; }
  const lh = h * 1.75, w = max(...lines.map(t => textW(t, h))) + 26, bh = lines.length * lh + 13, ax = o.x, ay = o.y - o.jy - 78 * o.s, e = min(1, m.t / .16), out = min(1, (m.l - m.t) / .12), k = (e < 1 ? e * 1.08 : 1) * out, x = clamp(ax, w / 2 + 8, W - w / 2 - 8), y = max(ay - bh / 2 - 13, bh / 2 + 8);
  c.save(); c.translate(ax, ay); c.scale(k, k); c.translate(-ax, -ay); const tx = clamp(ax, x - w / 2 + 16, x + w / 2 - 16);
  box(x - w / 2, y - bh / 2, w, bh, 11, WHI, 3); c.beginPath(); c.moveTo(tx - 8, y + bh / 2 - 1.5); c.lineTo(ax, min(ay, y + bh / 2 + 14)); c.lineTo(tx + 6, y + bh / 2 - 1.5); c.fillStyle = WHI; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fillRect(tx - 7, y + bh / 2 - 4.5, 12, 3.6);
  lines.forEach((t, i) => text(t, x, y - bh / 2 + 7 + lh * (i + .5), h)); c.restore();
}
function lights() {
  if (night > .02) { c.save(); c.globalCompositeOperation = 'lighter'; const { fx, fw, fy, fb, G } = L;
    const beam = (x, tx) => { for (let i = 0; i < 4; i++) { const sp = fw * (.16 + i * .09), g = c.createLinearGradient(0, fy - 34, 0, fb); g.addColorStop(0, `rgba(255,206,120,${.085 * night})`); g.addColorStop(1, 'rgba(255,206,120,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 5, fy - 32); c.lineTo(x + 5, fy - 32); c.lineTo(tx + sp, fb); c.lineTo(tx - sp, fb); c.fill(); } };
    c.save(); c.beginPath(); c.rect(fx, fy - 40, fw, fb - fy + 40); c.clip(); beam(fx + 8, fx + fw * .42); beam(fx + fw - 8, fx + fw * .58);
    c.translate(fx + fw / 2, (L.row[0] + L.row[1]) / 2); c.scale(1, .55); const gl = c.createRadialGradient(0, 0, 10, 0, 0, fw * .56); gl.addColorStop(0, `rgba(255,214,140,${.3 * night})`); gl.addColorStop(1, 'rgba(255,214,140,0)'); c.fillStyle = gl; c.fillRect(-fw, -fw, fw * 2, fw * 2); c.restore();
    const s = L.es, hl = (x, y, d, len) => { const g = c.createLinearGradient(x, 0, x + d * len, 0); g.addColorStop(0, `rgba(255,236,160,${.55 * night})`); g.addColorStop(1, 'rgba(255,236,160,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + d * len, y - 26); c.lineTo(x + d * len, y + 22); c.lineTo(x, y + 4); c.fill(); }; if (dmp.st !== 'away') hl(dmp.x + 56 * s, G + 78 - 20 * s, 1, 150); if (dozer.on) hl(dozer.x + 40, G - 2, 1, 150); c.restore(); }
  for (const x of [L.fx + 8, L.fx + L.fw - 8]) { const y = L.fy - 34, d = x < W / 2 ? 1 : -1; bar([[x, L.fy - 2], [x, y]], 3.5, STEEL, 2); c.save(); c.translate(x, y); c.rotate(d * .5); box(-11, -8, 22, 13, 3, '#4a4568', 2.6); box(-8, 4, 16, 4, 1, night > .2 ? '#fff6c0' : '#c9d2e6', 1.8); c.restore(); }
}

/* ───────── ciclo ───────── */
let talkT = 1.6;
function step(dt) {
  T += dt; skyT = (skyT + dt / 130) % 1; for (const q of clouds) { q.x = (q.x + q.v * dt / (W + 260)) % 1; }
  dayT += dt; if (dayT > 9) { dayT = 0; if (days < 99) days++; }
  for (const o of CAST()) { o.dt = dt; if (o.jv || o.jy > 0) { o.jy += o.jv * dt; o.jv -= 900 * dt; if (o.jy <= 0) { o.jy = 0; o.jv = 0; } } }
  for (const o of [...CAST(), wcSay, excSay, dmpSay]) if (o.say && (o.say.t += dt) > o.say.l) o.say = null;
  updCrane(dt); updHaul(dt); updPaint(dt); updMason(dt); updProg(dt); updExc(dt); updDozer(dt); updMine(dt); updBoss(dt); mole.t += dt;
  if (crane.st === 'party') { speakLater = speakLater.filter(q => { if (crane.t < q[0]) return true; speak(q[1], q[2], 2.1); return false; }); if (rnd() < dt * 3) hop(pick(CAST()), 200); }
  for (const s of slots) s.pop = min(1, s.pop + dt * 3.5);
  for (const p of pieces) if (!p.rest) { p.vy += 1150 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; const w = big(p.ch).w * L.k * .5 + 2.2 * L.k, ext = abs(cos(p.a)) * L.lh * .48 + abs(sin(p.a)) * w; p.x = clamp(p.x, L.fx + 10, min(W - 24, L.crate)); if (p.y > p.fl - ext) { p.y = p.fl - ext; if (p.vy > 90) dust(p.x, p.fl, 7); p.vy *= -.34; p.vx *= .6; const tgt = Math.round(p.a / (Math.PI / 2)) * Math.PI / 2; p.va = p.va * .4 + (tgt - p.a) * 5; if (abs(p.vy) < 60) { p.a = lerp(p.a, tgt, .35); p.vy = 0; if (abs(p.a - tgt) < .04) { p.rest = true; p.y = p.fl - (abs(cos(tgt)) * L.lh * .48 + abs(sin(tgt)) * w); } } } }
  talkT -= dt; if (talkT < 0 && crane.st !== 'party') { talkT = rnd(2.6, 4.6); const on = CAST().filter(o => !o.say && o.x > 20 && o.x < W - 20 && !(o.role === 'haul' && haul.st === 'rest')); if (CAST().filter(o => o.say).length < 2 && on.length) { const o = pick(on); speak(o, pick(LINES[o.role]), 3); } }
}
function draw(dt) {
  hits = hitsStatic.slice(); c.setTransform(S * DPR, 0, 0, S * DPR, 0, 0); drawSky();
  const full = k => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(k, 0, 0); c.restore(); }; full(layerSky); full(layerSet); pigeons();
  drawProg(); for (const s of slots) { if (s.st !== 2) ghost(s.ch, s.x, s.y, L.k); else { const e = 1 + sin(s.pop * Math.PI) * .12; letter(s.ch, s.x, s.y, L.k, s.col, 0, e); hits.push({ x: s.x - s.w / 2, y: s.y - L.lh / 2, w: s.w, h: L.lh, fn: () => { if (['party', 'sweep0', 'sweep1', 'ballBack', 'wait'].includes(crane.st)) return; knock(s, rnd(-90, 90), -220); speak(bolt[s.row], pick(['EHI! LA LETTERA!', 'NON TOCCARE!', 'SI ERA APPENA ASCIUGATA!']), 2); hop(bolt[s.row]); } }); } }
  drawPaint(); drawMason(); drawBtns(); drawBoard(); drawBolt();
  drawCrate(); drawBoss(); for (const p of pieces) letter(p.ch, p.x, p.y, L.k, p.col, p.a); drawCrane(); drawCrateFront(); drawDozer(); drawFlyingBtns();
  drawMixer(); drawHaul(); cone(L.wide ? L.fx + L.fw * .5 : W * .6, L.G + 78, .9); drawMine(); drawUma(); drawDump(); drawExc(); cone(L.pit - 62 * L.es, L.G + 80, .8); drawMole(); drawParts(dt);
  if (tint !== '#ffffff') { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = tint; c.fillRect(0, 0, W, H); c.restore(); } lights();
  for (const o of [...CAST(), wcSay, excSay, dmpSay]) bubble(o);
}
function reset() { // prima scena: quasi tutta la scritta è già montata, si legge subito
  layout(); rebuild(); pieces = []; const ph = PHRASES[phraseI % PHRASES.length].join('').replace(/ /g, '').length; makeSlots(new Set(phraseI === 0 ? [2, 8, 11, 13] : [...Array(ph).keys()])); makeBtns(1); makeBricks(4); Object.assign(crane, { x: L.fx + L.fw * .62, v: 0, rope: 60, rv: 0, a: .1, av: 0, st: 'next', t: 0, load: null }); Object.assign(haul, { st: 'rest', t: .8, x: W + 130, b: null }); dmp.x = L.dump; dmp.st = 'park'; dozer.on = false; mine.cx = L.tun.x + 112; mine.st = 'fill'; boss.x = 0; bolt.forEach(o => o.x = 0); pnt.y = pnt.sx = undefined;
}
reset();

const btn = document.getElementById('pausa'), calm = matchMedia('(prefers-reduced-motion: reduce)'); let paused = calm.matches, last = 0;
// 30 fotogrammi al secondo, e il cantiere si ferma dopo un minuto senza nessuno: riparte appena si muove il mouse. Così il computer non si scalda.
let awake = performance.now(); for (const e of ['pointermove', 'pointerdown', 'keydown', 'focus', 'wheel']) addEventListener(e, () => { awake = performance.now(); }, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { awake = performance.now(); });
function frame(now) { requestAnimationFrame(frame); if (paused || now - awake > 60000 || now - last < 29) return; const dt = min(.04, (now - last) / 1000 || 0); last = now; step(dt); draw(dt); }
function label() { btn.setAttribute('aria-pressed', paused); const t = paused ? 'Si riprende: avvia l\'animazione' : 'Pausa caffè: ferma l\'animazione'; btn.setAttribute('aria-label', t); btn.title = paused ? 'Al lavoro!' : 'Pausa caffè'; }
btn.addEventListener('click', () => { paused = !paused; label(); }); label();
const at = /^#t=(\d+)/.exec(location.hash); for (let i = 0, n = at ? min(900, +at[1]) * 30 : calm.matches ? 60 : 0; i < n; i++) { step(1 / 30); if (i % 3 === 0) draw(1 / 10); }
draw(0); requestAnimationFrame(frame);
if (at) window.__cantiere = { step, draw, crane, slots: () => slots, btns: () => btns, S: () => S };
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (abs((cv.clientWidth || innerWidth) / S - W) < 1 && abs((cv.clientHeight || innerHeight) / S - H) < 1) return; reset(); draw(0); }, 120); });

const under = e => { const x = e.clientX / S, y = e.clientY / S; for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h) return h; } return null; };
cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') cv.style.cursor = under(e) ? 'pointer' : 'default'; });
cv.addEventListener('click', e => {
  if (paused) return; const h = under(e), x = e.clientX / S, y = e.clientY / S;
  if (h && h.fn) h.fn(); else if (h && h.o) { hop(h.o, 260); speak(h.o, pick(LINES[h.o.role])); }
  else if (y > L.G + 10 && y < L.cut + 20) { mole.x = x; mole.y = clamp(y, L.G + 40, L.cut); mole.t = 0; dust(x, mole.y, 8, '#b5653f'); }
});
})();
