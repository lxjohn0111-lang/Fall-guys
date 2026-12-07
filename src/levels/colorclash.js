// Color Clash - survival: a glowing cube calls a colour, every other tile drops; cannons try to knock you off
import { V, lampPost } from './kit.js';
import { colorGrid, signalCube, cannon, SAFE_COLORS } from './kit3.js';
import { G } from '../core/globals.js';

const N = 7, S = 3.2, HALF = N * S / 2;
const lerp = (a, b, k) => a + (b - a) * k;

export default {
  id: 'colorclash', name: 'Color Clash', type: 'survival', theme: 'arcade', music: 'arcade', timeLimit: 85,
  desc: 'The cube calls a colour - get onto it before every other tile drops into the goo!',
  tip: 'Shaking tiles are about to fall - find the cube\'s colour fast!',
  build(L) {
    const grid = colorGrid(L, { cx: 0, cz: 0, y: 0, cols: N, rows: N, s: S, side: 'neonDark' });
    const sig = signalCube(L, { x: 0, y: 9.5, z: 0, size: 3.4 });
    const b = L.b;
    b.torus(HALF + 1.1, 0.2, 'neonCyan', [0, -0.5, 0], [Math.PI / 2, 0, 0], 64, 8);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; lampPost(L, Math.cos(a) * 17, -1, Math.sin(a) * 17, i % 2 ? 'neonPink' : 'neonCyan'); }
    for (const s of [-1, 1]) {
      const x = s * (HALF + 1.9), z = s * 3.2;
      b.box(3.4, 1.2, 3.4, 'neonDark', [x, -0.6, z], null, 0.2);
      L.world.box({ size: [3.4, 1.2, 3.4], pos: [x, -0.6, z] });
      cannon(L, { x, y: 0, z, dir: -s, period: 5, phase: s > 0 ? 0 : 2.5, range: N * S + 4, mat: 'dotsCyan', ballMat: 'dotsPink', knock: 9, armed: () => lvl >= 2 });
    }
    let ncol = 3, safe = 0, st = 'idle', tm = 2.4, lvl = 0, showLen = 3, cycle = 0;
    const shuffle = () => { for (const tl of grid.tiles) grid.setColor(tl, Math.floor(Math.random() * ncol)); };
    shuffle();
    L.addUpdater((dt, t) => {
      if (L.started) tm -= dt;
      if (tm <= 0) {
        if (st === 'idle') { st = 'show'; safe = Math.floor(Math.random() * ncol); showLen = tm = Math.max(1.9, 4.4 - lvl * 0.25); cycle++; }
        else if (st === 'show') { st = 'drop'; tm = 2.2; G.audio.play('whoosh', 0.6); }
        else if (st === 'drop') { st = 'rise'; tm = 0.75; }
        else { st = 'idle'; tm = 1.1; lvl++; ncol = lvl < 2 ? 3 : lvl < 6 ? 4 : 5; shuffle(); }
      }
      const lit = st === 'show' || st === 'drop';
      sig.set(lit ? SAFE_COLORS[safe].hex : '#ffffff', lit ? 1 : 0.2);
      for (const tl of grid.tiles) {
        const wrong = tl.color !== safe;
        const target = st === 'drop' && wrong ? 3.2 : 0;
        tl.drop += Math.max(-dt * 4.6, Math.min(dt * 6, target - tl.drop));
        const jx = st === 'show' && wrong && tm < showLen * 0.45 ? Math.sin(t * 40 + tl.k * 1.7 + tl.r) * 0.06 : 0;
        tl.holder.position.set(tl.x, -tl.drop, tl.z);
        tl.vis.position.x = jx;
        tl.col.enabled = tl.drop < 0.3;
      }
    });

    const center = V(0, 0, 0);
    L.botThink = (bot, dt, world) => {
      const e = bot.e;
      if (st === 'show' || st === 'drop') {
        if (bot.cycle !== cycle) { bot.cycle = cycle; bot.delay = lerp(1.2, 0.2, bot.skill) * (0.7 + Math.random() * 0.6); bot.goal = null; bot.mistake = Math.random() < Math.min(0.3, 0.08 + lvl * 0.02) * (1 - bot.skill); }
        bot.delay -= dt;
        if (bot.delay <= 0) {
          if (!bot.goal) {
            const want = bot.mistake ? (safe + 1 + Math.floor(Math.random() * (ncol - 1))) % ncol : safe;
            let bd = 1e9;
            for (const tl of grid.tiles) { if (tl.color !== want) continue; const dd = (tl.x - e.pos.x) ** 2 + (tl.z - e.pos.z) ** 2 + Math.random() * 2; if (dd < bd) { bd = dd; bot.goal = tl; } }
          }
          if (bot.goal) {
            const dx = bot.goal.x - e.pos.x, dz = bot.goal.z - e.pos.z, l = Math.hypot(dx, dz) || 1;
            const k = l < 0.7 ? 0 : l < 1.6 ? 0.45 : 1;
            e.input.x = dx / l * k; e.input.z = dz / l * k;
          }
        } else bot.wanderIn(center, HALF - 1.6, dt);
      } else {
        bot.goal = null;
        bot.wanderIn(center, HALF - 1.6, dt);
      }
      bot.edgeAvoid(world, 1.2);
      bot.hazardReact(world);
    };
    L.spawns = [];
    for (let i = 0; i < 42; i++) L.spawns.push({ pos: V(((i % 7) - 3) * 2.9, 0.6, (Math.floor(i / 7) - 2.5) * 3.0), yaw: 0 });
    L.center = V(0, 0, 0); L.radius = 60; L.killY = -6;
    L.introPath = [V(0, 32, -40), V(30, 22, -10), V(20, 16, 25), V(-10, 12, 25), V(0, 9, -22)];
    L.introLook = [V(0, 4, 0), V(0, 4, 0), V(0, 2, 0), V(0, 1, 0), V(0, 1, 0)];
    L.finalize();
  },
};
