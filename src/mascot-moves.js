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
export const EMOTES = ['kiss', 'shrug', 'facepalm', 'mindblown', 'salute', 'victory', 'hearthands', 'fingerguns', 'chefkiss', 'micdrop', 'namaste', 'flexpose'];
export const RAGES = ['stomp', 'pound', 'jabs', 'clutch', 'whirl', 'dirtkick', 'jumpkick', 'hopmad'];      // what he does with his body when he loses it (the card smashing lives in mascot-smash.js)
const EMBER = ['#ffb089', '#ff8a5c', '#ffd2a8'];

export function createMoves(h) {
  const M = h.M, tw = new Set(), bits = new Set(); let running = 0;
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
  const stars = (x, y, n = 9, r = 80, cols = COLORS.slice(0, 3)) => {
    if (h.reduce) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R(-.25, .25), d = r * R(.55, 1.1) * ku(), e = document.createElement('i'); e.className = 'mstar';
      e.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d).toFixed(0)}px;--s:${R(.7, 1.35).toFixed(2)};--r:${R(-90, 90).toFixed(0)}deg;background:${pick(cols)}`;
      document.body.append(e); e.onanimationend = () => e.remove();
    }
  };
  const shake = () => {};   // the page never shakes and no rings spread from a landing: impacts read through dust and squash alone
  const dustAt = (x, y, n = 4, spread = 28) => { for (let i = 0; i < n; i++) h.dust({ x: x + R(-spread, spread), y: y - R(0, 4) }); };

  /* called every frame, just before the pose logic */
  const step = (dt) => {
    if (!tw.size && !bits.size) return; const now = performance.now();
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
  };
  const reset = () => { h.prop && h.prop(null); h.exact(false); h.feetRoot(null, null); if (M.pose != null && Math.abs(M.pose) > 40) M.rot = 0; M.pose = null; M.tilt = 0; };
  const clear = () => { for (const t of [...tw]) { tw.delete(t); t.rej('x'); } reset(); };     // (confetti that is already falling is left to finish)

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
      const W = h.dims().BW, H = h.dims().BH, F = facing(340); M.face = F; M.sit = 0; h.exact(true); h.prop('guitar'); h.mood('hyped', 3);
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

    /* leaps high, comes down on one knee with a fist on the floor, and the dust rings out */
    async hero(g) {
      const W = h.dims().BW, H = h.dims().BH, F = M.face || 1, floor = M.y; M.sit = 0; h.exact(true); h.mood('hyped', 3);
      h.arms([-122, 36], [-58, 36]); M.sq = .85; await h.wait(180, g);
      const T = 780, hp = quiet(h.hop(M.x, floor, g, T, cl(M.y - H * 1.25, H * .7, H * 2.1)));      // (never higher than the top of the page)
      await tween(T, g, (e, p) => {
        const k = ez.io(cl((p - .42) / .5, 0, 1));
        h.arms([lerp(-122, -150, k), lerp(36, 38, k)], [lerp(-58, 63, k), lerp(36, 49, k)]); M.pose = F * 20 * k;
        if (k > .05) h.feetRoot(F > 0 ? [lerp(35, 50 - 26, k), lerp(113, 114, k)] : [lerp(35, 50 + 14, k), lerp(113, 110, k)], F > 0 ? [lerp(65, 50 + 14, k), lerp(113, 110, k)] : [lerp(65, 50 + 26, k), lerp(113, 114, k)]);
      }, ez.lin);
      await hp; M.sq = 1; shake(7, 260); dustAt(M.x, floor, 8, 46); stars(M.x + F * W * .5, floor - 8, 12, 90);
      await h.wait(800, g);
      h.feetRoot(null, null); h.arms([-35, 26], [-35, 26]); await tween(300, g, (e) => { M.pose = F * 20 * (1 - e); }, ez.out); M.pose = null; await h.wait(200, g);
    },

    /* ── anger ── */
    /* stamping from foot to foot, fists clenched, the floor rings every time */
    async stomp(g) {
      const n = 6 + ((Math.random() * 3) | 0), W = h.dims().BW; M.sit = 0; h.exact(true); h.mood('angry', 2.6);
      for (let i = 0; i < n; i++) {
        const sd = i % 2 ? 1 : -1, x = M.x + sd * W * .42, up = (y) => h.feetRoot(sd < 0 ? [35, y] : [35, 113], sd < 0 ? [65, 113] : [65, y]);
        h.arms([sd > 0 ? 114 : 68, 28], [sd > 0 ? 68 : 114, 28]);
        await tween(90, g, (e) => { up(lerp(113, 94, e)); M.pose = sd * 5 * e; }, ez.out);
        await tween(62, g, (e) => { up(lerp(94, 113, e)); M.pose = sd * 5 * (1 - e); }, ez.in);
        M.sq = .5 + i * .03; dustAt(x, M.y, 2, 16); shake(1.8 + i * .45, 150); if (i % 3 === 2) h.steam(1);
      }
      h.feetRoot(null, null); M.pose = null; await h.wait(90, g);
    },

    /* a huge leap, then both fists into the floor: the floor rings */
    async pound(g) {
      const H = h.dims().BH, floor = M.y; M.sit = 0; h.exact(true); h.mood('angry', 3); h.arms([-118, 40], [-62, 40]); M.sq = .9; await h.wait(200, g);
      const T = 700, hp = quiet(h.hop(M.x, floor, g, T, cl(M.y - H * 1.2, H * .6, H * 1.8)));      // (never higher than the top of the page)
      await tween(T, g, (e, p) => { const k = ez.in(cl((p - .5) / .5, 0, 1)); h.arms([lerp(-118, 96, k), 42], [lerp(-62, 84, k), 42]); }, ez.lin);
      await hp; M.sq = 1.1; shake(9, 320); dustAt(M.x, floor, 10, 56); stars(M.x, floor - 10, 10, 90, EMBER); h.steam(2);
      h.arms([100, 44], [80, 44]); await h.wait(520, g); h.arms([-40, 28], [-40, 28]); await h.wait(160, g);
    },

    /* swinging at nothing: jabs from the front fist, uppercuts from the back one */
    async jabs(g) {
      const W = h.dims().BW, H = h.dims().BH, F = facing(160), n = 7 + ((Math.random() * 3) | 0); M.face = F; M.sit = 0; h.exact(true); h.mood('angry', 2.6);
      for (let i = 0; i < n; i++) {
        const jab = i % 2 === 0; M.pose = F * (jab ? 8 : -6);
        if (jab) h.arms([-62, 20], [-6 + R(-6, 6), 52]); else h.arms([-88 + R(-10, 6), 50], [-42, 20]);
        await h.wait(70, g); stars(M.x + F * (W + 44), M.y - H * (jab ? .58 : .86), 5, 36, EMBER); shake(1.5, 90); M.sq = .35; await h.wait(85, g);
      }
      M.pose = null; await h.wait(100, g);
    },

    /* both hands on his head, shaking it, steam coming off him */
    async clutch(g) {
      M.sit = 0; h.exact(true); h.mood('angry', 3); h.arms([-72, 38], [-108, 38]); M.sq = .8; M.shake = 1.6; h.steam(3);
      for (let i = 0; i < 6; i++) { M.tilt = i % 2 ? 9 : -9; if (i === 2 || i === 4) h.steam(2); await h.wait(190, g); }
      M.tilt = 0; await h.wait(80, g);
    },

    /* a spinning dash across the floor with the arms out, dust flying */
    async whirl(g) {
      const F = facing(280), D = travel(F, R(160, 240)), T = R(900, 1100); M.face = F; M.sit = 0; h.exact(true); h.mood('angry', 2.6); h.arms([178, 46], [2, 46]); M.sp = 1;
      const hp = quiet(h.hop(M.x + D, M.y, g, T, 14)); let dustT = 0;
      await tween(T, g, () => { const now = performance.now(); if (M.sp < .25) M.sp = 1; if (now > dustT) { dustT = now + 60; h.dust({ x: M.x + R(-16, 16), y: M.y - 2 }); } }, ez.lin);
      await hp; shake(3, 160); dustAt(M.x, M.y, 4, 30); h.steam(1); await h.wait(220, g);
    },

    /* two furious kicks at the floor in front of him, dirt flying */
    async dirtkick(g) {
      const W = h.dims().BW, F = M.face || 1, rest = F > 0 ? [65, 113] : [35, 113], back = [50 - F * 20, 107], out = [50 + F * 52, 101];
      const set = (p) => h.feetRoot(F > 0 ? null : p, F > 0 ? p : null), at = (a, b, e) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
      M.sit = 0; h.exact(true); h.mood('angry', 2.4); h.arms([-52, 26], [-34, 30]);
      for (let i = 0; i < 2; i++) {
        await tween(170, g, (e) => { M.pose = -F * 9 * e; set(at(rest, back, e)); }, ez.out);
        await tween(95, g, (e) => { M.pose = F * (-9 + 24 * e); set(at(back, out, e)); }, ez.in);
        M.sq = .45; dustAt(M.x + F * (W + 34), M.y, 6, 26); stars(M.x + F * (W + 40), M.y - 12, 6, 44, EMBER); shake(3, 160);
        await tween(170, g, (e) => { M.pose = F * (15 - 15 * e); set(at(out, rest, e)); }, ez.io);
      }
      M.pose = null; set(null); await h.wait(100, g);
    },

    /* a flying kick, forward and up, body thrown back */
    async jumpkick(g) {
      const W = h.dims().BW, H = h.dims().BH, F = facing(300), D = travel(F, R(150, 210)); M.face = F; M.sit = 0; h.exact(true); h.mood('angry', 2.6); M.sq = .8; h.arms([-100, 34], [-22, 40]); await h.wait(150, g);
      const T = 640, hp = quiet(h.hop(M.x + D, M.y, g, T, H * .9)), kick = F > 0 ? 1 : 0;
      await tween(T, g, (e, p) => {
        const k = ez.out(cl(p / .35, 0, 1)) * (1 - ez.in(cl((p - .8) / .2, 0, 1))), th = -F * 38 * k; M.pose = th;
        const fr = [lerp(F > 0 ? 65 : 35, 50 + F * 54, k), lerp(113, 99, k)], tuck = [lerp(F > 0 ? 35 : 65, 50 - F * 4, k), lerp(113, 108, k)];
        h.feetRoot(kick ? tuck : fr, kick ? fr : tuck);
      }, ez.lin);
      await hp; shake(4, 160); dustAt(M.x, M.y, 5, 34); M.pose = null; h.feetRoot(null, null); M.sq = .6; await h.wait(200, g);
    },

    /* stamping about on the spot: little furious hops, fists shaking */
    async hopmad(g) {
      M.sit = 0; h.exact(true); h.mood('angry', 2.6); const n = 3 + ((Math.random() * 2) | 0);
      for (let i = 0; i < n; i++) {
        h.arms([-100 + R(-8, 8), 36], [-80 + R(-8, 8), 36]); M.sq = .8; const hp = quiet(h.hop(M.x, M.y, g, 360, 32)); await h.wait(210, g);
        h.arms([86, 30], [94, 30]); await hp; M.sq = .6; dustAt(M.x, M.y, 3, 22); shake(2.5, 120); if (i === 1) h.steam(2);
      }
      await h.wait(80, g);
    },

    /* ── Priya's girly set-pieces (her own personality: twirls, curtsies, hair flips, giggles, sass and a cute huff) ── */
    async twirl(g) {
      M.sit = 0; h.mood('excited', 3); h.arms([178, 42], [2, 42]); M.sq = .35; await h.wait(160, g);
      for (let i = 0; i < 2; i++) { if (!h.reduce) M.sp = 1; h.hearts(); h.notes(); const hp = quiet(h.hop(M.x, M.y, g, 520, i ? 46 : 70)); await h.wait(240, g); await hp; M.sq = .55; }
      h.arms([-115, 32], [-65, 32]); h.hearts(); await h.wait(320, g);
    },
    async curtsy(g) {
      M.sit = 0; h.exact(true); h.mood('shy', 3); h.arms([40, 26], [140, 26]); await h.wait(220, g);
      h.arms([78, 22], [102, 22]); M.sq = .62;
      await tween(520, g, (e) => { M.pose = 10 * e; }, ez.io); h.hearts(); await h.wait(520, g);
      await tween(460, g, (e) => { M.pose = 10 * (1 - e); }, ez.io); M.pose = null; h.arms([-115, 32], [-65, 32]); await h.wait(240, g);
    },
    async hairflip(g) {
      M.sit = 0; h.mood('smug', 3); h.arms(null, [168, 42]); M.tilt = -8; await h.wait(420, g);
      for (let i = 0; i < 3; i++) { h.arms(null, [168 + (i % 2 ? 16 : -10), 42]); M.tilt = i % 2 ? 8 : -8; M.sq = .3; await h.wait(180, g); }
      stars(M.x + 18, M.y - h.dims().BH * .85, 7, 54); h.hearts(); M.tilt = 0; h.arms([-115, 32], [-65, 32]); await h.wait(420, g);
    },
    async giggle(g) {
      M.sit = 0; h.mood('happy', 3); h.arms([62, 30], [118, 30]);
      for (let i = 0; i < 4; i++) { M.sq = i % 2 ? .35 : .65; h.hearts(); await h.wait(200, g); if (i === 1) h.notes(); }
      h.arms([-115, 32], [-65, 32]); await h.wait(300, g);
    },
    async sass(g) {
      M.sit = 0; h.mood('sassy', 3); h.arms([72, 26], [158, 30]);
      for (let i = 0; i < 4; i++) { M.pose = (i % 2 ? 1 : -1) * 7; M.tilt = i % 2 ? 6 : -6; M.sq = .32; await h.wait(360, g); }
      M.pose = null; M.tilt = 0; h.arms([-115, 32], [-65, 32]); h.hearts(); await h.wait(300, g);
    },
    async huff(g) {
      M.sit = 0; h.mood('pout', 3); h.arms([40, 28], [140, 28]); M.tilt = 12; M.sq = .5; await h.wait(420, g);
      M.tilt = -12; M.sq = .7; h.steam(1); await h.wait(420, g);
      M.tilt = 0; await h.wait(200, g);
    },

    /* ── one-shot emotes ── */
    async kiss(g) {
      h.prop('rose'); h.mood('shy', 2.6); h.arms(null, [160, 31]); await h.wait(460, g);
      h.arms(null, [-30, 42]); M.tilt = -8 * (M.face || 1); M.sq = .75; for (let i = 0; i < 3; i++) { h.hearts(); await h.wait(220, g); } await h.wait(500, g);
    },
    async shrug(g) { h.mood('curious', 2.6); h.arms([152, 30], [28, 30]); M.sq = .8; M.tilt = 8; await h.wait(650, g); M.tilt = -8; await h.wait(650, g); },
    async facepalm(g) { h.mood('sad', 2.8); M.sq = .8; h.arms(null, [-146, 47]); M.tilt = 10; await h.wait(1500, g); },
    async mindblown(g) {
      const H = h.dims().BH; h.mood('surprised', 2); h.arms([-74, 36], [-106, 36]); M.sq = .8; await h.wait(650, g);
      h.arms([-150, 44], [-30, 44]); M.sq = .35; stars(M.x, M.y - H * 1.05, 12, 95); shake(4, 220); await h.wait(950, g);
    },
    async salute(g) { h.prop('cap'); h.mood('smug', 2.4); h.arms(null, [-122, 44]); M.tilt = -4; await h.wait(1250, g); },
    async victory(g) {
      const H = h.dims().BH; h.prop('trophy'); h.mood('excited', 2.6); h.arms([-115, 32], [-65, 32]); if (!h.reduce) M.sp = 1;
      const hp = quiet(h.hop(M.x, M.y, g, 520, 100)); await h.wait(300, g); confetti(M.x, M.y - H * 1.1, 34); stars(M.x, M.y - H * 1.1, 8, 80); await hp;
      await h.hop(M.x, M.y, g, 460, 70); await h.wait(300, g);
    },

    /* ── exclusive emotes: anticipation, the pose, a held beat, then a settle ── */
    /* both paws up into a heart over his head, swaying while hearts float off */
    async hearthands(g) {
      h.mood('shy', 3); M.sq = .55; h.arms([70, 26], [110, 26]); await h.wait(260, g);                       // crouches a little first
      h.arms([-52, 44], [-128, 44]); M.sq = .3; h.hearts();
      for (let i = 0; i < 3; i++) { M.tilt = i % 2 ? 7 : -7; h.hearts(); await h.wait(420, g); }
      M.tilt = 0; h.arms([-115, 32], [-65, 32]); await h.wait(380, g);
    },
    /* finger guns: point, pew, recoil, point the other way — smug the whole time */
    async fingerguns(g) {
      const W = h.dims().BW, H = h.dims().BH, F = M.face || 1; h.prop('shades'); h.mood('smug', 3); M.sq = .5; await h.wait(220, g);
      for (let i = 0; i < 4; i++) {
        const sd = i % 2 ? -F : F; M.pose = sd * 6;
        if (sd > 0) h.arms([-40, 24], [-14, 46]); else h.arms([-166, 46], [-140, 24]);
        await h.wait(240, g); M.sq = .42; stars(M.x + sd * (W + 40), M.y - H * .62, 4, 30); await h.wait(200, g);
      }
      M.pose = null; h.arms([-115, 32], [-65, 32]); await h.hop(M.x, M.y, g, 420, 56); await h.wait(260, g);
    },
    /* chef's kiss: paw to the mouth, then the kiss is thrown to the ceiling */
    async chefkiss(g) {
      const H = h.dims().BH; h.prop('rose'); h.mood('bliss', 3); h.arms(null, [-128, 46]); M.tilt = -6; await h.wait(620, g);   // savouring it
      h.arms(null, [-64, 48]); M.tilt = -13; M.sq = .45; stars(M.x + 26, M.y - H * 1.02, 7, 52); h.hearts(); await h.wait(760, g);
      M.tilt = 0; h.arms([-115, 32], [-65, 32]); await h.wait(340, g);
    },
    /* mic drop: holds it high, lets go, steps back and just stands there */
    async micdrop(g) {
      const W = h.dims().BW, F = M.face || 1; h.mood('smug', 3.2); h.mic(true); h.arms(null, [-84, 48]); M.tilt = -5; await h.wait(780, g); h.mic(false);   // a real mic, held high, then dropped
      h.arms(null, [-30, 40]); const dx = travel(-F, 44); await h.hop(M.x + dx, M.y, g, 460, 34);              // steps back from the drop
      M.sq = .55; dustAt(M.x - dx + F * W * .7, M.y, 5, 22); shake(2.4, 150);
      h.arms([38, 34], [142, 34]); M.tilt = 0; await h.wait(1050, g);                                            // arms folded, unbothered
    },
    /* namaste: palms together, a slow bow, and back up with a smile */
    async namaste(g) {
      h.mood('happy', 3); h.arms([36, 38], [144, 38]); await h.wait(520, g);
      await tween(650, g, (e) => { M.pose = 19 * e; M.sq = .34 * e; }, ez.io); await h.wait(780, g);            // bows and holds it
      await tween(620, g, (e) => { M.pose = 19 * (1 - e); }, ez.io); M.pose = null; h.hearts(); await h.wait(420, g);
    },
    /* bodybuilder routine: front double-biceps, side pose, front again, confetti */
    async flexpose(g) {
      const H = h.dims().BH; h.prop('dumbbells'); h.mood('hyped', 3); M.sq = .7; await h.wait(240, g);
      h.arms([-28, 26], [-152, 26]); await h.hop(M.x, M.y, g, 440, 64); stars(M.x, M.y - H * .95, 7, 66); await h.wait(620, g);
      M.pose = 13; h.arms([-118, 40], [64, 34]); await h.wait(780, g);                                           // side pose
      M.pose = null; h.arms([-28, 26], [-152, 26]); confetti(M.x, M.y - H * 1.05, 22, .8); await h.hop(M.x, M.y, g, 460, 72); await h.wait(420, g);
    },
  };

  async function run(name, g) {
    if (h.reduce || running || !MOVE[name]) return false;
    const H = h.dims().BH; if (name === 'hero' && M.y < H * 2.3) name = 'slide'; if (name === 'cartwheel' && M.y < H * 1.6) name = 'slide'; if (name === 'pound' && M.y < H * 1.9) name = 'stomp'; if (name === 'jumpkick' && M.y < H * 1.7) name = 'dirtkick';      // not enough headroom up here: keep to the floor
    running++; try { await MOVE[name](g); } finally { running--; reset(); }
    return true;
  }
  return { run, step, clear, busy: () => running > 0 || tw.size > 0 || bits.size > 0 };
}
