// Kit 2: themed obstacle prefabs (neon, ice, lava, jungle, space, carnival)
import * as THREE from 'three';
import { V, platform } from './kit.js';
import { Builder } from '../gfx/builder.js';
import { M } from '../gfx/materials.js';
import { G } from '../core/globals.js';

const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const near = (p, d = 40) => G.camera && p.distanceTo(G.camera.position) < d;

// ---------- NEON ----------
// Laser sweeper: glowing beam arms around a disco hub (jump them!)
export function laserSweeper(L, { x, y, z, radius = 5, speed = 1.4, arms = 2, color = 'neonPink', phase = 0, h = 0.5 }) {
  const b = L.b;
  b.cyl(1.1, 1.3, 0.3, 'neonDark', [x, y + 0.15, z], null, 32);
  b.torus(1.15, 0.06, color, [x, y + 0.3, z], [Math.PI / 2, 0, 0], 32, 6);
  const rot = L.dyn((d) => {
    d.cyl(0.6, 0.7, 1.4, 'neonDark', [0, 0.9, 0], null, 24);
    d.sphere(0.75, 'chrome', [0, 1.9, 0], 1, 20);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; d.box(0.2, 0.2, 0.05, i % 2 ? 'neonCyan' : color, [Math.cos(a) * 0.72, 1.9, Math.sin(a) * 0.72], [0, -a + Math.PI / 2, 0], 0.02); }
    for (let k = 0; k < arms; k++) {
      const a = k / arms * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a);
      d.bar([cx * 0.6, h, cz * 0.6], [cx * radius, h, cz * radius], 0.16, color);
      d.bar([cx * 0.6, h, cz * 0.6], [cx * radius, h, cz * radius], 0.26, 'neonDark', { shadow: false });
      d.sphere(0.32, 'chrome', [cx * radius, h, cz * radius], 1, 14);
    }
  });
  rot.position.set(x, y, z);
  L.world.cyl({ radius: 0.75, height: 2.6, pos: [x, y + 1.3, z] });
  for (let k = 0; k < arms; k++) {
    const a = k / arms * Math.PI * 2, mid = (radius + 0.6) / 2;
    L.world.box({ size: [radius - 0.6, 0.5, 0.5], object: rot, offset: V(Math.cos(a) * mid, h, Math.sin(a) * mid), offsetQuat: Q(0, -a, 0), knock: 9, knockUp: 0.5, hazard: true });
  }
  L.addUpdater((dt, t) => { rot.rotation.y = phase + t * speed; });
}

// Beat bridge: two lanes of tiles that blink in and out on the beat (always one lane solid per row)
export function beatBridge(L, { y, z0, rows = 6, period = 2.4, colors = ['tileNeonPink', 'tileNeonCyan'] }) {
  const tiles = [];
  for (let r = 0; r < rows; r++) for (let lane = 0; lane < 2; lane++) {
    const group = (r + lane) % 2;
    const holder = L.dyn((d) => {
      d.box(3.2, 0.5, 3.0, colors[group], [0, -0.25, 0], null, 0.12, { uvScale: 0.3 });
      d.box(3.3, 0.1, 3.1, group ? 'neonCyan' : 'neonPink', [0, -0.52, 0], null, 0.04);
    });
    holder.position.set(lane ? 1.75 : -1.75, y, z0 + 1.6 + r * 3.3);
    const col = L.world.box({ size: [3.2, 0.55, 3.0], object: holder, offset: V(0, -0.25, 0) });
    tiles.push({ holder, col, group, r, lane });
  }
  const isOn = (g, ph) => (g === 0 ? (ph < 0.62 || ph >= 0.9) : (ph >= 0.4 || ph < 0.12));
  const remain = (g, ph) => { let k = 0; for (let s = 0; s < 1; s += 0.02) { if (!isOn(g, (ph + s) % 1)) break; k += 0.02; } return k; };
  L.addUpdater((dt, t) => {
    const ph = (t % period) / period;
    for (const tl of tiles) {
      const on = isOn(tl.group, ph);
      const rem = remain(tl.group, ph) * period;
      tl.col.enabled = on;
      tl.holder.visible = on || Math.sin(t * 40) > 0.7;
      const warn = on && rem < 0.4;
      tl.holder.position.y = y + (warn ? Math.sin(t * 50) * 0.05 : 0);
      tl.holder.scale.setScalar(on ? (warn ? 0.94 : 1) : 0.85);
    }
  });
  // which lane is safest at row r right now
  return (r) => {
    const ph = (L.t % period) / period;
    const g0 = (r) % 2, g1 = (r + 1) % 2;
    const r0 = isOn(g0, ph) ? remain(g0, ph) : -1, r1 = isOn(g1, ph) ? remain(g1, ph) : -1;
    return r0 >= r1 ? -1.75 : 1.75;
  };
}

// Laser gate row: three gates, one open at a time; closed gates zap you back
export function laserGateRow(L, { y, z, w = 14, period = 2.2, phase = 0 }) {
  const b = L.b;
  const gw = w / 3;
  const beams = [];
  for (let i = 0; i <= 3; i++) {
    const px = -w / 2 + i * gw;
    b.cyl(0.25, 0.3, 3.2, 'neonDark', [px, y + 1.6, z], null, 12);
    b.sphere(0.32, i % 2 ? 'neonCyan' : 'neonPink', [px, y + 3.3, z], 1, 12);
  }
  for (let g = 0; g < 3; g++) {
    const cx = -w / 2 + (g + 0.5) * gw;
    const grp = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, gw - 0.5, 6), M(g === 1 ? 'neonCyan' : 'neonPink'));
      m.rotation.z = Math.PI / 2; m.position.set(cx, y + 0.35 + k * 0.62, z);
      grp.add(m);
    }
    L.root.add(grp);
    const col = L.world.box({ size: [gw - 0.5, 3.2, 0.4], pos: [cx, y + 1.6, z], knock: 7, knockUp: 0.35, hazard: true, userData: { tall: true } });
    beams.push({ grp, col, cx });
  }
  let open = 1;
  const state = { open: 1 };
  L.addUpdater((dt, t) => {
    const slot = Math.floor((t + phase) / period);
    const ph = ((t + phase) % period) / period;
    open = [1, 0, 2, 1, 2, 0][slot % 6];
    state.open = open;
    beams.forEach((bm, i) => {
      const closed = i !== open;
      const flicker = !closed && ph > 0.82 ? Math.sin(t * 50) > 0 : false;
      bm.grp.visible = closed || flicker;
      bm.col.enabled = closed;
    });
  });
  return () => beams[state.open].cx;
}

// ---------- ICE ----------
// Ice spike popper: crystal spikes burst out of the floor
export function iceSpikes(L, x, y, z, period = 3, phase = 0) {
  const b = L.b;
  b.cyl(1.0, 1.0, 0.06, 'snow', [x, y + 0.11, z], null, 20);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 8, 24), new THREE.MeshStandardMaterial({ color: '#dff6ff', emissive: '#3fd0ff', emissiveIntensity: 0 }));
  ring.rotation.x = Math.PI / 2; ring.position.set(x, y + 0.14, z); L.root.add(ring);
  const head = L.dyn((d) => {
    d.add(new THREE.ConeGeometry(0.45, 2.0, 6), 'iceBlock', [0, 0, 0]);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; d.add(new THREE.ConeGeometry(0.25, 1.3, 6), 'iceBlock', [Math.cos(a) * 0.5, -0.35, Math.sin(a) * 0.5], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]); }
  });
  const col = L.world.cyl({ radius: 0.8, height: 1.8, object: head, offset: V(0, -0.2, 0), knock: 9, knockUp: 1.0, hazard: true });
  L.addUpdater((dt, t) => {
    const ph = ((t + phase) % period) / period;
    let h;
    if (ph < 0.55) h = 0; else if (ph < 0.6) h = (ph - 0.55) / 0.05; else if (ph < 0.82) h = 1; else if (ph < 0.92) h = 1 - (ph - 0.82) / 0.1; else h = 0;
    head.position.set(x, y - 1.2 + h * 2.1, z);
    ring.material.emissiveIntensity = ph > 0.36 && ph < 0.58 ? 1.8 + Math.sin(t * 30) * 1.2 : 0;
    col.enabled = h > 0.05;
  });
}

// Avalanche: snowballs that grow as they roll downhill
export function avalanche(L, { from, dir, count = 6, interval = 1.8, speed = 3.5, spread = 9, r0 = 0.7, r1 = 1.9, lifetime = 10 }) {
  const balls = [];
  const geo = new THREE.SphereGeometry(1, 26, 18);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, M('snowball')); m.castShadow = true; m.visible = false; L.root.add(m);
    const holder = new THREE.Group(); holder.position.set(0, -200, 0); L.root.add(holder);
    const col = L.world.sphere({ radius: r0, object: holder, knock: 11, knockUp: 0.45, hazard: true }); col.enabled = false;
    balls.push({ m, holder, col, vel: new THREE.Vector3(), alive: false, age: 0, r: r0, dist: 0 });
  }
  let timer = 0, idx = 0;
  const tn = new THREE.Vector3(), tp = new THREE.Vector3(), ax = new THREE.Vector3();
  L.addUpdater((dt) => {
    if (!L.started) return;
    timer -= dt;
    if (timer <= 0) {
      timer = interval * (0.7 + Math.random() * 0.6);
      const bl = balls[idx++ % balls.length];
      bl.alive = true; bl.age = 0; bl.dist = 0; bl.r = r0; bl.col.radius = r0; bl.col.updateBound();
      bl.holder.position.set(from.x + (Math.random() - 0.5) * spread, from.y, from.z);
      bl.vel.copy(dir).multiplyScalar(speed * (0.8 + Math.random() * 0.4));
      bl.col.enabled = true; bl.col._fresh = true; bl.m.visible = true;
    }
    for (const bl of balls) {
      if (!bl.alive) continue;
      bl.age += dt;
      bl.vel.y -= 24 * dt;
      const step = bl.vel.length() * dt;
      bl.holder.position.addScaledVector(bl.vel, dt);
      bl.dist += step;
      const r = Math.min(r1, r0 + bl.dist * 0.05);
      if (r !== bl.r) { bl.r = r; bl.col.radius = r; bl.col.updateBound(); }
      for (const c of L.world.query(bl.holder.position, r + 2)) {
        if (c === bl.col || !c.enabled || !c.solid || c.dynamic) continue;
        const pen = c.contact(bl.holder.position, r, tn, tp);
        if (pen > 0) { bl.holder.position.addScaledVector(tn, pen); const vn = bl.vel.dot(tn); if (vn < 0) bl.vel.addScaledVector(tn, -vn * 1.2); }
      }
      const hv = Math.hypot(bl.vel.x, bl.vel.z);
      if (hv > 0.01) { ax.set(bl.vel.z, 0, -bl.vel.x).normalize(); bl.m.rotateOnWorldAxis(ax, (hv / r) * dt); }
      bl.m.position.copy(bl.holder.position); bl.m.scale.setScalar(r);
      if (bl.age > lifetime || bl.holder.position.y < L.killY - 4) { bl.alive = false; bl.col.enabled = false; bl.m.visible = false; bl.holder.position.set(0, -200, 0); }
    }
  });
}

// ---------- LAVA ----------
// Meteor field: glowing target rings warn where flaming rocks will land
export function meteorField(L, { x0 = -9, x1 = 9, z0, z1, y, interval = 0.9, ents }) {
  const pool = [];
  const rockMat = M('basalt');
  for (let i = 0; i < 8; i++) {
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), rockMat); rock.castShadow = true;
    const trail = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4, 12, 1, true), M('fire'));
    trail.position.y = 2.2;
    const g = new THREE.Group(); g.add(rock, trail); g.visible = false; L.root.add(g);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 32), new THREE.MeshBasicMaterial({ color: '#ff3a1a', transparent: true, opacity: 0.8, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; L.root.add(ring);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(1.6, 28), new THREE.MeshBasicMaterial({ color: '#ff6a1a', transparent: true, opacity: 0.25, toneMapped: false, depthWrite: false }));
    dot.rotation.x = -Math.PI / 2; dot.visible = false; L.root.add(dot);
    const danger = { x: 0, z: 0, r: 2.0, on: () => false };
    L.dangers.push(danger);
    pool.push({ g, ring, dot, danger, t: -1, x: 0, z: 0 });
  }
  let timer = 1;
  const WARN = 1.7;
  L.addUpdater((dt) => {
    if (!L.started) return;
    timer -= dt;
    if (timer <= 0) {
      timer = interval * (0.6 + Math.random() * 0.8);
      const m = pool.find((p) => p.t < 0);
      if (m) {
        m.t = 0; m.x = x0 + Math.random() * (x1 - x0); m.z = z0 + Math.random() * (z1 - z0);
        m.ring.position.set(m.x, y + 0.08, m.z); m.dot.position.set(m.x, y + 0.07, m.z);
        m.ring.visible = true; m.dot.visible = true; m.g.visible = true;
        m.danger.x = m.x; m.danger.z = m.z; m.danger.on = () => m.t >= 0;
      }
    }
    for (const m of pool) {
      if (m.t < 0) continue;
      m.t += dt;
      const k = Math.min(1, m.t / WARN);
      m.ring.scale.setScalar(1.4 - k * 0.4);
      m.dot.material.opacity = 0.15 + k * 0.35;
      m.g.position.set(m.x + (1 - k) * 6, y + (1 - k * k) * 40, m.z - (1 - k) * 4);
      m.g.rotation.set(-0.4, 0, -0.3);
      if (m.t >= WARN) {
        const p = new THREE.Vector3(m.x, y + 0.5, m.z);
        if (near(p, 50)) { G.fx.puff(p, 14, 1.2, 5, '#ffb070'); G.fx.sparkle(p, 12, '#ff8a1a'); G.audio.play('bump', 0.8, 0.5); G.cam.addShake && near(p, 12) && G.cam.addShake(0.35); }
        if (ents) for (const e of ents()) {
          if (!e.active) continue;
          const dx = e.pos.x - m.x, dz = e.pos.z - m.z, d = Math.hypot(dx, dz);
          if (d < 2.0 && Math.abs(e.pos.y - y) < 2) e.knock(new THREE.Vector3(dx, 0, dz), 7, 0.8);
        }
        m.t = -1; m.g.visible = false; m.ring.visible = false; m.dot.visible = false; m.danger.on = () => false;
      }
    }
  });
}

// Sinking basalt pillar: sinks into the lava while you stand on it, then rises again
export function sinkPillar(L, { x, y, z, r = 1.7 }) {
  const holder = L.dyn((d) => {
    d.cyl(r, r * 1.05, 0.5, 'basalt', [0, -0.25, 0], null, 7, { uvScale: 0.5 });
    d.cyl(r * 1.05, r * 0.8, 9, 'basaltPlain', [0, -5, 0], null, 7, { uvScale: 0.3 });
    d.torus(r * 0.9, 0.06, 'lavaGlow', [0, 0.01, 0], [Math.PI / 2, 0, 0], 7, 4);
  });
  holder.position.set(x, y, z);
  const col = L.world.cyl({ radius: r, height: 0.6, object: holder, offset: V(0, -0.3, 0) });
  let load = 0, sink = 0;
  col.onContact = (e, n) => { if (n.y > 0.5) load = 0.15; };
  L.addUpdater((dt) => {
    load -= dt;
    sink = load > 0 ? Math.min(1.0, sink + dt * 0.45) : Math.max(0, sink - dt * 1.2);
    holder.position.y = y - sink;
  });
}

// Fire bar: chain of fireballs rotating around a pivot
export function fireBar(L, { x, y, z, len = 6, speed = 1.6, h = 0.55, phase = 0 }) {
  const b = L.b;
  b.cyl(0.7, 0.9, 1.2, 'basaltPlain', [x, y + 0.6, z], null, 10);
  b.sphere(0.45, 'lavaGlow', [x, y + 1.25, z], 1, 12);
  const rot = L.dyn((d) => {
    const n = Math.round(len / 0.75);
    for (let i = 1; i <= n; i++) d.sphere(0.34 - i * 0.008, i % 2 ? 'fire' : 'lavaGlow', [i * 0.75, h, 0], 1, 10);
    d.bar([0.5, h, 0], [len, h, 0], 0.12, 'basaltPlain');
  });
  rot.position.set(x, y, z);
  L.world.cyl({ radius: 0.8, height: 1.4, pos: [x, y + 0.7, z] });
  L.world.box({ size: [len - 0.5, 0.6, 0.6], object: rot, offset: V(len / 2 + 0.25, h, 0), knock: 9, knockUp: 0.55, hazard: true });
  L.addUpdater((dt, t) => { rot.rotation.y = phase + t * speed; });
}

// ---------- JUNGLE ----------
// Vine swing: a plank platform hanging from vines, swinging between two banks along Z
export function vineSwing(L, { x = 0, y, zMid, H = 9, amp = 0.55, speed = 0.9, phase = 0 }) {
  const b = L.b;
  const pivotY = y + H;
  for (const s of [-1, 1]) {
    b.cyl(0.35, 0.45, H + 6, 'bark', [x + s * 3.6, pivotY - (H + 6) / 2 + 1.5, zMid], null, 10);
    b.sphere(1.4, 'leaf', [x + s * 3.6, pivotY + 1.7, zMid], [1.3, 0.6, 1.3], 12);
  }
  b.cyl(0.3, 0.3, 7.6, 'bark', [x, pivotY + 0.4, zMid], [0, 0, Math.PI / 2], 10);
  const plat = L.dyn((d) => {
    d.box(4.6, 0.5, 4.0, 'planks', [0, -0.25, 0], null, 0.1, { uvScale: 0.4 });
    for (const sx of [-1, 1]) d.box(0.3, 0.3, 4.1, 'bark', [sx * 2.3, -0.35, 0], null, 0.08);
  });
  const vines = [];
  for (const sx of [-1, 1]) {
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 6), M('leafDark'));
    v.castShadow = true; L.root.add(v); vines.push({ v, sx });
  }
  const col = L.world.box({ size: [4.6, 0.55, 4.0], object: plat, offset: V(0, -0.25, 0) });
  const lowY = pivotY - H;
  L.addUpdater((dt, t) => {
    const a = Math.sin(t * speed + phase) * amp;
    plat.position.set(x, pivotY - H * Math.cos(a), zMid + H * Math.sin(a));
    for (const { v, sx } of vines) {
      const top = new THREE.Vector3(x + sx * 1.8, pivotY + 0.4, zMid);
      const bot = new THREE.Vector3(x + sx * 1.8, plat.position.y, plat.position.z);
      v.position.copy(top).add(bot).multiplyScalar(0.5);
      v.scale.y = top.distanceTo(bot);
      v.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize());
    }
  });
  void lowY;
  return { reach: H * Math.sin(amp), rise: H * (1 - Math.cos(amp)), col };
}

// Chomper plant: jaws snap shut periodically
export function chomper(L, { x, y, z, period = 3, phase = 0 }) {
  const b = L.b;
  b.cyl(0.25, 0.4, 1.0, 'leafDark', [x, y + 0.5, z], null, 10);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; b.sphere(0.6, 'leaf', [x + Math.cos(a) * 0.9, y + 0.12, z + Math.sin(a) * 0.9], [1.4, 0.2, 0.7], 10); }
  const head = new THREE.Group(); head.position.set(x, y + 1.0, z); L.root.add(head);
  const jaws = [];
  for (const s of [-1, 1]) {
    const jb = new Builder();
    jb.add(new THREE.SphereGeometry(1.3, 20, 12, 0, Math.PI), s > 0 ? 'red' : 'red', [0, 0, 0], [0, 0, 0], [1, 1, 0.9]);
    for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI; jb.cone(0.12, 0.45, 'white', [Math.cos(a) * 1.15, Math.sin(a) * 1.15 * 0.2, 0.05], [0, 0, a - Math.PI / 2], 6); }
    for (let i = 0; i < 4; i++) jb.sphere(0.12, 'yellow', [(i - 1.5) * 0.5, 0.75, 0.5], [1, 1, 0.5], 8);
    const jaw = jb.build('jaw');
    const pivot = new THREE.Group(); pivot.add(jaw); head.add(pivot);
    jaw.rotation.x = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    jaws.push({ pivot, s });
  }
  const col = L.world.cyl({ radius: 1.4, height: 2.2, pos: [x, y + 1.6, z], knock: 10, knockUp: 0.7, hazard: true, userData: { tall: true } });
  const danger = { x, z, r: 1.7, on: () => false };
  L.dangers.push(danger);
  L.addUpdater((dt, t) => {
    const ph = ((t + phase) % period) / period;
    // open: 0..0.6, quiver 0.45..0.6, snap 0.6..0.65, closed 0.65..0.85, reopen
    let open;
    if (ph < 0.6) open = 1; else if (ph < 0.65) open = 1 - (ph - 0.6) / 0.05; else if (ph < 0.85) open = 0; else open = (ph - 0.85) / 0.15;
    const quiver = ph > 0.42 && ph < 0.6 ? Math.sin(t * 50) * 0.08 : 0;
    jaws.forEach(({ pivot, s }) => { pivot.rotation.z = s * (0.15 + open * 1.0 + quiver); });
    col.enabled = ph >= 0.6 && ph < 0.88;
    danger.on = () => { const p2 = ((L.t + phase) % period) / period; return p2 > 0.38 && p2 < 0.9; };
  });
}

// River raft: log rafts drift downstream (along +Z) and sink at the end
export function raftRiver(L, { y, z0, z1, n = 4, speed = 2.3 }) {
  const len = z1 - z0;
  const rafts = [];
  for (let i = 0; i < n; i++) {
    const h = L.dyn((d) => {
      for (let k = 0; k < 6; k++) d.cyl(0.32, 0.32, 3.4, 'bark', [-1.6 + k * 0.64, -0.3, 0], [Math.PI / 2, 0, 0], 10);
      d.box(4.0, 0.12, 0.3, 'leafDark', [0, 0.02, 1.2], null, 0.04); d.box(4.0, 0.12, 0.3, 'leafDark', [0, 0.02, -1.2], null, 0.04);
    });
    const col = L.world.box({ size: [4.1, 0.62, 3.4], object: h, offset: V(0, -0.3, 0) });
    rafts.push({ h, col, off: (i / n) * len });
  }
  L.addUpdater((dt, t) => {
    for (const r of rafts) {
      const d = (r.off + t * speed) % (len + 6);
      let yy = y, zz = z0 - 3 + d;
      if (zz > z1 - 1) yy = y - (zz - (z1 - 1)) * 0.9;
      const bob = Math.sin(t * 2 + r.off) * 0.06;
      if (d < 0.05) r.col._fresh = true;
      r.h.position.set(Math.sin(t * 0.6 + r.off) * 0.6, yy + bob, zz);
      r.col.enabled = zz > z0 - 2.5;
    }
  });
}

// ---------- SPACE ----------
// Low gravity zone with glowing gate
export function lowGravity(L, { z0, z1, y, w = 16, mul = 0.38 }) {
  const box = new THREE.Box3(new THREE.Vector3(-w / 2 - 4, y - 8, z0), new THREE.Vector3(w / 2 + 4, y + 14, z1));
  L.zones.push({ box, fn: (e) => { e.gravMul = mul; } });
  for (const zz of [z0, z1]) {
    L.b.torus(6.5, 0.18, 'neonCyan', [0, y + 2.5, zz], [0, 0, 0], 48, 8, Math.PI);
    L.b.torus(6.2, 0.06, 'neonPink', [0, y + 2.5, zz], [0, 0, 0], 48, 6, Math.PI);
  }
}

// Orbiting asteroid platforms around a central pylon
export function orbitRing(L, { x = 0, y, z, R = 6, n = 5, speed = 0.45, pr = 1.8, style = 'asteroid' }) {
  const b = L.b;
  if (style === 'duck') {
    b.cyl(0.6, 0.8, 9, 'stripeVPink', [x, y - 5, z], null, 16);
    b.cyl(0.15, 0.15, 3, 'white', [x, y + 1.5, z], null, 8);
    b.sphere(0.5, 'pink', [x, y + 3.1, z], 1, 14);
  } else {
    b.cyl(0.8, 1.0, 10, 'metalPanel', [x, y - 5.5, z], null, 16);
    b.cyl(0.15, 0.15, 3, 'chrome', [x, y + 1.5, z], null, 8);
    b.sphere(0.5, 'neonCyan', [x, y + 3.1, z], 1, 14);
    b.torus(0.9, 0.06, 'neonPink', [x, y + 3.1, z], [Math.PI / 2, 0, 0], 24, 6);
  }
  const hubR = 2.6;
  b.cyl(hubR, hubR * 0.8, 0.8, style === 'duck' ? 'tileYellow' : 'metalPanel', [x, y - 0.4, z], null, 32, { uvScale: 0.5 });
  b.torus(hubR, 0.1, style === 'duck' ? 'pink' : 'neonCyan', [x, y + 0.01, z], [Math.PI / 2, 0, 0], 32, 6);
  L.world.cyl({ radius: hubR, height: 0.8, pos: [x, y - 0.4, z] });
  const spin = new THREE.Group(); spin.position.set(x, y, z); L.root.add(spin);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    const p = new THREE.Group();
    const bb = new Builder();
    if (style === 'duck') {
      bb.sphere(pr * 1.05, 'yellow', [0, -0.45, 0], [1, 0.45, 1.25], 24);
      bb.cyl(pr * 0.95, pr * 0.95, 0.2, 'tileYellow', [0, -0.08, 0], null, 24, { uvScale: 0.5 });
      bb.sphere(0.8, 'yellow', [0, 0.9, pr * 0.95], 1, 18);
      bb.sphere(0.35, 'orange', [0, 0.75, pr * 0.95 + 0.75], [1, 0.45, 1.2], 12);
      for (const s2 of [-1, 1]) bb.sphere(0.12, 'navy', [s2 * 0.32, 1.1, pr * 0.95 + 0.6], 1, 8);
    } else {
      bb.add(new THREE.IcosahedronGeometry(1, 2), 'basaltPlain', [0, -0.9, 0], [0, 0, 0], [pr * 1.05, 0.9, pr * 1.05]);
      bb.cyl(pr, pr, 0.25, 'metalPanel', [0, -0.12, 0], null, 24, { uvScale: 0.5 });
      bb.torus(pr, 0.07, 'neonCyan', [0, 0.0, 0], [Math.PI / 2, 0, 0], 28, 6);
    }
    p.add(bb.build('ast'));
    p.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
    spin.add(p);
    L.world.cyl({ radius: pr, height: 0.5, object: p, offset: V(0, -0.2, 0) });
  }
  L.addUpdater((dt, t) => { spin.rotation.y = t * speed; spin.children.forEach((c, i) => { c.rotation.y = -t * speed; c.position.y = Math.sin(t * 1.3 + i) * 0.25; }); });
}

// Tractor beam: a UFO lifts Wobblers straight up to the next level
export function tractorBeam(L, { x = 0, y, z, h = 7, r = 2.0 }) {
  const b = L.b;
  b.cyl(r + 0.3, r + 0.5, 0.2, 'metalPanel', [x, y + 0.05, z], null, 28);
  b.torus(r + 0.2, 0.08, 'neonLime', [x, y + 0.18, z], [Math.PI / 2, 0, 0], 32, 6);
  const ufo = new THREE.Group();
  const ub = new Builder();
  ub.sphere(3.2, 'chrome', [0, 0, 0], [1, 0.32, 1], 32);
  ub.sphere(1.5, 'glass', [0, 0.7, 0], [1, 0.7, 1], 24);
  ub.torus(3.0, 0.15, 'neonLime', [0, -0.1, 0], [Math.PI / 2, 0, 0], 40, 6);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ub.sphere(0.2, i % 2 ? 'neonLime' : 'neonCyan', [Math.cos(a) * 2.6, -0.45, Math.sin(a) * 2.6], 1, 8); }
  ufo.add(ub.build('ufo'));
  ufo.position.set(x, y + h + 3.4, z);
  L.root.add(ufo);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, h + 3, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#b0ff8a', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  beam.position.set(x, y + (h + 3) / 2, z); L.root.add(beam);
  const box = new THREE.Box3(new THREE.Vector3(x - r, y - 0.5, z - r), new THREE.Vector3(x + r, y + h + 1.2, z + r));
  L.zones.push({ box, fn: (e) => {
    const dx = e.pos.x - x, dz = e.pos.z - z;
    if (dx * dx + dz * dz > r * r) return;
    e.gravMul = 0;
    if (e.vel.y < 4.5) e.vel.y += 0.6;
    if (e.state === 'tumble') e.state = 'normal';
  } });
  L.addUpdater((dt, t) => { ufo.rotation.y = t * 0.8; ufo.position.y = y + h + 3.4 + Math.sin(t * 1.5) * 0.2; beam.material.opacity = 0.14 + Math.sin(t * 6) * 0.04; });
}

// ---------- CARNIVAL ----------
// Ferris wheel: level gondolas carry Wobblers up (rotating in the Y/Z plane)
export function ferrisWheel(L, { x = 0, y, z, R = 8.5, n = 8, speed = 0.26, solid = true }) {
  const cy = y + R + 0.25;
  const b = L.b;
  for (const s of [-1, 1]) {
    b.bar([x + s * 2.6, y - 6, z - 5], [x + s * 2.4, cy, z], 0.25, 'white');
    b.bar([x + s * 2.6, y - 6, z + 5], [x + s * 2.4, cy, z], 0.25, 'white');
  }
  b.cyl(0.4, 0.4, 5.4, 'chrome', [x, cy, z], [0, 0, Math.PI / 2], 16);
  const wheel = L.dyn((d) => {
    for (const s of [-1, 1]) {
      d.torus(R, 0.16, 'white', [s * 2.2, 0, 0], [0, Math.PI / 2, 0], 64, 8);
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; d.sphere(0.16, i % 2 ? 'bulbPink' : 'bulb', [s * 2.2, Math.sin(a) * R, Math.cos(a) * R], 1, 8); }
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; d.bar([s * 2.2, 0, 0], [s * 2.2, Math.sin(a) * R, Math.cos(a) * R], 0.08, 'white'); }
    }
    d.cyl(1.0, 1.0, 4.6, 'pink', [0, 0, 0], [0, 0, Math.PI / 2], 20);
  });
  wheel.position.set(x, cy, z);
  const gons = [];
  for (let i = 0; i < n; i++) {
    const g = L.dyn((d) => {
      d.box(3.6, 0.35, 3.0, 'stripePY', [0, -0.18, 0], null, 0.12, { uvScale: 0.5 });
      d.box(3.6, 0.9, 0.2, i % 2 ? 'cyan' : 'pink', [0, 0.45, -1.4], null, 0.08);
      for (const s of [-1, 1]) d.cyl(0.06, 0.06, 2.6, 'chrome', [s * 1.7, 1.3, -1.3], null, 6);
      d.box(3.8, 0.12, 0.6, 'yellow', [0, 2.6, -1.3], null, 0.05);
    });
    const col = solid ? L.world.box({ size: [3.6, 0.4, 3.0], object: g, offset: V(0, -0.18, 0) }) : null;
    gons.push({ g, a0: i / n * Math.PI * 2, col });
  }
  L.addUpdater((dt, t) => {
    const th = t * speed;
    wheel.rotation.x = -th;
    for (const gg of gons) { const a = gg.a0 + th; gg.g.position.set(x, cy + Math.sin(a) * R - 0.35, z + Math.cos(a) * R); }
  });
  return { cy, R };
}

// Whack mallet: swings down to smash across the path, telegraphed by a shadow target
export function mallet(L, { x, y, z, side = 1, reach = 5, period = 3.2, phase = 0 }) {
  const b = L.b;
  const px = x + side * (reach + 0.6);
  b.box(1.2, 3.2, 1.2, 'stripeVPink', [px, y + 1.6, z], null, 0.2);
  b.sphere(0.7, 'yellow', [px, y + 3.3, z], 1, 14);
  const piv = new THREE.Group(); piv.position.set(px, y + 3.3, z); L.root.add(piv);
  const arm = L.dyn((d) => {
    d.cyl(0.18, 0.18, reach, 'wood', [-side * reach / 2, 0, 0], [0, 0, Math.PI / 2], 10);
    d.cyl(1.0, 1.0, 2.4, 'red', [-side * reach, 0, 0], [Math.PI / 2, 0, 0], 24);
    for (const s of [-1, 1]) { d.cyl(1.05, 1.05, 0.25, 'white', [-side * reach, 0, s * 1.05], [Math.PI / 2, 0, 0], 24); d.cyl(0.6, 0.6, 0.12, 'yellow', [-side * reach, 0, s * 1.25], [Math.PI / 2, 0, 0], 20); }
  }, piv);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshBasicMaterial({ color: '#2a0a2a', transparent: true, opacity: 0, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(x + side * (0.6) - side * 0.6 + (px - side * reach - x) + (x - (px - side * reach)), y + 0.06, z);
  shadow.position.x = px - side * reach;
  L.root.add(shadow);
  const col = L.world.cyl({ radius: 1.0, height: 2.4, object: arm, offset: V(-side * reach, 0, 0), offsetQuat: Q(Math.PI / 2, 0, 0), knock: 12, knockUp: 0.8, hazard: true });
  const danger = { x: px - side * reach, z, r: 1.6, on: () => false };
  L.dangers.push(danger);
  L.addUpdater((dt, t) => {
    const ph = ((t + phase) % period) / period;
    // up (raised) -> windup -> slam -> rest -> lift
    let ang;
    if (ph < 0.45) ang = 1.35; else if (ph < 0.62) ang = 1.35 + (ph - 0.45) / 0.17 * 0.35; else if (ph < 0.68) ang = 1.7 - (ph - 0.62) / 0.06 * 1.7; else if (ph < 0.82) ang = 0; else ang = (ph - 0.82) / 0.18 * 1.35;
    piv.rotation.z = -side * ang;
    shadow.material.opacity = ph > 0.4 && ph < 0.7 ? 0.25 + (ph - 0.4) * 1.5 : 0;
    col.knock = ph >= 0.6 && ph < 0.7 ? 12 : 0;
    danger.on = () => { const p2 = ((L.t + phase) % period) / period; return p2 > 0.4 && p2 < 0.7; };
  });
}

// Bumper cars driving around an arena
export function bumperCars(L, { y, z0, z1, w = 18, n = 5 }) {
  const cars = [];
  const cols = ['red', 'cyan', 'yellow', 'lime', 'purple', 'orange'];
  for (let i = 0; i < n; i++) {
    const car = L.dyn((d) => {
      d.box(2.2, 0.7, 2.8, cols[i % cols.length], [0, 0.55, 0], null, 0.3);
      d.torus(1.55, 0.22, 'rubber', [0, 0.3, 0], [Math.PI / 2, 0, 0], 32, 8, Math.PI * 2, { shadow: true });
      d.box(1.6, 0.5, 0.9, 'white', [0, 1.05, -0.5], null, 0.2);
      d.cyl(0.05, 0.05, 2.4, 'chrome', [0, 2.0, -0.9], null, 6);
      d.sphere(0.18, 'bulb', [0, 3.2, -0.9], 1, 8);
    });
    const col = L.world.box({ size: [2.6, 1.1, 3.2], object: car, offset: V(0, 0.55, 0), knock: 7, knockUp: 0.4, hazard: true });
    cars.push({ car, col, ax: 0.35 + Math.random() * 0.3, az: 0.25 + Math.random() * 0.3, ph: i * 1.3 });
  }
  const cz = (z0 + z1) / 2, hz = (z1 - z0) / 2 - 2, hx = w / 2 - 2;
  L.addUpdater((dt, t) => {
    for (const c of cars) {
      const px = Math.sin(t * c.ax + c.ph) * hx, pz = cz + Math.sin(t * c.az * 1.7 + c.ph * 2) * hz;
      const vx = Math.cos(t * c.ax + c.ph) * hx * c.ax, vz = Math.cos(t * c.az * 1.7 + c.ph * 2) * hz * c.az * 1.7;
      c.car.position.set(px, y, pz);
      c.car.rotation.y = Math.atan2(vx, vz);
    }
  });
}

// Carousel: spinning platform with bobbing poles (obstacles) under a striped canopy
export function carousel(L, { x = 0, y, z, R = 8, speed = 0.55 }) {
  const holder = L.dyn((d) => {
    d.cyl(R, R, 0.3, 'radialRainbow', [0, -0.05, 0], null, 64);
    d.cyl(R + 0.1, R - 0.3, 0.9, 'purple', [0, -0.6, 0], null, 64);
    d.torus(R, 0.16, 'yellow', [0, 0.06, 0], [Math.PI / 2, 0, 0], 72, 8);
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; d.sphere(0.13, i % 2 ? 'bulb' : 'bulbPink', [Math.cos(a) * R, -0.45, Math.sin(a) * R], 1, 8); }
    d.cyl(0.9, 0.9, 7, 'stripeVPink', [0, 3.5, 0], null, 24);
    d.cone(R * 0.85, 2.4, 'radialPink', [0, 8.0, 0], null, 32);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; d.cyl(0.1, 0.1, 6.8, 'gold', [Math.cos(a) * R * 0.62, 3.4, Math.sin(a) * R * 0.62], null, 8); }
  });
  holder.position.set(x, y, z);
  L.world.cyl({ radius: R, height: 0.9, object: holder, offset: V(0, -0.4, 0) });
  L.world.cyl({ radius: 0.9, height: 7, object: holder, offset: V(0, 3.5, 0) });
  const seats = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const seat = L.dyn((d) => {
      d.sphere(0.75, ['pink', 'cyan', 'yellow', 'lime', 'purple', 'orange'][i], [0, 0, 0], [1, 0.8, 1.3], 16);
      d.cyl(0.65, 0.65, 0.2, 'white', [0, -0.45, 0], null, 16);
    }, holder);
    seat.position.set(Math.cos(a) * R * 0.62, 1.2, Math.sin(a) * R * 0.62);
    L.world.box({ size: [1.4, 1.2, 1.8], object: seat, offset: V(0, 0, 0), knock: 5, knockUp: 0.3 });
    seats.push({ seat, i });
  }
  L.addUpdater((dt, t) => { holder.rotation.y = t * speed; for (const s of seats) s.seat.position.y = 1.0 + Math.sin(t * 2.2 + s.i) * 0.6; });
}

export { platform };
