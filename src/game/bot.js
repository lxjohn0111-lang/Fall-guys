// Bot brain: path following, gap/landing checks, hazard reactions, waiting on moving platforms, mistakes.
import * as THREE from 'three';
import { lerp, clamp, rand } from '../core/utils.js';

const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _o = new THREE.Vector3();
const _dir = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);

export class Bot {
  constructor(entity, skill) {
    this.e = entity;
    this.skill = skill;
    this.wp = 0;
    this.offsets = [];
    this.think = Math.random() * 0.1;
    this.reaction = lerp(0.32, 0.06, skill);
    this.jumpAcc = lerp(0.6, 0.97, skill);
    this.stuckT = 0; this.bestProg = 0;
    this.waitT = 0;
    this.pendingJump = -1;
    this.pendingDive = -1;
    this.target = new THREE.Vector3();
    this.diveAtFinish = Math.random() < lerp(0.2, 0.75, skill);
    this.grabbiness = Math.random() * 0.6;
    this.grabT = 0;
    this.wander = new THREE.Vector3();
    this.wanderT = 0;
    this.hazardCd = 0;
    this.mood = Math.random();
    this.custom = null;
    entity.speedMul = lerp(0.8, 0.97, skill) * rand(0.97, 1.02);
  }

  resetForRound(level) {
    this.lanes = {};
    this.wp = 0; this.offsets = []; this.waitT = 0; this.stuckT = 0; this.bestProg = 0;
    this.pendingJump = -1; this.pendingDive = -1; this.grabT = 0;
    this.e.speedMul = lerp(0.8, 0.97, this.skill) * rand(0.96, 1.02);
    this.level = level;
  }

  offsetFor(i) {
    if (this.offsets[i] === undefined) this.offsets[i] = (Math.random() * 2 - 1) * lerp(0.95, 0.6, this.skill * Math.random());
    return this.offsets[i];
  }

  update(dt, level, world, others) {
    const e = this.e;
    const inp = e.input;
    if (!e.active || e.frozen || e.qualified) { inp.x = 0; inp.z = 0; inp.grab = false; return; }
    this.hazardCd -= dt;
    // scheduled actions (reaction delays)
    if (this.pendingJump >= 0) { this.pendingJump -= dt; if (this.pendingJump < 0) { inp.jumpPressed = true; } }
    if (this.pendingDive >= 0) { this.pendingDive -= dt; if (this.pendingDive < 0) { inp.divePressed = true; } }
    if (this.grabT > 0) { this.grabT -= dt; inp.grab = this.grabT > 0; }

    if (level.botThink) { level.botThink(this, dt, world, others); return; }
    if (!level.path || !level.path.length) return;

    this.think -= dt;
    if (this.think > 0) return;
    this.think = 0.06 + Math.random() * 0.04;
    const tdt = 0.08;

    // ---- path following ----
    const path = level.path;
    let i = Math.min(this.wp, path.length - 1);
    const node = path[i];
    const prev = path[Math.max(0, i - 1)];
    _dir.subVectors(node.p, prev.p); _dir.y = 0;
    if (_dir.lengthSq() < 0.01) _dir.set(0, 0, 1);
    _dir.normalize();
    const lat = _n.set(_dir.z, 0, -_dir.x);
    if (node.xFn) {
      this.target.set(node.xFn() + this.offsetFor(i) * node.w, node.p.y, node.p.z);
    } else if (node.lanes) {
      this.lanes = this.lanes || {};
      if (this.lanes[node.group] === undefined) {
        if (node.nearest) {
          let bi = 0, bd = Infinity;
          node.lanes.forEach((lx, k) => { const d = Math.abs(lx - e.pos.x) + Math.random() * 0.3; if (d < bd) { bd = d; bi = k; } });
          this.lanes[node.group] = bi;
        } else this.lanes[node.group] = Math.floor(Math.random() * node.lanes.length);
      }
      this.target.set(node.lanes[this.lanes[node.group]] + (this.offsetFor(i) * node.w), node.p.y, node.p.z);
    } else {
      const off = this.offsetFor(i) * node.w;
      this.target.copy(node.p).addScaledVector(lat, off);
    }
    // gated node (timed floors): hold on a safe spot until the node says it's safe to go
    const gated = node.gate ? !node.gate(e) : false;
    if (gated) {
      const h = node.holdAt ? node.holdAt(e) : null;
      if (h) this.target.set(h[0], node.p.y, h[1]); else this.target.copy(e.pos);
    }
    // advance when passing node plane
    _v.subVectors(e.pos, node.p);
    const along = _v.x * _dir.x + _v.z * _dir.z;
    const vertOk = e.pos.y > node.p.y - 2.5;
    const holding = node.holdUntilY !== undefined && e.pos.y < node.holdUntilY;
    const landedOk = e.grounded || along > 2.5 || !node.lanes;
    if (!holding && !gated && landedOk && ((along > -0.6 && vertOk) || (Math.hypot(_v.x, _v.z) < 1.4 && vertOk))) {
      if (this.wp < path.length - 1) this.wp++;
    }
    // progress metric
    const segLen = node.cum - prev.cum;
    const prog = prev.cum + clamp(segLen + along, 0, segLen);
    e.progress = Math.max(e.progress * 0.0 + prog, 0);
    if (prog > this.bestProg + 0.4 || gated) { this.bestProg = Math.max(this.bestProg, prog); this.stuckT = 0; } else this.stuckT += tdt;

    // steer
    _v.subVectors(this.target, e.pos); _v.y = 0;
    let dist = _v.length();
    if (dist > 0.01) _v.divideScalar(dist);
    if (gated && dist < 0.45) _v.set(0, 0, 0);
    // look ahead blend toward next node for smoother lines
    if (!gated && i + 1 < path.length && dist < 4) {
      const nn = path[i + 1];
      _o.subVectors(nn.p, e.pos); _o.y = 0; _o.normalize();
      _v.lerp(_o, 0.35).normalize();
    }
    let mx = _v.x, mz = _v.z;

    // ---- steer around active danger zones (e.g. erupting geysers) ----
    if (level.dangers && level.dangers.length) {
      for (const d of level.dangers) {
        const dx = d.x - e.pos.x, dz = d.z - e.pos.z;
        const dd = Math.hypot(dx, dz);
        if (dd > 5.5 || !d.on()) continue;
        if (Math.random() > 0.35 + this.skill * 0.65) continue;
        if (dd < d.r + 0.6) { mx = -dx / (dd || 1); mz = -dz / (dd || 1); break; }
        const along = dx * mx + dz * mz;
        if (along < -0.3) continue;
        const perp = dx * mz - dz * mx;
        if (Math.abs(perp) < d.r + 0.9) {
          const sx = perp > 0 ? -mz : mz, sz = perp > 0 ? mx : -mx;
          mx += sx * 1.4; mz += sz * 1.4;
          const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l;
        }
      }
    }

    // ---- terrain awareness ----
    if (e.grounded && e.state === 'normal') {
      const speed = Math.hypot(e.vel.x, e.vel.z);
      const look = 0.9 + speed * 0.13;
      const ahead = world.groundBelow(e.pos.x + mx * look, e.pos.y + 1.2, e.pos.z + mz * look, 5);
      const gap = !ahead || ahead.y < e.pos.y - 0.48 - 1.2;
      if (gap) {
        // check landing zone
        let landing = false;
        const reachK = 1 / Math.sqrt(Math.max(0.2, e.lastGravMul ?? 1));
        for (let d = 2.4; d <= 5.4 * reachK; d += 0.75) {
          const g = world.groundBelow(e.pos.x + mx * d, e.pos.y + 2.2 * reachK, e.pos.z + mz * d, 4.5 * reachK);
          if (g && g.y > e.pos.y - 2.4 && g.n.y > 0.6) { landing = true; break; }
        }
        if (landing || node.jump) {
          if (Math.random() < this.jumpAcc) this.queueJump(0.0);
          else this.queueJump(0.18);
          this.waitT = 0;
        } else if (node.wait !== false) {
          // wait at edge for a platform
          this.waitT += tdt;
          const patience = lerp(1.5, 4.5, this.skill);
          if (this.waitT < patience) { mx *= -0.15; mz *= -0.15; }
          else { this.queueJump(0); this.waitT = 0; }
        } else {
          // steer back toward the path line
          this.offsets[i] = (this.offsets[i] || 0) * 0.5;
        }
      } else this.waitT = 0;
      // obstacle / step ahead
      _o.set(e.pos.x, e.pos.y - 0.15, e.pos.z);
      _dir.set(mx, 0, mz);
      const hit = world.raycast(_o, _dir, 1.1, (c) => c.solid && !c.hazard);
      if (hit && hit.n.y < 0.5 && hit.n.y > -0.3) this.queueJump(0.02);
      // node-forced actions
      if (node.jump && dist < 2.2) this.queueJump(0);
      if (node.dive && dist < 3 && Math.random() < this.skill) this.queueDive(0.05);
    }

    // ---- hazards ----
    if (this.hazardCd <= 0 && e.state === 'normal') {
      const cand = world.query(e.pos, 4.5);
      for (const c of cand) {
        if (!c.hazard || !c.enabled) continue;
        const pen = c.contact(e.pos, 2.2 + this.skill * 0.6, _n, _o);
        if (pen < 0) continue;
        c.pointVel(_o, _v);
        const toward = _v.x * _n.x + _v.z * _n.z;
        const low = _o.y < e.pos.y + 0.6 && !(c.userData && c.userData.tall);
        if (toward > 0.5 && low && e.grounded) {
          if (Math.random() < this.jumpAcc) this.queueJump(this.reaction * Math.random());
          this.hazardCd = 0.7;
          break;
        } else if (toward > 1 && !low && Math.random() < this.skill * 0.5) {
          // high hazard (hammer): hesitate / step back
          mx *= -0.3; mz *= -0.3;
          this.hazardCd = 0.4;
          break;
        }
      }
    }

    // ---- finish dive ----
    if (level.finishZone && this.diveAtFinish && e.grounded) {
      const fz = level.finishPos;
      const dd = Math.hypot(fz.x - e.pos.x, fz.z - e.pos.z);
      if (dd < 5.5 && dd > 2 && Math.abs(fz.y - e.pos.y) < 1.5) this.queueDive(0);
    }
    // random speed dives on long flats
    if (!gated && e.grounded && Math.random() < 0.006 * this.skill) this.queueDive(0);

    // ---- grab others for fun ----
    if (this.grabT <= 0 && Math.random() < this.grabbiness * 0.02 && others) {
      for (const o of others) {
        if (o === e || !o.active || o.ghost) continue;
        if (Math.abs(o.pos.x - e.pos.x) < 1.2 && Math.abs(o.pos.z - e.pos.z) < 1.2) { this.grabT = 0.5 + Math.random() * 0.8; break; }
      }
    }

    // ---- unstick ----
    if (this.stuckT > 2.2) {
      this.queueJump(0);
      this.offsets[i] = (Math.random() * 2 - 1);
      this.stuckT = 0.8;
      if (Math.random() < 0.3 && this.wp > 0) this.wp--;
    }

    // ease off in low gravity so jumps don't overshoot
    if ((e.lastGravMul ?? 1) < 0.8 && (e.lastGravMul ?? 1) > 0.05) { mx *= 0.7; mz *= 0.7; }
    inp.x = mx; inp.z = mz;
  }

  // react to nearby moving hazards (used by arena brains): jump based on time-to-impact
  hazardReact(world) {
    const e = this.e;
    if (this.hazardCd > 0 || e.state !== 'normal' || !e.grounded) return false;
    const R = 3.6;
    const cand = world.query(e.pos, 6);
    for (const c of cand) {
      if (!c.hazard || !c.enabled) continue;
      const pen = c.contact(e.pos, R, _n, _o);
      if (pen < 0) continue;
      const dist = R - pen;
      c.pointVel(_o, _v);
      const toward = _v.x * _n.x + _v.z * _n.z;
      if (toward < 0.6) continue;
      if (_o.y > e.pos.y + 0.7 || (c.userData && c.userData.tall)) continue;
      const tti = (dist - 0.5) / toward;
      const err = (Math.random() - 0.5) * ((1 - this.skill) * 0.25 + toward * 0.025);
      if (tti < 0.22 + err) {
        if (Math.random() < this.jumpAcc) this.queueJump(0);
        this.hazardCd = 0.55;
        return true;
      }
    }
    return false;
  }

  // keep away from edges: returns true if steering was reversed
  edgeAvoid(world, look = 1.3) {
    const e = this.e;
    const ix = e.input.x, iz = e.input.z;
    const l = Math.hypot(ix, iz);
    if (l < 0.1 || !e.grounded) return false;
    const g = world.groundBelow(e.pos.x + (ix / l) * look, e.pos.y + 1, e.pos.z + (iz / l) * look, 3);
    if (!g || g.y < e.pos.y - 1.6) {
      if (Math.random() < 0.35 + this.skill * 0.6) { e.input.x = -ix * 0.6; e.input.z = -iz * 0.6; this.wanderT = 0; return true; }
    }
    return false;
  }

  queueJump(delay) { if (this.pendingJump < 0) this.pendingJump = delay; }
  queueDive(delay) { if (this.pendingDive < 0) this.pendingDive = delay; }

  // Generic wander behaviour for arena rounds
  wanderIn(center, radius, dt, avoidFn) {
    const e = this.e;
    this.wanderT -= dt;
    if (this.wanderT <= 0 || e.pos.distanceTo(this.wander) < 1.2) {
      this.wanderT = 1 + Math.random() * 2.5;
      for (let k = 0; k < 8; k++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * radius;
        this.wander.set(center.x + Math.cos(a) * r, center.y, center.z + Math.sin(a) * r);
        if (!avoidFn || avoidFn(this.wander)) break;
      }
    }
    _v.subVectors(this.wander, e.pos); _v.y = 0;
    const l = _v.length();
    if (l > 0.3) _v.divideScalar(l); else _v.set(0, 0, 0);
    const slow = l < 2 ? 0.5 : 1;
    e.input.x = _v.x * slow; e.input.z = _v.z * slow;
  }
}

// helper: compute cumulative distances for a path
export function preparePath(nodes) {
  let cum = 0;
  for (let i = 0; i < nodes.length; i++) {
    if (i > 0) cum += nodes[i].p.distanceTo(nodes[i - 1].p);
    nodes[i].cum = cum;
  }
  return nodes;
}

export const _DOWN = DOWN;
