/* GLSL for the 3D mascot (mascot-fur.js). Units are the old SVG's viewBox units: the body's centre is (0,0),
   +y is up, +z comes towards you. A body point (x,y) sits at SVG (x + 50, 66 - y). */

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
`;

/* shared camera: a very mild perspective, centred on the canvas */
const PROJECT = `
uniform vec4 uCam;   // centre x, centre y, half extent, eye distance
vec4 project(vec3 p) {
  float w = 1.0 - p.z / uCam.w;
  return vec4((p.x - uCam.x) / uCam.z, (p.y - uCam.y) / uCam.z, -p.z / 300.0 * w, w);
}`;

/* the lamp on the desk: warm key from the top left (same side as the scene's light), cool fill, amber rim */
const LIGHT = `
const vec3 KEY = vec3(-0.55, 0.66, 0.51), FILL = vec3(0.80, -0.20, 0.57), BACK = vec3(0.62, 0.56, -0.55);
vec3 toLin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 toSrgb(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
vec3 shade(vec3 albedo, vec3 n, float ao) {
  float key = clamp((dot(n, KEY) + 0.50) / 1.50, 0.0, 1.0);
  float fill = max(dot(n, FILL), 0.0);
  vec3 light = vec3(0.30, 0.25, 0.235) + vec3(1.14, 0.98, 0.79) * key * key + vec3(0.20, 0.23, 0.31) * fill;
  return albedo * light * ao;
}
float rimTerm(vec3 n) { return pow(1.0 - clamp(n.z, 0.0, 1.0), 2.3) * smoothstep(-0.35, 0.85, dot(n, BACK)); }
`;

/* what colour the coat is at any point of the body, and where no fur may grow */
const PAINT = `
uniform vec3 uBase, uTip, uDeep, uCream, uCreamTip, uInner, uBean, uBrowCol;
uniform sampler3D uNoise;
uniform float uBunny;                 // 1 in Priya mode: the lop-eared bunny, not Static
vec3 coat(float h) { return mix(mix(uDeep, uBase, smoothstep(0.0, 0.5, h)), uTip, smoothstep(0.5, 1.0, h)); }
vec3 pale(float h) { return mix(uCream * 0.90, uCreamTip, smoothstep(0.0, 1.0, h)); }
float blob(vec2 p, vec2 c, vec2 r, float a, float b) { return 1.0 - smoothstep(a, b, length((p - c) / r)); }
vec3 bodyColor(vec3 r, float h, out float groove) {
  vec2 f = r.xy;
  float front = smoothstep(-4.0, 16.0, r.z);
  float wob = (texture(uNoise, r / 61.0).r - 0.45) * 0.30;       // a ragged, hairy edge between the colours
  float muzzle = blob(f + wob * 9.0, vec2(0.0, -13.0), vec2(25.0, 17.5), 0.74, 1.10);
  float mask = blob(vec2(abs(f.x), f.y) + wob * 9.0, vec2(16.0, 18.0), vec2(16.5, 19.0), 0.72, 1.12);
  float blaze = blob(f + wob * 6.0, vec2(0.0, 6.0), vec2(5.5, 27.0), 0.55, 1.15);
  float belly = blob(f + wob * 7.0, vec2(0.0, -34.0), vec2(26.0, 19.0), 0.82, 1.08);
  float w = max(max(muzzle, belly), max(mask * 0.80, blaze * 0.70)) * front;
  w = clamp(w + uBunny * 0.22 * front, 0.0, 1.0);                                   // the bunny is cream all over her front
  vec3 c = coat(h);
  c = mix(c, c * vec3(0.76, 0.70, 0.66), smoothstep(26.0, 46.0, r.y) * mix(0.60, 0.16, uBunny));   // darker crown (barely, on the bunny)
  c *= 0.90 + 0.22 * texture(uNoise, r / 43.0 + 0.37).r;                            // mottling, like a real coat
  c = mix(c, pale(h), w);
  // the record on its tummy: fine grooves around the brass button (the bunny wears a heart charm instead)
  float d = length(f - vec2(0.0, -31.0));
  groove = smoothstep(0.24, 0.46, abs(fract(d / 3.7) - 0.5)) * smoothstep(6.5, 8.0, d) * (1.0 - smoothstep(16.0, 19.0, d)) * front * (1.0 - uBunny * 0.85);
  c = mix(c, c * vec3(0.74, 0.62, 0.52), groove * 0.85);
  return c;
}`;

export const FUR_VS = HEAD + PROJECT + `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNrm;
layout(location = 2) in vec3 aRest;   // what the fur pattern and paint are pinned to
layout(location = 3) in vec4 aData;   // x: fur length. tubes: y along, z front side. balls: yzw unit sphere
layout(location = 4) in vec3 aComb;   // which way the hair lies
uniform mat4 uModel;
uniform mat3 uNormal;
uniform float uLayers, uPuff, uTime, uBreeze;
uniform vec3 uDrift;
uniform vec4 uTouch;                  // x, y, strength, radius
uniform vec2 uStroke;
out vec3 vN, vRest;
out vec4 vData;
out float vH;
void main() {
  float h = uLayers > 0.5 ? float(gl_InstanceID + 1) / uLayers : 0.0;
  vec3 p = (uModel * vec4(aPos, 1.0)).xyz;
  vec3 n = normalize(uNormal * aNrm);
  vec3 comb = mat3(uModel) * aComb;
  float len = aData.x * uPuff;
  float h2 = h * h;
  if (uTouch.z > 0.001) {             // hair bends under a finger
    float f = smoothstep(uTouch.w, 0.0, length(p.xy - uTouch.xy)) * uTouch.z;
    p.xy += uStroke * f * len * h * 1.1;
    len *= 1.0 - f * 0.45;
  }
  p += n * len * h;
  p += comb * len * h2 * 0.72 + vec3(0.0, -0.30, 0.0) * len * h2;
  p += uDrift * len * h2 * 0.16;
  p += vec3(sin(uTime * 1.9 + aRest.y * 0.12 + aRest.x * 0.07), cos(uTime * 1.4 + aRest.x * 0.10), 0.0) * h2 * len * 0.07 * uBreeze;
  vN = n; vRest = aRest; vData = aData; vH = h;
  gl_Position = project(p);
}`;

export const FUR_FS = HEAD + LIGHT + PAINT + `
in vec3 vN, vRest;
in vec4 vData;
in float vH;
uniform int uPart;                    // 0 body, 1 ear, 2 arm, 3 paw, 4 foot, 5 tail, 6 chick
uniform vec4 uMouth;                  // open, width, smile, blush
uniform vec4 uBrow;                   // strength, lift, tilt (radians), monster
uniform float uShut;                  // 0 eyes open .. 1 shut
uniform float uTint, uPalm;
out vec4 o;

float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }

void main() {
  float h = vH;
  vec3 col;
  float grow = 1.0;                   // fur may only reach this high here (0 = bare skin)
  vec4 bare = vec4(0.0);              // painted on the skin: colour, amount

  if (uPart == 0) {
    float groove;
    col = bodyColor(vRest, h, groove);
    grow = 1.0 - groove * 0.62;
    if (vRest.z > 6.0) {
      vec2 s = vec2(vRest.x + 50.0, 66.0 - vRest.y);                         // SVG space: the face is laid out as before
      // blush
      float bl = max(blob(s, vec2(21.5, 67.0), vec2(8.5, 5.4), 0.35, 1.25), blob(s, vec2(78.5, 67.0), vec2(8.5, 5.4), 0.35, 1.25));
      col = mix(col, uBean, bl * clamp(uMouth.w + uBunny * 0.38, 0.0, 1.0));        // the bunny blushes even at rest
      // eye sockets
      float e = length((vec2(abs(vRest.x), vRest.y) - vec2(16.5, 19.0)) / vec2(11.6, 14.0));
      grow = min(grow, smoothstep(1.02, 1.42, e));
      col = mix(col, uBrowCol, (1.0 - smoothstep(0.98, 1.12, e)) * mix(0.48, 0.16, uBunny) * (1.0 - 0.6 * uShut));     // softer ring round shut eyes
      // nose bed
      grow = min(grow, smoothstep(0.85, 1.5, length((vRest.xy - vec2(0.0, -2.6)) / vec2(5.4, 4.0))));
      grow = min(grow, smoothstep(0.95, 1.55, length(vRest.xy - vec2(0.0, -31.0)) / 5.6));
      // brows
      if (uBrow.x > 0.01) {
        float side = s.x < 50.0 ? 1.0 : -1.0;
        vec2 c = vec2(side > 0.0 ? 34.0 : 66.0, 27.0 - uBrow.y * 5.0), d = s - c;
        float a = uBrow.z * side, ca = cos(a), sa = sin(a);
        vec2 q = vec2(d.x * ca + d.y * sa, -d.x * sa + d.y * ca);
        float bd = length(vec2(max(abs(q.x) - 6.5, 0.0), q.y * 1.15));
        float bw = (1.0 - smoothstep(1.9, 3.3, bd)) * clamp(uBrow.x, 0.0, 1.0);
        col = mix(col, uBrowCol * 0.62, bw);
        grow = min(grow, 1.0 - bw * 0.45);
      }
      // mouth
      float open = uMouth.x, sm = uMouth.z;
      float hw = (6.0 + uMouth.y * 7.0) * 0.80;
      float t = (s.x - (50.0 - hw)) / (2.0 * hw);
      float ink = 0.0, inside = 0.0;
      float opening = max(smoothstep(0.07, 0.20, open), smoothstep(0.86, 0.98, sm));   // a wide smile parts into a little grin
      float yc = 76.6 - sm * 2.4;
      if (opening > 0.0 && t > 0.0 && t < 1.0) {
        float k = 2.0 * t * (1.0 - t);
        float top = 76.0 - open * 1.5 - sm * 0.8, bot = 77.0 + (1.0 + open * 13.0) * 1.35 + max(sm, -0.2) * 4.0;
        float y1 = yc + k * (top - yc), y2 = yc + k * (bot - yc);
        float lo = min(y1, y2), hi = max(y1, y2);
        hi = lo + (hi - lo) * opening;
        inside = smoothstep(-0.55, 0.35, s.y - lo) * smoothstep(-0.55, 0.35, hi - s.y);
        ink = 1.0 - smoothstep(0.6, 1.5, min(abs(s.y - lo), abs(s.y - hi)));
        ink *= step(lo - 1.6, s.y) * step(s.y, hi + 1.6);
      }
      // closed mouth: a little cat "w" when content, a small arch when unhappy
      float shut = 1.0 - opening;
      if (shut > 0.0) {
        float line;
        if (sm > -0.15) {
          vec2 a = s - vec2(46.7, 74.2 - sm * 0.6), b = s - vec2(53.3, 74.2 - sm * 0.6);
          float ra = a.y > -0.5 ? abs(length(a) - 3.3) : 9.0, rb = b.y > -0.5 ? abs(length(b) - 3.3) : 9.0;
          line = min(min(ra, rb), seg(s, vec2(50.0, 70.6), vec2(50.0, 74.2 - sm * 0.6)));
        } else {
          float x = s.x - 50.0;
          line = abs(x) < 6.5 ? abs(s.y - (75.4 + x * x * 0.085 * -sm)) : 9.0;
          line = min(line, seg(s, vec2(50.0, 70.6), vec2(50.0, 75.4)));
        }
        ink = max(ink, (1.0 - smoothstep(0.55, 1.35, line)) * shut);
      }
      if (inside > 0.0) {
        vec3 mouth = vec3(0.30, 0.07, 0.07);
        float tongue = 1.0 - smoothstep(0.8, 1.1, length((s - vec2(50.0, 80.5 + open * 7.0)) / vec2(6.6, 4.4)));
        mouth = mix(mouth, vec3(0.93, 0.45, 0.50), tongue);
        float top = yc + 2.0 * t * (1.0 - t) * (76.0 - open * 1.5 - sm * 0.8 - yc);
        float fang = step(abs(abs(s.x - 50.0) - hw * 0.48), max(0.0, 2.3 - (s.y - top) * 0.45)) * step(s.y, top + 5.5) * step(top, s.y);
        mouth = mix(mouth, vec3(1.0, 0.97, 0.90), fang * step(0.3, uBrow.w));
        bare = vec4(mouth, inside);
      }
      if (ink > 0.0) bare = vec4(mix(bare.rgb, vec3(0.24, 0.10, 0.07), ink), max(bare.a, ink));
      grow = min(grow, 1.0 - clamp(bare.a * 1.6, 0.0, 1.0));
    }
  } else if (uPart == 1) {                        // ear: warm pink inside (the bunny's pink runs nearly the whole lop)
    float innerStatic = smoothstep(0.30, 0.72, vData.z) * smoothstep(0.08, 0.26, vData.y) * (1.0 - smoothstep(0.66, 0.88, vData.y));
    // the bunny's pink is a centre strip down the lop, cream at the edges, as in the prototype
    float innerBunny = smoothstep(0.35, 0.80, vData.z) * (1.0 - smoothstep(0.38, 0.72, abs(vData.w))) * smoothstep(0.10, 0.30, vData.y) * (1.0 - smoothstep(0.88, 0.99, vData.y));
    float inner = mix(innerStatic, innerBunny, uBunny);
    col = coat(h) * (1.0 - mix(0.34, 0.10, uBunny) * smoothstep(0.55, 1.0, vData.y)) * mix(vec3(1.0), vec3(1.03, 0.88, 0.90), uBunny);
    col = mix(col, uInner * (0.60 + 0.42 * smoothstep(0.10, 0.75, vData.y) + 0.16 * h), inner);
    grow = 1.0 - inner * 0.55;
  } else if (uPart == 2) {                        // arm, fading into a pale paw
    col = mix(coat(h) * vec3(0.86, 0.80, 0.76), pale(h), smoothstep(0.66, 0.90, vData.y));
  } else if (uPart == 3 || uPart == 4) {          // paw / foot with toe beans
    col = pale(h);
    vec2 q = uPart == 3 ? vData.yz : vec2(vData.y, vData.w);
    float line = 1.0 - smoothstep(0.035, 0.10, abs(abs(vData.y) - 0.34));       // two creases make three toes
    line *= uPart == 3 ? smoothstep(0.35, 0.62, vData.z) * smoothstep(0.0, 0.3, vData.w) : smoothstep(0.45, 0.72, vData.w) * smoothstep(-0.55, -0.15, vData.z);
    col = mix(col, uBrowCol, line * 0.42);
    grow = 1.0 - line * 0.55;
    float face = uPart == 3 ? smoothstep(0.10, 0.45, vData.w) : smoothstep(0.10, 0.45, -vData.z);
    if (uPalm > 0.01) {
      float pad = 1.0 - smoothstep(0.86, 1.08, length((q - vec2(0.0, -0.20)) / vec2(0.40, 0.33)));
      float toes = 0.0;
      for (int i = -1; i <= 1; i++) {
        vec2 c = vec2(float(i) * 0.42, i == 0 ? 0.46 : 0.34);
        toes = max(toes, 1.0 - smoothstep(0.80, 1.15, length((q - c) / vec2(0.17, 0.18))));
      }
      float bean = max(pad, toes) * face * uPalm;
      bare = vec4(uBean, bean);
      grow = min(grow, 1.0 - bean);
    }
  } else if (uPart == 5) {                        // tail with a cream tip
    float wob = (texture(uNoise, vRest / 37.0).r - 0.45) * 0.30;
    col = mix(coat(h), pale(h), smoothstep(0.60, 0.74, vData.y + wob));
  } else {                                        // dizzy chick
    col = vec3(1.0, 0.82, 0.24) * (0.8 + 0.25 * h);
  }

  col = mix(col, vec3(0.80, 0.16, 0.10) * (0.55 + 0.6 * h), uTint);

  float a = 1.0;
  if (h > 0.0) {
    if (h > grow) discard;
    float strand = texture(uNoise, vRest / 29.0).r;
    float cut = 0.10 + h * 0.74;
    a = smoothstep(cut - 0.11, cut + 0.11, strand) * (1.0 - 0.35 * h * h);
    if (a < 0.03) discard;
  } else if (bare.a > 0.0) {
    col = mix(col, bare.rgb, bare.a);
  }

  vec3 n = normalize(vN);
  float ao = h > 0.0 ? 0.70 + 0.42 * h : 0.70;
  if (h == 0.0) ao = mix(ao, 0.96, bare.a);
  ao *= 0.86 + 0.14 * smoothstep(-1.0, 0.35, n.y);             // the underside sits in its own shadow
  vec3 lit = shade(toLin(col), n, ao);
  lit += vec3(1.0, 0.62, 0.30) * rimTerm(n) * (0.14 + 0.55 * h * h) * (0.35 + 0.65 * toLin(col).r);
  float gloss = pow(max(reflect(-KEY, n).z, 0.0), 7.0);
  lit += vec3(1.0, 0.86, 0.66) * gloss * 0.10 * h;
  o = vec4(toSrgb(lit) * a, a);
}`;

/* fly-away hairs: a fine fuzz that breaks up the outline */
export const STRAND_VS = HEAD + PROJECT + PAINT + `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNrm;
layout(location = 2) in vec3 aRest;
layout(location = 3) in vec4 aData;   // x: length, y: 0..1 along the hair, z: jitter
layout(location = 4) in vec3 aComb;
uniform mat4 uModel;
uniform mat3 uNormal;
uniform float uPuff, uTime, uBreeze, uTint;
uniform vec3 uDrift;
uniform vec4 uTouch;
uniform vec2 uStroke;
out vec4 vCol;
${LIGHT}
void main() {
  float s = aData.y, len = aData.x * uPuff;
  vec3 p = (uModel * vec4(aPos, 1.0)).xyz;
  vec3 n = normalize(uNormal * aNrm);
  vec3 comb = mat3(uModel) * aComb;
  float f = smoothstep(uTouch.w, 0.0, length(p.xy - uTouch.xy)) * uTouch.z;
  p.xy += uStroke * f * len * s * 1.3;
  p += n * len * s + comb * len * s * s * 0.95 + vec3(0.0, -0.45, 0.0) * len * s * s + uDrift * len * s * s * 0.22;
  p += vec3(sin(uTime * 2.3 + aData.z * 30.0), cos(uTime * 1.8 + aData.z * 17.0), 0.0) * s * s * len * 0.12 * uBreeze;
  float groove;
  vec3 col = bodyColor(aRest, 1.0, groove);
  col = mix(col, vec3(0.85, 0.2, 0.12), uTint);
  vec3 lit = shade(toLin(col), n, 1.06) + vec3(1.0, 0.64, 0.32) * rimTerm(n) * 0.5;
  float a = (1.0 - s * 0.85) * 0.62;
  vec2 q = vec2(aRest.x + 50.0, 66.0 - aRest.y);
  if (aRest.z > 8.0 && (length((q - vec2(50.0, 76.0)) / vec2(17.0, 13.0)) < 1.0 || length((vec2(abs(aRest.x), aRest.y) - vec2(16.5, 19.0)) / vec2(16.0, 18.0)) < 1.0)) a = 0.0;
  vCol = vec4(toSrgb(lit) * a, a);
  gl_Position = project(p);
}`;
export const STRAND_FS = HEAD + `
in vec4 vCol;
out vec4 o;
void main() { if (vCol.a < 0.01) discard; o = vCol; }`;

export const MESH_VS = HEAD + PROJECT + `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNrm;
layout(location = 2) in vec3 aRest;
layout(location = 3) in vec4 aData;
uniform mat4 uModel;
uniform mat3 uNormal;
out vec3 vN, vRest;
out vec4 vData;
void main() {
  vec3 p = (uModel * vec4(aPos, 1.0)).xyz;
  vN = normalize(uNormal * aNrm); vRest = aRest; vData = aData;
  gl_Position = project(p);
}`;

export const SOLID_FS = HEAD + LIGHT + `
in vec3 vN, vRest;
in vec4 vData;
uniform vec3 uColor, uGlow;
uniform vec3 uSurf;                   // gloss strength, gloss tightness, metal
uniform vec4 uMat;                    // surface: kind (0 plain, 1 wood, 2 sunburst wood, 3 leather and cloth, 4 record, 5 glass), pattern scale, amount, opacity
uniform int uGrille;
out vec4 o;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
void main() {
  vec3 n = normalize(vN);
  vec3 base = toLin(uColor);
  float alpha = uMat.w, kind = uMat.x;
  vec3 q = vRest * uMat.y;
  if (uGrille == 1) base *= 0.55 + 0.45 * step(0.30, abs(fract(vData.z * 3.6) - 0.5)) * step(0.22, abs(fract(vData.y * 3.6) - 0.5)) + 0.2;
  if (kind > 0.5 && kind < 2.5) {                    // wood: long streaks of grain, a few darker growth lines
    float g = vn(vec3(q.x * 0.55, q.y * 0.07, q.z * 0.55)) * 2.2 + vn(vec3(q.x * 2.6, q.y * 0.35, q.z * 2.6)) * 0.7;
    float ring = abs(fract(g * 2.4) - 0.5) * 2.0;
    base *= (0.80 + 0.30 * ring) * (0.92 + 0.16 * vn(q * 3.1 + 7.0));
    if (kind > 1.5) base = mix(base * vec3(0.26, 0.10, 0.04), base * vec3(1.18, 1.0, 0.80), smoothstep(0.0, max(uMat.z, 0.05), vData.w));   // sunburst: dark edge, amber heart
  } else if (kind > 2.5 && kind < 3.5) {             // leather, cloth, rubber: a fine tooth that catches the light
    n = normalize(n + (vec3(vn(q * 5.0), vn(q * 5.0 + 11.0), vn(q * 5.0 + 23.0)) - 0.5) * uMat.z);
    base *= 0.88 + 0.24 * vn(q * 2.0);
  } else if (kind > 3.5 && kind < 4.5) {             // record: fine grooves with a sheen that turns
    float rr = length(vRest.xz) * uMat.y;
    base *= 0.74 + 0.26 * step(0.5, fract(rr * 1.7));
  }
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  float spec = pow(max(dot(r, KEY), 0.0), uSurf.y) * uSurf.x + pow(max(dot(r, BACK), 0.0), 6.0) * uSurf.x * 0.35;
  vec3 lit = shade(base, n, 1.0);
  if (uSurf.z > 0.0) {                // brass: bright sky above, dark desk below
    float env = smoothstep(-0.6, 0.9, r.y) * 1.25 + 0.20 + pow(max(dot(r, KEY), 0.0), 3.0) * 0.8;
    lit = mix(lit, base * env, uSurf.z);
  }
  lit += vec3(1.0, 0.94, 0.82) * spec + vec3(1.0, 0.62, 0.30) * rimTerm(n) * 0.35 + uGlow;
  if (kind > 4.5) alpha = clamp(alpha + pow(1.0 - clamp(n.z, 0.0, 1.0), 2.2) * 0.55 + spec * 0.9, 0.0, 1.0);   // glass: clear in the middle, bright at the edges and glints
  o = vec4(toSrgb(lit) * alpha, alpha);
}`;

/* the eyes: big, wet and alive. Lids follow the same numbers the mood system always produced */
export const EYE_FS = HEAD + LIGHT + `
in vec3 vN, vRest;                    // vRest.xy: -1..1 across the eye
uniform vec2 uLook;
uniform vec4 uLid;                    // cover, tilt (radians), lower lid, pupil size
uniform vec3 uLidCol, uDeep, uIris;
uniform float uDizzy, uTime, uMonster, uSide, uSpark, uJoy, uBunny;
uniform sampler3D uNoise;
out vec4 o;
void main() {
  vec2 p = vRest.xy;
  float r = length(p);
  if (vRest.z < -0.25) discard;
  vec2 look = uLook * vec2(0.17, 0.15);
  vec3 col = mix(vec3(1.0, 0.96, 0.90), vec3(0.74, 0.62, 0.55), smoothstep(0.55, 1.05, r));
  vec2 ip = (p - look) * vec2(1.0, 0.96);
  float d = length(ip);
  float iris = 1.0 - smoothstep(0.80, 0.85, d);
  vec3 ic = mix(uIris * 1.25, uIris * 0.28, smoothstep(-0.55, 0.45, ip.y));             // lamp light pools in the lower half
  ic = mix(ic, uIris * 0.20, smoothstep(0.60, 0.82, d));
  ic += uIris * 0.35 * smoothstep(0.75, 1.0, sin(atan(ip.y, ip.x) * 17.0) * 0.5 + 0.5) * smoothstep(0.42, 0.62, d) * (1.0 - smoothstep(0.62, 0.8, d));
  ic = mix(ic, vec3(0.95, 0.12, 0.05), uMonster * 0.85);
  col = mix(col, ic, iris);
  float pr = 0.47 * clamp(uLid.w, 0.45, 1.35);
  col = mix(col, vec3(0.05, 0.025, 0.02), 1.0 - smoothstep(pr - 0.035, pr + 0.035, d));
  if (uDizzy > 0.5) {                  // spirals for eyes
    float sp = smoothstep(0.35, 0.5, abs(fract(length(p) * 2.6 - atan(p.y, p.x) * uSide / 6.2831 - uTime * 1.6) - 0.5));
    col = mix(vec3(1.0, 0.96, 0.90), vec3(0.10, 0.05, 0.04), sp);
  }
  float open = 1.0 - step(0.5, uDizzy);
  // catchlights: what makes it look awake
  col = mix(col, vec3(1.0), (1.0 - smoothstep(0.215, 0.265, length((p - vec2(-0.30, 0.36) - look * 0.45) * vec2(1.0, 1.08)))) * open);
  col = mix(col, vec3(1.0), (1.0 - smoothstep(0.085, 0.125, length(p - vec2(0.31, -0.30) - look * 0.45))) * 0.92 * open);
  col += vec3(0.55, 0.30, 0.12) * (1.0 - smoothstep(0.05, 0.42, length((p - vec2(0.02, -0.56) - look * 0.6) * vec2(0.9, 1.9)))) * iris * open;
  if (uSpark > 0.0) {                  // star sparkle when thrilled
    vec2 q = p - vec2(0.34, 0.30) - look * 0.45;
    float star = max(1.0 - smoothstep(0.0, 0.035, abs(q.x) + abs(q.y) * 0.16), 1.0 - smoothstep(0.0, 0.035, abs(q.y) + abs(q.x) * 0.16));
    col = mix(col, vec3(1.0), star * uSpark * open);
  }
  vec3 n = normalize(vN);
  vec3 lit = toLin(col) * (0.80 + 0.28 * clamp(dot(n, KEY), 0.0, 1.0));
  float spec = pow(max(reflect(vec3(0.0, 0.0, -1.0), n).y * 0.6 + reflect(vec3(0.0, 0.0, -1.0), n).z * 0.2, 0.0), 8.0);
  lit += vec3(0.22) * spec * open;
  lit *= 1.0 - 0.28 * smoothstep(0.35, 1.0, p.y);                                       // shade under the upper lid

  // eyelids, in the same coordinates the flat mascot used (x +-10.5, y down +-13.5)
  float x = p.x * 10.5, y = -p.y * 13.5;
  float a = uLid.y * uSide, ca = cos(a), sa = sin(a);
  vec2 q = vec2(x * ca + y * sa, -x * sa + y * ca);
  float cover = mix(uLid.x, 1.0, uJoy);                 // petted or blissful: the lids slide shut into ^ ^
  float edge = -15.0 + cover * 29.0 + q.x * q.x * 0.022 * (1.0 - cover);
  float upper = 1.0 - smoothstep(edge - 0.6, edge + 0.6, q.y);
  float lowRy = max(uLid.z * 18.5, 0.001);
  float le = length(vec2(x / 15.0, (y - 15.0) / lowRy));
  float lower = uLid.z > 0.01 ? 1.0 - smoothstep(0.94, 1.06, le) : 0.0;
  float closed = smoothstep(0.86, 0.95, cover);
  float lid = max(max(upper, lower), closed);
  if (lid > 0.0) {
    float fuzz = texture(uNoise, vec3(p * 0.45, 0.31 * uSide)).r, fine = texture(uNoise, vec3(p * 1.25, 0.67)).r;
    vec3 skin = toLin(mix(uLidCol, vec3(0.96, 0.72, 0.74), uBunny * 0.45) * (0.70 + 0.34 * fuzz + 0.24 * fine));   // short velvet, not bare skin; a wash of pink shadow on the bunny
    vec3 lidLit = shade(skin, n, 0.98);
    float lash = max((1.0 - smoothstep(0.4, mix(1.7, 2.6, uBunny), abs(q.y - edge))) * upper * (1.0 - closed), uLid.z > 0.01 ? (1.0 - smoothstep(0.04, 0.13, abs(le - 1.0))) * step(0.3, lower) : 0.0);   // longer lashes on the bunny
    float shutY = mix(4.0 - x * x * 0.040, -1.5 + x * x * 0.075, uJoy);             // asleep the line smiles, delighted it arches
    float shutLine = 1.0 - smoothstep(1.0 + 0.3 * uJoy, 2.2 + 0.4 * uJoy, abs(y - shutY));
    lash = mix(lash, shutLine * step(abs(x), 9.4), closed);
    lidLit = mix(lidLit, toLin(uDeep * 0.30), clamp(lash, 0.0, 1.0));
    lit = mix(lit, lidLit, lid);
  }
  float alpha = 1.0 - smoothstep(0.965, 1.0, r);
  if (alpha < 0.02) discard;
  o = vec4(toSrgb(lit) * alpha, alpha);
}`;

export const SPRITE_VS = HEAD + PROJECT + `
uniform vec3 uCenter;
uniform vec2 uSize;
uniform float uRot;
out vec2 vUv;
void main() {
  vec2 q = vec2((gl_VertexID & 1) == 0 ? -1.0 : 1.0, (gl_VertexID & 2) == 0 ? -1.0 : 1.0);
  vUv = q;
  float c = cos(uRot), s = sin(uRot);
  vec2 r = mat2(c, s, -s, c) * (q * uSize);
  gl_Position = project(uCenter + vec3(r, 0.0));
}`;
export const SPRITE_FS = HEAD + `
in vec2 vUv;
uniform vec4 uColor;
uniform int uMode;                    // 0 soft shadow, 1 glow, 2 static spark, 3 heart
out vec4 o;
void main() {
  float r = length(vUv), a;
  if (uMode == 0) a = 1.0 - smoothstep(0.15, 1.0, r);
  else if (uMode == 1) a = pow(max(1.0 - r, 0.0), 2.2);
  else if (uMode == 3) {              // a plump little heart (the bunny's charm and the one over her head)
    vec2 p = vUv * vec2(1.12, 1.02); p.y += 0.22;
    float d = pow(p.x * p.x + p.y * p.y - 0.62, 3.0) - p.x * p.x * p.y * p.y * p.y;
    a = 1.0 - smoothstep(-0.015, 0.05, d);
    a *= 0.82 + 0.18 * smoothstep(0.6, -0.4, vUv.y);          // soft shading, lighter at the top
  }
  else a = max(max(1.0 - abs(vUv.x) * 9.0 - abs(vUv.y), 1.0 - abs(vUv.y) * 9.0 - abs(vUv.x)), max(1.0 - r * 3.2, 0.0));
  a = clamp(a, 0.0, 1.0) * uColor.a;
  o = vec4(uColor.rgb * a, a);
}`;
