/* Static, rebuilt as a small 3D plush creature. Hand-written WebGL2, no libraries.
   This file only DRAWS. Where it walks, what it says and what its hands hold are still decided in mascot.js,
   which hands over one "pose" per frame (see the end of frame()). Units are the old SVG's viewBox units.

   The creature: a round, deep-furred night animal with floppy ears, cheek tufts, a glow-bulb antenna,
   a plume tail and a tummy that is a tiny record with a brass button. */
import { FUR_VS, FUR_FS, STRAND_VS, STRAND_FS, MESH_VS, SOLID_FS, EYE_FS, SPRITE_VS, SPRITE_FS } from './mascot-fur-shaders.js';
import { buildPropMeshes, propGrips, drawProp as drawNewProp, hasProp, holds, drawBunnyGear, drawBunnyHeart, guitarSolid, guitarFrame } from './mascot-props.js';
import { bodyNormal, rayOut, surfaceZ, frameOf, bodyShape, cupShape, behindCup, chainShape, ballShape, relaxCurve, leafSpread, solveArm, follow, bezier } from './mascot-rig.js';

export const COATS = {
  toffee:   { base: '#c48a5c', deep: '#7d4b30', tip: '#efc291', cream: '#f4e0bd', creamTip: '#fff8ea', inner: '#eda29a', bean: '#e08f86', brow: '#56331f', iris: '#a5622a', nose: '#6a342c', claw: '#f3e6c8' },
  cream:    { base: '#e3caa0', deep: '#a9815a', tip: '#fbeac9', cream: '#fbefda', creamTip: '#fffdf6', inner: '#f0aca4', bean: '#e59a90', brow: '#6b4830', iris: '#8a5a2c', nose: '#b4685f', claw: '#f3e6c8' },
  bunny:    { base: '#f8e3cd', deep: '#efcdb7', tip: '#fff7ec', cream: '#fff8ef', creamTip: '#fffdf8', inner: '#f7a6b5', bean: '#f4909f', brow: '#cf9a85', iris: '#4a2a22', nose: '#ea7d90', claw: '#f9dcd8', bunny: true },
  midnight: { base: '#5c4639', deep: '#2b1d16', tip: '#957763', cream: '#e8d5b6', creamTip: '#fff4de', inner: '#d88d84', bean: '#d9867d', brow: '#1f120b', iris: '#c48a3a', nose: '#2a1611', claw: '#f3e6c8' },
};

const TAU = Math.PI * 2, STRIDE = 16, HALF = 140, CY = 21, EYE_DIST = 620;
const WRITE_YAW = 1.0;      // how far the body turns toward the writing while it chalks the visitor's name (radians, about 57 degrees)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const R = (a, b) => a + Math.random() * (b - a);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/* ── vectors and column-major matrices ── */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = (a) => Math.hypot(a[0], a[1], a[2]), norm = (a) => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mm = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const chain = (...m) => m.reduce(mm);
const Mt = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], Ms = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const Mx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const My = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const Mz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
const basis = (x, y, z, p) => [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1];
const xf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
const xd = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]];
const normalMat = (m) => { const a = [m[0], m[1], m[2]], b = [m[4], m[5], m[6]], c = [m[8], m[9], m[10]], d = dot(a, cross(b, c)) || 1e-9; return [...mul(cross(b, c), 1 / d), ...mul(cross(c, a), 1 / d), ...mul(cross(a, b), 1 / d)]; };
const IDENT = Mt(0, 0, 0);


function bodyFur([x, y, z]) {
  const near = (cx, cy, cz, r) => Math.max(0, 1 - Math.hypot(x - cx, y - cy, z - cz) / r);
  let L = 5.6 + 6.0 * (near(-44, -16, 8, 23) + near(44, -16, 8, 23)) + 6.0 * near(0, 52, 5, 16);     // long tufts on the cheeks and crown
  if (z > 0) {
    L = lerp(L, 2.7, smooth(1.30, .70, Math.hypot(x / 31, (y - 6) / 31)) * smooth(0, 16, z));           // short on the face, so it stays readable
    L = lerp(L, 1.9, smooth(1.35, .75, Math.hypot(x / 19, (y + 12) / 14)) * smooth(10, 22, z));
    L = lerp(L, 2.3, smooth(1.35, .80, Math.hypot(x / 19, (y + 30) / 16)) * smooth(8, 20, z));
  }
  return L;
}
function bodyComb(p, n) {
  const face = p[2] > 0 ? clamp(1.7 * (1 - Math.hypot(p[0] / 36, (p[1] - 2) / 36)), 0, 1) : 0;
  const down = [p[0] * .016, -1, 0], out = norm([p[0], p[1] + 3, 0]), c = [0, 1, 2].map((i) => lerp(down[i], out[i], face));
  return sub(c, mul(n, dot(c, n)));                                            // lie flat along the skin
}

/* ── meshes ── */
function icosphere(level) {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let l = 0; l < level; l++) {
    const seen = new Map(), mid = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; if (!seen.has(k)) { seen.set(k, v.length); v.push(norm(add(v[a], v[b]))); } return seen.get(k); };
    const next = []; for (const [a, b, c] of f) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } f = next;
  }
  return { v, index: new Uint16Array(f.flat()) };
}
const put = (d, i, pos, nrm, rest, data, comb) => { const o = i * STRIDE; d.set(pos, o); d.set(nrm, o + 3); d.set(rest, o + 6); d.set(data, o + 9); d.set(comb, o + 13); };
function bodyMesh() {
  const s = icosphere(4), data = new Float32Array(s.v.length * STRIDE);
  s.v.forEach((dir, i) => { const p = mul(dir, rayOut([0, 0, 0], dir)), n = bodyNormal(p); put(data, i, p, n, p, [bodyFur(p), 0, 0, 0], bodyComb(p, n)); });
  return { data, index: s.index };
}
function ballMesh(rx, ry, rz, fur, seed, level = 3) {
  const s = icosphere(level), data = new Float32Array(s.v.length * STRIDE);
  s.v.forEach((d, i) => { const p = [d[0] * rx, d[1] * ry, d[2] * rz], n = norm([d[0] / rx, d[1] / ry, d[2] / rz]), c = sub([0, -.6, 0], mul(n, -.6 * n[1])); put(data, i, p, n, [p[0] + seed, p[1] - seed, p[2]], [fur, d[0], d[1], d[2]], c); });
  return { data, index: s.index };
}
function tubeIndex(rings, sides) {
  const ix = [];
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = a + sides, d = b + sides; ix.push(a, c, b, b, c, d); }
  return new Uint16Array(ix);
}
/* a furry (or solid) tube along a curve: arms, ears, tail, antenna, horns */
function fillTube(out, rings, sides, p0, p1, p2, o) {
  const approx = vlen(sub(p1, p0)) + vlen(sub(p2, p1)) || 1;
  let run = 0, prev = p0;
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, u = 1 - t;
    const c = [0, 1, 2].map((k) => u * u * p0[k] + 2 * u * t * p1[k] + t * t * p2[k]);
    let tg = [0, 1, 2].map((k) => u * (p1[k] - p0[k]) + t * (p2[k] - p1[k]));
    tg = norm(vlen(tg) < 1e-4 ? sub(p2, p0) : tg);
    run += vlen(sub(c, prev)); prev = c;
    let b = sub(o.front, mul(tg, dot(o.front, tg))); if (vlen(b) < 1e-3) b = cross(tg, [1, 0, 0]); b = norm(b);
    const a = norm(cross(tg, b)), w = o.w(t), th = o.th ? o.th(t) : w;
    const slope = (o.w(Math.min(1, t + .03)) - o.w(Math.max(0, t - .03))) / (.06 * approx);
    for (let j = 0; j < sides; j++) {
      const q = (j / sides) * TAU, cs = Math.cos(q), sn = Math.sin(q);
      const pos = [0, 1, 2].map((k) => c[k] + a[k] * cs * w + b[k] * sn * th);
      const n = norm([0, 1, 2].map((k) => (a[k] * cs) / Math.max(w, .7) * 6 + (b[k] * sn) / Math.max(th, .7) * 6 - tg[k] * clamp(slope, -3, 3) * .9));
      put(out, i * sides + j, pos, n, [o.seed + run, cs * w, sn * th], [o.fur(t), t, sn, cs], sub(tg, mul(n, dot(tg, n))));
    }
  }
}
function strandCloud(mesh, count) {
  const { data, index } = mesh, at = (i, k) => data[i * STRIDE + k], areas = []; let total = 0;
  for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => at(index[t + k], j))); total += vlen(cross(sub(b, a), sub(c, a))); areas.push(total); }
  const out = new Float32Array(count * 4 * STRIDE);
  for (let s = 0; s < count; s++) {
    let lo = 0, hi = areas.length - 1; const r = Math.random() * total; while (lo < hi) { const m = (lo + hi) >> 1; if (areas[m] < r) lo = m + 1; else hi = m; }
    const sq = Math.sqrt(Math.random()), r2 = Math.random(), w = [1 - sq, sq * (1 - r2), sq * r2], mix = (k) => w[0] * at(index[lo * 3], k) + w[1] * at(index[lo * 3 + 1], k) + w[2] * at(index[lo * 3 + 2], k);
    const pos = [mix(0), mix(1), mix(2)], n = norm([mix(3), mix(4), mix(5)]), comb = [mix(13), mix(14), mix(15)], len = mix(9) * R(1.0, 1.55), jit = Math.random();
    const curl = mul(norm(cross(n, [R(-1, 1), R(-1, 1), R(-1, 1)])), .35);
    [0, .55, .55, 1].forEach((u, v) => put(out, s * 4 + v, pos, n, pos, [len, u, jit, 0], add(comb, mul(curl, u))));
  }
  return out;
}

/* 64³ cellular noise: every cell holds one hair, thick at the root and thin at the tip */
function furNoise(gl) {
  const N = 64, C = 16, step = N / C, data = new Uint8Array(N * N * N), Rr = 3.5;
  let seed = 20261213; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let cz = 0; cz < C; cz++) for (let cy = 0; cy < C; cy++) for (let cx = 0; cx < C; cx++) {
    const px = (cx + .1 + rnd() * .8) * step, py = (cy + .1 + rnd() * .8) * step, pz = (cz + .1 + rnd() * .8) * step, amp = 255 * (.60 + rnd() * .40);
    for (let z = Math.floor(pz - Rr); z <= pz + Rr; z++) for (let y = Math.floor(py - Rr); y <= py + Rr; y++) for (let x = Math.floor(px - Rr); x <= px + Rr; x++) {
      const d = Math.hypot(x - px, y - py, z - pz) / Rr; if (d >= 1) continue;
      const i = ((z + N) % N) * N * N + ((y + N) % N) * N + ((x + N) % N), v = Math.min(255, amp * (1 - d) * 1.45); if (v > data[i]) data[i] = v;
    }
  }
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, N, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, data);
  gl.generateMipmap(gl.TEXTURE_3D);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT);
  return tex;
}

/* ── GPU helpers ── */
function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const cache = new Map();
  return { p, u: (name) => { if (!cache.has(name)) cache.set(name, gl.getUniformLocation(p, name)); return cache.get(name); } };
}
function vertexArray(gl, data, index, usage = gl.STATIC_DRAW) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  for (const [loc, n, off] of [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 4, 9], [4, 3, 13]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, STRIDE * 4, off * 4); }
  let count = data.length / STRIDE;
  if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); count = index.length; }
  gl.bindVertexArray(null);
  return { vao, vbo, count, data };
}

const RINGS = 18, SIDES = 16;
const TUBES = ['earL', 'earR', 'tail', 'armL', 'armR', 'antenna', 'hornL', 'hornR', 'finger', 'mic', 'legL', 'legR', 'propA', 'propB', 'propC', 'propD', 'propE', 'propF', 'propG', 'propH'];

function buildGPU(gl) {
  const prog = { fur: program(gl, FUR_VS, FUR_FS), strand: program(gl, STRAND_VS, STRAND_FS), solid: program(gl, MESH_VS, SOLID_FS), eye: program(gl, MESH_VS, EYE_FS), sprite: program(gl, SPRITE_VS, SPRITE_FS) };
  const body = bodyMesh(), unit = ballMesh(1, 1, 1, 0, 0), mk = (m) => vertexArray(gl, m.data, m.index);
  const mesh = { body: mk(body), unit: mk(unit), paw: mk(ballMesh(9.3, 9.6, 8.2, 2.3, 31)), foot: mk(ballMesh(11.8, 7.8, 13, 2.6, 67)), chick: mk(ballMesh(6, 5.6, 5.6, 2.2, 11, 2)) };
  const ix = tubeIndex(RINGS, SIDES), tube = {};
  for (const k of TUBES) tube[k] = vertexArray(gl, new Float32Array((RINGS + 1) * SIDES * STRIDE), ix, gl.DYNAMIC_DRAW);
  const strands = vertexArray(gl, strandCloud(body, 2600), null), props = buildPropMeshes(mk); props.ball = mesh.unit;
  return { prog, mesh, tube, strands, props, noise: furNoise(gl) };
}

/* ── moods as a body: ears, tail, how puffed the coat is ── */
const FEEL = {
  calm: { up: .12, tail: [1.5, .5, 0] }, happy: { up: .38, tail: [6, 1, .3] }, excited: { up: .8, tail: [10, 1.2, .5], puff: .08 }, hyped: { up: .9, tail: [11, 1.4, .5], puff: .1 },
  sleepy: { droop: .45, tail: [.7, .25, -.6] }, sad: { droop: 1, tail: [.8, .2, -1], puff: -.08 }, angry: { back: 1, tail: [13, .7, .6], puff: .3 },
  scared: { back: .75, tail: [18, .35, -.5], puff: .38 }, surprised: { up: 1, tail: [3, .3, .8], puff: .28 }, smug: { up: .2, asym: .45, tail: [3, .8, .5] },
  curious: { up: .3, asym: .85, tail: [3.5, .8, .4] }, dizzy: { droop: .35, asym: -.6, tail: [2, .5, -.3] }, shy: { droop: .4, tail: [3, .5, -.3] },
  bliss: { up: 0, droop: .18, tail: [3, .9, .1] }, dreamy: { droop: .24, tail: [2, .8, 0] },
  pout: { back: .5, droop: .15, tail: [7, .5, .15], puff: .16 }, giddy: { up: .5, tail: [12, 1.3, .5], puff: .06 },
};
/* ear curves, relative to where the ear grows (right ear; x is mirrored for the left): bend point, then tip */
const EAR = { rest: [[23, 22, 0], [40, -1, 8]], up: [[9, 28, 0], [21, 50, 4]], droop: [[25, 5, 2], [27, -34, 12]], back: [[22, 9, -14], [45, -8, -20]] };
/* the bunny's long lop ears: they leave the top of the head, bow outwards and hang down past the cheeks */
const EAR_LOP = { rest: [[30, 6, -2], [35, -62, 5]], up: [[26, 22, -2], [31, -32, 6]], droop: [[31, -2, -2], [33, -74, 6]], back: [[24, 8, -14], [36, -34, -14]] };

export function createPet3D(host, { coat = 'toffee', reduce = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'stm3d'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;
  let G;
  try { G = buildGPU(gl); } catch (e) { console.warn('static: 3d unavailable, keeping the flat mascot', e); return null; }
  host.append(canvas); host.classList.add('p3d');
  let pal = COATS[coat] || COATS.toffee;

  const eyeSpots = [-1, 1].map((side) => {
    const x = side * 16.5, y = 19, z = surfaceZ(x, y), n = bodyNormal([x, y, z]), f = norm([n[0] * .55, n[1] * .55, n[2] * .55 + .45]), r = norm(cross([0, 1, 0], f)), u = cross(f, r);
    return { side, r, u, f, p: sub([x, y, z], mul(f, 3.1)) };
  });
  const noseAt = [0, -2.6, surfaceZ(0, -2.6) - .4], buttonAt = [0, -31, surfaceZ(0, -31) + .3];

  const S = { yaw: 0, pitch: 0, t: 0, px: null, py: null, vx: 0, vy: 0, puff: 0, wag: 0, sole: 0, twitch: 2, sniff: 4, sniffing: 0, touch: 0, joy: 0, wx: 0, wy: 0, sx: 0, sy: 0, ears: { up: 0, droop: 0, back: 0, asym: 0 }, hands: {}, soft: {}, sparks: [], quality: 1, slow: 0, owed: 0, skip: false };
  const springs = {};
  const spring = (key, target, dt, k, c, max) => {
    const s = springs[key] || (springs[key] = { p: [...target], v: [0, 0, 0] });
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { s.v[j] += (k * (target[j] - s.p[j]) - c * s.v[j]) * h; s.p[j] += s.v[j] * h; }
    const d = sub(s.p, target), l = vlen(d); if (l > max) s.p = add(target, mul(d, max / l));
    return s.p;
  };

  const ptr = { x: 0, y: 0, dx: 0, dy: 0, t: -1e9 };
  const onPointer = (e) => { ptr.dx = e.clientX - ptr.x; ptr.dy = e.clientY - ptr.y; ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); };
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });
  const onLost = (e) => { e.preventDefault(); G = null; host.classList.remove('p3d'); };
  const onBack = () => { try { G = buildGPU(gl); host.classList.add('p3d'); } catch { /* the flat mascot stays */ } };
  canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onBack);

  /* one fur, one solid, one eye and one sprite draw */
  let uTime = 0, uPuff = 1, uDrift = [0, 0, 0], uTouch = [0, 0, 0, 24], uStroke = [0, 0], uTint = 0, uBreeze = 1, uShut = 0, mouth = [0, .5, .4, .35], brow = [0, 0, 0, 0], cam = [0, CY, HALF, EYE_DIST];
  const setModel = (pr, model) => { gl.uniformMatrix4fv(pr.u('uModel'), false, model); gl.uniformMatrix3fv(pr.u('uNormal'), false, normalMat(model)); };
  function furSetup() {
    const pr = G.prog.fur; gl.useProgram(pr.p);
    gl.uniform4fv(pr.u('uCam'), cam); gl.uniform1f(pr.u('uTime'), uTime); gl.uniform1f(pr.u('uBreeze'), uBreeze); gl.uniform3fv(pr.u('uDrift'), uDrift);
    gl.uniform4fv(pr.u('uTouch'), uTouch); gl.uniform2fv(pr.u('uStroke'), uStroke); gl.uniform1f(pr.u('uTint'), uTint);
    gl.uniform1f(pr.u('uShut'), uShut); gl.uniform4fv(pr.u('uMouth'), mouth); gl.uniform4fv(pr.u('uBrow'), brow); palette(pr); gl.uniform1i(pr.u('uNoise'), 0);
    return pr;
  }
  function palette(pr) {
    for (const [u, k] of [['uBase', 'base'], ['uTip', 'tip'], ['uDeep', 'deep'], ['uCream', 'cream'], ['uCreamTip', 'creamTip'], ['uInner', 'inner'], ['uBean', 'bean'], ['uBrowCol', 'brow']]) gl.uniform3fv(pr.u(u), rgb(pal[k]));
    gl.uniform1f(pr.u('uPlain'), pal.bunny ? 1 : 0);
  }
  const fur = (mesh, part, model, layers, palm = 0, puff = 1) => {
    const pr = G.prog.fur; setModel(pr, model); gl.uniform1i(pr.u('uPart'), part); gl.uniform1f(pr.u('uLayers'), layers); gl.uniform1f(pr.u('uPuff'), uPuff * puff); gl.uniform1f(pr.u('uPalm'), palm);
    gl.bindVertexArray(mesh.vao);
    if (layers) gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0, layers); else gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  };
  const solid = (mesh, model, color, { gloss = .5, tight = 40, metal = 0, glow = [0, 0, 0], grille = 0, mat = 0, scale = 1, amt = 0, alpha = 1 } = {}) => {
    const pr = G.prog.solid; gl.useProgram(pr.p); gl.uniform4fv(pr.u('uCam'), cam); setModel(pr, model);
    gl.uniform3fv(pr.u('uColor'), color); gl.uniform3f(pr.u('uSurf'), gloss, tight, metal); gl.uniform3fv(pr.u('uGlow'), glow); gl.uniform1i(pr.u('uGrille'), grille); gl.uniform4f(pr.u('uMat'), mat, scale, amt, alpha);
    gl.bindVertexArray(mesh.vao); gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  };
  const sprite = (center, w, h, color, mode, rot = 0) => {
    const pr = G.prog.sprite; gl.useProgram(pr.p); gl.uniform4fv(pr.u('uCam'), cam); gl.uniform3fv(pr.u('uCenter'), center); gl.uniform2f(pr.u('uSize'), w, h);
    gl.uniform4fv(pr.u('uColor'), color); gl.uniform1i(pr.u('uMode'), mode); gl.uniform1f(pr.u('uRot'), rot); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const tubeUp = (key, p0, p1, p2, o) => { const m = G.tube[key]; fillTube(m.data, RINGS, SIDES, p0, p1, p2, o); gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.data); return m; };
  const cap = (t, from) => Math.sqrt(Math.max(0, 1 - Math.max(0, (t - from) / (1 - from)) ** 2));

  function draw(p) {
    if (!G || gl.isContextLost()) return;
    /* pacing: half rate while it is only breathing and blinking, and a lighter coat on a device that can't keep up */
    S.slow = p.dt > .028 ? S.slow + p.dt : Math.max(0, S.slow - p.dt * 2);
    if (S.slow > 2.5 && S.quality > .55) { S.quality -= .15; S.slow = 0; }
    const busy = p.walking || p.held || p.grip || p.petting || p.playing || p.dizzy || p.spin > 0 || p.chalk || p.mon > .03 || p.mic > .03 || (p.prop && p.prop.k > .03) || p.kick || Math.hypot(p.x - S.px, p.y - S.py) > .5;
    S.skip = !busy && !S.skip && S.px !== null;
    if (S.skip) { S.owed = p.dt || 0; return; }
    const dt = clamp((p.dt || .016) + S.owed, .001, .05), ease = (rate) => 1 - Math.exp(-dt * rate); S.owed = 0;
    S.t += dt; uTime = S.t; uBreeze = reduce ? 0 : 1;
    const dpr = Math.min(window.devicePixelRatio || 1, S.quality < .8 ? 1.6 : 2.25), px = Math.max(64, Math.round(p.size * 2 * dpr));
    if (canvas.width !== px) canvas.width = canvas.height = px;
    const layers = Math.round(clamp(px / 13, 14, 28) * S.quality);

    /* ── motion ── */
    const unit = 140 / (p.size || 72);
    if (S.px !== null) { S.vx += ((p.x - S.px) / dt * unit - S.vx) * ease(12); S.vy += (-(p.y - S.py) / dt * unit - S.vy) * ease(12); }
    S.px = p.x; S.py = p.y;
    const inertia = [clamp(-S.vx * .045, -14, 14), clamp(-S.vy * .040, -14, 14), 0];
    uDrift = reduce ? [0, 0, 0] : [clamp(-S.vx / 110, -2.5, 2.5), clamp(-S.vy / 130, -2.5, 2.5), 0];
    const feel = FEEL[p.mood] || FEEL.calm;
    const walkYaw = p.walking ? p.face * .52 : p.face * .12;
    let yawT = walkYaw + p.look[0] * (p.walking ? .14 : .40);
    if (p.grip) yawT = p.face * .34;
    if (p.sleeping) yawT = p.face * .24;
    if (p.write) yawT = p.face * WRITE_YAW + p.look[0] * .08;
    if (p.turn) yawT = p.face * p.turn + p.look[0] * .06;           // a huffy turn away (Priya's nakhre): shoulder to the visitor, nose in the air           // chalking on the desk: the whole body turns to the writing, the way people face a board
    S.yaw += (yawT - S.yaw) * ease(7);
    const pitchT = p.look[1] * .22 + (p.sleeping ? .17 : 0) + (p.mood === 'sad' ? .15 : 0) - (p.mood === 'smug' ? .10 : 0) - (p.turn ? .12 : 0);
    S.pitch += (pitchT - S.pitch) * ease(6);
    const spin = p.spin > 0 ? (1 - p.spin) * TAU * p.face : 0;
    const yaw = S.yaw + spin + (p.dizzy ? Math.sin(S.t * 6.3) * .28 : 0), pitch = S.pitch + p.beat * .085 + (p.dizzy ? Math.cos(S.t * 5.1) * .1 : 0);
    const flat = chain(Mt(0, -18, 0), Mz((-p.roll * Math.PI) / 180), Mt(0, 18, 0), Mt(0, -52, 0), Ms(p.sx, p.sy, p.sx), Mt(0, 52, 0), Mt(0, p.bob, 0));
    const body = chain(flat, My(yaw), Mx(pitch));
    const front = norm(xd(body, [0, 0, 1]));
    /* a point given in the old flat mascot's coordinates, placed in 3D so that it lands on exactly that spot of the screen */
    const onScreen = (lx, ly, z) => {
      const q = xf(flat, [p.face * (lx - 50), 66 - ly, 0]), c = Math.cos(spin), s = Math.sin(spin), X = q[0] * c + z * s, Z = -q[0] * s + z * c, w = 1 - Z / EYE_DIST;
      return [X * w, CY + (q[1] - CY) * w, Z];
    };
    let puffT = (feel.puff || 0) + p.mon * .45 + (p.held ? .2 : 0) - (p.sleeping ? .14 : 0) - (p.petting ? .08 : 0);
    S.puff += (puffT - S.puff) * ease(8); uPuff = 1 + S.puff;
    uTint = clamp((p.mad - .3) * .45, 0, .38) + p.mon * .2;
    mouth = [p.mouth[0], p.mouth[1], p.mouth[2], pal.bunny ? Math.max(.62, p.blush) : p.blush];
    brow = [p.brow, p.browLift, (p.browTilt * Math.PI) / 180, p.mon];
    S.joy += ((!p.sleeping && !p.dizzy && (p.petting || p.mood === 'bliss') ? 1 : 0) - S.joy) * ease(11);          // being stroked, or lost in a slow song
    uShut = Math.max(S.joy, smooth(.6, .95, p.cover));

    /* ── the finger on the coat ── */
    let touchT = 0;
    if (p.petting || performance.now() - ptr.t < 260) {
      const rc = canvas.getBoundingClientRect();
      if (rc.width) {
        const wx = ((ptr.x - rc.left) / rc.width) * HALF * 2 - HALF, wy = CY + HALF - ((ptr.y - rc.top) / rc.height) * HALF * 2;
        if (Math.hypot(wx, wy) < 80) { touchT = p.petting ? 1 : .75; S.wx += (wx - S.wx) * ease(20); S.wy += (wy - S.wy) * ease(20); const l = Math.hypot(ptr.dx, ptr.dy) || 1; S.sx += (ptr.dx / l - S.sx) * ease(10); S.sy += (-ptr.dy / l - S.sy) * ease(10); }
      }
    }
    S.touch += (touchT - S.touch) * ease(touchT ? 16 : 4); uTouch = [S.wx, S.wy, reduce ? 0 : S.touch, 26]; uStroke = [S.sx, S.sy];

    /* ── tail ── */
    const [speed, amp, lift] = feel.tail;
    S.wag += dt * (p.playing && !p.sleeping ? Math.max(speed, 7.6) : speed);
    const wag = Math.sin(S.wag) * 13 * amp * (reduce ? .3 : 1);
    const tailBase = xf(body, pal.bunny ? [24, -30, -24] : [20, -28, -26]);
    const tailBend = spring('tailc', add(xf(body, [68 + wag * .4, -36 + lift * 4, -28]), mul(inertia, .5)), dt, 240, 20, 14);
    const tailTip = spring('tailt', add(xf(body, [60 + wag, 9 + lift * 18 + Math.abs(wag) * .2, -16]), inertia), dt, 140, 12, 24);
    if (pal.bunny) {
      const pb = spring('tailc', add(xf(body, [36 + wag * .08, -34 + lift * 1.5, -22]), mul(inertia, .4)), dt, 240, 20, 10), pt = spring('tailt', add(xf(body, [44 + wag * .16, -36 + lift * 2, -12]), mul(inertia, .7)), dt, 140, 12, 14);
      tubeUp('tail', tailBase, pb, pt, { front, seed: 170, w: (t) => (3 + 15.5 * Math.sin(Math.PI * clamp(t * .86 + .07, 0, 1)) ** .7) * cap(t, .8), fur: (t) => 5.6 + 3 * Math.sin(Math.PI * clamp(t, 0, 1)) });      // a round pom, not a plume
    } else tubeUp('tail', tailBase, tailBend, tailTip, { front, seed: 170, w: (t) => (4.5 + 10 * Math.sin(Math.PI * clamp(t * .9 + .05, 0, 1))) * cap(t, .76), fur: (t) => 4.5 + 5.5 * Math.sin(Math.PI * clamp(t, 0, 1)) });

    /* ── props: slung or worn things get a frame on the body now; held ones use the paws once the arms are placed ── */
    const pk = p.prop && p.prop.k > .03 && hasProp(p.prop.kind) ? p.prop.kind : null, gripK = pk ? clamp(p.prop.k, 0, 1) : 0, ctr = xf(body, [0, 0, 0]);
    const pc = pk ? {
      M: G.props, solid, t: S.t, beat: p.beat, face: p.face, k: p.prop.k * (1 + p.beat * .02), lag: [inertia[0] * .32, inertia[1] * .32 - p.beat * 2.2, 0], mid: ctr, B: body, hand: null,
      A: chain(Mt(...ctr), Mz((-p.roll * Math.PI) / 180), My(yaw), Mx(pitch)), at: (x, y, z) => xf(body, [x, y, z]),
      tube: (key, a, m, b, w, th, col, sf) => { tubeUp(key, a, m, b, { front, seed: 7, w: () => w, th: () => th, fur: () => 0 }); solid(G.tube[key], IDENT, col, sf); },
    } : null;
    const gripPts = pc ? propGrips(pk, pc) : null;

    /* ── what is solid around the body right now: the torso, headphone cups, a slung guitar ── */
    const F = frameOf(body), solids = [bodyShape(F)], cupK = pal.bunny ? 1 : pk === 'headphones' && pc ? pc.k : 0;
    if (cupK > .4) for (const sd of [-1, 1]) solids.push(cupShape(F, sd, cupK));
    if (pk === 'guitar' && pc) solids.push(guitarSolid(pc));

    /* ── arms and paws ──
       The flat choreography still says where each hand should appear on screen. That spot is only a first guess: the paw is then
       walked toward the viewer until it rests on what it would sink into, and the elbow is bent around the same things (see solveArm). */
    /* The way out of a surface is the way that surface faces. Hands are carried round with her when she twirls (see onScreen), so the march is
       turned by the same spin: the paws then ride her belly the whole way round instead of being pushed through her. Otherwise it is straight at the
       viewer, keeping the hand exactly where the choreography put it on screen, whichever way the body has turned (a huffy turn, writing). */
    const soft = (key, v, o) => (S.soft[key] = follow(S.soft[key], v, dt, o));      // how far a limb was bent out of the way, gliding from one frame to the next
    const sp = Math.sin(spin), cp = Math.cos(spin);
    const marchFrom = (e) => {
      const w0 = 1 - e[2] / EYE_DIST, X = e[0] / w0, Y = CY + (e[1] - CY) / w0;
      return (d) => { const Z = e[2] + d * cp, w = 1 - Z / EYE_DIST; return [(X + d * sp) * w, CY + (Y - CY) * w, Z]; };
    };
    const arms = [['armL', p.armL, 12], ['armR', p.armR, 88]].map(([key, hand, shoulderX]) => {
      const side = Math.sign(p.face * (shoulderX - 50));
      const shoulder = xf(body, [side * 34, -6, 8]);
      let end = onScreen(hand[0], hand[1], 27);
      const was = S.hands[key];
      if (was && !p.grip && !p.chalk) end = [0, 1, 2].map((i) => was[i] + (end[i] - was[i]) * ease(30));      // a face flip swings the arm across instead of teleporting it
      S.hands[key] = end;
      if (gripPts) { const gp = gripPts[key === 'armL' ? 'L' : 'R']; if (gp) end = [0, 1, 2].map((i) => lerp(end[i], gp[i], gripK)); }      // a slung guitar dictates where the paws go
      const guess = end, A = solveArm({ shoulder, end, side, shapes: solids, march: marchFrom(end) });
      end = A.end; A.elbow = add(A.rest, soft(key + 'e', sub(A.elbow, A.rest), { rate: 60, speed: 900 }));      // arms glide quicker than ears: a late arm shows as a sleeve sunk into a cup
      tubeUp(key, shoulder, A.elbow, end, { front, seed: 230 + shoulderX, w: A.w, fur: (t) => lerp(3.8, 2.4, t) });
      const up = norm(sub(end, A.elbow)); let f = sub([0, 0, 1], mul(up, up[2])); f = norm(vlen(f) < .05 ? [0, -1, 0] : f); const r = cross(up, f);
      const at = add(end, mul(up, 1.5));
      return { m: G.tube[key], paw: basis(r, up, f, at), end: at, up, palm: smooth(-.15, .55, up[1]), z: end[2], shoulder, elbow: A.elbow, w: A.w, push: sub(end, guess) };
    });

    if (pc) pc.hand = { L: arms[0], R: arms[1] };

    /* ── ears: they hang from springs, then give way to what is in their path (a paw, a forearm, a headphone cup) ── */
    for (const k of ['up', 'droop', 'back', 'asym']) S.ears[k] += (((p.petting && k === 'back' ? .55 : p.petting && k === 'up' ? 0 : feel[k]) || 0) - S.ears[k]) * ease(9);
    if (!reduce && !p.sleeping && (S.twitch -= dt) < 0) { S.twitch = R(2.2, 6.5); const s = springs[Math.random() < .5 ? 'earLt' : 'earRt']; if (s) { s.v[1] += R(90, 170); s.v[0] += R(-60, 60); } }
    const earWide = pal.bunny ? (t) => (5 + 8.4 * Math.sin(Math.PI * (.08 + .8 * t)) ** .75) * cap(t, .8) : (t) => (5 + 10.5 * Math.sin(Math.PI * (.09 + .84 * t)) ** .8) * cap(t, .74), earSpread = leafSpread(earWide);
    const earThick = pal.bunny ? (t) => (4 + 1.8 * Math.sin(Math.PI * t)) * cap(t, .84) : (t) => (4.2 + 1.6 * Math.sin(Math.PI * t)) * cap(t, .8), guards = [];
    for (const a of arms) { const ts = [.3, .5, .7, .9]; guards.push(chainShape(ts.map((t) => bezier(a.shoulder, a.elbow, a.end, t)), ts.map((t) => a.w(t) + 1)), ballShape(a.end, 9)); }
    if (cupK > .4) for (const sd of [-1, 1]) guards.push(behindCup(F, sd, cupK));
    const ears = ['earL', 'earR'].map((key, i) => {
      const side = i ? 1 : -1, E = S.ears, up = clamp(E.up + side * E.asym * .45, 0, 1), droop = clamp(E.droop - side * E.asym * .25, 0, 1), back = E.back;
      const rest = pal.bunny ? [25 * side, 34, -6] : [23.5 * side, 36, -2];
      const EA = pal.bunny ? EAR_LOP : EAR;
      const at = (j) => {
        const v = [0, 1, 2].map((a) => EA.rest[j][a] + up * (EA.up[j][a] - EA.rest[j][a]) + droop * (EA.droop[j][a] - EA.rest[j][a]) + back * (EA.back[j][a] - EA.rest[j][a]));
        const bounce = j ? -p.beat * 8 + (p.walking ? Math.sin(p.phase * 2 + i) * 4 : 0) : 0;
        return add(add(xf(body, [rest[0] + v[0] * side, rest[1] + v[1] + bounce, rest[2] + v[2]]), mul(inertia, j ? 1 : .4)), [0, 0, 0]);
      };
      const base = xf(body, rest), c0 = spring(key + 'c', at(0), dt, 300, 24, 12), t0 = spring(key + 't', at(1), dt, 150, 11.5, 22);
      const [bent, tipped] = relaxCurve(base, c0, t0, { shapes: guards, radius: earThick, spread: earSpread, ts: [.3, .5, .7, .85, .95, 1], pad: .5, moveEnd: true, iters: 4, maxShift: 40 });
      const bend = add(c0, soft(key + 'b', sub(bent, c0))), tip = add(t0, soft(key + 't', sub(tipped, t0)));
      if (pal.bunny) tubeUp(key, base, bend, tip, { front, seed: 40 + i * 57, w: earWide, th: earThick, fur: (t) => 2.6 + 1.6 * smooth(.6, 1, t) });
      else tubeUp(key, base, bend, tip, { front, seed: 40 + i * 57, w: earWide, th: earThick, fur: (t) => 3.3 + 1.8 * smooth(.6, 1, t) });
      return { m: G.tube[key], z: (bend[2] + tip[2]) / 2 };
    });

    S.dbg = { body, cupK, pk, guitar: pk === 'guitar' && pc ? guitarFrame(pc) : null, paws: arms.map((a) => a.paw), ends: arms.map((a) => a.end), pushes: arms.map((a) => a.push) };      // what the pose lab measures (see debug())

    /* ── feet, and the leg that carries one when it is flung out for a kick ── */
    S.sole += ((p.sit ? 1 : 0) - S.sole) * ease(8);
    const legs = [];
    const feet = [p.footL, p.footR].map(([cx, cy, ry], i) => {
      const side = i ? 1 : -1, ext = p.kick ? smooth(9, 17, Math.hypot(cx - (i ? 65 : 35), cy - 113)) : 0;       // how far this foot has left its place on the floor
      const a = (S.yaw * .75 + spin) * (1 - ext), x = cx - 50, z = 15 + S.sole * 6 * (1 - ext), X = x * Math.cos(a) + z * Math.sin(a), Z = -x * Math.sin(a) + z * Math.cos(a);
      const toe = p.walking ? clamp((cy - 113) / 4, -1, 1) * .35 : 0, at = [X, 66 - cy + 1, Z], a2 = a + (i ? .12 : -.12);
      if (ext < .02) return { m: chain(Mt(...at), My(a2), Mx(-1.12 * S.sole + toe), Ms(1, clamp(ry / 6.5, .7, 1.1), 1)), z: Z };
      const hip = xf(body, [side * 15, -38, 5]), d = norm(sub(at, hip)), hor = ext * smooth(.3, .75, Math.abs(d[0]) / (Math.abs(d[0]) + Math.abs(d[1]) + 1e-6));      // a sideways leg points the toe along itself; a stomp keeps the foot flat
      const f = norm(add(mul([Math.sin(a2), 0, Math.cos(a2)], 1 - hor), mul(d, hor))), r = norm(cross([0, 1, 0], f)), u = cross(f, r);
      legs.push({ key: i ? 'legR' : 'legL', hip, at, d, ext, i });
      return { m: basis(r, u, f, at), z: Z };
    });
    for (const L of legs) {
      const knee = add(mul(add(L.hip, L.at), .5), [0, 5, 10]);
      tubeUp(L.key, L.hip, knee, sub(L.at, mul(L.d, 5)), { front, seed: 410 + L.i * 31, w: (t) => lerp(11.4, 8.6, smooth(0, .85, t)) * smooth(0, .35, L.ext), fur: (t) => lerp(3.8, 2.6, t) });
    }

    /* ── draw ── */
    gl.viewport(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, G.noise);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);

    // shadows on the desk
    gl.depthMask(false);
    for (const s of [p.shadow, p.contact]) if (s.a > .01) sprite([s.cx - 50, 66 - s.cy - 1, -30], s.rx * 1.35, s.ry * 1.7, [0, 0, 0, Math.min(1, s.a * 1.15)], 0);
    gl.depthMask(true);

    const M = G.mesh, U = M.unit;
    const furList = [
      { m: M.body, part: 0, model: body, z: 0 },
      ...ears.map((e) => ({ m: e.m, part: 1, model: IDENT, z: e.z })),
      { m: G.tube.tail, part: 5, model: IDENT, z: (tailBend[2] + tailTip[2]) / 2 },
      ...arms.map((a) => ({ m: a.m, part: 2, model: IDENT, z: a.z - 6 })),
      ...arms.map((a, i) => ({ m: M.paw, part: 3, model: a.paw, palm: pk && holds(pk).includes(i ? 'R' : 'L') ? 0 : a.palm, z: a.z })),      // a paw round a handle shows its back, not its palm
      ...feet.map((f) => ({ m: M.foot, part: 4, model: f.m, palm: S.sole, z: f.z })),
      ...legs.map((L) => ({ m: G.tube[L.key], part: 2, model: IDENT, z: L.at[2] - 6 })),
    ];
    if (p.finger) {
      const a = arms[1], w = Math.sin(S.t * 22) * .09, tipAt = add(a.end, [Math.sin(w) * 24, Math.cos(w) * 24, 6]);
      tubeUp('finger', add(a.end, [0, 2, 3]), add(a.end, [0, 13, 7]), tipAt, { front, seed: 300, w: (t) => 4.4 * cap(t, .8), fur: () => 1.3 });
      furList.push({ m: G.tube.finger, part: 3, model: IDENT, z: a.z + 4 });
    }
    const chicks = [];
    if (p.dizzy) for (let i = 0; i < 3; i++) {
      const a = S.t * 5 + i * 2.09, at = [Math.cos(a) * 34, 66 - (1 + Math.sin(a) * 6), Math.sin(a) * 28], way = [-Math.sin(a), 0, Math.cos(a)];
      const m = basis(cross([0, 1, 0], way), [0, 1, 0], way, at); chicks.push({ m, at, way });
      furList.push({ m: M.chick, part: 6, model: m, z: at[2] });
    }

    // skin first (opaque), so hair behind it is never drawn
    furSetup();
    for (const f of furList) fur(f.m, f.part, f.model, 0, f.palm || 0);

    // hard parts
    const at = (model, pos, rx, ry, rz) => chain(model, Mt(...pos), Ms(rx, ry, rz));
    const sniff = S.sniffing > 0 ? Math.sin(S.sniffing * 40) * .12 : 0;
    if (!reduce && (S.sniff -= dt) < 0) { S.sniff = R(3, 9); S.sniffing = .45; } S.sniffing = Math.max(0, S.sniffing - dt);
    if (pal.bunny) solid(U, at(body, [0, -1.4, noseAt[2] + .4], 3.3 * (1 + sniff), 2.4 * (1 - sniff), 2.4), rgb(pal.nose), { gloss: .9, tight: 34 });
    else {
      solid(U, at(body, noseAt, 4.9 * (1 + sniff), 3.3 * (1 - sniff), 3.3), rgb(pal.nose), { gloss: .9, tight: 34 });
      solid(U, at(body, buttonAt, 5.6, 5.6, 2.7), [.85, .70, .46], { gloss: .9, tight: 26, metal: .8 });
      solid(U, at(body, add(buttonAt, [0, 0, 2.5]), 1.3, 1.3, .8), [.22, .14, .08], { gloss: .7, tight: 50 });
    }

    // antenna and its little light
    const sway = (p.antenna * Math.PI) / 180;
    const antBase = xf(body, [0, pal.bunny ? 54 : 45, 4]), antTip = spring('bulb', add(xf(body, [Math.sin(sway) * (pal.bunny ? 12 : 30), (pal.bunny ? 54 : 45) + Math.cos(sway) * (pal.bunny ? 19 : 33), 6]), mul(inertia, .9)), dt, 120, 7.5, 20);
    const antMid = add(mul(add(antBase, antTip), .5), add(mul(sub(antTip, xf(body, [0, pal.bunny ? 74 : 78, 6])), -.45), [pal.bunny ? -2 : -10, 3, 0]));
    tubeUp('antenna', antBase, antMid, antTip, { front, seed: 0, w: (t) => (pal.bunny ? lerp(1.5, .9, t) : lerp(2.0, 1.25, t)), fur: () => 0 });
    solid(G.tube.antenna, IDENT, pal.bunny ? [.96, .56, .68] : [.56, .43, .26], pal.bunny ? { gloss: .8, tight: 40 } : { gloss: .6, tight: 30, metal: .5 });
    const bulb = clamp(p.bulb, 0, 1);
    if (pal.bunny) drawBunnyHeart({ M: G.props, solid }, add(antTip, [0, 5.4, 0]), 1.08 + .1 * bulb + p.beat * .05, Math.sin(S.t * 1.7) * .08 - (antTip[0] - antBase[0]) * .012);
    else {
      solid(U, chain(Mt(...antTip), Ms(7, 7, 7)), [lerp(.62, 1, bulb), lerp(.48, .84, bulb), lerp(.28, .52, bulb)], { gloss: 1, tight: 60, glow: [.62 * bulb, .38 * bulb, .10 * bulb] });
      solid(U, chain(Mt(...add(antTip, [0, -6.3, 0])), Ms(3, 1.8, 3)), [.52, .40, .24], { gloss: .6, tight: 20, metal: .6 });
    }

    if (p.mon > .03 && !pal.bunny) for (const [key, side] of [['hornL', -1], ['hornR', 1]]) {
      const b = xf(body, [side * 17, 38, 18]), m = xf(body, [side * (17 + 9 * p.mon), 38 + 16 * p.mon, 26]), e = xf(body, [side * (17 + 8 * p.mon), 38 + 30 * p.mon, 26]);
      tubeUp(key, b, m, e, { front, seed: 0, w: (t) => 6.4 * p.mon * (1 - t) + .25, fur: () => 0 });
      solid(G.tube[key], IDENT, rgb(pal.claw), { gloss: .5, tight: 30 });
    }
    if (p.mic > .03) {
      const a = (p.micTilt * Math.PI) / 180, k = p.mic, [hx, hy] = p.armR, push = arms[1].push, head = add(onScreen(hx + Math.sin(a) * 19 * k, hy - Math.cos(a) * 19 * k, 40), push), foot = add(onScreen(hx - Math.sin(a) * 17 * k, hy + Math.cos(a) * 17 * k, 36), push);
      tubeUp('mic', foot, mul(add(foot, head), .5), head, { front, seed: 0, w: (t) => lerp(2.8, 4.2, t) * k, fur: () => 0 });
      solid(G.tube.mic, IDENT, [.30, .24, .17], { gloss: .8, tight: 30, metal: .5 });
      solid(U, chain(Mt(...head), Ms(9 * k, 10 * k, 9 * k)), [.90, .76, .50], { gloss: 1, tight: 30, metal: .75, grille: 1 });
      solid(U, chain(Mt(...add(head, [0, -8.6 * k, 0])), Ms(6 * k, 2.2 * k, 6 * k)), [.42, .32, .18], { gloss: .8, tight: 30, metal: .6 });
    }
    for (const c of chicks) {
      solid(U, chain(c.m, Mt(0, -.4, 5.8), Ms(2.1, 1.3, 2.4)), [.98, .52, .10], { gloss: .5, tight: 20 });
      for (const s of [-1, 1]) solid(U, chain(c.m, Mt(s * 2.3, 1.7, 4.9), Ms(1.1, 1.3, 1)), [.08, .05, .04], { gloss: 1, tight: 60 });
    }

    // eyes
    {
      const pr = G.prog.eye; gl.useProgram(pr.p); gl.uniform4fv(pr.u('uCam'), cam); gl.uniform1i(pr.u('uNoise'), 0);
      gl.uniform2f(pr.u('uLook'), clamp(p.look[0] * 1.15 * (p.write ? .3 : 1), -1, 1), clamp(-p.look[1] * 1.15, -1, 1));      // the head already faces the writing, so the pupils stay near the middle
      gl.uniform4f(pr.u('uLid'), p.cover, (p.lidTilt * Math.PI) / 180, p.low, p.pup);
      gl.uniform3fv(pr.u('uLidCol'), rgb(pal.base).map((v, i) => lerp(v, rgb(pal.cream)[i], .38)));
      gl.uniform3fv(pr.u('uDeep'), rgb(pal.deep)); gl.uniform3fv(pr.u('uIris'), rgb(pal.iris));
      gl.uniform1f(pr.u('uDizzy'), p.dizzy ? 1 : 0); gl.uniform1f(pr.u('uTime'), S.t); gl.uniform1f(pr.u('uMonster'), p.mon);
      gl.uniform1f(pr.u('uJoy'), S.joy);
      gl.uniform1f(pr.u('uSpark'), p.mood === 'excited' || p.mood === 'hyped' || p.petting ? .6 + .4 * Math.sin(S.t * 7) : 0);
      const wide = 1 + p.wide * .14;
      for (const e of eyeSpots) {
        setModel(pr, mm(body, basis(mul(e.r, 11.3 * wide), mul(e.u, 13.8 * wide), mul(e.f, 7.4), e.p)));
        gl.uniform1f(pr.u('uSide'), e.side < 0 ? 1 : -1);
        gl.bindVertexArray(U.vao); gl.drawElements(gl.TRIANGLES, U.count, gl.UNSIGNED_SHORT, 0);
      }
    }

    // the coat: shells of hair, the farthest part first
    gl.depthMask(false);
    furSetup();
    /* ── held props: real little meshes (see mascot-props.js), in the same walnut/brass world as the deck ──
       Drawn in two passes around the coat: back (the headphone band) goes behind the fur, front (the object itself) in front,
       with depth, so a prop overlaps the body and the paws the way a real thing would. Held props sit outside the body
       silhouette, trail a touch behind movement and bounce on the beat, so they read as carried things. */
    const drawNew = (layer) => { if (!pc) return; gl.depthMask(true); try { drawNewProp(pk, layer, pc); } catch (e) { if (!S.propWarn) { S.propWarn = 1; console.warn('static: prop failed', pk, e); } } gl.depthMask(false); };
    const gear = (layer) => { if (!pal.bunny) return; gl.depthMask(true); try { drawBunnyGear(layer, { M: G.props, solid, B: body, k: 1 }); } catch (e) { if (!S.gearWarn) { S.gearWarn = 1; console.warn('static: gear failed', e); } } gl.depthMask(false); };
    drawNew('back'); gear('back'); furSetup();
    for (const f of furList.slice().sort((a, b) => a.z - b.z)) fur(f.m, f.part, f.model, f.part === 6 ? 8 : layers, f.palm || 0);
    drawNew('front'); gear('front');
    {
      const pr = G.prog.strand; gl.useProgram(pr.p); gl.uniform4fv(pr.u('uCam'), cam); setModel(pr, body); palette(pr); gl.uniform1i(pr.u('uNoise'), 0);
      gl.uniform1f(pr.u('uPuff'), uPuff); gl.uniform1f(pr.u('uTime'), S.t); gl.uniform1f(pr.u('uBreeze'), uBreeze); gl.uniform1f(pr.u('uTint'), uTint);
      gl.uniform3fv(pr.u('uDrift'), uDrift); gl.uniform4fv(pr.u('uTouch'), uTouch); gl.uniform2fv(pr.u('uStroke'), uStroke);
      gl.bindVertexArray(G.strands.vao); gl.drawArrays(gl.LINES, 0, G.strands.count);
    }

    // light: the bulb's halo, and static crackling off the coat when it is worked up
    gl.blendFunc(gl.ONE, gl.ONE);
    const halo = Math.max(p.halo, bulb * .42);
    if (halo > .02) sprite(add(antTip, [0, pal.bunny ? 5 : 0, 8]), 22 + 8 * p.halo, 22 + 8 * p.halo, pal.bunny ? [1, .55, .72, halo * .6] : [1, .74, .34, halo * .55], 1);
    const charge = reduce ? 0 : (p.petting ? .7 : 0) + p.mon + (p.mood === 'scared' || p.mood === 'surprised' ? .5 : 0) + (p.held ? .35 : 0);
    if (charge > 0 && Math.random() < dt * 14 * charge) {
      const d = norm([R(-1, 1), R(-.6, 1), R(-.2, 1)]);
      S.sparks.push({ p: mul(d, rayOut([0, 0, 0], d) + R(6, 11)), life: R(.12, .3), size: R(4, 8), rot: R(0, 1.5) });
    }
    S.sparks = S.sparks.filter((s) => (s.life -= dt) > 0);
    for (const s of S.sparks) sprite(xf(body, s.p), s.size, s.size, [.75, .85, 1, Math.min(1, s.life * 8)], 2, s.rot);
    gl.depthMask(true); gl.bindVertexArray(null);
  }

  return {
    draw,
    /* geometry of the last frame for the pose lab: the limbs' skin points, the body frame, what was worn */
    debug() {
      if (!S.dbg || !G) return null;
      const n = (RINGS + 1) * SIDES, tubes = {};
      for (const k of ['armL', 'armR', 'earL', 'earR']) { const d = G.tube[k].data, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(d.subarray(i * STRIDE, i * STRIDE + 3), i * 3); tubes[k] = a; }
      return { ...S.dbg, tubes, rings: RINGS, sides: SIDES, bunny: !!pal.bunny };
    },
    setCoat(name) { pal = COATS[name] || pal; },
    destroy() {
      window.removeEventListener('pointermove', onPointer); window.removeEventListener('pointerdown', onPointer);
      canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onBack);
      gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.remove(); host.classList.remove('p3d'); G = null;
    },
  };
}
