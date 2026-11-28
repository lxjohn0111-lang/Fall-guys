// Rising Tide - survival: climb the spiral tower before the goo swallows you
import * as THREE from 'three';
import { V, platform, lampPost } from './kit.js';
import { G } from '../core/globals.js';

const TOWER_R = 3.4, SPIRAL_R = 7.0, STEPS = 22, DY = 0.9, DA = 0.52;

export default {
  id: 'risingtide', name: 'Rising Tide', type: 'survival', theme: 'lagoon', music: 'survival', timeLimit: 80,
  desc: 'The goo is rising! Climb the spiral tower and stay above the tide!',
  tip: 'Keep climbing - and jump the sweeper arms!',
  build(L) {
    const b = L.b;
    // lagoon base island
    b.cyl(13, 13, 0.3, 'sand', [0, -0.15, 0], null, 64, { uvScale: 0.2 });
    b.cyl(13.1, 11, 2.5, 'rock', [0, -1.5, 0], null, 64, { uvScale: 0.1 });
    b.torus(13, 0.22, 'white', [0, 0.02, 0], [Math.PI / 2, 0, 0], 96, 8);
    L.world.cyl({ radius: 13, height: 2.8, pos: [0, -1.4, 0] });
    // tower
    b.cyl(TOWER_R, TOWER_R + 0.4, 30, 'stripeVCyan', [0, 12, 0], null, 40, { uvScale: 0.3 });
    for (let i = 0; i < 6; i++) b.torus(TOWER_R + 0.05, 0.14, 'white', [0, 2 + i * 4.2, 0], [Math.PI / 2, 0, 0], 48, 6);
    b.sphere(TOWER_R + 0.6, 'pink', [0, 27.4, 0], [1, 0.6, 1], 32);
    b.sphere(0.8, 'bulb', [0, 29.6, 0], 1, 16);
    L.world.cyl({ radius: TOWER_R, height: 30, pos: [0, 12, 0] });
    // two spirals of steps
    const spirals = [[], []];
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < STEPS; i++) {
        const a = s * Math.PI + i * DA, y = 0.9 + i * DY;
        const x = Math.cos(a) * SPIRAL_R, z = Math.sin(a) * SPIRAL_R;
        const mats = ['tileMint', 'tileYellow', 'tilePink', 'tileBlue'];
        platform(L, { x, y, z, w: 3.4, d: 3.9, h: 0.7, ry: -a, top: mats[(i + s) % 4], side: 'stripeCW', rimBars: false, under: false, bulbs: i % 3 === 0 });
        // strut to the tower
        b.bar([Math.cos(a) * TOWER_R, y - 0.6, Math.sin(a) * TOWER_R], [Math.cos(a) * (SPIRAL_R - 1.6), y - 0.5, Math.sin(a) * (SPIRAL_R - 1.6)], 0.2, 'white');
        spirals[s].push(V(x, y, z));
      }
    }
    // summit ring
    const topY = 0.9 + STEPS * DY;
    const ring = new THREE.Group(); L.root.add(ring);
    b.cyl(SPIRAL_R + 1.8, SPIRAL_R + 1.6, 0.8, 'stripePY', [0, topY - 0.4, 0], null, 48);
    b.cyl(SPIRAL_R + 1.6, SPIRAL_R + 1.6, 0.12, 'radialYellow', [0, topY + 0.02, 0], null, 48);
    L.world.cyl({ radius: SPIRAL_R + 1.8, height: 0.8, pos: [0, topY - 0.4, 0] });
    void ring;
    // sweeper arms around the tower at two heights
    const arms = [];
    for (const [hy, sp] of [[topY * 0.38, 0.42], [topY * 0.72, -0.52]]) {
      const rot = L.dyn((d) => {
        d.torus(TOWER_R + 0.3, 0.3, 'chrome', [0, 0, 0], [Math.PI / 2, 0, 0], 40, 8);
        for (let k = 0; k < 2; k++) { const a = k * Math.PI; d.bar([Math.cos(a) * TOWER_R, 0.55, Math.sin(a) * TOWER_R], [Math.cos(a) * (SPIRAL_R + 2), 0.55, Math.sin(a) * (SPIRAL_R + 2)], 0.3, 'foamPink'); d.sphere(0.42, 'yellow', [Math.cos(a) * (SPIRAL_R + 2), 0.55, Math.sin(a) * (SPIRAL_R + 2)], 1, 14); }
      });
      rot.position.set(0, hy, 0);
      for (let k = 0; k < 2; k++) {
        const a = k * Math.PI, mid = (TOWER_R + SPIRAL_R + 2) / 2;
        L.world.box({ size: [SPIRAL_R + 2 - TOWER_R, 0.62, 0.62], object: rot, offset: V(Math.cos(a) * mid, 0.55, Math.sin(a) * mid), offsetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)), knock: 7, knockUp: 0.45, hazard: true });
      }
      arms.push({ rot, sp });
    }
    // palm decor on the island
    for (let i = 0; i < 6; i++) lampPost(L, Math.cos(i * 1.05 + 0.5) * 11.5, 0, Math.sin(i * 1.05 + 0.5) * 11.5, 'bulbCyan');

    // rising goo
    let goo = -3;
    L.addUpdater((dt, t) => {
      for (const a of arms) a.rot.rotation.y = t * a.sp;
      const rt = L.started ? L.t - (L.startTime || 0) : 0;
      if (L.started && rt > 8) goo += dt * (0.12 + Math.min(0.2, (rt - 8) * 0.003));
      L.killY = goo - 0.35;
      L.seaY = goo;
      if (G.env && G.env.sea) G.env.sea.position.y = goo;
      if (G.env) G.env.seaY = goo;
    });
    L.hudExtra = () => `TIDE ${Math.max(0, goo).toFixed(1)}m`;

    L.spawns = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; const r = i % 2 ? 9.5 : 11.5; L.spawns.push({ pos: V(Math.cos(a) * r, 0.6, Math.sin(a) * r), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) }); }
    L.center = V(0, 0, 0); L.radius = 70; L.killY = -3.3; L.seaY = -3;
    L.introPath = [V(0, 40, -40), V(30, 26, -10), V(24, 14, 24), V(0, 8, 30), V(0, 7, 22)];
    L.introLook = [V(0, 10, 0), V(0, 12, 0), V(0, 8, 0), V(0, 3, 0), V(0, 1, 0)];

    // bots: pick a spiral, hop up step by step
    L.botThink = (bot, dt, world) => {
      const e = bot.e;
      if (bot.spiral === undefined) { bot.spiral = e.pos.x >= 0 ? 0 : 1; bot.step = -1; }
      const sp = spirals[bot.spiral];
      // re-sync step with height (after falling)
      const est = Math.floor((e.pos.y - 0.9) / DY);
      if (bot.step > est + 1) bot.step = Math.max(-1, est);
      let target;
      if (bot.step < 0) target = sp[0];
      else if (bot.step >= STEPS - 1) target = null;
      else target = sp[Math.min(STEPS - 1, bot.step + 1)];
      if (!target) { bot.wanderIn(V(0, topY, 0), SPIRAL_R + 0.8, dt, (p) => Math.hypot(p.x, p.z) > TOWER_R + 1.2); bot.edgeAvoid(world, 1.4); bot.hazardReact(world); return; }
      let dx = target.x - e.pos.x, dz = target.z - e.pos.z;
      const dh = Math.hypot(dx, dz);
      // walk around the tower instead of into it
      const myA = Math.atan2(e.pos.z, e.pos.x), tA = Math.atan2(target.z, target.x);
      let da = ((tA - myA + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (Math.abs(da) > 0.45 && dh > 2) {
        const r = Math.max(SPIRAL_R, Math.hypot(e.pos.x, e.pos.z));
        const na = myA + Math.sign(da) * 0.45;
        dx = Math.cos(na) * r - e.pos.x; dz = Math.sin(na) * r - e.pos.z;
      }
      const dl = Math.hypot(dx, dz) || 1;
      e.input.x = dx / dl; e.input.z = dz / dl;
      if (dh < 3.2 && target.y > e.pos.y - 0.45 + 0.25 && e.grounded) bot.queueJump(0.02 + (1 - bot.skill) * 0.1);
      if (dh < 1.3 && e.pos.y > target.y + 0.2) bot.step++;
      if (bot.step < 0 && dh < 2.2) bot.step = 0;
      bot.hazardReact(world);
      // slow climbers dawdle
      if (Math.random() < (1 - bot.skill) * 0.01) { e.input.x *= 0.2; e.input.z *= 0.2; }
    };
    L.finalize();
  },
};
