// Wobbler visual: skinned jelly model + accessories + procedural animation (layered poses, jelly springs, face)
import * as THREE from 'three';
import { createWobblerMesh, getWobblerGeometry } from './model.js';
import { buildAccessory } from './accessories.js';
import { SKIN_MAP, SKINS } from './skins.js';
import { clamp, damp, lerp } from '../core/utils.js';
import { TIER } from '../gfx/tier.js';

export const FOOT_OFFSET = 0.48; // collision center height above feet

const KEYS = ['pY', 'pX', 'pZ', 'pRY', 'sX', 'sZ', 'sY', 'hX', 'hZ', 'hY',
  'aLz', 'aLy', 'aLx', 'fLy', 'fLz', 'hLz', 'hLx', 'aRz', 'aRy', 'aRx', 'fRy', 'fRz', 'hRz', 'hRx',
  'tLx', 'tLz', 'sLx', 'ftLx', 'tRx', 'tRz', 'sRx', 'ftRx'];

function zeroPose() { const p = {}; KEYS.forEach((k) => { p[k] = 0; }); return p; }

const _q = new THREE.Quaternion();
const _qy = new THREE.Quaternion();
const _ax = new THREE.Vector3();

export class Wobbler {
  constructor(skinId = 'strawberry') {
    const { mesh, shadow, bones, u } = createWobblerMesh();
    this.mesh = mesh; this.shadowMesh = shadow; this.b = bones; this.u = u;
    this.root = new THREE.Group();
    this.tilt = new THREE.Group();
    this.root.add(this.tilt);
    mesh.position.y = -FOOT_OFFSET;
    this.tilt.add(mesh);
    this.acc = [];
    this.pose = zeroPose();
    this.tgt = zeroPose();
    this.phase = Math.random() * 6;
    this.t = Math.random() * 10;
    // springs
    this.sq = 0; this.sqv = 0;
    this.jx = 0; this.jz = 0; this.jvx = 0; this.jvz = 0;
    this.blinkT = 1 + Math.random() * 3; this.blinking = 0;
    this.lookT = 0; this.look = new THREE.Vector2(); this.lookTgt = new THREE.Vector2();
    this.dizzy = 0; this.hit = 0;
    this.tumbleQ = new THREE.Quaternion();
    this.tumbleAxis = new THREE.Vector3(1, 0, 0);
    this.tumbleSpeed = 0;
    this.pitch = 0;
    this.spinYaw = 0;
    this.mouth = 0.15; this.happy = 0; this.angry = 0;
    this.prevVel = new THREE.Vector3();
    this.emote = 'cheer';
    this.lod = 0;
    this.setSkin(skinId);
  }

  setSkin(id) {
    const s = SKIN_MAP[id] || SKINS[0];
    this.skinId = s.id;
    const u = this.u;
    u.uColA.value.set(s.a); u.uColB.value.set(s.b); u.uColC.value.set(s.c);
    u.uHand.value.set(s.hand); u.uFoot.value.set(s.foot); u.uSprout.value.set(s.sprout || s.a);
    u.uIris.value.set(s.iris);
    u.uPattern.value = s.pat; u.uScale.value = s.scale;
    u.uRough.value = s.rough; u.uMetal.value = s.metal; u.uGlitter.value = s.glitter;
    u.uEmis.value = s.emis; u.uRim.value = s.rim; u.uBlush.value = s.blush;
    u.uHideSprout.value = s.hideSprout ? 1 : 0;
    if (this.mesh.material.sheen) this.mesh.material.sheenColor.set(s.metal > 0.5 ? '#000000' : '#ffffff');
    // accessories
    for (const a of this.acc) a.parent && a.parent.remove(a);
    this.acc = [];
    for (const id2 of s.acc) {
      const g = buildAccessory(id2);
      if (g) { this.b.head.add(g); this.acc.push(g); }
    }
    if (this._shadow !== undefined) { const c = this._shadow; this._shadow = undefined; this.setShadow(c); }
  }

  // swap to a lighter mesh when far from the camera (0 = full detail, 1 = mid, 2 = far)
  setLod(level) {
    if (level === this.lod) return;
    this.lod = level;
    this.mesh.geometry = getWobblerGeometry(level);
  }

  setShadow(cast) {
    if (this._shadow === cast) return;
    this._shadow = cast;
    this.shadowMesh.castShadow = cast;
    // hats & accessories only add their own shadow on high-end devices
    const accCast = cast && TIER.name === 'high';
    this.acc.forEach((a) => a.traverse((o) => { if (o.isMesh) o.castShadow = accCast && !o.material.transparent; }));
  }

  // Impulses
  land(impact) { this.sqv -= clamp(impact, 0, 30) * 0.075; }
  jump() { this.sqv += 2.4; }
  bounce() { this.sqv -= 3.5; }
  bump() { this.hit = 1; this.sqv -= 1.5; this.jvx += (Math.random() - 0.5) * 6; this.jvz += (Math.random() - 0.5) * 6; }
  startTumble(axis, speed) { this.tumbleAxis.copy(axis).normalize(); this.tumbleSpeed = speed; this.dizzy = 2.2; }

  /**
   * st: { mode, speed, maxSpeed, grounded, vy, vel(Vector3), yaw, emote, slideT, getupT }
   */
  update(dt, st) {
    this.t += dt;
    const t = this.t;
    const P = this.tgt;
    for (const k of KEYS) P[k] = 0;
    const mode = st.mode;
    const sp = st.speed || 0;
    const spN = clamp(sp / (st.maxSpeed || 8), 0, 1.4);
    let rate = 16;
    let mouth = 0.16, happy = 0, angry = 0, blinkBias = 0;
    let pitchTarget = 0;

    // ---- arms default rest (hanging slightly out) ----
    const restArms = (a = -0.62) => { P.aLz = a; P.aRz = a; P.fLy = 0.25; P.fRy = 0.25; };

    if (mode === 'run' || mode === 'idle' || mode === 'frozen') {
      // blend idle <-> run by speed
      const runW = clamp(sp / 2.0, 0, 1);
      const freq = 1.15 + sp * 0.42;
      this.phase += dt * freq * Math.PI * 2 * runW;
      const ph = this.phase;
      const s1 = Math.sin(ph), c1 = Math.cos(ph);
      // idle
      const br = Math.sin(t * 2.2);
      const idleA = -0.68 + br * 0.03;
      // run
      const kick = 0.85 * runW;
      P.tLx = -s1 * kick; P.tRx = s1 * kick;
      P.sLx = Math.max(0, c1) * 1.1 * runW; P.sRx = Math.max(0, -c1) * 1.1 * runW;
      P.ftLx = s1 * 0.4 * runW; P.ftRx = -s1 * 0.4 * runW;
      P.aLz = lerp(idleA, -0.32 + Math.abs(s1) * 0.12, runW);
      P.aRz = lerp(idleA, -0.32 + Math.abs(s1) * 0.12, runW);
      P.aLy = -s1 * 0.95 * runW; P.aRy = s1 * 0.95 * runW;
      P.fLy = lerp(0.2, 0.55, runW); P.fRy = lerp(0.2, 0.55, runW);
      P.pY = Math.abs(s1) * 0.055 * runW + br * 0.006 * (1 - runW);
      P.pX = (0.1 + spN * 0.1) * runW;
      P.pRY = -s1 * 0.12 * runW;
      P.sY = s1 * 0.1 * runW;
      P.pZ = c1 * 0.05 * runW;
      P.hX = -0.06 * runW;
      // idle fidget: look around and sway
      if (runW < 0.5) {
        P.hY = Math.sin(t * 0.7) * 0.18;
        P.pZ += Math.sin(t * 1.1) * 0.03;
        P.hLz = Math.sin(t * 1.3) * 0.1;
      }
      mouth = lerp(0.14, 0.3, runW);
      rate = 18;
      if (st.footstep && runW > 0.5) {
        const stepPhase = Math.floor(ph / Math.PI);
        if (stepPhase !== this._lastStep) { this._lastStep = stepPhase; this.sqv -= 0.22; if (st.onStep) st.onStep(); }
      }
    } else if (mode === 'air') {
      const up = st.vy > 0;
      const fl = Math.sin(t * 17), fl2 = Math.sin(t * 17 + 1.7);
      if (up) {
        P.aLz = 0.75 + fl * 0.15; P.aRz = 0.75 - fl * 0.15;
        P.aLy = 0.2; P.aRy = 0.2; P.fLy = 0.4; P.fRy = 0.4;
        P.tLx = -0.55; P.sLx = 1.0; P.tRx = 0.25; P.sRx = 0.5;
        P.pX = 0.06; mouth = 0.65;
      } else {
        const panic = clamp(-st.vy / 14, 0, 1);
        P.aLz = 1.0 + fl * (0.25 + panic * 0.35); P.aRz = 1.0 + fl2 * (0.25 + panic * 0.35);
        P.aLy = Math.sin(t * 13) * 0.5 * panic; P.aRy = -Math.sin(t * 13) * 0.5 * panic;
        P.fLy = 0.3; P.fRy = 0.3;
        P.tLx = Math.sin(t * 15) * 0.6 * panic - 0.2; P.tRx = -Math.sin(t * 15) * 0.6 * panic - 0.2;
        P.sLx = 0.5; P.sRx = 0.5;
        mouth = 0.45 + panic * 0.55;
        blinkBias = 0;
      }
      rate = 14;
    } else if (mode === 'dive' || mode === 'slide') {
      pitchTarget = mode === 'dive' ? 1.25 : 1.45;
      P.aLz = 1.3; P.aRz = 1.3; P.aLy = 0.35; P.aRy = 0.35; P.fLy = 0.05; P.fRy = 0.05;
      P.tLx = 0.35; P.tRx = 0.25; P.sLx = 0.3; P.sRx = 0.5;
      P.hX = -0.35; P.sX = -0.1;
      if (mode === 'slide') {
        P.tLx = 0.45 + Math.sin(t * 20) * 0.15; P.tRx = 0.45 - Math.sin(t * 20) * 0.15;
      }
      mouth = 0.8; happy = 0.25;
      rate = 14;
    } else if (mode === 'getup') {
      const k = clamp(st.getupT ?? 0, 0, 1);
      pitchTarget = lerp(1.2, 0, k);
      P.aLz = lerp(-0.2, -0.6, k); P.aRz = lerp(-0.2, -0.6, k);
      P.aLy = lerp(1.2, 0, k); P.aRy = lerp(1.2, 0, k);
      P.tLx = lerp(-1.0, 0, k); P.sLx = lerp(1.2, 0, k);
      mouth = 0.3;
      rate = 18;
    } else if (mode === 'tumble') {
      const f = Math.sin(t * 12), g = Math.sin(t * 9 + 2);
      P.aLz = 0.6 + f * 0.7; P.aRz = 0.6 - g * 0.7; P.aLy = g * 0.9; P.aRy = -f * 0.9;
      P.fLy = 0.4 + f * 0.4; P.fRy = 0.4 - g * 0.4;
      P.tLx = f * 0.8; P.tRx = g * 0.8; P.sLx = 0.8; P.sRx = 0.8;
      P.hX = g * 0.2; P.hZ = f * 0.2;
      mouth = 1.0;
      rate = 20;
    } else if (mode === 'grab') {
      P.aLz = 0.15; P.aRz = 0.15; P.aLy = 1.35; P.aRy = 1.35; P.fLy = 0.15; P.fRy = 0.15;
      P.pX = 0.22; P.hX = -0.1;
      const ph = this.phase += dt * Math.PI * 2 * clamp(sp / 3, 0, 1) * 2.4;
      P.tLx = -Math.sin(ph) * 0.6 * clamp(sp, 0, 1); P.tRx = Math.sin(ph) * 0.6 * clamp(sp, 0, 1);
      angry = 0.5; mouth = 0.35;
    } else if (mode === 'held') {
      P.aLz = 1.1 + Math.sin(t * 18) * 0.35; P.aRz = 1.1 + Math.sin(t * 18 + 2) * 0.35;
      P.aLy = Math.sin(t * 11) * 0.4; P.aRy = -Math.sin(t * 11) * 0.4;
      P.tLx = Math.sin(t * 22) * 0.8; P.tRx = -Math.sin(t * 22) * 0.8; P.sLx = 0.5; P.sRx = 0.5;
      P.pX = -0.15; mouth = 0.9; angry = 0.3;
    } else if (mode === 'celebrate' || mode === 'emote') {
      happy = 0.8; mouth = 0.85;
      const e = st.emote || this.emote;
      if (e === 'cheer') {
        const b = Math.abs(Math.sin(t * 7));
        P.pY = b * 0.14; P.aLz = 1.25 + Math.sin(t * 14) * 0.25; P.aRz = 1.25 + Math.sin(t * 14 + 1) * 0.25;
        P.aLy = 0.25; P.aRy = 0.25; P.fLy = 0.3; P.fRy = 0.3;
        P.tLx = -b * 0.3; P.tRx = -b * 0.3; P.sLx = b * 0.6; P.sRx = b * 0.6;
        if (b < 0.1 && !this._cheerDown) { this._cheerDown = true; this.sqv -= 0.9; } else if (b > 0.5) this._cheerDown = false;
      } else if (e === 'dance') {
        const s = Math.sin(t * 6.5), c = Math.cos(t * 6.5);
        P.pZ = s * 0.22; P.hZ = -s * 0.25; P.pY = Math.abs(c) * 0.06;
        P.aLz = 0.3 + s * 0.8; P.aRz = 0.3 - s * 0.8; P.aLy = 0.3; P.aRy = 0.3; P.fLy = 0.8; P.fRy = 0.8;
        P.tLz = Math.max(0, s) * 0.3; P.tRz = Math.min(0, s) * 0.3; P.sLx = Math.max(0, -s) * 0.6; P.sRx = Math.max(0, s) * 0.6;
        P.pRY = s * 0.3;
      } else if (e === 'wave') {
        P.aRz = 1.55; P.aRy = 0.2; P.fRz = 0; P.hRz = Math.sin(t * 11) * 0.7; P.fRy = 0.2 + Math.sin(t * 11) * 0.3;
        P.aLz = -0.65; P.hY = -0.2; P.pZ = 0.06; P.hZ = 0.12;
        happy = 0.6;
      } else if (e === 'spin') {
        this.spinYaw += dt * 11;
        P.aLz = 0.1; P.aRz = 0.1; P.fLy = 0; P.fRy = 0; P.pY = 0.05;
        P.tLz = 0.2; P.tRz = -0.2;
      } else if (e === 'flex') {
        const pump = Math.abs(Math.sin(t * 4));
        P.aLz = 0.45; P.aRz = 0.45; P.aLy = 0.2; P.aRy = 0.2;
        P.fLz = 1.5 + pump * 0.4; P.fRz = 1.5 + pump * 0.4;
        P.pX = -0.08; P.hX = -0.05; angry = 0.35; happy = 0.2;
        P.pY = pump * 0.03;
      } else if (e === 'sad') {
        P.aLz = -1.05; P.aRz = -1.05; P.sX = 0.22; P.hX = 0.25; P.pY = -0.02;
        mouth = 0.05; happy = 0; blinkBias = 0.38;
      } else if (e === 'bow') {
        const k = 0.5 + 0.5 * Math.sin(t * 2.5);
        P.pX = 0.45 * k; P.sX = 0.3 * k; P.aRy = 1.0 * k; P.aRz = -0.2; P.fRy = 1.2 * k; P.aLz = -0.6; P.aLy = -0.6 * k;
        happy = 0.6;
      }
      rate = 14;
    } else if (mode === 'sad') {
      P.aLz = -1.05; P.aRz = -1.05; P.sX = 0.22; P.hX = 0.25; mouth = 0.04; blinkBias = 0.4;
    }

    if (mode !== 'celebrate' && mode !== 'emote') this.spinYaw = damp(this.spinYaw, Math.round(this.spinYaw / (Math.PI * 2)) * Math.PI * 2, 6, dt);

    // ---- jelly springs ----
    const vel = st.vel || _ax.set(0, 0, 0);
    const ax = (vel.x - this.prevVel.x) / Math.max(dt, 1e-3);
    const az = (vel.z - this.prevVel.z) / Math.max(dt, 1e-3);
    this.prevVel.copy(vel);
    const yaw = st.yaw || 0;
    const sy = Math.sin(yaw), cy = Math.cos(yaw);
    const aF = clamp(ax * sy + az * cy, -80, 80);
    const aL = clamp(ax * cy - az * sy, -80, 80);
    const k = 150, c = 7.5;
    const tx = -aF * 0.0075, tz = aL * 0.0075;
    this.jvx += ((tx - this.jx) * k - this.jvx * c) * dt;
    this.jvz += ((tz - this.jz) * k - this.jvz * c) * dt;
    this.jx += this.jvx * dt; this.jz += this.jvz * dt;
    this.jx = clamp(this.jx, -0.45, 0.45); this.jz = clamp(this.jz, -0.45, 0.45);
    this.sqv += (-this.sq * 260 - this.sqv * 11) * dt;
    this.sq += this.sqv * dt;
    this.sq = clamp(this.sq, -0.3, 0.3);

    // ---- blend pose ----
    const p = this.pose;
    for (const key of KEYS) p[key] = damp(p[key], P[key], rate, dt);

    const B = this.b;
    B.pelvis.position.y = B.pelvis.userData.rest.y + p.pY;
    B.pelvis.rotation.set(p.pX, p.pRY, p.pZ);
    const sqY = 1 + this.sq * 0.8, sqXZ = 1 - this.sq * 0.45;
    B.body.scale.set(sqXZ, sqY, sqXZ);
    B.spine.rotation.set(p.sX + this.jx * 0.55, p.sY, p.sZ + this.jz * 0.55);
    B.head.rotation.set(p.hX + this.jx * 0.9, p.hY, p.hZ + this.jz * 0.9);
    // arms (L = +x side, R = -x side)
    B.armL.rotation.set(p.aLx, -p.aLy, p.aLz);
    B.armR.rotation.set(p.aRx, p.aRy, -p.aRz);
    B.foreL.rotation.set(0, -p.fLy, p.fLz);
    B.foreR.rotation.set(0, p.fRy, -p.fRz);
    B.handL.rotation.set(p.hLx, 0, p.hLz);
    B.handR.rotation.set(p.hRx, 0, -p.hRz);
    B.thighL.rotation.set(-p.tLx, 0, p.tLz);
    B.thighR.rotation.set(-p.tRx, 0, p.tRz);
    B.shinL.rotation.x = p.sLx; B.shinR.rotation.x = p.sRx;
    B.footL.rotation.x = p.ftLx - p.sLx * 0.5; B.footR.rotation.x = p.ftRx - p.sRx * 0.5;

    // ---- root orientation: yaw + pitch (dive) + tumble ----
    this.pitch = damp(this.pitch, pitchTarget, mode === 'getup' ? 30 : 10, dt);
    if (mode === 'tumble') {
      _q.setFromAxisAngle(this.tumbleAxis, this.tumbleSpeed * dt);
      this.tumbleQ.premultiply(_q);
      this.tumbleSpeed = damp(this.tumbleSpeed, 4, 1.5, dt);
    } else {
      this.tumbleQ.slerp(_q.identity(), 1 - Math.exp(-10 * dt));
    }
    _qy.setFromAxisAngle(_ax.set(0, 1, 0), yaw + this.spinYaw);
    _q.setFromAxisAngle(_ax.set(1, 0, 0), this.pitch);
    this.tilt.quaternion.copy(this.tumbleQ).multiply(_qy).multiply(_q);

    // ---- face ----
    this.blinkT -= dt;
    if (this.blinkT <= 0) { this.blinking = 0.14; this.blinkT = 1.8 + Math.random() * 3.5; }
    let blink = 0;
    if (this.blinking > 0) { this.blinking -= dt; blink = Math.sin(clamp(1 - this.blinking / 0.14, 0, 1) * Math.PI); }
    this.lookT -= dt;
    if (this.lookT <= 0) {
      this.lookT = 0.6 + Math.random() * 2.2;
      this.lookTgt.set((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.5);
      if (mode === 'run' && sp > 2) this.lookTgt.multiplyScalar(0.4);
    }
    this.look.lerp(this.lookTgt, 1 - Math.exp(-14 * dt));
    this.dizzy = Math.max(0, this.dizzy - dt);
    this.hit = Math.max(0, this.hit - dt * 4);
    this.mouth = damp(this.mouth, mouth, 14, dt);
    this.happy = damp(this.happy, happy, 10, dt);
    this.angry = damp(this.angry, angry, 10, dt);
    const u = this.u;
    u.uTime.value = t;
    u.uBlink.value = clamp(Math.max(blink, blinkBias), 0, 1) * (1 - this.happy * 0.6);
    u.uHappy.value = this.happy;
    u.uAngry.value = this.angry;
    u.uMouth.value = this.mouth;
    u.uDizzy.value = this.dizzy > 0.2 && mode !== 'celebrate' ? 1 : 0;
    u.uHit.value = this.hit;
    u.uLook.value.copy(this.look);

    // accessory animation
    for (const a of this.acc) {
      for (const ch of a.children) {
        if (ch.userData.spin) ch.rotation.y += dt * ch.userData.spin * (0.4 + spN);
        if (ch.userData.float) ch.position.y = ch.userData.baseY + Math.sin(t * 2.5) * 0.02;
      }
    }
  }
}
