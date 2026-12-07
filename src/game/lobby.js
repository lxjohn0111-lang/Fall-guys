// 3D lobby stage: player Wobbler on a podium surrounded by dancing friends
import * as THREE from 'three';
import { G } from '../core/globals.js';
import { Builder } from '../gfx/builder.js';
import { Wobbler } from '../char/wobbler.js';
import { randomSkinId } from '../char/skins.js';
import { textTexture } from '../gfx/textures.js';
import { pick } from '../core/utils.js';

export class Lobby {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'lobby';
    this.built = false;
    this.active = false;
    this.t = 0;
    this.emoteT = 2;
    this.friends = [];
  }

  build() {
    const b = new Builder();
    // podium
    b.cyl(3.2, 3.4, 0.8, 'stripePY', [0, -0.4, 0], null, 48, { uvScale: 0.6 });
    b.cyl(2.6, 2.7, 0.35, 'radialPink', [0, 0.12, 0], null, 48);
    b.torus(2.65, 0.14, 'white', [0, 0.28, 0], [Math.PI / 2, 0, 0], 48, 10);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; b.sphere(0.12, i % 2 ? 'bulb' : 'bulbPink', [Math.cos(a) * 3.3, -0.4, Math.sin(a) * 3.3], 1, 8); }
    b.cyl(5.5, 6.0, 0.6, 'tilePurple', [0, -1.1, 0], null, 64, { uvScale: 0.3 });
    b.torus(5.6, 0.2, 'yellow', [0, -0.8, 0], [Math.PI / 2, 0, 0], 64, 10);
    b.cyl(3.0, 1.2, 6, 'purple', [0, -4.4, 0], null, 32);
    // side pedestals for friends
    const peds = [[-4.2, -0.2, -2.2], [4.2, -0.2, -2.2], [-6.2, -0.6, 1.6], [6.2, -0.6, 1.6]];
    for (const [x, y, z] of peds) {
      b.cyl(1.05, 1.15, 0.5, 'stripeCW', [x, y - 0.25, z], null, 32);
      b.torus(1.08, 0.08, 'white', [x, y, z], [Math.PI / 2, 0, 0], 32, 6);
    }
    // backdrop arch
    for (let k = 0; k < 9; k++) b.sphere(0.9, k % 2 ? 'white' : 'pink', [-8.5, -0.5 + k * 0.85, -7], [1, 0.6, 1], 18);
    for (let k = 0; k < 9; k++) b.sphere(0.9, k % 2 ? 'white' : 'pink', [8.5, -0.5 + k * 0.85, -7], [1, 0.6, 1], 18);
    b.torus(8.5, 0.9, 'checker', [0, 7, -7], null, 48, 14, Math.PI);
    // lollipops & bushes
    const props = [[-10, -1.2, -3], [10, -1.2, -3], [-9, -1.2, 4], [9, -1.2, 4]];
    props.forEach(([x, y, z], i) => {
      b.cyl(0.1, 0.1, 3, 'white', [x, y + 1.5, z], null, 8);
      b.cyl(1, 1, 0.25, ['radialPink', 'radialCyan', 'radialYellow', 'radialPurple'][i], [x, y + 3.3, z], [Math.PI / 2, 0, 0.3], 28);
      b.sphere(1.0, ['lime', 'mint', 'pink', 'yellow'][i], [x + 1.2, y + 0.4, z + 0.5], [1, 0.8, 1], 14);
    });
    this.stage = b.build('lobbyStage');
    this.root.add(this.stage);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), new THREE.MeshStandardMaterial({ map: textTexture('WOBBLE ROYALE', { bg: '#ff3d8b', border: '#ffd23f', font: 120 }), emissive: '#ffffff', emissiveIntensity: 0.25, emissiveMap: textTexture('WOBBLE ROYALE', { bg: '#ff3d8b', border: '#ffd23f', font: 120 }) }));
    sign.position.set(0, 12.6, -7.2);
    this.root.add(sign);
    // the hero
    this.hero = new Wobbler(G.save.data.skin);
    this.hero.root.position.set(0, 0.3 + 0.48, 0);
    this.hero.root.scale.setScalar(1.2);
    this.root.add(this.hero.root);
    // friends
    peds.forEach(([x, y, z]) => {
      const w = new Wobbler(randomSkinId());
      w.root.position.set(x, y + 0.48, z);
      w.emote = pick(['dance', 'cheer', 'wave', 'flex', 'spin']);
      w.yaw0 = Math.atan2(-x * 0.3, 6 - z);
      this.root.add(w.root);
      this.friends.push(w);
    });
    this.built = true;
  }

  enter() {
    const first = !this.built;
    if (first) this.build();
    G.scene.add(this.root);
    if (first) G.gfx.prewarm(); // compile the lobby's shaders without stalling a visible frame
    this.active = true;
    G.env.setTheme('pastel');
    G.env.layout(new THREE.Vector3(0, 0, 0), 100, -14);
    G.cam.mode = 'static';
    const wide = window.innerWidth / window.innerHeight > 1.2;
    G.camera.position.set(wide ? -0.6 : 0, 3.0, 9.2);
    this.lookAt = new THREE.Vector3(wide ? -0.6 : 0, 1.6, 0);
    G.camera.lookAt(this.lookAt);
    this.setSkin(G.save.data.skin);
    for (const f of this.friends) f.setSkin(randomSkinId());
    G.audio.playMusic('lobby');
    G.audio.setIntensity(0.8);
    this._click = (e) => {
      if (!this.active) return;
      const r = G.renderer.domElement.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = -((e.clientY - r.top) / r.height) * 2 + 1;
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(x, y), G.camera);
      if (ray.intersectObject(this.hero.mesh, true).length || ray.intersectObject(this.stage, true).some((h) => h.point.distanceTo(this.hero.root.position) < 1.6)) {
        this.emote(); G.audio.play('boing', 0.6);
      }
    };
    G.renderer.domElement.addEventListener('pointerdown', this._click);
  }

  exit() {
    this.active = false;
    G.scene.remove(this.root);
    G.renderer.domElement.removeEventListener('pointerdown', this._click);
  }

  setSkin(id, celebrate = false) {
    this.hero.setSkin(id);
    this.previewId = null;
    if (celebrate) { this.emote('cheer'); G.fx.confettiBurst(new THREE.Vector3(0, 2, 0), 120, 8); }
  }

  preview(id) {
    if (!this.hero) return;
    if (id && id !== this.previewId) { this.previewId = id; this.hero.setSkin(id); this.emote(pick(['wave', 'spin', 'cheer'])); }
    else if (!id) { this.previewId = null; this.hero.setSkin(G.save.data.skin); }
  }

  emote(e) {
    this.heroEmote = e || pick(['cheer', 'dance', 'wave', 'flex', 'spin', 'bow']);
    this.heroEmoteT = 2.6;
    this.hero.sqv -= 2;
  }

  update(dt) {
    if (!this.active) return;
    this.t += dt;
    this.emoteT -= dt;
    if (this.emoteT <= 0) { this.emoteT = 5 + Math.random() * 4; this.emote(); }
    this.heroEmoteT = (this.heroEmoteT || 0) - dt;
    const mode = this.heroEmoteT > 0 ? 'emote' : 'idle';
    this.hero.update(dt, { mode, emote: this.heroEmote, speed: 0, yaw: Math.sin(this.t * 0.4) * 0.25, vel: new THREE.Vector3() });
    this.friends.forEach((f, i) => f.update(dt, { mode: 'emote', emote: f.emote, speed: 0, yaw: f.yaw0 + Math.sin(this.t * 0.5 + i) * 0.2, vel: new THREE.Vector3() }));
    if (Math.random() < dt * 0.6) this.friends[Math.floor(Math.random() * 4)].emote = pick(['dance', 'cheer', 'wave', 'flex', 'spin', 'bow']);
    G.fx.confettiRain(new THREE.Vector3(0, 0, -2), 22, Math.random() < 0.5 ? 1 : 0);
    const wide = window.innerWidth / window.innerHeight > 1.2;
    const cx = wide ? -0.6 : 0;
    G.camera.position.set(cx + Math.sin(this.t * 0.15) * 0.6, 3.0 + Math.sin(this.t * 0.2) * 0.15, 9.2);
    G.camera.lookAt(cx, 1.6, 0);
  }
}
