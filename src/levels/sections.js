// Course composer: chainable obstacle sections. Each section builds geometry starting at c.z (entry edge)
// with floor height c.y, appends bot path nodes + respawn checkpoints, then advances c.z / c.y.
import * as THREE from 'three';
import {
  V, platform, ramp, wall, spinner, hammer, bouncePad, movingPlatform, ballSpawner, startGate, finishArch,
  bunting, lampPost, lollipop, sign, piston, logRoller, tiltPlate, crumbleTile, fan, popper, geyser,
  rollingPin, turnstile, blockRow, bumper,
} from './kit.js';
import { Builder } from '../gfx/builder.js';

let gid = 0;
const TOPS = ['tilePink', 'tileYellow', 'tileBlue', 'tileMint', 'tilePurple', 'tileOrange', 'tileWhite'];

export function course(L, opts = {}) {
  return { L, z: 14, y: opts.y || 0, nodes: [], cps: [], side: opts.side || 'stripePY', under: opts.under || 'purple', k: 0, diff: opts.diff ?? 1, ents: opts.ents || (() => []), tops: opts.tops || null, bulb: opts.bulb || 'bulb' };
}
export const top = (c) => { const t = c.tops || TOPS; return t[(c.k++) % t.length]; };
export const node = (c, x, y, z, w, extra = {}) => c.nodes.push({ p: V(x, y, z), w, ...extra });
export const cp = (c, z, y, w, at) => c.cps.push({ z, pos: V(0, y + 0.6, at ?? z + 1.5), w });

// ---- start & finish ----
export function start(c, gateLabel = true) {
  const L = c.L;
  platform(L, { x: 0, y: c.y, z: 6, w: 22, d: 16, top: top(c), side: c.side, underMat: c.under });
  startGate(L, { x: 0, y: c.y, z: 13.4, w: 20 });
  L.spawns = [];
  for (let i = 0; i < 40; i++) { const col = i % 8, r = Math.floor(i / 8); L.spawns.push({ pos: V(-8.4 + col * 2.4 + (r % 2) * 0.6, c.y + 0.5, 0.2 + r * 2.1), yaw: 0 }); }
  lampPost(L, -10, c.y, -1); lampPost(L, 10, c.y, -1);
  bunting(L, V(-11, c.y + 7.6, -1.8), V(11, c.y + 7.6, -1.8), 18, 0.6);
  node(c, 0, c.y, 9, 7); node(c, 0, c.y, 14, 7);
  c.z = 14;
  void gateLabel;
}

export function finish(c, d = 22) {
  const L = c.L;
  platform(L, { x: 0, y: c.y, z: c.z + d / 2, w: 22, d, top: top(c), side: c.side, underMat: c.under });
  finishArch(L, { x: 0, y: c.y, z: c.z + 8, w: 18 });
  lampPost(L, -10, c.y, c.z + d - 2); lampPost(L, 10, c.y, c.z + d - 2);
  lollipop(L, -9.5, c.y, c.z + 3, 1.1, 'radialPink'); lollipop(L, 9.5, c.y, c.z + 3, 1.1, 'radialCyan');
  bunting(L, V(-10, c.y + 4.4, c.z + d - 2), V(10, c.y + 4.4, c.z + d - 2), 16, 1.2);
  node(c, 0, c.y, c.z + 3, 6); node(c, 0, c.y, c.z + 12, 6);
  c.z += d;
}

// ---- flat sections ----
export function landing(c, d = 8, w = 18) {
  platform(c.L, { x: 0, y: c.y, z: c.z + d / 2, w, d, top: top(c), side: c.side, underMat: c.under });
  cp(c, c.z + 0.3, c.y, Math.min(5, w / 2 - 2), c.z + d / 2);
  node(c, 0, c.y, c.z + d / 2, Math.min(5, w / 2 - 2));
  c.z += d;
}

export function poppers(c, d = 18, w = 22) {
  const L = c.L;
  platform(L, { x: 0, y: c.y, z: c.z + d / 2, w, d, top: top(c), side: c.side, underMat: c.under });
  cp(c, c.z + 0.3, c.y, 6);
  const cols = [-7.5, -2.5, 2.5, 7.5];
  for (let r = 0; r < 3; r++) for (let i = 0; i < cols.length; i++) {
    popper(L, cols[i] + (r % 2) * 2.5 - 1.25, c.y, c.z + 4 + r * 5, 3.0 / c.diff, (r * 4 + i) * 0.37);
  }
  node(c, 0, c.y, c.z + 4, 8); node(c, 0, c.y, c.z + d - 2, 8);
  c.z += d;
}

export function spinners(c, d = 24, w = 26) {
  const L = c.L;
  platform(L, { x: 0, y: c.y, z: c.z + d / 2, w, d, top: top(c), side: c.side, underMat: c.under });
  cp(c, c.z + 0.3, c.y, 7);
  const sp = 1.45 * c.diff;
  spinner(L, { x: -6.3, y: c.y, z: c.z + 6, radius: 4.9, speed: sp, arms: 2, mat: 'foamPink' });
  spinner(L, { x: 6.3, y: c.y, z: c.z + 6, radius: 4.9, speed: -sp, arms: 2, mat: 'foamPink', phase: 1 });
  spinner(L, { x: 0, y: c.y, z: c.z + 16.5, radius: 7.3, speed: sp * 0.78, arms: 3, mat: 'foamPurple', capMat: 'cyan' });
  node(c, 0, c.y, c.z + 3, 10); node(c, 0, c.y, c.z + 11, 11); node(c, 0, c.y, c.z + d - 1.5, 9);
  c.z += d;
}

export function geysers(c, d = 24, w = 20, colors = ['#ff5fa2', '#3fd0ff', '#8be04e', '#ffd23f']) {
  const L = c.L;
  platform(L, { x: 0, y: c.y, z: c.z + d / 2, w, d, top: top(c), side: c.side, underMat: c.under });
  cp(c, c.z + 0.3, c.y, 6);
  const cols = [-6, -2, 2, 6];
  for (let r = 0; r < 4; r++) for (let i = 0; i < cols.length; i++) {
    if ((r + i) % 2) continue;
    geyser(L, { x: cols[i] + (r % 2 ? 2 : 0), y: c.y, z: c.z + 3.5 + r * 5.2, period: 3.6 / c.diff, phase: r * 0.9 + i * 0.4, color: colors[r % colors.length] });
  }
  sign(L, 'GEYSER GARDEN', -w / 2 - 0.2, c.y + 2.6, c.z + d / 2, Math.PI / 2, 5);
  node(c, 0, c.y, c.z + 3, 8); node(c, 0, c.y, c.z + 12, 8); node(c, 0, c.y, c.z + d - 1.5, 8);
  c.z += d;
}

export function pistonAlley(c, len = 26) {
  const L = c.L, Y = c.y;
  platform(L, { x: 0, y: Y, z: c.z + len / 2, w: 14, d: len, top: top(c), side: c.side, underMat: c.under });
  wall(L, { x: -7.4, y: Y, z: c.z + len / 2, d: len, h: 1.0, mat: 'foamOrange' });
  wall(L, { x: 7.4, y: Y, z: c.z + len / 2, d: len, h: 1.0, mat: 'foamOrange' });
  cp(c, c.z + 0.3, Y, 3);
  const n = Math.floor((len - 4) / 4.4);
  for (let i = 0; i < n; i++) piston(L, { x: (i % 2 ? 1 : -1) * 6.6, y: Y, z: c.z + 3.5 + i * 4.4, dirX: i % 2 ? -1 : 1, reach: 5.2, period: 2.3 / c.diff, phase: i * 0.55, w: 2.4 });
  node(c, 0, Y, c.z + 2, 3); node(c, 0, Y, c.z + len / 2, 2.5); node(c, 0, Y, c.z + len - 1.5, 3);
  c.z += len;
}

export function blockSlide(c, len = 28, w = 14) {
  const L = c.L, Y = c.y;
  platform(L, { x: 0, y: Y, z: c.z + len / 2, w, d: len, top: top(c), side: c.side, underMat: c.under });
  wall(L, { x: -w / 2 - 0.3, y: Y, z: c.z + len / 2, d: len, h: 1.0, mat: 'foamBlue' });
  wall(L, { x: w / 2 + 0.3, y: Y, z: c.z + len / 2, d: len, h: 1.0, mat: 'foamBlue' });
  cp(c, c.z + 0.3, Y, 4);
  const rows = Math.floor((len - 4) / 5.5);
  node(c, 0, Y, c.z + 1.2, 4);
  for (let i = 0; i < rows; i++) {
    const z = c.z + 4 + i * 5.5;
    const h = blockRow(L, { y: Y, z, w, speed: (0.7 + i * 0.1) * c.diff, phase: i * 1.7, mat: i % 2 ? 'foamBlue' : 'foamPurple' });
    // bots track the moving gap in each wall
    node(c, 0, Y, z - 1.6, 0.4, { xFn: () => h.position.x });
    node(c, 0, Y, z + 1.3, 0.4, { xFn: () => h.position.x });
  }
  sign(L, 'SLIDING WALLS', 0, Y + 4.2, c.z - 0.2, 0, 5);
  node(c, 0, Y, c.z + len - 1.5, 4);
  c.z += len;
}

export function windmills(c, len = 24) {
  const L = c.L, Y = c.y;
  platform(L, { x: 0, y: Y, z: c.z + len / 2, w: 11, d: len, top: top(c), side: c.side, underMat: c.under });
  cp(c, c.z + 0.3, Y, 3.5);
  windmill(L, { x: 0, y: Y, z: c.z + 6.5, len: 7, speed: 0.8 * c.diff });
  windmill(L, { x: 0, y: Y, z: c.z + 17.5, len: 7, speed: -0.95 * c.diff });
  node(c, 0, Y, c.z + 6.5, 3.5); node(c, 0, Y, c.z + 17.5, 3.5); node(c, 0, Y, c.z + len - 1, 3.5);
  c.z += len;
}

export function fanBridge(c, len = 18) {
  const L = c.L, Y = c.y;
  platform(L, { x: 0, y: Y, z: c.z + len / 2, w: 12, d: len, top: top(c), side: c.side, underMat: c.under });
  cp(c, c.z + 0.3, Y, 2, c.z + 2);
  const n = Math.floor(len / 5.5);
  for (let i = 0; i < n; i++) {
    const z = c.z + 3.5 + i * 5.5, per = 3.4, ph = i * 1.1;
    fan(L, { x: 8.2, y: Y - 1.8, z, dir: V(-1, 0, 0), range: 17, width: 4.4, strength: 15 * c.diff, on: (t) => ((t + ph) % per) < 1.7 });
    L.b.box(4, 0.8, 4, 'purple', [8.2, Y - 2.2, z - 0.4], null, 0.2);
  }
  wall(L, { x: -6.1, y: Y, z: c.z + 3.5, d: 4.2, h: 0.6, mat: 'foamBlue' });
  wall(L, { x: -6.1, y: Y, z: c.z + len - 3.5, d: 4.2, h: 0.6, mat: 'foamBlue' });
  node(c, 2.5, Y, c.z + 3, 1.5); node(c, 2.5, Y, c.z + len - 1.5, 1.5);
  c.z += len;
}

// ---- gap sections (must be followed by a platform section) ----
export function sliders(c, rows = 3) {
  const L = c.L, Y = c.y;
  for (let i = 0; i < rows; i++) {
    const z = c.z + 2.5 + i * 4.6, sp = (0.9 + (i % 3) * 0.12) * c.diff, ph = i * 1.3;
    movingPlatform(L, { x: -3.2, y: Y, z, w: 5.2, d: 4.2, axis: 'x', amp: 5.2, speed: sp, phase: ph });
    movingPlatform(L, { x: 3.2, y: Y, z, w: 5.2, d: 4.2, axis: 'x', amp: 5.2, speed: sp, phase: ph + Math.PI });
    node(c, 0, Y, z, 4);
  }
  c.z += rows * 4.6 + 0.5;
}

export function hammerBridges(c, len = 24) {
  const L = c.L, Y = c.y;
  const lanes = [-7, 0, 7];
  const g = 'hb' + (gid++);
  for (const lx of lanes) platform(L, { x: lx, y: Y, z: c.z + len / 2, w: 3.4, d: len, top: 'tileWhite', side: 'stripeOW', rimBars: false, under: true });
  let ph = 0;
  const n = Math.max(2, Math.round(len / 7));
  for (const lx of lanes) for (let k = 0; k < n; k++) {
    hammer(L, { x: lx, y: Y, z: c.z + 3.5 + k * ((len - 7) / (n - 1)), len: 5.2, amp: 1.05, speed: (1.7 + Math.abs(lx) * 0.02) * c.diff, phase: ph, headMat: k % 2 ? 'foamBlue' : 'foamPink' });
    ph += 1.3;
  }
  node(c, 0, Y, c.z + 1, 0.6, { lanes, group: g }); node(c, 0, Y, c.z + len / 2, 0.6, { lanes, group: g }); node(c, 0, Y, c.z + len - 0.5, 0.6, { lanes, group: g });
  c.z += len;
}

export function rollingPins(c, len = 26) {
  const L = c.L, Y = c.y;
  const g = 'rp' + (gid++);
  rollingPin(L, { x: -3.6, y: Y, z0: c.z + 0.5, len, r: 1.5, speed: 1.3 * c.diff, mat: 'stripeVPink' });
  rollingPin(L, { x: 3.6, y: Y, z0: c.z + 0.5, len, r: 1.5, speed: -1.3 * c.diff, mat: 'stripeVCyan' });
  sign(L, 'ROLLING PINS', 0, Y + 4.2, c.z - 0.3, 0, 5);
  const lanes = [-3.6, 3.6];
  for (const f of [0.12, 0.5, 0.92]) node(c, 0, Y, c.z + 0.5 + len * f, 0.2, { lanes, group: g, wait: false });
  c.z += len + 1.1;
}

export function turnstiles(c, R = 7) {
  const L = c.L, Y = c.y;
  const z1 = c.z + R + 0.4;
  turnstile(L, { x: 0, y: Y, z: z1, R, speed: 0.55 * c.diff, mat: top(c), side: c.side });
  const islandZ = z1 + R + 0.4;
  platform(L, { x: 0, y: Y, z: islandZ + 2, w: 7, d: 4, top: top(c), side: c.side, under: true, underMat: c.under });
  const z2 = islandZ + 4 + R + 0.4;
  turnstile(L, { x: 0, y: Y, z: z2, R, speed: -0.6 * c.diff, mat: top(c), side: c.side });
  node(c, 0, Y, z1, 0.6); node(c, 0, Y, islandZ + 2, 1.5); node(c, 0, Y, z2, 0.6);
  cp(c, islandZ + 0.5, Y, 1.5, islandZ + 2);
  c.z = z2 + R + 0.4;
}

export function logRollers(c, n = 5) {
  const L = c.L, Y = c.y;
  for (let i = 0; i < n; i++) {
    const z = c.z + 2.9 + i * 5.1;
    logRoller(L, { x: 0, y: Y - 1.1, z, len: 13, r: 1.1, speed: (i % 2 ? 1.6 : -1.6) * c.diff });
    node(c, 0, Y, z, 4);
  }
  c.z += 2.9 + (n - 1) * 5.1 + 2.2;
}

export function tiltPlates(c, n = 4) {
  const L = c.L, Y = c.y;
  for (let i = 0; i < n; i++) {
    const x = i % 2 ? 4 : -4, z = c.z + 4.5 + i * 7;
    tiltPlate(L, { x, y: Y, z, w: 6.4, d: 7 }, c.ents);
    node(c, x, Y, z, 1.6);
  }
  c.z += 9 + 7 * (n - 1);
}

export function clouds(c, rows = 7, cols = 4) {
  const L = c.L, Y = c.y;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) crumbleTile(L, { x: (k - (cols - 1) / 2) * 3.7, y: Y, z: c.z + 2 + r * 3.6, w: 3.3, d: 3.2, delay: 1.0, respawn: 2.6 });
  for (let r = 1; r < rows; r += 2) node(c, 0, Y, c.z + 2 + r * 3.6, 5);
  c.z += rows * 3.6 + 0.6;
}

export function elevators(c, rise = 2.4) {
  const L = c.L, Y = c.y;
  const g = 'el' + (gid++);
  for (const [x, ph] of [[-6, 0], [0, 2.1], [6, 4.2]]) {
    movingPlatform(L, { x, y: Y + 1.0, z: c.z + 3.5, w: 4.4, d: 4, axis: 'y', amp: 1.2, speed: 1.2 * c.diff, phase: ph, top: 'tilePurple', side: 'stripePW' });
    movingPlatform(L, { x, y: Y + rise, z: c.z + 9.5, w: 4.4, d: 4, axis: 'y', amp: 1.2, speed: 1.2 * c.diff, phase: ph + 1.5, top: 'tilePurple', side: 'stripePW' });
  }
  node(c, 0, Y + 1, c.z + 3.5, 0.5, { lanes: [-6, 0, 6], group: g }); node(c, 0, Y + rise, c.z + 9.5, 0.5, { lanes: [-6, 0, 6], group: g });
  c.z += 12.5; c.y += rise;
}

export function mushrooms(c) {
  const L = c.L, Y = c.y;
  const z = c.z;
  mushroom(L, { x: 0, y: Y + 0.5, z: z + 4, r: 2.8, cap: 'red' });
  mushroom(L, { x: -3.3, y: Y + 1.3, z: z + 9.6, r: 2.6, cap: 'purple' });
  mushroom(L, { x: 3.3, y: Y + 2.1, z: z + 14.8, r: 2.6, cap: 'orange' });
  mushroom(L, { x: 0, y: Y + 2.9, z: z + 20, r: 2.8, cap: 'pink' });
  node(c, 0, Y + 0.5, z + 4, 1.2); node(c, -3.3, Y + 1.3, z + 9.6, 1); node(c, 3.3, Y + 2.1, z + 14.8, 1); node(c, 0, Y + 2.9, z + 20, 1.2);
  c.z += 24; c.y += 4;
}

// ---- elevation changes ----
export function conveyorClimb(c, len = 28, rise = 6, balls = true, w = 14, mats = undefined) {
  const L = c.L, Y = c.y;
  const conv = new THREE.Vector3(0, -rise / len, -1).normalize().multiplyScalar(1.5);
  ramp(L, { x: 0, y0: Y, y1: Y + rise, z0: c.z, z1: c.z + len, w, top: 'conveyor', side: 'stripeBW', conveyor: conv });
  const sl = -Math.atan2(rise, len);
  for (const sx of [-1, 1]) {
    L.b.box(0.7, 2.2, len + 1, 'foamPurple', [sx * (w / 2 + 0.35), Y + rise / 2 + 1.0, c.z + len / 2], [sl, 0, 0], 0.3, { uvScale: 0.5 });
    L.world.box({ size: [0.7, 2.2, len + 1], pos: [sx * (w / 2 + 0.35), Y + rise / 2 + 1.0, c.z + len / 2], rot: [sl, 0, 0] });
  }
  if (balls) ballSpawner(L, { from: V(0, Y + rise + 2.5, c.z + len + 1), dir: V(0, 0, -1), count: 6, interval: 2.1 / c.diff, radius: 1.25, speed: 4, spread: w - 5, mats });
  node(c, 0, Y + rise / 2, c.z + len / 2, w / 2 - 2.5); node(c, 0, Y + rise, c.z + len - 1, w / 2 - 2.5);
  c.z += len; c.y += rise;
}

export function chute(c, len = 30, drop = 7, w = 12) {
  const L = c.L, Y = c.y;
  ramp(L, { x: 0, y0: Y, y1: Y - drop, z0: c.z, z1: c.z + len, w, top: 'tileBlue', side: 'stripeCW', slippery: true });
  const sl = Math.atan2(drop, len);
  for (const sx of [-1, 1]) {
    L.b.box(0.7, 1.6, len + 1, 'foamBlue', [sx * (w / 2 + 0.35), Y - drop / 2 + 0.7, c.z + len / 2], [sl, 0, 0], 0.3, { uvScale: 0.5 });
    L.world.box({ size: [0.7, 1.6, len + 1], pos: [sx * (w / 2 + 0.35), Y - drop / 2 + 0.7, c.z + len / 2], rot: [sl, 0, 0] });
  }
  const pts = [[-2.5, 0.3], [2.5, 0.3], [0, 0.55], [-3.5, 0.75], [3.5, 0.75]];
  for (const [x, f] of pts) bumper(L, x, Y - drop * f, c.z + len * f, 0.75);
  sign(L, 'WHEEE!', 0, Y + 3.6, c.z - 0.3, 0, 4);
  node(c, 0, Y - drop * 0.15, c.z + len * 0.15, 3); node(c, 0, Y - drop * 0.65, c.z + len * 0.65, 3); node(c, 0, Y - drop, c.z + len - 0.5, 3.5);
  c.z += len; c.y -= drop;
}

export function bounceUp(c, rise = 3.5) {
  const L = c.L, Y = c.y;
  const g = 'bu' + (gid++);
  platform(L, { x: 0, y: Y, z: c.z + 5, w: 18, d: 10, top: top(c), side: c.side, underMat: c.under });
  cp(c, c.z + 0.3, Y, 5, c.z + 3);
  for (const px of [-5, 0, 5]) bouncePad(L, { x: px, y: Y, z: c.z + 8.2, r: 1.35, power: 17.2, push: V(0, 0, 8.5) });
  sign(L, 'BOING!', 0, Y + 3.5, c.z + 0.3, 0, 4);
  node(c, 0, Y, c.z + 4, 5); node(c, 0, Y, c.z + 8.2, 0.3, { lanes: [-5, 0, 5], group: g, wait: false });
  c.z += 17; c.y += rise;
  node(c, 0, c.y, c.z + 2, 0.5, { lanes: [-5, 0, 5], group: g, wait: false });
}

// ---- local helpers (mushroom & windmill duplicated from Bubble Bounce style) ----
function mushroom(L, { x, y, z, r = 2.6, cap = 'red' }) {
  const b = L.b;
  const stemH = y + 12;
  b.cyl(r * 0.3, r * 0.4, stemH, 'cream', [x, y - stemH / 2 - 0.4, z], null, 20);
  b.torus(r * 0.34, 0.1, 'white', [x, y - 1.4, z], [Math.PI / 2, 0, 0], 20, 6);
  b.cyl(r * 0.9, r * 0.82, 0.35, 'cream', [x, y - 0.75, z], null, 36);
  const capG = L.dyn((d) => {
    d.sphere(r, cap, [0, -0.3, 0], [1, 0.36, 1], 36);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.3; const rr = r * (i % 2 ? 0.55 : 0.82); d.sphere(r * 0.13, 'white', [Math.cos(a) * rr, -0.3 + Math.sqrt(Math.max(0, 1 - (rr / r) ** 2)) * r * 0.36 - 0.02, Math.sin(a) * rr], [1, 0.4, 1], 10); }
  });
  capG.position.set(x, y, z);
  const col = L.world.cyl({ radius: r * 0.96, height: 0.7, pos: [x, y - 0.35, z] });
  let sq = 0;
  col.onContact = (e, n) => { if (n.y > 0.5 && e.vel.y < -3) sq = 1; };
  L.addUpdater((dt) => { sq = Math.max(0, sq - dt * 3); const k = Math.sin(sq * Math.PI) * 0.18; capG.scale.set(1 + k * 0.4, 1 - k, 1 + k * 0.4); });
}

function windmill(L, { x, y, z, len = 7, speed = 1 }) {
  const b = L.b;
  for (const s of [-1, 1]) b.box(0.9, len + 2.5, 0.9, 'stripeCW', [x + s * 6.2, y + (len + 2.5) / 2, z + 1.3], null, 0.25);
  b.box(13.4, 0.9, 0.9, 'purple', [x, y + len + 2.5, z + 1.3], null, 0.25);
  b.cyl(0.55, 0.55, 1.6, 'chrome', [x, y + len, z + 0.9], [Math.PI / 2, 0, 0], 16);
  const rotor = L.dyn((d) => {
    d.cyl(0.9, 0.9, 0.7, 'yellow', [0, 0, 0], [Math.PI / 2, 0, 0], 24);
    d.sphere(0.6, 'pink', [0, 0, -0.45], 1, 16);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a);
      d.box(1.3, len - 0.8, 0.5, i % 2 ? 'foamPink' : 'foamBlue', [cx * (len / 2 + 0.2), cy * (len / 2 + 0.2), 0], [0, 0, a - Math.PI / 2], 0.22, { uvScale: 0.6 });
      d.sphere(0.5, 'white', [cx * (len - 0.2), cy * (len - 0.2), 0], 1, 14);
    }
  });
  rotor.position.set(x, y + len, z);
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2;
    L.world.box({ size: [1.3, len - 0.8, 0.8], object: rotor, offset: V(Math.cos(a) * (len / 2 + 0.2), Math.sin(a) * (len / 2 + 0.2), 0), offsetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, a - Math.PI / 2)), knock: 12, knockUp: 0.5, hazard: true, userData: { tall: true } });
  }
  L.addUpdater((dt, t) => { rotor.rotation.z = t * speed; });
}

// ---- crown summit (finals) ----
export function crownSummit(c, ctx, d = 26) {
  const L = c.L, SY = c.y;
  platform(L, { x: 0, y: SY, z: c.z + d / 2, w: 22, d, top: 'tileYellow', side: c.side, underMat: c.under, bulbMat: 'bulb' });
  cp(c, c.z + 0.3, SY, 6, c.z + 3);
  const PZ = c.z + d / 2 + 3;
  [[2.8, 0.6], [1.9, 1.2], [1.05, 1.8]].forEach(([r, h], i) => {
    L.b.cyl(r, r + 0.1, 0.6, i % 2 ? 'gold' : 'purple', [0, SY + h - 0.3, PZ], null, 40);
    L.b.torus(r, 0.07, 'white', [0, SY + h, PZ], [Math.PI / 2, 0, 0], 40, 6);
    L.world.cyl({ radius: r, height: 0.6, pos: [0, SY + h - 0.3, PZ] });
  });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; L.b.sphere(0.12, 'bulb', [Math.cos(a) * 2.8, SY + 0.3, PZ + Math.sin(a) * 2.8], 1, 8); }
  const guard = L.dyn((g) => {
    g.torus(3.1, 0.25, 'chrome', [0, 0.25, 0], [Math.PI / 2, 0, 0], 48, 8);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; g.bar([Math.cos(a) * 3.2, 0.55, Math.sin(a) * 3.2], [Math.cos(a) * 8, 0.55, Math.sin(a) * 8], 0.3, 'foamPink'); g.sphere(0.4, 'yellow', [Math.cos(a) * 8, 0.55, Math.sin(a) * 8], 1, 14); }
  });
  guard.position.set(0, SY, PZ);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    L.world.box({ size: [4.8, 0.62, 0.62], object: guard, offset: V(Math.cos(a) * 5.6, 0.55, Math.sin(a) * 5.6), offsetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)), knock: 11, knockUp: 0.45, hazard: true });
  }
  L.addUpdater((dt, t) => { guard.rotation.y = -t * 1.0 * c.diff; });
  // crown
  const b = new Builder();
  const R = 0.62;
  b.cyl(R, R * 0.92, 0.42, 'gold', [0, 0, 0], null, 40);
  b.torus(R * 0.98, 0.06, 'gold', [0, -0.2, 0], [Math.PI / 2, 0, 0], 40, 8);
  b.torus(R, 0.05, 'gold', [0, 0.2, 0], [Math.PI / 2, 0, 0], 40, 8);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    b.cone(0.13, 0.5, 'gold', [Math.cos(a) * R * 0.95, 0.45, Math.sin(a) * R * 0.95], null, 12);
    b.sphere(0.08, 'bulb', [Math.cos(a) * R * 0.95, 0.73, Math.sin(a) * R * 0.95], 1, 10);
    b.sphere(0.09, i % 2 ? 'glowRed' : 'bulbCyan', [Math.cos(a + 0.4) * (R + 0.04), 0, Math.sin(a + 0.4) * (R + 0.04)], [1, 1.2, 0.6], 10);
  }
  b.sphere(0.2, 'glowRed', [0, 0.35, 0], 1, 14);
  const crown = b.build('crown');
  const holder = new THREE.Group(); holder.add(crown);
  holder.position.set(0, SY + 4.0, PZ);
  L.root.add(holder);
  const glow = new THREE.PointLight('#ffd23f', 30, 12, 2); glow.position.set(0, SY + 4.6, PZ); L.root.add(glow);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.6, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0a0', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  beam.position.set(0, SY + 18, PZ); L.root.add(beam);
  const trig = L.world.sphere({ radius: 0.95, object: holder, solid: false });
  trig.onContact = (e) => { if (ctx && ctx.show && ctx.show.phase === 'play') ctx.show.onWin(e); };
  L.addUpdater((dt, t) => { holder.position.y = SY + 4.0 + Math.sin(t * 2) * 0.15; crown.rotation.y = t * 1.2; beam.material.opacity = 0.12 + Math.sin(t * 3) * 0.04; });
  lampPost(L, -10, SY, c.z + 2); lampPost(L, 10, SY, c.z + 2); lampPost(L, -10, SY, c.z + d - 2); lampPost(L, 10, SY, c.z + d - 2);
  bunting(L, V(-10, SY + 4.6, c.z + d - 2), V(10, SY + 4.6, c.z + d - 2), 16, 1.2);
  L.finishPos = V(0, SY, PZ);
  node(c, 0, SY, c.z + 4, 5); node(c, 0, SY, PZ - 5, 3); node(c, 0, SY + 1.8, PZ, 0.3, { jump: true });
  c.z += d;
}

// Finish wiring: path, checkpoints, intro camera, center
export function finalize(c, { introSide = 24 } = {}) {
  const L = c.L;
  let cum = 0;
  c.nodes.forEach((n, i) => { if (i > 0) cum += n.p.distanceTo(c.nodes[i - 1].p); n.cum = cum; });
  L.path = c.nodes;
  L.checkpoints = c.cps.sort((a, b) => a.z - b.z);
  const endZ = c.z, endY = c.y;
  const mids = [0.82, 0.55, 0.28].map((f) => c.nodes[Math.floor((c.nodes.length - 1) * f)].p);
  L.introPath = [V(introSide + 4, endY + 22, endZ + 10), V(introSide, mids[0].y + 15, mids[0].z), V(-introSide, mids[1].y + 13, mids[1].z), V(-introSide * 0.8, mids[2].y + 10, mids[2].z), V(-8, 8, 6), V(0, 5.8, -9)];
  L.introLook = [V(0, endY + 4, endZ - 15), V(0, mids[0].y + 2, mids[0].z + 10), V(0, mids[1].y + 1, mids[1].z + 10), V(0, mids[2].y, mids[2].z + 10), V(0, 1, 15), V(0, 1.6, 8)];
  L.center = V(0, 0, endZ / 2);
  L.radius = Math.max(120, endZ * 0.7);
  L.pathLength = cum;
}
