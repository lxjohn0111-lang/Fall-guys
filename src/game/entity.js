// Character entity: controller physics + Wobbler visual
import * as THREE from 'three';
import { Wobbler, FOOT_OFFSET } from '../char/wobbler.js';
import { clamp, angleLerp } from '../core/utils.js';

export const PHYS = {
  maxSpeed: 7.4,
  accelGround: 58,
  accelAir: 19,
  gravity: 30,
  jumpV: 10.6,
  diveSpeed: 11.2,
  diveUp: 5.4,
  radius: 0.48,
  topOffset: 0.64,
  topRadius: 0.4,
};

const UP = new THREE.Vector3(0, 1, 0);
const _n = new THREE.Vector3();
const _p = new THREE.Vector3();
const _sv = new THREE.Vector3();
const _rel = new THREE.Vector3();
const _c = new THREE.Vector3();
const _d = new THREE.Vector3();
const _down = new THREE.Vector3(0, -1, 0);

export class Entity {
  constructor({ id, name, skin, isPlayer = false }) {
    this.id = id; this.name = name; this.isPlayer = isPlayer;
    this.wob = new Wobbler(skin);
    this.skinId = skin;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.state = 'normal';
    this.timer = 0;
    this.grounded = false; this.wasGrounded = false;
    this.groundCol = null; this.groundN = new THREE.Vector3(0, 1, 0); this.groundVel = new THREE.Vector3();
    this.coyote = 0; this.jumpBuf = 0; this.diveCd = 0; this.knockCd = 0; this.grabCd = 0;
    this.input = { x: 0, z: 0, jump: false, jumpPressed: false, divePressed: false, grab: false };
    this.holding = null; this.heldBy = null; this.grabTimer = 0;
    this.active = true; this.visible = true; this.ghost = false;
    this.qualified = false; this.eliminated = false; this.finishOrder = 0;
    this.checkpoint = { pos: new THREE.Vector3(), yaw: 0 };
    this.score = 0; this.progress = 0;
    this.speedMul = 1;
    this.slideT = 0; this.getupT = 0;
    this.airTime = 0; this.lastVy = 0;
    this.emote = 'cheer';
    this.onEvent = null;
    this.bot = null;
    this.frozen = false;
    this.lastSafe = new THREE.Vector3();
    this.contactCols = new Set();
    this.windForce = new THREE.Vector3();
    this.slipperyGround = false;
    this.groundTag = '';
  }

  setSkin(id) { this.skinId = id; this.wob.setSkin(id); }

  place(pos, yaw = 0) {
    this.pos.copy(pos);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.state = 'normal';
    this.timer = 0;
    this.grounded = false;
    this.releaseGrab();
    this.checkpoint.pos.copy(pos); this.checkpoint.yaw = yaw;
    this.wob.tumbleQ.identity(); this.wob.pitch = 0;
    this.syncVisual(0);
  }

  emit(name, data) { if (this.onEvent) this.onEvent(this, name, data); }

  releaseGrab() {
    if (this.holding) { this.holding.heldBy = null; this.holding = null; }
    if (this.heldBy) { this.heldBy.holding = null; this.heldBy = null; }
  }

  knock(dir, strength, up = 0.35, surfVel = null) {
    if (this.knockCd > 0 || this.ghost) return;
    this.releaseGrab();
    _d.copy(dir); _d.y = 0;
    if (_d.lengthSq() < 1e-4) _d.set(Math.random() - 0.5, 0, Math.random() - 0.5);
    _d.normalize();
    this.vel.copy(_d).multiplyScalar(strength);
    if (surfVel) { this.vel.x += surfVel.x * 0.35; this.vel.z += surfVel.z * 0.35; }
    const hs = Math.hypot(this.vel.x, this.vel.z), cap = strength * 1.15;
    if (hs > cap) { this.vel.x *= cap / hs; this.vel.z *= cap / hs; }
    this.vel.y = Math.max(this.vel.y, strength * up + 2.5);
    this.state = 'tumble';
    this.timer = 0.75 + Math.min(0.6, strength * 0.025);
    this.knockCd = 0.6;
    this.grounded = false;
    const axis = _c.crossVectors(UP, _d);
    this.wob.startTumble(axis, 9 + strength * 0.4);
    this.wob.bump();
    this.emit('knock', { strength });
  }

  // ---------- main physics step ----------
  step(dt, world) {
    if (!this.active) return;
    const inp = this.input;
    this.knockCd -= dt; this.diveCd -= dt; this.grabCd -= dt; this.jumpBuf -= dt;
    this.coyote = this.grounded ? 0.12 : this.coyote - dt;
    if (inp.jumpPressed) { this.jumpBuf = 0.13; inp.jumpPressed = false; }

    const st = this.state;
    const frozen = this.frozen;
    const canCtrl = !frozen && (st === 'normal');
    const gv = this.groundVel;

    // ---- horizontal control ----
    if (canCtrl) {
      let maxS = PHYS.maxSpeed * this.speedMul;
      if (this.holding) maxS *= 0.55;
      if (this.heldBy) maxS *= 0.3;
      if (inp.grab && !this.holding) maxS *= 0.8;
      const ix = inp.x, iz = inp.z;
      const il = Math.hypot(ix, iz);
      let tx = ix * maxS, tz = iz * maxS;
      const baseX = this.grounded ? gv.x : 0, baseZ = this.grounded ? gv.z : 0;
      let rx = this.vel.x - baseX, rz = this.vel.z - baseZ;
      // airborne: keep extra momentum (bounce pads, dives) when steering along it
      if (!this.grounded && il > 0.1) {
        const rl = Math.hypot(rx, rz);
        if (rl > maxS) {
          const align = Math.max(0, (ix * rx + iz * rz) / (il * rl));
          const k = Math.max(maxS, rl * align);
          tx = (ix / il) * k * Math.min(1, il); tz = (iz / il) * k * Math.min(1, il);
        }
      }
      let acc = this.grounded ? (this.slipperyGround ? 9 : PHYS.accelGround) : PHYS.accelAir;
      // allow keeping extra momentum in air (e.g. after a bounce pad or dive)
      let dx = tx - rx, dz = tz - rz;
      const dl = Math.hypot(dx, dz);
      const maxDv = acc * dt;
      if (dl > maxDv) { dx *= maxDv / dl; dz *= maxDv / dl; }
      rx += dx; rz += dz;
      this.vel.x = rx + baseX; this.vel.z = rz + baseZ;
      if (il > 0.1) {
        const targetYaw = Math.atan2(ix, iz);
        this.yaw = angleLerp(this.yaw, targetYaw, 1 - Math.exp(-(this.grounded ? 15 : 8) * dt));
      }
      // jump
      if (this.jumpBuf > 0 && this.coyote > 0 && !this.heldBy) {
        this.vel.y = PHYS.jumpV + Math.max(0, gv.y * 0.8);
        this.grounded = false; this.coyote = 0; this.jumpBuf = 0;
        this.wob.jump();
        this.emit('jump');
      }
      // dive
      if (inp.divePressed && this.diveCd <= 0 && !this.heldBy) {
        inp.divePressed = false;
        this.releaseGrab();
        let dirx = Math.sin(this.yaw), dirz = Math.cos(this.yaw);
        if (il > 0.2) { dirx = ix / il; dirz = iz / il; this.yaw = Math.atan2(dirx, dirz); }
        const hs = Math.max(PHYS.diveSpeed * Math.min(1.05, this.speedMul + 0.05), Math.hypot(rx, rz) * 1.05);
        this.vel.x = dirx * hs + baseX * 0.6; this.vel.z = dirz * hs + baseZ * 0.6;
        this.vel.y = this.grounded ? PHYS.diveUp : Math.max(this.vel.y * 0.4 + 2.5, 2.5);
        this.state = 'dive'; this.timer = 0;
        this.grounded = false;
        this.emit('dive');
      }
      // grab
      if (inp.grab && !this.holding && this.grabCd <= 0 && this.nearby) {
        const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
        for (const o of this.nearby) {
          if (o === this || !o.active || o.ghost || o.heldBy || o.state === 'tumble') continue;
          const ox = o.pos.x - this.pos.x, oz = o.pos.z - this.pos.z, oy = o.pos.y - this.pos.y;
          const d = Math.hypot(ox, oz);
          if (d < 1.35 && Math.abs(oy) < 0.9 && (ox * fx + oz * fz) / (d || 1) > 0.35) {
            this.holding = o; o.heldBy = this; this.grabTimer = 1.8;
            this.emit('grab', { target: o });
            break;
          }
        }
      }
    } else if (st === 'dive') {
      // light steering in dive
      this.timer += dt;
    } else if (st === 'slide') {
      this.slideT += dt;
      const fr = 13 * dt;
      _rel.set(this.vel.x - gv.x, 0, this.vel.z - gv.z);
      const l = _rel.length();
      if (l > 0) _rel.multiplyScalar(Math.max(0, l - fr) / l);
      this.vel.x = _rel.x + gv.x; this.vel.z = _rel.z + gv.z;
      if ((this.slideT > 0.35 && l < 2.5) || this.slideT > 0.9) { this.state = 'getup'; this.getupT = 0; }
      if (inp.jumpPressed || this.jumpBuf > 0) { if (this.slideT > 0.15) { this.state = 'getup'; this.getupT = 0.4; } }
    } else if (st === 'getup') {
      this.getupT += dt / 0.3;
      _rel.set(this.vel.x - gv.x, 0, this.vel.z - gv.z).multiplyScalar(Math.exp(-8 * dt));
      this.vel.x = _rel.x + gv.x; this.vel.z = _rel.z + gv.z;
      if (this.getupT >= 1) { this.state = 'normal'; this.diveCd = 0.15; }
    } else if (st === 'tumble') {
      this.timer -= dt;
      if (this.grounded) {
        _rel.set(this.vel.x - gv.x, 0, this.vel.z - gv.z).multiplyScalar(Math.exp(-3.5 * dt));
        this.vel.x = _rel.x + gv.x; this.vel.z = _rel.z + gv.z;
        if (this.timer <= 0) { this.state = 'getup'; this.getupT = 0; }
      }
    }
    if (frozen) {
      this.vel.x *= Math.exp(-10 * dt); this.vel.z *= Math.exp(-10 * dt);
    }

    // grab maintenance
    if (this.holding) {
      this.grabTimer -= dt;
      const o = this.holding;
      const d = this.pos.distanceTo(o.pos);
      if (!inp.grab || this.grabTimer <= 0 || d > 1.9 || this.state !== 'normal' || !o.active) {
        this.releaseGrab(); this.grabCd = 0.5;
      } else {
        // tug the held one
        _d.subVectors(this.pos, o.pos); _d.y = 0;
        o.vel.addScaledVector(_d, dt * 14);
        o.vel.x *= Math.exp(-4 * dt); o.vel.z *= Math.exp(-4 * dt);
      }
    }

    // wind / forces
    if (this.windForce.lengthSq() > 0) {
      const mul = this.state === 'tumble' ? 1.2 : this.grounded ? 1 : 0.8;
      this.vel.addScaledVector(this.windForce, dt * mul);
      this.windForce.set(0, 0, 0);
    }

    // safety clamp
    const hv = Math.hypot(this.vel.x, this.vel.z);
    if (hv > 32) { this.vel.x *= 32 / hv; this.vel.z *= 32 / hv; }
    if (this.vel.y > 30) this.vel.y = 30;
    // gravity (zones can scale it: low gravity, tractor beams)
    const gm = this.gravMul ?? 1;
    this.vel.y -= PHYS.gravity * gm * dt;
    if (this.vel.y < -36) this.vel.y = -36;
    this.lastGravMul = gm;
    this.gravMul = 1;
    this.lastVy = this.vel.y;

    // integrate
    this.pos.addScaledVector(this.vel, dt);

    // collisions
    this.collide(world, dt);

    if (!this.grounded) this.airTime += dt; else this.airTime = 0;
  }

  collide(world, dt) {
    this.wasGrounded = this.grounded;
    const prevVy = this.lastVy;
    this.grounded = false;
    this.groundCol = null;
    this.slipperyGround = false;
    const low = this.state === 'dive' || this.state === 'slide';
    const cand = world.query(this.pos, 3.5);
    let jumpedThisStep = this.vel.y > 1;
    let gvSet = false;
    for (let iter = 0; iter < 2; iter++) {
      for (let ci = 0; ci < cand.length; ci++) {
        const col = cand[ci];
        if (!col.enabled) continue;
        // knocked-down Wobblers pass through hazards so sweepers don't plow them along
        if (col.hazard && (this.state === 'tumble' || this.state === 'getup')) continue;
        for (let si = 0; si < (low ? 1 : 2); si++) {
          const off = si === 0 ? 0 : PHYS.topOffset;
          const r = si === 0 ? PHYS.radius : PHYS.topRadius;
          _c.set(this.pos.x, this.pos.y + off, this.pos.z);
          const br = col.boundR + r;
          if (_c.distanceToSquared(col.pos) > br * br) continue;
          const pen = col.contact(_c, r, _n, _p);
          if (pen < 0) continue;
          if (!col.solid) {
            if (iter === 0 && col.onContact) col.onContact(this, _n, col);
            continue;
          }
          this.pos.addScaledVector(_n, pen);
          col.pointVel(_p, _sv);
          _rel.subVectors(this.vel, _sv);
          const vn = _rel.dot(_n);
          if (vn < 0) _rel.addScaledVector(_n, -vn * (1 + col.bounce));
          // surface friction for ground contacts on slopes: keep tangential
          this.vel.addVectors(_rel, _sv);
          if (_n.y > 0.55 && si === 0) {
            this.grounded = true;
            this.groundCol = col;
            this.groundN.copy(_n);
            this.groundVel.copy(_sv);
            this.groundTag = col.tag;
            gvSet = true;
            if (col.slippery) this.slipperyGround = true;
            if (col.bouncePad && iter === 0 && !this._bouncedThisStep) {
              this.vel.y = col.bouncePad;
              if (col.userData.push) { this.vel.x += col.userData.push.x; this.vel.z += col.userData.push.z; }
              this.grounded = false;
              this._bouncedThisStep = true;
              this.wob.bounce();
              if (this.state === 'dive' || this.state === 'slide') this.state = 'normal';
              this.emit('bounce', { col });
            }
          }
          if (col.knock && iter === 0 && Math.abs(_n.y) < 0.8 && this.knockCd <= 0) {
            _d.copy(_n);
            this.knock(_d, col.knock, col.knockUp, _sv);
          }
          if (col.onContact && iter === 0) col.onContact(this, _n, col);
        }
      }
    }
    this._bouncedThisStep = false;

    // stick to ground when walking down slopes / descending platforms
    if (!this.grounded && this.wasGrounded && !jumpedThisStep && this.vel.y <= 0.5 && this.state !== 'tumble') {
      const hit = world.raycast(_c.set(this.pos.x, this.pos.y, this.pos.z), _down, PHYS.radius + 0.35, (c) => c.solid);
      if (hit && hit.n.y > 0.55) {
        this.pos.y -= hit.t - PHYS.radius;
        this.grounded = true;
        this.groundCol = hit.col;
        this.groundN.copy(hit.n);
        hit.col.pointVel(_c.copy(this.pos), this.groundVel);
        gvSet = true;
        if (this.vel.y > this.groundVel.y) this.vel.y = Math.min(this.vel.y, this.groundVel.y);
      }
    }
    if (!gvSet) this.groundVel.multiplyScalar(Math.exp(-6 * dt));

    if (this.grounded) {
      if (this.groundCol && this.groundCol.angVel.y !== 0 && this.state === 'normal') this.yaw += this.groundCol.angVel.y * dt;
      if (!this.wasGrounded) {
        const impact = Math.max(0, -prevVy + this.groundVel.y);
        this.wob.land(impact);
        if (impact > 6) this.emit('land', { impact });
        if (this.state === 'dive') { this.state = 'slide'; this.slideT = 0; }
      }
      if (this.groundN.y > 0.8 && this.state === 'normal') this.lastSafe.copy(this.pos);
    }
  }

  // entity vs entity push
  static collidePair(a, b) {
    if (a.ghost || b.ghost || !a.active || !b.active) return;
    const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, dy = (b.pos.y - a.pos.y);
    if (Math.abs(dy) > 1.2) return;
    const R = 0.86;
    const d2 = dx * dx + dz * dz + dy * dy * 0.6;
    if (d2 >= R * R || d2 < 1e-6) return;
    const d = Math.sqrt(d2);
    const nx = dx / d, nz = dz / d, ny = dy * 0.6 / d;
    const pen = (R - d) * 0.5;
    a.pos.x -= nx * pen; a.pos.z -= nz * pen;
    b.pos.x += nx * pen; b.pos.z += nz * pen;
    if (Math.abs(ny) > 0.6) {
      // standing on someone's head
      if (ny > 0) { b.pos.y += pen; if (b.vel.y < 0) { b.vel.y = 0; b.grounded = true; b.coyote = 0.12; } }
      else { a.pos.y += pen; if (a.vel.y < 0) { a.vel.y = 0; a.grounded = true; a.coyote = 0.12; } }
    }
    const rvx = b.vel.x - a.vel.x, rvz = b.vel.z - a.vel.z;
    const vn = rvx * nx + rvz * nz;
    if (vn < 0) {
      const j = -vn * 0.6;
      a.vel.x -= nx * j; a.vel.z -= nz * j;
      b.vel.x += nx * j; b.vel.z += nz * j;
      // diving into someone knocks them over
      if (a.state === 'dive' && -vn > 6 && b.state === 'normal') b.knock(new THREE.Vector3(nx, 0, nz), 7, 0.3);
      else if (b.state === 'dive' && -vn > 6 && a.state === 'normal') a.knock(new THREE.Vector3(-nx, 0, -nz), 7, 0.3);
      else if (-vn > 9) { a.wob.bump(); b.wob.bump(); a.emit('bumpOther', { other: b }); }
    }
  }

  animMode() {
    if (this.frozen) return this.grounded ? 'idle' : 'air';
    switch (this.state) {
      case 'normal':
        if (this.heldBy) return 'held';
        if (this.holding || this.input.grab) return 'grab';
        if (!this.grounded && this.airTime > 0.06) return 'air';
        return 'run';
      case 'dive': return 'dive';
      case 'slide': return 'slide';
      case 'getup': return 'getup';
      case 'tumble': return 'tumble';
      case 'celebrate': return 'celebrate';
      case 'sad': return 'sad';
      default: return 'idle';
    }
  }

  syncVisual(dt, opts = {}) {
    const w = this.wob;
    w.root.position.copy(this.pos);
    w.root.visible = this.visible;
    if (!this.visible || dt <= 0) return;
    const gv = this.groundVel;
    const sp = this.grounded ? Math.hypot(this.vel.x - gv.x, this.vel.z - gv.z) : Math.hypot(this.vel.x, this.vel.z);
    w.update(dt, {
      mode: this.animMode(), speed: sp, maxSpeed: PHYS.maxSpeed, grounded: this.grounded, vy: this.vel.y,
      vel: this.vel, yaw: this.yaw, emote: this.emote, getupT: this.getupT,
      footstep: opts.footstep, onStep: opts.onStep,
    });
  }
}

export { FOOT_OFFSET };
