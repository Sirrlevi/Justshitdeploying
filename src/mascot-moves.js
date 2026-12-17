/* Static's set-pieces and one-shot emotes, with the confetti, star and ring effects they use.
   (The looping dances: floss, dab, bhangra, naagin and sprinkler, sit next to the older ones in mascot.js.)
   Nothing here runs for prefers-reduced-motion. The host (mascot.js) hands in what the moves need: the mascot state, arm and foot
   poses, hops and a few effects; see the object passed to createMoves(). */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const R = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, e) => a + (b - a) * e, pick = (a) => a[(Math.random() * a.length) | 0];
const ez = { out: (p) => 1 - (1 - p) ** 3, in: (p) => p * p * p, io: (p) => (p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2), lin: (p) => p };
const COLORS = ['#e8c98f', '#f1e6cf', '#d9b47a', '#e29aa0', '#8fb8a8', '#c9a0dc'];
const PV = [50, 84];                                                       // the body turns about this point of its own drawing
const turned = (p, deg) => { const a = deg * D2R, x = p[0] - PV[0], y = p[1] - PV[1]; return [PV[0] + x * Math.cos(a) - y * Math.sin(a), PV[1] + x * Math.sin(a) + y * Math.cos(a)]; };
export const SHOWS = ['cartwheel', 'slide', 'hero'];
export const EMOTES = ['kiss', 'shrug', 'facepalm', 'mindblown', 'salute', 'victory'];

export function createMoves(h) {
  const M = h.M, tw = new Set(), bits = new Set(); let stage = null, shk = null, running = 0;
  const quiet = (p) => { p.catch(() => {}); return p; };
  const tween = (ms, g, fn, e = ez.io) => new Promise((res, rej) => { tw.add({ t0: performance.now(), ms, g, fn, e, res, rej }); });
  const ku = () => cl(h.size() / 90, .78, 1.15);
  const room = (f) => (f > 0 ? innerWidth - M.x : M.x);
  const facing = (need) => { let F = M.face || 1; if (room(F) < need && room(-F) > room(F)) F = -F; return F; };
  const travel = (F, want) => { for (const k of [1, .75, .5]) { const x = cl(M.x + F * want * k, h.dims().BW + 10, innerWidth - h.dims().BW - 10); if (!h.blocked(x, M.y)) return x - M.x; } return 0; };     // how far he can really go that way

  /* ── effects ── */
  const confetti = (x, y, n = 30, power = 1) => {
    if (h.reduce) return;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i'), a = R(-Math.PI * .92, -Math.PI * .08), v = R(260, 640) * power * ku();
      el.className = 'mconf'; el.style.cssText = `background:${pick(COLORS)};width:${R(5, 8).toFixed(1)}px;height:${R(8, 13).toFixed(1)}px`; document.body.append(el);
      bits.add({ el, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: R(0, 360), vr: R(-520, 520), age: 0, life: R(1.6, 2.3), ph: R(0, 6.3) });
    }
  };
  const stars = (x, y, n = 9, r = 80) => {
    if (h.reduce) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R(-.25, .25), d = r * R(.55, 1.1) * ku(), e = document.createElement('i'); e.className = 'mstar';
      e.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d).toFixed(0)}px;--s:${R(.7, 1.35).toFixed(2)};--r:${R(-90, 90).toFixed(0)}deg;background:${pick(COLORS.slice(0, 3))}`;
      document.body.append(e); e.onanimationend = () => e.remove();
    }
  };
  const wave = (x, y, r = 90, delay = 0) => {
    if (h.reduce) return; const e = document.createElement('i'); e.className = 'mwave'; e.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--r:${(r * ku()).toFixed(0)}px;animation-delay:${delay}ms`;
    document.body.append(e); e.onanimationend = () => e.remove();
  };
  const shake = (amp, ms = 240) => { if (h.reduce) return; stage = stage || document.querySelector('.stage'); if (stage) shk = { amp: amp * ku(), ms, t0: performance.now() }; };
  const dustAt = (x, y, n = 4, spread = 28) => { for (let i = 0; i < n; i++) h.dust({ x: x + R(-spread, spread), y: y - R(0, 4) }); };

  /* called every frame, just before the pose logic */
  const step = (dt) => {
    if (!tw.size && !bits.size && !shk) return; const now = performance.now();
    for (const t of [...tw]) {
      if (t.g !== h.gen()) { tw.delete(t); t.rej('x'); continue; }
      const p = cl((now - t.t0) / t.ms, 0, 1); t.fn(t.e(p), p); if (p >= 1) { tw.delete(t); t.res(); }
    }
    const d = Math.exp(-2.6 * Math.min(dt, .05));
    for (const b of bits) {      // paper: a burst, then it drifts down and flutters
      b.age += dt; if (b.age >= b.life) { b.el.remove(); bits.delete(b); continue; }
      b.vx *= d; b.vy = b.vy * d + 560 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; b.vr *= d;
      b.el.style.opacity = b.age > b.life - .35 ? Math.max(0, (b.life - b.age) / .35).toFixed(2) : '';
      b.el.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px) rotate(${b.r.toFixed(0)}deg) scaleX(${Math.cos(b.age * 9 + b.ph).toFixed(2)})`;
    }
    if (shk) { const p = (now - shk.t0) / shk.ms; if (p >= 1) { stage.style.translate = ''; shk = null; } else { const k = (1 - p) * shk.amp; stage.style.translate = `${((Math.random() * 2 - 1) * k).toFixed(1)}px ${((Math.random() * 2 - 1) * k).toFixed(1)}px`; } }
  };
  const reset = () => { h.exact(false); h.feetRoot(null, null); if (M.pose != null && Math.abs(M.pose) > 40) M.rot = 0; M.pose = null; M.tilt = 0; };
  const clear = () => { for (const t of [...tw]) { tw.delete(t); t.rej('x'); } if (shk && stage) { stage.style.translate = ''; shk = null; } reset(); };     // (confetti that is already falling is left to finish)

  /* ── set-pieces ── */
  const MOVE = {
    /* two turns over, hands and feet as the spokes of a wheel, across the floor */
    async cartwheel(g) {
      const W = h.dims().BW, H = h.dims().BH, F = facing(300), D = travel(F, R(170, 240)), T = R(1050, 1250), turns = Math.random() < .35 ? 1 : 2;
      M.face = F; M.sit = 0; h.exact(true); h.mood('excited', 3); h.arms([-62, 28], [-62, 28]); M.sq = .9; await h.wait(170, g);
      const hp = quiet(h.hop(M.x + D, M.y, g, T, H * .5)); h.arms([178, 44], [2, 44]);
      await tween(T, g, (e, p) => { const th = F * 360 * turns * e, sp = 30 + 8 * Math.sin(p * Math.PI); M.pose = th; h.feetRoot(turned([50 - sp, 122], th), turned([50 + sp, 122], th)); }, ez.io);
      M.pose = 0; M.rot = 0; h.feetRoot(null, null); await hp;
      M.sq = .8; dustAt(M.x, M.y, 5, 36); shake(3.5, 160); stars(M.x, M.y - H * .9, 8, 70); h.arms([-115, 32], [-65, 32]); h.mood('happy', 2); await h.wait(700, g);
    },

    /* a run-up jump, then a long slide on the knees with the head back and an air-guitar solo */
    async slide(g) {
      const W = h.dims().BW, H = h.dims().BH, F = facing(340); M.face = F; M.sit = 0; h.exact(true); h.mood('hyped', 3);
      h.arms([-150, 30], [28, 26]); const D1 = travel(F, 46); await h.hop(M.x + D1, M.y, g, 380, 40);
      const T = 800, D = travel(F, R(180, 250)), hp = quiet(h.hop(M.x + D, M.y, g, T, 3)); let dustT = 0, noteT = 0;
      await tween(T, g, (e, p) => {
        const now = performance.now(); M.pose = -F * 32 * ez.out(cl(p * 4, 0, 1)) * (1 - cl((p - .86) * 7, 0, 1));
        const front = [50 + F * (52 - 12 * p), 117], back = [50 - F * 12, 119]; h.feetRoot(F > 0 ? back : front, F > 0 ? front : back);
        h.arms([-150, 30], [28 + Math.sin(p * 60) * 36, 26]);
        if (p > .1 && p < .92 && now > dustT) { dustT = now + 70; h.dust({ x: M.x + F * 22, y: M.y - 2 }); }
        if (p > .15 && p < .85 && now > noteT) { noteT = now + 260; h.notes(); }
      }, ez.lin);
      await hp; h.feetRoot(null, null); h.arms([-128, 34], [-58, 34]); M.pose = null; M.sq = .6; stars(M.x, M.y - H * .9, 10, 80); await h.hop(M.x, M.y, g, 420, 70); await h.wait(300, g);
    },

    /* leaps high, comes down on one knee with a fist on the floor, and the room shakes */
    async hero(g) {
      const W = h.dims().BW, H = h.dims().BH, F = M.face || 1, floor = M.y; M.sit = 0; h.exact(true); h.mood('hyped', 3);
      h.arms([-122, 36], [-58, 36]); M.sq = .85; await h.wait(180, g);
      const T = 780, hp = quiet(h.hop(M.x, floor, g, T, cl(M.y - H * 1.25, H * .7, H * 2.1)));      // (never higher than the top of the page)
      await tween(T, g, (e, p) => {
        const k = ez.io(cl((p - .42) / .5, 0, 1));
        h.arms([lerp(-122, -150, k), lerp(36, 38, k)], [lerp(-58, 63, k), lerp(36, 49, k)]); M.pose = F * 20 * k;
        if (k > .05) h.feetRoot(F > 0 ? [lerp(35, 50 - 26, k), lerp(113, 114, k)] : [lerp(35, 50 + 14, k), lerp(113, 110, k)], F > 0 ? [lerp(65, 50 + 14, k), lerp(113, 110, k)] : [lerp(65, 50 + 26, k), lerp(113, 114, k)]);
      }, ez.lin);
      await hp; M.sq = 1; shake(7, 260); wave(M.x, floor - 2, 110); wave(M.x, floor - 2, 165, 90); dustAt(M.x, floor, 8, 46); stars(M.x + F * W * .5, floor - 8, 12, 90);
      await h.wait(800, g);
      h.feetRoot(null, null); h.arms([-35, 26], [-35, 26]); await tween(300, g, (e) => { M.pose = F * 20 * (1 - e); }, ez.out); M.pose = null; await h.wait(200, g);
    },

    /* ── one-shot emotes ── */
    async kiss(g) {
      h.mood('shy', 2.6); h.arms(null, [160, 31]); await h.wait(460, g);
      h.arms(null, [-30, 42]); M.tilt = -8 * (M.face || 1); M.sq = .75; for (let i = 0; i < 3; i++) { h.hearts(); await h.wait(220, g); } await h.wait(500, g);
    },
    async shrug(g) { h.mood('curious', 2.6); h.arms([152, 30], [28, 30]); M.sq = .8; M.tilt = 8; await h.wait(650, g); M.tilt = -8; await h.wait(650, g); },
    async facepalm(g) { h.mood('sad', 2.8); M.sq = .8; h.arms(null, [-146, 47]); M.tilt = 10; await h.wait(1500, g); },
    async mindblown(g) {
      const H = h.dims().BH; h.mood('surprised', 2); h.arms([-74, 36], [-106, 36]); M.sq = .8; await h.wait(650, g);
      h.arms([-150, 44], [-30, 44]); M.sq = .35; stars(M.x, M.y - H * 1.05, 12, 95); wave(M.x, M.y - H * .6, 80); shake(4, 220); await h.wait(950, g);
    },
    async salute(g) { h.mood('smug', 2.4); h.arms(null, [-122, 44]); M.tilt = -4; await h.wait(1250, g); },
    async victory(g) {
      const H = h.dims().BH; h.mood('excited', 2.6); h.arms([-115, 32], [-65, 32]); if (!h.reduce) M.sp = 1;
      const hp = quiet(h.hop(M.x, M.y, g, 520, 100)); await h.wait(300, g); confetti(M.x, M.y - H * 1.1, 34); stars(M.x, M.y - H * 1.1, 8, 80); await hp;
      await h.hop(M.x, M.y, g, 460, 70); await h.wait(300, g);
    },
  };

  async function run(name, g) {
    if (h.reduce || running || !MOVE[name]) return false;
    const H = h.dims().BH; if (name === 'hero' && M.y < H * 2.3) name = 'slide'; if (name === 'cartwheel' && M.y < H * 1.6) name = 'slide';      // not enough headroom up here: keep to the floor
    running++; try { await MOVE[name](g); } finally { running--; reset(); }
    return true;
  }
  return { run, step, clear, busy: () => running > 0 || tw.size > 0 || bits.size > 0 };
}
