// Whirligig - survival: spinning turntable, accelerating sweepers and a crumbling outer ring
import * as THREE from 'three';
import { V, lampPost, bunting } from './kit.js';
import { Builder } from '../gfx/builder.js';
import { M } from '../gfx/materials.js';

const R_IN = 11, R_OUT = 16.5, SEGS = 12;

function sectorGeo(r0, r1, a0, a1, h) {
  const sh = new THREE.Shape();
  const n = 10;
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); const p = [Math.cos(a) * r1, Math.sin(a) * r1]; if (i === 0) sh.moveTo(...p); else sh.lineTo(...p); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * (i / n); sh.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, 0);
  return g;
}

export default {
  id: 'whirligig',
  name: 'Whirligig',
  type: 'survival',
  theme: 'twilight',
  music: 'survival',
  timeLimit: 75,
  desc: 'Jump the spinning sweepers and don\'t fall as the arena breaks apart!',
  tip: 'Time your jumps over the sweeper arms!',
  build(L, ctx) {
    // turntable
    const table = L.dyn((d) => {
      d.cyl(R_IN, R_IN, 0.25, 'radialPurple', [0, -0.1, 0], null, 72);
      d.cyl(R_IN + 0.1, R_IN - 0.4, 1.2, 'purple', [0, -0.8, 0], null, 72);
      d.torus(R_IN, 0.18, 'white', [0, 0.02, 0], [Math.PI / 2, 0, 0], 96, 10);
      for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; d.sphere(0.13, i % 2 ? 'bulbPink' : 'bulbCyan', [Math.cos(a) * (R_IN - 0.5), 0.04, Math.sin(a) * (R_IN - 0.5)], [1, 0.4, 1], 8); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; d.cyl(0.45, 0.45, 0.06, 'yellow', [Math.cos(a) * 6, 0.05, Math.sin(a) * 6], null, 20); }
    });
    const tableCol = L.world.cyl({ radius: R_IN, height: 0.6, object: table, offset: V(0, -0.27, 0) });
    let tableSpeed = 0.18;
    // central hub
    const b = L.b;
    b.cyl(2.0, 2.4, 0.6, 'rubber', [0, 0.3, 0], null, 40);
    b.torus(2.1, 0.12, 'chrome', [0, 0.6, 0], [Math.PI / 2, 0, 0], 40, 8);
    L.world.cyl({ radius: 2.1, height: 3.2, pos: [0, 1.6, 0] });
    const hub = L.dyn((d) => {
      d.cyl(1.5, 1.7, 2.6, 'stripeVPink', [0, 1.9, 0], null, 40);
      d.sphere(1.6, 'yellow', [0, 3.2, 0], [1, 0.6, 1], 32);
      d.sphere(0.4, 'bulbPink', [0, 4.15, 0], 1, 16);
      for (let i = 0; i < 2; i++) armVis(d, i);
    });
    function armVis(d, i) {
      const a = i / 3 * Math.PI * 2;
      const cx = Math.cos(a), cz = Math.sin(a);
      d.bar([cx * 1.6, 0.6, cz * 1.6], [cx * (R_OUT - 0.4), 0.6, cz * (R_OUT - 0.4)], 0.32, i === 2 ? 'foamYellow' : 'foamPink');
      for (let k = 1; k < 9; k++) { const rr = 1.6 + (R_OUT - 2) * k / 9; d.torus(0.33, 0.05, 'white', [cx * rr, 0.6, cz * rr], [0, -a + Math.PI / 2, 0], 20, 6); }
      d.sphere(0.48, 'cyan', [cx * (R_OUT - 0.3), 0.6, cz * (R_OUT - 0.3)], 1, 16);
    }
    const arm3 = L.dyn((d) => armVis(d, 2), hub);
    arm3.scale.setScalar(0.001);
    const armCols = [];
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2;
      const mid = (R_OUT + 1.6) / 2;
      const c = L.world.box({ size: [R_OUT - 1.8, 0.66, 0.66], object: hub, offset: V(Math.cos(a) * mid, 0.6, Math.sin(a) * mid), offsetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)), knock: 7, knockUp: 0.5, hazard: true });
      armCols.push(c);
    }
    // third arm starts hidden
    armCols[2].enabled = false;
    const arm3Visual = { shown: false };
    // outer ring sectors
    const segs = [];
    const segMats = ['tilePink', 'tileYellow', 'tileBlue', 'tileMint'];
    for (let i = 0; i < SEGS; i++) {
      const a0 = (i / SEGS) * Math.PI * 2 + 0.01, a1 = ((i + 1) / SEGS) * Math.PI * 2 - 0.01;
      const bb = new Builder();
      bb.add(sectorGeo(R_IN + 0.2, R_OUT, a0, a1, 0.8), segMats[i % 4], [0, 0, 0], null, null, { uvScale: 0.3 });
      const am = (a0 + a1) / 2;
      bb.sphere(0.16, 'bulb', [Math.cos(am) * (R_OUT + 0.05), -0.4, Math.sin(am) * (R_OUT + 0.05)], 1, 8);
      bb.cyl(0.9, 0.3, 3, 'purple', [Math.cos(am) * 13.8, -2.3, Math.sin(am) * 13.8], null, 12);
      if (i % 3 === 1) {
        bb.cyl(0.7, 0.8, 1.6, 'stripeVCyan', [Math.cos(am) * 14.6, 0.8, Math.sin(am) * 14.6], null, 20);
        bb.sphere(0.75, 'pink', [Math.cos(am) * 14.6, 1.6, Math.sin(am) * 14.6], [1, 0.5, 1], 16);
      }
      const g = bb.build('seg');
      const holder = new THREE.Group(); holder.add(g); L.root.add(holder);
      const mid = (R_IN + R_OUT) / 2 + 0.1;
      const tw = 2 * Math.PI * mid / SEGS;
      const col = L.world.box({ size: [R_OUT - R_IN, 0.9, tw + 0.2], object: holder, offset: V(Math.cos(am) * mid, -0.4, Math.sin(am) * mid), offsetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -am, 0)) });
      let bump = null;
      if (i % 3 === 1) bump = L.world.cyl({ radius: 0.8, height: 1.7, object: holder, offset: V(Math.cos(am) * 14.6, 0.85, Math.sin(am) * 14.6), knock: 8, knockUp: 0.4 });
      segs.push({ holder, col, bump, state: 0, t: 0, am, mesh: g });
    }
    // decorative rim posts
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; lampPost(L, Math.cos(a) * 22, -3, Math.sin(a) * 22, i % 2 ? 'bulbPink' : 'bulbCyan'); L.b.cyl(1.2, 0.5, 5, 'purple', [Math.cos(a) * 22, -5.5, Math.sin(a) * 22], null, 12); }
    bunting(L, V(-22, 3.5, -3), V(22, 3.5, -3), 30, 2);

    // spawns in a ring
    L.spawns = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const r = i % 2 ? 6.5 : 9;
      L.spawns.push({ pos: V(Math.cos(a) * r, 0.6, Math.sin(a) * r), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) });
    }
    L.center = V(0, 0, 0);
    L.radius = 60;
    L.killY = -6;
    L.introPath = [V(0, 30, -40), V(30, 20, -10), V(20, 14, 25), V(-10, 10, 25), V(0, 9, 22)];
    L.introLook = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 1, 0), V(0, 1, 0)];
    L.spawnYaw = Math.PI;

    // dynamics
    let dropOrder = [];
    let nextDrop = 14;
    let hubSpeed = 0.42;
    L.addUpdater((dt, t) => {
      const rt = L.started ? t - (L.startTime || 0) : 0;
      if (L.started) {
        hubSpeed = 0.45 + Math.min(1.0, rt * 0.016);
        if (rt > 28) tableSpeed = -0.45; else tableSpeed = 0.2;
        if (rt > 38 && !arm3Visual.shown) { arm3Visual.shown = true; armCols[2].enabled = true; if (L.onEvent) L.onEvent('A third sweeper joins the party!'); }
        for (const c of armCols) { c.knock = 4.5 + hubSpeed * 6; c.knockUp = 0.55; }
        if (arm3Visual.shown && arm3.scale.x < 1) arm3.scale.setScalar(Math.min(1, arm3.scale.x + dt * 2));
      }
      hub.rotation.y += dt * hubSpeed * (L.started ? 1 : 0.4);
      table.rotation.y += dt * tableSpeed;
      // ring drops
      if (L.started && rt > nextDrop) {
        if (!dropOrder.length) dropOrder = segs.map((s, i) => i).filter((i) => segs[i].state === 0).sort(() => Math.random() - 0.5);
        const i = dropOrder.shift();
        if (i !== undefined && segs.filter((s) => s.state === 0).length > 2) { segs[i].state = 1; segs[i].t = 0; }
        nextDrop = rt + Math.max(1.6, 3.8 - rt * 0.04);
      }
      for (const s of segs) {
        if (s.state === 1) {
          s.t += dt;
          s.holder.position.set((Math.random() - 0.5) * 0.15, Math.sin(s.t * 40) * 0.04, (Math.random() - 0.5) * 0.15);
          if (s.t > 1.6) { s.state = 2; s.t = 0; s.col.enabled = false; if (s.bump) s.bump.enabled = false; }
        } else if (s.state === 2) {
          s.t += dt;
          s.holder.position.y = -s.t * s.t * 10;
          s.holder.rotation.x = s.t * 0.3;
          if (s.t > 2.5) { s.state = 3; s.holder.visible = false; }
        }
      }
    });
    // flashing warning on segments about to drop
    const warnMat = M('glowRed');
    L.addUpdater((dt, t) => {
      for (const s of segs) {
        if (s.state === 1) {
          const on = Math.sin(t * 25) > 0;
          s.mesh.children.forEach((m) => { if (!m.userData.orig) m.userData.orig = m.material; m.material = on ? warnMat : m.userData.orig; });
        }
      }
    });

    L.segs = segs;
    L.botThink = (bot, dt, world) => {
      const e = bot.e;
      const alive = segs.filter((s) => s.state === 0);
      bot.wanderIn(V(0, 0, 0), Math.random() < 0.6 ? R_IN - 1 : R_OUT - 2.5, dt, (p) => {
        const r = Math.hypot(p.x, p.z);
        if (r < 3) return false;
        if (r < R_IN - 0.5) return true;
        const a = Math.atan2(p.z, p.x);
        return alive.some((s) => Math.abs(((a - s.am + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.22);
      });
      // prefer inner area as ring drops
      const r = Math.hypot(e.pos.x, e.pos.z);
      if (r > R_IN - 0.5 && segs.some((s) => s.state === 1 && Math.abs(((Math.atan2(e.pos.z, e.pos.x) - s.am + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.35)) {
        e.input.x = -e.pos.x / r; e.input.z = -e.pos.z / r;
      }
      bot.edgeAvoid(world, 1.5);
      bot.hazardReact(world);
    };
    L.respawnPoint = () => ({ pos: V(0, 1, 6), yaw: 0 });
    void tableCol; void ctx;
    L.finalize();
  },
};
