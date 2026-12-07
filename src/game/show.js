// Show manager: rounds, qualification, elimination, spectating, rewards
import * as THREE from 'three';
import { G } from '../core/globals.js';
import { Entity } from './entity.js';
import { Bot } from './bot.js';
import { Level } from '../levels/kit.js';
import { LEVELS, ROUND_POOLS } from '../levels/index.js';
import { randomSkinId, SKIN_MAP, LEVEL_REWARDS } from '../char/skins.js';
import { clamp, pick, shuffle, rand } from '../core/utils.js';
import { CG } from '../core/sdk.js';
import { botDifficulty, updateDifficulty } from './retention.js';

const SYL1 = ['Jelly', 'Wobble', 'Squish', 'Bloop', 'Gummy', 'Bouncy', 'Mochi', 'Puddin', 'Fizzy', 'Sir', 'Lady', 'Captain', 'Tiny', 'Mega', 'Sticky', 'Sugar', 'Noodle', 'Pickle', 'Waffle', 'Bubbles', 'Dizzy', 'Turbo', 'Sneaky', 'Lil', 'Big', 'Silly', 'Gooey', 'Fluffy', 'Pudding', 'Taffy'];
const SYL2 = ['Bean', 'Blob', 'Drop', 'Pop', 'Wob', 'Splat', 'Boop', 'Toes', 'Belly', 'Muffin', 'Socks', 'Pants', 'King', 'Queen', 'Master', 'Nugget', 'Bun', 'Dash', 'Zoom', 'Flop', 'Jiggle', 'Sprout', 'Sauce', 'Cake', 'Bloop', 'Chomp', 'Puff', 'Bonk'];
function botName() {
  const r = Math.random();
  const a = pick(SYL1), b = pick(SYL2);
  if (r < 0.35) return `${a}${b}${Math.floor(Math.random() * 99)}`;
  if (r < 0.6) return `${a}_${b}`;
  if (r < 0.8) return `x${a}${b}x`;
  return `${a}${b}`;
}

// Pick among the maps that were played longest ago (never-played first); a little randomness keeps the order fresh.
export function freshPick(ids, played = {}) {
  if (!ids.length) return null;
  const ranked = ids.map((id) => ({ id, seq: played[id] ?? -1, r: Math.random() })).sort((a, b) => (a.seq - b.seq) || (a.r - b.r));
  const k = Math.max(1, Math.ceil(ranked.length * 0.3));
  return ranked[Math.floor(Math.random() * k)].id;
}

const SUBSTEP = 1 / 120;
const _v = new THREE.Vector3();

export class Show {
  constructor() {
    this.entities = [];
    this.bots = [];
    this.player = null;
    this.level = null;
    this.phase = 'none';
    this.phaseT = 0;
    this.roundT = 0;
    this.roundIdx = 0;
    this.plan = [];
    this.history = [];
    this.spectate = null;
    this.qualifiedCount = 0;
    this.eliminatedThisRound = 0;
    this.timeScale = 1;
    this.N = G.isMobile ? 32 : 40;
    this.rewards = null;
    this.firstShow = true;
    this.active = false;
  }

  createMarker() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb000', emissiveIntensity: 0.9, roughness: 0.3 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.5, 4), mat);
    cone.rotation.x = Math.PI; cone.rotation.y = Math.PI / 4;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 8, 20), mat);
    ring.position.y = 0.42; ring.rotation.x = Math.PI / 2;
    g.add(cone, ring);
    g.visible = false;
    G.scene.add(g);
    this.marker = g;
  }

  createEntities() {
    const save = G.save.data;
    this.createMarker();
    for (let i = 0; i < this.N; i++) {
      const isPlayer = i === 0;
      const e = new Entity({ id: i, name: isPlayer ? 'You' : botName(), skin: isPlayer ? save.skin : randomSkinId(), isPlayer });
      e.onEvent = (ent, name, data) => this.onEntityEvent(ent, name, data);
      if (!isPlayer) { e.bot = new Bot(e, Math.min(1, Math.max(0, rand(0.15, 1.0) * rand(0.7, 1.15)))); this.bots.push(e.bot); }
      G.scene.add(e.wob.root);
      e.wob.root.visible = false;
      this.entities.push(e);
    }
    this.player = this.entities[0];
  }

  // ---------- show lifecycle ----------
  startShow(opts = {}) {
    const save = G.save.data;
    this.active = true;
    this.history = [];
    this.roundIdx = 0;
    this.rewards = { xp: 0, coins: 0, crowns: 0, rounds: 0, qualified: 0, won: false, reachedFinal: false, roundNames: [] };
    this.reviveUsed = false;
    // bots scale with how the player has been doing (new players get gentler crowds)
    const diff = botDifficulty();
    for (const e of this.entities) {
      e.eliminated = false; e.qualified = false; e.score = 0;
      if (!e.isPlayer) {
        e.setSkin(randomSkinId());
        e.name = botName();
        e.bot.skill = Math.min(1, Math.max(0, rand(0.1, 1.0) * rand(0.75, 1.15) * diff));
      }
    }
    this.player.setSkin(save.skin);
    // plan rounds from the least recently played maps, so the same map almost never comes up twice in a row
    const used = new Set();
    const take = (pool) => { const id = freshPick(pool.filter((x) => !used.has(x)), save.played); used.add(id); return id; };
    const dbg = import.meta.env.DEV ? new URLSearchParams(location.search).get('level') : null;
    let r1;
    if (dbg && LEVELS[dbg]) { r1 = dbg; used.add(r1); }
    else if (this.firstShow && save.firstPlay) { r1 = 'jellyjog'; used.add(r1); }
    else r1 = take(ROUND_POOLS.race);
    const r2 = Math.random() < 0.18 ? take(ROUND_POOLS.points) : take(ROUND_POOLS.race);
    const r3 = take(ROUND_POOLS.mid);
    this.plan = [r1, r2, r3, take(ROUND_POOLS.final)];
    this.firstShow = false;
    G.save.track('shows', 1);
    G.save.data.stats.shows++;
    if (opts.instant) { this.prepareRound(this.plan[0]); this.beginRound(); }
    else this.transitionTo(0);
  }

  // Round reel overlay; the next level is built and its shaders compiled behind it, so the round starts without a hitch.
  transitionTo(idx) {
    const nextId = this.plan[idx];
    this.phase = 'transition';
    const remaining = this.remaining().length;
    let ready = null;
    G.ui.roundTransition({ round: idx + 1, total: this.plan.length, next: LEVELS[nextId], remaining, pool: Object.values(LEVELS) },
      () => ready.then(() => this.beginRound()),
      () => { this.prepareRound(nextId); ready = G.gfx.prewarm(); });
  }

  // kept for dev tools / old callers
  loadRound(id) { this.prepareRound(id); this.beginRound(); }

  remaining() { return this.entities.filter((e) => !e.eliminated); }

  qualifyTarget(def, n) {
    if (def.final) return 1;
    const ratios = [0.65, 0.62, 0.55];
    let q = Math.round(n * ratios[Math.min(this.roundIdx, ratios.length - 1)]);
    if (this.roundIdx >= 2) q = Math.min(q, 10);
    return clamp(q, 2, n - 1);
  }

  // Build the level (heavy, done behind an overlay) and park every participant.
  prepareRound(id) {
    const def = LEVELS[id];
    G.save.markPlayed(id);
    if (this.level) { this.level.dispose(); this.level = null; }
    const L = new Level(def);
    this.level = L;
    const ctx = { entities: () => this.entities.filter((e) => e.active), show: this };
    L.onEvent = (msg) => G.ui.toast(msg);
    def.build(L, ctx);
    G.scene.add(L.root);
    G.env.setTheme(def.theme);
    G.env.layout(L.center, L.radius, L.seaY);
    G.cam.world = L.world;
    const alive = this.remaining();
    this.roundDef = def;
    this.qualifyCount = this.qualifyTarget(def, alive.length);
    this.qualifiedCount = 0;
    this.eliminatedThisRound = 0;
    this.roundT = 0;
    const plen = L.pathLength || 0;
    this.timeLimit = def.timeLimit || (def.type === 'race' ? Math.max(150, Math.round(plen / 1.45 + 35)) : def.type === 'crown' ? Math.max(240, Math.round(plen / 1.3 + 60)) : 90);
    this.spectate = null;
    this.playerOut = false;
    this.skipShown = false;
    this.finishOrder = 0;
    this.winner = null;
    for (const e of this.entities) {
      e.visible = false; e.active = false; e.ghost = false; e.qualified = false; e.frozen = true;
      e.wob.root.visible = false; e.respawnT = 0; e.releaseGrab();
    }
    // show the new level from the spawn while it warms up behind the overlay
    if (L.spawns[0]) { const sp = L.spawns[0]; G.cam.setYaw(sp.yaw || 0, 0.32); G.camera.position.copy(sp.pos).add(_v.set(0, 4, -8)); G.camera.lookAt(sp.pos); }
    this.phase = 'loading';
  }

  // Place everyone on the start line and play the intro fly-through.
  beginRound() {
    const L = this.level;
    const def = this.roundDef;
    const alive = this.remaining();
    // place participants
    const spawns = shuffle(L.spawns.slice());
    // player gets a front-ish spawn on first round for good feel
    let si = 0;
    for (const e of this.entities) {
      e.visible = false; e.active = false; e.ghost = false; e.qualified = false; e.frozen = true; e.score = 0; e.progress = 0; e.cpIndex = -1;
      e.finishT = 0; e.respawnT = 0; e.state = 'normal'; e.out = false;
      e.releaseGrab();
    }
    for (const e of alive) {
      const sp = spawns[si++ % spawns.length];
      e.place(sp.pos.clone().add(_v.set(0, 0.05, 0)), sp.yaw);
      e.visible = true; e.active = true; e.frozen = true;
      e.wob.root.visible = true;
      if (e.bot) e.bot.resetForRound(L);
      e.nearby = this.entities;
    }
    // camera intro: start the follow camera behind the player's spawn heading
    G.cam.setYaw(this.player.active ? this.player.yaw : (L.spawnYaw ?? 0), 0.32);
    this.phase = 'intro';
    this.phaseT = 0;
    if (L.introPath) G.cam.playPath(L.introPath, L.introLook, 3.4, () => this.endIntro());
    else this.endIntro();
    G.audio.playMusic(def.music || 'race');
    G.audio.setIntensity(0.85);
    G.ui.roundIntro(def, { round: this.roundIdx + 1, isFinal: !!def.final, qualify: this.qualifyCount, players: alive.length });
    G.ui.setHud(false);
    CG.gameplayStop();
    this.updateShadows();
  }

  endIntro() {
    if (this.phase !== 'intro') return;
    this.phase = 'countdown';
    this.phaseT = 3.2;
    G.cam.setFollow(this.player.active ? this.player : this.spectateTarget(), true);
    G.ui.hideRoundIntro();
    G.ui.setHud(true, this.hudState());
    this._lastCount = 4;
    if (this.level.tipFor) G.ui.toast(this.level.tipFor);
  }

  beginPlay() {
    this.phase = 'play';
    this.level.started = true;
    this.level.startTime = this.level.t;
    for (const e of this.entities) e.frozen = false;
    G.audio.play('go');
    G.audio.setIntensity(1);
    G.ui.go();
    CG.gameplayStart();
    G.input.setPointerLockWanted(true);
    if (this.level.onStart) this.level.onStart(this);
  }

  // ---------- events ----------
  onEntityEvent(e, name, data) {
    const cam = G.camera.position;
    const d = e.pos.distanceTo(cam);
    const vol = e.isPlayer ? 1 : clamp(1 - d / 24, 0, 1) * 0.5;
    switch (name) {
      case 'jump': if (vol > 0.02) G.audio.play('jump', vol, e.isPlayer ? 1 : 1.1); if (e.isPlayer) G.save.track('jump'); break;
      case 'land': if (vol > 0.02) G.audio.play('land', vol); if (d < 30) G.fx.puff(_v.set(e.pos.x, e.pos.y - 0.42, e.pos.z), e.isPlayer ? 6 : 3, 0.45, 2.2); break;
      case 'dive': if (vol > 0.02) G.audio.play('dive', vol); if (e.isPlayer) G.save.track('dive'); break;
      case 'knock':
        if (vol > 0.02) G.audio.play('bump', vol);
        if (e.isPlayer) { G.cam.addShake(0.5); }
        if (d < 30) G.fx.sparkle(_v.set(e.pos.x, e.pos.y + 0.8, e.pos.z), 6, '#ffffff');
        break;
      case 'bounce': if (vol > 0.02) G.audio.play('boing', vol); if (e.isPlayer) G.save.track('bounce'); break;
      case 'grab': if (vol > 0.02) G.audio.play('grab', vol); if (e.isPlayer) G.save.track('grab'); break;
      case 'bumpOther': if (vol > 0.02) G.audio.play('bump', vol * 0.5, 1.3); break;
      default: break;
    }
  }

  // ---------- main update ----------
  update(dt) {
    if (!this.level) return;
    const L = this.level;
    this.phaseT -= dt;

    if (this.phase === 'intro') {
      if (G.input.anyPressed && this.phaseT < -0.8) { this.endIntro(); }
    } else if (this.phase === 'countdown') {
      const n = Math.ceil(this.phaseT);
      if (n !== this._lastCount && n >= 1 && n <= 3) { G.ui.countdown(n); G.audio.play('tick'); }
      this._lastCount = n;
      if (this.phaseT <= 0) this.beginPlay();
    }

    // player input -> entity
    this.applyPlayerInput();

    // simulate
    const simDt = dt * this.timeScale;
    const n = Math.max(1, Math.ceil(simDt / SUBSTEP));
    const sub = simDt / n;
    const ents = this.entities;
    for (let k = 0; k < n; k++) {
      L.update(sub, L.t + sub);
      L.world.syncDynamic(sub);
      for (const e of ents) {
        if (!e.active) continue;
        if (e.bot && k === 0 && this.phase === 'play') e.bot.update(dt, L, L.world, ents);
        L.applyZones(e);
        e.step(sub, L.world);
      }
      for (let i = 0; i < ents.length; i++) {
        const a = ents[i]; if (!a.active || a.ghost) continue;
        for (let j = i + 1; j < ents.length; j++) { const b = ents[j]; if (b.active && !b.ghost) Entity.collidePair(a, b); }
      }
    }
    for (const e of ents) { e.input.divePressed = false; }

    if (this.phase === 'play' || this.phase === 'roundOver') this.roundT += dt;
    if (this.phase === 'play') this.checkRules(dt);
    if (L.tick) L.tick(dt, this);

    // respawns & vanishing
    for (const e of ents) {
      if (e.respawnT > 0) {
        e.respawnT -= dt;
        if (e.respawnT <= 0) this.respawn(e);
      }
      if (e.qualified && e.visible && this.roundDef.type === 'race') {
        e.finishT += dt;
        if (e.finishT > 1.8) {
          e.visible = false; e.active = false;
          G.fx.poof(_v.copy(e.pos), '#ffffff');
          if (e.isPlayer) this.beginSpectate();
        }
      }
    }

    // visuals
    const camPos = G.camera.position;
    const lodK = G.gfx.lodScale || 1;
    // full detail only up close (mid LOD is visually identical beyond ~3 m), low-poly beyond ~16 m
    const l0 = 4.5 * lodK, l1 = 16 * lodK;
    const shadowsOn = G.gfx.charShadows !== false;
    for (const e of ents) {
      if (!e.visible) { e.wob.root.visible = false; continue; }
      const d2 = e.pos.distanceToSquared(camPos);
      // geometry LOD with a little hysteresis so meshes don't flicker between levels
      const d = Math.sqrt(d2), cur = e.wob.lod;
      const lod = d < l0 + (cur === 0 ? 1 : -0.5) ? 0 : d < l1 + (cur <= 1 ? 2 : -2) ? 1 : 2;
      e.wob.setLod(e.isPlayer && d < 25 ? 0 : lod);
      e.wob.setShadow(shadowsOn);
      // light LOD: far characters animate at lower rate
      e._animAcc = (e._animAcc || 0) + dt;
      const far = d2 > 60 * 60;
      if (!far || e._animAcc > 1 / 20) {
        e.syncVisual(e._animAcc, { footstep: e.isPlayer, onStep: e.isPlayer ? () => G.audio.play('step', 0.6) : null });
        e._animAcc = 0;
      } else e.wob.root.position.copy(e.pos);
    }

    // "you" marker above the player at the start of each round
    if (this.marker) {
      const p = this.player;
      const show = p.visible && (this.phase === 'countdown' || (this.phase === 'play' && this.roundT < 4) || this.phase === 'intro');
      this.marker.visible = show;
      if (show) {
        this.marker.position.set(p.pos.x, p.pos.y + 1.75 + Math.sin(G.time * 5) * 0.12, p.pos.z);
        this.marker.rotation.y += dt * 2.5;
      }
    }

    // spectate target switching
    if (this.spectate && (!this.spectate.active || this.spectate.qualified && !this.spectate.visible)) this.beginSpectate();
    if (this.spectate && (G.input.wasPressed('ArrowRight') || G.input.wasPressed('KeyD') && !this.player.active)) this.beginSpectate(1);

    if (this.phase === 'play' || this.phase === 'countdown') G.ui.updateHud(this.hudState());

    // phase transitions
    if (this.phase === 'roundOver' && this.phaseT <= 0) this.toResults();
    if (this.phase === 'results' && this.phaseT <= 0) this.afterResults();
  }

  applyPlayerInput() {
    const p = this.player;
    if (p.bot) return;
    const inp = G.input;
    const camYaw = G.cam.yaw;
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    const rx = -Math.cos(camYaw), rz = Math.sin(camYaw);
    const ok = p.active && !this.playerOut && !G.paused && (this.phase === 'play' || this.phase === 'countdown');
    p.input.x = ok ? rx * inp.move.x + fx * inp.move.y : 0;
    p.input.z = ok ? rz * inp.move.x + fz * inp.move.y : 0;
    if (ok && inp.jumpPressed) p.input.jumpPressed = true;
    if (ok && inp.divePressed) p.input.divePressed = true;
    p.input.grab = ok && inp.grab;
    if (ok && inp.emotePressed && p.grounded && p.state === 'normal') {
      p.emote = pick(['cheer', 'dance', 'wave', 'flex', 'spin']);
      p.state = 'celebrate'; p.timer = 1.6;
      setTimeout(() => { if (p.state === 'celebrate' && !p.qualified) p.state = 'normal'; }, 1600);
    }
  }

  // ---------- rules ----------
  checkRules(dt) {
    const L = this.level;
    const def = this.roundDef;
    const ents = this.entities;
    // falls
    for (const e of ents) {
      if (!e.active || e.qualified) continue;
      if (e.pos.y < L.killY) this.onFall(e);
    }
    if (def.type === 'race' || def.type === 'crown') {
      for (const e of ents) {
        if (!e.active || e.qualified) continue;
        // checkpoints
        const cps = L.checkpoints;
        for (let i = cps.length - 1; i > e.cpIndex; i--) {
          if (e.pos.z > cps[i].z && e.grounded && e.pos.y > cps[i].pos.y - 2.5) { e.cpIndex = i; break; }
        }
        if (def.type === 'race' && L.finishZone && L.finishZone.containsPoint(e.pos)) this.onQualify(e);
      }
      this.playerProgress = this.pathProgress(this.player.pos);
    }
    if (def.type === 'race') {
      // player progress for HUD
      this.playerProgress = this.pathProgress(this.player.pos);
      if (this.qualifiedCount >= this.qualifyCount) this.endRound();
      else if (this.roundT > this.timeLimit) this.endRound();
    } else if (def.type === 'survival') {
      const alive = ents.filter((e) => e.active && !e.eliminated && !e.out);
      if (def.final) {
        if (alive.length <= 1) { if (alive[0]) this.onWin(alive[0]); else this.endRound(); }
        else if (this.roundT > this.timeLimit + 60) this.endRound();
      } else if (alive.length <= this.qualifyCount || this.roundT >= this.timeLimit) this.endRound();
    } else if (def.type === 'points') {
      if (this.roundT >= this.timeLimit) this.endRound();
    } else if (def.type === 'crown') {
      if (this.roundT > this.timeLimit + 60) this.endRound();
    }
    // skip button when the player is done and waiting
    if (this.playerOut === 'qualified' && !this.skipShown && def.type === 'race') {
      this.skipShown = true;
      G.ui.showSkip(true, () => this.skipRound(), 'Skip ▶');
    }
  }

  pathProgress(pos) {
    const path = this.level.path;
    if (!path || path.length < 2) return 0;
    let best = Infinity, prog = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1].p, b = path[i].p;
      const abx = b.x - a.x, abz = b.z - a.z, aby = b.y - a.y;
      const len2 = abx * abx + abz * abz + aby * aby;
      let t = ((pos.x - a.x) * abx + (pos.z - a.z) * abz + (pos.y - a.y) * aby) / (len2 || 1);
      t = clamp(t, 0, 1);
      const px = a.x + abx * t, pz = a.z + abz * t, py = a.y + aby * t;
      const d = (pos.x - px) ** 2 + (pos.z - pz) ** 2 + ((pos.y - py) ** 2) * 2;
      if (d < best) { best = d; prog = path[i - 1].cum + Math.sqrt(len2) * t; }
    }
    return prog;
  }

  onFall(e) {
    const L = this.level;
    const def = this.roundDef;
    if (e.pos.distanceTo(G.camera.position) < 60) {
      G.fx.splash(_v.set(e.pos.x, L.seaY, e.pos.z), G.env.theme.slime);
      G.audio.play('splash', e.isPlayer ? 1 : clamp(1 - e.pos.distanceTo(G.camera.position) / 50, 0, 1) * 0.6);
    }
    if (def.type === 'race' || def.type === 'points' || def.type === 'crown') {
      e.active = false; e.visible = false;
      e.respawnT = 1.1;
      e.releaseGrab();
      if (def.type === 'points') { const lost = Math.min(e.score, 3); e.score -= lost; if (lost && L.dropStars) L.dropStars(e, lost); }
      if (e.isPlayer) G.cam.addShake(0.3);
    } else {
      this.eliminate(e);
    }
  }

  respawn(e) {
    const L = this.level;
    let pos, yaw = 0;
    if (L.respawnPoint) { const r = L.respawnPoint(e); pos = r.pos; yaw = r.yaw || 0; }
    else if (e.cpIndex >= 0 && L.checkpoints[e.cpIndex]) {
      const cp = L.checkpoints[e.cpIndex];
      pos = cp.pos.clone().add(_v.set(rand(-cp.w, cp.w), 0.5, rand(-1, 1)));
    } else {
      const sp = pick(L.spawns);
      pos = sp.pos.clone(); yaw = sp.yaw;
    }
    e.place(pos, yaw);
    e.active = true; e.visible = true; e.frozen = false;
    G.fx.poof(_v.copy(pos), '#ffffff');
    if (e.isPlayer) { G.audio.play('respawn'); G.cam.setFollow(e, false); }
    if (e.bot) e.bot.wp = Math.max(0, this.nearestNode(pos) - 1);
  }

  nearestNode(pos) {
    const path = this.level.path;
    if (!path) return 0;
    let bi = 0, bd = Infinity;
    path.forEach((n, i) => { const d = n.p.distanceToSquared(pos); if (d < bd) { bd = d; bi = i; } });
    return bi;
  }

  onQualify(e) {
    if (e.qualified) return;
    e.qualified = true;
    e.finishOrder = ++this.finishOrder;
    this.qualifiedCount++;
    e.state = 'celebrate';
    e.emote = pick(['cheer', 'dance', 'wave', 'flex', 'spin']);
    e.ghost = true;
    e.finishT = 0;
    e.releaseGrab();
    e.input.x = 0; e.input.z = 0;
    if (e.pos.distanceTo(G.camera.position) < 40) G.fx.confettiBurst(_v.copy(e.pos).add(new THREE.Vector3(0, 1, 0)), e.isPlayer ? 120 : 25, e.isPlayer ? 10 : 6);
    if (e.isPlayer) {
      this.playerOut = 'qualified';
      G.audio.play('qualify');
      G.ui.banner('QUALIFIED!', 'good', `${this.finishOrderText(e.finishOrder)} place`);
      if (e.finishOrder <= 5) G.save.track('top5', 1);
      CG.happytime();
    }
  }

  finishOrderText(n) {
    const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  eliminate(e) {
    if (e.eliminated) return;
    e.eliminated = true; e.active = false; e.visible = false; e.out = true;
    e.releaseGrab();
    this.eliminatedThisRound++;
    if (e.isPlayer) {
      this.playerOut = 'eliminated';
      G.audio.play('eliminated');
      G.ui.banner('ELIMINATED!', 'bad', 'Better luck next time!');
      G.cam.addShake(0.4);
      setTimeout(() => { if (this.phase === 'play') { this.beginSpectate(); G.ui.showSkip(true, () => this.skipRound(), 'Continue ▶'); } }, 1400);
    }
  }

  onWin(e) {
    if (this.phase !== 'play') return;
    this.winner = e;
    e.qualified = true; e.state = 'celebrate'; e.emote = 'cheer'; e.frozen = true;
    for (const o of this.entities) if (o !== e && !o.eliminated) { o.eliminated = true; }
    G.fx.confettiBurst(_v.copy(e.pos).add(new THREE.Vector3(0, 1.2, 0)), 220, 13);
    if (e.isPlayer) {
      this.playerOut = 'won';
      G.audio.play('crown');
      G.ui.banner('VICTORY!', 'win', 'You won the crown!');
      CG.happytime();
    } else {
      G.audio.play('cheer');
      G.ui.banner(`${e.name} WINS!`, 'bad', this.player.eliminated ? '' : 'So close!');
    }
    G.cam.setFollow(e, false);
    this.endRound(4.5);
  }

  skipRound() {
    if (this.phase !== 'play') return;
    const def = this.roundDef;
    const ents = this.entities;
    if (def.type === 'race') {
      // fill remaining qualify slots by progress
      const racing = ents.filter((e) => !e.qualified && !e.eliminated && (e.active || e.respawnT > 0));
      racing.sort((a, b) => b.progress - a.progress);
      for (const e of racing) {
        if (this.qualifiedCount >= this.qualifyCount) break;
        e.qualified = true; e.finishOrder = ++this.finishOrder; this.qualifiedCount++;
      }
    } else if (def.type === 'survival' && !def.final) {
      const alive = shuffle(ents.filter((e) => !e.eliminated && !e.out && !e.isPlayer));
      if (!this.player.eliminated && !this.player.out) alive.push(this.player);
      while (alive.length > this.qualifyCount) { const e = alive.shift(); if (e.isPlayer) { alive.push(e); continue; } e.out = true; e.eliminated = true; }
    } else if (def.final) {
      const cands = ents.filter((e) => !e.eliminated && !e.isPlayer && (e.active || e.respawnT > 0));
      if (cands.length) {
        let tot = 0; cands.forEach((e) => { tot += 0.3 + (e.bot ? e.bot.skill : 0.5); });
        let r = Math.random() * tot;
        let w = cands[0];
        for (const e of cands) { r -= 0.3 + (e.bot ? e.bot.skill : 0.5); if (r <= 0) { w = e; break; } }
        this.winner = w;
      }
    }
    this.endRound(0.3);
  }

  endRound(delay = 2.4) {
    if (this.phase !== 'play') return;
    this.phase = 'roundOver';
    this.phaseT = delay;
    G.ui.showSkip(false);
    const def = this.roundDef;
    // determine who's through
    for (const e of this.entities) {
      if (e.eliminated) continue;
      let through;
      if (def.type === 'race') through = e.qualified;
      else if (def.type === 'survival') through = def.final ? e === this.winner : !e.out;
      else if (def.type === 'points') through = false;
      else if (def.type === 'crown') through = e === this.winner;
      if (def.type === 'points') continue;
      if (!through) { e.eliminated = true; }
    }
    if (def.type === 'points') {
      const ranked = this.entities.filter((e) => !e.eliminated).sort((a, b) => b.score - a.score || Math.random() - 0.5);
      ranked.forEach((e, i) => { if (i >= this.qualifyCount) e.eliminated = true; else e.qualified = true; });
    }
    if (def.type === 'race' && !this.player.qualified && !this.player.eliminated) this.player.eliminated = true;
    const p = this.player;
    const playerThrough = !p.eliminated;
    if (!this.winner || this.winner !== p) {
      if (this.playerOut !== 'eliminated' && !playerThrough && this.playerOut !== 'won') {
        G.audio.play('eliminated');
        G.ui.banner('ELIMINATED!', 'bad', def.type === 'race' ? 'You ran out of time!' : '');
        this.playerOut = 'eliminated';
      } else if (playerThrough && this.playerOut !== 'qualified' && def.type !== 'race' && !def.final) {
        G.audio.play('qualify');
        G.ui.banner('QUALIFIED!', 'good', def.type === 'points' ? `${p.score} stars` : 'You survived!');
        this.playerOut = 'qualified';
        CG.happytime();
      } else if (this.playerOut !== 'won') {
        G.ui.banner('ROUND OVER!', 'neutral', '');
      }
    }
    // stop entities
    for (const e of this.entities) { e.frozen = true; }
    // rewards for this round
    const R = this.rewards;
    R.rounds++;
    R.roundNames.push(def.name);
    R.xp += 25;
    G.save.data.stats.rounds++;
    if (playerThrough) {
      R.qualified++; R.xp += 40; R.coins += 15 + this.roundIdx * 5;
      G.save.track('qualify', 1);
      G.save.data.stats.qualified++;
      if (def.type === 'points') G.save.track('stars', 0);
    }
    if (def.final) { R.reachedFinal = true; }
    if (this.winner === p) { R.won = true; R.crowns += 1; R.coins += 150; R.xp += 250; G.save.track('win', 1); G.save.data.stats.wins++; }
    CG.gameplayStop();
    G.input.setPointerLockWanted(false);
  }

  toResults() {
    this.phase = 'results';
    const p = this.player;
    const out = p.eliminated;
    const nextIdx = this.roundIdx + 1;
    const showOver = out || this.roundDef.final || nextIdx >= this.plan.length;
    this.phaseT = 0.01;
    this._showOver = showOver;
    // knocked out before the final: offer one second chance per show (free on a new player's first shows)
    if (out && !this.roundDef.final && nextIdx < this.plan.length && !this.reviveUsed) {
      this.phase = 'revive';
      this.reviveUsed = true;
      const free = (G.save.data.stats.shows || 0) <= 2;
      const nextDef = LEVELS[this.plan[nextIdx]];
      G.ui.secondChance({ round: nextIdx + 1, total: this.plan.length, next: nextDef, free }, async () => {
        const ok = free ? true : await G.app.rewardedAd();
        if (ok) this.revivePlayer();
        return ok;
      }, () => { this.phase = 'results'; this.phaseT = 0; });
    }
  }

  revivePlayer() {
    const p = this.player;
    p.eliminated = false; p.out = false; p.qualified = false;
    this.playerOut = false;
    this._showOver = false;
    this.rewards.revived = true;
    G.audio.play('qualify');
    this.phase = 'results';
    this.phaseT = 0;
  }

  afterResults() {
    if (this._showOver) { this.endShow(); return; }
    this.roundIdx++;
    if (this.roundIdx === this.plan.length - 1) { this.rewards.reachedFinal = true; G.save.track('final', 1); G.save.data.stats.finals++; }
    this.transitionTo(this.roundIdx);
  }

  endShow() {
    this.phase = 'showOver';
    this.active = false;
    const R = this.rewards;
    const save = G.save;
    const st = save.data.stats;
    if (R.won) { st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak); } else st.streak = 0;
    save.data.firstPlay = false;
    updateDifficulty(R, this.roundIdx + 1);
    const levelBefore = save.data.level;
    const xpBefore = save.data.xp;
    const gained = save.addXP(R.xp);
    save.data.coins += R.coins;
    save.data.crowns += R.crowns;
    const unlocked = [];
    for (const lv of gained) {
      save.data.coins += 40 + lv * 5;
      const sk = LEVEL_REWARDS[lv];
      if (sk && save.unlock(sk)) unlocked.push(sk);
    }
    save.persist();
    G.ui.showResults({ rewards: R, levelBefore, xpBefore, levelsGained: gained, unlocked, playerWon: R.won, roundReached: this.roundIdx + 1, totalRounds: this.plan.length },
      {
        onDouble: async () => {
          const ok = await G.app.rewardedAd();
          if (ok) { save.data.coins += R.coins; save.persist(); return true; }
          return false;
        },
        onPlayAgain: () => G.app.playAgain(),
        onLobby: () => G.app.toLobby(),
      });
  }

  beginSpectate(dir = 0) {
    const t = this.spectateTarget(dir);
    if (t) { this.spectate = t; G.cam.setFollow(t, false); G.ui.spectating(t.name); }
    else G.ui.spectating(null);
  }

  spectateTarget(dir = 0) {
    const cands = this.entities.filter((e) => e.active && !e.isPlayer && !e.eliminated && !e.qualified);
    if (!cands.length) return null;
    if (dir && this.spectate) {
      const i = cands.indexOf(this.spectate);
      return cands[(i + 1) % cands.length];
    }
    cands.sort((a, b) => b.progress - a.progress);
    return cands[Math.floor(Math.random() * Math.min(5, cands.length))];
  }

  hudState() {
    const def = this.roundDef;
    const L = this.level;
    const alive = this.entities.filter((e) => !e.eliminated && (e.active || e.respawnT > 0 || e.qualified));
    let position = 0;
    if ((def.type === 'race' || def.type === 'crown') && !this.player.qualified) {
      const pp = this.playerProgress || 0;
      position = this.qualifiedCount + 1 + this.entities.filter((e) => !e.isPlayer && !e.qualified && !e.eliminated && e.progress > pp).length;
    }
    let rank = 0;
    if (def.type === 'points') {
      const sorted = this.entities.filter((e) => !e.eliminated).sort((a, b) => b.score - a.score);
      rank = sorted.indexOf(this.player) + 1;
    }
    return {
      type: def.type, final: !!def.final, name: def.name,
      timeLeft: Math.max(0, this.timeLimit - this.roundT), showTimer: def.type !== 'race' || this.roundT > this.timeLimit - 30,
      qualified: this.qualifiedCount, qualifyCount: this.qualifyCount,
      alive: alive.filter((e) => !e.out).length, position, score: this.player.score, rank,
      playerOut: this.playerOut, spectating: this.spectate ? this.spectate.name : null,
      extra: L.hudExtra ? L.hudExtra(this) : null,
    };
  }

  updateShadows() {
    const on = G.gfx.charShadows !== false;
    for (const e of this.entities) e.wob.setShadow(on);
  }

  dispose() {
    if (this.marker) this.marker.visible = false;
    if (this.level) { this.level.dispose(); this.level = null; }
    for (const e of this.entities) { e.visible = false; e.active = false; e.wob.root.visible = false; }
    this.phase = 'none';
    this.active = false;
  }
}
