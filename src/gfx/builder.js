// Geometry builder: accumulates detailed parts per material and merges them into few draw calls
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { M } from './materials.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();

// cached primitive geometries (unit-ish) to clone from
const geoCache = new Map();
export function rbox(w, h, d, r = 0.12, seg = 3) {
  const k = `rb${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${r}_${seg}`;
  if (!geoCache.has(k)) {
    const rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    geoCache.set(k, new RoundedBoxGeometry(w, h, d, seg, Math.max(0.001, rr)));
  }
  return geoCache.get(k);
}

export function matrixFrom(pos, rot, scale) {
  _p.set(pos ? pos[0] : 0, pos ? pos[1] : 0, pos ? pos[2] : 0);
  if (rot && rot.isQuaternion) _q.copy(rot);
  else _q.setFromEuler(_e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0));
  if (typeof scale === 'number') _s.set(scale, scale, scale);
  else _s.set(scale ? scale[0] : 1, scale ? scale[1] : 1, scale ? scale[2] : 1);
  return _m.compose(_p, _q, _s);
}

// Box-project UVs in world units so textures tile with consistent density
export function boxUV(geo, scale = 0.5) {
  const pos = geo.attributes.position, nrm = geo.attributes.normal;
  const uv = geo.attributes.uv || new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (ny >= nx && ny >= nz) uv.setXY(i, x * scale, z * scale);
    else if (nx >= nz) uv.setXY(i, z * scale, y * scale);
    else uv.setXY(i, x * scale, y * scale);
  }
  geo.setAttribute('uv', uv);
  uv.needsUpdate = true;
  return geo;
}

export class Builder {
  constructor() {
    this.parts = new Map();
    this.stack = [];
  }

  // Apply a parent transform to everything added inside fn
  group(pos, rot, fn) {
    const m = new THREE.Matrix4().copy(matrixFrom(pos, rot, null));
    if (this.stack.length) m.premultiply(this.stack[this.stack.length - 1]);
    this.stack.push(m);
    try { fn(); } finally { this.stack.pop(); }
    return this;
  }

  // geo: BufferGeometry (will be cloned). mat: material key or Material.
  add(geo, mat, pos, rot, scale, opts = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    }
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(matrixFrom(pos, rot, scale));
    if (opts.uvScale) boxUV(g, opts.uvScale);
    if (this.stack.length) g.applyMatrix4(this.stack[this.stack.length - 1]);
    const key = typeof mat === 'string' ? mat : mat.uuid;
    if (!this.parts.has(key)) this.parts.set(key, { mat: typeof mat === 'string' ? M(mat) : mat, geos: [], shadow: opts.shadow !== false });
    this.parts.get(key).geos.push(g);
    return this;
  }

  box(w, h, d, mat, pos, rot, r = 0.12, opts) { return this.add(rbox(w, h, d, r), mat, pos, rot, null, opts); }
  cyl(rt, rb, h, mat, pos, rot, seg = 24, opts) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg, 1), mat, pos, rot, null, opts); }
  sphere(r, mat, pos, scale, seg = 18, opts) { return this.add(new THREE.SphereGeometry(r, seg, Math.max(8, Math.floor(seg * 0.66))), mat, pos, null, scale, opts); }
  torus(R, r, mat, pos, rot, seg = 32, tube = 10, arc = Math.PI * 2, opts) { return this.add(new THREE.TorusGeometry(R, r, tube, seg, arc), mat, pos, rot, null, opts); }
  cone(r, h, mat, pos, rot, seg = 20, opts) { return this.add(new THREE.ConeGeometry(r, h, seg), mat, pos, rot, null, opts); }

  // Capsule-ish padded bar between two points
  bar(a, b, r, mat, opts) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    const g = new THREE.CapsuleGeometry(r, len, 6, 16);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    const mid = A.add(B).multiplyScalar(0.5);
    return this.add(g, mat, [mid.x, mid.y, mid.z], q, null, opts);
  }

  build(name = 'built', { castShadow = true, receiveShadow = true } = {}) {
    const group = new THREE.Group();
    group.name = name;
    for (const [, part] of this.parts) {
      if (!part.geos.length) continue;
      const merged = mergeGeometries(part.geos, false);
      part.geos.forEach((g) => g.dispose());
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, part.mat);
      mesh.castShadow = castShadow && part.shadow && !part.mat.transparent;
      mesh.receiveShadow = receiveShadow;
      if (part.mat.emissiveIntensity > 1.5) mesh.castShadow = false;
      group.add(mesh);
    }
    this.parts.clear();
    return group;
  }
}

export function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
  });
}
