// Spotlight Scramble - points: stand in the roaming spotlight to score
import * as THREE from 'three';
import { V, platform, ramp, lampPost } from './kit.js';
import { laserSweeper, bumperCars } from './kit2.js';
import { G } from '../core/globals.js';

export default {
  id: 'spotlight', name: 'Spotlight Scramble', type: 'points', theme: 'neon', music: 'neon', timeLimit: 70,
  desc: 'Stand inside the roaming spotlight to score! The spotlight never stays still.',
  tip: 'Points tick up while you stand in the light!',
  build(L) {
    const b = L.b;
    b.cyl(17, 17, 0.3, 'tileNeonPink', [0, -0.15, 0], null, 64, { uvScale: 0.25 });
    b.cyl(17.1, 15.5, 2, 'neonDark', [0, -1.2, 0], null, 64);
    b.torus(17, 0.18, 'neonCyan', [0, 0.02, 0], [Math.PI / 2, 0, 0], 96, 8);
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; b.sphere(0.14, i % 2 ? 'neonPink' : 'neonCyan', [Math.cos(a) * 17.05, -0.6, Math.sin(a) * 17.05], [0.6, 1, 0.6], 8); }
    L.world.cyl({ radius: 17, height: 2.3, pos: [0, -1.15, 0] });
    // side stages with ramps
    for (const s of [-1, 1]) {
      platform(L, { x: s * 11, y: 1.6, z: 0, w: 6, d: 9, top: 'tileNeonCyan', side: 'neonDark', under: false, bulbMat: 'neonCyan' });
      L.b.box(5.6, 1.6, 8.6, 'neonDark', [s * 11, 0.8, 0], null, 0.2);
      ramp(L, { x: s * 11, y0: 0, y1: 1.6, z0: s > 0 ? -9.5 : 9.5, z1: s > 0 ? -4.5 : 4.5, w: 3.5, top: 'tileNeonLime', side: 'neonDark' });
    }
    laserSweeper(L, { x: 0, y: 0, z: -8, radius: 6, speed: 1.1, color: 'neonPink' });
    laserSweeper(L, { x: 0, y: 0, z: 8, radius: 6, speed: -1.1, color: 'neonCyan' });
    bumperCars(L, { y: 0, z0: -12, z1: 12, w: 16, n: 3 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; lampPost(L, Math.cos(a) * 19.5, -1, Math.sin(a) * 19.5, i % 2 ? 'neonPink' : 'neonCyan'); }
    // the spotlight
    const R = 3.2;
    const ringMat = new THREE.MeshBasicMaterial({ color: '#fff7c0', transparent: true, opacity: 0.85, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.25, R, 48), ringMat); ring.rotation.x = -Math.PI / 2;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(R - 0.25, 48), new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.22, toneMapped: false, depthWrite: false })); pool.rotation.x = -Math.PI / 2;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.4, R, 26, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    const spot = new THREE.Group(); spot.add(ring, pool, cone); cone.position.y = 13; ring.position.y = 0.08; pool.position.y = 0.07;
    L.root.add(spot);
    const pos = new THREE.Vector3(0, 0, 0), target = new THREE.Vector3();
    let moveT = 0;
    const pickTarget = () => { for (let k = 0; k < 10; k++) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 12.5; target.set(Math.cos(a) * r, 0, Math.sin(a) * r); if (target.distanceTo(pos) > 6) break; } const sideStage = Math.random() < 0.2; if (sideStage) target.set((Math.random() < 0.5 ? -11 : 11), 1.6, (Math.random() - 0.5) * 5); };
    pickTarget();
    L.addUpdater((dt, t) => {
      moveT -= dt;
      if (moveT <= 0 && L.started) { moveT = 5 + Math.random() * 3; pickTarget(); }
      const d = target.clone().sub(pos); const l = d.length();
      if (l > 0.01) pos.addScaledVector(d, Math.min(1, (3.2 * dt) / l));
      spot.position.copy(pos);
      ringMat.opacity = 0.7 + Math.sin(t * 6) * 0.2;
    });
    const tick = new Map();
    L.tick = (dt, show) => {
      if (show.phase !== 'play') return;
      for (const e of show.entities) {
        if (!e.active) continue;
        const inside = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z) < R && Math.abs(e.pos.y - 0.48 - pos.y) < 1.2;
        if (!inside) continue;
        const acc = (tick.get(e) || 0) + dt;
        if (acc >= 0.5) { e.score += 1; tick.set(e, acc - 0.5); if (e.isPlayer) G.audio.play('coin', 0.35); }
        else tick.set(e, acc);
      }
    };
    L.spawns = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; const r = 7 + (i % 3) * 2.5; L.spawns.push({ pos: V(Math.cos(a) * r, 0.6, Math.sin(a) * r), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) }); }
    L.respawnPoint = () => { const a = Math.random() * Math.PI * 2; return { pos: V(Math.cos(a) * 10, 1.2, Math.sin(a) * 10), yaw: 0 }; };
    L.center = V(0, 0, 0); L.radius = 70; L.killY = -6;
    L.introPath = [V(0, 34, -40), V(32, 20, -12), V(24, 14, 24), V(-8, 10, 26), V(0, 9, 22)];
    L.introLook = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 1, 0), V(0, 1, 0)];
    // bots: chase the spotlight
    L.botThink = (bot, dt, world) => {
      const e = bot.e;
      bot.offT = (bot.offT || 0) - dt;
      if (bot.offT <= 0) { bot.offT = 1 + Math.random() * 2; bot.off = new THREE.Vector2((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3).multiplyScalar(1.4 - bot.skill); }
      const tx = pos.x + bot.off.x - e.pos.x, tz = pos.z + bot.off.y - e.pos.z, l = Math.hypot(tx, tz) || 1;
      const slow = l < 1.2 ? 0.3 : 1;
      e.input.x = (tx / l) * slow; e.input.z = (tz / l) * slow;
      if (pos.y > 1 && e.pos.y < 1.2 && l < 6) {
        // head for the ramp of that stage
        const sx = Math.sign(pos.x), rz = sx > 0 ? -9.5 : 9.5;
        const rx = sx * 11 - e.pos.x, rzz = rz - e.pos.z, rl = Math.hypot(rx, rzz) || 1;
        if (rl > 1.2) { e.input.x = rx / rl; e.input.z = rzz / rl; }
      }
      bot.edgeAvoid(world, 1.5);
      bot.hazardReact(world);
      if (Math.random() < 0.003 * bot.skill && e.grounded && l > 4) bot.queueDive(0);
    };
    L.finalize();
  },
};
