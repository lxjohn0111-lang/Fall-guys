// Jelly Jog - flagship obstacle race
import * as THREE from 'three';
import { V, platform, ramp, spinner, hammer, bouncePad, movingPlatform, ballSpawner, startGate, finishArch, bunting, lampPost, lollipop, sign } from './kit.js';
import { preparePath } from '../game/bot.js';

function gridSpawns(n, z0, y = 0.5) {
  const out = [];
  const cols = 8;
  for (let i = 0; i < n; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    out.push({ pos: V(-8.4 + c * 2.4 + (r % 2) * 0.6, y, z0 + r * 2.1), yaw: 0 });
  }
  return out;
}

// Pop-up bumper that periodically rises out of the floor
function popper(L, x, y, z, period, phase) {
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

export default {
  id: 'jellyjog',
  name: 'Jelly Jog',
  type: 'race',
  theme: 'day',
  music: 'race',
  desc: 'Race to the finish! Dodge poppers, spinners & hammers.',
  tip: 'Dive with SHIFT for a burst of speed!',
  build(L) {
    const Y = 1.5;
    // Start
    platform(L, { x: 0, y: 0, z: 6, w: 22, d: 16, top: 'tilePink', side: 'stripePY' });
    startGate(L, { x: 0, y: 0, z: 13.4, w: 20 });
    L.spawns = gridSpawns(40, 0.2);
    lampPost(L, -10, 0, -1); lampPost(L, 10, 0, -1);
    bunting(L, V(-11, 5.5, -1.5), V(11, 5.5, -1.5), 18, 0.8);
    // ramp
    ramp(L, { x: 0, y0: 0, y1: Y, z0: 14, z1: 22, w: 20, top: 'tileWhite', side: 'stripePY' });
    // Pop-up plaza
    platform(L, { x: 0, y: Y, z: 29, w: 22, d: 14, top: 'tileYellow', side: 'stripePY' });
    const pops = [[-6, 25, 0], [0, 27, 1.1], [6, 25, 2.2], [-3.5, 31, 0.6], [3.5, 31, 1.7], [-8, 31, 2.6], [8, 31, 0.3], [0, 33.5, 1.4]];
    pops.forEach(([x, z, ph]) => popper(L, x, Y, z, 3.2, ph));
    sign(L, 'POP-UP PLAZA', -12.2, Y + 2.5, 29, Math.PI / 2, 6);
    // Spinner field
    platform(L, { x: 0, y: Y, z: 47, w: 26, d: 22, top: 'tileBlue', side: 'stripeCW' });
    spinner(L, { x: -6.2, y: Y, z: 42, radius: 4.8, speed: 1.5, arms: 2, mat: 'foamPink' });
    spinner(L, { x: 6.2, y: Y, z: 42, radius: 4.8, speed: -1.5, arms: 2, mat: 'foamPink', phase: 1 });
    spinner(L, { x: 0, y: Y, z: 52.5, radius: 7.2, speed: 1.1, arms: 3, mat: 'foamPurple', capMat: 'cyan' });
    lollipop(L, -12.5, Y, 37, 1.2, 'radialPink'); lollipop(L, 12.5, Y, 56, 1.2, 'radialCyan');
    // Sliding platforms over goo (three staggered rows)
    const rows = [[61, 0.9, 0], [65.6, 1.05, 1.3], [70.2, 0.95, 2.6]];
    rows.forEach(([z, sp, ph]) => {
      movingPlatform(L, { x: -3.2, y: Y, z, w: 5.2, d: 4.2, axis: 'x', amp: 5.2, speed: sp, phase: ph });
      movingPlatform(L, { x: 3.2, y: Y, z, w: 5.2, d: 4.2, axis: 'x', amp: 5.2, speed: sp, phase: ph + Math.PI });
    });
    // landing
    platform(L, { x: 0, y: Y, z: 76.5, w: 24, d: 8, top: 'tileMint', side: 'stripePY' });
    // Hammer bridges
    const lanes = [-7, 0, 7];
    for (const lx of lanes) {
      platform(L, { x: lx, y: Y, z: 92, w: 3.4, d: 24, top: 'tileWhite', side: 'stripeOW', rimBars: false, under: true });
    }
    let ph = 0;
    for (const lx of lanes) {
      for (const hz of [85.5, 92, 98.5]) {
        hammer(L, { x: lx, y: Y, z: hz, len: 5.2, amp: 1.05, speed: 1.7 + Math.abs(lx) * 0.02, phase: ph, headMat: ph % 2 ? 'foamBlue' : 'foamPink' });
        ph += 1.3;
      }
    }
    sign(L, 'HAMMER TIME', 0, Y + 9.6, 79.5, 0, 6);
    // pre-conveyor platform
    platform(L, { x: 0, y: Y, z: 108, w: 20, d: 8, top: 'tileYellow', side: 'stripePY' });
    // Conveyor climb with rolling candy balls
    const conv = new THREE.Vector3(0, -0.21, -1).normalize().multiplyScalar(1.5);
    ramp(L, { x: 0, y0: Y, y1: 7.5, z0: 112, z1: 140, w: 14, top: 'conveyor', side: 'stripeBW', conveyor: conv });
    const sl = -Math.atan2(7.5 - Y, 28);
    for (const sx of [-1, 1]) {
      L.b.box(0.7, 2.2, 29, 'foamPurple', [sx * 7.35, (Y + 7.5) / 2 + 1.0, 126], [sl, 0, 0], 0.3, { uvScale: 0.5 });
      L.b.box(0.8, 0.18, 29.2, 'white', [sx * 7.35, (Y + 7.5) / 2 + 2.12, 126], [sl, 0, 0], 0.08);
      L.world.box({ size: [0.7, 2.2, 29], pos: [sx * 7.35, (Y + 7.5) / 2 + 1.0, 126], rot: [sl, 0, 0] });
    }
    ballSpawner(L, { from: V(0, 10, 141), dir: V(0, 0, -1), count: 6, interval: 2.1, radius: 1.25, speed: 4, spread: 9 });
    // Top + bounce pads
    platform(L, { x: 0, y: 7.5, z: 145, w: 18, d: 10, top: 'tilePurple', side: 'stripePW' });
    for (const px of [-5, 0, 5]) bouncePad(L, { x: px, y: 7.5, z: 148.2, r: 1.35, power: 17.2, push: V(0, 0, 8.5) });
    sign(L, 'BOING!', 0, 7.5 + 3.5, 140.5, 0, 4);
    // Finish
    platform(L, { x: 0, y: 11, z: 165, w: 22, d: 20, top: 'tilePink', side: 'stripePY' });
    finishArch(L, { x: 0, y: 11, z: 164, w: 18 });
    lampPost(L, -10, 11, 172); lampPost(L, 10, 11, 172);
    bunting(L, V(-10, 15.4, 172), V(10, 15.4, 172), 16, 1.2);

    L.checkpoints = [
      { z: 22, pos: V(0, Y + 0.6, 24), w: 7 },
      { z: 58, pos: V(0, Y + 0.6, 57), w: 8 },
      { z: 73, pos: V(0, Y + 0.6, 76), w: 8 },
      { z: 104, pos: V(0, Y + 0.6, 107), w: 6 },
      { z: 140.5, pos: V(0, 7.5 + 0.6, 143), w: 6 },
    ];
    L.path = preparePath([
      { p: V(0, 0, 10), w: 7 }, { p: V(0, 0, 15), w: 7 }, { p: V(0, Y, 24), w: 7 }, { p: V(0, Y, 34.5), w: 8 },
      { p: V(0, Y, 40), w: 10 }, { p: V(0, Y, 47), w: 11 }, { p: V(0, Y, 57), w: 9 },
      { p: V(0, Y, 61), w: 4 }, { p: V(0, Y, 65.6), w: 4 }, { p: V(0, Y, 70.2), w: 4 }, { p: V(0, Y, 76), w: 6 },
      { p: V(0, Y, 81), lanes, group: 'br', w: 0.6 }, { p: V(0, Y, 92), lanes, group: 'br', w: 0.6 }, { p: V(0, Y, 103.5), lanes, group: 'br', w: 0.6 },
      { p: V(0, Y, 108.5), w: 5 }, { p: V(0, 4.5, 126), w: 4.5 }, { p: V(0, 7.5, 142), w: 5 },
      { p: V(0, 7.5, 148.2), lanes: [-5, 0, 5], group: 'pad', w: 0.3, wait: false }, { p: V(0, 11, 159), lanes: [-5, 0, 5], group: 'pad', w: 0.5, wait: false }, { p: V(0, 11, 168), w: 6 },
    ]);
    L.introPath = [V(26, 30, 185), V(22, 20, 140), V(-20, 16, 95), V(-20, 12, 50), V(-10, 9, 8), V(0, 5.5, -9)];
    L.introLook = [V(0, 10, 160), V(0, 6, 120), V(0, 2, 80), V(0, 2, 40), V(0, 1, 15), V(0, 1.5, 8)];
    L.center = V(0, 0, 85);
    L.killY = -6; L.seaY = -12;
    L.finalize();
  },
};
