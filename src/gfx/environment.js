// Sky, lighting, slime sea, clouds, floating candy islands, balloons & blimp
import * as THREE from 'three';
import { PhysMat } from './tier.js';
import { Builder } from './builder.js';
import { M } from './materials.js';
import { slimeNormal, textTexture } from './textures.js';
import { rng } from '../core/utils.js';

const _up = new THREE.Vector3(0, 1, 0);

export const THEMES = {
  day: { top: '#2a7dff', mid: '#8fd6ff', horizon: '#ffe3f4', sun: '#fff1d6', sunI: 2.7, sky: '#bfe6ff', ground: '#e8a8d0', hemiI: 0.75, fog: '#ffd6ee', slime: '#f23d9a', slimeDeep: '#8a0f52', exposure: 0.95, sunDir: [0.45, 0.8, -0.35] },
  sunset: { top: '#4b35c9', mid: '#ff8fb8', horizon: '#ffcf7a', sun: '#ffc48a', sunI: 2.5, sky: '#ffbcdc', ground: '#7a5bef', hemiI: 0.75, fog: '#ffb8a0', slime: '#8040f0', slimeDeep: '#2a0a6a', exposure: 0.98, sunDir: [-0.6, 0.45, -0.5] },
  pastel: { top: '#6fbaff', mid: '#c4e8ff', horizon: '#fff2c8', sun: '#fff6e0', sunI: 2.6, sky: '#d0ecff', ground: '#f0c0dc', hemiI: 0.78, fog: '#ffeedd', slime: '#1fb4f0', slimeDeep: '#064a8a', exposure: 0.94, sunDir: [0.3, 0.85, 0.4] },
  twilight: { top: '#140f4a', mid: '#5b3bc9', horizon: '#ff8fd0', sun: '#ffd0f0', sunI: 2.0, sky: '#8f7bff', ground: '#ff7ab6', hemiI: 0.95, fog: '#a070e0', slime: '#20d8a8', slimeDeep: '#064a4a', exposure: 1.05, sunDir: [0.5, 0.6, 0.5], stars: true },
  golden: { top: '#3570ff', mid: '#ffb06b', horizon: '#fff0b0', sun: '#ffd79a', sunI: 2.7, sky: '#ffdcae', ground: '#b080f0', hemiI: 0.78, fog: '#ffd4a8', slime: '#f05a2d', slimeDeep: '#7a1008', exposure: 0.97, sunDir: [-0.4, 0.55, 0.6] },
  ice: { top: '#5aa8ff', mid: '#bfe6ff', horizon: '#f2fbff', sun: '#f4fbff', sunI: 2.5, sky: '#d8f0ff', ground: '#a8c8f0', hemiI: 0.95, fog: '#e6f6ff', slime: '#7fd4ff', slimeDeep: '#1a5a8a', exposure: 0.95, sunDir: [0.4, 0.55, -0.5], decor: 'ice', particles: 'snow', cloudCol: '#ffffff' },
  neon: { top: '#05031a', mid: '#1e0a4a', horizon: '#9a2ad0', sun: '#b07aff', sunI: 1.1, sky: '#6a4bff', ground: '#ff3df0', hemiI: 0.9, fog: '#1a0838', slime: '#12063a', slimeDeep: '#030110', seaGlow: '#6a1aa0', seaGlowI: 0.18, exposure: 1.1, sunDir: [0.3, 0.7, 0.4], stars: true, decor: 'neon', particles: 'motes', clouds: false, balloons: false },
  lava: { top: '#2a0a12', mid: '#a8321a', horizon: '#ff9a3a', sun: '#ffb070', sunI: 2.2, sky: '#ff9a6a', ground: '#5a1a1a', hemiI: 0.75, fog: '#7a2a1a', slime: '#ff5a10', slimeDeep: '#a01800', seaGlow: '#ff4a00', seaGlowI: 1.1, exposure: 1.0, sunDir: [-0.5, 0.5, 0.4], decor: 'lava', particles: 'embers', cloudCol: '#5a4048', balloons: false },
  jungle: { top: '#2a9aff', mid: '#9ff0d8', horizon: '#fff6c0', sun: '#fff2c8', sunI: 2.8, sky: '#c8f0ff', ground: '#6ac86a', hemiI: 0.8, fog: '#d6f5e0', slime: '#1fd0c0', slimeDeep: '#06604a', exposure: 0.96, sunDir: [0.5, 0.75, 0.3], decor: 'jungle', particles: 'fireflies' },
  space: { top: '#020208', mid: '#120a38', horizon: '#5a2ab0', sun: '#d8d0ff', sunI: 2.0, sky: '#8a7aff', ground: '#3a1a6a', hemiI: 0.85, fog: '#140a30', slime: '#3a1a8a', slimeDeep: '#05020f', seaGlow: '#7a4aff', seaGlowI: 0.45, exposure: 1.08, sunDir: [0.6, 0.5, -0.3], stars: true, decor: 'space', particles: 'dust', clouds: false, balloons: false },
  carnival: { top: '#0c0a3a', mid: '#3a2a8a', horizon: '#ff8a5a', sun: '#ffd0a0', sunI: 1.6, sky: '#8a7aff', ground: '#ff8a5a', hemiI: 0.95, fog: '#3a2a6a', slime: '#ff5fa2', slimeDeep: '#5a0a3a', seaGlow: '#ff3d8b', seaGlowI: 0.2, exposure: 1.08, sunDir: [-0.4, 0.6, 0.5], stars: true, decor: 'carnival', particles: 'motes', cloudCol: '#8a80c0' },
  factory: { top: '#3d62b0', mid: '#9fc4ee', horizon: '#ffe4bc', sun: '#ffe6c4', sunI: 2.6, sky: '#c4dcff', ground: '#f0b070', hemiI: 0.8, fog: '#f4dcc0', slime: '#ffae1a', slimeDeep: '#8a4400', exposure: 0.96, sunDir: [-0.45, 0.7, 0.35] },
  arcade: { top: '#0a0630', mid: '#2e1478', horizon: '#ff4fc8', sun: '#ffc0f0', sunI: 1.5, sky: '#7a5aff', ground: '#3fd0ff', hemiI: 1.0, fog: '#2a1260', slime: '#2a0a6a', slimeDeep: '#08021a', seaGlow: '#a02ae0', seaGlowI: 0.3, exposure: 1.08, sunDir: [0.35, 0.65, -0.45], stars: true, decor: 'neon', particles: 'motes', clouds: false, balloons: false },
  ocean: { top: '#0b4a9a', mid: '#2aa6d8', horizon: '#aef6ff', sun: '#e8fbff', sunI: 2.3, sky: '#9feaff', ground: '#2a8aa8', hemiI: 0.95, fog: '#7ad6ea', slime: '#0e8ec0', slimeDeep: '#02305a', seaGlow: '#0a6aa0', seaGlowI: 0.12, exposure: 0.98, sunDir: [0.25, 0.85, 0.3], decor: 'reef', particles: 'bubbles', cloudCol: '#dff8ff' },
  storm: { top: '#151530', mid: '#3c3c6a', horizon: '#8a86b8', sun: '#d8d8ff', sunI: 1.7, sky: '#8a90c8', ground: '#4a4a6a', hemiI: 1.0, fog: '#4c4c78', slime: '#5a3ac8', slimeDeep: '#120838', seaGlow: '#4a2ab0', seaGlowI: 0.12, exposure: 1.08, sunDir: [-0.35, 0.7, -0.4], decor: 'storm', particles: 'rain', cloudCol: '#6a6a8e', balloons: false, lightning: true },
  bakery: { top: '#ff8ab8', mid: '#ffcfb4', horizon: '#fff3d6', sun: '#fff0d8', sunI: 2.6, sky: '#ffe0f0', ground: '#d8945a', hemiI: 0.8, fog: '#ffe2d0', slime: '#7a3a18', slimeDeep: '#2e1206', exposure: 0.95, sunDir: [0.4, 0.75, -0.3], particles: 'motes' },
  toybox: { top: '#2f86ff', mid: '#9edcff', horizon: '#fff6d8', sun: '#fff4dc', sunI: 2.8, sky: '#c8ecff', ground: '#ffb0d0', hemiI: 0.78, fog: '#ffeede', slime: '#ff8a1a', slimeDeep: '#8a2a00', exposure: 0.94, sunDir: [0.5, 0.8, 0.2] },
  lagoon: { top: '#1a8aff', mid: '#8fe8ff', horizon: '#e8fff6', sun: '#fff8e0', sunI: 2.7, sky: '#c0f0ff', ground: '#7ad0a0', hemiI: 0.82, fog: '#d0f6f0', slime: '#18c8b8', slimeDeep: '#045a5a', exposure: 0.95, sunDir: [0.3, 0.8, -0.4], decor: 'jungle', particles: 'fireflies' },
};

const SkyShader = {
  uniforms: {
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uTime: { value: 0 }, uStars: { value: 0 },
  },
  vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
  fragmentShader: `
    uniform vec3 uTop, uMid, uHorizon, uSunDir, uSunCol; uniform float uTime, uStars;
    varying vec3 vDir;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
    void main(){
      vec3 d = normalize(vDir);
      float y = d.y;
      vec3 c = mix(uHorizon, uMid, smoothstep(-0.02, 0.28, y));
      c = mix(c, uTop, smoothstep(0.25, 0.95, y));
      c = mix(c, uHorizon * 0.92, smoothstep(0.0, -0.4, y));
      float s = max(dot(d, normalize(uSunDir)), 0.0);
      c += uSunCol * (pow(s, 600.0) * 3.0 + pow(s, 24.0) * 0.35 + pow(s, 4.0) * 0.08);
      if (uStars > 0.5) {
        vec3 g = floor(d * 220.0);
        float st = step(0.996, h(g)) * smoothstep(0.05, 0.4, y);
        c += vec3(st) * (0.6 + 0.4 * sin(uTime * 3.0 + h(g + 1.0) * 40.0));
      }
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export class Environment {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.root = new THREE.Group();
    this.root.name = 'environment';
    scene.add(this.root);

    // sky
    const skyMat = new THREE.ShaderMaterial({ ...SkyShader, uniforms: THREE.UniformsUtils.clone(SkyShader.uniforms), side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 48, 24), skyMat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    this.root.add(this.sky);

    // lights
    this.hemi = new THREE.HemisphereLight('#cdeeff', '#ffc2e0', 1.0);
    this.root.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff1d6', 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 220;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.035;
    this.sunTarget = new THREE.Object3D();
    this.sun.target = this.sunTarget;
    this.root.add(this.sun, this.sunTarget);
    this.sunDir = new THREE.Vector3(0.45, 0.8, -0.35).normalize();

    scene.fog = new THREE.Fog('#ffdff2', 220, 1100);

    this._buildSea();
    this._buildClouds();
    this._buildIslands();
    this._buildBalloons();
    this._buildBlimp();
    this.center = new THREE.Vector3();
    this.setTheme('day');
  }

  _buildSea() {
    const nm = slimeNormal();
    nm.repeat.set(40, 40);
    this.seaNormal = nm;
    const mat = PhysMat({
      color: '#ff4fa8', roughness: 0.18, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.12,
      normalMap: nm, normalScale: new THREE.Vector2(0.45, 0.45), sheen: 0.25, sheenColor: new THREE.Color('#ffd0ea'), envMapIntensity: 0.45,
    });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uDeep = { value: new THREE.Color('#b0186a') };
      mat.userData.sh = sh;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uDeep;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, uDeep, 0.55 * (1.0 - fres));
          totalEmissiveRadiance += diffuseColor.rgb * 0.06;`);
    };
    this.seaMat = mat;
    const geo = new THREE.PlaneGeometry(3000, 3000, 1, 1);
    geo.rotateX(-Math.PI / 2);
    this.sea = new THREE.Mesh(geo, mat);
    this.sea.receiveShadow = true;
    this.sea.position.y = -12;
    this.root.add(this.sea);
    // bubbles popping on the goo
    const bgeo = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    this.bubbles = new THREE.InstancedMesh(bgeo, PhysMat({ color: '#ff8fc8', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.75 }), 70);
    this.bubbleData = [];
    for (let i = 0; i < 70; i++) this.bubbleData.push({ x: 0, z: 0, t: Math.random() * 3, life: 1 + Math.random() * 2, s: 0.3 + Math.random() * 1.2 });
    this.root.add(this.bubbles);
  }

  _buildClouds() {
    const R = rng(1234);
    const b = new Builder();
    // far puffs are hundreds of metres away: a low-poly sphere with smooth normals reads the same
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const geoNear = new THREE.IcosahedronGeometry(1, 2);
    for (let i = 0; i < 34; i++) {
      const ang = (i / 34) * Math.PI * 2 + R() * 0.15;
      const dist = 260 + R() * 260;
      const cx = Math.cos(ang) * dist, cz = Math.sin(ang) * dist;
      const cy = -30 + R() * 90;
      const n = 6 + Math.floor(R() * 7);
      const sc = 9 + R() * 16;
      for (let k = 0; k < n; k++) {
        const r = sc * (0.5 + R() * 0.6);
        b.add(geo, 'cloud', [cx + (R() - 0.5) * sc * 3.2, cy + (R() - 0.3) * sc * 0.6, cz + (R() - 0.5) * sc * 1.6], [0, 0, 0], [r, r * 0.78, r]);
      }
    }
    // low clouds under the course
    for (let i = 0; i < 14; i++) {
      const cx = (R() - 0.5) * 220, cz = (R() - 0.5) * 320;
      const sc = 6 + R() * 8;
      for (let k = 0; k < 6; k++) {
        const r = sc * (0.5 + R() * 0.6);
        b.add(geoNear, 'cloud', [cx + (R() - 0.5) * sc * 3, -18 - R() * 8, cz + (R() - 0.5) * sc * 1.5], [0, 0, 0], [r, r * 0.6, r]);
      }
    }
    this.clouds = b.build('clouds', { castShadow: false, receiveShadow: false });
    this.root.add(this.clouds);
  }

  _buildIslands() {
    const R = rng(777);
    const b = new Builder();
    const rockGeo = new THREE.ConeGeometry(1, 1, 9, 4);
    // perturb rock
    const p = rockGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + Math.sin(x * 7 + y * 3) * 0.12 + Math.cos(z * 5 - y * 4) * 0.1;
      p.setXYZ(i, x * k, y, z * k);
    }
    rockGeo.computeVertexNormals();
    rockGeo.rotateX(Math.PI);
    const mats = ['radialPink', 'radialCyan', 'radialYellow', 'radialPurple'];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + R() * 0.2;
      const dist = 190 + R() * 150;
      const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
      const y = -6 + R() * 30;
      const s = 6 + R() * 10;
      b.add(rockGeo, 'rock', [x, y - s * 0.75, z], [0, R() * 6, 0], [s, s * 1.5, s], { uvScale: 0.08 });
      b.cyl(s * 1.02, s * 0.96, s * 0.25, 'grass', [x, y, z], null, 18, { uvScale: 0.12 });
      b.torus(s * 0.98, s * 0.06, 'lime', [x, y + s * 0.1, z], [Math.PI / 2, 0, 0], 28, 6);
      // props
      const props = 3 + Math.floor(R() * 4);
      for (let k = 0; k < props; k++) {
        const a = R() * Math.PI * 2, rr = R() * s * 0.7;
        const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr, py = y + s * 0.12;
        const kind = Math.floor(R() * 5);
        const ss = s * 0.12 * (0.7 + R() * 0.6);
        if (kind === 0) { // lollipop tree
          b.cyl(ss * 0.12, ss * 0.12, ss * 4, 'white', [px, py + ss * 2, pz], null, 8);
          b.cyl(ss * 1.4, ss * 1.4, ss * 0.35, mats[k % 4], [px, py + ss * 4.4, pz], [Math.PI / 2, R() * 3, 0], 24);
        } else if (kind === 1) { // gumdrop bush
          b.sphere(ss * 1.4, ['pink', 'lime', 'yellow', 'purple', 'cyan'][k % 5], [px, py + ss * 0.6, pz], [1, 0.9, 1], 14);
          b.cone(ss * 0.4, ss * 0.6, 'white', [px, py + ss * 1.9, pz], null, 8);
        } else if (kind === 2) { // mushroom
          b.cyl(ss * 0.4, ss * 0.5, ss * 2.2, 'cream', [px, py + ss * 1.1, pz], null, 12);
          b.sphere(ss * 1.6, 'red', [px, py + ss * 2.3, pz], [1, 0.55, 1], 18);
          for (let q = 0; q < 5; q++) { const qa = q * 1.25; b.sphere(ss * 0.28, 'white', [px + Math.cos(qa) * ss * 1.0, py + ss * 2.75, pz + Math.sin(qa) * ss * 1.0], [1, 0.5, 1], 8); }
        } else if (kind === 3) { // candy cane
          b.cyl(ss * 0.25, ss * 0.25, ss * 4, 'stripeWR', [px, py + ss * 2, pz], null, 10);
          b.torus(ss * 0.8, ss * 0.25, 'stripeWR', [px + ss * 0.8, py + ss * 4, pz], [0, 0, 0], 16, 8, Math.PI);
        } else { // swirl tree
          b.cyl(ss * 0.2, ss * 0.3, ss * 3, 'wood', [px, py + ss * 1.5, pz], null, 8);
          for (let q = 0; q < 3; q++) b.sphere(ss * (1.4 - q * 0.35), ['mint', 'lime', 'mint'][q], [px, py + ss * (3 + q * 1.0), pz], 1, 14);
        }
      }
      // a waterfall of goo dripping from some islands
      if (i % 3 === 0) b.cyl(s * 0.12, s * 0.2, s * 3, 'pink', [x + s * 0.8, y - s * 1.2, z], null, 10);
    }
    this.islands = b.build('islands', { castShadow: false });
    this.root.add(this.islands);
  }

  _buildBalloons() {
    const geo = new THREE.SphereGeometry(1, 14, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setY(i, y * (y < 0 ? 1.25 : 1.1)); const k = y < -0.6 ? 0.85 : 1; pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); }
    geo.computeVertexNormals();
    const mat = PhysMat({ roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.5 });
    const N = 60;
    this.balloons = new THREE.InstancedMesh(geo, mat, N);
    this.balloonData = [];
    const cols = ['#ff5fa2', '#ffd23f', '#3fd0ff', '#8be04e', '#9b6bff', '#ff8a3d', '#ff4d5e', '#5ef2c2'];
    const R = rng(55);
    for (let i = 0; i < N; i++) {
      const side = R() < 0.5 ? -1 : 1;
      this.balloonData.push({ x: side * (34 + R() * 110), y: 4 + R() * 50, z: (R() - 0.5) * 360, s: 1.4 + R() * 1.6, ph: R() * 10, sp: 0.5 + R() * 0.8 });
      this.balloons.setColorAt(i, new THREE.Color(cols[i % cols.length]));
    }
    this.root.add(this.balloons);
    // hot air balloons
    const hb = new Builder();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.4, dist = 220 + (i % 3) * 60;
      const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist, y = 30 + (i % 4) * 18;
      const g = new THREE.SphereGeometry(10, 16, 14);
      hb.add(g, ['stripeVPink', 'stripeVCyan', 'radialYellow', 'stripePW', 'stripeOW', 'radialRainbow'][i], [x, y, z], [0, 0, 0], [1, 1.2, 1]);
      hb.cyl(2.4, 2.0, 2.6, 'wood', [x, y - 17, z], null, 12);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; hb.cyl(0.12, 0.12, 6, 'rubber', [x + Math.cos(a) * 2.6, y - 13, z + Math.sin(a) * 2.6], null, 4); }
    }
    this.hotAir = hb.build('hotair', { castShadow: false });
    this.root.add(this.hotAir);
  }

  _buildBlimp() {
    const b = new Builder();
    const body = new THREE.SphereGeometry(10, 32, 20);
    b.add(body, 'white', [0, 0, 0], [0, 0, 0], [1, 1, 2.6]);
    for (const [rx, rz] of [[0, 1], [Math.PI / 2, 1], [Math.PI, 1], [-Math.PI / 2, 1]]) {
      b.group([0, 0, -22], [0, 0, rx], () => { b.box(0.6, 7, 6, 'pink', [0, 6, 0], null, 0.3); });
      void rz;
    }
    b.box(5, 3, 9, 'purple', [0, -10.5, 2], null, 0.8);
    for (let i = 0; i < 4; i++) b.sphere(0.5, 'bulb', [2.6, -10.5, -1 + i * 2], [0.4, 1, 1], 8);
    b.torus(10.05, 0.4, 'pink', [0, 0, 6], [0, 0, 0], 40, 8);
    b.torus(10.05, 0.4, 'pink', [0, 0, -6], [0, 0, 0], 40, 8);
    this.blimp = b.build('blimp', { castShadow: false });
    const tex = textTexture('WOBBLE ROYALE', { w: 1024, h: 256, bg: '#ff3d8b', border: '#ffd23f', font: 120 });
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(30, 7.5), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.35, side: THREE.DoubleSide }));
    banner.position.set(10.2, 0, 0); banner.rotation.y = Math.PI / 2;
    const banner2 = banner.clone(); banner2.position.x = -10.2; banner2.rotation.y = -Math.PI / 2;
    this.blimp.add(banner, banner2);
    this.blimp.scale.setScalar(1.2);
    this.root.add(this.blimp);
  }

  setTheme(name) {
    const th = THEMES[name] || THEMES.day;
    this.theme = th;
    const u = this.sky.material.uniforms;
    u.uTop.value.set(th.top); u.uMid.value.set(th.mid); u.uHorizon.value.set(th.horizon);
    u.uSunCol.value.set(th.sun);
    u.uStars.value = th.stars ? 1 : 0;
    this.sunDir.set(...th.sunDir).normalize();
    u.uSunDir.value.copy(this.sunDir);
    this.sun.color.set(th.sun); this.sun.intensity = th.sunI;
    this.hemi.color.set(th.sky); this.hemi.groundColor.set(th.ground); this.hemi.intensity = th.hemiI; this._flash = 0;
    this.scene.fog.color.set(th.fog);
    this.seaMat.color.set(th.slime);
    if (this.seaMat.sheenColor) this.seaMat.sheenColor.set(th.slime).lerp(new THREE.Color('#ffffff'), 0.5);
    if (this.seaMat.userData.sh) this.seaMat.userData.sh.uniforms.uDeep.value.set(th.slimeDeep);
    else this._pendingDeep = th.slimeDeep;
    this.bubbles.material.color.set(th.slime).lerp(new THREE.Color('#ffffff'), 0.35);
    if (this.renderer) this.renderer.toneMappingExposure = th.exposure;
    this.seaMat.emissive.set(th.seaGlow || '#000000');
    this.seaMat.emissiveIntensity = th.seaGlowI || 0;
    this.clouds.visible = th.clouds !== false;
    M('cloud').color.set(th.cloudCol || '#ffffff');
    M('cloud').emissive.set(th.cloudCol ? new THREE.Color(th.cloudCol).multiplyScalar(0.5) : '#d7d2ff');
    const bal = th.balloons !== false;
    this.balloons.visible = bal; this.hotAir.visible = bal; this.blimp.visible = th.decor !== 'space';
    this.setDecor(th.decor || 'candy');
    this.setParticles(th.particles || null);
  }

  setDecor(kind) {
    if (!this.decor) this.decor = { candy: this.islands };
    if (!this.decor[kind]) { this.decor[kind] = buildDecor(kind); this.root.add(this.decor[kind]); }
    for (const k of Object.keys(this.decor)) this.decor[k].visible = k === kind;
    this.decorKind = kind;
    if (this.center) this.decor[kind].position.set(this.center.x, 0, this.center.z);
  }

  setParticles(kind) {
    this.partKind = kind;
    if (!this.parts) {
      const N = 420;
      const geo = new THREE.IcosahedronGeometry(1, 0);
      this.partMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.8 });
      this.parts = new THREE.InstancedMesh(geo, this.partMat, N);
      this.parts.frustumCulled = false;
      this.partData = [];
      for (let i = 0; i < N; i++) this.partData.push({ x: (Math.random() - 0.5) * 80, y: Math.random() * 30, z: (Math.random() - 0.5) * 80, s: Math.random(), ph: Math.random() * 10 });
      this.root.add(this.parts);
    }
    this.parts.visible = !!kind;
    const look = { bubbles: ['#e8fbff', '#7ae0ff', 0.7], rain: ['#cfd8ff', '#9aa8ff', 0.5], snow: ['#ffffff', '#dff2ff', 0.5], embers: ['#ffb060', '#ff5a00', 2.4], fireflies: ['#f0ffb0', '#c8ff3a', 2.2], dust: ['#c8b8ff', '#8a6aff', 1.2], motes: ['#ffd0f8', '#ff3df0', 2.0] }[kind] || ['#ffffff', '#ffffff', 0];
    this.partMat.color.set(look[0]); this.partMat.emissive.set(look[1]); this.partMat.emissiveIntensity = look[2];
  }

  // position decorations around the play area
  layout(center, radius = 120, seaY = -12) {
    this.center.copy(center);
    this.clouds.position.set(center.x, 0, center.z);
    this.islands.position.set(center.x, 0, center.z);
    if (this.decor) for (const k of Object.keys(this.decor)) this.decor[k].position.set(center.x, 0, center.z);
    this.hotAir.position.set(center.x, 0, center.z);
    this.sea.position.set(center.x, seaY, center.z);
    this.seaY = seaY;
    this.radius = radius;
    for (const bd of this.bubbleData) { bd.x = center.x + (Math.random() - 0.5) * 160; bd.z = center.z + (Math.random() - 0.5) * 260; }
  }

  update(dt, t, focus) {
    if (this._pendingDeep && this.seaMat.userData.sh) { this.seaMat.userData.sh.uniforms.uDeep.value.set(this._pendingDeep); this._pendingDeep = null; }
    this.sky.position.copy(focus || this.center);
    this.sky.material.uniforms.uTime.value = t;
    this.seaNormal.offset.set(t * 0.004, t * 0.006);
    this.clouds.rotation.y = t * 0.004;
    this.hotAir.rotation.y = -t * 0.006;
    // sun & shadow follow focus
    const f = focus || this.center;
    this.sunTarget.position.copy(f);
    this.sun.position.copy(f).addScaledVector(this.sunDir, 110);
    // balloons
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    for (let i = 0; i < this.balloonData.length; i++) {
      const b = this.balloonData[i];
      p.set(this.center.x + b.x + Math.sin(t * 0.3 + b.ph) * 2, b.y + Math.sin(t * b.sp + b.ph) * 1.5, this.center.z + b.z);
      q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.sin(t * 0.8 + b.ph) * 0.1);
      s.setScalar(b.s);
      m.compose(p, q, s);
      this.balloons.setMatrixAt(i, m);
    }
    this.balloons.instanceMatrix.needsUpdate = true;
    // bubbles
    for (let i = 0; i < this.bubbleData.length; i++) {
      const b = this.bubbleData[i];
      b.t += dt;
      if (b.t > b.life) { b.t = 0; b.life = 1 + Math.random() * 2.5; b.x = this.center.x + (Math.random() - 0.5) * 160; b.z = this.center.z + (Math.random() - 0.5) * 260; b.s = 0.3 + Math.random() * 1.4; }
      const k = b.t / b.life;
      const sc = b.s * Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.5) * (k > 0.92 ? 0 : 1);
      p.set(b.x, (this.seaY ?? -12) - 0.05, b.z);
      s.set(sc, sc * 0.8, sc);
      m.compose(p, q.identity(), s);
      this.bubbles.setMatrixAt(i, m);
    }
    this.bubbles.instanceMatrix.needsUpdate = true;
    // ambient particles around the focus
    if (this.parts && this.parts.visible) {
      const fx = f.x, fy = f.y, fz = f.z;
      const kind = this.partKind;
      for (let i = 0; i < this.partData.length; i++) {
        const d = this.partData[i];
        if (kind === 'snow') { d.y -= dt * (1.2 + d.s); d.x += Math.sin(t * 0.7 + d.ph) * dt * 0.8; }
        else if (kind === 'rain') { d.y -= dt * (16 + d.s * 8); d.x += dt * 1.5; }
        else if (kind === 'bubbles') { d.y += dt * (0.8 + d.s * 1.2); d.x += Math.sin(t * 1.6 + d.ph) * dt * 0.5; }
        else if (kind === 'embers') { d.y += dt * (1.5 + d.s * 2); d.x += Math.sin(t * 1.3 + d.ph) * dt * 0.6; }
        else if (kind === 'fireflies') { d.x += Math.sin(t * 0.9 + d.ph) * dt * 0.9; d.z += Math.cos(t * 0.7 + d.ph * 2) * dt * 0.9; d.y += Math.sin(t * 1.7 + d.ph) * dt * 0.4; }
        else { d.y += dt * 0.25 * (d.s - 0.4); d.x += Math.sin(t * 0.3 + d.ph) * dt * 0.3; }
        if (d.y < -4) d.y += 34; if (d.y > 30) d.y -= 34;
        if (d.x < -40) d.x += 80; if (d.x > 40) d.x -= 80; if (d.z < -40) d.z += 80; if (d.z > 40) d.z -= 80;
        const tw = kind === 'fireflies' || kind === 'motes' ? 0.5 + 0.5 * Math.sin(t * 3 + d.ph * 5) : 1;
        const sc = (kind === 'snow' ? 0.06 + d.s * 0.07 : kind === 'embers' ? 0.05 + d.s * 0.05 : kind === 'bubbles' ? 0.06 + d.s * 0.1 : kind === 'rain' ? 0.035 : 0.05 + d.s * 0.06) * tw;
        p.set(fx + d.x, fy - 4 + d.y, fz + d.z);
        if (kind === 'rain') s.set(sc, sc * 14, sc); else s.setScalar(sc);
        q.setFromAxisAngle(_up, t + d.ph);
        m.compose(p, q, s);
        this.parts.setMatrixAt(i, m);
      }
      this.parts.instanceMatrix.needsUpdate = true;
    }

    // storm themes: occasional double lightning flash
    if (this.theme && this.theme.lightning) {
      this._ltT = (this._ltT ?? 3) - dt;
      if (this._ltT <= 0) { this._ltT = 5 + Math.random() * 7; this._flash = 0.36; }
      let k = 0;
      if (this._flash > 0) { this._flash -= dt; k = this._flash > 0.24 || (this._flash < 0.13 && this._flash > 0.03) ? 1 : 0; }
      this.hemi.intensity = this.theme.hemiI + k * 1.7;
    }

    // blimp orbit
    const ba = t * 0.02;
    this.blimp.position.set(this.center.x + Math.cos(ba) * 170, 55, this.center.z + Math.sin(ba) * 170);
    this.blimp.rotation.y = -ba;
  }

  // Shadow resolution and coverage. The sun always casts (toggling it would force every shader to recompile).
  setShadowQuality(size, extent = 38) {
    const sh = this.sun.shadow, sc = sh.camera;
    if (sc.right !== extent) {
      sc.left = -extent; sc.right = extent; sc.top = extent; sc.bottom = -extent;
      sc.updateProjectionMatrix();
    }
    if (sh.mapSize.x !== size) {
      sh.mapSize.set(size, size);
      if (sh.map) { sh.map.dispose(); sh.map = null; }
    }
  }
}


// ---------- Themed decoration sets (distant islands & sky props) ----------
function ringPos(R, i, n, minD = 190, span = 150) {
  const ang = (i / n) * Math.PI * 2 + R() * 0.25;
  const dist = minD + R() * span;
  return [Math.cos(ang) * dist, Math.sin(ang) * dist];
}
function rockGeo(seed = 1) {
  const g = new THREE.ConeGeometry(1, 1, 9, 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + Math.sin(x * 7 + y * 3 + seed) * 0.12 + Math.cos(z * 5 - y * 4) * 0.1;
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals(); g.rotateX(Math.PI);
  return g;
}
function asteroidGeo(seed) {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + Math.sin(x * 4 + seed) * 0.18 + Math.cos(y * 5 + z * 3 + seed) * 0.14;
    p.setXYZ(i, x * k, y * k * 0.85, z * k);
  }
  g.computeVertexNormals();
  return g;
}

export function buildDecor(kind) {
  const R = rng(kind.length * 977 + 13);
  const b = new Builder();
  if (kind === 'ice') {
    const rg = rockGeo(2);
    for (let i = 0; i < 16; i++) {
      const [x, z] = ringPos(R, i, 16); const y = -6 + R() * 28; const s = 7 + R() * 9;
      b.add(rg, 'rock', [x, y - s * 0.75, z], [0, R() * 6, 0], [s, s * 1.5, s], { uvScale: 0.08 });
      b.cyl(s * 1.02, s * 0.96, s * 0.25, 'snow', [x, y, z], null, 18, { uvScale: 0.12 });
      for (let k = 0; k < 5; k++) {
        const a = R() * 6.28, rr = R() * s * 0.7, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr, py = y + s * 0.12, ss = s * 0.12 * (0.7 + R() * 0.6);
        if (k % 3 === 0) { // ice crystal cluster
          for (let q = 0; q < 3; q++) b.add(new THREE.OctahedronGeometry(1, 0), 'iceBlock', [px + q * ss * 0.6, py + ss * 1.6, pz], [R() * 0.4, R() * 3, R() * 0.4], [ss * 0.5, ss * 2.2, ss * 0.5]);
        } else if (k % 3 === 1) { // pine tree with snow
          b.cyl(ss * 0.15, ss * 0.2, ss * 1.2, 'bark', [px, py + ss * 0.6, pz], null, 8);
          for (let q = 0; q < 3; q++) { b.cone(ss * (1.1 - q * 0.28), ss * 1.3, 'leafDark', [px, py + ss * (1.4 + q * 0.75), pz], null, 10); b.cone(ss * (0.55 - q * 0.14), ss * 0.5, 'snow', [px, py + ss * (1.85 + q * 0.75), pz], null, 10); }
        } else { // igloo
          b.add(new THREE.SphereGeometry(ss * 1.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'snow', [px, py, pz]);
          b.cyl(ss * 0.5, ss * 0.5, ss * 0.9, 'snow', [px + ss * 1.2, py + ss * 0.35, pz], [0, 0, Math.PI / 2], 12);
        }
      }
    }
  } else if (kind === 'lava') {
    const rg = rockGeo(5);
    for (let i = 0; i < 14; i++) {
      const [x, z] = ringPos(R, i, 14); const y = -8 + R() * 24; const s = 8 + R() * 10;
      b.add(rg, 'basaltPlain', [x, y - s * 0.75, z], [0, R() * 6, 0], [s, s * 1.5, s], { uvScale: 0.08 });
      b.cyl(s * 1.02, s * 0.96, s * 0.22, 'basalt', [x, y, z], null, 18, { uvScale: 0.1 });
      if (i % 2 === 0) { // volcano
        b.cyl(s * 0.18, s * 0.7, s * 0.9, 'basaltPlain', [x, y + s * 0.55, z], null, 18, { uvScale: 0.1 });
        b.cyl(s * 0.17, s * 0.17, 0.3, 'lavaGlow', [x, y + s * 1.0, z], null, 14);
        b.sphere(s * 0.35, 'cloud', [x, y + s * 1.4, z], [1, 0.7, 1], 10);
        b.sphere(s * 0.45, 'cloud', [x + s * 0.2, y + s * 1.9, z], [1, 0.7, 1], 10);
      }
      b.cyl(s * 0.08, s * 0.14, s * 2.4, 'lavaGlow', [x + s * 0.85, y - s * 1.1, z], null, 8);
      for (let k = 0; k < 4; k++) { const a = R() * 6.28; b.cone(s * 0.08, s * 0.5, 'basaltPlain', [x + Math.cos(a) * s * 0.6, y + s * 0.3, z + Math.sin(a) * s * 0.6], [R() * 0.4, 0, R() * 0.4], 6); }
    }
  } else if (kind === 'jungle') {
    const rg = rockGeo(3);
    for (let i = 0; i < 16; i++) {
      const [x, z] = ringPos(R, i, 16); const y = -6 + R() * 26; const s = 7 + R() * 10;
      b.add(rg, 'rock', [x, y - s * 0.75, z], [0, R() * 6, 0], [s, s * 1.5, s], { uvScale: 0.08 });
      b.cyl(s * 1.02, s * 0.96, s * 0.25, 'grass', [x, y, z], null, 18, { uvScale: 0.12 });
      for (let k = 0; k < 4; k++) {
        const a = R() * 6.28, rr = R() * s * 0.65, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr, py = y + s * 0.12, ss = s * 0.14 * (0.8 + R() * 0.5);
        // palm tree: curved trunk segments + fronds
        let tx = px, ty = py; const lean = R() * 6.28;
        for (let q = 0; q < 5; q++) { b.cyl(ss * 0.16, ss * 0.2, ss * 1.1, 'bark', [tx, ty + ss * 0.5, pz + Math.sin(lean) * q * ss * 0.12], [0, 0, Math.cos(lean) * 0.12 * q], 8); ty += ss * 1.0; tx += Math.cos(lean) * ss * 0.12; }
        for (let q = 0; q < 6; q++) { const fa = q / 6 * 6.28; b.sphere(ss * 0.9, q % 2 ? 'leaf' : 'leafDark', [tx + Math.cos(fa) * ss * 0.8, ty + ss * 0.1, pz + Math.sin(lean) * 0.6 * ss + Math.sin(fa) * ss * 0.8], [1.4, 0.15, 0.45], 10); }
        b.sphere(ss * 0.18, 'coconut', [tx, ty - ss * 0.1, pz], 1, 8);
      }
      // giant flower
      const fa = R() * 6.28, fx = x + Math.cos(fa) * s * 0.4, fz = z + Math.sin(fa) * s * 0.4;
      for (let q = 0; q < 5; q++) { const pa = q / 5 * 6.28; b.sphere(s * 0.12, 'pink', [fx + Math.cos(pa) * s * 0.12, y + s * 0.22, fz + Math.sin(pa) * s * 0.12], [1.3, 0.3, 0.7], 10); }
      b.sphere(s * 0.07, 'yellow', [fx, y + s * 0.26, fz], 1, 10);
      if (i % 3 === 0) b.cyl(s * 0.15, s * 0.25, s * 3, 'sky', [x + s * 0.8, y - s * 1.4, z], null, 10);
    }
  } else if (kind === 'space') {
    for (let i = 0; i < 40; i++) {
      const [x, z] = ringPos(R, i, 40, 150, 260); const y = -30 + R() * 110; const s = 3 + R() * 12;
      b.add(asteroidGeo(i), i % 4 ? 'basaltPlain' : 'rock', [x, y, z], [R() * 3, R() * 3, R() * 3], [s, s, s]);
      if (i % 5 === 0) for (let k = 0; k < 3; k++) b.add(new THREE.OctahedronGeometry(1, 0), 'neonCyan', [x + (R() - 0.5) * s, y + s * 0.8, z + (R() - 0.5) * s], [R(), R(), R()], s * 0.18);
    }
    // ringed planets far away
    const planets = [[260, 120, -380, 60, 'purple'], [-420, 60, 200, 85, 'orange'], [300, -40, 420, 40, 'cyan']];
    for (const [x, y, z, r, mat] of planets) {
      b.sphere(r, mat, [x, y, z], 1, 32, { shadow: false });
      b.torus(r * 1.6, r * 0.12, 'lilac', [x, y, z], [Math.PI / 2 - 0.4, 0.2, 0], 64, 4, Math.PI * 2, { shadow: false });
    }
  } else if (kind === 'neon') {
    const mats = ['neonPink', 'neonCyan', 'neonLime', 'neonYellow'];
    for (let i = 0; i < 46; i++) {
      const [x, z] = ringPos(R, i, 46, 120, 260); const y = -10 + R() * 80; const s = 4 + R() * 9;
      const kindN = i % 4;
      if (kindN === 0) b.torus(s, s * 0.08, mats[i % 4], [x, y, z], [R() * 3, R() * 3, 0], 40, 6);
      else if (kindN === 1) b.box(s, s, s, 'neonDark', [x, y, z], [R() * 3, R() * 3, R()], s * 0.1);
      else if (kindN === 2) b.add(new THREE.OctahedronGeometry(1, 0), mats[(i + 1) % 4], [x, y, z], [R(), R(), R()], s * 0.7);
      else { b.cyl(s * 0.12, s * 0.12, s * 8, mats[(i + 2) % 4], [x, y - s * 2, z], null, 8); }
      if (kindN === 1) for (const e of [-1, 1]) b.box(s * 1.02, s * 0.06, s * 0.06, mats[i % 4], [x, y + e * s * 0.5, z], [0, 0, 0], 0.01);
    }
  } else if (kind === 'carnival') {
    const rg = rockGeo(4);
    for (let i = 0; i < 14; i++) {
      const [x, z] = ringPos(R, i, 14); const y = -6 + R() * 22; const s = 8 + R() * 9;
      b.add(rg, 'rock', [x, y - s * 0.75, z], [0, R() * 6, 0], [s, s * 1.5, s], { uvScale: 0.08 });
      b.cyl(s * 1.02, s * 0.96, s * 0.25, 'grass', [x, y, z], null, 18, { uvScale: 0.12 });
      if (i % 3 === 0) { // ferris wheel silhouette with lights
        const fx = x, fy = y + s * 1.1, fz = z;
        b.torus(s * 0.8, s * 0.04, 'white', [fx, fy, fz], [0, R() * 3, 0], 48, 6);
        for (let q = 0; q < 12; q++) { const a = q / 12 * 6.28; b.sphere(s * 0.06, q % 2 ? 'bulbPink' : 'bulb', [fx + Math.cos(a) * s * 0.8, fy + Math.sin(a) * s * 0.8, fz], 1, 8); }
        b.cyl(s * 0.05, s * 0.05, s * 1.1, 'white', [fx, fy - s * 0.55, fz], [0, 0, 0.35], 8);
        b.cyl(s * 0.05, s * 0.05, s * 1.1, 'white', [fx, fy - s * 0.55, fz], [0, 0, -0.35], 8);
      } else { // striped tents
        for (let q = 0; q < 2; q++) {
          const a = R() * 6.28, px = x + Math.cos(a) * s * 0.4, pz = z + Math.sin(a) * s * 0.4, ts = s * 0.25;
          b.cyl(ts, ts, ts * 1.2, q ? 'stripeVPink' : 'stripeVCyan', [px, y + ts * 0.8, pz], null, 16);
          b.cone(ts * 1.2, ts * 1.2, q ? 'pink' : 'cyan', [px, y + ts * 2.0, pz], null, 16);
          b.sphere(ts * 0.12, 'bulb', [px, y + ts * 2.7, pz], 1, 8);
        }
      }
    }
  } else if (kind === 'reef') {
    const rg = rockGeo(7);
    const corals = ['coral', 'pink', 'orange', 'purple', 'yellow'];
    for (let i = 0; i < 16; i++) {
      const [x, z] = ringPos(R, i, 16); const y = -6 + R() * 22; const s = 7 + R() * 9;
      b.add(rg, 'rock', [x, y - s * 0.75, z], [0, R() * 6, 0], [s, s * 1.5, s], { uvScale: 0.08 });
      b.cyl(s * 1.02, s * 0.96, s * 0.25, 'sand', [x, y, z], null, 18, { uvScale: 0.12 });
      for (let k = 0; k < 5; k++) {
        const a = R() * 6.28, rr = R() * s * 0.7, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr, py = y + s * 0.12, ss = s * 0.12 * (0.7 + R() * 0.6);
        const cm = corals[(i + k) % corals.length];
        if (k % 3 === 0) { // branching coral
          b.cyl(ss * 0.18, ss * 0.24, ss * 1.6, cm, [px, py + ss * 0.8, pz], null, 8);
          for (let q = 0; q < 3; q++) { const qa = q * 2.1 + R(); b.cyl(ss * 0.12, ss * 0.16, ss * 1.1, cm, [px + Math.cos(qa) * ss * 0.4, py + ss * 1.5, pz + Math.sin(qa) * ss * 0.4], [Math.sin(qa) * 0.5, 0, -Math.cos(qa) * 0.5], 8); b.sphere(ss * 0.16, cm, [px + Math.cos(qa) * ss * 0.7, py + ss * 2.0, pz + Math.sin(qa) * ss * 0.7], 1, 8); }
        } else if (k % 3 === 1) { // brain coral
          b.sphere(ss * 0.9, cm, [px, py + ss * 0.3, pz], [1, 0.7, 1], 12);
        } else { // kelp
          for (let q = 0; q < 4; q++) b.sphere(ss * 0.35, q % 2 ? 'leaf' : 'leafDark', [px + Math.sin(q) * ss * 0.2, py + ss * (0.5 + q * 0.8), pz], [0.5, 1.4, 0.25], 8);
        }
      }
      if (i % 4 === 0) { // rock arch
        b.torus(s * 0.55, s * 0.13, 'rock', [x, y + s * 0.1, z], [0, R() * 3, 0], 20, 8, Math.PI, { uvScale: 0.1 });
      }
    }
  } else if (kind === 'storm') {
    const rg = rockGeo(9);
    for (let i = 0; i < 16; i++) {
      const [x, z] = ringPos(R, i, 16); const y = -8 + R() * 26; const s = 6 + R() * 9;
      b.add(rg, 'rock', [x, y - s * 0.75, z], [0, R() * 6, 0], [s, s * 1.5, s], { uvScale: 0.08 });
      b.cyl(s * 1.02, s * 0.96, s * 0.25, 'grass', [x, y, z], null, 18, { uvScale: 0.12 });
      // tall rock spire with a glowing lightning rod
      const sh = s * (1.2 + R() * 1.2);
      b.cyl(s * 0.12, s * 0.42, sh, 'rock', [x, y + sh / 2, z], null, 9, { uvScale: 0.1 });
      b.cyl(s * 0.03, s * 0.03, s * 0.6, 'steel', [x, y + sh + s * 0.3, z], null, 6);
      b.sphere(s * 0.08, 'neonYellow', [x, y + sh + s * 0.62, z], 1, 8);
      // storm clouds overhead
      for (let k = 0; k < 3; k++) b.sphere(s * (0.5 + R() * 0.3), 'cloudDark', [x + (k - 1) * s * 0.5, y + sh + s * (0.9 + R() * 0.4), z + (R() - 0.5) * s * 0.4], [1.4, 0.6, 1], 10);
    }
  }
  return b.build('decor_' + kind, { castShadow: false });
}
