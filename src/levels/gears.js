// Gear Gauntlet - clockwork toy factory race
import * as THREE from 'three';
import { V, platform, ramp, wall, spinner, piston, logRoller, tiltPlate, startGate, finishArch, bunting, lampPost, sign } from './kit.js';
import { preparePath } from '../game/bot.js';

function gridSpawns(n, z0, y = 0.5) {
  const out = [];
  for (let i = 0; i < n; i++) { const c = i % 8, r = Math.floor(i / 8); out.push({ pos: V(-8.4 + c * 2.4 + (r % 2) * 0.6, y, z0 + r * 2.1), yaw: 0 }); }
  return out;
}

// Gear platform: rotating disc with teeth, spokes and a central bolt
function gearDisc(L, { x, y, z, r, speed, mat = 'yellow', top = 'tileOrange' }) {
  const holder = L.dyn((d) => {
    d.cyl(r - 0.25, r - 0.25, 0.9, mat, [0, -0.45, 0], null, 48);
    d.cyl(r - 0.35, r - 0.35, 0.12, top, [0, 0.02, 0], null, 48, { uvScale: 0.3 });
    const teeth = Math.round(r * 4.2);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      d.box(0.7, 0.8, 0.6, mat, [Math.cos(a) * (r - 0.05), -0.45, Math.sin(a) * (r - 0.05)], [0, -a, 0], 0.12);
    }
    d.cyl(0.9, 1.0, 0.25, 'chrome', [0, 0.12, 0], null, 6);
    d.cyl(0.4, 0.4, 0.35, 'purple', [0, 0.2, 0], null, 16);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      d.cyl(0.13, 0.13, 0.12, 'chrome', [Math.cos(a) * (r - 1.0), 0.08, Math.sin(a) * (r - 1.0)], null, 8);
    }
    d.cyl(0.5, 0.25, 3, 'steel', [0, -2.3, 0], null, 12);
  });
  holder.position.set(x, y, z);
  L.world.cyl({ radius: r - 0.1, height: 0.95, object: holder, offset: V(0, -0.45, 0) });
  L.addUpdater((dt, t) => { holder.rotation.y = t * speed; });
}

// Big decorative background gear (vertical, spinning)
function bgGear(L, x, y, z, R, speed, mat) {
  const g = L.dyn((d) => {
    d.torus(R * 0.82, R * 0.16, mat, [0, 0, 0], [0, 0, 0], 48, 10);
    const teeth = Math.round(R * 3);
    for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; d.box(R * 0.24, R * 0.3, R * 0.25, mat, [Math.cos(a) * R, Math.sin(a) * R, 0], [0, 0, a], 0.1); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; d.box(R * 0.12, R * 0.8, R * 0.16, mat, [Math.cos(a) * R * 0.4, Math.sin(a) * R * 0.4, 0], [0, 0, a + Math.PI / 2], 0.05); }
    d.cyl(R * 0.2, R * 0.2, R * 0.35, 'chrome', [0, 0, 0], [Math.PI / 2, 0, 0], 20);
  });
  g.position.set(x, y, z);
  g.rotation.y = Math.PI / 2;
  L.addUpdater((dt, t) => { g.children[0].rotation.z = t * speed; });
}

export default {
  id: 'gears',
  name: 'Gear Gauntlet',
  type: 'race',
  theme: 'sunset',
  music: 'race',
  desc: 'Climb the gears, dodge pistons, roll over logs and balance the plates!',
  tip: 'Tilting plates lean toward where Wobblers stand!',
  build(L, ctx) {
    platform(L, { x: 0, y: 0, z: 6, w: 22, d: 16, top: 'tileOrange', side: 'stripeBW', underMat: 'orange' });
    startGate(L, { x: 0, y: 0, z: 13.4, w: 20 });
    L.spawns = gridSpawns(40, 0.2);
    lampPost(L, -10, 0, -1, 'bulb'); lampPost(L, 10, 0, -1, 'bulb');
    bunting(L, V(-11, 5.5, -1.5), V(11, 5.5, -1.5), 18, 0.8);
    // Gear stairs
    gearDisc(L, { x: 0, y: 0, z: 19.5, r: 4.6, speed: 0.55 });
    gearDisc(L, { x: -5.2, y: 0.8, z: 26.8, r: 4, speed: -0.75, mat: 'cyan', top: 'tileBlue' });
    gearDisc(L, { x: 5.2, y: 0.8, z: 26.8, r: 4, speed: 0.75, mat: 'cyan', top: 'tileBlue' });
    gearDisc(L, { x: 0, y: 1.6, z: 34, r: 4.6, speed: -0.6, mat: 'pink', top: 'tilePink' });
    gearDisc(L, { x: -4.8, y: 2.4, z: 41.2, r: 4, speed: 0.8 });
    gearDisc(L, { x: 4.8, y: 2.4, z: 41.2, r: 4, speed: -0.8 });
    sign(L, 'GEAR STAIRS', -10, 4.5, 26, Math.PI / 2, 5);
    // Piston alley
    const Y = 3.2;
    platform(L, { x: 0, y: Y, z: 59, w: 14, d: 26, top: 'tileYellow', side: 'stripeBW', underMat: 'orange' });
    wall(L, { x: -7.4, y: Y, z: 59, d: 26, h: 1.0, mat: 'foamOrange' });
    wall(L, { x: 7.4, y: Y, z: 59, d: 26, h: 1.0, mat: 'foamOrange' });
    const pz = [50, 54.5, 59, 63.5, 68];
    pz.forEach((z, i) => piston(L, { x: (i % 2 ? 1 : -1) * 6.6, y: Y, z, dirX: i % 2 ? -1 : 1, reach: 5.2, period: 2.4, phase: i * 0.55, w: 2.4 }));
    sign(L, 'PISTON ALLEY', 0, Y + 4.6, 45.8, 0, 5);
    // Log rollers over goo
    const logs = [74.9, 80.0, 85.1, 90.2, 95.3];
    logs.forEach((z, i) => logRoller(L, { x: 0, y: Y - 1.1, z, len: 13, r: 1.1, speed: i % 2 ? 1.6 : -1.6 }));
    platform(L, { x: 0, y: Y, z: 102, w: 18, d: 9, top: 'tileMint', side: 'stripeBW', underMat: 'orange' });
    // Tilting plates
    const ents = ctx ? ctx.entities : () => [];
    tiltPlate(L, { x: -4, y: Y, z: 113.5, w: 6.4, d: 7 }, ents);
    tiltPlate(L, { x: 4, y: Y, z: 120.5, w: 6.4, d: 7 }, ents);
    tiltPlate(L, { x: -4, y: Y, z: 127.5, w: 6.4, d: 7 }, ents);
    tiltPlate(L, { x: 4, y: Y, z: 134.5, w: 6.4, d: 7 }, ents);
    // Final stretch with sweeper
    platform(L, { x: 0, y: Y, z: 151, w: 22, d: 24, top: 'tilePink', side: 'stripeBW', underMat: 'orange' });
    spinner(L, { x: 0, y: Y, z: 145.5, radius: 7, speed: 1.3, arms: 2, mat: 'foamOrange', capMat: 'cyan' });
    finishArch(L, { x: 0, y: Y, z: 154, w: 18 });
    lampPost(L, -10, Y, 161, 'bulb'); lampPost(L, 10, Y, 161, 'bulb');
    // background gears
    bgGear(L, -24, 8, 40, 9, 0.3, 'yellow');
    bgGear(L, 26, 12, 70, 12, -0.25, 'cyan');
    bgGear(L, -28, 14, 110, 11, 0.35, 'pink');
    bgGear(L, 24, 6, 140, 8, -0.4, 'orange');

    L.checkpoints = [
      { z: 21, pos: V(0, 0.6, 19.5), w: 2 },
      { z: 46, pos: V(0, Y + 0.6, 48), w: 5 },
      { z: 72, pos: V(0, Y + 0.6, 71), w: 4 },
      { z: 98, pos: V(0, Y + 0.6, 101), w: 6 },
      { z: 139, pos: V(0, Y + 0.6, 141), w: 7 },
    ];
    L.path = preparePath([
      { p: V(0, 0, 10), w: 7 }, { p: V(0, 0, 15), w: 7 }, { p: V(0, 0, 19.5), w: 2.5 },
      { p: V(0, 0.8, 26.8), lanes: [-5.2, 5.2], group: 'g1', w: 1 }, { p: V(0, 1.6, 34), w: 2.5 },
      { p: V(0, 2.4, 41.2), lanes: [-4.8, 4.8], group: 'g2', w: 1 }, { p: V(0, Y, 48), w: 4 },
      { p: V(0, Y, 59), w: 2.5 }, { p: V(0, Y, 71), w: 3 },
      { p: V(0, Y, 74.9), w: 4, jump: false }, { p: V(0, Y, 80), w: 4 }, { p: V(0, Y, 85.1), w: 4 }, { p: V(0, Y, 90.2), w: 4 }, { p: V(0, Y, 95.3), w: 4 },
      { p: V(0, Y, 101), w: 6 }, { p: V(-4, Y, 113.5), w: 1.6 }, { p: V(4, Y, 120.5), w: 1.6 }, { p: V(-4, Y, 127.5), w: 1.6 }, { p: V(4, Y, 134.5), w: 1.6 },
      { p: V(0, Y, 142), w: 8 }, { p: V(0, Y, 156), w: 6 },
    ]);
    L.introPath = [V(30, 26, 175), V(24, 18, 130), V(-20, 15, 85), V(-18, 11, 40), V(-8, 8, 6), V(0, 5.5, -9)];
    L.introLook = [V(0, 6, 150), V(0, 4, 110), V(0, 3, 70), V(0, 2, 30), V(0, 1, 15), V(0, 1.5, 8)];
    L.center = V(0, 0, 80);
    L.killY = -6;
    L.finalize();
  },
};
