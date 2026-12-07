// Melt Down - final: layers of jelly cubes melt after being touched. Last Wobbler standing wins.
import * as THREE from 'three';
import { PhysMat } from '../gfx/tier.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { V, bouncePad, lampPost } from './kit.js';
import { G } from '../core/globals.js';

const LAYERS = [{ y: 0, col: '#ff6fb0', r: 16 }, { y: -6.5, col: '#ffd23f', r: 15 }, { y: -13, col: '#3fd0ff', r: 14 }, { y: -19.5, col: '#8be04e', r: 13 }, { y: -26, col: '#c77dff', r: 12 }];
const S = 2.05;

export default {
  id: 'meltdown',
  name: 'Melt Down',
  type: 'survival',
  final: true,
  theme: 'sunset',
  music: 'final',
  timeLimit: 150,
  desc: 'Jelly cubes melt after you touch them. Be the last Wobbler standing!',
  tip: 'Keep moving - every cube you touch melts!',
  build(L) {
    const tiles = [];
    const geo = new RoundedBoxGeometry(1.9, 0.7, 1.9, 3, 0.18);
    const dummy = new THREE.Object3D();
    const meshes = [];
    LAYERS.forEach((ly, li) => {
      const cells = [];
      const n = Math.ceil(ly.r / S);
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const x = i * S, z = j * S;
        // flower-ish outline
        const a = Math.atan2(z, x);
        const rr = ly.r * (0.9 + 0.1 * Math.cos(a * 6));
        if (Math.hypot(x, z) <= rr) cells.push([x, z]);
      }
      const mat = PhysMat({ color: '#ffffff', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.5, sheenColor: new THREE.Color(ly.col).lerp(new THREE.Color('#ffffff'), 0.5) });
      const im = new THREE.InstancedMesh(geo, mat, cells.length);
      im.castShadow = true; im.receiveShadow = true;
      const base = new THREE.Color(ly.col);
      cells.forEach(([x, z], k) => {
        dummy.position.set(x, ly.y - 0.35, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        im.setMatrixAt(k, dummy.matrix);
        const c = base.clone().offsetHSL(((x * 7 + z * 13) % 5) * 0.004, 0, ((Math.abs(i2(x, z)) % 3) - 1) * 0.04);
        im.setColorAt(k, c);
        const col = L.world.box({ size: [1.92, 0.7, 1.92], pos: [x, ly.y - 0.35, z], tag: 'tile', userData: { tile: true } });
        const t = { layer: li, k, x, z, y: ly.y, col, state: 0, t: 0, base: c.clone(), im };
        col.userData.ref = t;
        tiles.push(t);
      });
      L.root.add(im);
      meshes.push(im);
      // decorative ring & supports for each layer
      L.b.torus(ly.r + 1.6, 0.35, ['pink', 'yellow', 'cyan', 'lime', 'purple'][li], [0, ly.y - 0.4, 0], [Math.PI / 2, 0, 0], 80, 12);
      for (let p = 0; p < 10; p++) {
        const a = p / 10 * Math.PI * 2;
        L.b.sphere(0.22, p % 2 ? 'bulbPink' : 'bulb', [Math.cos(a) * (ly.r + 1.6), ly.y - 0.05, Math.sin(a) * (ly.r + 1.6)], 1, 8);
        L.b.cyl(0.25, 0.25, 7, 'chrome', [Math.cos(a) * (ly.r + 1.6), ly.y - 3.9, Math.sin(a) * (ly.r + 1.6)], null, 8);
      }
    });
    function i2(x, z) { return Math.round(x / S) + Math.round(z / S); }
    // rescue bounce pads on the bottom layer rim
    for (let p = 0; p < 4; p++) {
      const a = p / 4 * Math.PI * 2 + Math.PI / 4;
      const BL = LAYERS[LAYERS.length - 1];
      const r = BL.r + 3.4;
      L.b.cyl(1.8, 1.4, 0.8, 'purple', [Math.cos(a) * r, BL.y - 0.9, Math.sin(a) * r], null, 24);
      L.world.cyl({ radius: 1.8, height: 0.8, pos: [Math.cos(a) * r, BL.y - 0.9, Math.sin(a) * r] });
      bouncePad(L, { x: Math.cos(a) * r, y: BL.y - 0.5, z: Math.sin(a) * r, r: 1.2, power: 19, push: V(-Math.cos(a) * 3.5, 0, -Math.sin(a) * 3.5) });
    }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; lampPost(L, Math.cos(a) * 18.5, -2, Math.sin(a) * 18.5, 'bulb'); L.b.cyl(1, 0.4, 30, 'purple', [Math.cos(a) * 18.5, -17, Math.sin(a) * 18.5], null, 12); }

    // tile logic
    const white = new THREE.Color('#ffffff');
    const hot = new THREE.Color('#ff3355');
    const tmpC = new THREE.Color();
    const touch = (t) => { if (t.state === 0) { t.state = 1; t.t = 0; } };
    let meltClock = 0;
    L.addUpdater((dt) => {
      const dirty = new Set();
      for (const t of tiles) {
        if (t.state === 0) continue;
        t.t += dt;
        if (t.state === 1) {
          const k = Math.min(1, t.t / 1.3);
          tmpC.copy(t.base).lerp(white, Math.min(1, k * 2)).lerp(hot, Math.max(0, k * 2 - 1));
          t.im.setColorAt(t.k, tmpC);
          dummy.position.set(t.x, t.y - 0.35 - k * 0.08, t.z);
          dummy.rotation.set(0, 0, 0);
          const wob = Math.sin(t.t * 40) * 0.06 * k;
          dummy.scale.set(1 + wob, 1 - wob * 1.5, 1 + wob);
          dummy.updateMatrix(); t.im.setMatrixAt(t.k, dummy.matrix);
          dirty.add(t.im);
          if (t.t >= 1.3) { t.state = 2; t.t = 0; t.col.enabled = false; if (Math.random() < 0.3 && L.started) G.audio.play('pop', 0.15, 0.8 + Math.random() * 0.5); }
        } else if (t.state === 2) {
          const k = Math.min(1, t.t / 0.7);
          dummy.position.set(t.x, t.y - 0.4 - k * k * 3, t.z);
          dummy.scale.set(1 - k * 0.6, Math.max(0.01, 1 - k), 1 - k * 0.6);
          dummy.updateMatrix(); t.im.setMatrixAt(t.k, dummy.matrix);
          dirty.add(t.im);
          if (k >= 1) { t.state = 3; dummy.scale.set(0, 0, 0); dummy.updateMatrix(); t.im.setMatrixAt(t.k, dummy.matrix); }
        }
      }
      for (const im of dirty) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    });
    L.tick = (dt, show) => {
      if (show.phase !== 'play') return;
      for (const e of show.entities) {
        if (!e.active || !e.groundCol) continue;
        const ref = e.groundCol.userData && e.groundCol.userData.ref;
        if (ref && e.grounded) touch(ref);
      }
      // overtime: random melting accelerates
      meltClock += dt;
      if (show.roundT > 90) {
        const rate = (show.roundT - 90) * 0.05;
        if (Math.random() < rate * dt * 10) { const cand = tiles.filter((t) => t.state === 0); if (cand.length) touch(cand[Math.floor(Math.random() * cand.length)]); }
      }
    };
    L.hudExtra = (show) => (show.roundT > 90 ? 'HEATWAVE!' : null);

    // spawns on top layer
    L.spawns = [];
    const top = tiles.filter((t) => t.layer === 0).sort(() => Math.random() - 0.5);
    for (let i = 0; i < 40; i++) {
      const t = top[i % top.length];
      L.spawns.push({ pos: V(t.x, 0.6, t.z), yaw: Math.atan2(-t.x, -t.z) });
    }
    L.center = V(0, -11, 0); L.radius = 60; L.killY = -33.5; L.seaY = -39;
    L.spawnYaw = Math.PI;
    L.introPath = [V(0, 30, -36), V(28, 12, -18), V(26, -14, 18), V(0, 4, 28), V(0, 9, 21)];
    L.introLook = [V(0, -8, 0), V(0, -8, 0), V(0, -12, 0), V(0, -2, 0), V(0, 0, 0)];

    // bot brain: hop from fresh cube to fresh cube, never into holes
    const layerOf = (y) => { for (let i = 0; i < LAYERS.length; i++) if (y > LAYERS[i].y - 3.2) return i; return LAYERS.length - 1; };
    const solidAt = (world, x, y, z) => { const g = world.groundBelow(x, y + 1, z, 2.2); return g && g.col.userData.ref && g.col.userData.ref.state === 0; };
    L.botThink = (bot, dt, world) => {
      const e = bot.e;
      bot.think -= dt;
      const layer = layerOf(e.pos.y);
      const under = e.groundCol && e.groundCol.userData.ref;
      const tgt = bot.tile;
      const near = tgt && Math.hypot(tgt.x - e.pos.x, tgt.z - e.pos.z) < 0.8;
      if (bot.think <= 0 || !tgt || tgt.state !== 0 || tgt.layer !== layer || near) {
        bot.think = 0.35 + (1 - bot.skill) * 0.7 + Math.random() * 0.3;
        let best = null, bs = -Infinity;
        for (const t of tiles) {
          if (t.layer !== layer || t.state !== 0) continue;
          const d = Math.hypot(t.x - e.pos.x, t.z - e.pos.z);
          if (d < 1.8 || d > 4.6) continue;
          const score = -Math.abs(d - 2.4) - Math.hypot(t.x, t.z) * 0.08 * bot.skill + Math.random() * (1.5 - bot.skill);
          if (score > bs) { bs = score; best = t; }
        }
        bot.tile = best;
      }
      const t2 = bot.tile;
      if (t2) {
        const tx = t2.x - e.pos.x, tz = t2.z - e.pos.z, l = Math.hypot(tx, tz) || 1;
        const pace = lerpN(0.55, 0.85, bot.skill);
        e.input.x = (tx / l) * pace; e.input.z = (tz / l) * pace;
        if (e.grounded && e.state === 'normal') {
          const aheadOk = solidAt(world, e.pos.x + (tx / l) * 1.0, e.pos.y, e.pos.z + (tz / l) * 1.0);
          if (!aheadOk && l > 1.4) bot.queueJump(0.0);
          else if (bot.skill > 0.45 && l > 2 && Math.random() < bot.skill * 0.06) bot.queueJump(0.0);
        }
      } else {
        // nowhere to go: stand still and hope (or wander slowly)
        e.input.x *= 0.5; e.input.z *= 0.5;
      }
      if (under && under.state === 1 && e.grounded && (!t2 || Math.hypot(t2.x - e.pos.x, t2.z - e.pos.z) > 1.6) && Math.random() < 0.08) bot.queueJump(0);
    };
    function lerpN(a, b, k) { return a + (b - a) * k; }
    L.finalize();
  },
};
