// Star Scramble - points round: grab the most stars before time runs out
import * as THREE from 'three';
import { V, platform, ramp, spinner, bouncePad, rotDisc, lampPost, bunting, lollipop } from './kit.js';
import { G } from '../core/globals.js';

function starGeometry() {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.26 : 0.6; const a = i / 10 * Math.PI * 2 + Math.PI / 2; if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 3 });
  g.center();
  return g;
}

export default {
  id: 'starscramble',
  name: 'Star Scramble',
  type: 'points',
  theme: 'twilight',
  music: 'points',
  timeLimit: 70,
  desc: 'Collect as many stars as you can! Gold stars are worth 3. Falling drops your stars!',
  tip: 'Golden stars are worth 3 points!',
  build(L) {
    // main arena
    platform(L, { x: 0, y: 0, z: 0, w: 34, d: 34, top: 'tilePurple', side: 'stripePW', underMat: 'purple' });
    // corner terraces
    const corners = [[-12.5, -12.5], [12.5, -12.5], [-12.5, 12.5], [12.5, 12.5]];
    corners.forEach(([x, z], i) => {
      platform(L, { x, y: 2.6, z, w: 7.5, d: 7.5, top: ['tilePink', 'tileYellow', 'tileBlue', 'tileMint'][i], side: 'stripeCW', under: false, rimBars: true });
      // ramp toward center along x
      const dir = Math.sign(x);
      L.b.box(3.4, 2.6, 3.4, 'purple', [x, 1.3, z], null, 0.3);
    });
    ramp(L, { x: -12.5, y0: 0, y1: 2.6, z0: -3.5, z1: -8.7, w: 4, top: 'tileWhite', side: 'stripePW' });
    ramp(L, { x: 12.5, y0: 0, y1: 2.6, z0: 3.5, z1: 8.7, w: 4, top: 'tileWhite', side: 'stripePW' });
    bouncePad(L, { x: 6, y: 0, z: -12.5, r: 1.2, power: 13.5, push: V(4.2, 0, 0) });
    bouncePad(L, { x: -6, y: 0, z: 12.5, r: 1.2, power: 13.5, push: V(-4.2, 0, 0) });
    // center disc & spinners
    rotDisc(L, { x: 0, y: 0.35, z: 0, r: 5.2, speed: 0.6, mat: 'radialRainbow', h: 0.6 });
    spinner(L, { x: -9, y: 0, z: 2, radius: 4.2, speed: 1.3, arms: 2, mat: 'foamYellow', capMat: 'pink' });
    spinner(L, { x: 9, y: 0, z: -2, radius: 4.2, speed: -1.3, arms: 2, mat: 'foamYellow', capMat: 'pink' });
    for (const [x, z] of [[-16.8, 0], [16.8, 0], [0, -16.8], [0, 16.8]]) lampPost(L, x, 0, z, 'bulbCyan');
    lollipop(L, -18.5, -1, -18.5, 1.6, 'radialPurple'); lollipop(L, 18.5, -1, 18.5, 1.6, 'radialPink');
    bunting(L, V(-17, 5, -17), V(17, 5, -17), 24, 1.5);
    bunting(L, V(-17, 5, 17), V(17, 5, 17), 24, 1.5);

    // star pool
    const geo = starGeometry();
    const matN = new THREE.MeshStandardMaterial({ color: '#ffe680', emissive: '#ffb400', emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.4 });
    const matG = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ff6a00', emissiveIntensity: 2.0, roughness: 0.2, metalness: 0.7 });
    const stars = [];
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Mesh(geo, matN);
      m.castShadow = true;
      m.visible = false;
      L.root.add(m);
      stars.push({ m, alive: false, value: 1, pos: new THREE.Vector3(), t: Math.random() * 6, life: 0 });
    }
    const spots = [];
    for (let x = -15; x <= 15; x += 2.5) for (let z = -15; z <= 15; z += 2.5) { if (Math.hypot(x, z) > 6.2) spots.push(V(x, 1.0, z)); }
    corners.forEach(([x, z]) => { for (const dx of [-2, 0, 2]) for (const dz of [-2, 0, 2]) spots.push(V(x + dx, 3.6, z + dz)); });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; spots.push(V(Math.cos(a) * 3, 1.5, Math.sin(a) * 3)); }
    function spawnStar(pos, value = Math.random() < 0.12 ? 3 : 1, life = 999) {
      const s = stars.find((k) => !k.alive);
      if (!s) return;
      s.alive = true; s.value = value; s.life = life;
      s.pos.copy(pos || spots[Math.floor(Math.random() * spots.length)]);
      s.m.material = value > 1 ? matG : matN;
      s.m.scale.setScalar(value > 1 ? 1.35 : 0.01);
      s.m.visible = true;
      s.pop = 0;
    }
    for (let i = 0; i < 16; i++) spawnStar();
    L.dropStars = (e, n) => {
      const base = e.lastSafe && e.lastSafe.lengthSq() > 0 ? e.lastSafe : V(0, 1, 0);
      for (let i = 0; i < n; i++) spawnStar(V(base.x + (Math.random() - 0.5) * 3, Math.max(1, base.y + 0.5), base.z + (Math.random() - 0.5) * 3), 1, 10);
    };
    L.addUpdater((dt, t) => {
      for (const s of stars) {
        if (!s.alive) continue;
        s.t += dt;
        s.life -= dt;
        s.pop = Math.min(1, s.pop + dt * 4);
        const sc = (s.value > 1 ? 1.35 : 0.95) * (0.3 + 0.7 * Math.sin(s.pop * Math.PI * 0.5));
        s.m.scale.setScalar(sc);
        s.m.position.set(s.pos.x, s.pos.y + Math.sin(s.t * 2.5) * 0.18, s.pos.z);
        s.m.rotation.y = s.t * 2.2;
        if (s.life <= 0) { s.alive = false; s.m.visible = false; }
      }
    });
    let spawnT = 0;
    L.tick = (dt, show) => {
      if (show.phase !== 'play') return;
      spawnT -= dt;
      const alive = stars.filter((s) => s.alive).length;
      if (spawnT <= 0 && alive < 18) { spawnT = 0.5; spawnStar(); }
      for (const e of show.entities) {
        if (!e.active) continue;
        for (const s of stars) {
          if (!s.alive) continue;
          const dx = e.pos.x - s.m.position.x, dz = e.pos.z - s.m.position.z, dy = e.pos.y + 0.25 - s.m.position.y;
          if (dx * dx + dz * dz < 1.25 && Math.abs(dy) < 1.2) {
            s.alive = false; s.m.visible = false;
            e.score += s.value;
            const near = e.pos.distanceTo(G.camera.position) < 30;
            if (near) G.fx.sparkle(s.m.position.clone(), s.value > 1 ? 18 : 8, s.value > 1 ? '#ff9a00' : '#ffd23f');
            if (e.isPlayer) { G.audio.play('star', 1, s.value > 1 ? 0.8 : 1); G.save.track('stars', s.value); if (s.value > 1) G.ui.toast('+3 GOLD STAR!'); }
            else if (near) G.audio.play('star', 0.25);
          }
        }
      }
    };
    L.hudExtra = (show) => null;

    // spawns
    L.spawns = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const r = 8.5 + (i % 3) * 2.4;
      L.spawns.push({ pos: V(Math.cos(a) * r, 0.6, Math.sin(a) * r), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) });
    }
    L.respawnPoint = () => { const a = Math.random() * Math.PI * 2; return { pos: V(Math.cos(a) * 10, 1.2, Math.sin(a) * 10), yaw: 0 }; };
    L.center = V(0, 0, 0); L.radius = 60; L.killY = -6;
    L.spawnYaw = Math.PI;
    L.introPath = [V(-30, 28, -30), V(0, 22, -38), V(30, 16, -20), V(25, 12, 20), V(0, 9, 24)];
    L.introLook = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 1, 0), V(0, 1, 0)];

    // bot brain: chase stars
    L.botThink = (bot, dt, world) => {
      const e = bot.e;
      bot.think -= dt;
      if (bot.think <= 0 || !bot.star || !bot.star.alive) {
        bot.think = 0.4 + Math.random() * 0.5;
        const cands = stars.filter((s) => s.alive).map((s) => ({ s, d: s.m.position.distanceTo(e.pos) - s.value * 3 })).sort((a, b) => a.d - b.d);
        bot.star = cands.length ? cands[Math.min(cands.length - 1, Math.floor(Math.random() * (bot.skill > 0.6 ? 1.5 : 3)))].s : null;
      }
      if (bot.star) {
        const tx = bot.star.m.position.x - e.pos.x, tz = bot.star.m.position.z - e.pos.z;
        const l = Math.hypot(tx, tz) || 1;
        e.input.x = tx / l; e.input.z = tz / l;
        const dy = bot.star.m.position.y - e.pos.y;
        if (dy > 1.4 && l < 6) {
          // head for nearest ramp/bounce pad: just go toward corner ramp entry
          const ramps = [V(-12.5, 0, -2.5), V(12.5, 0, 2.5), V(6, 0, -12.5), V(-6, 0, 12.5)];
          ramps.sort((a, b) => a.distanceTo(e.pos) - b.distanceTo(e.pos));
          const r0 = ramps[0];
          if (e.pos.y < 1.5 && r0.distanceTo(e.pos) > 1.5) { const rx = r0.x - e.pos.x, rz = r0.z - e.pos.z, rl = Math.hypot(rx, rz) || 1; e.input.x = rx / rl; e.input.z = rz / rl; }
        }
        if (l < 2.2 && dy > 0.6 && e.grounded) bot.queueJump(0.05);
      } else bot.wanderIn(V(0, 0, 0), 12, dt);
      bot.edgeAvoid(world, 1.4);
      bot.hazardReact(world);
      if (Math.random() < 0.004 * bot.skill && e.grounded) bot.queueDive(0);
    };
    L.finalize();
  },
};
