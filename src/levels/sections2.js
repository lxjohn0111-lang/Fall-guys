// Themed composer sections (neon, ice, lava, jungle, space, carnival)
import * as THREE from 'three';
import { V, platform, ramp, wall, spinner, hammer, movingPlatform, sign, bouncePad, lampPost, bunting, crumbleTile } from './kit.js';
import { laserSweeper, beatBridge, laserGateRow, iceSpikes, avalanche, meteorField, sinkPillar, fireBar, vineSwing, chomper, raftRiver, lowGravity, orbitRing, tractorBeam, mallet, bumperCars, carousel, ferrisWheel } from './kit2.js';
import { top, node, cp } from './sections.js';
import { Builder } from '../gfx/builder.js';
import { G } from '../core/globals.js';

const plat = (c, z, d, w, extra = {}) => platform(c.L, { x: 0, y: c.y, z, w, d, top: top(c), side: c.side, underMat: c.under, bulbMat: c.bulb, ...extra });

// ---------- NEON ----------
export function laserField(c, d = 24, w = 24) {
  const L = c.L;
  plat(c, c.z + d / 2, d, w);
  cp(c, c.z + 0.3, c.y, 7);
  const sp = 1.5 * c.diff;
  laserSweeper(L, { x: -6, y: c.y, z: c.z + 6, radius: 5, speed: sp, color: 'neonPink' });
  laserSweeper(L, { x: 6, y: c.y, z: c.z + 6, radius: 5, speed: -sp, color: 'neonCyan', phase: 1.2 });
  laserSweeper(L, { x: 0, y: c.y, z: c.z + 16.5, radius: 7.4, speed: sp * 0.8, arms: 3, color: 'neonLime' });
  sign(L, 'LASER FLOOR', -w / 2 - 0.2, c.y + 2.6, c.z + d / 2, Math.PI / 2, 5, { bg: '#1a1238', border: '#ff3df0' });
  node(c, 0, c.y, c.z + 3, 10); node(c, 0, c.y, c.z + 11, 11); node(c, 0, c.y, c.z + d - 1.5, 9);
  c.z += d;
}

export function beatBridgeSec(c, rows = 6) {
  const L = c.L;
  const lane = beatBridge(L, { y: c.y, z0: c.z, rows, period: 2.6 / Math.sqrt(c.diff) });
  sign(L, 'BEAT BRIDGE', 0, c.y + 3.6, c.z - 0.3, 0, 4.6, { bg: '#1a1238', border: '#2ff0ff' });
  for (let r = 0; r < rows; r++) node(c, 0, c.y, c.z + 1.6 + r * 3.3, 0.3, { xFn: () => lane(r) });
  c.z += rows * 3.3 + 0.6;
}

export function laserGates(c, len = 26, w = 14) {
  const L = c.L, Y = c.y;
  plat(c, c.z + len / 2, len, w);
  wall(L, { x: -w / 2 - 0.3, y: Y, z: c.z + len / 2, d: len, h: 1.0, mat: 'neonDark' });
  wall(L, { x: w / 2 + 0.3, y: Y, z: c.z + len / 2, d: len, h: 1.0, mat: 'neonDark' });
  cp(c, c.z + 0.3, Y, 4);
  node(c, 0, Y, c.z + 1.5, 4);
  const rows = Math.floor((len - 4) / 5.5);
  for (let i = 0; i < rows; i++) {
    const z = c.z + 4 + i * 5.5;
    const openX = laserGateRow(L, { y: Y, z, w, period: 2.3 / c.diff, phase: i * 0.9 });
    node(c, 0, Y, z - 1.6, 0.4, { xFn: openX });
    node(c, 0, Y, z + 1.2, 0.6, { xFn: openX });
  }
  sign(L, 'LASER GATES', 0, Y + 4.2, c.z - 0.2, 0, 5, { bg: '#1a1238', border: '#9dff3d' });
  node(c, 0, Y, c.z + len - 1.5, 4);
  c.z += len;
}

export function neonSliders(c, rows = 3) {
  const L = c.L, Y = c.y;
  for (let i = 0; i < rows; i++) {
    const z = c.z + 2.5 + i * 4.6, sp = (0.9 + (i % 3) * 0.12) * c.diff, ph = i * 1.3;
    movingPlatform(L, { x: -3.2, y: Y, z, w: 5.2, d: 4.2, axis: 'x', amp: 5.2, speed: sp, phase: ph, top: 'tileNeonCyan', side: 'neonDark' });
    movingPlatform(L, { x: 3.2, y: Y, z, w: 5.2, d: 4.2, axis: 'x', amp: 5.2, speed: sp, phase: ph + Math.PI, top: 'tileNeonPink', side: 'neonDark' });
    node(c, 0, Y, z, 4);
  }
  c.z += rows * 4.6 + 0.5;
}

// ---------- ICE ----------
export function iceSpikeField(c, d = 20, w = 20) {
  const L = c.L;
  plat(c, c.z + d / 2, d, w);
  cp(c, c.z + 0.3, c.y, 6);
  const cols = [-7, -2.4, 2.4, 7];
  for (let r = 0; r < 3; r++) for (let i = 0; i < cols.length; i++) iceSpikes(L, cols[i] + (r % 2) * 2.3 - 1.15, c.y, c.z + 4 + r * 5.5, 2.8 / c.diff, (r * 4 + i) * 0.41);
  sign(L, 'ICE SPIKES', -w / 2 - 0.2, c.y + 2.6, c.z + d / 2, Math.PI / 2, 4.5, { bg: '#3a8ad9', border: '#ffffff' });
  node(c, 0, c.y, c.z + 4, 8); node(c, 0, c.y, c.z + d - 2, 8);
  c.z += d;
}

export function avalancheClimb(c, len = 30, rise = 6, w = 14) {
  const L = c.L, Y = c.y;
  ramp(L, { x: 0, y0: Y, y1: Y + rise, z0: c.z, z1: c.z + len, w, top: 'snow', side: c.side });
  const sl = -Math.atan2(rise, len);
  for (const sx of [-1, 1]) {
    L.b.box(0.7, 2.2, len + 1, 'iceBlock', [sx * (w / 2 + 0.35), Y + rise / 2 + 1.0, c.z + len / 2], [sl, 0, 0], 0.3);
    L.world.box({ size: [0.7, 2.2, len + 1], pos: [sx * (w / 2 + 0.35), Y + rise / 2 + 1.0, c.z + len / 2], rot: [sl, 0, 0] });
  }
  avalanche(L, { from: V(0, Y + rise + 2, c.z + len + 1), dir: V(0, 0, -1), count: 7, interval: 1.7 / c.diff, speed: 3.2, spread: w - 4 });
  sign(L, 'AVALANCHE!', 0, Y + rise + 4.5, c.z + len + 0.8, Math.PI, 4.6, { bg: '#3a8ad9', border: '#ffffff' });
  node(c, 0, Y + rise / 2, c.z + len / 2, w / 2 - 2.5); node(c, 0, Y + rise, c.z + len - 1, w / 2 - 2.5);
  c.z += len; c.y += rise;
}

export function icicleBridges(c, len = 24) {
  const L = c.L, Y = c.y;
  const lanes = [-7, 0, 7];
  const g = 'ib' + Math.random();
  for (const lx of lanes) platform(L, { x: lx, y: Y, z: c.z + len / 2, w: 3.4, d: len, top: 'tileIce', side: c.side, rimBars: false, under: true, underMat: c.under });
  let ph = 0;
  const n = Math.max(2, Math.round(len / 7));
  for (const lx of lanes) for (let k = 0; k < n; k++) {
    hammer(L, { x: lx, y: Y, z: c.z + 3.5 + k * ((len - 7) / (n - 1)), len: 5.2, amp: 1.05, speed: 1.8 * c.diff, phase: ph, headMat: 'iceBlock' });
    ph += 1.3;
  }
  node(c, 0, Y, c.z + 1, 0.6, { lanes, group: g }); node(c, 0, Y, c.z + len / 2, 0.6, { lanes, group: g }); node(c, 0, Y, c.z + len - 0.5, 0.6, { lanes, group: g });
  c.z += len;
}

export function iceRink(c, d = 24, w = 24) {
  const L = c.L;
  platform(L, { x: 0, y: c.y, z: c.z + d / 2, w, d, top: 'tileIce', side: c.side, underMat: c.under, slippery: true });
  cp(c, c.z + 0.3, c.y, 6);
  spinner(L, { x: -6, y: c.y, z: c.z + 7, radius: 4.8, speed: 1.2 * c.diff, arms: 2, mat: 'foamBlue', capMat: 'snow' });
  spinner(L, { x: 6, y: c.y, z: c.z + 16, radius: 4.8, speed: -1.2 * c.diff, arms: 2, mat: 'foamBlue', capMat: 'snow' });
  sign(L, 'SLIPPERY!', -w / 2 - 0.2, c.y + 2.6, c.z + d / 2, Math.PI / 2, 4.5, { bg: '#3a8ad9', border: '#ffffff' });
  node(c, 0, c.y, c.z + 4, 6); node(c, 0, c.y, c.z + 12, 7); node(c, 0, c.y, c.z + d - 1.5, 7);
  c.z += d;
}

// ---------- LAVA ----------
export function meteorSec(c, d = 26, w = 20) {
  const L = c.L;
  plat(c, c.z + d / 2, d, w);
  cp(c, c.z + 0.3, c.y, 6);
  meteorField(L, { x0: -w / 2 + 1.5, x1: w / 2 - 1.5, z0: c.z + 2, z1: c.z + d - 2, y: c.y, interval: 1.25 / c.diff, ents: c.ents });
  sign(L, 'METEOR SHOWER', -w / 2 - 0.2, c.y + 2.6, c.z + d / 2, Math.PI / 2, 5.5, { bg: '#5a1a1a', border: '#ff8a1a' });
  node(c, 0, c.y, c.z + 3, 7); node(c, 0, c.y, c.z + d / 2, 7); node(c, 0, c.y, c.z + d - 1.5, 7);
  c.z += d;
}

export function pillarHop(c, rows = 5) {
  const L = c.L, Y = c.y;
  for (let r = 0; r < rows; r++) {
    const z = c.z + 2.4 + r * 4.2;
    const xs = r % 2 ? [-3.2, 3.2] : [-5.4, 0, 5.4];
    for (const x of xs) sinkPillar(L, { x, y: Y, z, r: 1.7 });
    node(c, 0, Y, z, 0.3, { lanes: xs, group: 'ph' + r + '_' + Math.round(c.z), nearest: true });
  }
  sign(L, 'SINKING PILLARS', 0, Y + 3.6, c.z - 0.3, 0, 5.2, { bg: '#5a1a1a', border: '#ff8a1a' });
  c.z += rows * 4.2 + 1.0;
}

export function fireBarField(c, d = 24, w = 20) {
  const L = c.L;
  plat(c, c.z + d / 2, d, w);
  cp(c, c.z + 0.3, c.y, 6);
  fireBar(L, { x: -4.5, y: c.y, z: c.z + 5.5, len: 5.5, speed: 1.7 * c.diff });
  fireBar(L, { x: 4.5, y: c.y, z: c.z + 5.5, len: 5.5, speed: -1.7 * c.diff, phase: 1.5 });
  fireBar(L, { x: 0, y: c.y, z: c.z + 13, len: 7, speed: 1.3 * c.diff, phase: 0.7 });
  fireBar(L, { x: -4.5, y: c.y, z: c.z + 19.5, len: 5.5, speed: -1.8 * c.diff, phase: 2 });
  fireBar(L, { x: 4.5, y: c.y, z: c.z + 19.5, len: 5.5, speed: 1.8 * c.diff, phase: 0.4 });
  node(c, 0, c.y, c.z + 2, 7); node(c, 0, c.y, c.z + 9.5, 8); node(c, 0, c.y, c.z + 16.5, 8); node(c, 0, c.y, c.z + d - 1.5, 7);
  c.z += d;
}

// ---------- JUNGLE ----------
export function vineSwings(c, n = 2) {
  const L = c.L;
  const H = 9, amp = 0.55, reach = H * Math.sin(amp), rise = H * (1 - Math.cos(amp));
  for (let i = 0; i < n; i++) {
    const zMid = c.z + reach + 2.0 + 0.3;
    vineSwing(L, { y: c.y - rise, zMid, H, amp, speed: 0.85 * c.diff, phase: i * 1.7 });
    node(c, 0, c.y, c.z - 0.6, 3);
    node(c, 0, c.y - rise, zMid, 0.4);
    c.z = zMid + reach + 2.0 + 0.3;
    if (i < n - 1) { plat(c, c.z + 2.5, 5, 8, { under: true }); node(c, 0, c.y, c.z + 2.5, 2); cp(c, c.z + 0.3, c.y, 2, c.z + 2.5); c.z += 5; }
  }
  sign(L, 'VINE SWING', -6, c.y + 3.5, c.z - 2, Math.PI / 2, 4, { bg: '#1f8a3a', border: '#ffd23f' });
}

export function chomperPath(c, d = 26, w = 12) {
  const L = c.L;
  plat(c, c.z + d / 2, d, w);
  cp(c, c.z + 0.3, c.y, 3);
  const spots = [[-3, 4], [3, 8.5], [-2.5, 13], [3.2, 17.5], [-3.2, 22]];
  spots.forEach(([x, z], i) => chomper(L, { x, y: c.y, z: c.z + z, period: 2.8 / c.diff, phase: i * 0.7 }));
  sign(L, 'CHOMPERS', -w / 2 - 0.2, c.y + 2.6, c.z + d / 2, Math.PI / 2, 4.5, { bg: '#1f8a3a', border: '#ff4d5e' });
  node(c, 0, c.y, c.z + 2, 3.5); node(c, 0, c.y, c.z + 10.7, 3.5); node(c, 0, c.y, c.z + 19.7, 3.5); node(c, 0, c.y, c.z + d - 1.5, 3.5);
  c.z += d;
}

export function raftRiverSec(c, len = 22) {
  const L = c.L;
  raftRiver(L, { y: c.y, z0: c.z + 0.2, z1: c.z + len, n: 5, speed: 2.4 * c.diff });
  sign(L, 'RAFT RIDE', 0, c.y + 3.4, c.z - 0.3, 0, 4, { bg: '#1f8a3a', border: '#3fd0ff' });
  node(c, 0, c.y, c.z - 0.5, 3); node(c, 0, c.y, c.z + len * 0.5, 1.0); node(c, 0, c.y, c.z + len + 1.2, 3);
  c.z += len + 0.4;
}

// ---------- SPACE ----------
export function orbitSec(c, style = 'asteroid') {
  const L = c.L;
  const R = 6, pr = 2.0;
  const zc = c.z + R + pr + 0.4;
  orbitRing(L, { y: c.y, z: zc, R, n: 6, speed: 0.42 * c.diff, pr, style });
  node(c, 0, c.y, c.z + 1.2, 0.6); node(c, 0, c.y, zc, 1.2); node(c, 0, c.y, zc + R, 0.6);
  c.z = zc + R + pr + 0.4;
}

export function lowGravHop(c, n = 4) {
  const L = c.L;
  const z0 = c.z;
  lowGravity(L, { z0: z0 - 1, z1: z0 + n * 12.4 + 7, y: c.y, mul: 0.45 });
  for (let i = 0; i < n; i++) {
    const z = c.z + 4.4 + 4;
    c.y += 1.3;
    platform(L, { x: (i % 2 ? 1.2 : -1.2), y: c.y, z, w: 9, d: 8, top: top(c), side: c.side, underMat: c.under, under: false, bulbMat: c.bulb });
    node(c, i % 2 ? 1.2 : -1.2, c.y, z, 1.5);
    c.z = z + 4;
  }
  sign(L, 'LOW GRAVITY', -7, c.y + 3, z0 + 6, Math.PI / 2, 4.5, { bg: '#1a1238', border: '#2ff0ff' });
  c.z += 4.4;
}

export function tractorLift(c, h = 7) {
  const L = c.L, Y = c.y;
  plat(c, c.z + 3.5, 7, 14);
  cp(c, c.z + 0.3, Y, 4, c.z + 2);
  tractorBeam(L, { y: Y, z: c.z + 4.6, h, r: 2.0 });
  node(c, 0, Y, c.z + 2.2, 2); node(c, 0, Y, c.z + 4.6, 0.3, { holdUntilY: Y + h + 0.6, wait: false });
  const upZ = c.z + 4.6 + 2.0 + 0.5;
  platform(L, { x: 0, y: Y + h, z: upZ + 5, w: 14, d: 10, top: top(c), side: c.side, underMat: c.under, bulbMat: c.bulb });
  c.y += h; c.z = upZ;
  node(c, 0, c.y, c.z + 3, 3);
  cp(c, c.z + 0.3, c.y, 4, c.z + 4);
  c.z += 10;
}

// ---------- CARNIVAL ----------
export function carouselSec(c) {
  const L = c.L, R = 8;
  const zc = c.z + R + 0.4;
  carousel(L, { y: c.y, z: zc, R, speed: 0.5 * c.diff });
  node(c, 0, c.y, c.z + 1.5, 2); node(c, 3.5, c.y, zc, 0.6); node(c, 0, c.y, zc + R - 1.5, 2);
  c.z = zc + R + 0.4;
}

export function malletRow(c, len = 26, w = 12) {
  const L = c.L;
  plat(c, c.z + len / 2, len, w);
  cp(c, c.z + 0.3, c.y, 3);
  const n = Math.floor((len - 4) / 4.5);
  for (let i = 0; i < n; i++) mallet(L, { x: 0, y: c.y, z: c.z + 3.5 + i * 4.5, side: i % 2 ? 1 : -1, reach: 4.6, period: 3.0 / c.diff, phase: i * 0.55 });
  sign(L, 'WHACK ZONE', -w / 2 - 0.2, c.y + 2.6, c.z + len / 2, Math.PI / 2, 4.5);
  for (let i = 0; i <= n; i += 2) node(c, 0, c.y, c.z + 1.5 + i * 4.5, 3.5);
  node(c, 0, c.y, c.z + len - 1.5, 3.5);
  c.z += len;
}

export function bumperArena(c, d = 26, w = 20) {
  const L = c.L;
  plat(c, c.z + d / 2, d, w);
  wall(L, { x: -w / 2 - 0.3, y: c.y, z: c.z + d / 2, d, h: 1.0, mat: 'foamYellow' });
  wall(L, { x: w / 2 + 0.3, y: c.y, z: c.z + d / 2, d, h: 1.0, mat: 'foamYellow' });
  cp(c, c.z + 0.3, c.y, 6);
  bumperCars(L, { y: c.y, z0: c.z + 1, z1: c.z + d - 1, w, n: 5 });
  sign(L, 'BUMPER CARS', 0, c.y + 4.2, c.z - 0.2, 0, 5);
  node(c, 0, c.y, c.z + 2, 6); node(c, 0, c.y, c.z + d / 2, 7); node(c, 0, c.y, c.z + d - 1.5, 6);
  c.z += d;
}

// Balloon stairs: balloon platforms rise like a staircase and pop after you step on them
export function balloonStairs(c, n = 6, step = 0.8) {
  const L = c.L;
  const cols = ['pink', 'cyan', 'yellow', 'lime', 'purple', 'orange'];
  for (let i = 0; i < n; i++) {
    const z = c.z + 2 + i * 3.6, y = c.y + (i + 1) * step;
    for (const x of [-2.2, 2.2]) {
      const holder = L.dyn((d) => {
        d.cyl(1.5, 1.5, 0.3, 'white', [0, -0.15, 0], null, 24);
        for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; d.sphere(0.9, cols[(i + k) % 6], [Math.cos(a) * 0.7, -1.1, Math.sin(a) * 0.7], [1, 1.15, 1], 16); }
      });
      holder.position.set(x, y, z);
      const col = L.world.box({ size: [2.8, 0.35, 2.8], object: holder, offset: V(0, -0.15, 0) });
      let st = 0, tm = 0;
      col.onContact = (e, nn) => { if (st === 0 && nn.y > 0.5) { st = 1; tm = 0.9; } };
      L.addUpdater((dt, t) => {
        if (st === 0) holder.position.y = y + Math.sin(t * 2 + i + x) * 0.08;
        else if (st === 1) { tm -= dt; holder.position.x = x + Math.sin(t * 60) * 0.05; if (tm <= 0) { st = 2; tm = 3; col.enabled = false; holder.visible = false; if (G.camera && holder.position.distanceTo(G.camera.position) < 35) { G.audio.play('pop', 0.6); G.fx.confettiBurst(holder.position.clone(), 18, 4); } } }
        else { tm -= dt; if (tm <= 0) { st = 0; col.enabled = true; holder.visible = true; holder.position.x = x; } }
      });
    }
    node(c, 0, y, z, 0.3, { lanes: [-2.2, 2.2], group: 'bs' + i + '_' + Math.round(c.z), nearest: true });
  }
  c.z += 2 + n * 3.6; c.y += n * step + 0.8;
}

export function strongman(c) {
  const L = c.L;
  // decorative high-striker tower next to the bounce pads
  const b = L.b;
  b.box(1.0, 9, 0.6, 'stripeVPink', [9, c.y + 4.5, c.z + 6], null, 0.2);
  b.sphere(0.9, 'gold', [9, c.y + 9.4, c.z + 6], 1, 18);
  for (let i = 0; i < 6; i++) b.box(1.1, 0.1, 0.65, i % 2 ? 'yellow' : 'white', [9, c.y + 1.5 + i * 1.3, c.z + 6], null, 0.03);
}

export function backdropWheel(L, x, y, z) {
  ferrisWheel(L, { x, y, z, R: 14, n: 10, speed: 0.12, solid: false });
}
