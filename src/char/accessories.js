// Procedural accessories (hats, ears, horns...) built from detailed primitives with vertex colors.
// All coordinates are in head-bone space (head bone sits at y=0.78 of the bind pose).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bodyRadiusAt, BODY_TOP, tube, surfacePoint, HEAD_Y, mapY } from './model.js';

const TOP = BODY_TOP - HEAD_Y; // ~0.26
const rAt = (ly) => bodyRadiusAt(ly + HEAD_Y);

let mats = null;
function getMats() {
  if (mats) return mats;
  mats = {
    plastic: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    metal: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, metalness: 1.0, clearcoat: 0.4 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#e6f7ff', roughness: 0.04, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }),
  };
  return mats;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
class AB {
  constructor() { this.parts = { plastic: [], matte: [], metal: [], glass: [] }; this.spin = []; this.float = []; }
  add(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], kind = 'plastic', target = null) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    _q.setFromEuler(_e.set(rot[0], rot[1], rot[2]));
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    g.applyMatrix4(_m.compose(new THREE.Vector3(...pos), _q, new THREE.Vector3(...s)));
    const cnt = g.attributes.position.count;
    const ca = new Float32Array(cnt * 3);
    const c = new THREE.Color();
    for (let i = 0; i < cnt; i++) {
      if (typeof color === 'function') c.set(color(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)));
      else c.set(color);
      ca[i * 3] = c.r; ca[i * 3 + 1] = c.g; ca[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    (target || this.parts[kind]).push(g);
    return this;
  }
  sphere(r, color, pos, scale = 1, kind, seg = 18, target) { return this.add(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.7 | 0)), color, pos, [0, 0, 0], scale, kind, target); }
  sphereR(r, color, pos, rot, scale = 1, kind, seg = 18, target) { return this.add(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.7 | 0)), color, pos, rot, scale, kind, target); }
  cyl(rt, rb, h, color, pos, rot, kind, seg = 28, target) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg, 1), color, pos, rot, 1, kind, target); }
  cone(r, h, color, pos, rot, kind, seg = 20, target) { return this.add(new THREE.ConeGeometry(r, h, seg), color, pos, rot, 1, kind, target); }
  torus(R, r, color, pos, rot, kind, arc = Math.PI * 2, scale = 1, target) { return this.add(new THREE.TorusGeometry(R, r, 12, 40, arc), color, pos, rot, scale, kind, target); }
  box(w, h, d, color, pos, rot, kind, target) { return this.add(new THREE.BoxGeometry(w, h, d), color, pos, rot, 1, kind, target); }
  lathe(pts, color, pos, rot, kind, seg = 36, target) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg), color, pos, rot, 1, kind, target); }
  horn(points, radii, color, kind) { return this.add(tube(points.map((p) => new THREE.Vector3(...p)), radii, 12, 4), color, [0, 0, 0], [0, 0, 0], 1, kind); }

  build() {
    const M = getMats();
    const group = new THREE.Group();
    for (const kind of Object.keys(this.parts)) {
      const arr = this.parts[kind];
      if (!arr.length) continue;
      const geo = mergeGeometries(arr, false);
      const mesh = new THREE.Mesh(geo, M[kind]);
      mesh.castShadow = kind !== 'glass';
      mesh.receiveShadow = kind !== 'glass';
      group.add(mesh);
    }
    for (const sp of this.spin) {
      const mesh = new THREE.Mesh(mergeGeometries(sp.geos, false), M[sp.kind || 'plastic']);
      mesh.position.set(...sp.pivot);
      mesh.castShadow = true;
      mesh.userData.spin = sp.speed;
      group.add(mesh);
    }
    for (const fl of this.float) {
      const mesh = new THREE.Mesh(mergeGeometries(fl.geos, false), M[fl.kind || 'plastic']);
      mesh.position.set(...fl.pivot);
      mesh.userData.float = true;
      mesh.userData.baseY = fl.pivot[1];
      group.add(mesh);
    }
    return group;
  }
}

const stripeFn = (a, b, f) => (x, y) => (Math.floor(y * f) % 2 ? a : b);

// Face anchor helpers (head-bone space)
function faceAt(x, worldY, push = 0) {
  const { p, n } = surfacePoint(x, worldY, new THREE.Vector3(), push);
  return { p: [p.x, p.y - HEAD_Y, p.z], n };
}

const DEFS = {
  crown(ab) {
    const y = TOP - 0.045, R = rAt(TOP - 0.06) + 0.035;
    ab.cyl(R, R * 0.96, 0.11, '#ffc63a', [0, y, 0], [0.12, 0, 0.06], 'metal', 32);
    ab.torus(R, 0.016, '#ffd96a', [0, y - 0.055, 0], [Math.PI / 2 + 0.12, 0, 0.06], 'metal');
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const px = Math.sin(a) * R, pz = Math.cos(a) * R;
      ab.cone(0.042, 0.13, '#ffc63a', [px, y + 0.11 + pz * 0.12, pz], [0.12, 0, 0.06], 'metal', 12);
      ab.sphere(0.024, '#fff3c4', [px * 1.02, y + 0.18 + pz * 0.12, pz * 1.02], 1, 'metal', 10);
      ab.sphere(0.026, ['#ff3355', '#3fd0ff', '#5ef2a0'][i % 3], [Math.sin(a) * (R + 0.01), y + pz * 0.12, Math.cos(a) * (R + 0.01)], [1, 1, 0.6], 'plastic', 12);
    }
  },
  tiara(ab) {
    const y = TOP - 0.07, R = rAt(TOP - 0.07) + 0.012;
    ab.torus(R, 0.014, '#e8ecf5', [0, y, 0.02], [Math.PI / 2 - 0.35, 0, 0], 'metal', Math.PI * 2);
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.32;
      ab.cone(0.022 + (i === 0 ? 0.012 : 0), 0.07 + (i === 0 ? 0.06 : 0), '#e8ecf5', [Math.sin(a) * R, y + 0.05 + Math.cos(a) * 0.06, Math.cos(a) * R * 0.95], [-0.35, 0, 0], 'metal', 10);
    }
    ab.sphere(0.03, '#ff5fa2', [0, y + 0.08, R * 0.98], [1, 1.2, 0.7], 'plastic', 14);
  },
  topHat(ab) {
    const y = TOP - 0.1;
    const g = (x, yy, z, rot) => [x, yy, z];
    ab.cyl(0.31, 0.31, 0.025, '#1d1d2e', [0, y, 0], [0, 0, 0.12], 'plastic', 40);
    ab.cyl(0.2, 0.19, 0.34, '#1d1d2e', g(0.02, y + 0.18, 0), [0, 0, 0.12], 'plastic', 36);
    ab.cyl(0.196, 0.196, 0.065, '#e6193c', [0.009, y + 0.05, 0], [0, 0, 0.12], 'plastic', 36);
    ab.cyl(0.2, 0.2, 0.012, '#2c2c44', [0.044, y + 0.35, 0], [0, 0, 0.12], 'plastic', 36);
  },
  cowboyHat(ab) {
    const y = TOP - 0.09;
    ab.lathe([[0.0, 0.0], [0.2, 0.0], [0.3, 0.01], [0.38, 0.05], [0.41, 0.09], [0.4, 0.1], [0.36, 0.07], [0.28, 0.04], [0.2, 0.03], [0.0, 0.03]], '#9a5a2e', [0, y, 0], [0.1, 0, 0], 'plastic', 40);
    ab.lathe([[0.0, 0.29], [0.08, 0.27], [0.15, 0.25], [0.2, 0.18], [0.21, 0.02], [0.0, 0.02]], '#a8653a', [0, y, 0], [0.1, 0, 0], 'plastic', 32);
    ab.cyl(0.212, 0.212, 0.05, '#4a2a18', [0, y + 0.05, 0], [0.1, 0, 0], 'plastic', 32);
    ab.sphere(0.022, '#ffc63a', [0, y + 0.055, 0.215], [1, 1, 0.5], 'metal', 10);
  },
  wizardHat(ab) {
    const y = TOP - 0.1;
    ab.cyl(0.36, 0.36, 0.022, '#3a2b8c', [0, y, 0], [0.05, 0, -0.08], 'plastic', 44);
    const pts = [[0.0, 0.62], [0.03, 0.56], [0.07, 0.45], [0.12, 0.32], [0.17, 0.18], [0.21, 0.04], [0.22, 0.0], [0.0, 0.0]];
    ab.horn([[0, y, 0], [0, y + 0.22, 0], [0.03, y + 0.42, -0.03], [0.12, y + 0.56, -0.1], [0.2, y + 0.55, -0.14]], [0.22, 0.15, 0.09, 0.045, 0.02], '#3a2b8c', 'plastic');
    ab.cyl(0.222, 0.222, 0.055, '#ffd23f', [0, y + 0.04, 0], [0.05, 0, -0.08], 'plastic', 36);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.3;
      ab.sphere(0.022, '#ffe680', [Math.sin(a) * 0.15, y + 0.12 + (i % 3) * 0.09, Math.cos(a) * 0.15], [1, 1, 0.5], 'plastic', 10);
    }
    void pts;
  },
  chefHat(ab) {
    const y = TOP - 0.06;
    ab.cyl(0.21, 0.2, 0.15, '#ffffff', [0, y + 0.05, 0], [0, 0, 0], 'matte', 32);
    const puffs = [[0, 0.22, 0], [0.11, 0.2, 0.06], [-0.11, 0.2, 0.06], [0.08, 0.2, -0.1], [-0.08, 0.2, -0.1], [0, 0.27, 0.0]];
    puffs.forEach((p) => ab.sphere(0.13, '#ffffff', [p[0], y + p[1], p[2]], 1, 'matte', 16));
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ab.cyl(0.012, 0.012, 0.14, '#ececf2', [Math.sin(a) * 0.205, y + 0.05, Math.cos(a) * 0.205], [0, 0, 0], 'matte', 6); }
  },
  pirateHat(ab) {
    const y = TOP - 0.07;
    ab.sphereR(0.22, '#1d1d2e', [0, y + 0.02, 0], [0, 0, 0], [1, 0.75, 1], 'plastic', 24);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2;
      ab.sphereR(0.2, '#1d1d2e', [Math.sin(a) * 0.17, y + 0.08, Math.cos(a) * 0.17], [0, a, 0], [1.4, 0.55, 0.35], 'plastic', 20);
      ab.torus(0.2, 0.012, '#ffc63a', [Math.sin(a) * 0.17, y + 0.08, Math.cos(a) * 0.17], [0, a, 0], 'metal', Math.PI, [1.4, 0.55, 1]);
    }
    ab.sphere(0.05, '#ffffff', [0, y + 0.1, 0.25], [1, 1, 0.45], 'plastic', 14);
    ab.box(0.09, 0.016, 0.01, '#ffffff', [0, y + 0.04, 0.255], [0, 0, 0.6], 'plastic');
    ab.box(0.09, 0.016, 0.01, '#ffffff', [0, y + 0.04, 0.255], [0, 0, -0.6], 'plastic');
  },
  vikingHelmet(ab) {
    const y = TOP - 0.17;
    ab.sphereR(0.31, '#9aa3b8', [0, y + 0.02, 0], [0, 0, 0], [1, 0.95, 1], 'metal', 28);
    ab.torus(0.31, 0.03, '#b88a3a', [0, y, 0], [Math.PI / 2, 0, 0], 'metal');
    ab.box(0.04, 0.32, 0.04, '#b88a3a', [0, y + 0.15, 0.22], [-0.6, 0, 0], 'metal');
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ab.sphere(0.018, '#e0c070', [Math.sin(a) * 0.335, y, Math.cos(a) * 0.335], 1, 'metal', 8); }
    for (const s of [1, -1]) {
      ab.horn([[0.25 * s, y + 0.06, 0], [0.38 * s, y + 0.12, 0.02], [0.46 * s, y + 0.28, 0.04], [0.45 * s, y + 0.43, 0.05]], [0.07, 0.06, 0.04, 0.012], '#fff1d6', 'plastic');
    }
  },
  propeller(ab) {
    const y = TOP - 0.12;
    const cols = ['#ff3355', '#ffd23f', '#3fd0ff', '#5ef2a0'];
    for (let i = 0; i < 4; i++) {
      const g = new THREE.SphereGeometry(0.255, 24, 12, i * Math.PI / 2, Math.PI / 2, 0, Math.PI / 2);
      ab.add(g, cols[i], [0, y, 0], [0, 0, 0], [1, 0.75, 1], 'plastic');
    }
    ab.sphereR(0.12, '#2b2d5c', [0, y + 0.02, 0.2], [0.4, 0, 0], [1.4, 0.2, 1], 'plastic', 16);
    ab.cyl(0.015, 0.015, 0.12, '#9aa3b8', [0, y + 0.24, 0], [0, 0, 0], 'metal', 8);
    const sp = { pivot: [0, y + 0.3, 0], geos: [], speed: 14, kind: 'plastic' };
    const tmp = new AB();
    tmp.sphere(0.03, '#ffd23f', [0, 0, 0], 1, 'plastic', 10, sp.geos);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2;
      tmp.sphereR(0.1, cols[i], [Math.cos(a) * 0.11, 0, Math.sin(a) * 0.11], [0.3, -a, 0], [1.2, 0.08, 0.35], 'plastic', 12, sp.geos);
    }
    ab.spin.push(sp);
  },
  bunnyEars(ab) {
    for (const s of [1, -1]) {
      const base = [0.1 * s, TOP - 0.03, -0.02];
      ab.sphereR(0.075, '#ffffff', [base[0] + 0.05 * s, base[1] + 0.2, base[2]], [0, 0, -0.25 * s], [1, 3.0, 0.6], 'plastic', 18);
      ab.sphereR(0.045, '#ff9cc4', [base[0] + 0.05 * s, base[1] + 0.2, base[2] + 0.03], [0, 0, -0.25 * s], [1, 3.4, 0.4], 'plastic', 14);
    }
  },
  catEars(ab, opt = {}) {
    const c = opt.color || '#ffb06b';
    for (const s of [1, -1]) {
      const p = [0.17 * s, TOP - 0.07, 0.03];
      ab.cone(0.09, 0.17, c, [p[0], p[1] + 0.07, p[2]], [0, 0, -0.32 * s], 'plastic', 4);
      ab.cone(0.05, 0.11, '#ff9cc4', [p[0] + 0.005 * s, p[1] + 0.06, p[2] + 0.04], [0, 0, -0.32 * s], 'plastic', 4);
    }
  },
  foxEars(ab) {
    for (const s of [1, -1]) {
      const p = [0.16 * s, TOP - 0.05, 0.0];
      ab.cone(0.095, 0.22, '#ff7a2e', [p[0] + 0.02 * s, p[1] + 0.1, p[2]], [0, 0, -0.3 * s], 'plastic', 4);
      ab.cone(0.035, 0.06, '#2b1a10', [p[0] + 0.06 * s, p[1] + 0.205, p[2]], [0, 0, -0.3 * s], 'plastic', 4);
      ab.cone(0.05, 0.13, '#ffffff', [p[0] + 0.02 * s, p[1] + 0.08, p[2] + 0.045], [0, 0, -0.3 * s], 'plastic', 4);
    }
  },
  bearEars(ab, opt = {}) {
    const c = opt.color || '#1e1e2a';
    for (const s of [1, -1]) {
      ab.sphereR(0.11, c, [0.21 * s, TOP - 0.05, 0.02], [0, 0, -0.5 * s], [1, 1, 0.55], 'plastic', 18);
      ab.sphereR(0.06, opt.inner || '#ffb3c8', [0.215 * s, TOP - 0.05, 0.06], [0, 0, -0.5 * s], [1, 1, 0.4], 'plastic', 14);
    }
  },
  mouseEars(ab) {
    for (const s of [1, -1]) {
      ab.sphereR(0.15, '#a8a8bc', [0.24 * s, TOP + 0.02, -0.02], [0, 0, -0.5 * s], [1, 1, 0.3], 'plastic', 22);
      ab.sphereR(0.1, '#ffb3c8', [0.245 * s, TOP + 0.02, 0.02], [0, 0, -0.5 * s], [1, 1, 0.25], 'plastic', 18);
    }
  },
  pigEars(ab) {
    for (const s of [1, -1]) ab.cone(0.08, 0.13, '#ff9cbc', [0.19 * s, TOP - 0.02, 0.06], [0.5, 0, -0.5 * s], 'plastic', 12);
  },
  pigSnout(ab) {
    const f = faceAt(0, mapY(0.665), 0.02);
    ab.cyl(0.07, 0.075, 0.06, '#ff9cbc', f.p, [Math.PI / 2 - 0.25, 0, 0], 'plastic', 24);
    for (const s of [1, -1]) ab.sphere(0.016, '#b84a6a', [f.p[0] + 0.026 * s, f.p[1] + 0.008, f.p[2] + 0.033], [1, 1.4, 0.5], 'plastic', 10);
  },
  devilHorns(ab, opt = {}) {
    const c = opt.color || '#c8102e';
    for (const s of [1, -1]) ab.horn([[0.13 * s, TOP - 0.06, 0.05], [0.18 * s, TOP + 0.04, 0.06], [0.2 * s, TOP + 0.12, 0.03], [0.17 * s, TOP + 0.18, -0.01]], [0.055, 0.042, 0.025, 0.006], c, 'plastic');
  },
  unicornHorn(ab) {
    ab.cone(0.06, 0.3, (x, y) => (Math.floor((y - TOP) * 30 + Math.atan2(x, 0.01) * 0.3) % 2 ? '#ffd96a' : '#fff3c4'), [0, TOP + 0.12, 0.08], [0.35, 0, 0], 'metal', 18);
    for (let i = 0; i < 4; i++) ab.torus(0.05 - i * 0.01, 0.008, '#ffe680', [0, TOP + 0.03 + i * 0.06, 0.05 + i * 0.022], [Math.PI / 2 + 0.35, 0, 0], 'metal');
    const mane = ['#ff8fc8', '#c9a8ff', '#9fe6ff', '#b0ffcf'];
    for (let i = 0; i < 4; i++) ab.sphere(0.07, mane[i], [0, TOP - 0.02 - i * 0.08, -0.12 - i * 0.07], [0.7, 1, 1.3], 'plastic', 14);
  },
  halo(ab) {
    const fl = { pivot: [0, TOP + 0.16, 0], geos: [], kind: 'metal' };
    const tmp = new AB();
    tmp.torus(0.17, 0.022, '#ffd96a', [0, 0, 0], [Math.PI / 2, 0, 0], 'metal', Math.PI * 2, 1, fl.geos);
    ab.float.push(fl);
  },
  flower(ab) {
    const c = [0.14, TOP - 0.02, 0.06];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      ab.sphereR(0.055, '#ff8fc8', [c[0] + Math.cos(a) * 0.065, c[1] + Math.sin(a) * 0.065, c[2]], [0, 0, a], [1.3, 0.75, 0.4], 'plastic', 12);
    }
    ab.sphere(0.04, '#ffd23f', [c[0], c[1], c[2] + 0.02], [1, 1, 0.6], 'plastic', 12);
    ab.sphereR(0.05, '#5ec44a', [c[0] - 0.06, c[1] - 0.07, c[2] - 0.02], [0, 0, 0.6], [1.6, 0.6, 0.3], 'plastic', 10);
  },
  bow(ab) {
    const c = [0.13, TOP - 0.01, 0.04];
    for (const s of [1, -1]) ab.sphereR(0.07, '#ff3d8b', [c[0] + 0.07 * s, c[1], c[2]], [0, 0, 0.3 * s], [1.3, 0.85, 0.5], 'plastic', 16);
    ab.sphere(0.035, '#ff1f70', c, [1, 1, 0.8], 'plastic', 12);
  },
  headphones(ab) {
    const y = mapY(0.76) - HEAD_Y;
    const R = bodyRadiusAt(HEAD_Y + y) + 0.03;
    ab.torus(R + 0.02, 0.028, '#2b2d5c', [0, y, 0], [0, 0, 0], 'plastic', Math.PI, [1, 1.08, 1]);
    for (const s of [1, -1]) {
      ab.cyl(0.11, 0.11, 0.08, '#3fd0ff', [R * s, y, 0], [0, 0, Math.PI / 2], 'plastic', 28);
      ab.cyl(0.085, 0.085, 0.1, '#2b2d5c', [(R - 0.01) * s, y, 0], [0, 0, Math.PI / 2], 'plastic', 24);
      ab.sphere(0.03, '#ffffff', [(R + 0.045) * s, y, 0], [0.5, 1, 1], 'plastic', 10);
    }
  },
  ninjaBand(ab) {
    const wy = mapY(0.935);
    const R = bodyRadiusAt(wy) + 0.012;
    ab.torus(R, 0.028, '#e6193c', [0, wy - HEAD_Y, 0], [Math.PI / 2, 0, 0], 'plastic', Math.PI * 2, [1, 1, 1.9]);
    ab.box(0.1, 0.06, 0.015, '#c0c8d8', [0, wy - HEAD_Y, R + 0.02], [0, 0, 0], 'metal');
    for (const s of [1, -1]) ab.sphereR(0.045, '#e6193c', [0.05 * s, wy - HEAD_Y - 0.1, -R - 0.03], [0.3, 0, 0.5 * s], [0.7, 2.6, 0.3], 'plastic', 12);
  },
  partyHat(ab) {
    const y = TOP - 0.02;
    ab.cone(0.13, 0.32, stripeFn('#ffd23f', '#9b6bff', 22), [0.04, y + 0.15, 0], [0, 0, -0.22], 'plastic', 24);
    ab.sphere(0.05, '#ff5fa2', [0.075, y + 0.31, 0], 1, 'plastic', 14);
    ab.torus(0.125, 0.018, '#ff5fa2', [0.005, y + 0.0, 0], [Math.PI / 2, 0, -0.22], 'plastic');
  },
  beanie(ab, opt = {}) {
    const c = opt.color || '#3a5bd9';
    const y = TOP - 0.18;
    const g = new THREE.SphereGeometry(0.31, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    ab.add(g, (x, yy) => (Math.floor(Math.atan2(x, 0.0001 + yy) * 0) ? c : c), [0, y, 0], [0, 0, 0], [1, 0.92, 1], 'matte');
    ab.torus(0.305, 0.045, opt.cuff || '#ffffff', [0, y + 0.01, 0], [Math.PI / 2, 0, 0], 'matte');
    ab.sphere(0.07, opt.pom || '#ffffff', [0, y + 0.31, 0], 1, 'matte', 14);
  },
  spaceHelmet(ab) {
    const g = new THREE.SphereGeometry(0.72, 40, 28);
    ab.add(g, '#ffffff', [0, mapY(0.58) - HEAD_Y, 0.02], [0, 0, 0], [1, 1.25, 1], 'glass');
    ab.torus(0.52, 0.05, '#e0e6f0', [0, mapY(0.3) - HEAD_Y, 0.0], [Math.PI / 2, 0, 0], 'plastic');
  },
  antennaBall(ab) {
    ab.cyl(0.012, 0.012, 0.22, '#9aa3b8', [0.12, TOP + 0.06, -0.02], [0, 0, -0.3], 'metal', 8);
    ab.sphere(0.04, '#ff3355', [0.155, TOP + 0.17, -0.02], 1, 'plastic', 12);
  },
  antennae(ab, opt = {}) {
    const c = opt.color || '#1a1a2e';
    for (const s of [1, -1]) {
      ab.horn([[0.08 * s, TOP - 0.03, 0.04], [0.11 * s, TOP + 0.1, 0.06], [0.17 * s, TOP + 0.2, 0.08]], [0.016, 0.014, 0.012], c, 'plastic');
      ab.sphere(0.04, c, [0.175 * s, TOP + 0.21, 0.08], 1, 'plastic', 12);
    }
  },
  robotAntenna(ab) {
    ab.cyl(0.07, 0.09, 0.05, '#7a8398', [0, TOP - 0.01, 0], [0, 0, 0], 'metal', 20);
    ab.cyl(0.014, 0.014, 0.2, '#c0c8d8', [0, TOP + 0.1, 0], [0, 0, 0], 'metal', 8);
    ab.sphere(0.045, '#ff3355', [0, TOP + 0.22, 0], 1, 'plastic', 14);
    for (const s of [1, -1]) {
      const by = mapY(0.74) - HEAD_Y, br = bodyRadiusAt(mapY(0.74));
      ab.cyl(0.06, 0.06, 0.06, '#7a8398', [(br + 0.01) * s, by, 0], [0, 0, Math.PI / 2], 'metal', 16);
      ab.cyl(0.025, 0.025, 0.08, '#ffd23f', [(br + 0.04) * s, by, 0], [0, 0, Math.PI / 2], 'plastic', 10);
    }
  },
  sharkFin(ab) {
    const g = new THREE.ConeGeometry(0.16, 0.34, 3);
    ab.add(g, '#6f8fb8', [0, TOP + 0.07, -0.07], [-0.35, Math.PI / 2, 0], [0.35, 1, 1.2], 'plastic');
  },
  dinoSpikes(ab, opt = {}) {
    const c = opt.color || '#ffd23f';
    for (let i = 0; i < 6; i++) {
      const wy = mapY(1.0 - i * 0.1);
      const r = bodyRadiusAt(wy);
      const ang = -0.1 - i * 0.12;
      ab.cone(0.06 - i * 0.004, 0.12, c, [0, wy - HEAD_Y + 0.02, -r + 0.01], [ang - 0.9 - i * 0.05, 0, 0], 'plastic', 4);
    }
  },
  leaf(ab) {
    ab.cyl(0.015, 0.02, 0.1, '#4a8a2a', [0, TOP + 0.03, 0], [0, 0, 0.2], 'plastic', 8);
    ab.sphereR(0.1, '#5ec44a', [0.08, TOP + 0.1, 0], [0, 0, -0.5], [1.6, 0.18, 0.8], 'plastic', 16);
  },
  cherryStem(ab) {
    ab.horn([[0, TOP - 0.02, 0], [0.02, TOP + 0.08, 0], [0.07, TOP + 0.15, -0.02]], [0.018, 0.015, 0.012], '#4a6a2a', 'plastic');
    ab.sphereR(0.07, '#5ec44a', [0.12, TOP + 0.13, -0.02], [0, 0, -0.4], [1.5, 0.2, 0.7], 'plastic', 14);
  },
  pumpkinStem(ab) {
    ab.cyl(0.04, 0.06, 0.12, '#5a7a2a', [0, TOP + 0.02, 0], [0.1, 0, 0.15], 'plastic', 10);
    ab.horn([[0.03, TOP + 0.04, 0], [0.12, TOP + 0.03, 0.05], [0.16, TOP + 0.09, 0.08], [0.12, TOP + 0.12, 0.05]], [0.012, 0.012, 0.01, 0.008], '#4a8a2a', 'plastic');
    ab.sphereR(0.08, '#4ab83a', [-0.1, TOP + 0.0, 0.04], [0, 0, 0.5], [1.4, 0.2, 0.9], 'plastic', 14);
  },
  strawHat(ab) {
    const y = TOP - 0.1;
    ab.lathe([[0.0, 0.0], [0.2, 0.0], [0.42, 0.02], [0.46, 0.05], [0.45, 0.06], [0.2, 0.03], [0, 0.03]], '#f2d27a', [0, y, 0], [0.08, 0, 0], 'matte', 44);
    ab.lathe([[0.0, 0.2], [0.14, 0.19], [0.2, 0.14], [0.21, 0.02], [0, 0.02]], '#f5da8a', [0, y, 0], [0.08, 0, 0], 'matte', 32);
    ab.cyl(0.212, 0.212, 0.05, '#ff5fa2', [0, y + 0.05, 0], [0.08, 0, 0], 'plastic', 32);
  },
  gradCap(ab) {
    const y = TOP - 0.06;
    const g = new THREE.SphereGeometry(0.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    ab.add(g, '#1d1d2e', [0, y - 0.05, 0], [0, 0, 0], [1, 0.6, 1], 'plastic');
    ab.box(0.5, 0.025, 0.5, '#1d1d2e', [0, y + 0.1, 0], [0.05, 0.6, 0], 'plastic');
    ab.sphere(0.02, '#ffd23f', [0, y + 0.115, 0], 1, 'plastic', 8);
    ab.cyl(0.008, 0.008, 0.2, '#ffd23f', [0.2, y + 0.02, 0.1], [0, 0, 0], 'plastic', 6);
    ab.cyl(0.025, 0.012, 0.06, '#ffd23f', [0.2, y - 0.09, 0.1], [0, 0, 0], 'plastic', 10);
  },
  santaHat(ab) {
    const y = TOP - 0.1;
    ab.horn([[0, y, 0], [0, y + 0.18, -0.02], [0.08, y + 0.3, -0.1], [0.2, y + 0.26, -0.2]], [0.27, 0.18, 0.08, 0.02], '#e6193c', 'matte');
    ab.torus(0.28, 0.06, '#ffffff', [0, y, 0], [Math.PI / 2, 0, 0], 'matte');
    ab.sphere(0.07, '#ffffff', [0.22, y + 0.24, -0.22], 1, 'matte', 14);
  },
  mohawk(ab) {
    const cols = ['#ff3d8b', '#ffd23f', '#3fd0ff', '#5ef2a0', '#9b6bff'];
    for (let i = 0; i < 5; i++) {
      const a = 0.9 - i * 0.45;
      const wy = HEAD_Y + Math.cos(a) * 0.26;
      ab.sphereR(0.06, cols[i], [0, Math.cos(a) * TOP + 0.08, Math.sin(a) * 0.22], [a, 0, 0], [0.4, 1.9, 0.8], 'plastic', 12);
      void wy;
    }
  },
  baseballCap(ab, opt = {}) {
    const c = opt.color || '#e6193c';
    const y = TOP - 0.16;
    const g = new THREE.SphereGeometry(0.3, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    ab.add(g, c, [0, y, 0], [0, 0, 0], [1, 0.8, 1], 'plastic');
    ab.sphereR(0.2, c, [0, y + 0.03, 0.3], [0.15, 0, 0], [1.1, 0.07, 0.8], 'plastic', 20);
    ab.sphere(0.03, '#ffffff', [0, y + 0.24, 0], 1, 'plastic', 10);
    ab.sphere(0.06, '#ffffff', [0, y + 0.12, 0.27], [1, 1, 0.3], 'plastic', 12);
  },
  frogEyes(ab) {
    for (const s of [1, -1]) {
      ab.sphere(0.1, '#6cd65a', [0.14 * s, TOP + 0.0, 0.07], 1, 'plastic', 18);
      ab.sphere(0.075, '#ffffff', [0.14 * s, TOP + 0.02, 0.12], [1, 1, 0.7], 'plastic', 16);
      ab.sphere(0.035, '#111122', [0.14 * s, TOP + 0.02, 0.17], [1, 1, 0.5], 'plastic', 12);
    }
  },
  sunglasses(ab) {
    for (const s of [1, -1]) {
      const f = faceAt(0.158 * s, mapY(0.75), 0.05);
      ab.sphereR(0.12, '#141428', f.p, [0, 0.35 * s, 0], [1.08, 0.82, 0.22], 'metal', 20);
    }
    const c = faceAt(0, mapY(0.78), 0.06);
    ab.box(0.09, 0.022, 0.02, '#141428', c.p, [0, 0, 0], 'metal');
    for (const s of [1, -1]) {
      const f = faceAt(0.3 * s, mapY(0.77), 0.02);
      ab.box(0.025, 0.022, 0.24, '#141428', [f.p[0], f.p[1], f.p[2] - 0.08], [0, 0.6 * s, 0], 'metal');
    }
  },
  mustache(ab) {
    for (const s of [1, -1]) {
      const f = faceAt(0.06 * s, mapY(0.655), 0.012);
      ab.sphereR(0.05, '#4a2a18', f.p, [0, 0.2 * s, 0.35 * s], [1.6, 0.6, 0.5], 'plastic', 14);
      ab.sphere(0.022, '#4a2a18', [f.p[0] + 0.07 * s, f.p[1] + 0.025, f.p[2] - 0.02], 1, 'plastic', 10);
    }
  },
  carrotNose(ab) {
    const f = faceAt(0, mapY(0.665), 0.0);
    ab.cone(0.035, 0.18, (x, y, z) => (Math.floor(z * 60) % 2 ? '#ff8a2e' : '#f07a1e'), [f.p[0], f.p[1], f.p[2] + 0.08], [Math.PI / 2, 0, 0], 'plastic', 14);
  },
  clownNose(ab) {
    const f = faceAt(0, mapY(0.665), 0.03);
    ab.sphere(0.06, '#ff2244', f.p, 1, 'plastic', 18);
  },
  duckBill(ab) {
    const f = faceAt(0, mapY(0.62), 0.03);
    ab.sphereR(0.1, '#ff9a2e', f.p, [0.15, 0, 0], [1.2, 0.35, 0.9], 'plastic', 18);
  },
  duckHat(ab) {
    const y = TOP - 0.02;
    ab.sphere(0.12, '#ffd23f', [0, y + 0.06, -0.02], [1.2, 0.8, 1.4], 'plastic', 18);
    ab.sphere(0.08, '#ffd23f', [0, y + 0.18, 0.08], 1, 'plastic', 16);
    ab.sphereR(0.045, '#ff8a2e', [0, y + 0.17, 0.17], [0, 0, 0], [1.2, 0.45, 1], 'plastic', 12);
    for (const s of [1, -1]) ab.sphere(0.014, '#111122', [0.04 * s, y + 0.21, 0.15], 1, 'plastic', 8);
    ab.cone(0.05, 0.08, '#ffd23f', [0, y + 0.12, -0.17], [-1.0, 0, 0], 'plastic', 10);
  },
  cowHorns(ab) { DEFS.devilHorns(ab, { color: '#fff1d6' }); },
  sailorCap(ab) {
    const y = TOP - 0.1;
    ab.cyl(0.24, 0.22, 0.1, '#ffffff', [0, y + 0.04, 0], [0, 0, 0.1], 'plastic', 32);
    ab.cyl(0.226, 0.226, 0.03, '#2b4ab9', [0, y + 0.03, 0], [0, 0, 0.1], 'plastic', 32);
    ab.sphere(0.035, '#e6193c', [0.016, y + 0.1, 0], [1, 0.6, 1], 'plastic', 12);
  },
  bowtie(ab) {
    const f = faceAt(0, mapY(0.46), 0.02);
    for (const s of [1, -1]) ab.cone(0.05, 0.1, '#e6193c', [f.p[0] + 0.05 * s, f.p[1], f.p[2]], [0, 0, Math.PI / 2 * s], 'plastic', 12);
    ab.sphere(0.028, '#c00f2a', f.p, 1, 'plastic', 10);
  },
};

const cache = new Map();
export function buildAccessory(id, opt) {
  const key = id + JSON.stringify(opt || {});
  if (cache.has(key)) return cache.get(key).clone();
  const fn = DEFS[id];
  if (!fn) return null;
  const ab = new AB();
  fn(ab, opt || {});
  const g = ab.build();
  cache.set(key, g);
  return g.clone();
}

export const ACCESSORY_IDS = Object.keys(DEFS);
