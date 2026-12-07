// Instanced particle effects: confetti, dust puffs, goo splashes, sparkles, poofs
import * as THREE from 'three';
import { PhysMat } from './tier.js';

const COLORS = ['#ff5fa2', '#ffd23f', '#3fd0ff', '#8be04e', '#9b6bff', '#ff8a3d', '#ffffff', '#ff4d5e'];

// Live particles are kept packed at the front of the instance buffer and only those are drawn
// (drawing every pooled instance at scale 0 used to cost ~85k triangles per frame for nothing).
class Pool {
  constructor(scene, geo, mat, max) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.max = max;
    this.n = 0; // live particles occupy [0, n)
    this.p = [];
    for (let i = 0; i < max; i++) this.p.push({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Euler(), spin: new THREE.Vector3(), life: 0, age: 0, size: 1, grav: 0, drag: 0, kind: 0 });
    this.idx = 0;
    const c = new THREE.Color('#ffffff');
    for (let i = 0; i < max; i++) this.mesh.setColorAt(i, c);
    this.mesh.count = 0;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._c = new THREE.Color();
  }
  spawn(o) {
    let i;
    if (this.n < this.max) i = this.n++;
    else { i = this.idx; this.idx = (this.idx + 1) % this.max; } // full: recycle the oldest slots
    const p = this.p[i];
    p.age = 0; p.life = o.life; p.size = o.size; p.grav = o.grav ?? 0; p.drag = o.drag ?? 0; p.kind = o.kind || 0;
    p.pos.copy(o.pos); p.vel.copy(o.vel);
    p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    p.spin.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
    this.mesh.setColorAt(i, o.color || this._c.set('#ffffff'));
    this.mesh.instanceColor.needsUpdate = true;
    return p;
  }
  update(dt, scaleFn) {
    const was = this.n;
    for (let i = 0; i < this.n;) {
      const p = this.p[i];
      p.age += dt;
      if (p.age >= p.life) {
        // move the last live particle (not yet updated this frame) into this slot and process it next
        const last = --this.n;
        if (i !== last) {
          this.p[i] = this.p[last]; this.p[last] = p;
          this.mesh.getColorAt(last, this._c); this.mesh.setColorAt(i, this._c);
          this.mesh.instanceColor.needsUpdate = true;
        }
        continue;
      }
      p.vel.y -= p.grav * dt;
      if (p.drag) p.vel.multiplyScalar(Math.exp(-p.drag * dt));
      p.pos.addScaledVector(p.vel, dt);
      p.rot.x += p.spin.x * dt; p.rot.y += p.spin.y * dt; p.rot.z += p.spin.z * dt;
      const k = p.age / p.life;
      const s = scaleFn(p, k);
      this._q.setFromEuler(p.rot);
      this._s.set(s, s, s);
      this._m.compose(p.pos, this._q, this._s);
      this.mesh.setMatrixAt(i, this._m);
      i++;
    }
    if (this.idx >= this.n) this.idx = 0;
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n || was) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export class FX {
  constructor(scene) {
    this.scene = scene;
    const confGeo = new THREE.PlaneGeometry(0.16, 0.24);
    const confMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 });
    this.confetti = new Pool(scene, confGeo, confMat, 700);
    const puffGeo = new THREE.IcosahedronGeometry(0.5, 1);
    const puffMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.25, flatShading: false });
    this.puffs = new Pool(scene, puffGeo, puffMat, 220);
    const dropGeo = new THREE.SphereGeometry(0.3, 10, 8);
    const dropMat = PhysMat({ roughness: 0.1, clearcoat: 1, emissive: '#000000' });
    this.drops = new Pool(scene, dropGeo, dropMat, 320);
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.12 : 0.3; const a = i / 10 * Math.PI * 2 + Math.PI / 2; if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
    const starMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffd23f', emissiveIntensity: 1.6, roughness: 0.3 });
    this.stars = new Pool(scene, starGeo, starMat, 160);
    this._c = new THREE.Color();
  }

  confettiBurst(pos, n = 80, power = 9, up = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, el = Math.random() * 0.9 + 0.3;
      const sp = power * (0.4 + Math.random() * 0.8);
      this.confetti.spawn({
        pos, vel: new THREE.Vector3(Math.cos(a) * Math.cos(el) * sp, Math.sin(el) * sp * up + 2, Math.sin(a) * Math.cos(el) * sp),
        life: 2.5 + Math.random() * 1.5, size: 0.8 + Math.random() * 0.6, grav: 7, drag: 1.6, color: this._c.set(COLORS[i % COLORS.length]),
      });
    }
  }

  confettiRain(center, area = 20, n = 6) {
    for (let i = 0; i < n; i++) {
      this.confetti.spawn({
        pos: new THREE.Vector3(center.x + (Math.random() - 0.5) * area, center.y + 12 + Math.random() * 4, center.z + (Math.random() - 0.5) * area),
        vel: new THREE.Vector3((Math.random() - 0.5) * 2, -2, (Math.random() - 0.5) * 2),
        life: 5, size: 1 + Math.random() * 0.5, grav: 1.2, drag: 0.6, color: this._c.set(COLORS[Math.floor(Math.random() * COLORS.length)]),
      });
    }
  }

  puff(pos, n = 6, size = 0.6, spread = 2.5, color = '#ffffff') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      this.puffs.spawn({
        pos: new THREE.Vector3(pos.x + Math.cos(a) * 0.2, pos.y + Math.random() * 0.2, pos.z + Math.sin(a) * 0.2),
        vel: new THREE.Vector3(Math.cos(a) * spread * (0.5 + Math.random()), 0.8 + Math.random() * 1.5, Math.sin(a) * spread * (0.5 + Math.random())),
        life: 0.5 + Math.random() * 0.35, size: size * (0.6 + Math.random() * 0.6), drag: 4, grav: -1, color: this._c.set(color),
      });
    }
  }

  poof(pos, color = '#ffffff') {
    this.puff(pos, 14, 1.0, 4, color);
    this.sparkle(pos, 10);
  }

  splash(pos, color = '#ff4fa8', n = 28) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 6;
      this.drops.spawn({
        pos: new THREE.Vector3(pos.x, pos.y + 0.2, pos.z),
        vel: new THREE.Vector3(Math.cos(a) * sp * 0.6, 6 + Math.random() * 9, Math.sin(a) * sp * 0.6),
        life: 0.9 + Math.random() * 0.5, size: 0.5 + Math.random() * 1.0, grav: 26, color: this._c.copy(c).offsetHSL(0, 0, (Math.random() - 0.5) * 0.15),
      });
    }
  }

  sparkle(pos, n = 12, color = '#ffd23f') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, el = Math.random() * Math.PI - Math.PI / 2;
      const sp = 2 + Math.random() * 4;
      this.stars.spawn({
        pos, vel: new THREE.Vector3(Math.cos(a) * Math.cos(el) * sp, Math.sin(el) * sp + 3, Math.sin(a) * Math.cos(el) * sp),
        life: 0.6 + Math.random() * 0.4, size: 0.6 + Math.random() * 0.5, grav: 6, drag: 2.5, color: this._c.set(color),
      });
    }
  }

  update(dt) {
    this.confetti.update(dt, (p, k) => p.size * (k > 0.85 ? (1 - k) / 0.15 : 1));
    this.puffs.update(dt, (p, k) => p.size * Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.9 + 0.2) * (1 - k * 0.3));
    this.drops.update(dt, (p, k) => p.size * (1 - k * 0.7));
    this.stars.update(dt, (p, k) => p.size * (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8));
  }
}
