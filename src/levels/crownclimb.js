// Crown Climb - final race: first Wobbler to grab the floating crown wins
import * as THREE from 'three';
import { V, platform, ramp, hammer, movingPlatform, spinner, ballSpawner, startGate, bunting, lampPost, lollipop, sign } from './kit.js';
import { preparePath } from '../game/bot.js';
import { Builder } from '../gfx/builder.js';

function gridSpawns(n, z0, y = 0.5) {
  const out = [];
  for (let i = 0; i < n; i++) { const c = i % 8, r = Math.floor(i / 8); out.push({ pos: V(-8.4 + c * 2.4 + (r % 2) * 0.6, y, z0 + r * 2.1), yaw: 0 }); }
  return out;
}

function buildCrown() {
  const b = new Builder();
  const R = 0.62;
  b.cyl(R, R * 0.92, 0.42, 'gold', [0, 0, 0], null, 40);
  b.torus(R * 0.98, 0.06, 'gold', [0, -0.2, 0], [Math.PI / 2, 0, 0], 40, 8);
  b.torus(R * 1.0, 0.05, 'gold', [0, 0.2, 0], [Math.PI / 2, 0, 0], 40, 8);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    b.cone(0.13, 0.5, 'gold', [Math.cos(a) * R * 0.95, 0.45, Math.sin(a) * R * 0.95], null, 12);
    b.sphere(0.08, 'bulb', [Math.cos(a) * R * 0.95, 0.73, Math.sin(a) * R * 0.95], 1, 10);
    b.sphere(0.09, i % 2 ? 'glowRed' : 'bulbCyan', [Math.cos(a + 0.4) * (R + 0.04), 0, Math.sin(a + 0.4) * (R + 0.04)], [1, 1.2, 0.6], 10);
  }
  b.sphere(0.2, 'glowRed', [0, 0.35, 0], 1, 14);
  b.cyl(R * 0.85, R * 0.85, 0.05, 'purple', [0, 0.18, 0], null, 32);
  return b.build('crown');
}

export default {
  id: 'crownclimb',
  name: 'Crown Climb',
  type: 'crown',
  final: true,
  theme: 'golden',
  music: 'final',
  timeLimit: 150,
  desc: 'Race to the summit and grab the crown to win the show!',
  tip: 'Climb the pedestal and jump into the crown!',
  build(L, ctx) {
    platform(L, { x: 0, y: 0, z: 6, w: 22, d: 16, top: 'tileYellow', side: 'stripeOW', underMat: 'orange' });
    startGate(L, { x: 0, y: 0, z: 13.4, w: 20 });
    L.spawns = gridSpawns(40, 0.2);
    lampPost(L, -10, 0, -1); lampPost(L, 10, 0, -1);
    bunting(L, V(-11, 5.5, -1.5), V(11, 5.5, -1.5), 18, 0.8);
    // slope with rolling balls
    ramp(L, { x: 0, y0: 0, y1: 5, z0: 14, z1: 40, w: 18, top: 'tileOrange', side: 'stripeOW' });
    ballSpawner(L, { from: V(0, 8.5, 41), dir: V(0, 0, -1), count: 8, interval: 1.3, radius: 1.35, speed: 3, spread: 13, mats: ['dotsYellow', 'dotsPink', 'dotsCyan'] });
    // hammer deck
    platform(L, { x: 0, y: 5, z: 47, w: 20, d: 14, top: 'tilePink', side: 'stripeOW', underMat: 'orange' });
    hammer(L, { x: 0, y: 5, z: 44, len: 5.4, amp: 1.15, speed: 1.6, phase: 0 });
    hammer(L, { x: 0, y: 5, z: 50, len: 5.4, amp: 1.15, speed: 1.6, phase: 2.2, headMat: 'foamBlue' });
    // elevators
    for (const [x, ph] of [[-6, 0], [0, 2.1], [6, 4.2]]) {
      movingPlatform(L, { x, y: 6.0, z: 58.5, w: 4.4, d: 4, axis: 'y', amp: 1.2, speed: 1.2, phase: ph, top: 'tilePurple', side: 'stripePW' });
      movingPlatform(L, { x, y: 7.4, z: 64.5, w: 4.4, d: 4, axis: 'y', amp: 1.2, speed: 1.2, phase: ph + 1.5, top: 'tilePurple', side: 'stripePW' });
    }
    sign(L, 'GOING UP!', 0, 11.5, 53.8, 0, 4.4);
    // sweeper deck
    platform(L, { x: 0, y: 8, z: 77, w: 20, d: 14, top: 'tileBlue', side: 'stripeOW', underMat: 'orange' });
    spinner(L, { x: 0, y: 8, z: 77, radius: 6.5, speed: 1.4, arms: 2, mat: 'foamOrange', capMat: 'yellow' });
    // final conveyor climb
    const conv = new THREE.Vector3(0, -0.24, -1).normalize().multiplyScalar(1.6);
    ramp(L, { x: 0, y0: 8, y1: 12, z0: 84, z1: 100, w: 14, top: 'conveyor', side: 'stripeOW', conveyor: conv });
    // summit
    const SY = 12;
    platform(L, { x: 0, y: SY, z: 112, w: 22, d: 24, top: 'tileYellow', side: 'stripeOW', underMat: 'orange', bulbMat: 'bulb' });
    const PZ = 115;
    const steps = [[2.8, 0.6], [1.9, 1.2], [1.05, 1.8]];
    steps.forEach(([r, h], i) => {
      L.b.cyl(r, r + 0.1, 0.6, i % 2 ? 'gold' : 'purple', [0, SY + h - 0.3, PZ], null, 40);
      L.b.torus(r, 0.07, 'white', [0, SY + h, PZ], [Math.PI / 2, 0, 0], 40, 6);
      L.world.cyl({ radius: r, height: 0.6, pos: [0, SY + h - 0.3, PZ] });
    });
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; L.b.sphere(0.12, 'bulb', [Math.cos(a) * 2.8, SY + 0.3, PZ + Math.sin(a) * 2.8], [1, 1, 1], 8); }
    // rotating guard arms around pedestal
    const guard = L.dyn((d) => {
      d.torus(3.1, 0.25, 'chrome', [0, 0.25, 0], [Math.PI / 2, 0, 0], 48, 8);
      for (let i = 0; i < 3; i++) {
        const a = i / 3 * Math.PI * 2;
        d.bar([Math.cos(a) * 3.2, 0.55, Math.sin(a) * 3.2], [Math.cos(a) * 8, 0.55, Math.sin(a) * 8], 0.3, 'foamPink');
        d.sphere(0.4, 'yellow', [Math.cos(a) * 8, 0.55, Math.sin(a) * 8], 1, 14);
      }
    });
    guard.position.set(0, SY, PZ);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2;
      L.world.box({ size: [4.8, 0.62, 0.62], object: guard, offset: V(Math.cos(a) * 5.6, 0.55, Math.sin(a) * 5.6), offsetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)), knock: 11, knockUp: 0.45, hazard: true });
    }
    L.addUpdater((dt, t) => { guard.rotation.y = -t * 0.9; });
    // the crown
    const crown = buildCrown();
    const crownHolder = new THREE.Group();
    crownHolder.add(crown);
    crownHolder.position.set(0, SY + 3.9, PZ);
    L.root.add(crownHolder);
    const glow = new THREE.PointLight('#ffd23f', 30, 12, 2);
    glow.position.set(0, SY + 4.5, PZ);
    L.root.add(glow);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.6, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0a0', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    beam.position.set(0, SY + 18, PZ);
    L.root.add(beam);
    const trig = L.world.sphere({ radius: 0.95, object: crownHolder, solid: false });
    trig.onContact = (e) => { if (ctx && ctx.show && ctx.show.phase === 'play') ctx.show.onWin(e); };
    L.addUpdater((dt, t) => {
      crownHolder.position.y = SY + 3.9 + Math.sin(t * 2) * 0.15;
      crown.rotation.y = t * 1.2;
      beam.material.opacity = 0.12 + Math.sin(t * 3) * 0.04;
    });
    lampPost(L, -10, SY, 104); lampPost(L, 10, SY, 104); lampPost(L, -10, SY, 123); lampPost(L, 10, SY, 123);
    lollipop(L, -9, SY, 118, 1.2, 'radialYellow'); lollipop(L, 9, SY, 118, 1.2, 'radialPink');
    bunting(L, V(-10, SY + 4.6, 123), V(10, SY + 4.6, 123), 16, 1.2);
    L.finishPos = V(0, SY, PZ);

    L.checkpoints = [
      { z: 40.5, pos: V(0, 5.6, 42), w: 6 },
      { z: 54.2, pos: V(0, 5.6, 52.5), w: 6 },
      { z: 70.2, pos: V(0, 8.6, 72), w: 6 },
      { z: 100.2, pos: V(0, SY + 0.6, 102), w: 6 },
    ];
    L.path = preparePath([
      { p: V(0, 0, 10), w: 7 }, { p: V(0, 0, 15), w: 7 }, { p: V(0, 2.5, 27), w: 7 }, { p: V(0, 5, 41.5), w: 7 },
      { p: V(0, 5, 47), w: 8 }, { p: V(0, 5, 53), w: 6 },
      { p: V(0, 6, 58.5), lanes: [-6, 0, 6], group: 'e', w: 0.5 }, { p: V(0, 7.4, 64.5), lanes: [-6, 0, 6], group: 'e', w: 0.5 },
      { p: V(0, 8, 71.5), w: 6 }, { p: V(0, 8, 82.5), w: 6 }, { p: V(0, 10, 92), w: 5 }, { p: V(0, SY, 103), w: 6 },
      { p: V(0, SY, 110), w: 4 }, { p: V(0, SY + 1.8, PZ), w: 0.3, jump: true },
    ]);
    L.introPath = [V(20, SY + 8, PZ + 12), V(16, SY + 5, PZ - 2), V(-22, 16, 80), V(-20, 12, 40), V(-8, 8, 6), V(0, 5.5, -9)];
    L.introLook = [V(0, SY + 4, PZ), V(0, SY + 3.5, PZ), V(0, 6, 60), V(0, 2, 30), V(0, 1, 15), V(0, 1.5, 8)];
    L.center = V(0, 0, 65);
    L.killY = -6;
    L.finalize();
  },
};
