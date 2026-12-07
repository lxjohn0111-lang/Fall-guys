// Trapdoor Tumble - survival: the whole floor is trapdoors, opening in ever faster patterns; jellies bump you around
import { V, lampPost } from './kit.js';
import { trapdoor, hopper } from './kit3.js';

const N = 6, S = 3.4, HALF = N * S / 2;
const lerp = (a, b, k) => a + (b - a) * k;

export default {
  id: 'trapdoortumble', name: 'Trapdoor Tumble', type: 'survival', theme: 'toybox', music: 'survival', timeLimit: 80,
  desc: 'The whole floor is trapdoors! Shaking doors are about to drop - stay on solid ground.',
  tip: 'Shaking doors open next - move to a still one!',
  build(L) {
    const doors = [];
    for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) {
      const d = trapdoor(L, { x: (k - (N - 1) / 2) * S, y: 0, z: (r - (N - 1) / 2) * S, s: S, hinge: k < N / 2 ? -1 : 1, top: (r + k) % 2 ? 'tilePink' : 'tileYellow', side: 'stripePW' });
      d.r = r; d.k = k;
      doors.push(d);
    }
    const b = L.b;
    for (const s of [-1, 1]) {
      b.box(N * S + 1.2, 0.8, 0.6, 'stripePY', [0, -0.75, s * (HALF + 0.3)], null, 0.2, { uvScale: 0.4 });
      b.box(0.6, 0.8, N * S + 1.2, 'stripePY', [s * (HALF + 0.3), -0.75, 0], null, 0.2, { uvScale: 0.4 });
    }
    // giant toy blocks around the arena (decoration)
    const blocks = [['foamPink', -15, -13], ['foamBlue', 15, -14], ['foamYellow', -14, 15], ['foamPurple', 16, 13]];
    for (const [m, x, z] of blocks) { b.box(4, 4, 4, m, [x, -3.5, z], [0, 0.4, 0], 0.5, { uvScale: 0.5 }); b.box(3, 3, 3, 'foamOrange', [x * 1.15, -0.4, z * 0.9], [0, -0.3, 0], 0.4, { uvScale: 0.5 }); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; lampPost(L, Math.cos(a) * 15.5, -1, Math.sin(a) * 15.5, i % 2 ? 'bulbPink' : 'bulb'); }
    const xs = [-8.5, -5.1, -1.7, 1.7, 5.1, 8.5];
    hopper(L, { y: 0, z: -S * 1.5, xs, hopT: 1.05, phase: 0, mat: 'lime', knock: 6, knockUp: 0.55 });
    hopper(L, { y: 0, z: S * 1.5, xs, hopT: 1.15, phase: 2.5, mat: 'cyan', knock: 6, knockUp: 0.55 });

    // pattern director
    const pickPattern = (lvl) => {
      const sel = new Set();
      const frac = Math.min(0.5, 0.24 + lvl * 0.035);
      const kind = Math.floor(Math.random() * 5);
      if (kind === 0) doors.forEach((d, i) => { if (Math.random() < frac) sel.add(i); });
      else if (kind === 1) { const par = Math.random() < 0.5 ? 0 : 1; doors.forEach((d, i) => { if ((d.r + d.k) % 2 === par && Math.random() < Math.min(0.95, frac * 1.8)) sel.add(i); }); }
      else if (kind === 2) { const byRow = Math.random() < 0.5, off = Math.floor(Math.random() * 2); doors.forEach((d, i) => { if (((byRow ? d.r : d.k) + off) % 2 === 0 && Math.random() < Math.min(0.95, frac * 1.8)) sel.add(i); }); }
      else if (kind === 3) { const outer = Math.random() < 0.6; doors.forEach((d, i) => { const ring = d.r === 0 || d.k === 0 || d.r === N - 1 || d.k === N - 1; if (ring === outer && Math.random() < Math.min(0.95, frac * 1.7)) sel.add(i); }); }
      else { const qa = Math.floor(Math.random() * 4), qb = (qa + 1 + Math.floor(Math.random() * 3)) % 4; doors.forEach((d, i) => { const q = (d.r < N / 2 ? 0 : 2) + (d.k < N / 2 ? 0 : 1); if ((q === qa || (lvl > 4 && q === qb)) && Math.random() < 0.85) sel.add(i); }); }
      const ids = [...sel];
      while (ids.length > doors.length * 0.6) ids.splice(Math.floor(Math.random() * ids.length), 1);
      if (ids.length < 4) for (let k = 0; k < 6; k++) ids.push(Math.floor(Math.random() * doors.length));
      return new Set(ids);
    };
    let lvl = 0, st = 'wait', tm = 3, sel = new Set();
    L.addUpdater((dt) => {
      if (!L.started) return;
      tm -= dt;
      if (tm > 0) return;
      if (st === 'wait') { sel = pickPattern(lvl); st = 'warn'; tm = Math.max(0.95, 1.9 - lvl * 0.07); doors.forEach((d, i) => { d.warn = sel.has(i); }); }
      else if (st === 'warn') { st = 'open'; tm = 1.9; doors.forEach((d, i) => { d.warn = false; d.target = sel.has(i) ? 1 : 0; }); }
      else { st = 'wait'; tm = Math.max(0.55, 1.6 - lvl * 0.08); lvl++; doors.forEach((d) => { d.target = 0; }); }
    });

    const doorAt = (x, z) => {
      const k = Math.floor((x + HALF) / S), r = Math.floor((z + HALF) / S);
      return k < 0 || k >= N || r < 0 || r >= N ? null : doors[r * N + k];
    };
    const bad = (d) => !d || d.warn || d.target > 0 || d.amt > 0.05;
    const center = V(0, 0, 0);
    L.botThink = (bot, dt, world) => {
      const e = bot.e;
      const here = doorAt(e.pos.x, e.pos.z);
      if (here && bad(here)) {
        bot.alarm = (bot.alarm || 0) + dt;
        if (bot.alarm > lerp(0.75, 0.12, bot.skill)) {
          if (!bot.goalDoor || bad(bot.goalDoor)) {
            let best = null, bd = 1e9;
            for (const d of doors) { if (bad(d)) continue; const dd = (d.x - e.pos.x) ** 2 + (d.z - e.pos.z) ** 2 + Math.random() * 3; if (dd < bd) { bd = dd; best = d; } }
            bot.goalDoor = best;
          }
          if (bot.goalDoor) {
            const dx = bot.goalDoor.x - e.pos.x, dz = bot.goalDoor.z - e.pos.z, l = Math.hypot(dx, dz) || 1;
            e.input.x = dx / l; e.input.z = dz / l;
          }
        }
      } else if (here && st !== 'wait') {
        // a pattern is live: hold still near the middle of a solid door instead of wandering across warned ones
        bot.alarm = 0; bot.goalDoor = null;
        const dx = here.x - e.pos.x, dz = here.z - e.pos.z, l = Math.hypot(dx, dz);
        if (l > 0.5) { e.input.x = dx / l * 0.6; e.input.z = dz / l * 0.6; } else { e.input.x = 0; e.input.z = 0; }
        bot.wanderT = 0;
      } else {
        bot.alarm = 0; bot.goalDoor = null;
        bot.wanderIn(center, HALF - 1.4, dt, (p) => !bad(doorAt(p.x, p.z)));
      }
      bot.edgeAvoid(world, 1.2);
      bot.hazardReact(world);
    };
    L.spawns = [];
    for (let i = 0; i < 42; i++) L.spawns.push({ pos: V(((i % 7) - 3) * 2.6, 0.6, (Math.floor(i / 7) - 2.5) * 2.9), yaw: 0 });
    L.center = V(0, 0, 0); L.radius = 60; L.killY = -6;
    L.introPath = [V(0, 30, -40), V(30, 20, -10), V(20, 14, 25), V(-10, 10, 25), V(0, 9, -22)];
    L.introLook = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 1, 0), V(0, 1, 0)];
    L.finalize();
  },
};
