/* How Static decides what to do next without ever getting repetitive.
   Pure functions, no DOM: shuffle bags, and the scoring that picks where he goes next. (mascot.js feeds them the real page.) */

export const shuffle = (a, rnd = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* A shuffle bag. Everything in it comes out once before anything comes out again (so a dance he just did is not coming back
   for a while), and the same thing never comes out twice in a row. next(fit) takes an optional suitability function that
   returns the chance (0 to 1) that an item suits the moment; an item that does not suit sits out this round (it is back after
   the next refill), so the music only tilts the odds and everything still gets its turn eventually. */
export function makeBag(items, rnd = Math.random) {
  let bag = [], last;
  const refill = () => { bag = shuffle(items.slice(), rnd); };
  return {
    next(fit) {
      for (let tries = 0; tries < 4; tries++) {
        if (!bag.length) refill();
        for (let i = bag.length - 1; i >= 0; i--) {
          if (bag[i] === last && items.length > 1) continue;                                          // never the same thing twice in a row
          if (!fit || tries >= 2 || rnd() < fit(bag[i])) { last = bag.splice(i, 1)[0]; return last; }
          bag.splice(i, 1);                                                                           // not right for this moment: sits this round out
        }
        bag = [];                                                                                     // only what he just did (or nothing) was left: start a fresh round
      }
      last = items[(rnd() * items.length) | 0]; return last;
    },
    get left() { return bag.length; },
  };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* Where to go next. cands: [{ x, y, kind, walk }] (walk: he can get there on foot from where he stands).
   o: { from, hist (recent destinations, newest first), vw, vh, leap (may he jump across to a part of the page he cannot walk to?),
        min, ideal, max (distance in px) }.
   It likes a stroll of a moderate length, dislikes anywhere near the last few places, likes parts of the screen he has not used
   lately, and only crosses to an unreachable part when leaping is allowed. Returns a candidate, or null if there is none. */
export function chooseSpot(cands, o, rnd = Math.random) {
  const { from, hist = [], vw = 400, vh = 800, leap = false, min = 110, ideal = 240, max = 520 } = o;
  const zone = (q) => Math.min(3, (q.x / vw * 4) | 0) + 4 * Math.min(4, (q.y / vh * 5) | 0);
  const used = new Map(); hist.slice(0, 8).forEach((h) => { const z = zone(h); used.set(z, (used.get(z) || 0) + 1); });
  const pick = (lo, hi, allowLeap) => {
    let best = null, bs = -1e9;
    for (const q of cands) {
      const d = dist(q, from); if (d < lo || (!q.walk && !allowLeap) || (q.walk && d > hi)) continue;
      let s = rnd() * .9 - Math.abs(d - ideal) / ideal * 1.1;                                          // a stroll of a moderate length
      hist.slice(0, 6).forEach((h, i) => { const hd = dist(q, h), w = 1 / (1 + i * .35); if (hd < 90) s -= 2.8 * w; else if (hd < 180) s -= 1.2 * w; });   // not where he has just been
      s -= .45 * Math.min(3, used.get(zone(q)) || 0);                                                  // somewhere he has not been lately
      if (hist[0] && hist[1] && hist[0].kind === q.kind && hist[1].kind === q.kind) s -= .4;             // a platform after a platform after a platform: try open floor
      if (!q.walk) s += q.kind === 'edge' ? .8 : 0;                                                    // a leap should land somewhere worth leaping to
      if (s > bs) { bs = s; best = q; }
    }
    return best;
  };
  return pick(min, max, leap) || pick(min * .55, max * 1.5, leap) || (leap ? pick(0, 1e9, true) : null);
}
