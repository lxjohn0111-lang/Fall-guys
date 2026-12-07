// Level base class + detailed obstacle prefabs
import * as THREE from 'three';
import { PhysMat } from '../gfx/tier.js';
import { Builder, rbox, disposeTree } from '../gfx/builder.js';
import { M } from '../gfx/materials.js';
import { World } from '../game/physics.js';
import { textTexture } from '../gfx/textures.js';
import { G } from '../core/globals.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const STATIC_CHUNK = (import.meta.env.DEV && +new URLSearchParams(location.search).get('chunk')) || 40;

export class Level {
  constructor(def) {
    this.def = def;
    this.root = new THREE.Group();
    this.root.name = 'level';
    this.world = new World();
    this.b = new Builder();
    this.updaters = [];
    this.path = [];
    this.spawns = [];
    this.checkpoints = [];
    this.killY = -9;
    this.seaY = -12;
    this.finishZone = null;
    this.zones = [];
    this.dangers = [];
    this.t = 0;
    this.started = false;
    this.bulbMeshes = [];
    this.introPath = null;
    this.center = V(0, 0, 0);
    this.radius = 120;
  }

  addUpdater(fn) { this.updaters.push(fn); }

  // dynamic sub-group with its own builder
  dyn(buildFn, parent = this.root) {
    const b = new Builder();
    buildFn(b);
    const g = b.build('dyn');
    const holder = new THREE.Group();
    holder.add(g);
    parent.add(holder);
    return holder;
  }

  finalize() {
    // static scenery is chunked so off-screen parts are culled; weaker devices skip its (costly) shadow casting
    const st = this.b.build('static', { chunk: STATIC_CHUNK, castShadow: G.gfx ? G.gfx.staticShadows : true });
    this.root.add(st);
  }

  update(dt, t) {
    this.t = t;
    for (let i = 0; i < this.updaters.length; i++) this.updaters[i](dt, t);
  }

  // zone checks for entities (wind, triggers)
  applyZones(e) {
    for (const z of this.zones) {
      if (z.enabled === false) continue;
      if (z.box.containsPoint(e.pos)) z.fn(e);
    }
  }

  dispose() {
    disposeTree(this.root);
    this.root.parent && this.root.parent.remove(this.root);
  }
}

// ---------- Prefabs ----------

// Floating platform with tiled top, bumper rim, light bulbs and underside supports
export function platform(L, o) {
  const { x = 0, y = 0, z = 0, w = 10, d = 10, h = 1.2, ry = 0 } = o;
  const top = o.top || 'tileWhite', side = o.side || 'stripePY', rim = o.rim || 'white';
  const b = o.builder || L.b;
  b.group([x, y, z], [0, ry, 0], () => {
    b.box(w, h, d, side, [0, -h / 2, 0], null, 0.28, { uvScale: 0.35 });
    b.box(w - 0.5, 0.16, d - 0.5, top, [0, 0.0, 0], null, 0.06, { uvScale: 0.25 });
    if (o.rimBars !== false) {
      const rr = 0.16;
      b.bar([-w / 2 + 0.2, 0.02, -d / 2 + 0.2], [w / 2 - 0.2, 0.02, -d / 2 + 0.2], rr, rim);
      b.bar([-w / 2 + 0.2, 0.02, d / 2 - 0.2], [w / 2 - 0.2, 0.02, d / 2 - 0.2], rr, rim);
      b.bar([-w / 2 + 0.2, 0.02, -d / 2 + 0.2], [-w / 2 + 0.2, 0.02, d / 2 - 0.2], rr, rim);
      b.bar([w / 2 - 0.2, 0.02, -d / 2 + 0.2], [w / 2 - 0.2, 0.02, d / 2 - 0.2], rr, rim);
    }
    if (o.bulbs !== false) {
      const bulb = o.bulbMat || 'bulb';
      const nx = Math.max(1, Math.floor(w / 2.4)), nz = Math.max(1, Math.floor(d / 2.4));
      for (let i = 0; i < nx; i++) {
        const px = -w / 2 + (i + 0.5) * (w / nx);
        b.sphere(0.13, bulb, [px, -h * 0.5, d / 2 + 0.02], [1, 1, 0.6], 10);
        b.sphere(0.13, bulb, [px, -h * 0.5, -d / 2 - 0.02], [1, 1, 0.6], 10);
        b.cyl(0.17, 0.17, 0.06, 'chrome', [px, -h * 0.5, d / 2 - 0.01], [Math.PI / 2, 0, 0], 12);
        b.cyl(0.17, 0.17, 0.06, 'chrome', [px, -h * 0.5, -d / 2 + 0.01], [Math.PI / 2, 0, 0], 12);
      }
      for (let i = 0; i < nz; i++) {
        const pz = -d / 2 + (i + 0.5) * (d / nz);
        b.sphere(0.13, bulb, [w / 2 + 0.02, -h * 0.5, pz], [0.6, 1, 1], 10);
        b.sphere(0.13, bulb, [-w / 2 - 0.02, -h * 0.5, pz], [0.6, 1, 1], 10);
      }
    }
    if (o.under !== false) {
      const n = Math.max(1, Math.round(Math.max(w, d) / 12));
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : (i / (n - 1) - 0.5);
        const px = w >= d ? t * (w - 4) : 0, pz = w >= d ? 0 : t * (d - 4);
        const R = Math.min(w, d) * 0.32;
        b.cyl(R, R * 0.25, 2.6, o.underMat || 'purple', [px, -h - 1.3, pz], null, 20);
        b.torus(R * 0.62, 0.12, 'white', [px, -h - 1.0, pz], [Math.PI / 2, 0, 0], 24, 8);
        b.sphere(R * 0.28, o.underMat || 'purple', [px, -h - 2.65, pz], [1, 0.8, 1], 14);
      }
    }
    // corner bolts
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.16, 0.16, 0.08, 'chrome', [sx * (w / 2 - 0.55), 0.1, sz * (d / 2 - 0.55)], null, 10);
  });
  if (o.collider !== false) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0));
    const col = L.world.box({ size: [w, h + 0.16, d], pos: [x, y - h / 2 + 0.08, z], friction: 1, slippery: o.slippery, tag: o.tag });
    col.quat.copy(q); col.inv.copy(q).invert(); col.updateAABB();
    return col;
  }
  return null;
}

// Simple ramp (sloped slab) from (x, y0, z0) to (x, y1, z1)
export function ramp(L, o) {
  const { x = 0, y0, y1, z0, z1, w = 10, h = 1.0 } = o;
  const dz = z1 - z0, dy = y1 - y0;
  const len = Math.hypot(dz, dy);
  const ang = -Math.atan2(dy, dz);
  const cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  const b = L.b;
  b.group([x, cy, cz], [ang, 0, 0], () => {
    b.box(w, h, len, o.side || 'stripePY', [0, -h / 2, 0], null, 0.25, { uvScale: 0.35 });
    b.box(w - 0.5, 0.14, len - 0.1, o.top || 'tileWhite', [0, 0, 0], null, 0.05, { uvScale: 0.25 });
    if (o.rails !== false) {
      b.bar([-w / 2 + 0.2, 0.15, -len / 2], [-w / 2 + 0.2, 0.15, len / 2], 0.18, o.rim || 'white');
      b.bar([w / 2 - 0.2, 0.15, -len / 2], [w / 2 - 0.2, 0.15, len / 2], 0.18, o.rim || 'white');
    }
  });
  const nrm = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(ang, 0, 0));
  const c = new THREE.Vector3(x, cy, cz).addScaledVector(nrm, -(h / 2 - 0.07));
  const col = L.world.box({ size: [w, h + 0.14, len], pos: [c.x, c.y, c.z], rot: [ang, 0, 0], conveyor: o.conveyor || null, slippery: o.slippery });
  return col;
}

export function rebuildGrid(world) {
  world.grid.clear();
  for (const c of world.static) world._insert(c);
}

// low wall / railing segment
export function wall(L, o) {
  const { x, y, z, w = 0.6, h = 1.2, d = 10, mat = 'foamPink', ry = 0 } = o;
  const b = o.builder || L.b;
  b.box(w, h, d, mat, [x, y + h / 2, z], [0, ry, 0], 0.25, { uvScale: 0.5 });
  b.box(w + 0.1, 0.14, d + 0.1, 'white', [x, y + h, z], [0, ry, 0], 0.07);
  if (o.collider !== false) {
    const col = L.world.box({ size: [w, h, d], pos: [x, y + h / 2, z], rot: [0, ry, 0] });
    return col;
  }
}

// Sweeping spinner with padded bars
export function spinner(L, o) {
  const { x, y, z, radius = 5, barH = 0.55, speed = 1.2, arms = 2, mat = 'foamPink', capMat = 'yellow', phase = 0 } = o;
  const hub = new THREE.Group();
  hub.position.set(x, y, z);
  L.root.add(hub);
  // static base
  const b = L.b;
  b.cyl(1.05, 1.25, 0.3, 'rubber', [x, y + 0.15, z], null, 32);
  b.torus(1.1, 0.07, 'chrome', [x, y + 0.3, z], [Math.PI / 2, 0, 0], 32, 8);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; b.cyl(0.07, 0.07, 0.06, 'chrome', [x + Math.cos(a) * 0.9, y + 0.33, z + Math.sin(a) * 0.9], null, 8); }
  // rotating part
  const rot = L.dyn((d) => {
    d.cyl(0.75, 0.85, barH + 0.6, 'stripeVPink', [0, (barH + 0.6) / 2 + 0.3, 0], null, 32);
    d.torus(0.8, 0.08, 'white', [0, 0.45, 0], [Math.PI / 2, 0, 0], 32, 8);
    d.torus(0.78, 0.08, 'white', [0, barH + 0.75, 0], [Math.PI / 2, 0, 0], 32, 8);
    d.sphere(0.8, capMat, [0, barH + 0.85, 0], [1, 0.55, 1], 24);
    d.sphere(0.22, 'bulbPink', [0, barH + 1.28, 0], 1, 12);
    for (let a = 0; a < arms; a++) {
      const ang = (a / arms) * Math.PI * 2;
      const cx = Math.cos(ang), cz = Math.sin(ang);
      const r0 = 0.6, r1 = radius;
      d.bar([cx * r0, barH, cz * r0], [cx * r1, barH, cz * r1], 0.3, mat);
      // stripe bands along the bar
      const n = Math.floor(radius / 1.2);
      for (let k = 1; k <= n; k++) {
        const rr = r0 + (r1 - r0) * (k / (n + 1));
        d.torus(0.31, 0.05, 'white', [cx * rr, barH, cz * rr], [0, -ang + Math.PI / 2, 0], 20, 6);
      }
      d.sphere(0.42, capMat, [cx * r1, barH, cz * r1], 1, 18);
      d.sphere(0.14, 'bulb', [cx * (r1 + 0.36), barH + 0.12, cz * (r1 + 0.36)], 1, 8);
    }
  }, hub);
  // colliders
  L.world.cyl({ radius: 0.85, height: barH + 1.4, pos: [x, y + (barH + 1.4) / 2, z], knock: 0 });
  for (let a = 0; a < arms; a++) {
    const ang = (a / arms) * Math.PI * 2;
    const mid = (radius + 0.6) / 2;
    const off = new THREE.Vector3(Math.cos(ang) * mid, barH, Math.sin(ang) * mid);
    const oq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -ang, 0));
    L.world.box({ size: [radius - 0.2, 0.62, 0.62], object: rot, offset: off, offsetQuat: oq, knock: o.knock ?? 12, knockUp: 0.45, hazard: true });
  }
  L.addUpdater((dt, t) => { rot.rotation.y = phase + t * speed * (o.accel ? 1 + t * o.accel : 1); });
  return rot;
}

// Pendulum hammer hanging from a gantry. Swings along X across the track.
export function hammer(L, o) {
  const { x, y, z, len = 5.5, amp = 1.1, speed = 1.6, phase = 0, span = 5, headMat = 'foamPink' } = o;
  const pivotY = y + len + 1.2;
  const b = L.b;
  // gantry posts (along x at both sides of the swing plane is z-plane) - posts at z +- 1.4
  for (const sz of [-1, 1]) {
    b.cyl(0.28, 0.34, pivotY - y + 0.3, 'stripeVCyan', [x, y + (pivotY - y) / 2, z + sz * 1.6], null, 20);
    b.cyl(0.45, 0.5, 0.25, 'rubber', [x, y + 0.12, z + sz * 1.6], null, 20);
    b.sphere(0.36, 'yellow', [x, pivotY + 0.25, z + sz * 1.6], 1, 16);
  }
  b.cyl(0.22, 0.22, 3.4, 'chrome', [x, pivotY, z], [Math.PI / 2, 0, 0], 16);
  b.cyl(0.38, 0.38, 0.4, 'purple', [x, pivotY, z], [Math.PI / 2, 0, 0], 20);
  const piv = new THREE.Group();
  piv.position.set(x, pivotY, z);
  L.root.add(piv);
  const arm = L.dyn((d) => {
    d.cyl(0.14, 0.14, len, 'chrome', [0, -len / 2, 0], null, 12);
    d.cyl(0.3, 0.3, 0.5, 'purple', [0, -0.1, 0], [Math.PI / 2, 0, 0], 16);
    // head: cylinder axis along X (swing direction) so flat faces hit
    const hy = -len;
    d.cyl(0.95, 0.95, 1.9, headMat, [0, hy, 0], [0, 0, Math.PI / 2], 32);
    for (const s of [-1, 1]) {
      d.cyl(0.98, 0.98, 0.16, 'white', [s * 0.75, hy, 0], [0, 0, Math.PI / 2], 32);
      d.cyl(0.7, 0.7, 0.12, 'yellow', [s * 1.0, hy, 0], [0, 0, Math.PI / 2], 28);
      d.cyl(0.32, 0.32, 0.12, 'white', [s * 1.05, hy, 0], [0, 0, Math.PI / 2], 20);
    }
    d.torus(0.97, 0.06, 'chrome', [0, hy, 0], [0, Math.PI / 2, 0], 32, 8);
    d.cyl(0.25, 0.25, 0.35, 'chrome', [0, hy + 0.95, 0], null, 12);
  }, piv);
  L.world.cyl({ radius: 0.95, height: 1.9, object: arm, offset: V(0, -len, 0), offsetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), knock: o.knock ?? 15, knockUp: 0.35, hazard: true });
  L.addUpdater((dt, t) => { arm.rotation.z = Math.sin(t * speed + phase) * amp; });
  void span;
  return arm;
}

// Bounce pad: launches players upward
export function bouncePad(L, o) {
  const { x, y, z, r = 1.3, power = 17, push = null } = o;
  const b = L.b;
  b.cyl(r + 0.25, r + 0.35, 0.3, 'purple', [x, y + 0.05, z], null, 32);
  b.torus(r + 0.15, 0.12, 'yellow', [x, y + 0.22, z], [Math.PI / 2, 0, 0], 36, 10);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.sphere(0.08, 'bulbCyan', [x + Math.cos(a) * (r + 0.15), y + 0.32, z + Math.sin(a) * (r + 0.15)], 1, 8); }
  const membrane = L.dyn((d) => {
    d.cyl(r, r, 0.12, 'bouncePad', [0, 0, 0], null, 32);
    // chevron arrows
    for (let k = 0; k < 3; k++) {
      d.box(0.5, 0.04, 0.12, 'white', [-0.18, 0.08, -0.4 + k * 0.4], [0, 0.6, 0], 0.02);
      d.box(0.5, 0.04, 0.12, 'white', [0.18, 0.08, -0.4 + k * 0.4], [0, -0.6, 0], 0.02);
    }
  });
  membrane.position.set(x, y + 0.24, z);
  if (push) membrane.rotation.y = Math.atan2(push.x, push.z);
  let squash = 0;
  const col = L.world.cyl({ radius: r, height: 0.4, pos: [x, y + 0.1, z], bouncePad: power, userData: { push }, tag: 'bounce' });
  col.onContact = (e, n) => { if (n.y > 0.5) squash = 1; };
  L.addUpdater((dt) => {
    squash = Math.max(0, squash - dt * 4);
    membrane.scale.y = 1 - Math.sin(squash * Math.PI) * 0.6;
    membrane.position.y = y + 0.24 - Math.sin(squash * Math.PI) * 0.1;
  });
  return col;
}

// Moving platform (translates along axis)
export function movingPlatform(L, o) {
  const { x, y, z, w = 4, d = 4, axis = 'x', amp = 4, speed = 1, phase = 0, h = 0.8 } = o;
  const holder = new THREE.Group();
  L.root.add(holder);
  const b = new Builder();
  platform({ b, world: null }, { builder: b, x: 0, y: 0, z: 0, w, d, h, top: o.top || 'tileYellow', side: o.side || 'stripeCW', collider: false, under: false, bulbMat: 'bulbCyan' });
  // thruster detail underneath
  b.cyl(0.6, 0.4, 0.5, 'chrome', [0, -h - 0.25, 0], null, 16);
  b.sphere(0.35, 'bulbCyan', [0, -h - 0.55, 0], 1, 12);
  holder.add(b.build('movplat'));
  const col = L.world.box({ size: [w, h + 0.16, d], object: holder, offset: V(0, -h / 2 + 0.08, 0) });
  L.addUpdater((dt, t) => {
    const s = Math.sin(t * speed + phase) * amp;
    holder.position.set(x + (axis === 'x' ? s : 0), y + (axis === 'y' ? s : 0), z + (axis === 'z' ? s : 0));
  });
  holder.position.set(x, y, z);
  return { holder, col };
}

// Rotating disc platform
export function rotDisc(L, o) {
  const { x, y, z, r = 5, speed = 0.5, h = 0.8, mat = 'radialPink' } = o;
  const holder = L.dyn((d) => {
    d.cyl(r, r, 0.2, mat, [0, -0.05, 0], null, 48);
    d.cyl(r + 0.05, r - 0.2, h, 'purple', [0, -h / 2 - 0.12, 0], null, 48);
    d.torus(r, 0.16, 'white', [0, 0.02, 0], [Math.PI / 2, 0, 0], 64, 10);
    const n = Math.floor(r * 2.2);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; d.sphere(0.12, 'bulb', [Math.cos(a) * r, -h / 2, Math.sin(a) * r], 1, 8); }
    d.cyl(0.7, 0.8, 0.3, 'yellow', [0, 0.1, 0], null, 24);
    d.cyl(0.6, 0.1, 2.5, 'purple', [0, -h - 1.4, 0], null, 16);
  });
  holder.position.set(x, y, z);
  L.world.cyl({ radius: r, height: h + 0.2, object: holder, offset: V(0, -h / 2 + 0.05, 0) });
  L.addUpdater((dt, t) => { holder.rotation.y = t * speed; });
  return holder;
}

// Rolling ball spawner down a slope (balls are dynamic spheres)
export function ballSpawner(L, o) {
  const { from, dir, count = 6, interval = 1.4, radius = 1.3, speed = 7, lifetime = 9, mats = ['dotsPink', 'dotsCyan', 'dotsYellow'] } = o;
  const balls = [];
  const geo = new THREE.SphereGeometry(radius, 28, 20);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, M(mats[i % mats.length]));
    m.castShadow = true; m.receiveShadow = true;
    m.visible = false;
    L.root.add(m);
    const holder = new THREE.Group(); L.root.add(holder);
    const col = L.world.sphere({ radius, object: holder, knock: o.knock ?? 13, knockUp: 0.45, hazard: true });
    col.enabled = false;
    balls.push({ m, holder, col, vel: new THREE.Vector3(), alive: false, age: 0 });
  }
  let timer = 0, idx = 0;
  const tmpN = new THREE.Vector3(), tmpP = new THREE.Vector3();
  L.addUpdater((dt) => {
    if (!L.started && !o.always) return;
    timer -= dt;
    if (timer <= 0) {
      timer = interval * (0.7 + Math.random() * 0.6);
      const bl = balls[idx++ % balls.length];
      bl.alive = true; bl.age = 0;
      bl.holder.position.set(from.x + (Math.random() - 0.5) * (o.spread || 6), from.y, from.z);
      bl.vel.copy(dir).multiplyScalar(speed * (0.8 + Math.random() * 0.4));
      bl.col.enabled = true; bl.m.visible = true; bl.col._fresh = true;
    }
    for (const bl of balls) {
      if (!bl.alive) continue;
      bl.age += dt;
      bl.vel.y -= 26 * dt;
      bl.holder.position.addScaledVector(bl.vel, dt);
      // collide with static world
      const cand = L.world.query(bl.holder.position, radius + 2);
      for (const c of cand) {
        if (c === bl.col || !c.enabled || !c.solid || c.dynamic) continue;
        const pen = c.contact(bl.holder.position, radius, tmpN, tmpP);
        if (pen > 0) {
          bl.holder.position.addScaledVector(tmpN, pen);
          const vn = bl.vel.dot(tmpN);
          if (vn < 0) bl.vel.addScaledVector(tmpN, -vn * 1.25);
        }
      }
      const hv = Math.hypot(bl.vel.x, bl.vel.z);
      if (hv > 0.01) {
        const axis = tmpN.set(bl.vel.z, 0, -bl.vel.x).normalize();
        bl.m.rotateOnWorldAxis(axis, (hv / radius) * dt);
      }
      bl.m.position.copy(bl.holder.position);
      if (bl.age > lifetime || bl.holder.position.y < L.killY - 4) { bl.alive = false; bl.col.enabled = false; bl.m.visible = false; bl.holder.position.set(0, -100, 0); }
    }
  });
  return balls;
}

// Start gate: lowers when the round starts
export function startGate(L, o) {
  const { x = 0, y = 0, z, w = 20 } = o;
  const b = L.b;
  const H = 7.4;
  for (const s of [-1, 1]) {
    b.box(1.2, H, 1.2, 'stripePY', [x + s * (w / 2 + 0.6), y + H / 2, z], null, 0.3, { uvScale: 0.4 });
    b.sphere(0.75, 'yellow', [x + s * (w / 2 + 0.6), y + H + 0.4, z], 1, 18);
    for (let k = 0; k < 4; k++) b.sphere(0.12, 'bulb', [x + s * (w / 2 + 0.6), y + 1 + k * 1.0, z + 0.62], [1, 1, 0.6], 8);
  }
  b.box(w + 2.4, 1.0, 1.0, 'purple', [x, y + H, z], null, 0.3);
  const n = Math.floor(w / 1.8);
  for (let i = 0; i < n; i++) b.sphere(0.14, i % 2 ? 'bulbPink' : 'bulb', [x - w / 2 + (i + 0.5) * (w / n), y + H - 0.1, z + 0.52], [1, 1, 0.6], 8);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: textTexture('READY?', { bg: '#7b5cff', border: '#ffd23f' }), toneMapped: false }));
  sign.position.set(x, y + H + 1.35, z - 0.01); sign.rotation.y = Math.PI;
  const sign2 = sign.clone(); sign2.position.z = z + 0.01; sign2.rotation.y = 0;
  L.root.add(sign, sign2);
  const gate = L.dyn((d) => {
    const pw = w / 4;
    for (let i = 0; i < 4; i++) {
      d.box(pw - 0.15, 3.6, 0.4, i % 2 ? 'foamPink' : 'foamYellow', [x - w / 2 + pw * (i + 0.5), y + 1.8, z], null, 0.15, { uvScale: 0.5 });
      d.sphere(0.35, 'white', [x - w / 2 + pw * (i + 0.5), y + 2.4, z + 0.25], [1, 1, 0.4], 14);
    }
  });
  const col = L.world.box({ size: [w, 3.6, 0.5], object: gate, offset: V(x, y + 1.8, z) });
  let open = 0;
  L.addUpdater((dt) => {
    if (L.started && open < 1) {
      open = Math.min(1, open + dt * 1.6);
      gate.position.y = -open * 4.2;
      if (open > 0.3) col.enabled = false;
    }
  });
  return gate;
}

// Finish arch with banner, confetti cannons and trigger
export function finishArch(L, o) {
  const { x = 0, y, z, w = 18 } = o;
  const b = L.b;
  const H = 7;
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      b.sphere(1.05, k % 2 ? 'white' : 'pink', [x + s * (w / 2 + 0.8), y + 0.7 + k * 0.95, z], [1, 0.62, 1], 20);
    }
    b.cyl(0.9, 1.2, 0.7, 'purple', [x + s * (w / 2 + 0.8), y + 0.35, z], null, 24);
    // confetti cannon
    b.cyl(0.35, 0.45, 1.2, 'yellow', [x + s * (w / 2 - 0.6), y + 0.8, z + 1.2], [0.4, 0, -s * 0.5], 16);
    b.torus(0.38, 0.08, 'pink', [x + s * (w / 2 - 0.85), y + 1.35, z + 1.45], [0.4 + Math.PI / 2, 0, -s * 0.5], 16, 6);
  }
  // arch top: chunky torus half
  b.torus(w / 2 + 0.8, 1.0, 'checker', [x, y + H - 0.4, z], [0, 0, 0], 48, 16, Math.PI, { uvScale: 0 });
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.4), new THREE.MeshStandardMaterial({ map: textTexture('FINISH', { bg: '#ff3d8b', border: '#ffd23f', font: 170 }), roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.15, emissiveMap: textTexture('FINISH', { bg: '#ff3d8b', border: '#ffd23f', font: 170 }) }));
  banner.position.set(x, y + H + w / 2 - 2.6, z - 0.9); banner.rotation.y = Math.PI;
  const banner2 = banner.clone(); banner2.position.z = z + 0.9; banner2.rotation.y = 0;
  L.root.add(banner, banner2);
  // checkered finish strip
  b.box(w, 0.04, 2.2, 'checker', [x, y + 0.1, z], null, 0.02, { uvScale: 0.5 });
  L.finishZone = new THREE.Box3(new THREE.Vector3(x - w / 2 - 1, y - 1, z - 0.6), new THREE.Vector3(x + w / 2 + 1, y + 8, z + 30));
  L.finishPos = V(x, y, z);
}

// Wind fan blowing along a direction, applying force inside zone
export function fan(L, o) {
  const { x, y, z, dir, range = 12, width = 4, strength = 22, on = () => true } = o;
  const b = L.b;
  const yaw = Math.atan2(dir.x, dir.z);
  b.group([x, y, z], [0, yaw, 0], () => {
    b.torus(1.9, 0.32, 'white', [0, 2.1, 0], [0, 0, 0], 40, 12);
    b.cyl(1.9, 1.9, 0.8, 'rubberLight', [0, 2.1, -0.2], [Math.PI / 2, 0, 0], 36);
    for (let i = 0; i < 7; i++) b.box(0.06, 3.7, 0.06, 'chrome', [-1.5 + i * 0.5, 2.1, 0.32], null, 0.02);
    b.box(1.4, 2.0, 1.2, 'purple', [0, 0.6, -0.4], null, 0.25);
    b.box(1.8, 0.3, 1.6, 'rubber', [0, 0.1, -0.4], null, 0.1);
    b.sphere(0.2, 'glowGreen', [0.5, 1.2, 0.25], [1, 1, 0.5], 10);
  });
  const blades = L.dyn((d) => {
    d.cyl(0.35, 0.35, 0.4, 'yellow', [0, 0, 0], [Math.PI / 2, 0, 0], 16);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      d.sphere(0.8, i % 2 ? 'pink' : 'cyan', [Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0], [1.0, 0.38, 0.1], 14);
    }
  });
  blades.position.set(x, y + 2.1, z);
  blades.rotation.y = yaw;
  const inner = new THREE.Group(); blades.add(inner);
  L.world.cyl({ radius: 2.2, height: 1.2, pos: [x - dir.x * 0.3, y + 2.1, z - dir.z * 0.3], rot: [Math.PI / 2, yaw, 0] });
  // zone
  const p0 = new THREE.Vector3(x, y, z), p1 = p0.clone().addScaledVector(dir, range);
  const box = new THREE.Box3().setFromPoints([p0, p1]);
  const side = new THREE.Vector3(dir.z, 0, -dir.x).multiplyScalar(width / 2);
  box.expandByPoint(p0.clone().add(side)); box.expandByPoint(p0.clone().sub(side));
  box.expandByPoint(p1.clone().add(side)); box.expandByPoint(p1.clone().sub(side));
  box.max.y += 4.5; box.min.y -= 1;
  const force = dir.clone().normalize().multiplyScalar(strength);
  const zone = { box, fn: (e) => { if (on(L.t)) e.windForce.add(force); }, fan: true };
  L.zones.push(zone);
  let spin = 0;
  L.addUpdater((dt, t) => {
    const active = on(t);
    spin += dt * (active ? 18 : 2);
    blades.children[0].rotation.z = spin;
  });
  return zone;
}

// Piston pusher from a side wall
export function piston(L, o) {
  const { x, y, z, dirX = 1, reach = 4, period = 2.6, phase = 0, w = 2.6, h = 2.2 } = o;
  const b = L.b;
  b.box(1.6, h + 0.8, w + 0.8, 'purple', [x - dirX * 0.6, y + (h + 0.8) / 2, z], null, 0.3);
  b.box(1.7, 0.3, w + 1.0, 'yellow', [x - dirX * 0.6, y + h + 0.85, z], null, 0.12);
  b.sphere(0.18, 'glowRed', [x - dirX * 0.6, y + h + 1.1, z], 1, 10);
  const head = L.dyn((d) => {
    d.cyl(0.32, 0.32, reach + 0.4, 'chrome', [-dirX * (reach / 2 + 0.2), h / 2, 0], [0, 0, Math.PI / 2], 14);
    d.box(0.9, h, w, 'foamOrange', [0, h / 2, 0], null, 0.3, { uvScale: 0.6 });
    d.box(0.3, h + 0.2, w + 0.2, 'white', [-dirX * 0.45, h / 2, 0], null, 0.1);
    d.sphere(0.4, 'yellow', [dirX * 0.45, h / 2, 0], [0.4, 1, 1], 14);
  });
  const col = L.world.box({ size: [0.9, h, w], object: head, offset: V(0, h / 2, 0), knock: o.knock ?? 13, knockUp: 0.3, hazard: true });
  L.addUpdater((dt, t) => {
    const ph = ((t + phase) % period) / period;
    // quick punch out, slow retract
    let e;
    if (ph < 0.12) e = ph / 0.12;
    else if (ph < 0.4) e = 1;
    else if (ph < 0.75) e = 1 - (ph - 0.4) / 0.35;
    else e = 0;
    e = e * e * (3 - 2 * e);
    head.position.set(x + dirX * e * reach, y, z);
    col.knock = ph < 0.15 ? (o.knock ?? 13) : 0;
  });
  head.position.set(x, y, z);
  return head;
}

// Rotating log roller (axis along X)
export function logRoller(L, o) {
  const { x, y, z, len = 12, r = 1.1, speed = 1.5 } = o;
  const b = L.b;
  for (const s of [-1, 1]) {
    b.box(0.8, 2.2, 0.8, 'purple', [x + s * (len / 2 + 0.5), y - 0.6, z], null, 0.2);
    b.cyl(0.45, 0.45, 0.4, 'chrome', [x + s * (len / 2 + 0.25), y, z], [0, 0, Math.PI / 2], 16);
  }
  const log = L.dyn((d) => {
    d.cyl(r, r, len, 'stripeVCyan', [0, 0, 0], [0, 0, Math.PI / 2], 36);
    for (let k = 0; k < 5; k++) d.torus(r + 0.02, 0.08, 'white', [-len / 2 + (k + 0.5) * len / 5, 0, 0], [0, Math.PI / 2, 0], 36, 8);
    for (const s of [-1, 1]) d.cyl(r * 0.7, r * 0.7, 0.1, 'yellow', [s * len / 2, 0, 0], [0, 0, Math.PI / 2], 24);
  });
  log.position.set(x, y, z);
  L.world.cyl({ radius: r, height: len, object: log, offsetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)) });
  L.addUpdater((dt, t) => { log.rotation.x = t * speed; });
  return log;
}

// Tilting plate (seesaw-like) that leans toward the players standing on it
export function tiltPlate(L, o, entitiesRef) {
  const { x, y, z, w = 6, d = 9, maxTilt = 0.32 } = o;
  const holder = L.dyn((bb) => {
    bb.box(w, 0.7, d, 'stripePW', [0, -0.35, 0], null, 0.25, { uvScale: 0.4 });
    bb.box(w - 0.4, 0.12, d - 0.4, 'tilePurple', [0, 0.02, 0], null, 0.05, { uvScale: 0.25 });
    for (let i = 0; i < 3; i++) bb.box(w - 0.6, 0.05, 0.25, 'yellow', [0, 0.1, -d / 2 + (i + 1) * d / 4], null, 0.02);
  });
  holder.position.set(x, y, z);
  const b = L.b;
  b.cyl(0.6, 0.9, 3.5, 'chrome', [x, y - 2.3, z], null, 16);
  b.sphere(0.65, 'yellow', [x, y - 0.6, z], 1, 16);
  const col = L.world.box({ size: [w, 0.84, d], object: holder, offset: V(0, -0.35, 0) });
  let tiltX = 0, tiltZ = 0, vX = 0, vZ = 0;
  const inv = new THREE.Matrix4();
  L.addUpdater((dt) => {
    let tx = 0, tz = 0;
    const list = entitiesRef();
    inv.copy(holder.matrixWorld).invert();
    for (const e of list) {
      if (!e.active || e.groundCol !== col) continue;
      const lx = e.pos.x - x, lz = e.pos.z - z;
      tz += lx * 0.05; tx -= lz * 0.05;
    }
    tx = Math.max(-maxTilt, Math.min(maxTilt, tx)); tz = Math.max(-maxTilt, Math.min(maxTilt, tz));
    vX += ((tx - tiltX) * 6 - vX * 2.5) * dt; vZ += ((tz - tiltZ) * 6 - vZ * 2.5) * dt;
    tiltX += vX * dt; tiltZ += vZ * dt;
    holder.rotation.set(-tiltX, 0, -tiltZ);
  });
  return holder;
}

// Crumbling cloud/candy tile: wobbles then falls when stepped on, respawns later
export function crumbleTile(L, o) {
  const { x, y, z, w = 3, d = 3, delay = 0.7, respawn = 4, mat = 'cloud' } = o;
  const holder = L.dyn((bb) => {
    if (mat === 'cloud') {
      bb.box(w, 0.7, d, 'white', [0, -0.35, 0], null, 0.3);
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2;
        bb.sphere(0.75, 'white', [Math.cos(a) * w * 0.42, -0.25, Math.sin(a) * d * 0.42], [1, 0.6, 1], 14);
      }
      bb.sphere(0.9, 'white', [0, -0.6, 0], [1.4, 0.7, 1.4], 14);
    } else {
      bb.box(w, 0.7, d, mat, [0, -0.35, 0], null, 0.2, { uvScale: 0.5 });
    }
  });
  holder.position.set(x, y, z);
  const col = L.world.box({ size: [w, 0.75, d], object: holder, offset: V(0, -0.35, 0), tag: 'crumble' });
  let state = 0, timer = 0;
  col.onContact = (e, n) => { if (state === 0 && n.y > 0.5) { state = 1; timer = delay; } };
  L.addUpdater((dt) => {
    if (state === 1) {
      timer -= dt;
      holder.position.set(x + (Math.random() - 0.5) * 0.12, y, z + (Math.random() - 0.5) * 0.12);
      if (timer <= 0) { state = 2; timer = 0; col.enabled = false; }
    } else if (state === 2) {
      timer += dt;
      holder.position.set(x, y - timer * timer * 9, z);
      holder.scale.setScalar(Math.max(0.01, 1 - timer * 0.4));
      if (timer > respawn) { state = 3; timer = 0; }
    } else if (state === 3) {
      timer += dt * 2.5;
      holder.position.set(x, y, z);
      holder.scale.setScalar(Math.min(1, timer));
      if (timer >= 1) { state = 0; col.enabled = true; holder.scale.setScalar(1); }
    }
  });
  return { holder, col };
}

// Decorative bunting flags strung between two points (single instanced mesh)
export function bunting(L, a, b2, n = 14, sag = 1.0) {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.32, 0, 0, 0.32, 0, 0, 0, -0.62, 0], 3));
  tri.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 });
  const im = new THREE.InstancedMesh(tri, mat, n);
  const cols = ['#ff5fa2', '#ffd23f', '#3fd0ff', '#8be04e', '#9b6bff', '#ff8a3d'];
  const m = new THREE.Matrix4();
  const dir = b2.clone().sub(a);
  const yaw = Math.atan2(dir.x, dir.z) + Math.PI / 2;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const p = a.clone().lerp(b2, t); p.y -= Math.sin(t * Math.PI) * sag;
    m.makeRotationY(yaw); m.setPosition(p);
    im.setMatrixAt(i, m);
    im.setColorAt(i, new THREE.Color(cols[i % cols.length]));
  }
  L.root.add(im);
  // string
  const pts = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16; const p = a.clone().lerp(b2, t); p.y -= Math.sin(t * Math.PI) * sag; pts.push(p); }
  const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.03, 4), M('white'));
  L.root.add(line);
  let ph = Math.random() * 6;
  L.addUpdater((dt, t) => {
    for (let i = 0; i < n; i++) {
      const tt = (i + 0.5) / n;
      const p = a.clone().lerp(b2, tt); p.y -= Math.sin(tt * Math.PI) * sag;
      m.makeRotationFromEuler(new THREE.Euler(Math.sin(t * 3 + i + ph) * 0.35, yaw, 0, 'YXZ'));
      m.setPosition(p);
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  });
}

// Lamp post / light pole decoration
export function lampPost(L, x, y, z, color = 'bulb') {
  const b = L.b;
  b.cyl(0.12, 0.16, 4, 'stripeVPink', [x, y + 2, z], null, 12);
  b.cyl(0.35, 0.45, 0.25, 'purple', [x, y + 0.12, z], null, 16);
  b.sphere(0.42, color, [x, y + 4.35, z], 1, 16);
  b.torus(0.4, 0.06, 'yellow', [x, y + 4.05, z], [Math.PI / 2, 0, 0], 20, 6);
  b.cone(0.5, 0.35, 'yellow', [x, y + 4.85, z], null, 16);
}

// Candy decoration props scattered on platforms edges
export function lollipop(L, x, y, z, s = 1, mat = 'radialPink') {
  const b = L.b;
  b.cyl(0.08 * s, 0.08 * s, 2.4 * s, 'white', [x, y + 1.2 * s, z], null, 8);
  b.cyl(0.8 * s, 0.8 * s, 0.22 * s, mat, [x, y + 2.6 * s, z], [Math.PI / 2, 0, 0], 28);
  b.torus(0.8 * s, 0.08 * s, 'white', [x, y + 2.6 * s, z], null, 28, 6);
}

export function sign(L, text, x, y, z, ry = 0, w = 5, opts = {}) {
  const tex = textTexture(text, { bg: opts.bg || '#7b5cff', border: opts.border || '#ffd23f', font: opts.font || 140 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.2 }));
  m.position.set(x, y, z); m.rotation.y = ry;
  // readable from both sides (players approach overhead signs from either direction)
  const back = new THREE.Mesh(m.geometry, m.material);
  back.position.set(x - Math.sin(ry) * 0.24, y, z - Math.cos(ry) * 0.24); back.rotation.y = ry + Math.PI;
  L.root.add(m, back);
  const b = L.b;
  b.box(w + 0.3, w / 4 + 0.3, 0.2, 'purple', [x - Math.sin(ry) * 0.12, y, z - Math.cos(ry) * 0.12], [0, ry, 0], 0.08);
  return m;
}

export { rbox };

// ---------- Extra obstacle prefabs ----------

// Pop-up bumper that periodically rises out of the floor
export function popper(L, x, y, z, period, phase) {
  const b = L.b;
  b.cyl(0.95, 0.95, 0.06, 'rubber', [x, y + 0.11, z], null, 24);
  b.torus(0.95, 0.08, 'chrome', [x, y + 0.12, z], [Math.PI / 2, 0, 0], 28, 6);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 8, 28), new THREE.MeshStandardMaterial({ color: '#ffd0e0', emissive: '#ff3d8b', emissiveIntensity: 0 }));
  ring.rotation.x = Math.PI / 2; ring.position.set(x, y + 0.14, z);
  L.root.add(ring);
  const head = L.dyn((d) => {
    d.cyl(0.75, 0.8, 1.6, 'stripeVPink', [0, -0.8, 0], null, 24);
    d.sphere(0.8, 'yellow', [0, 0, 0], [1, 0.55, 1], 20);
    d.torus(0.78, 0.09, 'white', [0, -0.15, 0], [Math.PI / 2, 0, 0], 24, 6);
    d.sphere(0.18, 'bulbPink', [0, 0.42, 0], 1, 10);
  });
  const col = L.world.cyl({ radius: 0.8, height: 1.6, object: head, offset: V(0, -0.6, 0), knock: 9, knockUp: 0.9, hazard: true });
  L.addUpdater((dt, t) => {
    const ph = ((t + phase) % period) / period;
    let h;
    if (ph < 0.55) h = 0; else if (ph < 0.62) h = (ph - 0.55) / 0.07; else if (ph < 0.82) h = 1; else if (ph < 0.92) h = 1 - (ph - 0.82) / 0.1; else h = 0;
    head.position.set(x, y - 1.0 + h * 1.6, z);
    ring.material.emissiveIntensity = ph > 0.38 && ph < 0.6 ? 1.5 + Math.sin(t * 30) * 1.2 : 0;
    col.enabled = h > 0.05;
    col.knock = ph < 0.66 ? 9 : 4;
  });
}

// Goo geyser: bubbles as a warning, then erupts and launches anyone standing on it
export function geyser(L, { x, y, z, r = 1.25, period = 4.2, phase = 0, color = '#ff5fa2' }) {
  const b = L.b;
  b.cyl(r + 0.35, r + 0.45, 0.22, 'rubber', [x, y + 0.05, z], null, 28);
  b.torus(r + 0.3, 0.1, 'chrome', [x, y + 0.17, z], [Math.PI / 2, 0, 0], 32, 8);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; b.box(r * 2, 0.05, 0.07, 'steel', [x, y + 0.18, z], [0, a, 0], 0.01); }
  const goo = PhysMat({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 });
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.08, 28), goo);
  pool.position.set(x, y + 0.14, z);
  const col3 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.95, 1, 24, 1, true), goo);
  col3.position.set(x, y, z);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.85, 20, 12), goo);
  L.root.add(pool, col3, cap);
  const bubbles = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.14 + i * 0.03, 10, 8), goo);
    L.root.add(m); bubbles.push({ m, ph: Math.random() * 6 });
  }
  let erupting = false;
  const trig = L.world.cyl({ radius: r, height: 5, pos: [x, y + 2.5, z], solid: false });
  trig.onContact = (e) => {
    if (!erupting || e.knockCd > 0) return;
    const a = Math.random() * Math.PI * 2;
    e.knock(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 3.5, 3.2);
  };
  const danger = { x, z, r: r + 0.3, on: () => false };
  L.dangers.push(danger);
  L.addUpdater((dt, t) => {
    const ph = ((t + phase) % period) / period;
    const warn = ph > 0.5 && ph < 0.72;
    erupting = ph >= 0.72 && ph < 0.9;
    danger.on = () => { const p2 = ((L.t + phase) % period) / period; return p2 > 0.42; };
    const hgt = erupting ? Math.sin(((ph - 0.72) / 0.18) * Math.PI) * 6 : 0;
    col3.visible = hgt > 0.1; cap.visible = hgt > 0.1;
    col3.scale.set(1, Math.max(0.01, hgt), 1);
    col3.position.y = y + hgt / 2;
    cap.position.set(x, y + hgt, z);
    cap.scale.setScalar(0.8 + Math.sin(t * 20) * 0.1);
    pool.scale.y = warn ? 1 + Math.sin(t * 30) * 0.8 : 1;
    goo.emissiveIntensity = warn ? 0.6 + Math.sin(t * 25) * 0.4 : 0.25;
    bubbles.forEach((bb, i) => {
      const k = ((t * 1.6 + bb.ph) % 1);
      const show = warn || erupting;
      bb.m.visible = show;
      bb.m.position.set(x + Math.cos(bb.ph * 5) * r * 0.5, y + 0.2 + k * (erupting ? 4 : 0.9), z + Math.sin(bb.ph * 5) * r * 0.5);
    });
  });
}

// Giant striped rolling pin lying along Z: run along the top while it spins you sideways
export function rollingPin(L, { x, y, z0, len = 24, r = 1.5, speed = 1.4, mat = 'stripeVPink' }) {
  const b = L.b;
  const zc = z0 + len / 2;
  for (const s of [-1, 1]) {
    const ez = zc + s * (len / 2 + 0.6);
    b.box(1.6, r * 2 + 2, 1.0, 'purple', [x, y - r - 1, ez], null, 0.25);
    b.cyl(0.5, 0.5, 1.2, 'chrome', [x, y - r, ez], [Math.PI / 2, 0, 0], 16);
  }
  const pin = L.dyn((d) => {
    d.cyl(r, r, len, mat, [0, 0, 0], [Math.PI / 2, 0, 0], 40);
    for (let k = 0; k < 6; k++) d.torus(r + 0.02, 0.07, 'white', [0, 0, -len / 2 + (k + 0.5) * len / 6], [0, 0, 0], 40, 8);
    for (const s of [-1, 1]) {
      d.cyl(r * 0.75, r * 0.9, 0.5, 'yellow', [0, 0, s * (len / 2 + 0.2)], [Math.PI / 2, 0, 0], 28);
      d.cyl(0.35, 0.35, 1.1, 'wood', [0, 0, s * (len / 2 + 0.9)], [Math.PI / 2, 0, 0], 12);
    }
  });
  pin.position.set(x, y - r, zc);
  L.world.cyl({ radius: r, height: len, object: pin, offsetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)) });
  L.addUpdater((dt, t) => { pin.rotation.z = t * speed; });
}

// Turnstile bridge: a hub with four arms rotating slowly; ride an arm across the gap
export function turnstile(L, { x, y, z, R = 7, armW = 2.4, speed = 0.55, mat = 'tileYellow', side = 'stripePY' }) {
  const b = L.b;
  b.cyl(0.9, 0.5, 9, 'purple', [x, y - 5.2, z], null, 16);
  const tt = L.dyn((d) => {
    d.cyl(1.7, 1.7, 0.7, side, [0, -0.35, 0], null, 36);
    d.cyl(1.55, 1.55, 0.1, 'radialYellow', [0, 0.02, 0], null, 36);
    d.sphere(0.35, 'bulb', [0, 0.25, 0], [1, 0.5, 1], 12);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2;
      const cx = Math.cos(a), cz = Math.sin(a);
      const L2 = R - 1.4;
      d.group([cx * (1.4 + L2 / 2), 0, cz * (1.4 + L2 / 2)], [0, -a, 0], () => {
        d.box(L2, 0.7, armW, side, [0, -0.35, 0], null, 0.2, { uvScale: 0.4 });
        d.box(L2 - 0.2, 0.12, armW - 0.3, mat, [0, 0.0, 0], null, 0.05, { uvScale: 0.3 });
        d.sphere(0.14, i % 2 ? 'bulbPink' : 'bulbCyan', [L2 / 2 - 0.1, -0.35, armW / 2 + 0.02], [1, 1, 0.5], 8);
        d.sphere(0.14, i % 2 ? 'bulbPink' : 'bulbCyan', [L2 / 2 - 0.1, -0.35, -armW / 2 - 0.02], [1, 1, 0.5], 8);
      });
    }
  });
  tt.position.set(x, y, z);
  L.world.cyl({ radius: 1.7, height: 0.8, object: tt, offset: V(0, -0.35, 0) });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2;
    const L2 = R - 1.4;
    L.world.box({ size: [L2, 0.82, armW], object: tt, offset: V(Math.cos(a) * (1.4 + L2 / 2), -0.33, Math.sin(a) * (1.4 + L2 / 2)), offsetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)) });
  }
  L.addUpdater((dt, t) => { tt.rotation.y = t * speed + Math.PI / 4; });
  return tt;
}

// Sliding block wall: two padded blocks slide across a corridor, leaving a moving gap
export function blockRow(L, { y, z, w = 14, speed = 1, phase = 0, mat = 'foamBlue' }) {
  const bw = w * 0.33, h = 2.4, d = 1.6, gap = 2.0;
  const holder = L.dyn((bb) => {
    for (const s of [-1, 1]) {
      bb.box(bw, h, d, mat, [s * (bw / 2 + gap), h / 2, 0], null, 0.35, { uvScale: 0.6 });
      bb.box(bw + 0.1, 0.2, d + 0.1, 'white', [s * (bw / 2 + gap), h, 0], null, 0.08);
      bb.sphere(0.25, 'bulbPink', [s * (bw / 2 + gap), h + 0.2, 0], 1, 10);
    }
  });
  holder.position.set(0, y, z);
  for (const s of [-1, 1]) L.world.box({ size: [bw, h, d], object: holder, offset: V(s * (bw / 2 + gap), h / 2, 0), knock: 5, knockUp: 0.3, hazard: true, userData: { tall: true } });
  const amp = w / 2 - 2.2;
  L.addUpdater((dt, t) => { holder.position.x = Math.sin(t * speed + phase) * amp; });
  return holder;
}

// Static bumper post (bouncy obstacle)
export function bumper(L, x, y, z, r = 0.8) {
  const b = L.b;
  b.cyl(r, r * 1.1, 1.4, 'stripeVCyan', [x, y + 0.7, z], null, 24);
  b.sphere(r, 'pink', [x, y + 1.4, z], [1, 0.5, 1], 18);
  b.torus(r + 0.04, 0.1, 'white', [x, y + 0.5, z], [Math.PI / 2, 0, 0], 24, 6);
  b.sphere(0.16, 'bulbCyan', [x, y + 1.82, z], 1, 8);
  L.world.cyl({ radius: r, height: 1.8, pos: [x, y + 0.9, z], knock: 7, knockUp: 0.35 });
}
