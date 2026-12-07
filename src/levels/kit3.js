// Kit 3: obstacle prefabs for the factory / arcade / ocean / storm / bakery / toybox courses.
// Every moving part is a kinematic collider that follows its mesh, and every timed hazard publishes a
// "danger" so bots can read the same telegraph the player sees.
import * as THREE from 'three';
import { V } from './kit.js';
import { M } from '../gfx/materials.js';
import { rbox } from '../gfx/builder.js';
import { G } from '../core/globals.js';

const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const near = (p, d = 40) => G.camera && p.distanceTo(G.camera.position) < d;
export const cyc = (t, period, phase = 0) => ((((t + phase) % period) + period) % period) / period;
const ease = (k) => k * k * (3 - 2 * k);
const _v = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
// module-level geometries are reused by every level, so level disposal must leave them alone
const shared = (g) => { g.userData.shared = true; return g; };

// ---------- floors that betray you ----------

// Flip tile: shakes, then flips upside down (both faces are walkable, so it alternates colours)
export function flipTile(L, { x, y, z, w = 3.4, d = 3.4, period = 4.2, phase = 0, top = 'tilePink', bottom = 'tileYellow', side = 'stripePY' }) {
  const h = 0.6;
  const holder = L.dyn((b) => {
    b.box(w, h, d, side, [0, 0, 0], null, 0.14, { uvScale: 0.5 });
    b.box(w - 0.4, 0.1, d - 0.4, top, [0, h / 2, 0], null, 0.04, { uvScale: 0.25 });
    b.box(w - 0.4, 0.1, d - 0.4, bottom, [0, -h / 2, 0], null, 0.04, { uvScale: 0.25 });
  });
  holder.position.set(x, y - h / 2, z);
  for (const s of [-1, 1]) {
    L.b.box(0.5, 0.9, 0.9, 'purple', [x + s * (w / 2 + 0.25), y - h / 2, z], null, 0.12);
    L.b.cyl(0.16, 0.16, 0.5, 'chrome', [x + s * (w / 2 + 0.05), y - h / 2, z], [0, 0, Math.PI / 2], 10);
  }
  // the warning shake is visual only: the collider follows an unshaken proxy so it never flings anyone
  const proxy = new THREE.Object3D();
  proxy.position.set(x, y - h / 2, z);
  L.root.add(proxy);
  const col = L.world.box({ size: [w, h + 0.1, d], object: proxy });
  const danger = { x, z, r: Math.min(w, d) * 0.55, on: () => { const p = cyc(L.t, period, phase); return p > 0.5 && p < 0.86; } };
  L.dangers.push(danger);
  L.addUpdater((dt, t) => {
    const p = cyc(t, period, phase);
    const n = Math.floor((t + phase) / period);
    let a = n * Math.PI, sh = 0, jx = 0, jz = 0;
    if (p >= 0.56 && p < 0.7) { sh = Math.sin(t * 38) * 0.05; jx = (Math.random() - 0.5) * 0.08; jz = (Math.random() - 0.5) * 0.08; }
    else if (p >= 0.7 && p < 0.84) a += ease((p - 0.7) / 0.14) * Math.PI;
    else if (p >= 0.84) a += Math.PI;
    proxy.rotation.x = a;
    holder.rotation.x = a + sh;
    holder.position.set(x + jx, y - h / 2, z + jz);
  });
  return { holder, col };
}

// Trapdoor: hinged floor panel. The caller drives it (door.target 0..1, door.warn) so whole floors can open in patterns.
export function trapdoor(L, { x, y, z, s = 3.4, hinge = 1, top = 'tileWhite', side = 'stripePW' }) {
  const h = 0.5;
  const piv = new THREE.Group();
  piv.position.set(x + hinge * s / 2, y, z);
  L.root.add(piv);
  const slab = L.dyn((b) => {
    b.box(s - 0.08, h, s - 0.08, side, [-hinge * s / 2, -h / 2, 0], null, 0.1, { uvScale: 0.5 });
    b.box(s - 0.5, 0.08, s - 0.5, top, [-hinge * s / 2, 0.01, 0], null, 0.03, { uvScale: 0.25 });
  }, piv);
  L.b.cyl(0.13, 0.13, s - 0.3, 'chrome', [x + hinge * s / 2, y - 0.25, z], [Math.PI / 2, 0, 0], 8);
  // collider rides an unshaken proxy (the warning wobble is visual only)
  const proxy = new THREE.Object3D();
  piv.add(proxy);
  const col = L.world.box({ size: [s - 0.08, h + 0.08, s - 0.08], object: proxy, offset: V(-hinge * s / 2, -h / 2 + 0.04, 0) });
  const door = { x, z, s, target: 0, warn: false, amt: 0, col };
  const danger = { x, z, r: s * 0.5, on: () => door.warn || door.amt > 0.05 };
  L.dangers.push(danger);
  L.addUpdater((dt, t) => {
    const goal = door.target;
    door.amt += Math.sign(goal - door.amt) * Math.min(Math.abs(goal - door.amt), dt * (goal > door.amt ? 6 : 1.6));
    let a = door.amt * 1.45;
    let jy = 0;
    if (door.warn && door.amt < 0.01) { a = Math.sin(t * 42) * 0.035; jy = Math.sin(t * 31) * 0.03; }
    slab.rotation.z = hinge * a;
    slab.position.y = jy;
    proxy.rotation.z = hinge * door.amt * 1.45;
    col.enabled = door.amt < 0.25;
  });
  return door;
}

// ---------- sweeping hazards ----------

// Jump rope: a padded bar spinning around an axle across the track; it skims the floor coming toward you
export function jumpRope(L, { y, z, w = 14, R = 2.3, speed = 2.4, phase = 0, mat = 'foamPink', postMat = 'stripeVCyan' }) {
  const H = y + R + 0.5;
  const b = L.b;
  for (const s of [-1, 1]) {
    const px = s * (w / 2 + 0.7);
    b.box(0.9, H - y + 0.8, 0.9, postMat, [px, (H + y) / 2 + 0.2, z], null, 0.2, { uvScale: 0.5 });
    b.sphere(0.6, 'yellow', [px, H + 0.75, z], 1, 16);
    b.cyl(0.42, 0.42, 0.5, 'chrome', [px - s * 0.6, H, z], [0, 0, Math.PI / 2], 16);
    L.world.box({ size: [0.9, H - y + 0.8, 0.9], pos: [px, (H + y) / 2 + 0.2, z] });
  }
  const rot = L.dyn((d) => {
    d.bar([-w / 2, -R, 0], [w / 2, -R, 0], 0.32, mat);
    const n = Math.floor(w / 1.6);
    for (let k = 1; k < n; k++) d.torus(0.33, 0.05, 'white', [-w / 2 + k * (w / n), -R, 0], [0, Math.PI / 2, 0], 18, 6);
    for (const s of [-1, 1]) {
      d.bar([s * w / 2, 0, 0], [s * w / 2, -R, 0], 0.14, 'chrome');
      d.cyl(0.3, 0.3, 0.3, 'purple', [s * w / 2, 0, 0], [0, 0, Math.PI / 2], 14);
    }
  });
  rot.position.set(0, H, z);
  L.world.box({ size: [w, 0.62, 0.62], object: rot, offset: V(0, -R, 0), knock: 9, knockUp: 0.65, hazard: true });
  L.addUpdater((dt, t) => { rot.rotation.x = phase + t * speed; });
  return rot;
}

// Tetherball: a ball on a rope circling a pole; it dips low (jump it) and swings high (run under it)
export function tetherBall(L, { x, y, z, R = 4.2, speed = 1.5, phase = 0, lo = 0.95, hi = 3.2, mat = 'dotsYellow', poleMat = 'stripeVPink' }) {
  const b = L.b, PH = 4.8, r = 0.85;
  b.cyl(0.24, 0.3, PH, poleMat, [x, y + PH / 2, z], null, 14);
  b.cyl(0.85, 1.0, 0.3, 'purple', [x, y + 0.15, z], null, 24);
  b.sphere(0.36, 'yellow', [x, y + PH + 0.2, z], 1, 14);
  b.torus(0.32, 0.07, 'white', [x, y + PH - 0.2, z], [Math.PI / 2, 0, 0], 16, 6);
  L.world.cyl({ radius: 0.3, height: PH, pos: [x, y + PH / 2, z] });
  const ball = new THREE.Mesh(tetherGeo(), M(mat));
  ball.castShadow = true;
  L.root.add(ball);
  const rope = new THREE.Mesh(ropeGeo(), M('white'));
  L.root.add(rope);
  const holder = new THREE.Group(); L.root.add(holder);
  L.world.sphere({ radius: r, object: holder, knock: 11, knockUp: 0.55, hazard: true });
  const top = new THREE.Vector3(x, y + PH, z);
  let hy = y + lo;
  const danger = { x, z, r: 1.3, on: () => hy < y + 1.9 };
  L.dangers.push(danger);
  L.addUpdater((dt, t) => {
    const a = phase + t * speed;
    const k = 0.5 + 0.5 * Math.sin(a * 1.5 + phase);
    hy = y + lo + (hi - lo) * k;
    const rr = R * (1 - k * 0.12);
    holder.position.set(x + Math.cos(a) * rr, hy, z + Math.sin(a) * rr);
    ball.position.copy(holder.position);
    ball.rotation.y = -a * 2;
    danger.x = holder.position.x; danger.z = holder.position.z;
    _v.subVectors(holder.position, top);
    const len = _v.length();
    rope.position.copy(top).addScaledVector(_v, 0.5);
    rope.scale.set(1, len, 1);
    rope.quaternion.setFromUnitVectors(_up, _v.divideScalar(len || 1));
  });
}
let _tg = null, _rg = null;
const tetherGeo = () => _tg || (_tg = shared(new THREE.SphereGeometry(0.85, 22, 16)));
const ropeGeo = () => _rg || (_rg = shared(new THREE.CylinderGeometry(0.05, 0.05, 1, 6)));

// Battering ram: a padded log hanging from a gantry, swinging along the course (it shoves you back)
export function ram(L, { x, y, z, len = 6.4, amp = 0.72, speed = 1.6, phase = 0, w = 4.4, mat = 'foamOrange' }) {
  const pivotY = y + len + 1.1;
  const b = L.b;
  for (const s of [-1, 1]) {
    b.cyl(0.26, 0.32, pivotY - y + 0.3, 'stripeVCyan', [x + s * (w / 2 + 0.5), (pivotY + y) / 2, z], null, 14);
    b.cyl(0.42, 0.48, 0.25, 'rubber', [x + s * (w / 2 + 0.5), y + 0.12, z], null, 16);
    L.world.cyl({ radius: 0.32, height: pivotY - y, pos: [x + s * (w / 2 + 0.5), (pivotY + y) / 2, z] });
  }
  b.box(w + 1.6, 0.5, 0.5, 'purple', [x, pivotY + 0.2, z], null, 0.15);
  const arm = L.dyn((d) => {
    for (const s of [-1, 1]) d.bar([s * w * 0.3, 0, 0], [s * w * 0.3, -len, 0], 0.08, 'chrome');
    d.cyl(0.85, 0.85, w, mat, [0, -len, 0], [0, 0, Math.PI / 2], 24);
    for (let k = 0; k < 3; k++) d.torus(0.87, 0.07, 'white', [-w / 3 + k * w / 3, -len, 0], [0, Math.PI / 2, 0], 24, 6);
    for (const s of [-1, 1]) { d.sphere(0.88, 'yellow', [s * w / 2, -len, 0], [0.45, 1, 1], 18); d.sphere(0.2, 'bulb', [s * (w / 2 + 0.38), -len, 0], 1, 8); }
  });
  arm.position.set(x, pivotY, z);
  L.world.cyl({ radius: 0.85, height: w, object: arm, offset: V(0, -len, 0), offsetQuat: Q(0, 0, Math.PI / 2), knock: 13, knockUp: 0.4, hazard: true, userData: { tall: true } });
  L.addUpdater((dt, t) => { arm.rotation.x = Math.sin(t * speed + phase) * amp; });
  return arm;
}

// Pinball flipper: rests pointing forward along the edge, then flicks back across the lane
export function flipper(L, { x, y, z, side = 1, len = 5.2, period = 2.6, phase = 0, rest = 0.45, swing = 1.15, mat = 'foamPink' }) {
  const b = L.b;
  b.cyl(0.75, 0.9, 1.4, 'purple', [x, y + 0.7, z], null, 20);
  b.torus(0.78, 0.08, 'yellow', [x, y + 1.4, z], [Math.PI / 2, 0, 0], 20, 6);
  L.world.cyl({ radius: 0.75, height: 1.4, pos: [x, y + 0.7, z] });
  const lamp = new THREE.Mesh(lampGeo(), M('glowRed'));
  lamp.position.set(x, y + 1.65, z); lamp.visible = false;
  L.root.add(lamp);
  const rot = L.dyn((d) => {
    d.group([-side * len / 2, 0.6, 0], null, () => {
      d.box(len, 0.9, 0.85, mat, [0, 0, 0], null, 0.38, { uvScale: 0.6 });
      d.box(len + 0.05, 0.12, 0.9, 'white', [0, 0.38, 0], null, 0.05);
      d.sphere(0.48, 'yellow', [-side * len / 2, 0, 0], [1, 0.95, 1], 14);
    });
    d.cyl(0.55, 0.55, 1.1, 'chrome', [0, 0.6, 0], null, 16);
  });
  rot.position.set(x, y, z);
  const col = L.world.box({ size: [len, 0.95, 0.9], object: rot, offset: V(-side * len / 2, 0.6, 0), knock: 0, knockUp: 0.5, hazard: true });
  // tip of the flipper points forward (+z) at rest and swats back toward -z
  const angAt = (e) => side * (rest - swing * e);
  L.addUpdater((dt, t) => {
    const p = cyc(t, period, phase);
    let e;
    if (p < 0.62) e = 0; else if (p < 0.69) e = (p - 0.62) / 0.07; else if (p < 0.8) e = 1; else e = 1 - (p - 0.8) / 0.2;
    rot.rotation.y = angAt(Math.min(1, e));
    lamp.visible = p > 0.4 && p < 0.69 && Math.sin(t * 30) > -0.2;
    col.knock = p >= 0.61 && p < 0.72 ? 11 : 0;
  });
}
let _lg = null;
const lampGeo = () => _lg || (_lg = shared(new THREE.SphereGeometry(0.26, 12, 8)));

// Revolving door: four tall panels around an axle; only the quadrants that turn toward the finish carry you through
export function revolvingDoor(L, { x, y, z, R = 3.4, H = 2.8, speed = 0.9, phase = 0, mat = 'foamBlue', cap = 'yellow' }) {
  const b = L.b;
  b.cyl(R + 0.1, R + 0.1, 0.06, 'rubber', [x, y + 0.03, z], null, 40);
  b.torus(R + 0.05, 0.08, 'white', [x, y + 0.06, z], [Math.PI / 2, 0, 0], 48, 6);
  const rot = L.dyn((d) => {
    d.cyl(0.36, 0.36, H + 0.5, 'chrome', [0, (H + 0.5) / 2, 0], null, 14);
    d.sphere(0.6, cap, [0, H + 0.6, 0], [1, 0.6, 1], 16);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2;
      const m = (R + 0.3) / 2;
      d.group([Math.cos(a) * m, 0, Math.sin(a) * m], [0, -a, 0], () => {
        d.box(R - 0.45, H, 0.3, mat, [0, H / 2, 0], null, 0.12, { uvScale: 0.6 });
        d.box(R - 0.35, 0.16, 0.36, 'white', [0, H, 0], null, 0.06);
        d.sphere(0.13, i % 2 ? 'bulbPink' : 'bulbCyan', [(R - 0.45) / 2, H - 0.25, 0], 1, 8);
      });
    }
  });
  rot.position.set(x, y, z);
  L.world.cyl({ radius: 0.36, height: H + 0.5, pos: [x, y + (H + 0.5) / 2, z] });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2, m = (R + 0.3) / 2;
    L.world.box({ size: [R - 0.45, H, 0.34], object: rot, offset: V(Math.cos(a) * m, H / 2, Math.sin(a) * m), offsetQuat: Q(0, -a, 0), userData: { tall: true } });
  }
  L.addUpdater((dt, t) => { rot.rotation.y = phase + t * speed; });
  return rot;
}

// ---------- slam & launch ----------

// Crusher: hovers, shudders, slams down, then sits as a wall for a moment and lifts again
export function crusher(L, { x, y, z, s = 3.4, H = 4.6, period = 3.6, phase = 0, ents, mat = 'foamPurple', face = 'stripeBW' }) {
  const bh = 1.6;
  const b = L.b;
  b.box(s + 0.8, 0.5, 0.6, 'purple', [x, y + H + bh + 2.4, z - s / 2 - 0.1], null, 0.15);
  for (const sx of [-1, 1]) {
    b.box(0.5, H + bh + 2.6, 0.5, 'stripeVCyan', [x + sx * (s / 2 + 0.2), (y + H + bh + 2.4) / 2, z - s / 2 - 0.1], null, 0.12, { uvScale: 0.5 });
    L.world.box({ size: [0.5, H + bh + 2.6, 0.5], pos: [x + sx * (s / 2 + 0.2), (y + H + bh + 2.4) / 2, z - s / 2 - 0.1] });
  }
  const block = L.dyn((d) => {
    d.box(s, bh, s, mat, [0, bh / 2, 0], null, 0.3, { uvScale: 0.5 });
    d.box(s + 0.1, 0.35, s + 0.1, face, [0, 0.18, 0], null, 0.1, { uvScale: 0.5 });
    d.cyl(0.28, 0.28, H + 2.2, 'chrome', [0, bh + (H + 2.2) / 2, 0], null, 12);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) d.sphere(0.16, 'bulb', [sx * (s / 2 - 0.4), bh + 0.02, sz * (s / 2 - 0.4)], [1, 0.5, 1], 8);
  });
  const shadow = new THREE.Mesh(shadowGeo(), M('shadow'));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(x, y + 0.05, z);
  L.root.add(shadow);
  const col = L.world.box({ size: [s, bh, s], object: block, offset: V(0, bh / 2, 0), knock: 0 });
  const danger = { x, z, r: s * 0.78, on: () => { const p = cyc(L.t, period, phase); return p > 0.42 && p < 0.9; } };
  L.dangers.push(danger);
  let landed = false;
  L.addUpdater((dt, t) => {
    const p = cyc(t, period, phase);
    let hy, jx = 0;
    if (p < 0.5) hy = H + Math.sin(t * 2 + phase) * 0.08;
    else if (p < 0.68) { hy = H + 0.5 * ease((p - 0.5) / 0.18); jx = Math.sin(t * 45) * 0.06; }
    else if (p < 0.73) { const k = (p - 0.68) / 0.05; hy = (H + 0.5) * (1 - k * k); }
    else if (p < 0.88) hy = 0;
    else hy = H * ease((p - 0.88) / 0.12);
    block.position.set(x + jx, y + hy, z);
    const falling = p >= 0.68 && p < 0.73;
    col.enabled = !falling && hy < bh + 0.6;
    if (p >= 0.73 && p < 0.88) {
      if (!landed) {
        landed = true;
        const c = new THREE.Vector3(x, y + 0.5, z);
        if (near(c, 45)) { G.fx.puff(c, 10, 1.0, 4, '#ffffff'); G.audio.play('bump', 0.7, 0.6); if (near(c, 10)) G.cam.addShake(0.3); }
        if (ents) for (const e of ents()) {
          if (!e.active) continue;
          const dx = e.pos.x - x, dz = e.pos.z - z;
          if (Math.abs(dx) < s / 2 + 0.45 && Math.abs(dz) < s / 2 + 0.45 && e.pos.y < y + bh + 0.8 && e.pos.y > y - 1) {
            e.knock(_v.set(dx || Math.random() - 0.5, 0, dz || Math.random() - 0.5), 9, 0.7);
          }
        }
      }
    } else landed = false;
    const k = p < 0.42 ? 0.35 : p < 0.73 ? 0.35 + (p - 0.42) / 0.31 * 0.75 : p < 0.88 ? 1.1 : 0.35;
    shadow.scale.setScalar(s * 0.62 * k);
  });
}
let _sg = null;
const shadowGeo = () => _sg || (_sg = shared(new THREE.CircleGeometry(1, 24)));

// Cannon: a side cannon that lobs soft balls straight across the track (a blinking lamp warns first)
export function cannon(L, { x, y, z, dir = 1, period = 3, phase = 0, speed = 15, range = 20, r = 0.9, mat = 'dotsPink', ballMat = 'dotsCyan', knock = 12, armed = null }) {
  const b = L.b;
  b.cyl(1.0, 1.25, 1.2, 'purple', [x, y + 0.6, z], null, 20);
  b.torus(1.02, 0.1, 'yellow', [x, y + 1.2, z], [Math.PI / 2, 0, 0], 22, 6);
  b.cyl(0.8, 0.95, 2.6, mat, [x + dir * 0.6, y + 1.7, z], [0, 0, -dir * Math.PI / 2], 20);
  b.torus(0.85, 0.14, 'white', [x + dir * 1.9, y + 1.7, z], [0, Math.PI / 2, 0], 20, 8);
  for (const s of [-1, 1]) b.cyl(0.55, 0.55, 0.25, 'rubber', [x - dir * 0.2, y + 0.55, z + s * 1.0], [Math.PI / 2, 0, 0], 16);
  L.world.cyl({ radius: 1.1, height: 2.2, pos: [x, y + 1.1, z] });
  const lamp = new THREE.Mesh(lampGeo(), M('glowRed'));
  lamp.position.set(x - dir * 0.3, y + 2.65, z); lamp.visible = false;
  L.root.add(lamp);
  const ball = new THREE.Mesh(ballGeo(r), M(ballMat));
  ball.castShadow = true; ball.visible = false;
  L.root.add(ball);
  const holder = new THREE.Group(); holder.position.set(0, -200, 0); L.root.add(holder);
  const col = L.world.sphere({ radius: r, object: holder, knock, knockUp: 0.5, hazard: true });
  col.enabled = false;
  let lastN = -1, age = -1;
  const danger = { x, z, r: 1.6, on: () => age >= 0 };
  L.dangers.push(danger);
  const muzzle = new THREE.Vector3(x + dir * 2.0, y + 1.25, z);
  L.addUpdater((dt, t) => {
    const p = cyc(t, period, phase);
    const on = !armed || armed();
    lamp.visible = on && p > 0.7 && Math.sin(t * 28) > -0.3;
    const n = Math.floor((t + phase) / period);
    if (n !== lastN && L.started) {
      if (lastN >= 0 && on) {
        age = 0; col.enabled = true; col._fresh = true; ball.visible = true;
        if (near(muzzle, 40)) { G.fx.puff(muzzle, 8, 0.8, 3, '#ffffff'); G.audio.play('bump', 0.5, 1.4); }
      }
      lastN = n;
    }
    if (age >= 0) {
      age += dt;
      const dx = dir * speed * age;
      holder.position.set(muzzle.x + dx, muzzle.y + Math.sin(Math.min(1, Math.abs(dx) / range) * Math.PI) * 0.6, z);
      ball.position.copy(holder.position);
      ball.rotation.z -= dir * dt * speed / r;
      danger.x = holder.position.x + dir * 2;
      if (Math.abs(dx) > range) { age = -1; col.enabled = false; ball.visible = false; holder.position.set(0, -200, 0); }
    }
  });
}
const _bg = new Map();
const ballGeo = (r) => { if (!_bg.has(r)) _bg.set(r, shared(new THREE.SphereGeometry(r, 22, 16))); return _bg.get(r); };

// Hopper: a jelly blob that hops between lane spots across the track
export function hopper(L, { y, z, xs = [-5, -1.7, 1.7, 5], hopT = 0.9, phase = 0, r = 1.15, mat = 'lime', knock = 9, knockUp = 0.8 }) {
  const blob = L.dyn((d) => {
    d.sphere(r, mat, [0, r, 0], [1, 0.9, 1], 22);
    for (const s of [-1, 1]) {
      d.sphere(r * 0.26, 'white', [s * r * 0.36, r * 1.25, r * 0.78], [1, 1.15, 0.6], 12);
      d.sphere(r * 0.12, 'navy', [s * r * 0.36, r * 1.25, r * 0.92], [1, 1.2, 0.6], 8);
    }
  });
  const col = L.world.sphere({ radius: r * 0.95, object: blob, offset: V(0, r, 0), knock, knockUp, hazard: true });
  const danger = { x: 0, z, r: r + 0.6, on: () => true };
  L.dangers.push(danger);
  const n = xs.length, loop = (n - 1) * 2;
  let lastHop = -1;
  L.addUpdater((dt, t) => {
    const u = (t + phase) / hopT;
    const k = Math.floor(u), f = u - k;
    const idx = (i) => { const m = ((i % loop) + loop) % loop; return m < n ? m : loop - m; };
    const a = xs[idx(k)], bx = xs[idx(k + 1)];
    const air = f < 0.75 ? f / 0.75 : 1;
    const hx = a + (bx - a) * ease(air);
    const hy = air < 1 ? Math.sin(air * Math.PI) * 2.4 : 0;
    blob.position.set(hx, y + hy, z);
    const sq = air >= 1 ? Math.sin((f - 0.75) / 0.25 * Math.PI) * 0.25 : air < 0.12 ? (0.12 - air) * 1.5 : 0;
    blob.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
    blob.rotation.y = Math.sign(bx - a) * 0.35;
    danger.x = hx;
    if (k !== lastHop && air >= 1) { lastHop = k; const p = _v.set(hx, y + 0.2, z); if (near(p, 18)) G.audio.play('boing', 0.3, 1.3); }
    col.enabled = true;
  });
  return blob;
}

// ---------- moving footholds ----------

// Piston column: a tall block that pumps up and down (rows of them make moving stairs)
export function pistonColumn(L, { x, y, z, w = 4.4, d = 3.2, amp = 0.5, speed = 1.7, phase = 0, top = 'tileYellow', side = 'stripeBW', depth = 6 }) {
  const holder = L.dyn((b) => {
    b.box(w, depth, d, side, [0, -depth / 2, 0], null, 0.18, { uvScale: 0.4 });
    b.box(w - 0.4, 0.12, d - 0.4, top, [0, 0.02, 0], null, 0.05, { uvScale: 0.25 });
    b.box(w + 0.12, 0.25, d + 0.12, 'white', [0, -0.2, 0], null, 0.08);
  });
  const col = L.world.box({ size: [w, depth, d], object: holder, offset: V(0, -depth / 2 + 0.07, 0) });
  L.addUpdater((dt, t) => { holder.position.set(x, y + Math.sin(t * speed + phase) * amp, z); });
  holder.position.set(x, y, z);
  return { holder, col };
}

// Seesaw plank over a gap: tips toward whoever stands on it (pitch = front/back, roll = left/right)
export function seesaw(L, { x, y, z, len = 9, w = 3.8, axis = 'pitch', maxTilt = 0.3, ents, top = 'tileOrange', side = 'stripeOW' }) {
  const along = axis === 'pitch';
  const sx = w, sz = len; // the plank always runs along the course; only the tilt axis changes
  const holder = L.dyn((b) => {
    b.box(sx, 0.7, sz, side, [0, -0.35, 0], null, 0.22, { uvScale: 0.4 });
    b.box(sx - 0.4, 0.12, sz - 0.4, top, [0, 0.02, 0], null, 0.05, { uvScale: 0.25 });
    for (let k = -1; k <= 1; k += 2) b.box(along ? sx - 0.5 : 0.25, 0.05, along ? 0.25 : sz - 0.5, 'yellow', [along ? 0 : k * 1.2, 0.1, along ? k * 1.2 : 0], null, 0.02);
  });
  holder.position.set(x, y, z);
  const b = L.b;
  b.cone(1.2, 1.6, 'purple', [x, y - 1.3, z], [Math.PI, 0, 0], 4);
  b.cyl(0.35, 0.35, along ? sx + 0.4 : sz + 0.4, 'chrome', [x, y - 0.55, z], along ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0], 12);
  b.cyl(0.5, 0.7, 7, 'purple', [x, y - 5.3, z], null, 12);
  const col = L.world.box({ size: [sx, 0.84, sz], object: holder, offset: V(0, -0.35, 0) });
  let ang = 0, vel = 0;
  L.addUpdater((dt) => {
    let tq = 0;
    if (ents) for (const e of ents()) {
      if (!e.active || e.groundCol !== col) continue;
      tq += along ? (e.pos.z - z) : -(e.pos.x - x);
    }
    const target = Math.max(-maxTilt, Math.min(maxTilt, tq * 0.09));
    vel += ((target - ang) * 5 - vel * 2.2) * dt;
    ang += vel * dt;
    if (along) holder.rotation.x = ang; else holder.rotation.z = ang;
  });
  return { holder, col };
}

// Swing platform: a level plank hanging on two ropes, swinging side to side over a gap
export function swingPlat(L, { x = 0, y, z, H = 7, amp = 0.42, speed = 1.25, phase = 0, w = 4, d = 3.6, top = 'tileBlue', side = 'stripeCW' }) {
  const pivotY = y + H;
  const b = L.b;
  b.box(w + 6.5, 0.45, 0.45, 'purple', [x, pivotY + 0.25, z], null, 0.12);
  const plat = L.dyn((dd) => {
    dd.box(w, 0.55, d, side, [0, -0.28, 0], null, 0.18, { uvScale: 0.4 });
    dd.box(w - 0.4, 0.1, d - 0.4, top, [0, 0.02, 0], null, 0.04, { uvScale: 0.25 });
    for (const s of [-1, 1]) dd.sphere(0.2, 'yellow', [s * (w / 2 - 0.4), 0.15, 0], 1, 10);
  });
  const ropes = [];
  for (const s of [-1, 1]) {
    const rp = L.dyn((dd) => { dd.cyl(0.06, 0.06, H - 0.1, 'white', [0, -(H - 0.1) / 2, 0], null, 6); dd.sphere(0.16, 'chrome', [0, 0, 0], 1, 8); });
    rp.position.set(x + s * (w / 2 - 0.4), pivotY, z);
    ropes.push(rp);
  }
  const col = L.world.box({ size: [w, 0.6, d], object: plat, offset: V(0, -0.27, 0) });
  L.addUpdater((dt, t) => {
    const a = Math.sin(t * speed + phase) * amp;
    plat.position.set(x + H * Math.sin(a), pivotY - H * Math.cos(a), z);
    for (const rp of ropes) rp.rotation.z = a;
  });
  plat.position.set(x, y, z);
  return { plat, col };
}

// Bubble: a floating platform that rises from below the ledge to above it, pauses, pops and comes back
export function bubbleRide(L, { x, y0, y1, z, period = 6, phase = 0, r = 1.7 }) {
  const holder = L.dyn((d) => {
    d.sphere(r, 'bubble', [0, -0.1, 0], [1, 0.55, 1], 24);
    d.cyl(r * 0.92, r * 0.92, 0.16, 'tileSea', [0, 0.0, 0], null, 24, { uvScale: 0.3 });
    d.torus(r * 0.92, 0.08, 'white', [0, 0.06, 0], [Math.PI / 2, 0, 0], 28, 6);
    d.sphere(0.25, 'white', [r * 0.45, -0.1, r * 0.55], [1, 0.6, 0.5], 8);
  });
  const col = L.world.cyl({ radius: r * 0.92, height: 0.5, object: holder, offset: V(0, -0.2, 0) });
  let popped = false;
  L.addUpdater((dt, t) => {
    const p = cyc(t, period, phase);
    let yy, sc = 1, on = true;
    if (p < 0.6) yy = y0 + (y1 - y0) * ease(p / 0.6);
    else if (p < 0.85) yy = y1 + Math.sin(t * 3) * 0.05;
    else if (p < 0.88) { yy = y1; sc = 1 + (p - 0.85) / 0.03 * 0.25; }
    else { yy = y0; on = false; }
    if (!on && !popped) {
      popped = true;
      const pp = _v.set(x, y1, z);
      if (near(pp, 35)) { G.audio.play('pop', 0.5); G.fx.puff(pp, 8, 0.8, 3, '#dff8ff'); }
    } else if (on) popped = false;
    if (p > 0.95) { on = true; sc = (p - 0.95) / 0.05; yy = y0; }
    holder.visible = on;
    col.enabled = on && sc > 0.6;
    holder.position.set(x, yy, z);
    holder.scale.setScalar(Math.max(0.01, sc));
  });
  return { holder, col };
}

// ---------- conveyor belts ----------
// Flat belt with arrows printed along its direction; one shared material scrolls (see animateBelts)
export function belt(L, { x, y, z, w, d, dir, speed = 3.2, side = 'stripeBW' }) {
  const b = L.b;
  b.box(w, 0.9, d, side, [x, y - 0.5, z], null, 0.14, { uvScale: 0.4 });
  b.add(beltGeo(w - 0.3, d - 0.3, dir.x, dir.z), 'belt', [x, y + 0.012, z]);
  const rollAlongX = Math.abs(dir.z) > 0.5;
  for (const s of [-1, 1]) {
    if (rollAlongX) b.cyl(0.32, 0.32, w - 0.1, 'chrome', [x, y - 0.15, z + s * (d / 2 - 0.1)], [0, 0, Math.PI / 2], 12);
    else b.cyl(0.32, 0.32, d - 0.1, 'chrome', [x + s * (w / 2 - 0.1), y - 0.15, z], [Math.PI / 2, 0, 0], 12);
  }
  return L.world.box({ size: [w, 1.0, d], pos: [x, y - 0.49, z], conveyor: dir.clone().normalize().multiplyScalar(speed) });
}
function beltGeo(w, d, dx, dz) {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), pz = pos.getZ(i);
    uv.setXY(i, (px * dz - pz * dx) / 2, (px * dx + pz * dz) / 2);
  }
  return g;
}
export function animateBelts(L, speed = 3.2) {
  const m = M('belt');
  L.addUpdater((dt, t) => { m.map.offset.y = -((t * speed / 2) % 1); });
}

// rounded boxes owned by this module (the builder's cache must stay untouched)
const _ob = new Map();
function ownBox(w, h, d, r) {
  const k = [w, h, d, r].join('_');
  if (!_ob.has(k)) _ob.set(k, shared(rbox(w, h, d, r, 2).clone()));
  return _ob.get(k);
}

// ---------- colour floor ----------
// Grid of colour tiles plus a glowing signal cube. The controller decides which colour is safe; the rest drop.
export const SAFE_COLORS = [
  { mat: 'pink', hex: '#ff5fa2', name: 'PINK' },
  { mat: 'yellow', hex: '#ffd23f', name: 'YELLOW' },
  { mat: 'cyan', hex: '#3fd0ff', name: 'BLUE' },
  { mat: 'lime', hex: '#8be04e', name: 'GREEN' },
  { mat: 'purple', hex: '#9b6bff', name: 'PURPLE' },
];
export function colorGrid(L, { cx = 0, cz, y, cols, rows, s = 3.6, side = 'stripePW' }) {
  const sideGeo = ownBox(s - 0.12, 0.7, s - 0.12, 0.12);
  const topGeo = ownBox(s - 0.4, 0.14, s - 0.4, 0.06);
  const tiles = [];
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const x = cx + (k - (cols - 1) / 2) * s, z = cz + (r - (rows - 1) / 2) * s;
    const holder = new THREE.Group(), vis = new THREE.Group();
    const sm = new THREE.Mesh(sideGeo, M(side)); sm.position.y = -0.35; sm.receiveShadow = true;
    const tm = new THREE.Mesh(topGeo, M('pink')); tm.position.y = 0.0; tm.receiveShadow = true; tm.castShadow = false;
    vis.add(sm, tm);
    holder.add(vis);
    holder.position.set(x, y, z);
    L.root.add(holder);
    const col = L.world.box({ size: [s - 0.12, 0.78, s - 0.12], object: holder, offset: V(0, -0.33, 0) });
    tiles.push({ x, z, r, k, holder, vis, top: tm, col, color: 0, drop: 0 });
  }
  const setColor = (tl, ci) => { tl.color = ci; tl.top.material = M(SAFE_COLORS[ci].mat); };
  return { tiles, setColor };
}

// Glowing signal cube that shows the safe colour (white = no colour yet)
let _sigMat = null;
export function signalCube(L, { x = 0, y, z, size = 3.2 }) {
  const mat = _sigMat || (_sigMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.35 }));
  mat.color.set('#ffffff'); mat.emissive.set('#ffffff');
  const cube = new THREE.Mesh(ownBox(size, size, size, 0.4), mat);
  cube.position.set(x, y, z);
  L.root.add(cube);
  const frame = L.dyn((d) => {
    d.torus(size * 0.85, 0.12, 'chrome', [0, 0, 0], [Math.PI / 2, 0, 0], 40, 6);
    d.torus(size * 0.85, 0.12, 'chrome', [0, 0, 0], [0, 0, 0], 40, 6);
  });
  frame.position.set(x, y, z);
  L.addUpdater((dt, t) => { cube.rotation.y = t * 0.6; frame.rotation.y = -t * 0.4; frame.rotation.x = Math.sin(t * 0.5) * 0.3; });
  return {
    set(hex, k = 1) { mat.color.set(hex); mat.emissive.set(hex); mat.emissiveIntensity = 0.5 + k * 0.9; },
    cube,
  };
}
