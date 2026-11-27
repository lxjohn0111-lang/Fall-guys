// Ball Bash - survival: candy cannons fire giant balls across the arena. Don't get bowled off!
import * as THREE from 'three';
import { V, lampPost, bunting, bumper } from './kit.js';
import { M } from '../gfx/materials.js';
import { G } from '../core/globals.js';

const R_A = 15;

export default {
  id: 'ballbash',
  name: 'Ball Bash',
  type: 'survival',
  theme: 'sunset',
  music: 'survival',
  timeLimit: 75,
  desc: 'Candy cannons fire giant balls across the arena. Dodge them and stay on!',
  tip: 'Watch the glowing cannons - they fire next!',
  build(L) {
    const b = L.b;
    // arena: big round candy plate
    b.cyl(R_A, R_A, 0.25, 'radialYellow', [0, -0.12, 0], null, 72);
    b.cyl(R_A + 0.1, R_A - 0.6, 1.4, 'stripeOW', [0, -0.95, 0], null, 72, { uvScale: 0.4 });
    b.torus(R_A, 0.2, 'white', [0, 0.02, 0], [Math.PI / 2, 0, 0], 96, 10);
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; b.sphere(0.14, i % 2 ? 'bulb' : 'bulbPink', [Math.cos(a) * (R_A + 0.05), -0.7, Math.sin(a) * (R_A + 0.05)], [0.6, 1, 0.6], 8); }
    b.cyl(5, 1.5, 9, 'orange', [0, -6.4, 0], null, 24);
    L.world.cyl({ radius: R_A, height: 1.6, pos: [0, -0.8, 0] });
    for (const [x, z] of [[-5, -5], [5, 5], [5, -5], [-5, 5]]) bumper(L, x, 0, z, 0.8);
    // cannons around the rim
    const cannons = [];
    const N = 6;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + 0.26;
      const cx = Math.cos(a) * (R_A + 4.2), cz = Math.sin(a) * (R_A + 4.2);
      const yaw = Math.atan2(-cx, -cz);
      b.cyl(1.8, 2.2, 3, 'purple', [cx, -1.6, cz], null, 24);
      b.group([cx, 0, cz], [0, yaw, 0], () => {
        b.box(3, 1.2, 3.2, 'pink', [0, 0.4, -0.2], null, 0.3);
        for (const s of [-1, 1]) { b.cyl(0.9, 0.9, 0.35, 'wood', [s * 1.6, 0.6, -0.2], [0, 0, Math.PI / 2], 20); b.cyl(0.25, 0.25, 0.4, 'chrome', [s * 1.75, 0.6, -0.2], [0, 0, Math.PI / 2], 10); }
        b.cyl(1.25, 1.45, 4.2, i % 2 ? 'stripeVCyan' : 'stripeVPink', [0, 1.9, 0.6], [Math.PI / 2 - 0.12, 0, 0], 28);
        b.torus(1.3, 0.16, 'yellow', [0, 2.15, 2.6], [-0.12, 0, 0], 28, 8);
        b.sphere(1.3, 'rubber', [0, 1.6, -1.5], 1, 18);
      });
      const glow = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.14, 8, 28), new THREE.MeshStandardMaterial({ color: '#ffe0e8', emissive: '#ff3d8b', emissiveIntensity: 0 }));
      glow.position.set(cx + Math.sin(yaw) * 2.75, 2.2, cz + Math.cos(yaw) * 2.75);
      glow.rotation.y = yaw;
      L.root.add(glow);
      cannons.push({ x: cx, z: cz, yaw, glow, next: 3 + i * 0.9, warn: 0 });
    }
    // ball pool
    const balls = [];
    const geo = new THREE.SphereGeometry(1, 30, 22);
    const mats = ['dotsPink', 'dotsCyan', 'dotsYellow'];
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(geo, M(mats[i % 3]));
      m.castShadow = true; m.visible = false;
      L.root.add(m);
      const holder = new THREE.Group(); holder.position.set(0, -200, 0); L.root.add(holder);
      const col = L.world.sphere({ radius: 1.4, object: holder, knock: 10, knockUp: 0.5, hazard: true });
      col.enabled = false;
      balls.push({ m, holder, col, vel: new THREE.Vector3(), alive: false, r: 1.4 });
    }
    const fire = (cn, mega) => {
      const bl = balls.find((k) => !k.alive);
      if (!bl) return;
      const r = mega ? 2.3 : 1.3 + Math.random() * 0.4;
      bl.r = r; bl.col.radius = r; bl.col.updateBound();
      bl.m.scale.setScalar(r);
      bl.alive = true; bl.m.visible = true; bl.col.enabled = true; bl.col._fresh = true;
      const dirYaw = cn.yaw + (Math.random() - 0.5) * 0.5;
      bl.holder.position.set(cn.x + Math.sin(cn.yaw) * 3, r + 0.4, cn.z + Math.cos(cn.yaw) * 3);
      const sp = (mega ? 8 : 10) + Math.min(6, L.t * 0.06) + Math.random() * 3;
      bl.vel.set(Math.sin(dirYaw) * sp, 3, Math.cos(dirYaw) * sp);
      if (G.camera && bl.holder.position.distanceTo(G.camera.position) < 45) { G.audio.play('bump', 0.6, 0.6); G.fx.puff(bl.holder.position.clone(), 10, 1.0, 3); }
    };
    const tmpN = new THREE.Vector3(), tmpP = new THREE.Vector3(), ax = new THREE.Vector3();
    let megaT = 25;
    L.addUpdater((dt) => {
      const rt = L.started ? L.t - (L.startTime || 0) : 0;
      if (L.started) {
        const rate = Math.max(1.0, 3.2 - rt * 0.03);
        for (const cn of cannons) {
          cn.next -= dt;
          cn.warn = cn.next < 0.9 ? 1 : 0;
          cn.glow.material.emissiveIntensity = cn.warn ? 1.5 + Math.sin(L.t * 30) * 1.2 : 0;
          if (cn.next <= 0) {
            const mega = rt > megaT && Math.random() < 0.25;
            fire(cn, mega);
            cn.next = rate * cannons.length * (0.55 + Math.random() * 0.6);
          }
        }
      }
      for (const bl of balls) {
        if (!bl.alive) continue;
        bl.vel.y -= 24 * dt;
        bl.holder.position.addScaledVector(bl.vel, dt);
        const cand = L.world.query(bl.holder.position, bl.r + 2);
        for (const c of cand) {
          if (c === bl.col || !c.enabled || !c.solid || c.dynamic) continue;
          const pen = c.contact(bl.holder.position, bl.r, tmpN, tmpP);
          if (pen > 0) { bl.holder.position.addScaledVector(tmpN, pen); const vn = bl.vel.dot(tmpN); if (vn < 0) bl.vel.addScaledVector(tmpN, -vn * 1.3); }
        }
        const hv = Math.hypot(bl.vel.x, bl.vel.z);
        if (hv > 0.01) { ax.set(bl.vel.z, 0, -bl.vel.x).normalize(); bl.m.rotateOnWorldAxis(ax, (hv / bl.r) * dt); }
        bl.m.position.copy(bl.holder.position);
        if (bl.holder.position.y < -15 || Math.hypot(bl.holder.position.x, bl.holder.position.z) > 40) {
          bl.alive = false; bl.m.visible = false; bl.col.enabled = false; bl.holder.position.set(0, -200, 0);
        }
      }
    });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; lampPost(L, Math.cos(a) * 24, -2, Math.sin(a) * 24, 'bulb'); L.b.cyl(1, 0.4, 8, 'purple', [Math.cos(a) * 24, -6, Math.sin(a) * 24], null, 12); }

    L.spawns = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; const r = i % 2 ? 6 : 9.5; L.spawns.push({ pos: V(Math.cos(a) * r, 0.6, Math.sin(a) * r), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) }); }
    L.center = V(0, 0, 0); L.radius = 70; L.killY = -6;
    L.introPath = [V(0, 32, -42), V(32, 20, -12), V(24, 14, 26), V(-8, 10, 26), V(0, 9, 22)];
    L.introLook = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 1, 0), V(0, 1, 0)];

    // bots: wander, sidestep incoming balls, avoid edges
    L.botThink = (bot, dt, world) => {
      const e = bot.e;
      bot.dodgeT = (bot.dodgeT || 0) - dt;
      if (bot.dodgeT <= 0 && e.state === 'normal') {
        for (const bl of balls) {
          if (!bl.alive) continue;
          const px = e.pos.x - bl.holder.position.x, pz = e.pos.z - bl.holder.position.z;
          const d = Math.hypot(px, pz);
          const vx = bl.vel.x, vz = bl.vel.z, vl = Math.hypot(vx, vz) || 1;
          const along = (px * vx + pz * vz) / vl;
          if (along < 0 || d > 9) continue;
          const lat = (px * vz - pz * vx) / vl;
          if (Math.abs(lat) < bl.r + 1.1 && Math.random() < 0.45 + bot.skill * 0.55) {
            const s = lat >= 0 ? 1 : -1;
            bot.dodge = { x: (vz / vl) * s, z: (-vx / vl) * s };
            bot.dodgeT = 0.5 + bot.skill * 0.35;
            break;
          }
        }
      }
      if (bot.dodgeT > 0 && bot.dodge) { e.input.x = bot.dodge.x; e.input.z = bot.dodge.z; }
      else bot.wanderIn(V(0, 0, 0), R_A - 4, dt);
      bot.edgeAvoid(world, 1.6);
    };
    L.finalize();
  },
};
