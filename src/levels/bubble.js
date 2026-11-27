// Bubble Bounce - pastel sky-garden race
import * as THREE from 'three';
import { V, platform, ramp, wall, bouncePad, fan, crumbleTile, ballSpawner, startGate, finishArch, bunting, lampPost, lollipop, sign } from './kit.js';
import { preparePath } from '../game/bot.js';

function gridSpawns(n, z0, y = 0.5) {
  const out = [];
  for (let i = 0; i < n; i++) { const c = i % 8, r = Math.floor(i / 8); out.push({ pos: V(-8.4 + c * 2.4 + (r % 2) * 0.6, y, z0 + r * 2.1), yaw: 0 }); }
  return out;
}

// Giant squishy mushroom stepping stone (optionally with a bounce cap)
function mushroom(L, { x, y, z, r = 2.6, cap = 'red', pad = null }) {
  const b = L.b;
  const stemH = y + 12;
  b.cyl(r * 0.3, r * 0.4, stemH, 'cream', [x, y - stemH / 2 - 0.4, z], null, 20);
  b.torus(r * 0.34, 0.1, 'white', [x, y - 1.4, z], [Math.PI / 2, 0, 0], 20, 6);
  b.torus(r * 0.36, 0.08, 'white', [x, y - 2.4, z], [Math.PI / 2, 0, 0], 20, 6);
  b.cyl(r * 0.9, r * 0.82, 0.35, 'cream', [x, y - 0.75, z], null, 36);
  const capG = L.dyn((d) => {
    d.sphere(r, cap, [0, -0.3, 0], [1, 0.36, 1], 36);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + 0.3;
      const rr = r * (i % 2 ? 0.55 : 0.82);
      d.sphere(r * 0.13, 'white', [Math.cos(a) * rr, -0.3 + Math.sqrt(Math.max(0, 1 - (rr / r) ** 2)) * r * 0.36 - 0.02, Math.sin(a) * rr], [1, 0.4, 1], 10);
    }
  });
  capG.position.set(x, y, z);
  const col = L.world.cyl({ radius: r * 0.96, height: 0.7, pos: [x, y - 0.35, z] });
  let sq = 0;
  col.onContact = (e, n) => { if (n.y > 0.5 && e.vel.y < -3) sq = 1; };
  L.addUpdater((dt) => { sq = Math.max(0, sq - dt * 3); const k = Math.sin(sq * Math.PI) * 0.18; capG.scale.set(1 + k * 0.4, 1 - k, 1 + k * 0.4); });
  if (pad) bouncePad(L, { x: x + pad.dx, y: y - 0.05, z: z + pad.dz, r: 0.9, power: pad.power || 15, push: pad.push });
}

// Windmill rotor sweeping across the path (axis along Z)
function windmill(L, { x, y, z, len = 7, speed = 1 }) {
  const b = L.b;
  for (const s of [-1, 1]) {
    b.box(0.9, len + 2.5, 0.9, 'stripeCW', [x + s * (len - 0.5) * 0.0 + s * 6.2, y + (len + 2.5) / 2, z + 1.3], null, 0.25);
  }
  b.box(13.4, 0.9, 0.9, 'purple', [x, y + len + 2.5, z + 1.3], null, 0.25);
  b.cyl(0.55, 0.55, 1.6, 'chrome', [x, y + len, z + 0.9], [Math.PI / 2, 0, 0], 16);
  const rotor = L.dyn((d) => {
    d.cyl(0.9, 0.9, 0.7, 'yellow', [0, 0, 0], [Math.PI / 2, 0, 0], 24);
    d.sphere(0.6, 'pink', [0, 0, -0.45], 1, 16);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2;
      const cx = Math.cos(a), cy = Math.sin(a);
      d.box(1.3, len - 0.8, 0.5, i % 2 ? 'foamPink' : 'foamBlue', [cx * (len / 2 + 0.2), cy * (len / 2 + 0.2), 0], [0, 0, a - Math.PI / 2], 0.22, { uvScale: 0.6 });
      d.sphere(0.5, 'white', [cx * (len - 0.2), cy * (len - 0.2), 0], 1, 14);
      d.box(1.45, 0.25, 0.6, 'white', [cx * (len * 0.3), cy * (len * 0.3), 0], [0, 0, a - Math.PI / 2], 0.08);
    }
  });
  rotor.position.set(x, y + len, z);
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2;
    const off = V(Math.cos(a) * (len / 2 + 0.2), Math.sin(a) * (len / 2 + 0.2), 0);
    const oq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, a - Math.PI / 2));
    L.world.box({ size: [1.3, len - 0.8, 0.8], object: rotor, offset: off, offsetQuat: oq, knock: 12, knockUp: 0.5, hazard: true, userData: { tall: true } });
  }
  L.addUpdater((dt, t) => { rotor.rotation.z = t * speed; });
}

export default {
  id: 'bubble',
  name: 'Bubble Bounce',
  type: 'race',
  theme: 'pastel',
  timeLimit: 165,
  music: 'race',
  desc: 'Bounce on mushrooms, brave the wind and hop the crumbling clouds!',
  tip: 'Clouds crumble after you step on them - keep moving!',
  build(L) {
    platform(L, { x: 0, y: 0, z: 6, w: 22, d: 16, top: 'tileBlue', side: 'stripeCW', underMat: 'cyan' });
    startGate(L, { x: 0, y: 0, z: 13.4, w: 20 });
    L.spawns = gridSpawns(40, 0.2);
    lampPost(L, -10, 0, -1, 'bulbCyan'); lampPost(L, 10, 0, -1, 'bulbCyan');
    bunting(L, V(-11, 5.5, -1.5), V(11, 5.5, -1.5), 18, 0.8);
    // Mushroom hop (rising stepping stones)
    mushroom(L, { x: 0, y: 0.5, z: 18, r: 2.8, cap: 'red' });
    mushroom(L, { x: -3.3, y: 1.3, z: 23.6, r: 2.6, cap: 'purple', pad: { dx: -1.2, dz: 0.4, power: 14, push: V(1.5, 0, 5) } });
    mushroom(L, { x: 3.3, y: 2.1, z: 28.8, r: 2.6, cap: 'orange', pad: { dx: 1.2, dz: 0.4, power: 14, push: V(-1.5, 0, 5) } });
    mushroom(L, { x: 0, y: 2.9, z: 34, r: 2.8, cap: 'pink' });
    mushroom(L, { x: -8, y: 0.2, z: 22, r: 2.0, cap: 'cyan' });
    mushroom(L, { x: 8, y: 0.2, z: 26, r: 2.0, cap: 'lime' });
    sign(L, 'MUSHROOM HOP', -10, 4.6, 21, Math.PI / 2, 5);
    // Fan bridge
    const Y = 4;
    platform(L, { x: 0, y: Y, z: 47, w: 12, d: 18, top: 'tileMint', side: 'stripeCW', underMat: 'cyan' });
    [41.5, 47, 52.5].forEach((z, i) => {
      const per = 3.4, ph = i * 1.1;
      fan(L, { x: 8.2, y: Y - 1.8, z, dir: V(-1, 0, 0), range: 17, width: 4.4, strength: 15, on: (t) => ((t + ph) % per) < 1.7 });
      L.b.box(4, 0.8, 4, 'purple', [8.2, Y - 2.2, z - 0.4], null, 0.2);
    });
    sign(L, 'WINDY WAY', 0, Y + 4.2, 37.6, 0, 4.5);
    wall(L, { x: -6.1, y: Y, z: 41.5, d: 4.2, h: 0.6, mat: 'foamBlue' });
    wall(L, { x: -6.1, y: Y, z: 52.5, d: 4.2, h: 0.6, mat: 'foamBlue' });
    // Crumbling cloud path
    for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) {
      crumbleTile(L, { x: (c - 1.5) * 3.7, y: Y, z: 59 + r * 3.6, w: 3.3, d: 3.2, delay: 1.0, respawn: 2.6 });
    }
    platform(L, { x: 0, y: Y, z: 86.5, w: 14, d: 8, top: 'tileYellow', side: 'stripeCW', underMat: 'cyan' });
    // Windmill run
    platform(L, { x: 0, y: Y, z: 102, w: 11, d: 23, top: 'tilePurple', side: 'stripePW', underMat: 'cyan' });
    windmill(L, { x: 0, y: Y, z: 96.5, len: 7, speed: 0.75 });
    windmill(L, { x: 0, y: Y, z: 107.5, len: 7, speed: -0.9 });
    // Final slope with bouncing balls
    ramp(L, { x: 0, y0: Y, y1: 8, z0: 113.5, z1: 130, w: 14, top: 'tileWhite', side: 'stripeCW' });
    ballSpawner(L, { from: V(0, 11, 131), dir: V(0, 0, -1), count: 6, interval: 1.7, radius: 1.2, speed: 3.5, spread: 9, mats: ['dotsCyan', 'dotsPink', 'dotsYellow'] });
    platform(L, { x: 0, y: 8, z: 142, w: 22, d: 24, top: 'tilePink', side: 'stripeCW', underMat: 'cyan' });
    finishArch(L, { x: 0, y: 8, z: 140, w: 18 });
    lampPost(L, -10, 8, 150, 'bulbCyan'); lampPost(L, 10, 8, 150, 'bulbCyan');
    lollipop(L, -9, 8, 133, 1.1, 'radialCyan'); lollipop(L, 9, 8, 133, 1.1, 'radialPink');
    bunting(L, V(-10, 12.4, 150), V(10, 12.4, 150), 16, 1.2);

    L.checkpoints = [
      { z: 38.5, pos: V(0, Y + 0.6, 40), w: 4 },
      { z: 82.5, pos: V(0, Y + 0.6, 85), w: 5 },
      { z: 113, pos: V(0, Y + 0.6, 112), w: 4 },
    ];
    L.path = preparePath([
      { p: V(0, 0, 9), w: 6 }, { p: V(0, 0, 13.2), w: 2 },
      { p: V(0, 0.5, 18), w: 1.2 }, { p: V(-3.3, 1.3, 23.6), w: 1 }, { p: V(3.3, 2.1, 28.8), w: 1 }, { p: V(0, 2.9, 34), w: 1.2 }, { p: V(0, Y, 40), w: 3 },
      { p: V(2.5, Y, 47), w: 1.5 }, { p: V(2.5, Y, 55), w: 1.5 },
      { p: V(0, Y, 62.6), w: 5 }, { p: V(0, Y, 69.8), w: 5 }, { p: V(0, Y, 77), w: 5 }, { p: V(0, Y, 86), w: 5 },
      { p: V(0, Y, 96.5), w: 3.5 }, { p: V(0, Y, 107.5), w: 3.5 }, { p: V(0, Y + 2, 121), w: 5 }, { p: V(0, 8, 134), w: 6 }, { p: V(0, 8, 145), w: 6 },
    ]);
    L.introPath = [V(28, 26, 165), V(22, 18, 120), V(-20, 15, 80), V(-18, 11, 40), V(-8, 8, 6), V(0, 5.5, -9)];
    L.introLook = [V(0, 8, 140), V(0, 5, 100), V(0, 4, 65), V(0, 2, 28), V(0, 1, 15), V(0, 1.5, 8)];
    L.center = V(0, 0, 75);
    L.killY = -6;
    L.finalize();
  },
};
