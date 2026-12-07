// Renders skin thumbnails with a small offscreen renderer (lazy, cached)
import * as THREE from 'three';
import { Wobbler } from '../char/wobbler.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export class Thumbs {
  constructor() {
    this.cache = new Map();
    this.queue = [];
    this.renderer = null;
  }
  _init() {
    if (this.renderer) return;
    const canvas = document.createElement('canvas');
    canvas.width = 192; canvas.height = 192;
    this.renderer = this._makeRenderer(canvas);
    if (!this.scene) { // the scene and model outlive the renderer, which is dropped when idle
      this.scene = new THREE.Scene();
      this.scene.environmentIntensity = 0.9;
      const sun = new THREE.DirectionalLight('#fff4e0', 2.6); sun.position.set(2, 4, 5);
      this.scene.add(sun, new THREE.HemisphereLight('#cdeeff', '#ffc2e0', 1.0));
      this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
      this.cam.position.set(1.05, 1.5, 4.3); this.cam.lookAt(0, 0.8, 0);
      this.wob = new Wobbler('strawberry');
      this.wob.root.position.y = 0.48;
      this.wob.root.rotation.y = 0;
      this.scene.add(this.wob.root);
    }
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pm.fromScene(new RoomEnvironment(), 0.04);
    pm.dispose();
    this.scene.environment = this.envRT.texture;
  }
  _makeRenderer(canvas) {
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(192, 192, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    return r;
  }
  get(id) { return this.cache.get(id); }
  request(id, cb) {
    if (this.cache.has(id)) { cb(this.cache.get(id)); return; }
    this.queue.push({ id, cb });
  }
  // Thumbnails are cached as images, so the second WebGL context (and the GPU memory it holds) is only kept while
  // there is work; it is released a few seconds after the queue empties.
  _release() {
    if (!this.renderer || this.queue.length) return;
    this.envRT.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer = null;
  }
  pump(n = 3) {
    if (!this.queue.length) return;
    clearTimeout(this._idleT);
    this._idleT = setTimeout(() => this._release(), 5000);
    this._init();
    for (let i = 0; i < n && this.queue.length; i++) {
      const { id, cb } = this.queue.shift();
      if (this.cache.has(id)) { cb(this.cache.get(id)); continue; }
      this.wob.setSkin(id);
      for (let k = 0; k < 6; k++) this.wob.update(1 / 30, { mode: 'idle', speed: 0, yaw: 0.35, vel: new THREE.Vector3() });
      this.wob.u.uBlink.value = 0;
      this.wob.u.uMouth.value = 0.45; this.wob.u.uHappy.value = 0.2;
      this.renderer.render(this.scene, this.cam);
      const url = this.renderer.domElement.toDataURL('image/png');
      this.cache.set(id, url);
      cb(url);
    }
  }
}
