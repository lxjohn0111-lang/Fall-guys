// Wobble Royale - entry point
import './core/capseed.js';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/700.css';
import './ui/style.css';
import * as THREE from 'three';
import { G } from './core/globals.js';
import { CG } from './core/sdk.js';
import { Save } from './core/save.js';
import { Input } from './core/input.js';
import { Audio } from './core/audio.js';
import { Gfx } from './gfx/renderer.js';
import { Environment } from './gfx/environment.js';
import { FX } from './gfx/fx.js';
import { CameraRig } from './game/camera.js';
import { Show } from './game/show.js';
import { Lobby } from './game/lobby.js';
import { UI } from './ui/ui.js';
import { getWobblerGeometry } from './char/model.js';
import { Bot } from './game/bot.js';
import { Retention } from './game/retention.js';

const DEV = import.meta.env.DEV;
const PARAMS = new URLSearchParams(location.search);

class App {
  constructor() {
    this.state = 'boot';
    this.last = performance.now();
    this.started = false;
  }

  async boot() {
    // boot timeline (ms since navigation start), handy for load-time profiling
    const bootT = window.__bootT = [['start', Math.round(performance.now())]];
    const mark = (label) => bootT.push([label, Math.round(performance.now())]);
    G.app = this;
    window.__G = G;
    G.isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && window.innerWidth < 1100);
    document.body.classList.toggle('mobile', G.isMobile);
    const ui = new UI(document.getElementById('ui'));
    G.ui = ui;
    ui.setLoading(0.05, 'Waking up the Wobblers...');
    await CG.init();
    CG.loadingStart();
    mark('sdk');

    const save = new Save(); save.load(); G.save = save;
    const canvas = document.getElementById('game');
    const gfx = new Gfx(canvas, { isMobile: G.isMobile, quality: (DEV && PARAMS.get('tier')) || save.data.settings.quality });
    G.gfx = gfx; G.renderer = gfx.renderer; G.scene = gfx.scene; G.camera = gfx.camera;
    mark('gfx');
    G.input = new Input(canvas);
    G.audio = new Audio();
    G.audio.setVolumes(save.data.settings.music, save.data.settings.sfx);
    if (CG.settings.muteAudio) G.audio.setMuted(true);
    CG.onSettingsChange((s) => G.audio.setMuted(!!s.muteAudio));
    ui.setLoading(0.2, 'Inflating bouncy castles...');
    await tick();

    G.env = new Environment(gfx.scene, gfx.renderer);
    G.fx = new FX(gfx.scene);
    G.cam = new CameraRig(gfx.camera);
    mark('env+fx');
    gfx.onQualityChange = () => { G.env.setShadowQuality(gfx.shadowSize, gfx.preset.shadowExtent); if (G.show) G.show.updateShadows(); };
    gfx.onContextLost = () => this.onGfxLost();
    gfx.onContextRestored = () => this.onGfxRestored();
    this.applyQuality();
    ui.setLoading(0.4, 'Stirring the slime...');
    await tick();
    for (let lod = 0; lod < 3; lod++) getWobblerGeometry(lod);
    mark('wobblerGeo');

    G.show = new Show();
    G.show.createEntities();
    mark('entities');
    if (DEV && PARAMS.get('autoplay')) G.show.player.bot = new Bot(G.show.player, 0.95);
    this.speed = DEV ? +(PARAMS.get('speed') || 1) : 1;
    G.lobby = new Lobby();
    G.retention = new Retention();
    ui.setLoading(0.6, 'Building the obstacle course...');
    await tick();

    // audio unlock on first interaction
    const unlock = () => { G.audio.resume(); };
    ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));

    // make sure progress reaches the CrazyGames data module when the player leaves
    window.addEventListener('pagehide', () => { try { G.save.persist(); } catch (e) { /* ignore */ } });
    document.addEventListener('visibilitychange', () => {
      const hidden = document.hidden;
      if (hidden) { try { G.save.persist(); } catch (e) { /* ignore */ } }
      G.audio.setHidden(hidden);
      if (hidden && this.state === 'show' && !G.paused && G.show.phase === 'play') this.pause();
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.state === 'show') { if (G.paused) this.resume(); else if (!G.input.locked || e.code === 'KeyP') this.pause(); }
        else if (this.state === 'lobby') ui.closeModal();
      }
    });

    // Start the first show right away (gameplay first, menus later)
    G.show.startShow({ instant: true });
    mark('level');
    ui.setLoading(0.85, 'Warming up...');
    await tick();
    // compile every shader + upload textures behind the loading screen so the first frames never stall
    G.cam.update(0, G.input);
    await gfx.prewarm();
    mark('compile');
    ui.setLoading(1, 'Let\'s wobble!');
    this.state = 'show';
    CG.loadingStop();
    ui.hideLoading();
    window.__wrBooted = true;
    mark('ready');
    this.loop();
  }

  applyQuality() {
    G.gfx.setQuality(G.save.data.settings.quality || 'auto');
  }

  // The browser dropped the WebGL context: freeze the game (nobody falls off while the screen is gone) and cover it.
  onGfxLost() {
    this.gfxLost = true;
    G.ui.gfxLost('lost');
    if (this.state === 'show' && G.show.phase === 'play') CG.gameplayStop();
    clearTimeout(this._gfxT);
    this._gfxT = setTimeout(() => { if (this.gfxLost) G.ui.gfxLost('slow'); }, 7000);
  }

  // Context is back: three.js has rebuilt its state; recompile shaders and re-upload textures behind the overlay
  // so play resumes without the multi-second hitches of compiling everything on the fly.
  async onGfxRestored() {
    clearTimeout(this._gfxT);
    try { if (G.cam) G.cam.update(0, G.input); await G.gfx.prewarm(); } catch (e) { /* draw anyway */ }
    if (G.gfx.lost) return; // lost again while warming up
    this.gfxLost = false;
    G.ui.gfxLost(false);
    if (this.state === 'show' && G.show.phase === 'play' && !G.paused) CG.gameplayStart();
  }

  step(dt, now, render = true) {
    if (this.gfxLost) { G.input.update(); G.input.endFrame(); return; }
    G.time += dt; G.dt = dt;
    G.input.update();
    if (CG.adPlaying) { G.input.endFrame(); return; }
    const t = G.time;
    if (this.state === 'show' && !G.paused) {
      G.show.update(dt);
      G.cam.update(dt, G.input);
    } else if (this.state === 'lobby') {
      G.lobby.update(dt);
    }
    let focus = G.cam.mode === 'follow' && G.cam.follow ? G.cam.follow.pos : G.cam.mode === 'path' ? G.cam.lookAt : null;
    if (this.state === 'lobby') focus = new THREE.Vector3(0, 0, 0);
    G.env.update(dt, t, focus);
    G.fx.update(dt);
    G.ui.frame();
    if (render) {
      if (this.capture) window.__capRender = true;
      G.gfx.render(t);
      if (this.capture) window.__capRender = false;
    }
    if (!this.capture) G.retention.update(dt / (this.speed || 1), (this.state === 'show' || this.state === 'lobby') && !G.paused && !CG.adPlaying && !document.hidden);
    if (!this.capture) G.gfx.trackFps(dt, now, this.state === 'show' && !G.paused && !CG.adPlaying && /^(intro|countdown|play|roundOver)$/.test(G.show.phase));
    G.input.endFrame();
    if (Math.floor(t) !== Math.floor(t - dt) && Math.floor(t) % 5 === 0) G.save.flush();
  }

  loop() {
    if (import.meta.env.DEV && PARAMS.get('capture')) { import('./core/capture.js').then((m) => m.setupCapture(this, PARAMS)); return; }
    const frame = (now) => {
      requestAnimationFrame(frame);
      let dt = (now - this.last) / 1000;
      this.last = now;
      if (dt > 0.1) dt = 0.1;
      if (dt <= 0) return;
      dt *= this.speed || 1;
      this.step(dt, now, true);
    };
    requestAnimationFrame(frame);
  }

  pause() {
    if (G.paused || this.state !== 'show') return;
    G.paused = true;
    G.input.setPointerLockWanted(false);
    CG.gameplayStop();
    G.ui.showPause();
  }

  resume() {
    if (!G.paused) return;
    G.paused = false;
    G.ui.closeModal();
    if (G.show.phase === 'play') { CG.gameplayStart(); G.input.setPointerLockWanted(true); }
  }

  leaveShow() {
    G.paused = false;
    CG.gameplayStop();
    G.show.dispose();
    G.ui.setHud(false);
    G.ui.showSkip(false);
    this.toLobby();
  }

  async adBreak() {
    const r = await CG.midgameAd({
      onStart: () => { G.audio.setAdMuted(true); },
      onEnd: () => { G.audio.setAdMuted(false); },
    });
    return r;
  }

  async rewardedAd() {
    G.input.setPointerLockWanted(false);
    return CG.rewardedAd({
      onStart: () => { G.audio.setAdMuted(true); },
      onEnd: () => { G.audio.setAdMuted(false); },
    });
  }

  toLobby() {
    G.show.dispose();
    G.ui.hideResults();
    G.ui.setHud(false);
    this.state = 'lobby';
    CG.gameplayStop();
    G.input.setPointerLockWanted(false);
    G.lobby.enter();
    G.ui.showLobby();
  }

  async play() {
    G.ui.hideLobby();
    G.lobby.exit();
    await this.adBreak();
    this.state = 'show';
    G.show.startShow();
  }

  async playAgain() {
    G.ui.hideResults();
    G.show.dispose();
    await this.adBreak();
    this.state = 'show';
    G.show.startShow();
  }
}

function tick() { return new Promise((r) => setTimeout(r, 16)); }

const app = new App();
app.boot().catch((e) => {
  console.error(e);
  const l = document.querySelector('#loading .tip');
  if (l) l.textContent = 'Oops! Something went wrong. Please reload.';
});
