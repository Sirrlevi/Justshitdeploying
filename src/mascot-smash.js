/* ── smash ── when Static loses it, he can take the speech card he just shouted and wreck it.
   He grabs it by the tail and slams it, hurls it, punches it, kicks it, chops it, stomps it… every move is a short piece of choreography
   on a loose copy of the card. His hands and feet are sent to exact screen points every frame, so they really hold and really hit it. */

const D2R = Math.PI / 180, TAU = Math.PI * 2;
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, R = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const wrap = (a) => { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; };
const ez = { lin: (p) => p, in: (p) => p * p, out: (p) => 1 - (1 - p) * (1 - p), io: (p) => p * p * (3 - 2 * p), in3: (p) => p * p * p };
const lerpPt = (a, b, e) => ({ x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) });

export const MOVES = ['slam', 'hammer', 'punch', 'kick', 'fly', 'chop', 'flurry', 'stomp'];

export function createSmash(h) {
  const { M } = h;
  let P = null, c = null, shk = null, stage = null;          // P: the loose card, c: the frame of reference of the move that is running
  const tw = new Set(), bits = new Set();

  /* ── small tools ── */
  const tween = (ms, g, fn, e = ez.io) => new Promise((res, rej) => { tw.add({ t0: performance.now(), ms: Math.max(16, ms), fn, e, g, res, rej }); fn(e(0), 0); });
  const rel = (dx, dy) => ({ x: M.x + c.F * dx, y: M.y + dy });             // a point beside him: dx counts forward, dy counts down
  const fwd = (a) => (c.F > 0 ? a : 180 - a);                                // an angle measured from "straight ahead" (positive = down), as a screen angle
  const toPage = (p, lx, ly) => { const a = p.r * D2R, co = Math.cos(a), si = Math.sin(a), dx = (lx - p.qx) * p.sx, dy = (ly - p.qy) * p.sy; return [p.x + dx * co - dy * si, p.y + dx * si + dy * co]; };
  const toLocal = (p, x, y) => { const a = p.r * D2R, co = Math.cos(a), si = Math.sin(a), dx = x - p.x, dy = y - p.y; return [p.qx + (dx * co + dy * si) / p.sx, p.qy + (-dx * si + dy * co) / p.sy]; };
  const corners = (p) => [[p.m, p.m], [p.m + p.w, p.m], [p.m + p.w, p.m + p.h], [p.m, p.m + p.h]].map(([x, y]) => toPage(p, x, y));
  const center = (p) => { const q = toPage(p, p.m + p.w / 2, p.m + p.h / 2); return { x: q[0], y: q[1] }; };
  const pivot = (p, qx, qy) => { const [x, y] = toPage(p, qx, qy); p.x = x; p.y = y; p.qx = qx; p.qy = qy; };      // spin it around another point without moving it
  const tf = (p) => `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.r.toFixed(2)}deg) scale(${p.sx.toFixed(3)},${p.sy.toFixed(3)}) translate(${(-p.qx).toFixed(1)}px,${(-p.qy).toFixed(1)}px)`;
  const put = (p) => { p.el.style.transform = tf(p); };
  const handleQ = () => [c.F > 0 ? P.m : P.m + P.w, P.m + P.h / 2];       // he holds the card by the end that points back at him, so it sticks out in front of him
  const lowest = (p) => corners(p).reduce((b, q) => (q[1] > b[1] ? q : b));
  const mid = () => pivot(P, P.m + P.w / 2, P.m + P.h / 2);                // from now on it turns around its own middle

  /* ── effects ── */
  const ku = () => cl(h.size() / 90, .78, 1.15);
  const burstPts = (n, r0, r1) => { let s = ''; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU + R(-.05, .05), r = i % 2 ? r0 * R(.8, 1.05) : r1 * R(.9, 1.12); s += `${(Math.cos(a) * r * 1.35).toFixed(1)},${(Math.sin(a) * r * .9).toFixed(1)} `; } return s; };
  const pow = (x, y, word, k = 1, rot) => {
    if (h.reduce) return; const e = document.createElement('div'); e.className = 'mpow'; e.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--r:${(rot ?? R(-13, 13)).toFixed(1)}deg;--s:${(k * ku()).toFixed(2)}`;
    e.innerHTML = `<svg viewBox="-70 -46 140 92" aria-hidden="true"><polygon points="${burstPts(9, 34, 46)}"/></svg>${word ? `<b>${word}</b>` : ''}`;
    document.body.append(e); e.onanimationend = () => e.remove();
  };
  const flash = (x, y, r = 70) => { if (h.reduce) return; const e = document.createElement('div'); e.className = 'mflash'; e.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--r:${r}px`; document.body.append(e); e.onanimationend = () => e.remove(); };
  const crack = (x, y, len = 90) => {
    if (h.reduce) return; const e = document.createElement('div'); e.className = 'mcrack'; e.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px`;
    let d = ''; const n = 5 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) { const a = -Math.PI * (.08 + .84 * (i / (n - 1))) + R(-.12, .12), L = len * R(.45, 1) * (1 - Math.abs(i / (n - 1) - .5) * .5); let q = ''; for (let k = 1; k <= 4; k++) q += `L${(Math.cos(a) * L * k / 4 + R(-4, 4)).toFixed(1)} ${(Math.sin(a) * L * k / 4 * .55 + R(-3, 3)).toFixed(1)}`; d += `M0 0${q}`; }
    e.innerHTML = `<svg viewBox="-110 -70 220 90" aria-hidden="true"><path d="${d}"/></svg>`; document.body.append(e); e.onanimationend = () => e.remove();
  };
  const shake = (amp, ms = 240) => { if (h.reduce) return; stage = stage || document.querySelector('.stage'); if (stage) shk = { amp: amp * ku(), ms, t0: performance.now() }; };
  const dustAt = (x, y, n = 3, spread = 30) => { for (let i = 0; i < n; i++) h.dust({ x: x + R(-spread, spread), y: y - R(0, 4) }); };
  const hit = (x, y, word, o = {}) => {                  // one proper impact: flash, sticker, dust, jolt (and cracks in the floor)
    flash(x, y, o.r || 64); pow(x, y - (o.up ?? 26), word, o.k || 1); if (o.dust !== false) dustAt(x, o.floorY ?? y, o.dn || 3, o.sp || 30); shake(o.shake ?? 4, o.ms || 220); if (o.crack) crack(x, o.floorY ?? y, o.crack);
  };

  /* ── the card ── */
  const make = (t) => ({ el: t.el, w: t.w, h: t.h, m: t.m, qx: t.ox, qy: t.oy, x: t.x, y: t.y, r: 0, sx: 1, sy: 1, vx: 0, vy: 0, vr: 0, free: null });
  const hold = (gx, gy, a, s) => { const [qx, qy] = handleQ(); P.qx = qx; P.qy = qy; P.x = gx; P.y = gy; P.r = c.F > 0 ? a : a - 180; P.sx = P.sy = s; };       // by the handle: handle at (gx,gy), the card pointing along screen angle a
  const grip = () => { const a = (c.F > 0 ? P.r : P.r + 180) * D2R, o = 15 * P.sx; h.handsTo({ x: P.x, y: P.y }, { x: P.x + Math.cos(a) * o, y: P.y + Math.sin(a) * o }, true); };
  const kf = (dx, dy, a, s) => ({ dx, dy, a, s });
  const pose = (A, B, e) => { const p = rel(lerp(A.dx, B.dx, e), lerp(A.dy, B.dy, e)); hold(p.x, p.y, fwd(A.a + wrap(B.a - A.a) * e), lerp(A.s, B.s, e)); };    // a held pose, part of the way between two key poses
  const fly = (g, o = {}) => { mid(); return new Promise((res, rej) => { P.free = { g, res, rej, limit: o.limit ?? 2, t0: performance.now(), maxMs: o.maxMs ?? 2800, hits: 0, lock: performance.now() + (o.lock ?? 120) }; }); };
  const launch = (vx, vy, vr) => { mid(); P.vx = vx; P.vy = vy; P.vr = vr; };
  const drop = () => { if (!P) return; const p = P; P = null; p.el.style.transition = 'opacity .18s'; p.el.style.opacity = '0'; setTimeout(() => p.el.remove(), 220); };
  const quiet = (p) => { p.catch(() => {}); return p; };                  // a promise that may be cut short by a calm-down is never left unhandled

  const putBit = (b) => { b.el.style.transform = tf(b); };
  /* the card breaks into pieces that fly away from the point of impact (or into two halves, for the chop) */
  const shatter = (ix, iy, power = 1, halves) => {
    if (!P) return; const p = P, [lx, ly] = toLocal(p, ix, iy), pad = 16, L = p.m - pad, T = p.m - pad, Rr = p.m + p.w + pad, B = p.m + p.h + pad;
    const ip = [cl(lx, p.m + p.w * .12, p.m + p.w * .88), cl(ly, p.m + p.h * .2, p.m + p.h * .8)], polys = [], made = [];
    if (halves) {
      const cx = ip[0], zig = [], n = 6; for (let i = 0; i <= n; i++) zig.push([cx + (i % 2 ? R(5, 12) : R(-12, -5)) * (i === 0 || i === n ? .2 : 1), T + ((B - T) * i) / n]);
      polys.push([[L, T], ...zig, [L, B]], [...zig, [Rr, B], [Rr, T]]);
    } else {
      const pts = [[L, T], [Rr, T], [Rr, B], [L, B]], n = 8 + ((Math.random() * 3) | 0), wd = Rr - L, ht = B - T, per = 2 * (wd + ht);
      for (let i = 0; i < n; i++) { let s = ((i + R(.15, .85)) / n) * per, q; if (s < wd) q = [L + s, T]; else if ((s -= wd) < ht) q = [Rr, T + s]; else if ((s -= ht) < wd) q = [Rr - s, B]; else q = [L, B - (s - wd)]; pts.push(q); }
      pts.sort((a, b) => Math.atan2(a[1] - ip[1], a[0] - ip[0]) - Math.atan2(b[1] - ip[1], b[0] - ip[0]));
      for (let i = 0; i < pts.length; i++) polys.push([ip, pts[i], pts[(i + 1) % pts.length]]);
    }
    for (const poly of polys) {
      const el = p.el.cloneNode(true); el.classList.add('shard'); el.style.cssText = `width:${p.w + 2 * p.m}px;height:${p.h + 2 * p.m}px;clip-path:polygon(${poly.map((q) => `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`).join(',')})`; document.body.append(el);
      const C = [poly.reduce((s, q) => s + q[0], 0) / poly.length, poly.reduce((s, q) => s + q[1], 0) / poly.length], [x, y] = toPage(p, C[0], C[1]), dx = x - ix, dy = y - iy, d = Math.hypot(dx, dy) || 1, sp = R(240, 720) * power;
      const b = { el, qx: C[0], qy: C[1], x, y, r: p.r, sx: p.sx, sy: p.sy, vx: (dx / d) * sp + p.vx * .35, vy: (dy / d) * sp + p.vy * .35 - R(120, 380) * power, vr: R(-560, 560), age: 0, life: R(1.15, 1.7) };
      putBit(b); bits.add(b); made.push(b);
    }
    if (halves) { made.sort((a, b) => a.x - b.x); const [a, b] = made; a.vr = -R(260, 420); b.vr = R(260, 420); a.vx = -R(110, 240); b.vx = R(110, 240); a.vy = b.vy = -R(140, 280); a.life = b.life = 1.5; }
    p.el.remove(); P = null;
  };

  /* ── per frame: the tweens, the loose card, the pieces, the jolt ── */
  const integrate = (p, dt, now) => {
    const f = p.free, n = Math.max(1, Math.ceil(dt / .008)), s = dt / n, floor = innerHeight - 6;
    for (let i = 0; i < n; i++) {
      p.vy += 1900 * s; p.x += p.vx * s; p.y += p.vy * s; p.r += p.vr * s;
      const cs = corners(p), xs = cs.map((q) => q[0]), ys = cs.map((q) => q[1]), minX = Math.min(...xs), maxX = Math.max(...xs), maxY = Math.max(...ys), minY = Math.min(...ys), edge = (k, sg) => cs.reduce((b, q) => (q[k] * sg > b[k] * sg ? q : b));
      let kind = '', at = null;
      if (maxY > floor && p.vy > 0) { p.y -= maxY - floor; at = edge(1, 1); kind = 'floor'; p.vy = -p.vy * .5; p.vx *= .8; p.vr = p.vr * .6 + p.vx * .25; }
      else if (minX < 4 && p.vx < 0) { p.x += 4 - minX; at = edge(0, -1); kind = 'wall'; p.vx = -p.vx * .55; p.vr += R(-260, 260); }
      else if (maxX > innerWidth - 4 && p.vx > 0) { p.x -= maxX - (innerWidth - 4); at = edge(0, 1); kind = 'wall'; p.vx = -p.vx * .55; p.vr += R(-260, 260); }
      else if (minY < 6 && p.vy < 0) { p.y += 6 - minY; at = edge(1, -1); kind = 'ceil'; p.vy = -p.vy * .45; p.vr += R(-200, 200); }
      if (kind && now > f.lock) {
        f.hits++; f.lock = now + 90;
        if (f.hits >= f.limit) { hit(at[0], at[1], kind === 'floor' ? pick(['SMASH!', 'CRASH!', 'SPLAT!']) : pick(['CRACK!', 'BAM!']), { k: 1.15, shake: 6, crack: kind === 'floor' ? 70 : 0, floorY: at[1], dn: 4, up: 34, r: 78 }); shatter(at[0], at[1], 1.15); f.res(); return; }
        hit(at[0], at[1], pick(['bonk', 'thud', 'whump']), { k: .62, shake: 2.2, dust: kind === 'floor', floorY: at[1], dn: 2, r: 40, up: 20 });
      }
    }
  };
  const step = (dt) => {
    if (!tw.size && !bits.size && !P && !shk) return; const now = performance.now();
    for (const t of [...tw]) {
      if (t.g !== h.gen()) { tw.delete(t); t.rej('x'); continue; }
      const p = cl((now - t.t0) / t.ms, 0, 1); t.fn(t.e(p), p); if (p >= 1) { tw.delete(t); t.res(); }
    }
    if (P && P.free) {
      const f = P.free;
      if (f.g !== h.gen()) { P.free = null; f.rej('x'); }
      else { integrate(P, Math.min(dt, .05), now); if (P && P.free && now - f.t0 > f.maxMs) { const q = center(P); hit(q.x, q.y, 'CRASH!', { k: 1.1, shake: 5, floorY: q.y, up: 30 }); shatter(q.x, q.y, 1); f.res(); } }
    }
    if (P) { put(P); const q = center(P); M.tgt = { x: q.x, y: q.y }; M.ot = Math.max(M.ot, .85); M.wt = .6; }      // his eyes stay on it, and he is yelling
    for (const b of bits) {
      b.age += dt; if (b.age >= b.life) { b.el.remove(); bits.delete(b); continue; }
      b.vy += 1900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
      if (b.y > innerHeight - 8 && b.vy > 0) { b.y = innerHeight - 8; b.vy *= -.35; b.vx *= .7; b.vr *= .6; }
      b.el.style.opacity = b.age > b.life - .3 ? Math.max(0, (b.life - b.age) / .3).toFixed(2) : ''; putBit(b);
    }
    if (shk) { const p = (now - shk.t0) / shk.ms; if (p >= 1) { stage.style.translate = ''; shk = null; } else { const k = (1 - p) * shk.amp; stage.style.translate = `${((Math.random() * 2 - 1) * k).toFixed(1)}px ${((Math.random() * 2 - 1) * k).toFixed(1)}px`; } }
  };
  const clear = () => { for (const t of [...tw]) { tw.delete(t); t.rej('x'); } drop(); if (shk && stage) { stage.style.translate = ''; shk = null; } c = null; };

  /* ── the grab: both hands fly to the tail, then he yanks the card to wherever the move wants it ── */
  async function grab(g, to) {
    const tip = { x: P.x, y: P.y };
    await tween(150, g, () => { h.handsTo({ x: tip.x - 5, y: tip.y }, { x: tip.x + 5, y: tip.y }, true); P.x = tip.x + R(-.6, .6); P.y = tip.y + R(-.6, .6); }, ez.out);       // it trembles in his fists
    P.x = tip.x; P.y = tip.y; const [qx, qy] = handleQ(); pivot(P, qx, qy);
    const A = { x: P.x, y: P.y, r: P.r, s: P.sx };
    await tween(230, g, (e) => {
      const b = to(), p = rel(b.dx, b.dy); P.x = lerp(A.x, p.x, e); P.y = lerp(A.y, p.y, e); P.r = A.r + wrap((c.F > 0 ? fwd(b.a) : fwd(b.a) - 180) - A.r) * e; P.sx = P.sy = lerp(A.s, b.s, e);
      P.sy *= 1 + .12 * Math.sin(e * Math.PI); P.sx *= 1 - .08 * Math.sin(e * Math.PI); grip();
    }, ez.out);
    const b = to(); hold(rel(b.dx, b.dy).x, rel(b.dx, b.dy).y, fwd(b.a), b.s); grip();
  }
  const lean = (deg) => { M.pose = c.F * deg; };       // positive = leaning forward
  const legs = (foot, p) => h.feetTo(foot === 'l' ? p : null, foot === 'r' ? p : null);

  /* ── the moves ── */
  const MOVE = {
    /* hoists it over his head and slams it into the floor, two or three times, until it breaks */
    async slam(g) {
      const { W, H, s } = c, n = Math.random() < .35 ? 3 : 2, UP = kf(W * .1, -H * 1.0, -112, s), DOWN = kf(W + 12, -H * .34, 6, s);
      await grab(g, () => UP); lean(-8);
      for (let i = 0; i < n; i++) {
        if (i) await tween(250, g, (e) => { pose(DOWN, UP, e); lean(lerp(14, -8, e)); grip(); }, ez.out);
        await h.wait(R(110, 220), g);
        await tween(R(150, 190), g, (e) => { pose(UP, DOWN, e); lean(lerp(-8, 16, e)); const lo = lowest(P)[1] - c.floor; if (lo > 0) P.y -= lo; grip(); }, ez.in3);
        const [ix, iy] = lowest(P); M.sq = 1;
        hit(ix, iy, pick(['WHAM!', 'SLAM!', 'BAM!']), { crack: 96, floorY: c.floor, dn: 4, sp: 44, shake: 4 + i * 2, k: 1 + i * .15 });
        if (i === n - 1) { await h.wait(70, g); shatter(ix, iy, 1.15); break; }
        await tween(120, g, (e) => { const k = Math.sin(e * Math.PI); P.sy = s * (1 - .3 * k); P.sx = s * (1 + .12 * k); grip(); }, ez.lin);
      }
      h.arms([-35, 26], [-35, 26]); await h.wait(260, g);
    },

    /* spins round and round with it held out, faster and faster, and lets go: it flies across the room */
    async hammer(g) {
      const { F, W, H, s } = c, N = R(1.4, 1.9), T = R(1100, 1300), a1 = F > 0 ? -104 : -76, a0 = a1 - F * 360 * N, G = kf(W * .15, -H * .56, 0, s);
      await grab(g, () => G); let ang = a0;
      await tween(T, g, (e, p) => {
        ang = a0 + F * 360 * N * p ** 2.1; const q = rel(G.dx, G.dy); hold(q.x, q.y, ang, s); lean(Math.sin(p * 40) * 5 + 8 * p); grip();
        if (p > .15 && Math.random() < .35) h.dust({ x: M.x + R(-22, 22), y: M.y - 2 });
      }, ez.lin);
      const cen = center(P), dEnd = (360 * N * 2.1) / (T / 1000), r = Math.hypot(cen.x - P.x, cen.y - P.y), v = dEnd * D2R * r * .6;
      launch(Math.cos((ang + F * 90) * D2R) * v + F * 180, Math.sin((ang + F * 90) * D2R) * v - 150, F * dEnd * .5); h.arms([-120, 26], [-120, 26]); lean(14); M.sq = .6;
      await fly(g, { limit: 2 }); lean(0);
    },

    /* holds it out in front like a pad, winds up and punches it across the room */
    async punch(g) {
      const { F, W, H, s } = c, G = kf(W * 1.05, -H * .58, -4, s);
      await grab(g, () => G);
      const pad = () => center(P), back = () => rel(-W * .7, -H * .62), chest = () => rel(W * .3, -H * .5), holder = () => ({ x: P.x, y: P.y });       // the rear hand holds it, the front hand punches
      await tween(300, g, (e) => { h.handsTo(holder(), lerpPt(chest(), back(), e), false); lean(-14 * e); }, ez.out);
      await h.wait(110, g);
      await tween(95, g, (e) => { const t = pad(); h.handsTo(holder(), lerpPt(back(), { x: t.x - F * 4, y: t.y }, e), false); lean(-14 + 34 * e); }, ez.in);
      const q = pad(); M.sq = .7; hit(q.x, q.y, pick(['POW!', 'BIFF!', 'WHAP!']), { r: 70, dust: false, shake: 5, k: 1.05 });
      await tween(80, g, (e) => { const k = Math.sin(e * Math.PI); P.sx = s * (1 - .2 * k); P.sy = s * (1 + .12 * k); }, ez.lin);
      launch(F * R(1250, 1500), R(-260, -120), F * R(520, 840)); h.arms([-20, 30], [-60, 26]);
      await fly(g, { limit: 2 }); lean(0);
    },

    /* throws it down in front of him, runs up and kicks it like a football */
    async kick(g) {
      const { F, W, H, s, Lc } = c, G = kf(W * .3, -H * .45, 20, s), foot = F > 0 ? 'r' : 'l', D = cl(c.room - Lc * .5 - 40, W + Lc * .5 + 60, W + Lc * .5 + 110);
      await grab(g, () => G);
      const land = { x: M.x + F * D, y: c.floor - (P.h * s) / 2 + 2 }; mid(); const A = { x: P.x, y: P.y, r: wrap(P.r) }; h.arms([-70, 28], [-70, 28]);
      await tween(300, g, (e, p) => { P.x = lerp(A.x, land.x, e); P.y = lerp(A.y, land.y, e) - Math.sin(p * Math.PI) * 60; P.r = A.r * (1 - e); }, ez.out);
      P.x = land.x; P.y = land.y; P.r = 0; M.sq = .5; dustAt(land.x, c.floor, 3, 30);
      await tween(140, g, (e) => { P.sy = s * (1 - .18 * Math.sin(e * Math.PI)); }, ez.lin); P.sy = s;
      // run-up: two quick hops, then he stands a leg's length from the near edge
      const edge = land.x - F * (Lc * .5), spot = { x: edge - F * (W + 16), y: c.floor };
      M.face = F; await h.hop(lerp(M.x, spot.x, .5), c.floor, g, 330, 22); M.face = F; await h.hop(spot.x, spot.y, g, 330, 18); M.face = F; await h.wait(60, g);
      // wind up, swing, hit
      const rest = h.footRest(foot), back = () => rel(-26, -20), hitPt = () => ({ x: edge + F * 4, y: c.floor - 18 }), follow = () => rel(Math.abs(edge - M.x) + 34, -H * .5);
      h.arms([-50, 30], [-20, 34]);
      await tween(190, g, (e) => { legs(foot, lerpPt(rest, back(), e)); lean(-12 * e); }, ez.out);
      await tween(105, g, (e) => { legs(foot, lerpPt(back(), hitPt(), e)); lean(-12 + 24 * e); }, ez.in);
      const hp = hitPt(); hit(hp.x + F * 6, hp.y - 6, pick(['THWACK!', 'WHAP!', 'BOOT!']), { r: 66, dust: false, shake: 4, k: 1.05, up: 34 });
      launch(F * R(1000, 1200), R(-1100, -900), F * R(560, 880)); const fl = quiet(fly(g, { limit: 2, lock: 260 }));
      await tween(190, g, (e) => { legs(foot, lerpPt(hitPt(), follow(), e)); lean(12 + 6 * e); }, ez.out);
      await tween(200, g, (e) => { legs(foot, lerpPt(follow(), rest, e)); lean(18 * (1 - e)); }, ez.io);
      h.feetTo(null, null); lean(0); await fl;
    },

    /* throws it up, leaps after it sideways and kicks it in mid-air */
    async fly(g) {
      const { F, W, H, s } = c, foot = F > 0 ? 'r' : 'l', other = F > 0 ? 'l' : 'r', G = kf(W * .2, -H * .6, -30, s), x0 = M.x, y0 = M.y;
      await grab(g, () => G); mid(); const A = { x: P.x, y: P.y, r: wrap(P.r) };
      const D = cl(c.room - W - 70, 110, 200), HJ = H * 1.15, T = 700, K = { x: x0 + F * (D * .5 + 68), y: y0 - HJ - 22 * ku() };
      const hp = quiet(h.hop(x0 + F * D, y0, g, T, HJ)), t0 = performance.now(); h.arms([-95, 34], [-95, 34]);
      const tuck = () => { const q = h.hip(other); return { x: q.x - F * 4, y: q.y + 16 }; };
      const flight = tween(340, g, (e) => { P.x = lerp(A.x, K.x, e); P.y = lerp(A.y, K.y, e); P.r = A.r + F * 220 * e; }, ez.out);
      const tilt = tween(260, g, (e) => { M.pose = -F * 74 * e; }, ez.out);
      await h.wait(230, g);
      await tween(110, g, (e) => { h.feetTo(foot === 'l' ? lerpPt(tuckOf(foot), K, e) : tuck(), foot === 'r' ? lerpPt(tuckOf(foot), K, e) : tuck()); }, ez.in);
      function tuckOf(f) { const q = h.hip(f); return { x: q.x, y: q.y + 14 }; }
      await Promise.all([flight, tilt]);
      const q = center(P); hit(q.x, q.y, pick(['KA-POW!', 'WHAMMO!', 'KABOOM!']), { r: 92, dust: false, shake: 7, k: 1.35, up: 44 }); P.vx = F * 160; P.vy = -80; shatter(q.x, q.y, 1.45);
      await tween(160, g, (e) => { legs(foot, { x: K.x + F * 14, y: K.y + 6 }); h.feetTo(foot === 'l' ? { x: K.x + F * 14, y: K.y + 6 } : tuck(), foot === 'r' ? { x: K.x + F * 14, y: K.y + 6 } : tuck()); M.pose = -F * 74 * (1 - e * .3); }, ez.out);
      await tween(Math.max(60, T - (performance.now() - t0) - 30), g, (e) => { h.feetTo(null, null); M.pose = -F * 52 * (1 - e); }, ez.io);
      await hp; h.feetTo(null, null); M.pose = null; M.sq = 1; dustAt(M.x, M.y, 5, 40); shake(5, 200);
      await h.wait(250, g);
    },

    /* holds it flat in front of him, stands still for a moment… and chops it in half */
    async chop(g) {
      const { F, W, H, s } = c, G = kf(W * 1.05, -H * .5, -6, s);
      await grab(g, () => G);
      const cen = () => center(P), ready = () => { const q = cen(); return { x: q.x - F * 6, y: q.y - 84 * ku() }; }, holder = () => ({ x: P.x, y: P.y });       // the rear hand holds it, the front hand chops
      await tween(300, g, (e) => { h.handsTo(holder(), lerpPt(rel(W * .3, -H * .5), ready(), e), false); lean(-6 * e); }, ez.out);
      pow(M.x + F * 6, M.y - H * 1.12, 'HYAH!', .8, F * 6);
      await tween(520, g, (e, p) => { const r = ready(); h.handsTo(holder(), { x: r.x + Math.sin(p * 90) * 2, y: r.y + Math.cos(p * 70) * 1.5 }, false); }, ez.lin);     // it trembles with focus
      await tween(75, g, (e) => { h.handsTo(holder(), lerpPt(ready(), cen(), e), false); lean(-6 + 22 * e); }, ez.in);
      const q = cen(); hit(q.x, q.y, 'CRACK!', { r: 70, dust: false, shake: 5, k: 1.1 }); await h.wait(60, g);
      shatter(q.x, q.y, .75, true); h.arms([-20, 26], [-20, 24]); M.sq = .5;
      await h.wait(700, g); lean(0);
    },

    /* the card hangs in the air and gets a flurry of quick palm strikes, then a double thrust that sends it flying */
    async flurry(g) {
      const { F, W, H, s, Lc } = c, G = kf(W * .5, -H * .6, -10, s);
      await grab(g, () => G); mid(); P.r = wrap(P.r);
      const home = { x: M.x + F * (W + 10 + Lc * .5), y: M.y - H * .62 }, A = { x: P.x, y: P.y, r: P.r }; let nudge = 0, wob = 0;
      const place = () => { P.x = home.x + F * nudge; P.y = home.y; P.r = wob; }, idle = () => rel(W * .55, -H * .35);
      await tween(240, g, (e) => { P.x = lerp(A.x, home.x, e); P.y = lerp(A.y, home.y, e); P.r = A.r * (1 - e); h.handsTo(rel(W * .5, -H * .3), rel(W * .6, -H * .45), true); lean(-4 * e); }, ez.out);
      const n = 6 + ((Math.random() * 2) | 0);
      for (let i = 0; i < n; i++) {
        const left = i % 2 === 0, jy = R(-8, 8), near = () => ({ x: home.x - F * (Lc * .5 - 6) + F * nudge, y: home.y + jy }), hands = (a) => h.handsTo(left ? a : idle(), left ? idle() : a, false);
        await tween(62, g, (e) => { hands(lerpPt(idle(), near(), e)); lean(-4 + 8 * e); place(); }, ez.out);
        nudge = 11; wob = F * R(-3, 3); const q = near(); flash(q.x, q.y, 34); if (i % 2) pow(q.x + F * 10, q.y - 30, pick(['tk!', 'tak!', 'hah!', 'ha!']), .5);
        await tween(70, g, (e) => { nudge = 11 * (1 - e); wob *= .8; hands(lerpPt(near(), idle(), e)); place(); }, ez.out);
      }
      await tween(150, g, (e) => { h.handsTo(rel(W * .1, -H * .35), rel(W * .15, -H * .45), true); lean(-12 * e); place(); }, ez.out);      // the finisher: both palms
      await tween(80, g, (e) => { const q = { x: home.x - F * (Lc * .5 - 8), y: home.y }; h.handsTo(lerpPt(rel(W * .1, -H * .35), { x: q.x, y: q.y + 6 }, e), lerpPt(rel(W * .15, -H * .45), { x: q.x, y: q.y - 6 }, e), true); lean(-12 + 30 * e); place(); }, ez.in);
      const q = center(P); hit(q.x - F * Lc * .4, q.y, 'BOOM!', { r: 80, dust: false, shake: 5, k: 1.15 }); M.sq = .7;
      launch(F * R(1350, 1600), R(-200, -60), F * R(480, 760)); h.arms([-40, 24], [-70, 24]);
      await fly(g, { limit: 2 }); lean(0);
    },

    /* throws it down, jumps up and lands on it with both feet */
    async stomp(g) {
      const { F, W, H, s } = c, G = kf(W * .3, -H * .5, 30, s);
      await grab(g, () => G);
      const land = { x: M.x + F * (W + 52), y: c.floor - (P.h * s) / 2 + 2 }; mid(); const A = { x: P.x, y: P.y, r: wrap(P.r) }; h.arms([-110, 28], [-110, 28]);
      await tween(260, g, (e, p) => { P.x = lerp(A.x, land.x, e); P.y = lerp(A.y, land.y, ez.in(p)) - Math.sin(p * Math.PI) * 38; P.r = A.r * (1 - e); }, ez.lin);
      P.x = land.x; P.y = land.y; P.r = 0; dustAt(land.x, c.floor, 3, 24); h.arms([-50, 30], [-50, 30]); await h.wait(150, g);
      pivot(P, P.m + P.w / 2, P.m + P.h);                           // from here on it flattens against the floor
      await h.hop(land.x, c.floor, g, 520, H * 1.0); M.face = F;
      hit(land.x, c.floor - 4, pick(['STOMP!', 'SPLAT!']), { crack: 80, floorY: c.floor, dn: 5, sp: 40, shake: 6, k: 1.1, up: 70 });
      await tween(120, g, (e) => { P.sy = s * (1 - .86 * e); P.sx = s * (1 + .18 * e); }, ez.out);
      await h.wait(60, g); shatter(land.x, c.floor - 8, .8);
      await h.wait(300, g);
    },
  };

  /* which moves have room to work on this screen (kicking a card across the room needs a room) */
  const need = (name, W, Lc) => ({ kick: W + Lc + 120, fly: W + 250, stomp: W + Lc + 60, slam: W + Lc + 40 })[name] || 0;
  const cardLen = (wide, W) => wide * cl(Math.min(.8, (W * 2 * 2.6) / wide), .5, .8);
  function choose(avoid = []) {
    const W = h.dims().BW, H = h.dims().BH, room = Math.max(innerWidth - M.x, M.x), Lc = cardLen(h.cardW(), W), ok = MOVES.filter((m) => need(m, W, Lc) <= room && !avoid.includes(m) && !(m === 'fly' && M.y < H * 1.15 + 64));      // (a flying kick also needs headroom)
    return pick(ok.length ? ok : MOVES.filter((m) => !need(m, W, Lc) && !avoid.includes(m)).concat(['punch']));
  }

  /* ── run one: take the card he just said and wreck it ── */
  async function run(name, g) {
    const t = h.takeBubble(); if (!t) return false; if (!MOVE[name]) name = choose();
    const W = h.dims().BW, H = h.dims().BH, wide = t.w, room = (f) => (f > 0 ? innerWidth - M.x : M.x);
    let F = M.face || 1; if (room(-F) > room(F) + 40) F = -F;           // he turns to the side with more room
    const s = cl((room(F) - W - 60) / wide, .5, Math.min(.8, (W * 2 * 2.6) / wide));
    c = { g, F, W, H, s, Lc: wide * s, floor: M.y, room: room(F) }; P = make(t); M.face = F; M.sit = 0; h.exact(true);
    try { await MOVE[name](g); } finally { h.exact(false); h.feetTo(null, null); M.pose = null; M.tgt = null; drop(); c = null; }
    return true;
  }

  return { run, step, clear, choose, busy: () => !!P || tw.size > 0 || bits.size > 0 };
}
