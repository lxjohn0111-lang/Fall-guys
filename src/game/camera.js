// Third-person follow camera with orbit, collision, shake, intro fly-throughs and spectating
import * as THREE from 'three';
import { clamp, damp, angleLerp } from '../core/utils.js';
import { G } from '../core/globals.js';

const _v = new THREE.Vector3();
const _d = new THREE.Vector3();

export class CameraRig {
  constructor(camera) {
    this.cam = camera;
    this.yaw = 0; this.pitch = 0.32; this.dist = 7.4;
    this.targetDist = 7.4;
    this.target = new THREE.Vector3();
    this.lookAt = new THREE.Vector3();
    this.pos = new THREE.Vector3(0, 5, -8);
    this.mode = 'follow';
    this.follow = null;
    this.shake = 0;
    this.fovKick = 0;
    this.path = null; this.pathT = 0; this.pathDur = 1;
    this.orbitT = 0;
    this.lastLook = 0;
    this.world = null;
  }

  setFollow(entity, snap = false) {
    this.mode = 'follow';
    this.follow = entity;
    if (snap && entity) {
      this.target.copy(entity.pos).add(_v.set(0, 1.1, 0));
      this.lookAt.copy(this.target);
      this._computeDesired(_d);
      this.pos.copy(_d);
    }
  }

  setYaw(y, pitch = 0.32) { this.yaw = y; this.pitch = pitch; }

  playPath(points, looks, duration, onDone) {
    this.mode = 'path';
    this.path = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    this.lookPath = new THREE.CatmullRomCurve3(looks, false, 'centripetal');
    this.pathT = 0; this.pathDur = duration; this.onPathDone = onDone;
  }

  orbit(center, radius = 6, height = 2.5, speed = 0.3) {
    this.mode = 'orbit';
    this.orbitCenter = center.clone(); this.orbitR = radius; this.orbitH = height; this.orbitSpeed = speed;
  }

  addShake(a) { if (G.save && !G.save.data.settings.shake) return; this.shake = Math.min(1, this.shake + a); }

  _computeDesired(out) {
    const cp = Math.cos(this.pitch);
    out.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp).multiplyScalar(this.dist).add(this.target);
    return out;
  }

  forward() { return _v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }

  update(dt, input) {
    const cam = this.cam;
    if (this.mode === 'path') {
      this.pathT += dt / this.pathDur;
      const k = clamp(this.pathT, 0, 1);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      this.path.getPoint(e, this.pos);
      this.lookPath.getPoint(e, this.lookAt);
      cam.position.copy(this.pos);
      cam.lookAt(this.lookAt);
      if (this.pathT >= 1 && this.onPathDone) { const f = this.onPathDone; this.onPathDone = null; f(); }
      return;
    }
    if (this.mode === 'orbit') {
      this.orbitT += dt * this.orbitSpeed;
      const c = this.orbitCenter;
      _d.set(c.x + Math.sin(this.orbitT) * this.orbitR, c.y + this.orbitH, c.z + Math.cos(this.orbitT) * this.orbitR);
      this.pos.lerp(_d, 1 - Math.exp(-3 * dt));
      cam.position.copy(this.pos);
      this.lookAt.lerp(c, 1 - Math.exp(-5 * dt));
      cam.lookAt(this.lookAt);
      return;
    }
    // follow
    const e = this.follow;
    if (input) {
      const l = input.consumeLook();
      const sens = (G.save ? G.save.data.settings.sens : 1) * 0.0032;
      const inv = G.save && G.save.data.settings.invertY ? -1 : 1;
      if (Math.abs(l.x) + Math.abs(l.y) > 0.01) this.lastLook = 0; else this.lastLook += dt;
      this.yaw -= l.x * sens;
      this.pitch = clamp(this.pitch + l.y * sens * 0.8 * inv, -0.25, 1.2);
      if (input.wheel) this.targetDist = clamp(this.targetDist + input.wheel * 0.8, 4.5, 12);
      // gentle auto-align for touch / gamepad players while running
      if ((input.usingTouch || input.usingPad) && e && this.lastLook > 1.2) {
        const sp = Math.hypot(e.vel.x, e.vel.z);
        if (sp > 3 && input.move.y > 0.3) this.yaw = angleLerp(this.yaw, Math.atan2(e.vel.x, e.vel.z), 1 - Math.exp(-0.9 * dt));
      }
    }
    this.dist = damp(this.dist, this.targetDist, 6, dt);
    if (e) {
      const ty = e.pos.y + 1.05;
      _v.set(e.pos.x, ty, e.pos.z);
      // lazy vertical follow while airborne
      const vy = e.grounded ? 14 : 5;
      this.target.x = damp(this.target.x, _v.x, 18, dt);
      this.target.z = damp(this.target.z, _v.z, 18, dt);
      this.target.y = damp(this.target.y, _v.y, vy, dt);
      if (Math.abs(this.target.y - _v.y) > 6) this.target.y = _v.y;
    }
    this._computeDesired(_d);
    // collision: pull camera in if blocked
    if (this.world) {
      _v.subVectors(_d, this.target);
      const len = _v.length();
      _v.divideScalar(len);
      const hit = this.world.raycast(this.target, _v, len, (c) => c.solid && !c.hazard);
      if (hit && hit.t < len) _d.copy(this.target).addScaledVector(_v, Math.max(1.2, hit.t - 0.4));
    }
    this.pos.lerp(_d, 1 - Math.exp(-16 * dt));
    cam.position.copy(this.pos);
    if (this.shake > 0) {
      const s = this.shake * this.shake * 0.35;
      cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; cam.position.z += (Math.random() - 0.5) * s;
      this.shake = Math.max(0, this.shake - dt * 2.2);
    }
    this.lookAt.copy(this.target);
    cam.lookAt(this.lookAt);
    // fov kick for speed
    const base = window.innerWidth / window.innerHeight < 1 ? 74 : 62;
    let kick = 0;
    if (e) { const sp = Math.hypot(e.vel.x, e.vel.z); kick = clamp((sp - 7) * 1.2, 0, 8); }
    this.fovKick = damp(this.fovKick, kick, 4, dt);
    const fov = base + this.fovKick;
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
}
