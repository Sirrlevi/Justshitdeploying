/* Static's props: real little objects in the same walnut, brass and vinyl world as the deck, lit by the same lamp as the plush body.
   Nothing here is a sticker. Every part is a mesh (turned on a lathe, extruded from an outline, or swept along a path) and is drawn
   with depth, so it overlaps the body and the paws the way a real thing would. mascot-fur.js owns the GL state and calls in here:
   propGrips() says where a prop wants the hands (only the guitar dictates them), drawProp() draws one layer of a prop. */

import { frameOf, slabShape } from './mascot-rig.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = (a) => Math.hypot(a[0], a[1], a[2]), norm = (a) => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mm = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const chain = (...m) => m.reduce(mm);
const Mt = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], Ms = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const Mx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const My = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const Mz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
const basis = (x, y, z, p) => [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1];
const xf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
const xd = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]];

/* ── meshes: same 16-float vertex as the body (position, normal, rest position, 4 data floats, comb) ── */
function build(fn) {
  const data = [], index = []; let n = 0;
  const vert = (p, m, d = [0, 0, 0, 0]) => { data.push(p[0], p[1], p[2], m[0], m[1], m[2], p[0], p[1], p[2], d[0], d[1], d[2], d[3], 0, 0, 0); return n++; };
  fn(vert, (a, b, c) => index.push(a, b, c));
  return { data: new Float32Array(data), index: new Uint16Array(index) };
}
/* a profile of [radius, height] points, turned round the y axis; sharp corners split themselves, round ones stay smooth */
function lathe(pts, { sides = 28, from = 0, to = TAU, wob = null } = {}) {
  return build((vert, tri) => {
    const rows = [], seg = (i) => { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
    pts.forEach((pt, i) => {
      const a = i > 0 ? seg(i - 1) : null, b = i < pts.length - 1 ? seg(i) : null;
      if (a && b && a[0] * b[0] + a[1] * b[1] < .8) rows.push([pt, a], [pt, b]);
      else { const m = a && b ? [a[0] + b[0], a[1] + b[1]] : a || b, l = Math.hypot(m[0], m[1]) || 1; rows.push([pt, [m[0] / l, m[1] / l]]); }
    });
    const S = sides + 1;
    rows.forEach(([pt, m], i) => {
      for (let j = 0; j <= sides; j++) {
        const a = from + (to - from) * j / sides, c = Math.cos(a), s = Math.sin(a), w = wob ? 1 + wob[1] * Math.sin(a * wob[0]) * (i / rows.length) ** 2 : 1;
        vert([pt[0] * c * w, pt[1], pt[0] * s * w], [m[0] * c, m[1], m[0] * s], [0, j / sides, i / rows.length, 0]);
      }
    });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < sides; j++) { const a = i * S + j, b = a + 1, c = a + S, d = c + 1; tri(a, c, b); tri(b, c, d); }
  });
}
const outNormals = (out) => out.map((_, i) => { const N = out.length, a = out[(i + N - 1) % N], b = out[(i + 1) % N], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
/* an outline (counter-clockwise, star-shaped round the origin) given depth, a rounded edge and a faintly domed face: guitar body, brim, lens, plate */
function slab(out, depth, { round = 1.5, arch = 0, rings = 4, back = .4, bevel = 3 } = {}) {
  return build((vert, tri) => {
    const N = out.length, D = depth / 2, nm = outNormals(out);
    const face = (sg, ar) => {
      const rows = [];
      for (let k = 0; k <= bevel; k++) {
        const ph = (k / bevel) * Math.PI / 2, cp = Math.cos(ph), sp = Math.sin(ph), ids = [];
        for (let i = 0; i < N; i++) { const P = out[i], q = nm[i]; ids.push(vert([P[0] - q[0] * round * (1 - cp), P[1] - q[1] * round * (1 - cp), sg * (D - round + round * sp)], [q[0] * cp, q[1] * cp, sg * sp])); }
        rows.push(ids);
      }
      for (let k = 1; k <= rings; k++) {
        const s = 1 - k / rings, ids = [];
        for (let i = 0; i < N; i++) {
          const P = out[i], q = nm[i], pin = [P[0] - q[0] * round, P[1] - q[1] * round], rl = Math.hypot(pin[0], pin[1]) || 1, kk = 2 * ar * s / rl;
          ids.push(vert([pin[0] * s, pin[1] * s, sg * (D + ar * (1 - s * s))], norm([pin[0] / rl * kk, pin[1] / rl * kk, sg]), [0, 0, 0, 1 - s]));
        }
        rows.push(ids);
      }
      return rows;
    };
    const rows = [...face(-1, arch * back).reverse(), ...face(1, arch)];
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < N; i++) { const a = rows[r][i], b = rows[r][(i + 1) % N], c = rows[r + 1][i], d = rows[r + 1][(i + 1) % N]; tri(a, c, b); tri(b, c, d); }
  });
}
/* a round tube along a path (a stem, a string, a handle, a frame) */
function sweep(pts, r, { closed = false, sides = 8, rf = null } = {}) {
  return build((vert, tri) => {
    const n = pts.length, P = (i) => pts[(i + n) % n];
    const tg = pts.map((_, i) => norm(closed ? sub(P(i + 1), P(i - 1)) : sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])));
    let nr = norm(cross(tg[0], Math.abs(tg[0][1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
    const ids = pts.map((p, i) => {
      nr = norm(sub(nr, mul(tg[i], dot(nr, tg[i])))); const bn = cross(tg[i], nr), rad = rf ? rf(i / Math.max(1, n - 1)) : r, row = [];
      for (let j = 0; j < sides; j++) { const a = (j / sides) * TAU, d = add(mul(nr, Math.cos(a)), mul(bn, Math.sin(a))); row.push(vert(add(p, mul(d, rad)), d, [0, i / n, j / sides, 0])); }
      return row;
    });
    for (let i = 0; i < n - (closed ? 0 : 1); i++) { const A = ids[i], B = ids[(i + 1) % n]; for (let j = 0; j < sides; j++) { const a = A[j], b = A[(j + 1) % sides], c = B[j], d = B[(j + 1) % sides]; tri(a, c, b); tri(b, c, d); } }
  });
}
const crom = (p, per = 6) => {      // a smooth curve through the given points (Catmull-Rom)
  const out = [], g = (i) => p[clamp(i, 0, p.length - 1)];
  for (let i = 0; i < p.length - 1; i++) for (let s = 0; s < per; s++) { const t = s / per, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); out.push([0, 1, 2].map((k) => .5 * (2 * b[k] + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t ** 3))); }
  out.push(p[p.length - 1]); return out;
};
const arcPts = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + (a1 - a0) * i / n) * Math.PI) / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const ellipse = (rx, ry, n = 40, z = 0) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * rx, Math.sin(i / n * TAU) * ry, z]);
const roundRect = (w, h, rad, n = 4) => { const o = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], q) => { for (let i = 0; i <= n; i++) { const a = ((q * 90 + (i / n) * 90) * Math.PI) / 180; o.push([sx * (w / 2 - rad) + Math.cos(a) * rad, sy * (h / 2 - rad) + Math.sin(a) * rad]); } }); return o; };
const torus = (R, r, sides = 26) => lathe(arcPts(R, 0, r, -90, 270, 14), { sides });
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const ell = (x, y, rx, ry) => { const k0 = Math.hypot(x / rx, y / ry), k1 = Math.hypot(x / (rx * rx), y / (ry * ry)); return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry); };
const outlineOf = (sdf, n = 64, rmax = 80) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, dx = Math.cos(a), dy = Math.sin(a); let lo = 0, hi = rmax; for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2; if (sdf(dx * m, dy * m) < 0) lo = m; else hi = m; } return [dx * lo, dy * lo]; });

/* the guitar's body: two soft lobes joined at a waist */
const GUITAR_OUT = outlineOf((x, y) => smin(ell(x, y + 10, 23, 18), ell(x, y - 16, 16.5, 14), 13), 64, 60);
/* a small puffy heart (the valentine curve, star-shaped round its middle): the bunny's antenna tip and the decal on her headphone */
const HEART = outlineOf((x, y) => (x * x + y * y - 1) ** 3 - x * x * y ** 3, 72, 2).map(([x, y]) => [x * 6.4, y * 6.4]);

export function buildPropMeshes(mk) {
  const M = {}, def = (k, m) => { M[k] = mk(m); };
  def('cyl', lathe([[0, 0], [1, 0], [1, 1], [0, 1]], { sides: 24 }));                     // unit cylinder with flat ends
  def('ring', torus(1, .12, 20));
  // guitar
  const gn = outNormals(GUITAR_OUT);
  def('gBody', slab(GUITAR_OUT, 13, { round: 2.6, arch: 1.1, rings: 5, back: .8 }));
  def('gBind', sweep(GUITAR_OUT.map((P, i) => [P[0] - gn[i][0] * 2, P[1] - gn[i][1] * 2, 6.55]), .5, { closed: true, sides: 6 }));
  def('gNeck', slab(roundRect(6.6, 61, 1.2, 3), 4.4, { round: .9, rings: 1, bevel: 2 }));
  def('gFret', slab(roundRect(7.1, .6, .28, 2), 1.4, { round: .28, rings: 1, bevel: 2 }));
  def('gHead', slab(roundRect(11.5, 15, 3, 4), 3.4, { round: 1.1, rings: 2, bevel: 3 }));
  def('gBridge', slab(roundRect(18, 4.6, 1.6, 3), 3.2, { round: .9, rings: 1, bevel: 2 }));
  def('gPick', slab(ellipse(8, 5.6, 28), .7, { round: .3, rings: 2, bevel: 2 }));
  def('gRos', sweep(ellipse(7.9, 7.9, 40, 0), .5, { closed: true, sides: 6 }));
  // sticks and shakers
  def('dandiya', lathe([[0, -28.6], [1.2, -28.3], [1.9, -27.3], [2.25, -25.5], [2.05, -20], [1.9, -5], [2, 8], [2.2, 20], [2.1, 26], [1.6, 28], [.8, 28.7], [0, 28.9]], { sides: 18 }));
  def('dBand', lathe([[1.95, -1.5], [2.8, -1.1], [2.8, 1.1], [1.95, 1.5]], { sides: 18 }));
  def('dBead', lathe(arcPts(0, 0, 1, -90, 90, 8), { sides: 14 }));
  def('drum', lathe([[0, -31], [1.4, -30.8], [2.2, -29.5], [2.4, -26], [2.25, -10], [1.9, 8], [1.55, 22], [1.45, 26.5], [2, 28], [2.4, 29.6], [2.15, 31.2], [1.3, 32], [0, 32.3]], { sides: 18 }));
  const bulb = arcPts(0, 16, 1, -76, 90, 16).map(([x, y]) => [x * 10.8, 16 + (y - 16) * 14.5]);
  def('mara', lathe([[0, -28], [1.9, -27.5], [3, -26], [3.2, -24.4], [2.3, -22.5], [2, -12], [2, -3], ...bulb], { sides: 26 }));
  const mr = (y) => 10.8 * Math.sqrt(Math.max(0, 1 - ((y - 16) / 14.5) ** 2));
  def('mBand', lathe([[1, -1.7], [1.35, -1.2], [1.35, 1.2], [1, 1.7]], { sides: 26 }));
  M.mr = mr;
  // dumbbell
  def('plate', lathe([[0, 0], [8.4, 0], [9.6, 1.2], [9.6, 3.6], [8.4, 4.8], [0, 4.8]], { sides: 22 }));
  def('plateS', lathe([[0, 0], [6.6, 0], [7.6, 1], [7.6, 2.6], [6.6, 3.6], [0, 3.6]], { sides: 22 }));
  // trophy
  def('trBase', lathe([[0, 0], [9, 0], [9.6, .8], [9.6, 3.6], [8.6, 4.4], [7, 4.4], [6.6, 5.2], [6.6, 7.6], [5.6, 8.4], [0, 8.4]], { sides: 24 }));
  def('trCup', lathe([[1.9, 8.2], [2, 12], [3.4, 13], [3.9, 14.4], [3.2, 15.8], [2.2, 16.8], [2.5, 19], [4.4, 22], [8, 27], [9.8, 32], [10.2, 37.5], [9.6, 39], [9.1, 38.6], [8.7, 34], [6.2, 27.5], [0, 25.5]], { sides: 28 }));
  def('trHandle', sweep(crom([[8.6, 34, 0], [13, 35.5, 0], [16, 31, 0], [15.4, 26, 0], [11.6, 22.6, 0], [7.2, 22, 0]], 5), 1.15, { sides: 8 }));
  def('trPlate', slab(roundRect(8.4, 3.4, .9, 2), .9, { round: .3, rings: 1, bevel: 2 }));
  // mug and bottle
  def('mug', lathe([[0, 0], [7.8, 0], [9.6, 1.6], [10.4, 3.5], [10.6, 13], [10.2, 14.7], [9.5, 15], [8.9, 14.4], [8.9, 3.6], [0, 3.4]], { sides: 30 }));
  def('mugH', sweep(crom([[9.8, 12, 0], [14.2, 12.4, 0], [17, 8.6, 0], [16.2, 4.4, 0], [13.4, 2.6, 0], [9.9, 3.8, 0]], 5), 1.55, { sides: 9 }));
  def('coffee', lathe([[0, 0], [8.8, 0], [8.8, .5], [0, .5]], { sides: 26 }));
  def('bottle', lathe([[0, 0], [5.2, 0], [6.6, 1.2], [7, 3], [7, 19], [6.4, 24], [4.5, 28], [2.9, 30], [2.9, 33], [0, 33]], { sides: 28 }));
  def('water', lathe([[0, .6], [4.9, .6], [6.3, 1.6], [6.6, 3], [6.6, 18], [0, 18]], { sides: 24 }));
  def('botCap', lathe([[0, 0], [3.3, 0], [3.5, .5], [3.5, 3.1], [3.1, 3.6], [0, 3.6]], { sides: 20 }));
  def('label', lathe([[7.12, 7], [7.12, 15]], { sides: 28 }));
  // rose
  def('rStem', sweep(crom([[0, -24, 0], [.9, -11, 0], [-.6, 4, 0], [.3, 15, 0]], 6), 1.25, { sides: 7 }));
  def('rSepal', lathe([[0, 13], [2.2, 14], [4.6, 16.6], [3.6, 17.8], [2.4, 16.8], [0, 16.4]], { sides: 20, wob: [5, .35] }));
  def('rOuter', lathe([[0, 14.5], [3, 15], [6.6, 18], [9.2, 22.5], [10, 27], [8.8, 30.6], [8, 31.2], [7.6, 29.6], [7.9, 26], [6.6, 21.6], [3.4, 18.6], [0, 18]], { sides: 30, wob: [5, .09] }));
  def('rMid', lathe([[0, 17], [2.6, 18], [5.4, 21.5], [7, 26], [6.4, 30.2], [5.5, 31], [5, 29], [4.6, 24.5], [2.4, 20.5], [0, 20]], { sides: 26, wob: [4, .12] }));
  def('rBud', lathe(arcPts(0, 25.5, 1, -90, 90, 10).map(([x, y]) => [x * 4.4, 25.5 + (y - 25.5) * 5.6]), { sides: 20, wob: [3, .16] }));
  def('rLeaf', slab(ellipse(4.2, 9.6, 24).map(([x, y]) => [x * (1 - .35 * Math.max(0, y) / 9.6), y]), .7, { round: .3, rings: 2, bevel: 2 }));
  // headphones, glasses, cap
  def('hpCup', lathe([[0, 1.5], [10.6, 1.5], [12.2, 3.2], [12.8, 8], [12, 11.4], [9.6, 13], [0, 13.4]], { sides: 30 }));
  def('hpPad', torus(9.8, 3.3, 24));
  def('hpRing', torus(11.9, .75, 28));
  def('hpBand', sweep(Array.from({ length: 41 }, (_, i) => { const a = Math.PI * (1 - i / 40); return [Math.cos(a) * 45, 7 + Math.sin(a) * 51, 3]; }), 0, { sides: 10, rf: (t) => 2.3 + 1.3 * Math.sin(Math.PI * t) }));
  def('lens', slab(ellipse(13.4, 15.4, 36).map(([x, y]) => [x, y]), 1.5, { round: .6, rings: 3, bevel: 2, arch: .8, back: 1 }));
  def('lensRim', sweep(ellipse(13.6, 15.6, 40, .2), 1.2, { closed: true, sides: 7 }));
  def('glBridge', sweep(crom([[-4, 0, 0], [-1.5, 2.2, .6], [1.5, 2.2, .6], [4, 0, 0]], 5), 1, { sides: 7 }));
  def('glTemple', sweep(crom([[30.4, 23, 38.4], [35.6, 24.4, 30], [40.4, 25, 16], [41.4, 24, 3]], 5), .95, { sides: 7 }));
  def('capDome', lathe(arcPts(0, 0, 1, 0, 90, 14).map(([x, y]) => [x * 27, y * 21]), { sides: 30 }));
  def('capBrim', slab(ellipse(20, 14.5, 40).map(([x, y]) => [x, y]), 1.8, { round: .8, rings: 3, bevel: 3 }));
  def('capSeam', sweep(arcPts(0, 0, 1, 4, 88, 12).map(([x, y]) => [x * 27.4, y * 21.4, 0]), .45, { sides: 5 }));
  def('bowWing', slab(ellipse(10, 6.4, 40), 3.8, { round: 1.8, arch: 1.25, rings: 4, bevel: 3 }));
  def('bowKnot', slab(ellipse(4.8, 4.4, 32), 4.8, { round: 1.4, arch: 1, rings: 3, bevel: 3 }));
  def('clipBar', slab(roundRect(27, 3.2, 1.5, 5), 2.2, { round: .9, rings: 2, bevel: 2 }));
  def('heart', slab(HEART, 4.2, { round: 1.5, arch: .9, rings: 3, bevel: 3 }));
  return M;
}

/* ── colours and surfaces ── */
const WOOD = [.80, .55, .28], WALNUT = [.42, .25, .14], ROSEW = [.24, .13, .09], BRASS = [.90, .70, .38], CREAM = [.94, .86, .70], RED = [.66, .19, .15], LEATHER = [.30, .18, .11], DARK = [.12, .10, .09], STEEL = [.80, .81, .82], GREEN = [.22, .42, .20], HICKORY = [.93, .78, .52], GOLD = [.98, .78, .38];
const LAC = { gloss: .9, tight: 54, mat: 1, scale: 1 }, BR = { gloss: .95, tight: 46, metal: .85 }, CHROME = { gloss: 1, tight: 60, metal: .9 }, LEA = { gloss: .4, tight: 22, mat: 3, scale: 1.2, amt: .3 }, SOFT = { gloss: .5, tight: 30 }, GLASS = (a) => ({ gloss: 1, tight: 70, mat: 5, alpha: a });
const frame = (o, d, zh = [0, 0, 1]) => { const y = norm(d); let z = sub(zh, mul(y, dot(zh, y))); z = vlen(z) < .06 ? norm(cross(y, [1, 0, 0])) : norm(z); return basis(cross(y, z), y, z, o); };
const rot2 = (d, a) => { const c = Math.cos(a), s = Math.sin(a); return [d[0] * c - d[1] * s, d[0] * s + d[1] * c, d[2]]; };
const planar = (v) => norm([v[0], v[1], 0]);
const sh = (c) => (name, m, col, sf = SOFT) => { const mesh = c.M[name]; if (mesh) c.solid(mesh, m, col, sf); };

/* ── the guitar: slung on the body, the neck rising to the paw on the screen side it points to ── */
const EL = .5;
const gFrame = (c) => { const sd = -c.face; return { sd, G: chain(c.A, Mt(c.lag[0] - sd * 14, c.lag[1] - 24, 46), Mz(Math.atan2(-sd * Math.cos(EL), Math.sin(EL))), Ms(c.k)) }; };
export function propGrips(kind, c) {
  if (kind !== 'guitar') return null;
  const { G } = gFrame(c), st = Math.sin(c.t * 9) * (3.5 + 3 * c.beat), sw = Math.cos(c.t * 9) * 3;
  return { L: xf(G, [0, 50 + Math.sin(c.t * 1.7) * 4, 6.5]), R: xf(G, [st, -1 + sw, 17]) };
}

const sideOf = (c, h, i) => Math.sign(h.end[0] - c.mid[0]) || (i ? 1 : -1);      // which way a paw sits from the body: out of the screen centre
function sticks(c, layer, kind) {
  if (layer !== 'front') return;
  const s = sh(c);
  [c.hand.L, c.hand.R].forEach((h, i) => {
    const out = sideOf(c, h, i), swing = Math.sin(c.t * 10.5 + i * 2.7) * (.38 + c.beat * .3), d = norm(rot2(norm(add(mul(planar(h.up), .6), [out * .32, .72, 0])), swing * out)), F = chain(frame(h.end, d), Ms(c.k));
    if (kind === 'drum') { s('drum', chain(F, Mt(0, 19, 0), Ms(1.25, 1, 1.25)), HICKORY, { gloss: .6, tight: 36, mat: 1, scale: .9 }); return; }
    s('dandiya', chain(F, Mt(0, 17, 0), Ms(1.3, 1, 1.3)), [.74, .52, .28], { gloss: .8, tight: 44, mat: 1, scale: 1.1 });
    [[10.5, RED], [14, BRASS], [17.5, GREEN], [-3, RED], [-6.5, GREEN]].forEach(([y, col]) => s('dBand', chain(F, Mt(0, 17 + y, 0), Ms(1.3, 1, 1.3)), col, col === BRASS ? BR : { gloss: .7, tight: 30 }));
  });
}

const DRAW = {
  guitar(c, layer) {
    if (layer !== 'front') return;
    const { G } = gFrame(c), s = sh(c), at = (x, y, z) => chain(G, Mt(x, y, z));
    s('gBody', G, WOOD, { gloss: .92, tight: 56, mat: 2, scale: .9, amt: .85 });
    s('gBind', G, CREAM, { gloss: .8, tight: 40 });
    s('gRos', at(0, 3.5, 7.7), BRASS, BR);
    s('cyl', chain(at(0, 3.5, 7.2), Mx(Math.PI / 2), Ms(6.9, .9, 6.9)), DARK, { gloss: .3, tight: 20 });
    s('gPick', chain(at(8.4, -6.5, 7.4), Mz(.4)), [.10, .08, .08], { gloss: .95, tight: 70 });
    s('gBridge', at(0, -15.5, 8.2), ROSEW, LAC);
    s('cyl', chain(at(-6.2, -15.3, 9.8), Mz(-Math.PI / 2), Ms(.5, 12.4, .5)), CREAM, { gloss: .7, tight: 30 });
    s('gNeck', at(0, 49, 4.4), ROSEW, { ...LAC, scale: 1.2 });
    for (let i = 1; i <= 11; i++) { const y = 78 - 100 * (1 - 2 ** (-i / 12)); s('gFret', at(0, y, 6.9), BRASS, BR); if ([3, 5, 7, 9].includes(i)) s('cyl', chain(at(0, y + 2.6 + i * .12, 6.7), Mx(Math.PI / 2), Ms(.85, .4, .85)), CREAM, SOFT); }
    s('gFret', at(0, 78.4, 6.8), CREAM, SOFT);
    for (let i = 0; i < 6; i++) { const x = -2.35 + i * .94; s('cyl', chain(at(x, -15.2, 10 - i * 0), Mz(0), Ms(i < 3 ? .42 : .3, 93, i < 3 ? .42 : .3)), i < 3 ? BRASS : STEEL, { gloss: .9, tight: 40, metal: .6 }); }
    s('gHead', chain(at(0, 86.2, 3.8), Mx(-.14)), WALNUT, LAC);
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const y = 82 + i * 4.8, x = sd * 7.4; s('cyl', chain(at(sd * 5.7, y, 3.4), Mz(-sd * Math.PI / 2), Ms(.5, 2, .5)), STEEL, CHROME); s('ball', chain(at(x + sd * .6, y, 3.4), Ms(1.6, 1.15, 1.4)), CREAM, { gloss: .8, tight: 36 }); }
  },
  rose(c, layer) {
    if (layer !== 'front') return;
    const h = c.hand.R, s = sh(c), out = sideOf(c, h, 1), F = chain(frame(h.end, norm(rot2([0, 1, 0], -out * (.14 + Math.sin(c.t * 2.2) * .05)))), Mx(.3), Ms(c.k));
    s('rStem', F, GREEN, { gloss: .55, tight: 24 });
    s('rLeaf', chain(F, Mt(.6, -5, .4), Mz(-1.0), Mt(0, 9.6, 0)), [.20, .40, .19], { gloss: .6, tight: 30 });
    s('rLeaf', chain(F, Mt(-.4, 2, .4), Mz(1.1), Mt(0, 9.6, 0)), [.24, .44, .21], { gloss: .6, tight: 30 });
    s('rSepal', F, GREEN, SOFT);
    s('rOuter', F, [.58, .07, .10], { gloss: .5, tight: 28, mat: 3, scale: .8, amt: .1 });
    s('rMid', F, [.76, .14, .16], { gloss: .5, tight: 28, mat: 3, scale: .8, amt: .1 });
    s('rBud', F, [.52, .06, .09], { gloss: .45, tight: 26 });
  },
  dandiya(c, layer) { sticks(c, layer, 'dandiya'); },
  drumsticks(c, layer) { sticks(c, layer, 'drum'); },
  maracas(c, layer) {
    if (layer !== 'front') return;
    const s = sh(c);
    [c.hand.L, c.hand.R].forEach((h, i) => {
      const out = sideOf(c, h, i), shake = Math.sin(c.t * 19 + i * 2.4) * (.26 + c.beat * .1), d = norm(rot2(norm(add(mul(planar(h.up), .5), [out * .3, .8, 0])), shake * out)), F = chain(frame(h.end, d), Ms(c.k), Mt(0, 22, 0));
      s('mara', F, [.93, .80, .55], { gloss: .8, tight: 40, mat: 3, scale: 1, amt: .06 });
      [[11, RED], [16, BRASS], [21, GREEN]].forEach(([y, col]) => s('mBand', chain(F, Mt(0, y, 0), Ms(c.M.mr(y), 1, c.M.mr(y))), col, col === BRASS ? BR : { gloss: .7, tight: 30 }));
    });
  },
  dumbbells(c, layer) {
    if (layer !== 'front') return;
    const s = sh(c), IRON = [.22, .22, .24], IR = { gloss: .7, tight: 36, metal: .45 };
    [c.hand.L, c.hand.R].forEach((h) => {
      const F = chain(frame(h.end, norm([1, h.up[0] * .22, 0])), Ms(c.k));
      s('cyl', chain(F, Mt(0, -19, 0), Ms(2, 38, 2)), STEEL, CHROME);
      s('cyl', chain(F, Mt(0, -7, 0), Ms(2.5, 14, 2.5)), [.34, .34, .36], { gloss: .6, tight: 30, metal: .5, mat: 3, scale: 3, amt: .5 });
      for (const e of [-1, 1]) {
        s('plate', chain(F, Mt(0, e > 0 ? 8.6 : -13.4, 0)), IRON, IR); s('plateS', chain(F, Mt(0, e > 0 ? 13.4 : -17, 0)), [.17, .17, .19], IR);
        s('cyl', chain(F, Mt(0, e > 0 ? 17 : -18.6, 0), Ms(2.7, 1.6, 2.7)), BRASS, BR);
      }
    });
  },
  trophy(c, layer) {
    if (layer !== 'front') return;
    const h = c.hand.R, s = sh(c), F = chain(frame(h.end, norm(add(mul(planar(h.up), .3), [0, 1, 0]))), Ms(c.k), Mt(0, -11, 0));
    s('trBase', F, WALNUT, LAC); s('trPlate', chain(F, Mt(0, 2.3, 9.7)), BRASS, BR);
    s('trCup', F, GOLD, { gloss: 1, tight: 50, metal: .9 });
    s('trHandle', F, GOLD, { gloss: 1, tight: 50, metal: .9 }); s('trHandle', chain(F, Ms(-1, 1, 1)), GOLD, { gloss: 1, tight: 50, metal: .9 });
  },
  mug(c, layer) {
    if (layer !== 'front') return;
    const h = c.hand.R, s = sh(c), out = sideOf(c, h, 1), F = chain(Mt(...h.end), Mx(.3), Ms(c.k * out, c.k, c.k), Mt(-15.8, -7.2, 0));
    s('mug', F, CREAM, { gloss: .92, tight: 52 }); s('mugH', F, CREAM, { gloss: .92, tight: 52 });
    s('coffee', chain(F, Mt(0, 12.4, 0)), [.16, .08, .04], { gloss: 1, tight: 60 });
    for (let i = 0; i < 2; i++) {
      const w = Math.sin(c.t * 2.4 + i * 2.1), p0 = xf(F, [(i ? 3.5 : -3.5), 13, 0]);
      c.tube(i ? 'propC' : 'propB', p0, add(p0, [w * 4.5, 11, 2]), add(p0, [-w * 3.5, 23, 0]), 1.1 * c.k, 1.1 * c.k, [.95, .95, .95], GLASS(.2));
    }
  },
  bottle(c, layer) {
    if (layer !== 'front') return;
    const h = c.hand.R, s = sh(c), to = norm(sub(c.at(0, -6, 40), h.end)), F = chain(frame(h.end, norm(add(mul(to, .8), [0, .45, 0]))), Ms(c.k), Mt(0, -12, 0));
    s('botCap', chain(F, Mt(0, 33, 0)), [.20, .45, .76], { gloss: .8, tight: 40 });
    s('label', F, CREAM, { gloss: .5, tight: 24 });
    s('water', F, [.30, .58, .84], GLASS(.6));
    s('bottle', F, [.66, .82, .92], GLASS(.3));
  },
  headphones(c, layer) {
    const s = sh(c), B = chain(c.B, Ms(c.k));
    if (layer === 'back') { s('hpBand', B, [.74, .50, .27], LEA); return; }
    for (const sd of [-1, 1]) {
      const F = chain(frame(xf(B, [sd * 45.5, 9, 7]), norm(xd(B, [sd * Math.cos(.5), 0, Math.sin(.5)]))), Ms(c.k));
      s('hpPad', F, [.16, .11, .09], LEA); s('hpCup', F, WALNUT, LAC); s('hpRing', chain(F, Mt(0, 12.6, 0)), BRASS, BR);
      s('cyl', chain(F, Mt(0, 13.2, 0), Ms(6.4, .9, 6.4)), BRASS, BR); s('ball', chain(F, Mt(0, 14.3, 0), Ms(1.7)), RED, { gloss: .9, tight: 40 });
    }
  },
  shades(c, layer) {
    if (layer !== 'front') return;
    const s = sh(c), B = chain(c.B, Ms(c.k));
    for (const sd of [-1, 1]) {
      const L = chain(B, Mt(sd * 16.8, 19.5, 40));
      s('lens', L, [.05, .045, .06], GLASS(.84)); s('lensRim', L, BRASS, BR); s('glTemple', sd < 0 ? chain(B, Ms(-1, 1, 1)) : B, BRASS, BR);
    }
    s('glBridge', chain(B, Mt(0, 22.5, 41)), BRASS, BR);
  },
  cap(c, layer) {
    if (layer !== 'front') return;
    const s = sh(c), F = chain(c.B, Mt(0, 39, 6), Mx(-.16), Ms(c.k));
    s('capDome', F, RED, { gloss: .5, tight: 26, mat: 3, scale: 1.4, amt: .16 });
    for (let i = 0; i < 6; i++) s('capSeam', chain(F, My((i * TAU) / 6)), [.82, .32, .25], SOFT);
    s('capBrim', chain(F, Mt(0, 0, 29), Mx(Math.PI / 2 + .62)), [.58, .13, .10], LEA);
    s('ball', chain(F, Mt(0, 21.3, 0), Ms(2.6)), BRASS, BR);
  },
};

/* ── Priya's small glossy bow barrette: a slim clip sits under two soft pink ribbon loops ── */
const PINK = [.99, .62, .73], PINK_L = [1, .84, .88], PINK_D = [.92, .47, .60], GLOSSY = { gloss: .88, tight: 48 }, SATIN = { gloss: .58, tight: 28 };
export function drawBunnyGear(layer, c) {
  const s = sh(c), B = c.B, F = chain(B, Mt(-15, 43, 24), Mx(-.15), Ms(.92));
  if (layer === 'back') { s('clipBar', chain(F, Mt(0, -2, -2)), [.76, .52, .47], GLOSSY); return; }
  s('bowWing', chain(F, Mt(-7, 0, 0), Mz(-.38), Ms(1.06, .9, 1)), [.99, .48, .68], GLOSSY);
  s('bowWing', chain(F, Mt(7, 0, .3), Mz(.38), Ms(1.06, .9, 1)), [1, .73, .82], SATIN);
  s('bowKnot', chain(F, Mt(0, 0, 3.1), Ms(1.04)), PINK_D, GLOSSY);
  s('bowKnot', chain(F, Mt(-13.2, 1.2, 2.8), Ms(.2, .18, .28)), PINK_L, SATIN);
  s('bowKnot', chain(F, Mt(13.2, 1.2, 2.8), Ms(.2, .18, .28)), PINK_L, SATIN);
}
/* the heart on its thin stem, above the band (the stem itself is a tube that mascot-fur.js bends; this is the heart) */
export function drawBunnyHeart(c, at, size, up) {
  const s = sh(c); s('heart', chain(Mt(...at), Mz(up || 0), Ms(size)), PINK_D, GLOSSY);
}
const IDENTITY = Mt(0, 0, 0);

export const hasProp = (kind) => !!DRAW[kind];
export const holds = (kind) => ({ guitar: 'LR', dandiya: 'LR', drumsticks: 'LR', maracas: 'LR', dumbbells: 'LR', rose: 'R', trophy: 'R', mug: 'R', bottle: 'R' })[kind] || '';      // which paws close round it
const HELD = new Set(['rose', 'dandiya', 'drumsticks', 'maracas', 'dumbbells', 'trophy', 'mug', 'bottle']);      // small things in small paws: drawn a little chunky so they read at mascot size
export function drawProp(kind, layer, c) { const f = DRAW[kind]; if (f) f(HELD.has(kind) ? { ...c, k: c.k * 1.3 } : c, layer); }

/* the guitar body as something solid (mascot-rig.js): arms and paws rest on its face instead of passing through it */
export const guitarSolid = (c) => slabShape(frameOf(gFrame(c).G), GUITAR_OUT, 7.6);
export const guitarFrame = (c) => gFrame(c).G, GUITAR_OUTLINE = GUITAR_OUT;      // for the pose lab's measurements
