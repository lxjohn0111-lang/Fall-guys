// Procedural audio: original synthesized music sequencer + SFX (no external assets)
import { rng } from './utils.js';

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

// Chord progressions as MIDI roots + quality (scale degrees in C major)
const TRACKS = {
  lobby: { bpm: 108, seed: 11, key: 60, prog: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']], swing: 0.12, drums: 'soft', lead: 'whistle' },
  race: { bpm: 126, seed: 7, key: 62, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [0, 'M'], [7, 'M'], [5, 'M'], [7, 'M']], swing: 0.0, drums: 'bouncy', lead: 'square' },
  survival: { bpm: 132, seed: 23, key: 57, prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], swing: 0.0, drums: 'drive', lead: 'pluck' },
  final: { bpm: 140, seed: 42, key: 64, prog: [[0, 'm'], [5, 'm'], [8, 'M'], [10, 'M'], [0, 'm'], [5, 'm'], [7, 'M'], [7, 'M']], swing: 0.0, drums: 'drive', lead: 'square' },
  points: { bpm: 120, seed: 77, key: 65, prog: [[0, 'M'], [5, 'M'], [2, 'm'], [7, 'M']], swing: 0.1, drums: 'bouncy', lead: 'whistle' },
  snow: { bpm: 116, seed: 301, key: 67, prog: [[0, 'M'], [4, 'm'], [5, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [2, 'm'], [7, 'M']], swing: 0.12, drums: 'soft', lead: 'whistle' },
  neon: { bpm: 128, seed: 512, key: 57, prog: [[0, 'm'], [0, 'm'], [8, 'M'], [10, 'M'], [5, 'm'], [5, 'm'], [3, 'M'], [10, 'M']], swing: 0.0, drums: 'drive', lead: 'square' },
  lava: { bpm: 138, seed: 666, key: 52, prog: [[0, 'm'], [1, 'M'], [0, 'm'], [10, 'M'], [8, 'M'], [7, 'M'], [5, 'm'], [7, 'M']], swing: 0.0, drums: 'drive', lead: 'pluck' },
  jungle: { bpm: 118, seed: 808, key: 62, prog: [[0, 'M'], [5, 'M'], [7, 'M'], [5, 'M'], [9, 'm'], [5, 'M'], [7, 'M'], [0, 'M']], swing: 0.16, drums: 'bouncy', lead: 'pluck' },
  space: { bpm: 108, seed: 909, key: 60, prog: [[0, 'M'], [11, 'm'], [9, 'm'], [5, 'M'], [2, 'm'], [7, 'M'], [4, 'm'], [7, 'M']], swing: 0.0, drums: 'soft', lead: 'whistle' },
  factory: { bpm: 130, seed: 1414, key: 60, prog: [[0, 'M'], [5, 'M'], [7, 'M'], [0, 'M'], [9, 'm'], [5, 'M'], [2, 'm'], [7, 'M']], swing: 0.0, drums: 'bouncy', lead: 'square' },
  ocean: { bpm: 112, seed: 1201, key: 62, prog: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M'], [0, 'M'], [4, 'm'], [5, 'M'], [7, 'M']], swing: 0.14, drums: 'soft', lead: 'pluck' },
  storm: { bpm: 146, seed: 1313, key: 55, prog: [[0, 'm'], [10, 'M'], [8, 'M'], [7, 'M'], [0, 'm'], [3, 'M'], [5, 'm'], [7, 'M']], swing: 0.0, drums: 'drive', lead: 'square' },
  bakery: { bpm: 122, seed: 1515, key: 67, prog: [[0, 'M'], [4, 'm'], [5, 'M'], [7, 'M'], [0, 'M'], [9, 'm'], [2, 'm'], [7, 'M']], swing: 0.16, drums: 'bouncy', lead: 'whistle' },
  arcade: { bpm: 136, seed: 1616, key: 57, prog: [[0, 'm'], [8, 'M'], [10, 'M'], [7, 'M'], [0, 'm'], [5, 'm'], [10, 'M'], [7, 'M']], swing: 0.0, drums: 'drive', lead: 'pluck' },
  carnival: { bpm: 134, seed: 404, key: 65, prog: [[0, 'M'], [7, 'M'], [0, 'M'], [5, 'M'], [2, 'm'], [7, 'M'], [0, 'M'], [7, 'M']], swing: 0.18, drums: 'bouncy', lead: 'whistle' },
};

function chordNotes(root, q) {
  return q === 'm' ? [root, root + 3, root + 7] : [root, root + 4, root + 7];
}

function buildSong(def) {
  const R = rng(def.seed);
  const bars = def.prog.length;
  const steps = bars * 16;
  const melody = new Array(steps).fill(null);
  // Generate a 2-bar motif, then vary it over the progression
  const motif = [];
  for (let s = 0; s < 32; s++) {
    const onBeat = s % 4 === 0;
    const p = onBeat ? 0.75 : (s % 2 === 0 ? 0.45 : 0.18);
    if (R() < p) motif.push({ s, deg: Math.floor(R() * 5), len: R() < 0.3 ? 3 : 1 });
  }
  for (let b = 0; b < bars; b += 2) {
    const vary = b >= bars / 2;
    for (const m of motif) {
      const step = b * 16 + m.s;
      if (step >= steps) continue;
      const bar = Math.floor(step / 16);
      const [root, q] = def.prog[bar];
      const tones = chordNotes(root, q).concat([root + 12, root + (q === 'm' ? 10 : 11)]);
      let deg = m.deg;
      if (vary && R() < 0.35) deg = (deg + 1 + Math.floor(R() * 3)) % tones.length;
      melody[step] = { n: def.key + 12 + tones[deg % tones.length], len: m.len };
    }
  }
  return { def, steps, melody };
}

export class Audio {
  constructor() {
    this.ctx = null;
    this.enabledMusic = 0.55;
    this.enabledSfx = 0.85;
    this.muted = false;
    this.adMuted = false;
    this.hiddenMuted = false;
    this.track = null;
    this.song = null;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.intensity = 1;
    this._noise = null;
    this.lastPlay = {};
  }

  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    this.master.connect(comp); comp.connect(c.destination);
    this.musicBus = c.createGain();
    this.sfxBus = c.createGain();
    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);
    // simple reverb for music & sfx
    this.verb = c.createConvolver();
    this.verb.buffer = this._impulse(1.8, 2.5);
    const vg = c.createGain(); vg.gain.value = 0.22;
    this.verb.connect(vg); vg.connect(this.master);
    this.verbSend = c.createGain(); this.verbSend.gain.value = 1; this.verbSend.connect(this.verb);
    // noise buffer
    const len = c.sampleRate * 1.5;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this._noise = buf;
    this.applyVolumes();
    if (this.pendingTrack) { const t = this.pendingTrack; this.pendingTrack = null; this.playMusic(t); }
  }

  resume() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _impulse(dur, decay) {
    const c = this.ctx;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  setVolumes(music, sfx) { this.enabledMusic = music; this.enabledSfx = sfx; this.applyVolumes(); }

  applyVolumes() {
    if (!this.ctx) return;
    const m = this.muted || this.adMuted || this.hiddenMuted ? 0 : 1;
    const t = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(this.enabledMusic * 0.5 * m * this.intensity, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.enabledSfx * m, t, 0.02);
  }

  setMuted(v) { this.muted = v; this.applyVolumes(); }
  setAdMuted(v) { this.adMuted = v; this.applyVolumes(); }
  setHidden(v) { this.hiddenMuted = v; this.applyVolumes(); }
  setIntensity(v) { this.intensity = v; this.applyVolumes(); }

  playMusic(name) {
    if (!this.ctx) { this.pendingTrack = name; return; }
    if (this.track === name) return;
    this.track = name;
    if (!name) { this.song = null; return; }
    this.song = buildSong(TRACKS[name]);
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    if (!this.timer) this.timer = setInterval(() => this._schedule(), 30);
  }

  stopMusic() { this.track = null; this.song = null; }

  _schedule() {
    if (!this.song || !this.ctx) return;
    const c = this.ctx;
    const def = this.song.def;
    const sixteenth = 60 / def.bpm / 4;
    while (this.nextTime < c.currentTime + 0.15) {
      const s = this.step % this.song.steps;
      let t = this.nextTime;
      if (def.swing && s % 2 === 1) t += sixteenth * def.swing;
      this._playStep(s, t, sixteenth);
      this.nextTime += sixteenth;
      this.step++;
    }
  }

  _playStep(s, t, six) {
    const def = this.song.def;
    const bar = Math.floor(s / 16);
    const inBar = s % 16;
    const [root, q] = def.prog[bar];
    const base = def.key + root;
    // drums
    if (def.drums === 'soft') {
      if (inBar === 0 || inBar === 10) this._kick(t, 0.55);
      if (inBar === 4 || inBar === 12) this._snare(t, 0.25);
      if (inBar % 2 === 0) this._hat(t, 0.06);
    } else if (def.drums === 'bouncy') {
      if (inBar % 4 === 0) this._kick(t, 0.75);
      if (inBar === 4 || inBar === 12) this._snare(t, 0.4);
      if (inBar % 2 === 1) this._hat(t, 0.08);
      if (inBar === 15 && bar % 2 === 1) this._snare(t, 0.2);
    } else {
      if (inBar % 4 === 0 || inBar === 14) this._kick(t, 0.85);
      if (inBar === 4 || inBar === 12) this._snare(t, 0.45);
      this._hat(t, inBar % 2 ? 0.09 : 0.05);
    }
    // bass
    if (inBar % 2 === 0) {
      const oct = inBar % 4 === 2 ? 12 : 0;
      this._bass(t, NOTE(base - 24 + oct), six * 1.6);
    }
    // chord stabs / marimba
    if (inBar === 0 || inBar === 6 || inBar === 8 || inBar === 14) {
      const notes = chordNotes(base, q);
      notes.forEach((n, i) => this._mallet(t + i * 0.008, NOTE(n), 0.09));
    }
    // melody
    const m = this.song.melody[s];
    if (m) this._lead(t, NOTE(m.n), six * m.len * 1.3, def.lead);
  }

  _env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  _kick(t, v) {
    const c = this.ctx;
    const o = c.createOscillator(); const g = c.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    this._env(g, t, 0.003, v, 0.22);
    o.connect(g); g.connect(this.musicBus);
    o.start(t); o.stop(t + 0.25);
  }

  _snare(t, v) {
    const c = this.ctx;
    const n = c.createBufferSource(); n.buffer = this._noise;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.7;
    const g = c.createGain(); this._env(g, t, 0.002, v, 0.16);
    n.connect(f); f.connect(g); g.connect(this.musicBus); g.connect(this.verbSend);
    n.start(t, Math.random()); n.stop(t + 0.18);
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.06);
    const g2 = c.createGain(); this._env(g2, t, 0.002, v * 0.6, 0.08);
    o.connect(g2); g2.connect(this.musicBus); o.start(t); o.stop(t + 0.1);
  }

  _hat(t, v) {
    const c = this.ctx;
    const n = c.createBufferSource(); n.buffer = this._noise;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
    const g = c.createGain(); this._env(g, t, 0.001, v, 0.045);
    n.connect(f); f.connect(g); g.connect(this.musicBus);
    n.start(t, Math.random()); n.stop(t + 0.06);
  }

  _bass(t, f, dur) {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.value = f;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(220, t + dur);
    const g = c.createGain(); this._env(g, t, 0.005, 0.32, dur);
    const g2 = c.createGain(); g2.gain.value = 0.25;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(lp); lp.connect(this.musicBus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
  }

  _mallet(t, f, v) {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const m = c.createOscillator(); m.type = 'sine'; m.frequency.value = f * 3.5;
    const mg = c.createGain(); mg.gain.setValueAtTime(f * 1.2, t); mg.gain.exponentialRampToValueAtTime(1, t + 0.15);
    m.connect(mg); mg.connect(o.frequency);
    const g = c.createGain(); this._env(g, t, 0.003, v, 0.45);
    o.connect(g); g.connect(this.musicBus); g.connect(this.verbSend);
    o.start(t); m.start(t); o.stop(t + 0.5); m.stop(t + 0.5);
  }

  _lead(t, f, dur, type) {
    const c = this.ctx;
    const o = c.createOscillator();
    o.type = type === 'whistle' ? 'sine' : type === 'pluck' ? 'sawtooth' : 'square';
    o.frequency.setValueAtTime(f * 0.985, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    const vib = c.createOscillator(); vib.frequency.value = 6; const vg = c.createGain(); vg.gain.value = f * 0.006;
    vib.connect(vg); vg.connect(o.frequency);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = type === 'whistle' ? 5000 : 2400; lp.Q.value = 2;
    const g = c.createGain();
    const peak = type === 'whistle' ? 0.13 : type === 'pluck' ? 0.07 : 0.06;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    g.gain.setTargetAtTime(peak * 0.6, t + 0.02, 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    o.connect(lp); lp.connect(g); g.connect(this.musicBus); g.connect(this.verbSend);
    o.start(t); vib.start(t); o.stop(t + dur + 0.1); vib.stop(t + dur + 0.1);
  }

  // ---------- SFX ----------
  _throttle(name, ms) {
    const now = performance.now();
    if (this.lastPlay[name] && now - this.lastPlay[name] < ms) return false;
    this.lastPlay[name] = now;
    return true;
  }

  _tone(type, f0, f1, dur, vol, opts = {}) {
    if (!this.ctx) return;
    const c = this.ctx; const t = c.currentTime + (opts.delay || 0);
    const o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur * (opts.bend || 1));
    const g = c.createGain(); this._env(g, t, opts.attack || 0.005, vol, dur);
    let node = o;
    if (opts.lp) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = opts.lp; o.connect(lp); node = lp; }
    if (opts.vib) {
      const v = c.createOscillator(); v.frequency.value = opts.vib; const vg = c.createGain(); vg.gain.value = f0 * 0.08;
      v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + dur);
    }
    node.connect(g); g.connect(this.sfxBus);
    if (opts.verb) g.connect(this.verbSend);
    o.start(t); o.stop(t + dur + 0.05);
  }

  _noiseHit(dur, vol, type, freq, q = 1, delay = 0, sweep = null) {
    if (!this.ctx) return;
    const c = this.ctx; const t = c.currentTime + delay;
    const n = c.createBufferSource(); n.buffer = this._noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    const g = c.createGain(); this._env(g, t, 0.005, vol, dur);
    n.connect(f); f.connect(g); g.connect(this.sfxBus);
    n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.05);
  }

  play(name, vol = 1, pitch = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const p = pitch * (0.95 + Math.random() * 0.1);
    switch (name) {
      case 'jump':
        if (!this._throttle('jump', 60)) return;
        this._tone('sine', 300 * p, 720 * p, 0.16, 0.22 * vol);
        this._tone('triangle', 520 * p, 900 * p, 0.08, 0.06 * vol);
        break;
      case 'land':
        if (!this._throttle('land', 70)) return;
        this._tone('sine', 160 * p, 60, 0.12, 0.25 * vol);
        this._noiseHit(0.06, 0.05 * vol, 'lowpass', 900);
        break;
      case 'step':
        if (!this._throttle('step', 90)) return;
        this._tone('sine', 220 * p, 140, 0.05, 0.05 * vol);
        break;
      case 'dive':
        this._noiseHit(0.28, 0.18 * vol, 'bandpass', 600, 1.2, 0, 2600);
        this._tone('sine', 500 * p, 260 * p, 0.2, 0.1 * vol);
        break;
      case 'bump':
        if (!this._throttle('bump', 80)) return;
        this._tone('sine', 380 * p, 120 * p, 0.25, 0.28 * vol, { vib: 18 });
        this._noiseHit(0.08, 0.08 * vol, 'lowpass', 1500);
        break;
      case 'boing':
        if (!this._throttle('boing', 80)) return;
        this._tone('sine', 180 * p, 820 * p, 0.42, 0.3 * vol, { vib: 14, bend: 0.6 });
        this._tone('triangle', 360 * p, 1200 * p, 0.25, 0.05 * vol);
        break;
      case 'splash':
        this._noiseHit(0.7, 0.35 * vol, 'lowpass', 2500, 0.8, 0, 300);
        this._tone('sine', 600 * p, 90, 0.5, 0.18 * vol);
        for (let i = 0; i < 4; i++) this._tone('sine', 900 + Math.random() * 900, 400, 0.08, 0.05 * vol, { delay: 0.1 + i * 0.07 });
        break;
      case 'tick':
        this._tone('square', 880, 880, 0.12, 0.12 * vol, { lp: 3000 });
        break;
      case 'go':
        [0, 4, 7, 12].forEach((s, i) => this._tone('square', NOTE(72 + s), NOTE(72 + s), 0.5, 0.08 * vol, { delay: i * 0.02, lp: 3500, verb: true }));
        this._noiseHit(0.5, 0.12 * vol, 'highpass', 3000);
        break;
      case 'qualify':
        [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => this._tone('triangle', NOTE(n + 7), NOTE(n + 7), 0.35, 0.16 * vol, { delay: i * 0.07, verb: true }));
        this._crowd(1.6, 0.18 * vol);
        break;
      case 'eliminated':
        [67, 66, 65, 61].forEach((n, i) => this._tone('sawtooth', NOTE(n - 12), NOTE(n - 12) * (i === 3 ? 0.94 : 1), i === 3 ? 0.9 : 0.32, 0.09 * vol, { delay: i * 0.33, lp: 1200, vib: i === 3 ? 6 : 0 }));
        break;
      case 'star':
        if (!this._throttle('star', 40)) return;
        [84, 88, 91].forEach((n, i) => this._tone('sine', NOTE(n) * p, NOTE(n) * p, 0.18, 0.12 * vol, { delay: i * 0.045, verb: true }));
        break;
      case 'pop':
        if (!this._throttle('pop', 30)) return;
        this._tone('sine', 900 * p, 200 * p, 0.09, 0.14 * vol);
        break;
      case 'crack':
        if (!this._throttle('crack', 30)) return;
        this._noiseHit(0.12, 0.12 * vol, 'bandpass', 1400 * p, 3);
        this._tone('triangle', 300 * p, 180 * p, 0.12, 0.08 * vol);
        break;
      case 'click':
        this._tone('sine', 700, 1100, 0.06, 0.12 * vol);
        break;
      case 'hover':
        if (!this._throttle('hover', 50)) return;
        this._tone('sine', 900, 1000, 0.04, 0.05 * vol);
        break;
      case 'coin':
        this._tone('square', NOTE(88), NOTE(88), 0.08, 0.06 * vol, { lp: 4000 });
        this._tone('square', NOTE(95), NOTE(95), 0.25, 0.06 * vol, { delay: 0.07, lp: 4000 });
        break;
      case 'levelup':
        [72, 76, 79, 84, 88].forEach((n, i) => this._tone('triangle', NOTE(n), NOTE(n), 0.3, 0.14 * vol, { delay: i * 0.09, verb: true }));
        break;
      case 'crown':
        [72, 76, 79, 84, 79, 84, 88, 91].forEach((n, i) => this._tone('square', NOTE(n), NOTE(n), 0.3, 0.07 * vol, { delay: i * 0.1, lp: 3000, verb: true }));
        this._crowd(3, 0.25 * vol);
        break;
      case 'whoosh':
        this._noiseHit(0.4, 0.12 * vol, 'bandpass', 400, 1, 0, 3000);
        break;
      case 'grab':
        if (!this._throttle('grab', 120)) return;
        this._tone('sine', 260 * p, 340 * p, 0.1, 0.12 * vol);
        break;
      case 'wobble':
        if (!this._throttle('wobble', 120)) return;
        this._tone('sine', 220 * p, 260 * p, 0.3, 0.1 * vol, { vib: 9 });
        break;
      case 'respawn':
        this._tone('sine', 400, 900, 0.25, 0.1 * vol);
        this._noiseHit(0.2, 0.06 * vol, 'highpass', 3000);
        break;
      case 'cheer':
        this._crowd(2, 0.2 * vol);
        break;
      case 'reveal':
        for (let i = 0; i < 8; i++) this._tone('square', NOTE(76 + (i % 4) * 3), NOTE(76 + (i % 4) * 3), 0.06, 0.05 * vol, { delay: i * 0.06, lp: 3000 });
        break;
      default: break;
    }
  }

  _crowd(dur, vol) {
    if (!this.ctx) return;
    const c = this.ctx; const t = c.currentTime;
    for (let i = 0; i < 3; i++) {
      const n = c.createBufferSource(); n.buffer = this._noise; n.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700 + i * 500; f.Q.value = 1.5;
      const lfo = c.createOscillator(); lfo.frequency.value = 3 + i * 1.7; const lg = c.createGain(); lg.gain.value = 250;
      lfo.connect(lg); lg.connect(f.frequency);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      n.connect(f); f.connect(g); g.connect(this.sfxBus); g.connect(this.verbSend);
      n.start(t); n.stop(t + dur + 0.1); lfo.start(t); lfo.stop(t + dur + 0.1);
    }
  }
}
