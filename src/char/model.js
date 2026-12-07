// Procedural skinned "Wobbler" jelly character: one SkinnedMesh, one draw call, limbs welded to the body via skin weights.
import * as THREE from 'three';
import { PhysMat, TIER } from '../gfx/tier.js';
import { SHADOW_LAYER } from '../gfx/renderer.js';
import { smoothstep, lerp } from '../core/utils.js';

// ---------- Body profile (tall jelly bean / egg) ----------
// Body runs from y=0.24 (bottom, just above the feet) to y=1.52 (top of the dome).
const CY = 0.74, HB = 0.5, HT = 0.78;
function profileAt(s) {
  // s = sin(theta) in [-1, 1]
  const c = Math.sqrt(Math.max(0, 1 - s * s));
  const H = s < 0 ? HB : HT;
  const y = CY + H * s;
  const R = lerp(0.47, 0.375, smoothstep(-0.2, 1.0, s));
  const r = R * Math.pow(c, 0.7);
  return { r, y };
}
// Old (squat) body spanned 0.24..1.04; mapY converts those reference heights onto the tall body
export const BODY_BOT = CY - HB;
const REF_H = 0.8;
export const Y_SCALE = (CY + HT - BODY_BOT) / REF_H;
export function mapY(y) { return BODY_BOT + (y - 0.24) * Y_SCALE; }
function makeProfile(N) {
  const out = [];
  for (let i = 0; i <= N; i++) {
    const th = -Math.PI / 2 + (i / N) * Math.PI;
    const p = profileAt(Math.sin(th));
    out.push(new THREE.Vector2(Math.max(p.r, 0.0005), p.y));
  }
  return out;
}
const PROFILE = makeProfile(44);
export function bodyRadiusAt(y) {
  if (y <= PROFILE[0].y) return 0;
  for (let i = 1; i < PROFILE.length; i++) {
    const a = PROFILE[i - 1], b = PROFILE[i];
    if (y <= b.y) return lerp(a.x, b.x, (y - a.y) / (b.y - a.y));
  }
  return 0;
}
export const BODY_TOP = CY + HT;

// ---------- Bones ----------
export const BONES = ['root', 'pelvis', 'body', 'spine', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const BI = Object.fromEntries(BONES.map((n, i) => [n, i]));

const ARM = {};
for (const s of [1, -1]) {
  const P0 = new THREE.Vector3(0.25 * s, mapY(0.64), 0.0);
  const dir = new THREE.Vector3(0.9 * s, -0.45, 0.04).normalize();
  const pivot = P0.clone().addScaledVector(dir, 0.15);
  const elbow = pivot.clone().addScaledVector(dir, 0.18);
  const wrist = pivot.clone().addScaledVector(dir, 0.34);
  const hand = wrist.clone().addScaledVector(dir, 0.07);
  ARM[s] = { P0, dir, pivot, elbow, wrist, hand };
}
const LEG = {};
for (const s of [1, -1]) {
  LEG[s] = {
    top: new THREE.Vector3(0.17 * s, 0.44, 0),
    hip: new THREE.Vector3(0.17 * s, 0.33, 0),
    knee: new THREE.Vector3(0.17 * s, 0.22, 0),
    ankle: new THREE.Vector3(0.17 * s, 0.105, 0.0),
    foot: new THREE.Vector3(0.17 * s, 0.078, 0.045),
  };
}

export const HEAD_Y = mapY(0.78);
const BIND = {
  root: [0, 0, 0], pelvis: [0, 0.36, 0], body: [0, 0.36, 0], spine: [0, mapY(0.56), 0], head: [0, HEAD_Y, 0],
  armL: ARM[1].pivot.toArray(), foreL: ARM[1].elbow.toArray(), handL: ARM[1].wrist.toArray(),
  armR: ARM[-1].pivot.toArray(), foreR: ARM[-1].elbow.toArray(), handR: ARM[-1].wrist.toArray(),
  thighL: LEG[1].hip.toArray(), shinL: LEG[1].knee.toArray(), footL: LEG[1].ankle.toArray(),
  thighR: LEG[-1].hip.toArray(), shinR: LEG[-1].knee.toArray(), footR: LEG[-1].ankle.toArray(),
};
const PARENT = {
  pelvis: 'root', body: 'pelvis', spine: 'body', head: 'spine',
  armL: 'spine', foreL: 'armL', handL: 'foreL', armR: 'spine', foreR: 'armR', handR: 'foreR',
  thighL: 'pelvis', shinL: 'thighL', footL: 'shinL', thighR: 'pelvis', shinR: 'thighR', footR: 'shinR',
};

export function makeBones() {
  const bones = BONES.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
  for (const n of BONES) {
    const b = bones[BI[n]];
    const w = BIND[n];
    if (PARENT[n]) {
      const p = BIND[PARENT[n]];
      b.position.set(w[0] - p[0], w[1] - p[1], w[2] - p[2]);
      bones[BI[PARENT[n]]].add(b);
    } else b.position.set(w[0], w[1], w[2]);
  }
  const map = {};
  bones.forEach((b) => { map[b.name] = b; b.userData.rest = b.position.clone(); });
  return { bones, map };
}

// ---------- Geometry accumulation ----------
class Acc {
  constructor() { this.P = []; this.N = []; this.UV = []; this.PART = []; this.SI = []; this.SW = []; this.I = []; }
  addGeo(geo, part, weightFn) {
    const pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv;
    const base = this.P.length / 3;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
      this.P.push(v.x, v.y, v.z);
      this.N.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
      this.UV.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      this.PART.push(part);
      const w = weightFn(v, i);
      const idx = [0, 0, 0, 0], wt = [0, 0, 0, 0];
      let sum = 0;
      for (let k = 0; k < Math.min(4, w.length); k++) { idx[k] = BI[w[k][0]]; wt[k] = w[k][1]; sum += wt[k]; }
      for (let k = 0; k < 4; k++) wt[k] = sum > 0 ? wt[k] / sum : (k === 0 ? 1 : 0);
      this.SI.push(...idx); this.SW.push(...wt);
    }
    if (geo.index) { const ix = geo.index.array; for (let i = 0; i < ix.length; i++) this.I.push(ix[i] + base); }
    else for (let i = 0; i < pos.count; i++) this.I.push(base + i);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.UV, 2));
    g.setAttribute('part', new THREE.Float32BufferAttribute(this.PART, 1));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.SI, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.SW, 4));
    g.setIndex(this.I);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

function bodyWeights(v) {
  const y = v.y;
  const t1 = smoothstep(mapY(0.34), mapY(0.58), y);
  const t2 = smoothstep(mapY(0.6), mapY(0.84), y);
  return [['body', 1 - t1], ['spine', t1 * (1 - t2)], ['head', t1 * t2]];
}

// Tapered tube with rounded caps along a polyline/curve given by points (with radii)
export function tube(points, radii, radial = 16, capRings = 6, segMul = 1) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const segs = Math.max(Math.round(8 * segMul), Math.round(points.length * 6 * segMul));
  const frames = curve.computeFrenetFrames(segs, false);
  const P = [], N = [], UV = [], T = [], I = [];
  const rad = (t) => {
    const f = t * (radii.length - 1);
    const i = Math.min(radii.length - 2, Math.floor(f));
    return lerp(radii[i], radii[i + 1], f - i);
  };
  const rows = [];
  // start cap
  for (let k = 0; k < capRings; k++) {
    const phi = -Math.PI / 2 + (k / capRings) * (Math.PI / 2);
    rows.push({ t: 0, off: Math.sin(phi), sc: Math.cos(phi), cap: -1, phi });
  }
  for (let k = 0; k <= segs; k++) rows.push({ t: k / segs, off: 0, sc: 1, cap: 0 });
  for (let k = 1; k <= capRings; k++) {
    const phi = (k / capRings) * (Math.PI / 2);
    rows.push({ t: 1, off: Math.sin(phi), sc: Math.cos(phi), cap: 1, phi });
  }
  const pt = new THREE.Vector3(), tan = new THREE.Vector3(), nn = new THREE.Vector3(), bb = new THREE.Vector3();
  rows.forEach((row, ri) => {
    const ti = Math.round(row.t * segs);
    curve.getPointAt(row.t, pt);
    tan.copy(frames.tangents[ti]);
    nn.copy(frames.normals[ti]); bb.copy(frames.binormals[ti]);
    const r = rad(row.t);
    const center = pt.clone().addScaledVector(tan, row.off * r);
    // cone slope normal correction
    const dr = (rad(Math.min(1, row.t + 0.01)) - rad(Math.max(0, row.t - 0.01))) / (curve.getLength() * 0.02 + 1e-6);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const dir = nn.clone().multiplyScalar(Math.cos(a)).addScaledVector(bb, Math.sin(a));
      const p = center.clone().addScaledVector(dir, r * row.sc);
      let n;
      if (row.cap !== 0) n = dir.clone().multiplyScalar(Math.cos(row.phi)).addScaledVector(tan, Math.sin(row.phi)).normalize();
      else n = dir.clone().addScaledVector(tan, -dr).normalize();
      P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); UV.push(j / radial, ri / rows.length); T.push(row.t + row.off * 0.02);
    }
  });
  const W = radial + 1;
  for (let r = 0; r < rows.length - 1; r++) for (let j = 0; j < radial; j++) {
    const a = r * W + j, b = a + 1, c = a + W, d = c + 1;
    I.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  g.userData.t = T;
  return g;
}

function ellipsoid(center, radii, rot = null, ws = 22, hs = 16) {
  const g = new THREE.SphereGeometry(1, ws, hs);
  const m = new THREE.Matrix4().compose(center, rot || new THREE.Quaternion(), radii);
  g.applyMatrix4(m);
  return g;
}

export function surfacePoint(x, y, out = new THREE.Vector3(), push = 0) {
  const r = bodyRadiusAt(y);
  const z = Math.sqrt(Math.max(0, r * r - x * x));
  out.set(x, y, z);
  // normal
  const dy = 0.005;
  const dr = (bodyRadiusAt(y + dy) - bodyRadiusAt(y - dy)) / (2 * dy);
  const n = new THREE.Vector3(x, -dr * r, z).normalize();
  out.addScaledVector(n, push);
  return { p: out, n };
}

// Level of detail: 0 = close-up (full), 1 = mid distance, 2 = far away. Same attributes and skinning, so a
// SkinnedMesh can swap between them freely.
const LOD_SPEC = [
  { lathe: 64, prof: PROFILE, tube: 16, cap: 5, seg: 1, palm: [20, 14], thumb: [12, 10], shoe: [22, 14], eye: [30, 22], mouth: [14, 10] },
  { lathe: 28, prof: makeProfile(22), tube: 9, cap: 3, seg: 0.5, palm: [10, 7], thumb: [6, 5], shoe: [10, 7], eye: [14, 10], mouth: [8, 5] },
  { lathe: 14, prof: makeProfile(11), tube: 6, cap: 2, seg: 0.34, palm: [6, 4], thumb: [4, 3], shoe: [6, 4], eye: [8, 6], mouth: [4, 3] },
];
const SHARED_LODS = [];
export function getWobblerGeometry(detail = 0) {
  if (SHARED_LODS[detail]) return SHARED_LODS[detail];
  const D = LOD_SPEC[detail];
  const acc = new Acc();

  // Body (part 0) - lathe with seam at the back
  const body = new THREE.LatheGeometry(D.prof, D.lathe, Math.PI, Math.PI * 2);
  acc.addGeo(body, 0, bodyWeights);

  // Arms (part 4) + mitten hands (part 1)
  for (const s of [1, -1]) {
    const A = ARM[s];
    const side = s === 1 ? 'L' : 'R';
    const pts = [A.P0, A.pivot.clone().lerp(A.elbow, 0.5), A.elbow, A.wrist];
    const g = tube(pts, [0.098, 0.094, 0.086, 0.078], D.tube, D.cap, D.seg);
    acc.addGeo(g, 4, (v) => {
      const d = v.clone().sub(A.pivot).dot(A.dir);
      const t0 = smoothstep(-0.08, 0.03, d);
      const t1 = smoothstep(0.11, 0.2, d);
      return [['spine', 1 - t0], ['arm' + side, t0 * (1 - t1)], ['fore' + side, t0 * t1]];
    });
    // mitten: palm + thumb
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), A.dir.clone().multiplyScalar(s));
    const palm = ellipsoid(A.hand, new THREE.Vector3(0.108, 0.098, 0.1), q, D.palm[0], D.palm[1]);
    acc.addGeo(palm, 1, () => [['hand' + side, 1]]);
    const thumbC = A.hand.clone().add(new THREE.Vector3(-0.01 * s, 0.035, 0.078));
    const thumb = ellipsoid(thumbC, new THREE.Vector3(0.042, 0.05, 0.042), null, D.thumb[0], D.thumb[1]);
    acc.addGeo(thumb, 1, () => [['hand' + side, 1]]);
  }

  // Legs (part 5) + shoes (part 2)
  for (const s of [1, -1]) {
    const L = LEG[s];
    const side = s === 1 ? 'L' : 'R';
    const g = tube([L.top, L.hip, L.knee, L.ankle], [0.105, 0.1, 0.094, 0.088], D.tube, Math.min(4, D.cap), D.seg);
    acc.addGeo(g, 5, (v) => {
      const y = v.y;
      const tA = smoothstep(0.38, 0.31, y);
      const tB = smoothstep(0.25, 0.19, y);
      return [['body', 1 - tA], ['thigh' + side, tA * (1 - tB)], ['shin' + side, tA * tB]];
    });
    const shoe = ellipsoid(L.foot, new THREE.Vector3(0.118, 0.08, 0.165), null, D.shoe[0], D.shoe[1]);
    // flatten the sole a bit
    const p = shoe.attributes.position;
    for (let i = 0; i < p.count; i++) { if (p.getY(i) < 0.03) p.setY(i, lerp(p.getY(i), 0.03, 0.55)); }
    shoe.computeVertexNormals();
    acc.addGeo(shoe, 2, () => [['foot' + side, 1]]);
  }

  // Sprout curl on top (part 3)
  {
    const pts = [
      new THREE.Vector3(0, BODY_TOP - 0.06, -0.01),
      new THREE.Vector3(0, BODY_TOP + 0.05, 0.0),
      new THREE.Vector3(0.02, BODY_TOP + 0.13, 0.04),
      new THREE.Vector3(0.07, BODY_TOP + 0.15, 0.09),
      new THREE.Vector3(0.105, BODY_TOP + 0.11, 0.1),
    ];
    const g = tube(pts, [0.07, 0.06, 0.045, 0.034, 0.03], Math.max(5, D.tube - 2), D.cap, D.seg);
    acc.addGeo(g, 3, () => [['head', 1]]);
  }

  // Eyes (part 6): flattened ellipsoids hugging the face, planar UV for shader-drawn eyes
  for (const s of [1, -1]) {
    const ex = 0.158 * s, ey = mapY(0.748);
    const { p, n } = surfacePoint(ex, ey, new THREE.Vector3(), -0.034);
    const g = new THREE.SphereGeometry(1, D.eye[0], D.eye[1]);
    const uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * 0.5 + 0.5, pos.getY(i) * 0.5 + 0.5);
    // orientation: face along surface normal (softened tilt)
    const nn = n.clone(); nn.y *= 0.65; nn.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nn);
    g.applyMatrix4(new THREE.Matrix4().compose(p, q, new THREE.Vector3(0.112, 0.136, 0.072)));
    acc.addGeo(g, 6, bodyWeights);
  }

  // Mouth (part 7): conforming patch on the body surface
  {
    const nx = D.mouth[0], ny = D.mouth[1];
    const P = [], N = [], UV = [], I = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx * 2 - 1, v = j / ny * 2 - 1;
      const { p, n } = surfacePoint(u * 0.108, mapY(0.588) + v * 0.075, new THREE.Vector3(), 0.004);
      P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); UV.push(i / nx, j / ny);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      I.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    g.setIndex(I);
    acc.addGeo(g, 7, bodyWeights);
  }

  const geo = acc.build();
  geo.userData.shared = true;
  SHARED_LODS[detail] = geo;
  return geo;
}


// generous fixed bounds (covers dives, flails and hats) so skinned characters can be frustum culled cheaply
const WOB_BOUNDS = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0), 1.35);
const WOB_BOX = new THREE.Box3(new THREE.Vector3(-1.2, -0.5, -1.2), new THREE.Vector3(1.2, 2.2, 1.2));

// ---------- Jelly skin shader (pattern + procedural eyes/mouth + rim glow) ----------
const GLSL_COMMON = /* glsl */`
uniform vec3 uColA; uniform vec3 uColB; uniform vec3 uColC;
uniform vec3 uHand; uniform vec3 uFoot; uniform vec3 uSprout; uniform vec3 uIris;
uniform float uPattern; uniform float uScale; uniform float uTime;
uniform float uBlink; uniform float uHappy; uniform float uDizzy; uniform float uMouth; uniform float uAngry;
uniform float uBlush; uniform float uHideSprout; uniform float uGlitter; uniform float uEmis; uniform float uRim;
uniform float uRough; uniform float uMetal; uniform float uHit;
uniform vec2 uLook;
varying vec3 vObj; varying float vPart; varying vec2 vFaceUv;

float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn3(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i+vec3(0,0,0)), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm3(vec3 p){ return vn3(p)*0.55 + vn3(p*2.03)*0.28 + vn3(p*4.01)*0.17; }
float aas(float e, float x){ float w = max(fwidth(x), 1e-4) * 0.8; return smoothstep(e - w, e + w, x); }
vec3 hsv2rgb(vec3 c){ vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0/3.0, 1.0/3.0)) * 6.0 - 3.0); return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y); }
float dot2(vec2 v){ return dot(v,v); }
float sdHeart(vec2 p){
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}
float sdStar5(vec2 p, float r, float rf){
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-k1.x, k1.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0, 1);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}

vec3 skinPattern(vec3 p, inout vec3 em){
  float th = atan(p.x, p.z);
  float u = th / 6.28318 + 0.5;
  float y = p.y;
  int pat = int(uPattern + 0.5);
  float S = uScale;
  vec3 c = uColA;
  if (pat == 1) { c = mix(uColA, uColB, aas(0.5, fract(y * S * 4.0))); }
  else if (pat == 2) { c = mix(uColA, uColB, aas(0.5, fract(u * S * 10.0))); }
  else if (pat == 3) {
    vec2 g = vec2(u * S * 12.0, y * S * 6.0); g.x += floor(g.y) * 0.5;
    float d = length(fract(g) - 0.5);
    c = mix(uColB, uColA, aas(0.24, d));
  }
  else if (pat == 4) { c = mix(uColA, uColB, aas(0.69 + 0.025 * sin(th * 7.0), y)); }
  else if (pat == 5) { c = mix(mix(uColC, uColA, smoothstep(0.15, 0.55, y)), uColB, smoothstep(0.55, 1.05, y)); }
  else if (pat == 6) { vec2 g = floor(vec2(u * S * 10.0, y * S * 5.0)); c = mix(uColA, uColB, mod(g.x + g.y, 2.0)); }
  else if (pat == 7) { float f = fract(y * S * 3.0 + abs(fract(u * S * 8.0) - 0.5) * 0.7); c = mix(uColA, uColB, aas(0.5, f)); }
  else if (pat == 8) {
    float n = vn3(p * S * 9.0);
    c = mix(uColA, uColC, aas(0.6, n)); c = mix(c, uColB, aas(0.68, n));
  }
  else if (pat == 9) {
    float n = fbm3(p * 4.0 + vec3(0.0, uTime * 0.05, 0.0));
    c = mix(uColA, uColB, smoothstep(0.35, 0.75, n));
    c = mix(c, uColC, smoothstep(0.6, 0.9, fbm3(p * 7.0 + 3.0)) * 0.7);
    float st = step(0.975, h31(floor(p * 70.0)));
    float tw = 0.5 + 0.5 * sin(uTime * 6.0 + h31(floor(p * 70.0) + 2.0) * 30.0);
    em += vec3(st * tw * 2.0);
  }
  else if (pat == 10) {
    float n1 = vn3(p * S * 5.0), n2 = vn3(p * S * 5.0 + 17.0);
    c = uColA; c = mix(c, uColB, aas(0.55, n1)); c = mix(c, uColC, aas(0.62, n2));
  }
  else if (pat == 11) {
    float e = length(vec2(p.x / 0.31, (p.y - 0.46) / 0.3));
    float front = smoothstep(0.0, 0.08, p.z);
    c = mix(uColA, uColB, (1.0 - aas(1.0, e)) * front);
  }
  else if (pat == 12) { c = hsv2rgb(vec3(fract(y * S * 0.9 + 0.02), 0.62, 1.0)); }
  else if (pat == 13) { c = mix(uColA, uColB, aas(0.5, fract(u * S * 5.0 + y * S * 2.5))); }
  else if (pat == 14) {
    vec2 g = vec2(u * S * 10.0, y * S * 5.0); vec2 q = abs(fract(g) - 0.5);
    c = mix(uColB, uColA, aas(0.3, q.x + q.y));
  }
  else if (pat == 15) {
    vec2 g = vec2(u * S * 9.0, y * S * 5.0); g.x += floor(g.y) * 0.5;
    vec2 q = (fract(g) - 0.5) * 2.6; q.y += 0.55;
    c = mix(uColB, uColA, aas(0.0, sdHeart(q)));
  }
  else if (pat == 16) {
    float f = fract(u * S * 7.0 + vn3(p * 5.0) * 0.7 + y * 0.6);
    c = mix(uColA, uColC, aas(0.78, f));
    float e = length(vec2(p.x / 0.3, (p.y - 0.45) / 0.28));
    c = mix(c, uColB, (1.0 - aas(1.0, e)) * smoothstep(0.0, 0.1, p.z));
  }
  else if (pat == 17) {
    vec2 g = vec2(u * S * 8.0, y * S * 4.5); g.x += floor(g.y) * 0.5;
    vec2 q = (fract(g) - 0.5) * 2.4;
    c = mix(uColB, uColA, aas(0.0, sdStar5(q, 0.62, 0.45)));
  }
  else if (pat == 18) { float n = fbm3(p * S * 3.5); c = mix(uColA, uColB, aas(0.56, n)); }
  else if (pat == 19) {
    float n = abs(fbm3(p * S * 3.0) - 0.5);
    float crack = 1.0 - aas(0.05, n);
    c = mix(uColA, uColB, crack);
    em += uColB * crack * 1.6 * (0.7 + 0.3 * sin(uTime * 3.0 + p.y * 10.0));
  }
  else if (pat == 20) { c = mix(uColA, uColB, aas(0.0, p.x)); }
  else if (pat == 21) {
    float band = aas(0.43, y) - aas(0.52, y);
    c = mix(uColA, uColB, band);
    c = mix(c, uColC, aas(0.47, y) - aas(0.485, y));
  }
  else if (pat == 22) {
    vec2 g = vec2(u * S * 12.0, y * S * 9.0); g.x += floor(g.y) * 0.5;
    vec2 q = fract(g) - vec2(0.5, 0.0);
    float d = length(q * vec2(1.0, 1.3));
    c = mix(uColA, uColB, aas(0.42, d) * 0.6 + (1.0 - aas(0.36, d)) * 0.0);
    c = mix(c, uColC, smoothstep(0.42, 0.52, d) * 0.35);
  }
  else if (pat == 23) {
    vec3 cell = floor(p * 26.0);
    float h = h31(cell);
    vec3 f = fract(p * 26.0) - 0.5;
    float dash = step(0.82, h) * (1.0 - aas(0.18, length(f.xy * vec2(1.0, 2.6))));
    vec3 sc = hsv2rgb(vec3(h31(cell + 5.0), 0.7, 1.0));
    c = mix(uColA, uColB, aas(0.66 + 0.04 * sin(th * 9.0), y));
    c = mix(c, sc, dash * aas(0.66, y));
  }
  else if (pat == 24) {
    float a = aas(0.5, fract(u * S * 6.0)); float b = aas(0.5, fract(y * S * 3.0));
    c = mix(uColA, uColB, 0.5 * (a + b));
    c = mix(c, uColC, (aas(0.46, fract(u * S * 6.0)) - aas(0.54, fract(u * S * 6.0))) * 0.8);
  }
  return c;
}
`;

const VERT_PARS = /* glsl */`
attribute float part;
varying vec3 vObj; varying float vPart; varying vec2 vFaceUv;
`;

const FRAG_COLOR = /* glsl */`
#define BODY_BOT ${BODY_BOT.toFixed(4)}
#define Y_SCALE ${Y_SCALE.toFixed(4)}
#define CHEEK_Y ${mapY(0.635).toFixed(4)}
#include <color_fragment>
vec3 emAdd = vec3(0.0);
float roughO = -1.0;
float metalO = -1.0;
vec3 baseCol = uColA;
float isFace = 0.0;
vec3 refP = vec3(vObj.x, 0.24 + (vObj.y - BODY_BOT) / Y_SCALE, vObj.z);
if (vPart < 0.5 || (vPart > 3.5 && vPart < 5.5)) {
  baseCol = skinPattern(refP, emAdd);
  if (vPart < 0.5) {
    // blush cheeks
    vec3 q = vObj - vec3(sign(vObj.x) * 0.25, CHEEK_Y, 0.0);
    float bl = smoothstep(0.085, 0.0, length(q.xy * vec2(1.0, 1.15))) * step(0.15, vObj.z);
    baseCol = mix(baseCol, vec3(1.0, 0.45, 0.55), bl * uBlush);
  }
} else if (vPart < 1.5) { baseCol = uHand; }
else if (vPart < 2.5) {
  baseCol = uFoot;
  if (vObj.y < 0.026) { baseCol *= 0.72; }
  float lace = step(0.1, vObj.y) * step(0.11, vObj.z) * (1.0 - aas(0.012, abs(fract(vObj.z * 26.0) - 0.5) * 0.08));
  baseCol = mix(baseCol, vec3(1.0), lace * 0.0);
}
else if (vPart < 3.5) { if (uHideSprout > 0.5) discard; baseCol = uSprout; }
else if (vPart < 6.5) {
  isFace = 1.0;
  vec2 p = vFaceUv * 2.0 - 1.0;
  float r = length(p);
  float lidTop = 1.06 - 2.15 * uBlink - uAngry * (0.35 + 0.45 * p.x * sign(vObj.x));
  float lidBot = -1.06 + uHappy * (1.35 - 0.7 * p.x * p.x);
  if (p.y > lidTop || p.y < lidBot) {
    vec3 dummy = vec3(0.0);
    baseCol = skinPattern(refP, dummy) * 0.94;
    float edge = smoothstep(0.12, 0.0, abs(p.y - lidTop)) + smoothstep(0.12, 0.0, abs(p.y - lidBot));
    baseCol *= 1.0 - 0.45 * clamp(edge, 0.0, 1.0);
  } else {
    vec3 sclera = mix(vec3(1.0, 1.0, 1.0), vec3(0.8, 0.84, 0.95), smoothstep(0.5, 1.0, r));
    vec2 c = uLook * 0.26;
    vec2 q = (p - c) * vec2(1.0, 0.94);
    float d = length(q);
    vec3 col = sclera;
    float irisR = 0.6, pupR = 0.36;
    vec3 iris = mix(uIris * 1.7 + 0.05, uIris * 0.55, smoothstep(-0.55, 0.45, q.y));
    float ring = smoothstep(irisR - 0.1, irisR, d);
    iris = mix(iris, uIris * 0.35, ring);
    col = mix(col, iris, 1.0 - aas(irisR, d));
    float pupil = 1.0 - aas(pupR, d);
    if (uDizzy > 0.5) {
      float a = atan(q.y, q.x);
      float sp = aas(0.5, fract(a / 6.28318 * 1.0 + d * 3.0 - uTime * 2.5));
      pupil *= sp;
    }
    col = mix(col, vec3(0.015, 0.012, 0.03), pupil);
    float h1 = 1.0 - aas(0.16, length(q - vec2(-0.2, 0.25)));
    float h2 = 1.0 - aas(0.075, length(q - vec2(0.22, -0.2)));
    col = mix(col, vec3(1.0), max(h1, h2 * 0.95));
    emAdd += vec3(1.0) * max(h1, h2) * 0.35;
    float lidShade = smoothstep(0.32, 0.0, lidTop - p.y);
    col *= 1.0 - lidShade * 0.32;
    col *= mix(0.45, 1.0, aas(-0.93, -r));
    baseCol = col;
    roughO = 0.06; metalO = 0.0;
  }
}
else {
  isFace = 1.0;
  vec2 p = vFaceUv * 2.0 - 1.0;
  float o = uMouth;
  float yTop = 0.32 + 0.38 * p.x * p.x - 0.16 * o;
  float depth = (0.28 + o * 1.05) * (1.0 - p.x * p.x / 0.78);
  float yBot = yTop - depth;
  float wx = 0.86 - 0.1 * (1.0 - o);
  if (abs(p.x) > wx || p.y > yTop || p.y < yBot) discard;
  vec3 col = vec3(0.24, 0.035, 0.08);
  float tongueY = yBot + (0.12 + o * 0.42) * (1.0 - p.x * p.x / 0.4);
  col = mix(col, vec3(0.98, 0.42, 0.55), aas(0.0, tongueY - p.y));
  float edgeD = min(min(yTop - p.y, p.y - yBot), wx - abs(p.x));
  col *= mix(0.55, 1.0, smoothstep(0.0, 0.09, edgeD));
  // tooth
  if (o > 0.35 && p.y > yTop - 0.18 && abs(p.x - 0.18) < 0.16) col = vec3(1.0);
  baseCol = col;
  roughO = 0.35; metalO = 0.0;
}
baseCol = mix(baseCol, vec3(1.0, 0.25, 0.3), uHit * 0.5);
diffuseColor.rgb = baseCol;
`;

const FRAG_ROUGH = /* glsl */`
#include <roughnessmap_fragment>
roughnessFactor = roughO >= 0.0 ? roughO : uRough;
if (uGlitter > 0.0 && isFace < 0.5) {
  float gl = h31(floor(vObj * 160.0));
  roughnessFactor = mix(roughnessFactor, 0.05, step(0.7, gl) * uGlitter);
}
`;
const FRAG_METAL = /* glsl */`
#include <metalnessmap_fragment>
metalnessFactor = metalO >= 0.0 ? metalO : uMetal;
if (vPart > 0.5 && vPart < 2.5) metalnessFactor = min(metalnessFactor, 0.2);
`;
const FRAG_EMIS = /* glsl */`
#include <emissivemap_fragment>
{
  vec3 vdir = normalize(vViewPosition);
  float rim = pow(1.0 - clamp(dot(normal, vdir), 0.0, 1.0), 2.6);
  float body = 1.0 - isFace;
  totalEmissiveRadiance += diffuseColor.rgb * (rim * uRim * body + 0.035 * body + uEmis);
  totalEmissiveRadiance += emAdd;
  if (uGlitter > 0.0 && isFace < 0.5) {
    float gl = h31(floor(vObj * 160.0));
    float tw = 0.5 + 0.5 * sin(uTime * 5.0 + gl * 40.0 + dot(vdir, vec3(9.0)));
    totalEmissiveRadiance += vec3(step(0.93, gl) * tw * uGlitter * 1.4);
  }
}
`;

export function createSkinMaterial() {
  const u = {
    uColA: { value: new THREE.Color('#ff5fa2') }, uColB: { value: new THREE.Color('#ffffff') }, uColC: { value: new THREE.Color('#ffd23f') },
    uHand: { value: new THREE.Color('#ffffff') }, uFoot: { value: new THREE.Color('#ffffff') }, uSprout: { value: new THREE.Color('#ff5fa2') },
    uIris: { value: new THREE.Color('#2a1d4a') },
    uPattern: { value: 0 }, uScale: { value: 1 }, uTime: { value: 0 },
    uBlink: { value: 0 }, uHappy: { value: 0 }, uDizzy: { value: 0 }, uMouth: { value: 0 }, uAngry: { value: 0 },
    uBlush: { value: 0.6 }, uHideSprout: { value: 0 }, uGlitter: { value: 0 }, uEmis: { value: 0 }, uRim: { value: 0.35 },
    uRough: { value: 0.32 }, uMetal: { value: 0 }, uHit: { value: 0 },
    uLook: { value: new THREE.Vector2(0, 0) },
  };
  const mat = PhysMat({
    color: '#ffffff', roughness: 0.32, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.14,
    ...(TIER.sheen ? { sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff') } : {}), envMapIntensity: 1.0,
  }, TIER.skinPhys);
  mat.userData.u = u;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position; vPart = part; vFaceUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_COMMON)
      .replace('#include <color_fragment>', FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', FRAG_ROUGH)
      .replace('#include <metalnessmap_fragment>', FRAG_METAL)
      .replace('#include <emissivemap_fragment>', FRAG_EMIS);
  };
  mat.customProgramCacheKey = () => 'wobbler-skin-v2';
  return mat;
}

export function createWobblerMesh() {
  const geo = getWobblerGeometry();
  const mat = createSkinMaterial();
  const { bones, map } = makeBones();
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.add(bones[0]);
  mesh.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  mesh.bind(skeleton);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.boundingSphere = WOB_BOUNDS.clone();
  mesh.boundingBox = WOB_BOX.clone();
  mesh.frustumCulled = true;
  // Shadow stand-in: the low-poly LOD on the same skeleton, on a layer only the sun's shadow camera renders.
  // Shadow maps can't show the difference and it is ~12x fewer triangles than the full body.
  const shadow = new THREE.SkinnedMesh(getWobblerGeometry(2), mat);
  shadow.bind(skeleton, mesh.bindMatrix);
  shadow.layers.set(SHADOW_LAYER);
  shadow.castShadow = true; shadow.receiveShadow = false;
  shadow.boundingSphere = WOB_BOUNDS.clone();
  shadow.boundingBox = WOB_BOX.clone();
  mesh.add(shadow);
  return { mesh, shadow, bones: map, material: mat, u: mat.userData.u };
}
