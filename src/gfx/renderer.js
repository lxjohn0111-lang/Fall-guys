// Renderer, post-processing and adaptive quality
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uVignette: { value: 0.28 }, uSat: { value: 1.18 }, uTime: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uVignette; uniform float uSat; uniform float uTime;
    varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.299,0.587,0.114));
      c.rgb = mix(vec3(l), c.rgb, uSat);
      vec2 d = vUv - 0.5;
      float v = 1.0 - dot(d, d) * uVignette * 2.2;
      c.rgb *= v;
      // subtle warm lift in shadows
      c.rgb += vec3(0.018, 0.006, 0.03) * (1.0 - l);
      gl_FragColor = c;
    }`,
};

export class Gfx {
  constructor(canvas) {
    this.canvas = canvas;
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.95;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = r;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 1600);
    this.camera.position.set(0, 6, -10);

    const pmrem = new THREE.PMREMGenerator(r);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.55;
    // flip the studio environment so glossy floors don't mirror its bright ceiling panels (bloom glare)
    this.scene.environmentRotation.set(Math.PI, 0, 0);

    this.quality = 'high';
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
    this.useComposer = true;
    this.fpsSamples = [];
    this.autoQuality = true;
    this.lastQualityChange = 0;

    this._setupComposer();
    this.resize();
    window.addEventListener('resize', () => this.resize());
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

  setQuality(q) {
    this.quality = q;
    const dpr = window.devicePixelRatio || 1;
    const r = this.renderer;
    if (q === 'high') {
      this.pixelRatio = Math.min(dpr, 1.75);
      this.useComposer = true;
      r.shadowMap.enabled = true;
      this.shadowSize = 2048;
    } else if (q === 'medium') {
      this.pixelRatio = Math.min(dpr, 1.25);
      this.useComposer = true;
      r.shadowMap.enabled = true;
      this.shadowSize = 1024;
    } else {
      this.pixelRatio = Math.min(dpr, 0.9);
      this.useComposer = false;
      r.shadowMap.enabled = false;
      this.shadowSize = 512;
    }
    this.onQualityChange && this.onQualityChange(q);
    this.resize();
    // materials need recompilation when shadow state changes
    this.scene.traverse((o) => { if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; }); } });
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 74 : 62;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setPixelRatio(this.pixelRatio);
      this.composer.setSize(w, h);
      this.bloom.setSize(Math.floor(w * this.pixelRatio * 0.5), Math.floor(h * this.pixelRatio * 0.5));
    }
  }

  trackFps(dt, now) {
    if (!this.autoQuality) return;
    this.fpsSamples.push(dt);
    if (this.fpsSamples.length < 120) return;
    const avg = this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length;
    this.fpsSamples.length = 0;
    const fps = 1 / avg;
    if (now - this.lastQualityChange < 4000) return;
    if (fps < 38 && this.quality === 'high') { this.setQuality('medium'); this.lastQualityChange = now; }
    else if (fps < 30 && this.quality === 'medium') { this.setQuality('low'); this.lastQualityChange = now; }
  }

  render(time) {
    if (this.useComposer) {
      this.grade.uniforms.uTime.value = time;
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
