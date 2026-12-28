/* SVG artwork for the parts that move or cast shadows. Arm space: origin = pivot, +x along the arm's reference line. */

import { P, TUBE, tubePath, COLLAR_END, HEAD_ANGLE, HEAD_LEN, TIP, THETA_REST, DEG } from './geom.js';

const f = (n) => (+n).toFixed(2);

/* ───────── tonearm ───────── */
export function buildArm() {
  const [ex, ey] = COLLAR_END;
  const ha = HEAD_ANGLE * DEG;
  const Lh = HEAD_LEN;
  const tube = tubePath();
  const plateLen = Lh - 16;

  const defs = `
    <linearGradient id="gCw" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3b3a37"/><stop offset=".22" stop-color="#cfcbc1"/><stop offset=".42" stop-color="#f3f1ea"/>
      <stop offset=".7" stop-color="#8b8880"/><stop offset="1" stop-color="#33322f"/>
    </linearGradient>
    <linearGradient id="gShaft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#55534f"/><stop offset=".4" stop-color="#e6e3db"/><stop offset="1" stop-color="#4a4844"/>
    </linearGradient>
    <linearGradient id="gRubber" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0d0d0c"/><stop offset=".3" stop-color="#3b3a37"/><stop offset=".55" stop-color="#171615"/><stop offset="1" stop-color="#080808"/>
    </linearGradient>
    <linearGradient id="gPlate" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8d8a83"/><stop offset=".28" stop-color="#f1efe8"/><stop offset=".62" stop-color="#bebab0"/><stop offset="1" stop-color="#6c6963"/>
    </linearGradient>
    <linearGradient id="gCart" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1b1a19"/><stop offset=".3" stop-color="#4c4a45"/><stop offset=".55" stop-color="#242321"/><stop offset="1" stop-color="#0c0c0b"/>
    </linearGradient>
    <filter id="fArmBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur id="armBlur" stdDeviation="3"/></filter>`;

  const ribs = Array.from({ length: 6 }, (_, i) => `<path d="M${-132 + i * 4} -27V27" stroke="#000" stroke-opacity=".25" stroke-width="1"/>`).join('');

  const holes = [24, 50, 76, 102].map((x, i) => {
    const y = i % 2 ? 6.5 : -6.5;
    return `<g transform="translate(${x} ${y})">
      <circle r="6" fill="#171615"/><circle r="6" fill="none" stroke="#caa764" stroke-width="1.7"/>
      <circle r="6.9" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".8"/>
      <path d="M-3 -1.5 A3.6 3.6 0 0 1 3 -2" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/></g>`;
  }).join('');

  const body = `
    <!-- counterweight -->
    <rect x="-70" y="-7" width="30" height="14" fill="url(#gShaft)"/>
    <rect x="-158" y="-12" width="20" height="24" rx="3.5" fill="url(#gCw)"/>
    <rect x="-146" y="-27" width="80" height="54" rx="7" fill="url(#gCw)"/>
    <rect x="-108" y="-27" width="18" height="54" fill="url(#gRubber)"/>${ribs}
    <rect x="-146" y="-27" width="80" height="54" rx="7" fill="none" stroke="#000" stroke-opacity=".4"/>
    <rect x="-145" y="-26" width="78" height="52" rx="6.5" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".8"/>
    <!-- tube -->
    <path d="${tube}" fill="none" stroke="#37363a" stroke-width="26" stroke-linecap="butt" stroke-linejoin="round" opacity=".9"/>
    <path d="${tube}" fill="none" stroke="#6f6c66" stroke-width="23.5" stroke-linecap="butt" stroke-linejoin="round"/>
    <path d="${tube}" fill="none" stroke="#a9a59b" stroke-width="18" stroke-linecap="butt" stroke-linejoin="round"/>
    <path d="${tube}" fill="none" stroke="#d6d2c8" stroke-width="11.5" stroke-linecap="butt" stroke-linejoin="round" transform="translate(-1.1 -.8)"/>
    <path d="${tube}" fill="none" stroke="#f9f7f0" stroke-width="4.2" stroke-linecap="butt" stroke-linejoin="round" transform="translate(-2.6 -1.9)" opacity=".95"/>
    <!-- collar + headshell -->
    <g transform="translate(${f(ex)} ${f(ey)}) rotate(${f(ha)})">
      <rect x="${f(Lh - 66)}" y="-21" width="64" height="42" rx="3.5" fill="url(#gCart)"/>
      <rect x="${f(Lh - 66)}" y="-21" width="64" height="42" rx="3.5" fill="none" stroke="#fff" stroke-opacity=".16"/>
      <rect x="${f(Lh - 22)}" y="-21" width="20" height="42" rx="3" fill="#2d2c2a"/>
      <path d="M${f(Lh - 8)} -3.6 L${f(Lh + 2)} 0 L${f(Lh - 8)} 3.6Z" fill="#d6b26c"/>
      <rect x="3" y="-17" width="${f(plateLen)}" height="34" rx="5" fill="url(#gPlate)"/>
      <rect x="3" y="-17" width="${f(plateLen)}" height="34" rx="5" fill="none" stroke="#3b3935" stroke-opacity=".7"/>
      <rect x="4.5" y="-15.5" width="${f(plateLen - 3)}" height="31" rx="4" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>
      ${holes}
      <path d="M46 -16 C 60 -22 68 -31 78 -44" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M46 -16 C 60 -22 68 -31 78 -44" fill="none" stroke="#d9d5cb" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="78.5" cy="-44.5" r="3.4" fill="#b9b5aa" stroke="#000" stroke-opacity=".45" stroke-width=".8"/>
      <rect x="-30" y="-15.5" width="36" height="31" rx="4.5" fill="url(#gShaft)"/>
      <path d="M-22 -15.5V15.5M-8 -15.5V15.5M2 -15.5V15.5" stroke="#000" stroke-opacity=".3" stroke-width="1.1"/>
      <rect x="-30" y="-15.5" width="36" height="31" rx="4.5" fill="none" stroke="#000" stroke-opacity=".4"/>
    </g>
    <!-- bearing yoke at the pivot -->
    <path class="arm-hit" d="${tube} L${f(TIP.x)} ${f(TIP.y)}"/>`;

  const sil = `
    <rect x="-158" y="-27" width="92" height="54" rx="7" stroke="none"/>
    <path d="${tube}" fill="none" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <g transform="translate(${f(ex)} ${f(ey)}) rotate(${f(ha)})" stroke="none">
      <rect x="${f(Lh - 66)}" y="-21" width="66" height="42" rx="4"/>
      <rect x="-30" y="-16" width="${f(Lh - 8)}" height="32" rx="5"/>
      <path d="M46 -16 C 60 -22 68 -31 78 -44" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>
    </g>`;

  return { defs, body, sil };
}

export function buildArmPriya() {
  const [ex, ey] = COLLAR_END;
  const ha = HEAD_ANGLE * DEG;
  const Lh = HEAD_LEN;
  const tube = tubePath();

  const defs = `
    <linearGradient id="gCw" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#a77658"/><stop offset=".11" stop-color="#c19b7d"/><stop offset=".21" stop-color="#c39c82"/><stop offset=".31" stop-color="#a67d63"/>
      <stop offset=".40" stop-color="#c39980"/><stop offset=".50" stop-color="#ecceb6"/><stop offset=".60" stop-color="#fffcf7"/><stop offset=".69" stop-color="#fffffa"/>
      <stop offset=".79" stop-color="#edd6be"/><stop offset=".89" stop-color="#f2d0b4"/><stop offset=".98" stop-color="#e4c2aa"/><stop offset="1" stop-color="#d3a98f"/>
    </linearGradient>
    <linearGradient id="gCap" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b58573"/><stop offset=".16" stop-color="#c48e72"/><stop offset=".32" stop-color="#a07058"/><stop offset=".5" stop-color="#c69f85"/>
      <stop offset=".63" stop-color="#f9f1df"/><stop offset=".79" stop-color="#f3dfca"/><stop offset=".95" stop-color="#edcdbc"/><stop offset="1" stop-color="#d9b3a3"/>
    </linearGradient>
    <linearGradient id="gShaft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#98604a"/><stop offset=".10" stop-color="#a36d56"/><stop offset=".24" stop-color="#b88a70"/><stop offset=".34" stop-color="#aa7f66"/>
      <stop offset=".46" stop-color="#cfa890"/><stop offset=".55" stop-color="#f5e0cd"/><stop offset=".62" stop-color="#fdecd9"/><stop offset=".74" stop-color="#fbe2cb"/>
      <stop offset=".86" stop-color="#efc9a9"/><stop offset="1" stop-color="#d2a486"/>
    </linearGradient>
    <linearGradient id="gRubber" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8f5a48"/><stop offset=".09" stop-color="#9e6b59"/><stop offset=".18" stop-color="#ab7d6b"/><stop offset=".26" stop-color="#b48675"/>
      <stop offset=".35" stop-color="#b88a7a"/><stop offset=".44" stop-color="#d0a191"/><stop offset=".53" stop-color="#ecc9ba"/><stop offset=".62" stop-color="#f3d6c9"/>
      <stop offset=".71" stop-color="#e1bdaf"/><stop offset=".79" stop-color="#d0a590"/><stop offset=".88" stop-color="#c89d89"/><stop offset=".97" stop-color="#bc9080"/><stop offset="1" stop-color="#a97b6c"/>
    </linearGradient>
    <linearGradient id="gPlate" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#bf9575"/><stop offset=".16" stop-color="#d7b293"/><stop offset=".52" stop-color="#ebcfb3"/><stop offset=".86" stop-color="#f3dcc3"/><stop offset="1" stop-color="#d9bb9c"/>
    </linearGradient>
    <linearGradient id="gCart" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9c6e54"/><stop offset=".2" stop-color="#c99c7b"/><stop offset=".5" stop-color="#fde6cb"/><stop offset=".78" stop-color="#d9ad89"/><stop offset="1" stop-color="#9a6b50"/>
    </linearGradient>
    <filter id="fArmBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur id="armBlur" stdDeviation="6"/></filter>`;

  const holes = [[23.8, -1.5], [50.2, 6.5], [76, -.5], [100, 8.5]].map(([x, y]) => `
      <g transform="translate(${x} ${y})">
        <circle r="6.7" fill="#9b6b50" opacity=".45" transform="translate(.8 1.2)"/>
        <circle r="6.4" fill="#bc9072"/><circle r="4.9" fill="#87583f"/><circle r="3.1" fill="#d9b38f"/>
        <circle r="3.1" fill="none" stroke="#7a4d37" stroke-opacity=".55" stroke-width=".7"/>
        <path d="M-1.7 -.4 A1.9 1.9 0 0 1 .4 -1.8" fill="none" stroke="#fff8ea" stroke-opacity=".8" stroke-width=".9"/></g>`).join('');

  const body = `
    <!-- counterweight (measured from the prototype): cap, body, blush ring, groove, shaft with its dark collar line -->
    <g id="cwG" transform="translate(4 0) rotate(3 -104 0)">
    <rect x="-164" y="-24" width="17" height="38" rx="5.5" fill="url(#gCap)"/>
    <rect x="-164" y="-24" width="17" height="38" rx="5.5" fill="none" stroke="#8d5f46" stroke-opacity=".5" stroke-width=".8"/>
    <rect x="-150" y="-31" width="39.5" height="62" rx="5" fill="url(#gCw)"/>
    <rect x="-150" y="-31" width="39.5" height="62" rx="5" fill="none" stroke="#8d5f46" stroke-opacity=".5" stroke-width=".9"/>
    <rect x="-149" y="-29.4" width="3.6" height="58.8" rx="1.6" fill="#fff8ea" opacity=".5"/>
    <rect x="-111" y="-36" width="14" height="68" rx="3.2" fill="url(#gRubber)"/>
    <rect x="-111" y="-36" width="14" height="68" rx="3.2" fill="none" stroke="#7d4b40" stroke-opacity=".7" stroke-width=".9"/>
    <rect x="-97.6" y="-19.5" width="5.8" height="39" fill="#7b4230"/>
    <rect x="-94" y="-17.5" width="48" height="35" fill="url(#gShaft)"/>
    <rect x="-94" y="-17.5" width="48" height="35" fill="none" stroke="#7d4a35" stroke-opacity=".5" stroke-width=".8"/>
    <rect x="-68.6" y="-18" width="3.8" height="36" fill="#8a523a" opacity=".85"/>
    </g>
    <!-- tube: one cylinder, lit from the upper left: dark edges, a narrow bright streak, a dark band, a faint reflected lobe -->
    <path d="${tube}" fill="none" stroke="#a57456" stroke-width="25.2" stroke-linecap="butt" stroke-linejoin="round"/>
    <path d="${tube}" fill="none" stroke="#b8866a" stroke-width="7.4" stroke-linecap="butt" stroke-linejoin="round" transform="translate(-.2 -5.2)"/>
    <path d="${tube}" fill="none" stroke="#d19f7e" stroke-width="3.6" stroke-linecap="butt" stroke-linejoin="round" transform="translate(-.2 -5.2)" opacity=".9"/>
    <path d="${tube}" fill="none" stroke="#c8966f" stroke-width="10.6" stroke-linecap="butt" stroke-linejoin="round" transform="translate(.5 5.9)"/>
    <path d="${tube}" fill="none" stroke="#ecc9ad" stroke-width="6.6" stroke-linecap="butt" stroke-linejoin="round" transform="translate(.6 5.4)"/>
    <path d="${tube}" fill="none" stroke="#ffe8cc" stroke-width="3.3" stroke-linecap="butt" stroke-linejoin="round" transform="translate(.7 5.2)"/>
    <path d="${tube}" fill="none" stroke="#fff8e8" stroke-width="1.4" stroke-linecap="butt" stroke-linejoin="round" transform="translate(.7 5.1)" opacity=".9"/>
    <!-- collar + headshell -->
    <g transform="translate(${f(ex)} ${f(ey)}) rotate(${f(ha)})">
      <rect x="8" y="-16.5" width="${f(Lh - 7)}" height="33" rx="3" fill="#8a5c44" opacity=".25" transform="translate(1.6 2.4)"/>
      <rect x="8" y="-16.5" width="${f(Lh - 7)}" height="33" rx="3" fill="url(#gPlate)"/>
      <rect x="8" y="-16.5" width="${f(Lh - 7)}" height="33" rx="3" fill="none" stroke="#9b6f55" stroke-opacity=".7" stroke-width=".9"/>
      <rect x="9.4" y="-15.1" width="${f(Lh - 10)}" height="30.2" rx="2.2" fill="none" stroke="#fff6e4" stroke-opacity=".55" stroke-width=".8"/>
      ${holes}
      <path d="M80 -16.4 C 80.6 -30 82 -42 84.4 -51" fill="none" stroke="#9b6f55" stroke-opacity=".6" stroke-width="4"/>
      <path d="M80 -16.4 C 80.6 -30 82 -42 84.4 -51" fill="none" stroke="#e6c7a4" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="84.8" cy="-52" r="3.6" fill="#dbb893" stroke="#9b6f55" stroke-opacity=".7" stroke-width=".9"/>
      <path d="M${f(Lh - 9)} -3 L${f(Lh + 3.5)} 0 L${f(Lh - 9)} 3Z" fill="#7b4f3b"/>
      <rect x="-8" y="-17.6" width="17" height="35.2" rx="3" fill="url(#gCart)"/>
      <rect x="-8" y="-17.6" width="17" height="35.2" rx="3" fill="none" stroke="#8a5c44" stroke-opacity=".75" stroke-width=".9"/>
      <path d="M-3.4 -17.2V17.2" stroke="#fff3df" stroke-opacity=".7" stroke-width="1"/>
      <path d="M5.4 -17.2V17.2" stroke="#8a5c44" stroke-opacity=".5" stroke-width="1.1"/>
    </g>
    <path class="arm-hit" d="${tube} L${f(TIP.x)} ${f(TIP.y)}"/>`;

  const sil = `
    <rect x="-164" y="-36" width="118" height="72" rx="6" stroke="none"/>
    <path d="${tube}" fill="none" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/>
    <g transform="translate(${f(ex)} ${f(ey)}) rotate(${f(ha)})" stroke="none">
      <rect x="-8" y="-17.6" width="${f(Lh + 3)}" height="35.2" rx="3"/>
      <path d="M80 -16.4 C 80.6 -30 82 -42 84.4 -51" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>
    </g>`;
  return { defs, body, sil };
}

export function buildLeverPriya() {
  return `
    <g>
      <defs>
        <linearGradient id="gLvRod" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#b8877a"/><stop offset=".25" stop-color="#9a7062"/><stop offset=".5" stop-color="#bd8f80"/><stop offset=".72" stop-color="#ebc1b5"/><stop offset=".88" stop-color="#b3877c"/><stop offset="1" stop-color="#96665a"/>
        </linearGradient>
        <linearGradient id="gLvHandle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#a97462"/><stop offset=".18" stop-color="#b68068"/><stop offset=".4" stop-color="#d9aa90"/><stop offset=".62" stop-color="#ffe4c5"/><stop offset=".72" stop-color="#f7d5b9"/><stop offset=".86" stop-color="#ae7e67"/><stop offset="1" stop-color="#9f6c59"/>
        </linearGradient>
        <radialGradient id="gLvKnuckle" cx=".32" cy=".3" r=".85">
          <stop offset="0" stop-color="#e4beab"/><stop offset=".35" stop-color="#b9846c"/><stop offset=".75" stop-color="#9a6650"/><stop offset="1" stop-color="#7a4c3a"/>
        </radialGradient>
      </defs>
      <ellipse rx="11.4" ry="10.6" fill="#5d3a2c" opacity=".28" transform="translate(1.2 1.8)"/>
      <rect x="3" y="-4.1" width="58" height="8.2" rx="4.1" fill="url(#gLvRod)"/>
      <rect x="3" y="-4.1" width="58" height="8.2" rx="4.1" fill="none" stroke="#6f4636" stroke-opacity=".5" stroke-width=".6"/>
      <rect x="53" y="-7.2" width="36.5" height="14.4" rx="6.2" fill="url(#gLvHandle)"/>
      <rect x="53" y="-7.2" width="36.5" height="14.4" rx="6.2" fill="none" stroke="#7d5339" stroke-opacity=".7" stroke-width=".8"/>
      <rect x="81.5" y="-6.8" width="8" height="13.6" rx="3.6" fill="#d39c88"/>
      <ellipse rx="9.8" ry="9" fill="url(#gLvKnuckle)"/>
      <ellipse rx="9.8" ry="9" fill="none" stroke="#5f3a2c" stroke-opacity=".85" stroke-width="1"/>
      <rect x="-1" y="-1.8" width="10" height="3.6" rx="1.6" fill="#4c2a1e" opacity=".85"/>
      <path d="M-6.4 -3.4 A7 6 0 0 1 -1.2 -7" fill="none" stroke="#fdeede" stroke-opacity=".85" stroke-width="1.2" stroke-linecap="round"/>
    </g>`;
}
export const LEVER_SIL_PRIYA = `<rect x="3" y="-4.1" width="58" height="8.2" rx="4.1"/><rect x="53" y="-7.2" width="36.5" height="14.4" rx="6.2"/>`;

/* ───────── static plate details and the rest stand ───────── */
export function buildDecor() {
  const screw = (x, y, r, rot) => `
    <g transform="translate(${x} ${y}) rotate(${rot})">
      <circle r="${r + 1.6}" fill="#000" opacity=".35"/><circle r="${r}" fill="url(#gScrew)"/>
      <circle r="${r}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width=".8"/>
      <path d="M${-r * .72} 0H${r * .72}" stroke="#2b2926" stroke-width="${r * .26}" stroke-linecap="round"/>
      <path d="M${-r * .72} ${r * .3}H${r * .72}" stroke="#fff" stroke-opacity=".4" stroke-width=".7"/></g>`;

  // curved slot in the plate, left of the housing
  const slot = `
    <path d="M931 266 A80 80 0 0 1 880 208" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="16" stroke-linecap="round" transform="translate(1.4 1.8)"/>
    <path d="M931 266 A80 80 0 0 1 880 208" fill="none" stroke="#121110" stroke-width="13" stroke-linecap="round"/>
    <path d="M931 266 A80 80 0 0 1 880 208" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="13" stroke-linecap="round" transform="translate(-1 -1.2)" opacity=".5"/>`;

  const stat = `${slot}
    ${screw(886, 146, 8.5, 20)}${screw(903, 284, 7.5, -35)}${screw(1022, 252, 6.8, 70)}
    <circle cx="1010" cy="272" r="13" fill="#000" opacity=".4" filter="url(#fSoft)"/>
    <circle cx="1010" cy="272" r="12" fill="url(#gScrew)"/><circle cx="1010" cy="272" r="12" fill="none" stroke="#000" stroke-opacity=".45"/>`;

  // rest stand under the parked arm
  const a = TUBE_REST_POINT;
  const stand = `
    <g transform="translate(${f(a.x)} ${f(a.y)}) rotate(${f(a.rot)})">
      <rect x="-42" y="-14" width="84" height="34" rx="8" fill="#000" opacity=".5" filter="url(#fSoft)" transform="translate(6 9)"/>
      <rect x="-42" y="-17" width="84" height="34" rx="8" fill="url(#gSteel)"/>
      <rect x="-42" y="-17" width="84" height="34" rx="8" fill="none" stroke="#000" stroke-opacity=".5"/>
      <rect x="-40.5" y="-15.5" width="81" height="31" rx="7" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".9"/>
      <rect x="-33" y="-12" width="15" height="24" rx="5" fill="url(#gRubber)"/><rect x="18" y="-12" width="15" height="24" rx="5" fill="url(#gRubber)"/>
      <rect x="-31" y="-11" width="4" height="22" rx="2" fill="#fff" opacity=".12"/><rect x="20" y="-11" width="4" height="22" rx="2" fill="#fff" opacity=".12"/>
      ${screw(-37.5, 12, 3.6, 30)}
      ${screw(37.5, -12, 3.6, -20)}
    </g>`;
  return { stat, stand };
}

/* where the parked tube crosses the stand: a point on the rest-pose tube plus the base's rotation */
const TUBE_REST_POINT = (() => {
  const w = [[917.3, 348.3], [916.7, 410.7]];
  const mid = { x: 917.1, y: 342 };
  const ang = Math.atan2(w[1][1] - w[0][1], w[1][0] - w[0][0]) * DEG;
  return { x: mid.x, y: mid.y, rot: ang - 90 };
})();

/* ───────── cue lever ───────── */
export const LEVER = { x: 1010, y: 272, down: 74, up: 36 };
export function buildLever() {
  return `
    <g>
      <rect x="2" y="-3" width="56" height="6" rx="3" fill="url(#gLever)"/>
      <rect x="2" y="-3" width="56" height="6" rx="3" fill="none" stroke="#000" stroke-opacity=".4" stroke-width=".8"/>
      <rect x="52" y="-5.6" width="32" height="11.2" rx="5.6" fill="url(#gBlack)"/>
      <rect x="52" y="-5.6" width="32" height="11.2" rx="5.6" fill="none" stroke="#000" stroke-opacity=".6" stroke-width=".8"/>
      <path d="M58 -3.4H80" stroke="#fff" stroke-opacity=".38" stroke-width="1.2" stroke-linecap="round"/>
      <circle r="8" fill="url(#gScrew)" stroke="#000" stroke-opacity=".45"/>
      <circle r="2.6" fill="#2a2825"/>
    </g>`;
}
export const LEVER_SIL = `<rect x="2" y="-3" width="56" height="6" rx="3"/><rect x="52" y="-5.6" width="32" height="11.2" rx="5.6"/><circle r="8"/>`;

/* ───────── volume scale ───────── */
export function buildTicks(n = 11, from = -135, to = 135) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180;
    const major = i % 5 === 0 || i === n - 1;
    const r1 = 49, r2 = major ? 57 : 53.5;
    const x1 = Math.sin(a) * r1, y1 = -Math.cos(a) * r1, x2 = Math.sin(a) * r2, y2 = -Math.cos(a) * r2;
    s += `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke="#2b2926" stroke-width="${major ? 2.4 : 1.7}" stroke-linecap="round"/>`;
    s += `<path d="M${f(x1 + 0.7)} ${f(y1 + 0.9)}L${f(x2 + 0.7)} ${f(y2 + 0.9)}" stroke="#fff" stroke-opacity=".35" stroke-width=".8" stroke-linecap="round"/>`;
  }
  return s;
}

export const PIVOT = P;
export const REST_ANGLE = THETA_REST;
