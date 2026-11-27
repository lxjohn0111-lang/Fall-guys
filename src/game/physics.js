// Lightweight custom physics: kinematic/static colliders (box, cylinder, sphere), sphere-vs-collider resolution, raycasts.
import * as THREE from 'three';

const _v = new THREE.Vector3();
const _l = new THREE.Vector3();
const _c = new THREE.Vector3();
const _n = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _ro = new THREE.Vector3();
const _rd = new THREE.Vector3();

let _id = 0;
export class Collider {
  constructor(type, o = {}) {
    this.id = _id++;
    this.type = type; // 'box' | 'cyl' | 'sphere'
    this.pos = new THREE.Vector3();
    this.quat = new THREE.Quaternion();
    this.inv = new THREE.Quaternion();
    this.half = new THREE.Vector3(0.5, 0.5, 0.5);
    this.radius = 0.5; this.halfH = 0.5;
    this.vel = new THREE.Vector3();
    this.angVel = new THREE.Vector3();
    this.prevPos = new THREE.Vector3();
    this.prevQuat = new THREE.Quaternion();
    this.object = o.object || null; // Object3D to follow (kinematic)
    this.offset = o.offset || null; // local offset inside object
    this.offsetQuat = o.offsetQuat || null;
    this.dynamic = !!this.object;
    this.enabled = true;
    this.friction = o.friction ?? 1;
    this.bounce = o.bounce ?? 0;
    this.bouncePad = o.bouncePad || 0; // upward launch speed
    this.conveyor = o.conveyor || null; // Vector3 surface velocity
    this.knock = o.knock || 0;
    this.knockUp = o.knockUp ?? 0.35;
    this.slippery = !!o.slippery;
    this.hazard = !!o.hazard;
    this.solid = o.solid !== false; // trigger if false
    this.onContact = o.onContact || null;
    this.tag = o.tag || '';
    this.userData = o.userData || {};
    this.boundR = 1;
    if (type === 'box' && o.size) this.half.set(o.size[0] / 2, o.size[1] / 2, o.size[2] / 2);
    if (type === 'cyl') { this.radius = o.radius ?? 1; this.halfH = (o.height ?? 1) / 2; }
    if (type === 'sphere') this.radius = o.radius ?? 1;
    if (o.pos) this.pos.set(...o.pos);
    if (o.rot) this.quat.setFromEuler(new THREE.Euler(...o.rot));
    this.updateBound();
    this.inv.copy(this.quat).invert();
    this.prevPos.copy(this.pos); this.prevQuat.copy(this.quat);
    this.aabb = new THREE.Box3();
    this.updateAABB();
  }

  // is the collider's local up axis close to world up? (works for any yaw)
  upright() { const q = this.quat; return 1 - 2 * (q.x * q.x + q.z * q.z) > 0.7; }

  updateBound() {
    if (this.type === 'box') this.boundR = this.half.length();
    else if (this.type === 'cyl') this.boundR = Math.hypot(this.radius, this.halfH);
    else this.boundR = this.radius;
  }

  updateAABB() {
    const r = this.boundR;
    this.aabb.min.set(this.pos.x - r, this.pos.y - r, this.pos.z - r);
    this.aabb.max.set(this.pos.x + r, this.pos.y + r, this.pos.z + r);
  }

  // Pull transform from the followed Object3D and derive velocities
  sync(dt) {
    if (!this.object) return;
    this.prevPos.copy(this.pos); this.prevQuat.copy(this.quat);
    this.object.updateWorldMatrix(true, false);
    this.object.matrixWorld.decompose(_v, _q, _l);
    if (this.offset) { this.pos.copy(this.offset).applyMatrix4(this.object.matrixWorld); }
    else this.pos.copy(_v);
    this.quat.copy(_q);
    if (this.offsetQuat) this.quat.multiply(this.offsetQuat);
    this.inv.copy(this.quat).invert();
    if (dt > 0 && !this._fresh) {
      this.vel.subVectors(this.pos, this.prevPos).divideScalar(dt);
      _q2.copy(this.quat).multiply(_q.copy(this.prevQuat).invert());
      if (_q2.w < 0) { _q2.x = -_q2.x; _q2.y = -_q2.y; _q2.z = -_q2.z; _q2.w = -_q2.w; }
      const s = Math.sqrt(1 - Math.min(1, _q2.w * _q2.w));
      const ang = 2 * Math.acos(Math.min(1, _q2.w));
      if (s < 1e-5 || ang < 1e-6) this.angVel.set(0, 0, 0);
      else this.angVel.set(_q2.x / s, _q2.y / s, _q2.z / s).multiplyScalar(ang / dt);
      // teleports / snaps must never be treated as motion
      if (this.vel.lengthSq() > 45 * 45) this.vel.set(0, 0, 0);
      if (this.angVel.lengthSq() > 15 * 15) this.angVel.set(0, 0, 0);
    } else { this.vel.set(0, 0, 0); this.angVel.set(0, 0, 0); this._fresh = false; }
    this.updateAABB();
  }

  // surface velocity of a world point on this collider
  pointVel(p, out) {
    out.subVectors(p, this.pos);
    out.crossVectors(this.angVel, out).add(this.vel);
    if (this.conveyor) out.add(this.conveyor);
    return out;
  }

  // closest point & normal for a sphere at c with radius r. Returns penetration depth or -1
  contact(c, r, outN, outP) {
    _l.subVectors(c, this.pos).applyQuaternion(this.inv);
    let pen = -1;
    if (this.type === 'box') {
      const h = this.half;
      _c.set(Math.max(-h.x, Math.min(h.x, _l.x)), Math.max(-h.y, Math.min(h.y, _l.y)), Math.max(-h.z, Math.min(h.z, _l.z)));
      _v.subVectors(_l, _c);
      const d2 = _v.lengthSq();
      if (d2 > 1e-10) {
        if (d2 >= r * r) return -1;
        const d = Math.sqrt(d2);
        _n.copy(_v).divideScalar(d);
        pen = r - d;
      } else {
        // inside: push out along smallest axis
        const dx = h.x - Math.abs(_l.x), dy = h.y - Math.abs(_l.y), dz = h.z - Math.abs(_l.z);
        const dTop = h.y - _l.y;
        if (dTop < 0.9 && this.upright()) { _n.set(0, 1, 0); pen = dTop + r; _c.y = h.y; }
        else if (dy <= dx && dy <= dz) { _n.set(0, Math.sign(_l.y) || 1, 0); pen = dy + r; _c.y = _n.y * h.y; }
        else if (dx <= dz) { _n.set(Math.sign(_l.x) || 1, 0, 0); pen = dx + r; _c.x = _n.x * h.x; }
        else { _n.set(0, 0, Math.sign(_l.z) || 1); pen = dz + r; _c.z = _n.z * h.z; }
      }
    } else if (this.type === 'cyl') {
      const R = this.radius, H = this.halfH;
      const rad = Math.hypot(_l.x, _l.z);
      const inR = rad <= R, inH = Math.abs(_l.y) <= H;
      if (inR && inH) {
        const dSide = R - rad, dCap = H - Math.abs(_l.y);
        const dTop = H - _l.y;
        if (dTop < 0.9 && dTop < dSide + 0.6 && this.upright()) { _n.set(0, 1, 0); pen = dTop + r; _c.set(_l.x, H, _l.z); }
        else if (dCap < dSide) { _n.set(0, Math.sign(_l.y) || 1, 0); pen = dCap + r; _c.set(_l.x, _n.y * H, _l.z); }
        else { _n.set(_l.x / (rad || 1), 0, _l.z / (rad || 1)); pen = dSide + r; _c.set(_n.x * R, _l.y, _n.z * R); }
      } else {
        const k = inR ? 1 : R / rad;
        _c.set(_l.x * k, Math.max(-H, Math.min(H, _l.y)), _l.z * k);
        _v.subVectors(_l, _c);
        const d2 = _v.lengthSq();
        if (d2 >= r * r) return -1;
        const d = Math.sqrt(d2) || 1e-6;
        _n.copy(_v).divideScalar(d);
        pen = r - d;
      }
    } else {
      const d = _l.length();
      if (d >= this.radius + r) return -1;
      _n.copy(_l).divideScalar(d || 1);
      pen = this.radius + r - d;
      _c.copy(_n).multiplyScalar(this.radius);
    }
    outN.copy(_n).applyQuaternion(this.quat);
    if (outP) outP.copy(_c).applyQuaternion(this.quat).add(this.pos);
    return pen;
  }

  // Ray intersection in world space. Returns distance or -1. outN = world normal
  ray(o, d, maxT, outN) {
    _ro.subVectors(o, this.pos).applyQuaternion(this.inv);
    _rd.copy(d).applyQuaternion(this.inv);
    let t = -1;
    if (this.type === 'box') {
      const h = this.half;
      let tmin = -Infinity, tmax = Infinity, axis = -1, sign = 1;
      for (let i = 0; i < 3; i++) {
        const oi = _ro.getComponent(i), di = _rd.getComponent(i), hi = h.getComponent(i);
        if (Math.abs(di) < 1e-9) { if (oi < -hi || oi > hi) return -1; continue; }
        let t1 = (-hi - oi) / di, t2 = (hi - oi) / di;
        let s = -1;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; s = 1; }
        if (t1 > tmin) { tmin = t1; axis = i; sign = s; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return -1;
      }
      if (tmax < 0 || tmin > maxT) return -1;
      t = tmin >= 0 ? tmin : -1;
      if (t < 0) return -1;
      if (outN) { _n.set(0, 0, 0); _n.setComponent(axis, sign); outN.copy(_n).applyQuaternion(this.quat); }
    } else if (this.type === 'sphere') {
      const b = _ro.dot(_rd), c = _ro.lengthSq() - this.radius * this.radius;
      const disc = b * b - c;
      if (disc < 0) return -1;
      t = -b - Math.sqrt(disc);
      if (t < 0 || t > maxT) return -1;
      if (outN) outN.copy(_ro).addScaledVector(_rd, t).normalize().applyQuaternion(this.quat);
    } else {
      const R = this.radius, H = this.halfH;
      let best = Infinity, bn = null;
      // caps
      if (Math.abs(_rd.y) > 1e-9) {
        for (const s of [1, -1]) {
          const tc = (s * H - _ro.y) / _rd.y;
          if (tc >= 0 && tc < best) {
            const x = _ro.x + _rd.x * tc, z = _ro.z + _rd.z * tc;
            if (x * x + z * z <= R * R) { best = tc; bn = [0, s, 0]; }
          }
        }
      }
      const a = _rd.x * _rd.x + _rd.z * _rd.z;
      if (a > 1e-9) {
        const b = 2 * (_ro.x * _rd.x + _ro.z * _rd.z), c = _ro.x * _ro.x + _ro.z * _ro.z - R * R;
        const disc = b * b - 4 * a * c;
        if (disc >= 0) {
          const ts = (-b - Math.sqrt(disc)) / (2 * a);
          if (ts >= 0 && ts < best) {
            const y = _ro.y + _rd.y * ts;
            if (Math.abs(y) <= H) { best = ts; const x = _ro.x + _rd.x * ts, z = _ro.z + _rd.z * ts; bn = [x / R, 0, z / R]; }
          }
        }
      }
      if (best === Infinity || best > maxT) return -1;
      t = best;
      if (outN) outN.set(bn[0], bn[1], bn[2]).applyQuaternion(this.quat);
    }
    return t;
  }
}

const CELL = 6;
export class World {
  constructor() {
    this.colliders = [];
    this.dynamic = [];
    this.static = [];
    this.grid = new Map();
    this.zones = []; // {box: Box3, force: Vector3 | fn, onEnter, onStay}
    this._tmp = [];
    this._stamp = 0;
  }

  add(col) {
    this.colliders.push(col);
    if (col.dynamic) { this.dynamic.push(col); col._fresh = true; col.sync(0); }
    else { this.static.push(col); this._insert(col); }
    return col;
  }

  box(o) { return this.add(new Collider('box', o)); }
  cyl(o) { return this.add(new Collider('cyl', o)); }
  sphere(o) { return this.add(new Collider('sphere', o)); }

  remove(col) {
    const rm = (arr) => { const i = arr.indexOf(col); if (i >= 0) arr.splice(i, 1); };
    rm(this.colliders); rm(this.dynamic); rm(this.static);
    if (!col.dynamic) for (const [, list] of this.grid) { const i = list.indexOf(col); if (i >= 0) list.splice(i, 1); }
  }

  _key(x, z) { return x * 73856 + z; }
  _insert(col) {
    col.updateAABB();
    const x0 = Math.floor(col.aabb.min.x / CELL), x1 = Math.floor(col.aabb.max.x / CELL);
    const z0 = Math.floor(col.aabb.min.z / CELL), z1 = Math.floor(col.aabb.max.z / CELL);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const k = this._key(x, z);
      if (!this.grid.has(k)) this.grid.set(k, []);
      this.grid.get(k).push(col);
    }
  }

  syncDynamic(dt) { for (const c of this.dynamic) c.sync(dt); }

  // gather candidate colliders near point (radius r)
  query(p, r) {
    const out = this._tmp; out.length = 0;
    this._stamp++;
    const st = this._stamp;
    const x0 = Math.floor((p.x - r) / CELL), x1 = Math.floor((p.x + r) / CELL);
    const z0 = Math.floor((p.z - r) / CELL), z1 = Math.floor((p.z + r) / CELL);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const list = this.grid.get(this._key(x, z));
      if (!list) continue;
      for (const c of list) { if (c._stamp !== st) { c._stamp = st; out.push(c); } }
    }
    for (const c of this.dynamic) out.push(c);
    return out;
  }

  // Raycast against all colliders. Returns {t, n, col} or null
  raycast(o, d, maxT, filter) {
    let best = null;
    const n = new THREE.Vector3();
    const mid = _v.copy(o).addScaledVector(d, maxT * 0.5);
    const cand = this.query(mid, maxT * 0.5 + 1).slice();
    for (const c of cand) {
      if (!c.enabled || !c.solid) continue;
      if (filter && !filter(c)) continue;
      // bounding sphere reject
      _l.subVectors(c.pos, o);
      const proj = _l.dot(d);
      const perp2 = _l.lengthSq() - proj * proj;
      if (perp2 > c.boundR * c.boundR || proj < -c.boundR || proj > maxT + c.boundR) continue;
      const t = c.ray(o, d, best ? best.t : maxT, n);
      if (t >= 0 && (!best || t < best.t)) best = { t, n: n.clone(), col: c };
    }
    return best;
  }

  // Height of ground below point (x,z) starting from y. Returns {y, col, n} or null
  groundBelow(x, y, z, maxDrop = 30) {
    const hit = this.raycast(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0), maxDrop);
    if (!hit) return null;
    return { y: y - hit.t, col: hit.col, n: hit.n };
  }
}
