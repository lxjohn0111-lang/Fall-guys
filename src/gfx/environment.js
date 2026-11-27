// Sky, lighting, slime sea, clouds, floating candy islands, balloons & blimp
import * as THREE from 'three';
import { Builder } from './builder.js';
import { M } from './materials.js';
import { slimeNormal, textTexture } from './textures.js';
import { rng } from '../core/utils.js';

export const THEMES = {
  day: { top: '#2a7dff', mid: '#8fd6ff', horizon: '#ffe3f4', sun: '#fff1d6', sunI: 2.7, sky: '#bfe6ff', ground: '#e8a8d0', hemiI: 0.75, fog: '#ffd6ee', slime: '#f23d9a', slimeDeep: '#8a0f52', exposure: 0.95, sunDir: [0.45, 0.8, -0.35] },
  sunset: { top: '#4b35c9', mid: '#ff8fb8', horizon: '#ffcf7a', sun: '#ffc48a', sunI: 2.5, sky: '#ffbcdc', ground: '#7a5bef', hemiI: 0.75, fog: '#ffb8a0', slime: '#8040f0', slimeDeep: '#2a0a6a', exposure: 0.98, sunDir: [-0.6, 0.45, -0.5] },
  pastel: { top: '#6fbaff', mid: '#c4e8ff', horizon: '#fff2c8', sun: '#fff6e0', sunI: 2.6, sky: '#d0ecff', ground: '#f0c0dc', hemiI: 0.78, fog: '#ffeedd', slime: '#1fb4f0', slimeDeep: '#064a8a', exposure: 0.94, sunDir: [0.3, 0.85, 0.4] },
  twilight: { top: '#140f4a', mid: '#5b3bc9', horizon: '#ff8fd0', sun: '#ffd0f0', sunI: 2.0, sky: '#8f7bff', ground: '#ff7ab6', hemiI: 0.95, fog: '#a070e0', slime: '#20d8a8', slimeDeep: '#064a4a', exposure: 1.05, sunDir: [0.5, 0.6, 0.5], stars: true },
  golden: { top: '#3570ff', mid: '#ffb06b', horizon: '#fff0b0', sun: '#ffd79a', sunI: 2.7, sky: '#ffdcae', ground: '#b080f0', hemiI: 0.78, fog: '#ffd4a8', slime: '#f05a2d', slimeDeep: '#7a1008', exposure: 0.97, sunDir: [-0.4, 0.55, 0.6] },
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
    const mat = new THREE.MeshPhysicalMaterial({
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
    this.bubbles = new THREE.InstancedMesh(bgeo, new THREE.MeshPhysicalMaterial({ color: '#ff8fc8', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.75 }), 70);
    this.bubbleData = [];
    for (let i = 0; i < 70; i++) this.bubbleData.push({ x: 0, z: 0, t: Math.random() * 3, life: 1 + Math.random() * 2, s: 0.3 + Math.random() * 1.2 });
    this.root.add(this.bubbles);
  }

  _buildClouds() {
    const R = rng(1234);
    const b = new Builder();
    const geo = new THREE.IcosahedronGeometry(1, 3);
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
        b.add(geo, 'cloud', [cx + (R() - 0.5) * sc * 3, -18 - R() * 8, cz + (R() - 0.5) * sc * 1.5], [0, 0, 0], [r, r * 0.6, r]);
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
      const dist = 120 + R() * 140;
      const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
      const y = -6 + R() * 26;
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
    const geo = new THREE.SphereGeometry(1, 20, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setY(i, y * (y < 0 ? 1.25 : 1.1)); const k = y < -0.6 ? 0.85 : 1; pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); }
    geo.computeVertexNormals();
    const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.5 });
    const N = 60;
    this.balloons = new THREE.InstancedMesh(geo, mat, N);
    this.balloonData = [];
    const cols = ['#ff5fa2', '#ffd23f', '#3fd0ff', '#8be04e', '#9b6bff', '#ff8a3d', '#ff4d5e', '#5ef2c2'];
    const R = rng(55);
    for (let i = 0; i < N; i++) {
      const ang = R() * Math.PI * 2, dist = 50 + R() * 140;
      this.balloonData.push({ x: Math.cos(ang) * dist, y: 5 + R() * 50, z: Math.sin(ang) * dist, s: 1.4 + R() * 1.6, ph: R() * 10, sp: 0.5 + R() * 0.8 });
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
    this.hemi.color.set(th.sky); this.hemi.groundColor.set(th.ground); this.hemi.intensity = th.hemiI;
    this.scene.fog.color.set(th.fog);
    this.seaMat.color.set(th.slime);
    this.seaMat.sheenColor.set(th.slime).lerp(new THREE.Color('#ffffff'), 0.5);
    if (this.seaMat.userData.sh) this.seaMat.userData.sh.uniforms.uDeep.value.set(th.slimeDeep);
    else this._pendingDeep = th.slimeDeep;
    this.bubbles.material.color.set(th.slime).lerp(new THREE.Color('#ffffff'), 0.35);
    if (this.renderer) this.renderer.toneMappingExposure = th.exposure;
  }

  // position decorations around the play area
  layout(center, radius = 120, seaY = -12) {
    this.center.copy(center);
    this.clouds.position.set(center.x, 0, center.z);
    this.islands.position.set(center.x, 0, center.z);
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
    // blimp orbit
    const ba = t * 0.02;
    this.blimp.position.set(this.center.x + Math.cos(ba) * 170, 55, this.center.z + Math.sin(ba) * 170);
    this.blimp.rotation.y = -ba;
  }

  setShadowQuality(size, enabled) {
    this.sun.castShadow = enabled;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
  }
}
