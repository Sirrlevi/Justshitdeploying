/* The creature's body as geometry, and the rules that keep its parts out of each other.

   mascot-fur.js draws; this file only knows shapes. Everything here is pure (no GL, no DOM), so it can be tested on its own.

   Two ideas:
   1. A "shape" is something solid in world space: d(p) is the signed distance from a point to its skin (negative inside) and
      n(p) the way out. The torso, a headphone cup, the guitar body and an arm are all shapes.
   2. A limb is a curve with a radius. relaxCurve() bends the curve's control points until every sample along it is that far
      from every shape, and settleHand() moves a paw toward the viewer until it rests on a surface instead of sinking into it.
   The old flat mascot put every hand on a screen position in one plane, which is how paws ended up inside the belly, the
   cheeks, the cups and the guitar; now those positions are only a first guess that the rules above correct. */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = (a) => Math.hypot(a[0], a[1], a[2]), norm = (a) => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/* ── shape of the body: a signed distance field, smooth unions of a few soft lumps ── */
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const ell = (x, y, z, rx, ry, rz) => { const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz); };
export function bodySDF(x, y, z) {
  const pear = 1 + .085 * smooth(10, -34, y);                                  // fuller at the bottom, like something that sits well
  let d = ell(x / pear, y, z / pear, 40, 47, 36);
  d = smin(d, ell(x + 29, y + 13, z - 9, 18, 15, 17), 10);                     // cheeks
  d = smin(d, ell(x - 29, y + 13, z - 9, 18, 15, 17), 10);
  d = smin(d, ell(x, y + 12, z - 27, 17, 12, 12.5), 8);                        // muzzle
  d = smin(d, ell(x, y - 44, z - 5, 10, 8, 9), 7);                             // crown tuft, where the antenna grows
  return -smin(-d, y + 46, 7);                                                 // flat-ish underside
}
export const rayOut = (o, dir) => { let lo = 0, hi = 110; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (bodySDF(o[0] + dir[0] * m, o[1] + dir[1] * m, o[2] + dir[2] * m) < 0) lo = m; else hi = m; } return lo; };
export const bodyNormal = (p) => { const e = .25, f = bodySDF; return norm([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]); };
export const surfaceZ = (x, y) => rayOut([x, y, 0], [0, 0, 1]);

/* ── a frame (column-major 4x4, rotation and scale and a move) and its inverse ── */
export function frameOf(m) {
  const a = [m[0], m[1], m[2]], b = [m[4], m[5], m[6]], c = [m[8], m[9], m[10]], t = [m[12], m[13], m[14]];
  const det = dot(a, cross(b, c)) || 1e-9, r0 = mul(cross(b, c), 1 / det), r1 = mul(cross(c, a), 1 / det), r2 = mul(cross(a, b), 1 / det);
  return {
    m,
    s: (vlen(a) + vlen(b) + vlen(c)) / 3,                                                   // how big a unit is in the world
    local: (w) => { const v = sub(w, t); return [dot(r0, v), dot(r1, v), dot(r2, v)]; },     // a world point, in the frame's own coordinates
    world: (l) => [m[0] * l[0] + m[4] * l[1] + m[8] * l[2] + m[12], m[1] * l[0] + m[5] * l[1] + m[9] * l[2] + m[13], m[2] * l[0] + m[6] * l[1] + m[10] * l[2] + m[14]],
    dir: (l) => [m[0] * l[0] + m[4] * l[1] + m[8] * l[2], m[1] * l[0] + m[5] * l[1] + m[9] * l[2], m[2] * l[0] + m[6] * l[1] + m[10] * l[2]],      // a direction, frame to world
    normal: (l) => norm(add(add(mul(r0, l[0]), mul(r1, l[1])), mul(r2, l[2]))),               // a surface normal, frame to world (inverse transpose)
  };
}

/* ── shapes ── */
/* a shape out of a distance function and a way-out function; `wall` makes it also refuse to be passed on its far side */
const solid = (d, n) => ({ d, n, need(p, r, fade) {
  const dd = d(p), want = fade ? lerp(fade.d0, r, fade.k) : r;
  return dd < want ? mul(n(p), want - dd) : null;
} });

/* the torso */
export const bodyShape = (F) => solid((w) => bodySDF(...F.local(w)) * F.s, (w) => F.normal(bodyNormal(F.local(w))));

/* a round thing: a paw, a joint */
export const ballShape = (c, r) => solid((w) => vlen(sub(w, c)) - r, (w) => norm(sub(w, c)));

/* a polyline of round joints (a whole arm) */
export function chainShape(pts, radii) {
  const near = (w) => {
    let best = 1e9, at = pts[0], rr = radii[0];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], ab = sub(pts[i + 1], a), l2 = dot(ab, ab) || 1, h = clamp(dot(sub(w, a), ab) / l2, 0, 1), q = add(a, mul(ab, h)), d = vlen(sub(w, q)) - lerp(radii[i], radii[i + 1], h);
      if (d < best) { best = d; at = q; rr = lerp(radii[i], radii[i + 1], h); }
    }
    return { d: best, at, rr };
  };
  return solid((w) => near(w).d, (w) => { const { at } = near(w); return norm(sub(w, at)); });
}

/* a headphone cup: a short drum on the side of the head (13.1 across, from -3.3 to 14 along its axis). sd is -1 or 1, k the prop's scale (the cups grow in with it) */
const cupGeo = (sd, k) => ({ c: [sd * 45.5 * k, 9 * k, 7 * k], a: norm([sd * Math.cos(.5), 0, Math.sin(.5)]), R: 13.1 * k, mid: 5.35 * k, H: 8.65 * k });
export function cupShape(F, sd, k = 1) {
  const { c, a, R, mid, H } = cupGeo(sd, k);
  const to = (w) => { const v = sub(F.local(w), c), t = dot(v, a), rad = sub(v, mul(a, t)); return { t, rad, rl: vlen(rad) }; };
  return solid((w) => {
    const { t, rl } = to(w), dx = rl - R, dy = Math.abs(t - mid) - H;
    return (dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy)) * F.s;
  }, (w) => {
    const { t, rad, rl } = to(w), dx = rl - R, dy = Math.abs(t - mid) - H, ra = rl > 1e-4 ? mul(rad, 1 / rl) : [0, 1, 0], sg = t >= mid ? 1 : -1;
    const n = dx > 0 && dy > 0 ? norm(add(mul(ra, dx), mul(a, dy * sg))) : dx > dy ? ra : mul(a, sg);
    return F.normal(n);
  });
}

/* what a soft floppy thing has to do near a cup: stay behind it. `r` is how thick the soft thing is there.
   Looking straight along the body's z through the sample, find where that line enters the drum; the soft thing (and its thickness) must be behind that,
   faded out toward the drum's outline so nothing jumps at the edge. */
export function behindCup(F, sd, k = 1) {
  const { c, a, R, mid, H } = cupGeo(sd, k), e1 = [0, 1, 0], e2 = cross(a, e1), back = norm(F.dir([0, 0, -1]));
  return { need(w, r) {
    const q = F.local(w), v = sub(q, c), t0 = dot(v, a), y0 = dot(v, e1), s0 = dot(v, e2);
    if (Math.abs(y0) >= R) return null;
    const Sy = Math.sqrt(R * R - y0 * y0), dz = e2[2], dt = a[2];
    let lo = -1e9, hi = 1e9;
    if (Math.abs(dz) > 1e-6) { const x1 = (-Sy - s0) / dz, x2 = (Sy - s0) / dz; lo = Math.max(lo, Math.min(x1, x2)); hi = Math.min(hi, Math.max(x1, x2)); } else if (Math.abs(s0) > Sy) return null;
    if (Math.abs(dt) > 1e-6) { const x1 = (mid - H - t0) / dt, x2 = (mid + H - t0) / dt; lo = Math.max(lo, Math.min(x1, x2)); hi = Math.min(hi, Math.max(x1, x2)); } else if (Math.abs(t0 - mid) > H) return null;
    const chord = hi - lo;
    if (chord <= 0) return null;
    const push = r + .3 * k - lo;                                              // the entry is `lo` along +z from the sample; the sample's thickness must fit behind it
    return push > 0 ? mul(back, push * F.s * smooth(0, 6 * k, chord) * smooth(-r * .5, r * .5, hi)) : null;      // (nothing when the sample is clear in front of the drum)
  } };
}

/* a flat thing with an outline (the guitar's body). G is its frame; its faces are at z = +-half, with the outline in x,y.
   With `wall` the far side is blocked too, so a limb has to go over the front instead of squeezing between it and the belly. */
export function slabShape(G, outline, half, { wall = true } = {}) {
  const N = outline.length;
  const flat = (x, y) => {
    let best = 1e9, inside = false;
    for (let i = 0, j = N - 1; i < N; j = i++) {
      const a = outline[j], b = outline[i], abx = b[0] - a[0], aby = b[1] - a[1], l2 = abx * abx + aby * aby || 1, h = clamp(((x - a[0]) * abx + (y - a[1]) * aby) / l2, 0, 1);
      const d = Math.hypot(x - a[0] - abx * h, y - a[1] - aby * h); if (d < best) best = d;
      if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside ? -best : best;
  };
  const sdf = (q) => {
    const dxy = flat(q[0], q[1]), dz = wall ? q[2] - half : Math.abs(q[2]) - half;
    if (wall && dxy <= 0) return dz;
    return dxy > 0 && dz > 0 ? Math.hypot(dxy, dz) : Math.max(dxy, dz);
  };
  return solid((w) => sdf(G.local(w)) * G.s, (w) => {
    const q = G.local(w), e = .4, f = sdf;
    return G.normal(norm([f([q[0] + e, q[1], q[2]]) - f([q[0] - e, q[1], q[2]]), f([q[0], q[1] + e, q[2]]) - f([q[0], q[1] - e, q[2]]), f([q[0], q[1], q[2] + e]) - f([q[0], q[1], q[2] - e])]));
  });
}

/* ── the rules ── */
export const bezier = (p0, p1, p2, t) => { const u = 1 - t; return [0, 1, 2].map((k) => u * u * p0[k] + 2 * u * t * p1[k] + t * t * p2[k]); };

/* Where a paw rests: walk it along `march(s)` (s = how far; the way its own surface faces, see mascot-fur.js) until a ball of radius `target`
   around it is clear of every solid shape. Nothing moves when it already is; the search is a short walk and a few halvings, so it is cheap.
   A paw that would have to be lifted further than REACH[1] has no honest spot on a surface nearby and is left where the choreography put it;
   the lift is faded out from REACH[0] on, so the paw never jumps between the two. `free` is how much of the lift was kept (1: all of it).
   Returns { end, free }. */
export const REACH = [48, 64];
export function settleHand(shapes, p, march, target, { step = 2 } = {}) {
  const clear = (q) => { let m = 1e9; for (const s of shapes) if (s.d) m = Math.min(m, s.d(q)); return m; };
  if (clear(p) >= target) return { end: p, free: 1 };
  const max = REACH[1];
  let lo = 0, hi = step;
  while (hi < max && clear(march(hi)) < target) { lo = hi; hi += step; }
  if (hi >= max && clear(march(max)) < target) return { end: p, free: 0 };
  for (let i = 0; i < 8; i++) { const mid = (lo + hi) / 2; if (clear(march(mid)) < target) lo = mid; else hi = mid; }
  const free = 1 - smooth(REACH[0], REACH[1], hi);
  return { end: march(hi * free), free };
}

/* Bend a curve p0 > p1 > p2 (a limb: root, elbow, end) out of the shapes. Every sample along it must keep radius(t) + pad from them.
   p0 stays; p1 moves; p2 only moves when moveEnd is set (an ear's free tip). A limb that starts inside a shape (an arm is
   rooted in the body) may stay inside near the root and only clears it from rootFrom to rootTo along its length.
   A limb that is not round (an ear is a flat leaf) can give `spread(t, P, p0, p1, p2)`: offsets from the centre line at which to test as well. */
export function relaxCurve(p0, p1in, p2in, { shapes, radius, spread = null, ts = [.22, .34, .46, .58, .7, .82], pad = .5, moveEnd = false, iters = 6, maxShift = 48, rootFrom = .08, rootTo = .5, maxGain = 5 }) {
  let p1 = p1in.slice(), p2 = p2in.slice();
  const d0 = shapes.map((s) => (s.d ? s.d(p0) : 1e9)), ZERO = [[0, 0, 0]];
  for (let it = 0; it < iters; it++) {
    let moved = 0;
    for (const t of ts) {
      const u = 1 - t, w1 = 2 * u * t, w2 = t * t, r = radius(t) + pad, at = () => [0, 1, 2].map((k) => u * u * p0[k] + w1 * p1[k] + w2 * p2[k]);
      const offs = spread ? spread(t, at(), p0, p1, p2) : ZERO, fade = shapes.map((_, i) => (d0[i] < 0 ? { d0: d0[i], k: smooth(rootFrom, rootTo, t) } : null));
      for (const off of offs) for (let i = 0; i < shapes.length; i++) {
        const v = shapes[i].need(add(at(), off), r, fade[i]);
        if (!v) continue;
        moved = 1;
        if (moveEnd) { const den = w1 * w1 + w2 * w2; p1 = add(p1, mul(v, w1 / den)); p2 = add(p2, mul(v, w2 / den)); } else p1 = add(p1, mul(v, Math.min(1 / w1, maxGain)));      // the next test sees the curve as it is now
      }
    }
    if (!moved) break;
  }
  const lim = (p, q) => { const d = sub(p, q), l = vlen(d); return l > maxShift ? add(q, mul(d, maxShift / l)) : p; };
  return [lim(p1, p1in), moveEnd ? lim(p2, p2in) : p2];
}

/* where to also test an ear, which is a flat leaf facing the viewer: across its width, perpendicular to the way it runs */
export const leafSpread = (width, across = [-1, -.5, 0, .5, 1]) => (t, P, p0, p1, p2) => {
  const u = 1 - t, T = [0, 1, 2].map((k) => 2 * u * (p1[k] - p0[k]) + 2 * t * (p2[k] - p1[k])), a = norm(cross(T, [0, 0, 1])), w = width(t);
  return across.map((s) => mul(a, w * s));
};

/* A correction that is worked out afresh every frame can land on a different answer from one frame to the next (a limb bent out on one side of
   a shape, then on the other). `follow` lets such a correction glide to its new value at a bounded speed, so a flip is seen as the limb being
   pushed over instead of as a glitch. `prev` is last frame's value (none: take the target), `dt` is in seconds. */
export function follow(prev, target, dt, { rate = 40, speed = 420 } = {}) {
  if (!prev) return target;
  let step = mul(sub(target, prev), 1 - Math.exp(-dt * rate));
  const len = vlen(step), cap = speed * dt;
  if (len > cap) step = mul(step, cap / len);
  return add(prev, step);
}

/* ── an arm ── */
export const armWidth = (t, thin, over) => lerp(10.6, 6.6, smooth(0, .8, t)) * thin * (1 - .2 * over);      // the skin's radius along the arm (fur comes on top)
export const PAW_R = 8.4;      // a paw is a ball about this big (9.3 x 9.6 x 8.2 before the coat); this is what it needs around it to rest on a surface

/* One arm: the flat choreography says where the hand should appear on screen (`end`); here it becomes a real arm.
   The paw is walked toward the viewer until it rests on what it would sink into (the belly, a cheek, a cup, the guitar), then the
   elbow is bent around those same things so the forearm lies on them instead of passing through. `march(s)` is the paw's position
   when moved s units the way its surface faces (toward the viewer, keeping the spot on screen, unless she is twirling); `shapes` are the
   solids in the way. The result also carries `rest`, the elbow before it was bent, so a caller can let the bend glide (see `follow`). */
export function solveArm({ shoulder, end: end0, side, shapes, march, pawR = PAW_R }) {
  const { end, free } = shapes.length ? settleHand(shapes, end0, march, pawR) : { end: end0, free: 0 };
  const length = vlen(sub(end, shoulder)), slack = clamp(1 - length / 60, 0, 1), thin = clamp(1.12 - length / 260, .72, 1.05);
  const over = smooth(-6, 26, -side * end[0]) * smooth(-34, -4, end[1]);      // reaching across: dip the arm under the chin, not over the eyes
  const rest = add(mul(add(shoulder, end), .5), [side * (5 + 12 * slack) * (1 - over), -10 * slack - 66 * over, 7 + 33 * over]);      // the elbow as the choreography draws it
  let elbow = rest;
  const w = (t) => armWidth(t, thin, over);
  if (free > 0) { const [bent] = relaxCurve(shoulder, elbow, end, { shapes, radius: w }); elbow = [0, 1, 2].map((k) => lerp(elbow[k], bent[k], free)); }      // free < 1: the paw could not be lifted out, so the arm stays as drawn
  return { end, elbow, rest, w, thin, over, lift: vlen(sub(end, end0)) };
}
