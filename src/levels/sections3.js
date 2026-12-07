// Course sections built from kit3 (new obstacles). Same contract as sections.js: start at c.z / c.y,
// add bot path nodes + checkpoints, advance c.z / c.y. "Gap" sections must be followed by a floor section.
import { V, platform, wall, sign, bumper } from './kit.js';
import { top, node, cp } from './sections.js';
import {
  flipTile, trapdoor, jumpRope, tetherBall, ram, flipper, revolvingDoor, crusher, cannon, hopper,
  pistonColumn, seesaw, swingPlat, bubbleRide, belt, animateBelts, colorGrid, signalCube, SAFE_COLORS,
} from './kit3.js';

let gid = 0;
const plat = (c, z, d, w, extra = {}) => platform(c.L, { x: 0, y: c.y, z, w, d, top: top(c), side: c.side, underMat: c.under, bulbMat: c.bulb, ...extra });
const signStyle = (c) => c.signStyle || {};

// ---------- floors ----------

// Flip floor: three columns of tiles over the goo; each tile flips on its own beat (never two in a row at once)
export function flipFloor(c, rows = 4) {
  const L = c.L, P = 4.2 / Math.sqrt(c.diff);
  const xs = [-3.6, 0, 3.6];
  for (let r = 0; r < rows; r++) {
    const z = c.z + 1.9 + r * 3.6;
    xs.forEach((x, k) => flipTile(L, { x, y: c.y, z, period: P, phase: ((k + r * 1.4) % 3) / 3 * P, top: top(c), bottom: top(c), side: c.side }));
    node(c, 0, c.y, z, 3.4);
  }
  sign(L, 'FLIP TILES', 0, c.y + 3.6, c.z - 0.3, 0, 4.6, signStyle(c));
  c.z += 0.2 + rows * 3.6;
}

// Trapdoor hall: in every row two of the four doors drop open each beat (a different two every time)
export function trapdoorHall(c, rows = 5) {
  const L = c.L, s = 3.4, cols = 4;
  const doors = [];
  for (let r = 0; r < rows; r++) {
    const z = c.z + 1.8 + r * s;
    for (let k = 0; k < cols; k++) doors.push({ r, d: trapdoor(L, { x: (k - (cols - 1) / 2) * s, y: c.y, z, s, hinge: k < 2 ? -1 : 1, top: top(c), side: c.side }) });
    node(c, 0, c.y, z, 4.5);
  }
  // frame rails sit below the floor line: decoration only, never a safe ledge
  for (const sx of [-1, 1]) L.b.box(0.5, 0.6, rows * s + 0.4, c.side, [sx * (cols * s / 2 + 0.25), c.y - 0.75, c.z + rows * s / 2 + 0.2], null, 0.15, { uvScale: 0.4 });
  const P = 3.4 / Math.sqrt(c.diff);
  let last = -1;
  L.addUpdater((dt, t) => {
    const n = Math.floor(t / P), p = (t % P) / P;
    if (n !== last) {
      last = n;
      for (let r = 0; r < rows; r++) {
        const row = doors.filter((o) => o.r === r);
        const a = Math.floor(Math.random() * 4);
        let b2 = Math.floor(Math.random() * 3); if (b2 >= a) b2++;
        row.forEach((o, k) => { o.pick = k === a || k === b2; });
      }
    }
    const active = L.started;
    for (const o of doors) {
      o.d.warn = active && o.pick && p > 0.15 && p < 0.45;
      o.d.target = active && o.pick && p >= 0.45 && p < 0.82 ? 1 : 0;
    }
  });
  sign(L, 'TRAPDOORS', 0, c.y + 3.6, c.z - 0.3, 0, 4.6, signStyle(c));
  c.z += 0.2 + rows * s;
}

// Paint Panic: rows of colour tiles; the cube shows a colour, then every other colour drops into the goo
export function paintPanic(c, rows = 4) {
  const L = c.L, s = 3.6, cols = 4, y0 = c.y; // y0: the course keeps climbing after this section is built
  const z0 = c.z + 0.2, cz = z0 + rows * s / 2;
  const grid = colorGrid(L, { cz, y: c.y, cols, rows, s, side: c.side });
  const sig = signalCube(L, { x: 0, y: c.y + 6.2, z: z0 + rows * s + 1.5, size: 2.6 });
  sign(L, 'STAND ON THE COLOUR!', 0, c.y + 3.6, c.z - 0.3, 0, 6.5, signStyle(c));
  const P = 6.6 / Math.sqrt(c.diff);
  let safe = 0, lastN = -1;
  const shuffleRows = () => {
    for (let r = 0; r < rows; r++) {
      const perm = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      grid.tiles.filter((tl) => tl.r === r).forEach((tl, k) => grid.setColor(tl, perm[k]));
    }
  };
  shuffleRows();
  const safeX = (r) => { const tl = grid.tiles.find((q) => q.r === r && q.color === safe); return tl ? tl.x : 0; };
  // bots only step onto a new row early in the cycle; otherwise they hold on the safe tile of the row they're on
  let curP = 0;
  const rowOf = (z) => Math.floor((z - z0) / s);
  const holdAt = (e) => { const r = Math.min(rows - 1, rowOf(e.pos.z)); return r < 0 ? [e.pos.x, z0 - 1.1] : [safeX(r), z0 + (r + 0.5) * s]; };
  const gate = () => !L.started || curP < 0.5;
  for (let r = 0; r < rows; r++) node(c, 0, c.y, z0 + (r + 0.5) * s, 0.5, { xFn: () => safeX(r), gate, holdAt });
  L.addUpdater((dt, t) => {
    const n = Math.floor(t / P), p = (t % P) / P;
    curP = p;
    if (n !== lastN) { lastN = n; shuffleRows(); safe = Math.floor(Math.random() * 4); }
    const showing = p >= 0.25 && p < 0.85;
    sig.set(showing ? SAFE_COLORS[safe].hex : '#ffffff', showing ? 1 : 0.2);
    for (const tl of grid.tiles) {
      const wrong = tl.color !== safe;
      let y = y0, jx = 0;
      if (wrong && L.started) {
        if (p >= 0.47 && p < 0.62) jx = Math.sin(t * 40 + tl.k) * 0.06;
        else if (p >= 0.62 && p < 0.85) y = y0 - Math.min(3, (p - 0.62) * P * 6);
        else if (p >= 0.85) y = y0 - 3 * (1 - (p - 0.85) / 0.15);
      }
      tl.holder.position.set(tl.x, y, tl.z);
      tl.vis.position.x = jx;
      tl.col.enabled = y > y0 - 0.3;
    }
  });
  c.z = z0 + rows * s + 0.2;
}

// Belts: a checkerboard of forward and backward treadmills; zig-zag onto the ones heading your way
export function treadmillRun(c, segs = 4) {
  const L = c.L, lw = 4.6, sd = 6.5, xs = [-4.7, 0, 4.7];
  if (!L._belts) { L._belts = true; animateBelts(L, 3.2); }
  for (let k = 0; k < segs; k++) {
    const z = c.z + sd / 2 + k * sd;
    const fwd = [];
    xs.forEach((x, j) => {
      const f = (j + k) % 2 === 0;
      belt(L, { x, y: c.y, z, w: lw, d: sd - 0.05, dir: f ? V(0, 0, 1) : V(0, 0, -1), speed: (f ? 2.4 : 3.8) * c.diff });
      if (f) fwd.push(x);
    });
    node(c, 0, c.y, z, 0.6, { lanes: fwd, group: 'tm' + (gid++), nearest: true });
  }
  for (const sx of [-1, 1]) wall(L, { x: sx * 7.3, y: c.y, z: c.z + segs * sd / 2, d: segs * sd, h: 1.0, mat: 'foamYellow' });
  cp(c, c.z + 0.3, c.y, 4, c.z + 1.5);
  sign(L, 'TREADMILLS', 0, c.y + 3.8, c.z - 0.3, 0, 4.8, signStyle(c));
  c.z += segs * sd;
}

// Side belts: strips that drag you toward the edges, alternating left and right; no railings
export function beltBridge(c, rows = 6, w = 12) {
  const L = c.L, d = 3.0;
  if (!L._belts) { L._belts = true; animateBelts(L, 3.2); }
  for (let i = 0; i < rows; i++) {
    const z = c.z + d / 2 + i * d;
    // rows push the same way in pairs, so the drift adds up before it reverses
    const dir = Math.floor(i / 2) % 2 ? 1 : -1;
    belt(L, { x: 0, y: c.y, z, w, d: d - 0.04, dir: V(dir, 0, 0), speed: 4.2 * c.diff, side: c.side });
    if (i % 2) node(c, -dir * 1.2, c.y, z, 1.2);
  }
  cp(c, c.z + 0.3, c.y, 3, c.z + 1.5);
  sign(L, 'SIDE BELTS', 0, c.y + 3.6, c.z - 0.3, 0, 4.6, signStyle(c));
  c.z += rows * d;
}

// ---------- hazards on solid floor ----------

export function jumpRopes(c, n = 3, w = 14) {
  const L = c.L, len = n * 7 + 3;
  plat(c, c.z + len / 2, len, w);
  cp(c, c.z + 0.3, c.y, 4);
  for (let i = 0; i < n; i++) {
    const z = c.z + 4 + i * 7;
    jumpRope(L, { y: c.y, z, w: w - 0.6, speed: (2.35 + i * 0.3) * c.diff, phase: i * 1.3, mat: i % 2 ? 'foamBlue' : 'foamPink' });
    node(c, 0, c.y, z - 2, 4); node(c, 0, c.y, z + 2, 4);
  }
  sign(L, 'JUMP ROPE', -w / 2 - 0.2, c.y + 2.6, c.z + len / 2, Math.PI / 2, 4.6, signStyle(c));
  node(c, 0, c.y, c.z + len - 1.5, 4);
  c.z += len;
}

export function cannonAlley(c, len = 28, w = 16) {
  const L = c.L;
  plat(c, c.z + len / 2, len, w);
  cp(c, c.z + 0.3, c.y, 5);
  const n = Math.floor((len - 4) / 6);
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, z = c.z + 4 + i * 6;
    const x = side * (w / 2 + 1.7);
    L.b.box(3.4, 1.2, 3.4, c.side, [x, c.y - 0.6, z], null, 0.2, { uvScale: 0.4 });
    L.world.box({ size: [3.4, 1.2, 3.4], pos: [x, c.y - 0.6, z] });
    cannon(L, { x, y: c.y, z, dir: -side, period: 2.9 / c.diff, phase: i * 0.8, range: w + 4, mat: i % 2 ? 'dotsPink' : 'dotsCyan', ballMat: i % 2 ? 'dotsYellow' : 'dotsPink' });
  }
  sign(L, 'CANNON ALLEY', 0, c.y + 4.2, c.z - 0.3, 0, 5, signStyle(c));
  node(c, 0, c.y, c.z + 2, 5); node(c, 0, c.y, c.z + len / 2, 5); node(c, 0, c.y, c.z + len - 1.5, 5);
  c.z += len;
}

export function doorHall(c, w = 16) {
  const L = c.L, len = 24, H = 2.8;
  plat(c, c.z + len / 2, len, w);
  cp(c, c.z + 0.3, c.y, 5);
  const wallSeg = (x0, x1, z) => wall(L, { x: (x0 + x1) / 2, y: c.y, z, w: x1 - x0, d: 0.6, h: H, mat: 'foamPurple' });
  // row 1: two doors turning opposite ways
  const z1 = c.z + 7, R1 = 3.6;
  revolvingDoor(L, { x: -4, y: c.y, z: z1, R: R1, H, speed: 0.95 * c.diff, mat: 'foamBlue' });
  revolvingDoor(L, { x: 4, y: c.y, z: z1, R: R1, H, speed: -0.95 * c.diff, phase: 0.6, mat: 'foamPink' });
  wallSeg(-0.4, 0.4, z1); wallSeg(-w / 2, -7.6, z1); wallSeg(7.6, w / 2, z1);
  // row 2: one big door in the middle
  const z2 = c.z + 17, R2 = 4.4;
  revolvingDoor(L, { x: 0, y: c.y, z: z2, R: R2, H, speed: 0.8 * c.diff, mat: 'foamYellow', cap: 'pink' });
  wallSeg(-w / 2, -R2, z2); wallSeg(R2, w / 2, z2);
  const g1 = 'rd' + (gid++), g2 = 'rd' + (gid++);
  node(c, 0, c.y, z1 - 4, 4);
  node(c, 0, c.y, z1, 0.4, { lanes: [-4 - R1 / 2, 4 + R1 / 2], group: g1, nearest: true });
  node(c, 0, c.y, z1 + 3.5, 4);
  node(c, 0, c.y, z2, 0.4, { lanes: [-R2 / 2], group: g2 });
  node(c, 0, c.y, z2 + 4.5, 4);
  sign(L, 'REVOLVING DOORS', 0, c.y + 4.4, c.z - 0.3, 0, 5.5, signStyle(c));
  c.z += len;
}

export function crusherHall(c, rows = 3, w = 14) {
  const L = c.L, len = rows * 7 + 4;
  plat(c, c.z + len / 2, len, w);
  for (const sx of [-1, 1]) wall(L, { x: sx * (w / 2 + 0.3), y: c.y, z: c.z + len / 2, d: len, h: 1.0, mat: 'foamOrange' });
  cp(c, c.z + 0.3, c.y, 4);
  const P = 3.6 / Math.sqrt(c.diff);
  for (let r = 0; r < rows; r++) {
    const z = c.z + 4.5 + r * 7;
    [-4.4, 0, 4.4].forEach((x, k) => crusher(L, { x, y: c.y, z, s: 3.6, period: P, phase: ((k + r) % 3) / 3 * P + r * 0.3, ents: c.ents, mat: k === 1 ? 'foamPink' : 'foamPurple' }));
    node(c, 0, c.y, z - 2.6, 5); node(c, 0, c.y, z + 2.6, 5);
  }
  sign(L, 'CRUSHERS', 0, c.y + 7.4, c.z - 0.3, 0, 4.6, signStyle(c));
  node(c, 0, c.y, c.z + len - 1.5, 4);
  c.z += len;
}

export function ramRow(c, rows = 2, w = 16) {
  const L = c.L, len = rows * 9 + 4;
  plat(c, c.z + len / 2, len, w);
  cp(c, c.z + 0.3, c.y, 5);
  for (let r = 0; r < rows; r++) {
    const z = c.z + 5 + r * 9;
    const xs = [-5.2, 0, 5.2];
    xs.forEach((x, k) => ram(L, { x, y: c.y, z, w: 4.2, speed: 1.55 * c.diff, phase: k * 2.1 + r * 1.2, mat: k % 2 ? 'foamBlue' : 'foamOrange' }));
    node(c, 0, c.y, z - 4.2, 5);
    node(c, 0, c.y, z, 0.8, { lanes: xs, group: 'rm' + (gid++), nearest: true });
  }
  sign(L, 'BATTERING RAMS', -w / 2 - 0.2, c.y + 2.6, c.z + len / 2, Math.PI / 2, 5, signStyle(c));
  node(c, 0, c.y, c.z + len - 1.5, 5);
  c.z += len;
}

export function flipperAlley(c, pairs = 3, w = 14) {
  const L = c.L, len = pairs * 7 + 5;
  plat(c, c.z + len / 2, len, w);
  cp(c, c.z + 0.3, c.y, 4);
  const P = 2.7 / Math.sqrt(c.diff);
  for (let i = 0; i < pairs; i++) {
    const z = c.z + 4 + i * 7;
    flipper(L, { x: -(w / 2 - 0.9), y: c.y, z, side: -1, len: 4.9, period: P, phase: i * 0.7, mat: 'foamPink' });
    flipper(L, { x: w / 2 - 0.9, y: c.y, z, side: 1, len: 4.9, period: P, phase: i * 0.7 + P / 2, mat: 'foamBlue' });
    if (i < pairs - 1) { bumper(L, -2.4, c.y, z + 3.8, 0.7); bumper(L, 2.4, c.y, z + 3.8, 0.7); }
    node(c, 0, c.y, z, 1.6);
  }
  sign(L, 'FLIPPERS!', 0, c.y + 4.0, c.z - 0.3, 0, 4.4, signStyle(c));
  node(c, 0, c.y, c.z + len - 1.5, 4);
  c.z += len;
}

export function hopperField(c, n = 3, w = 16) {
  const L = c.L, len = n * 7 + 4;
  plat(c, c.z + len / 2, len, w);
  cp(c, c.z + 0.3, c.y, 5);
  const mats = ['lime', 'pink', 'cyan', 'orange'];
  for (let i = 0; i < n; i++) {
    const z = c.z + 5 + i * 7;
    hopper(L, { y: c.y, z, xs: [-5.5, -1.8, 1.8, 5.5], hopT: 0.85 / Math.sqrt(c.diff), phase: i * 1.3, mat: mats[i % mats.length] });
    node(c, 0, c.y, z, 5);
  }
  sign(L, 'HOPPERS', -w / 2 - 0.2, c.y + 2.6, c.z + len / 2, Math.PI / 2, 4.4, signStyle(c));
  node(c, 0, c.y, c.z + len - 1.5, 5);
  c.z += len;
}

export function tetherField(c, n = 3, w = 18) {
  const L = c.L, len = n * 7.5 + 4;
  plat(c, c.z + len / 2, len, w);
  cp(c, c.z + 0.3, c.y, 5);
  for (let i = 0; i < n; i++) {
    const x = i % 2 ? 3.6 : -3.6, z = c.z + 5 + i * 7.5;
    tetherBall(L, { x, y: c.y, z, R: 4.4, speed: (i % 2 ? -1.5 : 1.5) * c.diff, phase: i * 1.7, mat: ['dotsYellow', 'dotsCyan', 'dotsPink'][i % 3] });
    node(c, -x * 0.9, c.y, z, 2.5);
  }
  sign(L, 'TETHERBALLS', -w / 2 - 0.2, c.y + 2.6, c.z + len / 2, Math.PI / 2, 5, signStyle(c));
  node(c, 0, c.y, c.z + len - 1.5, 5);
  c.z += len;
}

// ---------- gaps & climbs ----------

// Moving stairs of pumping pistons (two lanes, opposite beat)
export function pistonStairs(c, n = 7, rise = 5) {
  const L = c.L, d = 3.0, step = 3.3;
  const g = 'ps' + (gid++);
  for (let i = 0; i < n; i++) {
    const z = c.z + 1.8 + i * step, y = c.y + (i + 1) * rise / n;
    for (const [x, off] of [[-2.6, 0], [2.6, Math.PI]]) {
      pistonColumn(L, { x, y, z, w: 4.6, d, amp: 0.45, speed: 1.6 * c.diff, phase: -i * 0.9 + off, top: top(c), side: c.side });
    }
    node(c, 0, y, z, 0.6, { lanes: [-2.6, 2.6], group: g, nearest: true });
  }
  sign(L, 'PISTON STAIRS', 0, c.y + 4, c.z - 0.3, 0, 5, signStyle(c));
  c.z += 1.8 + (n - 1) * step + d / 2 + 0.3;
  c.y += rise;
}

export function seesawBridge(c, n = 3) {
  const L = c.L;
  for (let i = 0; i < n; i++) {
    const roll = i % 2 === 1;
    const len = roll ? 8 : 9, w = roll ? 5.2 : 3.8;
    const z = c.z + 0.7 + len / 2;
    seesaw(L, { x: 0, y: c.y, z, len, w, axis: roll ? 'roll' : 'pitch', maxTilt: roll ? 0.24 : 0.28, ents: c.ents, top: top(c), side: c.side });
    node(c, 0, c.y, z - len / 2 + 1.2, 0.6); node(c, 0, c.y, z + len / 2 - 1.0, 0.6);
    c.z = z + len / 2 + 0.6;
  }
  sign(L, 'SEESAWS', -5, c.y + 3, c.z - 6, Math.PI / 2, 4.2, signStyle(c));
  c.z += 0.6;
}

export function swingBridge(c, n = 4) {
  const L = c.L, d = 3.6, step = 5.2;
  for (let i = 0; i < n; i++) {
    const z = c.z + 0.6 + d / 2 + 0.9 + i * step;
    const sp = swingPlat(L, { x: 0, y: c.y, z, H: 7, amp: 0.4, speed: 1.2 * c.diff, phase: i * 1.9, w: 4.2, d, top: top(c), side: c.side });
    node(c, 0, c.y, z, 0.3, { xFn: () => sp.plat.position.x });
  }
  sign(L, 'SWING BRIDGE', -6, c.y + 3, c.z + 3, Math.PI / 2, 4.6, signStyle(c));
  c.z += 0.6 + 0.9 + (n - 1) * step + d + 1.3;
}

// Bubble lift: catch a rising bubble from the low ledge and ride it up to the high one
export function bubbleLift(c, rise = 6) {
  const L = c.L, Y = c.y;
  plat(c, c.z + 3, 6, 15);
  cp(c, c.z + 0.3, Y, 4, c.z + 3);
  const bz = c.z + 8.1, P = 6.2 / Math.sqrt(c.diff);
  const xs = [-4.6, 0, 4.6];
  xs.forEach((x, k) => bubbleRide(L, { x, y0: Y - 2.2, y1: Y + rise, z: bz, period: P, phase: k / 3 * P }));
  node(c, 0, Y, c.z + 5.2, 3);
  node(c, 0, Y, bz, 0.3, { lanes: xs, group: 'bl' + (gid++), nearest: true, holdUntilY: Y + rise - 0.1 });
  const upZ = bz + 1.95;
  platform(L, { x: 0, y: Y + rise, z: upZ + 4, w: 15, d: 8, top: top(c), side: c.side, underMat: c.under, bulbMat: c.bulb });
  sign(L, 'BUBBLE LIFT', 0, Y + rise + 3.4, upZ + 7.8, Math.PI, 4.6, signStyle(c));
  c.y += rise;
  node(c, 0, c.y, upZ + 3, 3);
  cp(c, upZ + 0.3, c.y, 4, upZ + 4);
  c.z = upZ + 8;
}
