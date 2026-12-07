// Renderer, post-processing and adaptive quality.
// The pipeline (post-processing or direct, shadow filter, material types) is picked ONCE at boot from the device tier,
// so shader programs never have to be recompiled mid-game (recompiles were the big stutters). At runtime only cheap
// knobs move: resolution, bloom, shadow-map size and character LOD distances.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TIER, detectTier } from './tier.js';

export const SHADOW_LAYER = 1;

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uVignette: { value: 0.28 }, uSat: { value: 1.18 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uVignette; uniform float uSat;
    varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.299,0.587,0.114));
      c.rgb = mix(vec3(l), c.rgb, uSat);
      vec2 d = vUv - 0.5;
      c.rgb *= 1.0 - dot(d, d) * uVignette * 2.2;
      c.rgb += vec3(0.018, 0.006, 0.03) * (1.0 - l);
      gl_FragColor = c;
    }`,
};

// Direct-render path: fold the same colour grade (saturation + warm lift) into the tone-mapping step of every material,
// so cheaper devices keep the look without an extra full-screen pass. The vignette is a CSS overlay.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) {
    float l = dot( color, vec3( 0.299, 0.587, 0.114 ) );
    color = max( mix( vec3( l ), color, 1.18 ), 0.0 );
    color += vec3( 0.018, 0.006, 0.03 ) * ( 1.0 - clamp( l, 0.0, 1.0 ) );
    return ACESFilmicToneMapping( color );
  }`);

const TEX_SLOTS = ['map', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'aoMap', 'bumpMap'];

// Per-tier starting point. dpr = preferred pixel ratio cap; maxDpr = what auto quality may climb to when there is headroom.
const PRESETS = {
  high: { dpr: 1.5, maxDpr: 1.75, shadow: 2048, shadowExtent: 38, staticShadows: true, lod: 1, bloom: true },
  medium: { dpr: 1.0, maxDpr: 1.25, shadow: 1024, shadowExtent: 32, staticShadows: true, lod: 0.8, bloom: false },
  low: { dpr: 0.85, maxDpr: 1.0, shadow: 1024, shadowExtent: 22, staticShadows: false, lod: 0.6, bloom: false },
};
// Phones have small screens in CSS pixels but 2-3x pixel ratios: allow a sharper picture there.
const MOBILE_DPR = { high: [1.5, 2], medium: [1.25, 1.75], low: [1.0, 1.25] };
// Hard cap on drawn pixels per tier. Big or high-DPI screens would otherwise ask for 6-8 megapixel buffers (x4 for
// MSAA), which is how browsers run out of GPU memory and drop the WebGL context (the screen goes blank).
const MAX_PIXELS = { high: 3.7e6, medium: 2.8e6, low: 2.1e6 };

// Read the GPU name from a short-lived context, so the real one can be created with the right options for its tier.
function probeTier(isMobile, quality) {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return null;
    const tier = detectTier(gl, isMobile, quality);
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return tier;
  } catch (e) { return null; }
}

// Auto-quality ladder: each step down trades a bit of sharpness/detail for frame time. Never touches shader programs.
// shadowEvery = redraw the shadow map every Nth frame.
const STEPS = [
  { res: 1.0, bloom: true, shadowK: 1, lodK: 1, shadowEvery: 1 },
  { res: 0.87, bloom: true, shadowK: 1, lodK: 0.9, shadowEvery: 1 },
  { res: 0.76, bloom: false, shadowK: 1, lodK: 0.8, shadowEvery: 1 },
  { res: 0.66, bloom: false, shadowK: 0.5, lodK: 0.7, shadowEvery: 2 },
  { res: 0.58, bloom: false, shadowK: 0.5, lodK: 0.55, shadowEvery: 2 },
];

export class Gfx {
  constructor(canvas, { isMobile = false, quality = 'auto' } = {}) {
    this.canvas = canvas;
    // decide the device tier before ANY material is created (materials read TIER). The post-processing path draws
    // into its own multisampled target, so the canvas itself only needs MSAA when we render straight to it
    // (saves ~100 MB of GPU memory on big screens).
    const probed = probeTier(isMobile, quality);
    const r = new THREE.WebGLRenderer({ canvas, antialias: probed ? probed !== 'high' : true, powerPreference: 'high-performance', stencil: false });
    this.renderer = r;
    this.tier = probed || detectTier(r.getContext(), isMobile, quality);
    this.isMobile = isMobile;
    this.useComposer = this.tier === 'high';
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = this.useComposer ? THREE.ACESFilmicToneMapping : THREE.CustomToneMapping;
    r.toneMappingExposure = 0.95;
    r.shadowMap.enabled = true;
    r.shadowMap.type = this.tier === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    r.info.autoReset = true;
    // Shadow-only meshes (low-poly character stand-ins) live on SHADOW_LAYER. three.js tests layers against the
    // main camera in the shadow pass too, so switch that layer on just while the shadow maps are drawn.
    const sm = r.shadowMap, drawShadows = sm.render.bind(sm);
    sm.render = (lights, scene, camera) => {
      const had = camera.layers.isEnabled(SHADOW_LAYER);
      camera.layers.enable(SHADOW_LAYER);
      try { drawShadows(lights, scene, camera); } finally { if (!had) camera.layers.disable(SHADOW_LAYER); }
    };

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 1600);
    this.camera.position.set(0, 6, -10);

    this._buildEnvMap();
    this.scene.environmentIntensity = 0.55;
    // flip the studio environment so glossy floors don't mirror its bright ceiling panels (bloom glare)
    this.scene.environmentRotation.set(Math.PI, 0, 0);

    this.quality = this.tier;
    this.preset = this._presetFor(this.tier);
    this.step = 0; // auto-quality step (0 = best for this preset, higher = lighter)
    this.boost = false; // auto quality found headroom: allow preset.maxDpr
    this.autoQuality = true;
    this.hold = false; // true while shaders compile: skip rendering (an overlay covers the canvas)
    this._samples = [];
    this._good = 0;
    this._holdUntil = 0;
    this._failedUp = 0;
    this._lastUp = 0;

    if (this.useComposer) this._setupComposer();
    this._vignette = document.getElementById('vignette');
    if (this._vignette) this._vignette.classList.toggle('on', !this.useComposer);
    this._apply();
    window.addEventListener('resize', () => this.resize());

    // GPU resets, driver updates, sleep/wake or memory pressure can make the browser drop the WebGL context.
    // three.js re-creates its GL state on restore; we rebuild what lives only on the GPU (the environment map)
    // and let the app pause and re-warm shaders behind an overlay instead of showing a blank canvas.
    this.lost = false;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (this.lost) return;
      this.lost = true;
      if (this.onContextLost) this.onContextLost();
    }, false);
    canvas.addEventListener('webglcontextrestored', () => {
      this._buildEnvMap();
      this.lost = false;
      this._samples.length = 0;
      if (this.onContextRestored) this.onContextRestored();
    }, false);
  }

  // Studio-light environment map. It only exists on the GPU, so it is rebuilt after a context restore.
  _buildEnvMap() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const old = this.envRT;
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.035);
    pmrem.dispose();
    this.envTex = this.envRT.texture;
    this.scene.environment = this.envTex;
    if (old) old.dispose();
  }

  _setupComposer() {
    const r = this.renderer;
    const size = r.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(Math.max(1, size.x), Math.max(1, size.y), { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(r, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.35, 1.7);
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
  }

  // Manual quality from the settings menu ('auto' | 'high' | 'medium' | 'low'). Changes knobs only, never materials.
  setQuality(q) {
    this.autoQuality = q === 'auto';
    this.quality = this.autoQuality ? this.tier : q;
    this.preset = this._presetFor(this.quality);
    this.step = 0; this.boost = false; this._samples.length = 0; this._good = 0;
    this._apply();
  }

  _presetFor(q) {
    const p = { ...(PRESETS[q] || PRESETS.medium) };
    if (this.isMobile && MOBILE_DPR[q]) [p.dpr, p.maxDpr] = MOBILE_DPR[q];
    return p;
  }

  get charShadows() { return true; }
  get lodScale() { return this.preset.lod * STEPS[this.step].lodK; }
  get staticShadows() { return this.preset.staticShadows; }
  get shadowSize() { return Math.max(512, Math.round(this.preset.shadow * STEPS[this.step].shadowK)); }

  _apply() {
    if (this.bloom) this.bloom.enabled = this.preset.bloom && STEPS[this.step].bloom;
    if (this.onQualityChange) this.onQualityChange(this.quality);
    this.resize();
  }

  // Pixel ratio = device ratio, capped by the tier, by the pixel budget for this window size, then the auto-quality step
  _fitRatio(w, h) {
    const dpr = window.devicePixelRatio || 1;
    const cap = this.boost ? this.preset.maxDpr : this.preset.dpr;
    const budget = MAX_PIXELS[this.quality] || MAX_PIXELS.medium;
    const fit = Math.sqrt(budget / Math.max(1, w * h));
    this.pixelRatio = Math.max(0.5, Math.min(dpr, cap, fit) * STEPS[this.step].res);
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const r = this.renderer;
    this._fitRatio(w, h);
    if (r.getPixelRatio() !== this.pixelRatio) r.setPixelRatio(this.pixelRatio);
    r.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 74 : 62;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setPixelRatio(this.pixelRatio);
      this.composer.setSize(w, h);
      this.bloom.setSize(Math.floor(w * this.pixelRatio * 0.5), Math.floor(h * this.pixelRatio * 0.5));
    }
  }

  // Auto quality. `active` is false in menus, while paused, during ads and while loading, so those frames don't count.
  trackFps(dt, now, active = true) {
    if (!this.autoQuality || !active || this.hold || this.lost || document.hidden) { this._samples.length = 0; return; }
    if (dt > 0.25) return; // a one-off hitch or tab switch, not sustained load
    this._samples.push(dt);
    if (this._samples.length < 40) return;
    const s = this._samples.sort((a, b) => a - b);
    const med = s[s.length >> 1], p90 = s[Math.floor(s.length * 0.9)];
    this._samples.length = 0;
    if (now < this._holdUntil) return;
    if (med > 1 / 50 || p90 > 1 / 33) {
      this._good = 0;
      if (this.boost) { this.boost = false; this._failedUp = now; }
      else if (this.step < STEPS.length - 1) { if (now - this._lastUp < 5000) this._failedUp = now; this.step++; }
      else return;
      this._holdUntil = now + 1200;
      this._apply();
    } else if (med < 1 / 57 && p90 < 1 / 45) {
      // steady 60: carefully give some quality back (but never straight after a failed attempt)
      if (++this._good < 8 || now - this._failedUp < 45000) return;
      this._good = 0;
      if (this.step > 0) this.step--;
      else if (!this.boost && this.preset.maxDpr > this.preset.dpr && (window.devicePixelRatio || 1) > this.preset.dpr) this.boost = true;
      else return;
      this._lastUp = now;
      this._holdUntil = now + 1500;
      this._apply();
    } else this._good = 0;
  }

  // Compile every shader the scene needs (off the main thread where the browser supports it), then draw one
  // hidden frame so textures, buffers and shadow shaders are uploaded too. Call behind a loading/transition overlay.
  async prewarm(timeoutMs = 6000) {
    const r = this.renderer;
    this.hold = true;
    try {
      // the composer draws the scene into its own target: compile the variants for that target, not the screen
      const target = this.composer ? this.composer.readBuffer : null;
      const prev = r.getRenderTarget();
      r.setRenderTarget(target);
      const p = r.compileAsync(this.scene, this.camera);
      r.setRenderTarget(prev);
      await Promise.race([p, new Promise((res) => setTimeout(res, timeoutMs))]);
      // upload every texture now rather than on the frame it first shows up
      const seen = new Set();
      this.scene.traverse((o) => {
        const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of mats) for (const k of TEX_SLOTS) { const t = m[k]; if (t && t.isTexture && !seen.has(t)) { seen.add(t); r.initTexture(t); } }
      });
    } catch (e) { /* fall back to compiling on first draw */ }
    this.hold = false;
    try { this.render(0); } catch (e) { /* ignore */ }
  }

  render() {
    if (this.hold || this.lost) return;
    const every = STEPS[this.step].shadowEvery;
    const sm = this.renderer.shadowMap;
    sm.autoUpdate = every <= 1;
    if (every > 1) sm.needsUpdate = (this._frame = (this._frame || 0) + 1) % every === 0;
    if (this.useComposer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}
