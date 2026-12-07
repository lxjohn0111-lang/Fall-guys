// Shared material library for the world (candy-plastic toy look)
import * as THREE from 'three';
import { PhysMat } from './tier.js';
import * as T from './textures.js';

const lib = new Map();

export const PALETTE = {
  pink: '#ff5fa2', hotpink: '#ff3d8b', yellow: '#ffd23f', cyan: '#3fd0ff', blue: '#4f7bff', purple: '#9b6bff',
  orange: '#ff8a3d', lime: '#8be04e', mint: '#5ef2c2', red: '#ff4d5e', white: '#fff8fb', navy: '#2b2d5c',
  lilac: '#c9a8ff', peach: '#ffb48a', teal: '#21c7b4', magenta: '#e04fff', cream: '#fff1d6', sky: '#9fe6ff',
};

function plastic(color, opts = {}) {
  return PhysMat({
    color,
    roughness: opts.roughness ?? 0.34,
    metalness: opts.metalness ?? 0.0,
    clearcoat: opts.clearcoat ?? 0.7,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.18,
    normalMap: opts.normalMap || null,
    normalScale: opts.normalScale || new THREE.Vector2(0.35, 0.35),
    map: opts.map || null,
    emissive: opts.emissive || '#000000',
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    transparent: opts.transparent || false,
    opacity: opts.opacity ?? 1,
    envMapIntensity: opts.envMapIntensity ?? 1.0,
  });
}

export function M(key) {
  if (lib.has(key)) return lib.get(key);
  let m;
  const pn = T.plasticNormal();
  if (PALETTE[key]) {
    m = plastic(PALETTE[key], { normalMap: pn, normalScale: new THREE.Vector2(0.15, 0.15) });
  } else {
    switch (key) {
      case 'tileWhite': m = plastic('#ffffff', { map: T.tileTexture('#ffffff', '#f6efff', '#d7c7f2'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'tilePink': m = plastic('#ffffff', { map: T.tileTexture('#ffd1e6', '#ffc0dc', '#f28dbb'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'tileYellow': m = plastic('#ffffff', { map: T.tileTexture('#fff0a8', '#ffe680', '#f2c64a'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'tileBlue': m = plastic('#ffffff', { map: T.tileTexture('#c9efff', '#b3e6ff', '#7cc6ef'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'tileMint': m = plastic('#ffffff', { map: T.tileTexture('#c8ffe9', '#b0f5da', '#6fd8b0'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'tilePurple': m = plastic('#ffffff', { map: T.tileTexture('#e2d1ff', '#d4bdff', '#a98be6'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'tileOrange': m = plastic('#ffffff', { map: T.tileTexture('#ffd8b8', '#ffc89e', '#f0a070'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'stripePY': m = plastic('#ffffff', { map: T.stripeTexture('#ff5fa2', '#ffd23f', 4) }); break;
      case 'stripeWR': m = plastic('#ffffff', { map: T.stripeTexture('#ffffff', '#ff4d5e', 4) }); break;
      case 'stripeBW': m = plastic('#ffffff', { map: T.stripeTexture('#ffd23f', '#2b2d5c', 4) }); break;
      case 'stripeCW': m = plastic('#ffffff', { map: T.stripeTexture('#3fd0ff', '#ffffff', 4) }); break;
      case 'stripePW': m = plastic('#ffffff', { map: T.stripeTexture('#9b6bff', '#ffffff', 4) }); break;
      case 'stripeOW': m = plastic('#ffffff', { map: T.stripeTexture('#ff8a3d', '#fff8fb', 4) }); break;
      case 'stripeVPink': m = plastic('#ffffff', { map: T.stripeTexture('#ff5fa2', '#ffffff', 6, false) }); break;
      case 'stripeVCyan': m = plastic('#ffffff', { map: T.stripeTexture('#3fd0ff', '#ffffff', 6, false) }); break;
      case 'checker': m = plastic('#ffffff', { map: T.checkerTexture('#ffffff', '#2b2d5c', 8), roughness: 0.5 }); break;
      case 'dotsCyan': m = plastic('#ffffff', { map: T.dotsTexture('#3fd0ff', '#ffffff', 4) }); break;
      case 'dotsPink': m = plastic('#ffffff', { map: T.dotsTexture('#ff7ab6', '#ffffff', 4) }); break;
      case 'dotsYellow': m = plastic('#ffffff', { map: T.dotsTexture('#ffd23f', '#ff8a3d', 4) }); break;
      case 'foamPink': m = plastic('#ff5fa2', { normalMap: T.foamNormal(), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.55, clearcoat: 0.25 }); break;
      case 'foamBlue': m = plastic('#4f7bff', { normalMap: T.foamNormal(), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.55, clearcoat: 0.25 }); break;
      case 'foamYellow': m = plastic('#ffd23f', { normalMap: T.foamNormal(), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.55, clearcoat: 0.25 }); break;
      case 'foamPurple': m = plastic('#9b6bff', { normalMap: T.foamNormal(), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.55, clearcoat: 0.25 }); break;
      case 'foamOrange': m = plastic('#ff8a3d', { normalMap: T.foamNormal(), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.55, clearcoat: 0.25 }); break;
      case 'rubber': m = new THREE.MeshStandardMaterial({ color: '#2b2d4a', roughness: 0.78, metalness: 0 }); break;
      case 'rubberLight': m = new THREE.MeshStandardMaterial({ color: '#4a4e7a', roughness: 0.7, metalness: 0 }); break;
      case 'chrome': m = new THREE.MeshStandardMaterial({ color: '#e8ecf5', roughness: 0.16, metalness: 1.0 }); break;
      case 'steel': m = new THREE.MeshStandardMaterial({ color: '#9aa3b8', roughness: 0.35, metalness: 0.9 }); break;
      case 'gold': m = PhysMat({ color: '#ffc63a', roughness: 0.22, metalness: 1.0, clearcoat: 0.5 }); break;
      case 'bulb': m = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffd77a', emissiveIntensity: 2.6, roughness: 0.3 }); break;
      case 'bulbPink': m = new THREE.MeshStandardMaterial({ color: '#ffd1e8', emissive: '#ff6fb5', emissiveIntensity: 2.4, roughness: 0.3 }); break;
      case 'bulbCyan': m = new THREE.MeshStandardMaterial({ color: '#d1f6ff', emissive: '#4fdcff', emissiveIntensity: 2.4, roughness: 0.3 }); break;
      case 'glowGreen': m = new THREE.MeshStandardMaterial({ color: '#c6ffb0', emissive: '#6dff5a', emissiveIntensity: 1.6, roughness: 0.3 }); break;
      case 'glowRed': m = new THREE.MeshStandardMaterial({ color: '#ffb0b8', emissive: '#ff3355', emissiveIntensity: 1.8, roughness: 0.3 }); break;
      case 'glass': m = PhysMat({ color: '#dff6ff', roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false }); break;
      case 'grass': m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: T.grassTexture(), roughness: 0.9 }); break;
      case 'rock': m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: T.rockTexture(), normalMap: T.rockNormal(), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.85 }); break;
      case 'wood': m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: T.woodTexture(), roughness: 0.6 }); break;
      case 'cloud': m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#d7d2ff', emissiveIntensity: 0.38 }); break;
      case 'conveyor': {
        const tex = T.arrowTexture('#3a3f6b', '#ffd23f').clone(); tex.needsUpdate = true;
        m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex, roughness: 0.6 });
        break;
      }
      case 'radialPink': m = plastic('#ffffff', { map: T.radialTexture(['#ff5fa2', '#ffffff'], 16) }); break;
      case 'radialCyan': m = plastic('#ffffff', { map: T.radialTexture(['#3fd0ff', '#ffffff'], 16) }); break;
      case 'radialYellow': m = plastic('#ffffff', { map: T.radialTexture(['#ffd23f', '#ff8a3d'], 16) }); break;
      case 'radialPurple': m = plastic('#ffffff', { map: T.radialTexture(['#9b6bff', '#ffd1f0'], 12) }); break;
      case 'radialRainbow': m = plastic('#ffffff', { map: T.radialTexture(['#ff5fa2', '#ffd23f', '#8be04e', '#3fd0ff', '#9b6bff'], 20) }); break;
      // ---- themed surfaces ----
      case 'tileIce': m = plastic('#ffffff', { map: T.iceTexture(), roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 }); break;
      case 'snow': m = new THREE.MeshStandardMaterial({ color: '#dde8f6', map: T.snowTexture(), normalMap: T.snowNormal(), normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.75, emissive: '#9fc8ff', emissiveIntensity: 0.03 }); break;
      case 'iceBlock': m = PhysMat({ color: '#bfeaff', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.82, envMapIntensity: 1.5, emissive: '#3fa8ff', emissiveIntensity: 0.12 }); break;
      case 'tileNeonPink': { const tx = T.neonTileTexture('#ff3df0'); m = plastic('#ffffff', { map: tx, roughness: 0.25, clearcoat: 1, emissive: '#ffffff', emissiveIntensity: 1.1 }); m.emissiveMap = tx; break; }
      case 'tileNeonCyan': { const tx = T.neonTileTexture('#2ff0ff'); m = plastic('#ffffff', { map: tx, roughness: 0.25, clearcoat: 1, emissive: '#ffffff', emissiveIntensity: 1.1 }); m.emissiveMap = tx; break; }
      case 'tileNeonLime': { const tx = T.neonTileTexture('#9dff3d'); m = plastic('#ffffff', { map: tx, roughness: 0.25, clearcoat: 1, emissive: '#ffffff', emissiveIntensity: 1.1 }); m.emissiveMap = tx; break; }
      case 'neonDark': m = plastic('#1a1238', { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }); break;
      case 'neonPink': m = new THREE.MeshStandardMaterial({ color: '#ffd0f8', emissive: '#ff2ee6', emissiveIntensity: 2.4, roughness: 0.3 }); break;
      case 'neonCyan': m = new THREE.MeshStandardMaterial({ color: '#d0fbff', emissive: '#1fe8ff', emissiveIntensity: 2.4, roughness: 0.3 }); break;
      case 'neonLime': m = new THREE.MeshStandardMaterial({ color: '#e6ffd0', emissive: '#8dff2e', emissiveIntensity: 2.2, roughness: 0.3 }); break;
      case 'neonYellow': m = new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffd21e', emissiveIntensity: 2.2, roughness: 0.3 }); break;
      case 'basalt': { m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: T.basaltTexture(), normalMap: T.rockNormal(), normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.85, emissive: '#ffffff', emissiveIntensity: 1.6 }); m.emissiveMap = T.lavaCrackTexture(); break; }
      case 'basaltPlain': m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: T.basaltTexture(), normalMap: T.rockNormal(), normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.9 }); break;
      case 'lavaGlow': m = new THREE.MeshStandardMaterial({ color: '#ffb070', emissive: '#ff5a00', emissiveIntensity: 2.6, roughness: 0.4 }); break;
      case 'fire': m = new THREE.MeshStandardMaterial({ color: '#fff0b0', emissive: '#ff8a1a', emissiveIntensity: 3.2, roughness: 0.3 }); break;
      case 'planks': m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: T.planksTexture(), roughness: 0.7 }); break;
      case 'sand': m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: T.sandTexture(), roughness: 0.95 }); break;
      case 'leaf': m = plastic('#3fbf4a', { roughness: 0.35, clearcoat: 0.6 }); break;
      case 'leafDark': m = plastic('#1f8a3a', { roughness: 0.4, clearcoat: 0.4 }); break;
      case 'bark': m = new THREE.MeshStandardMaterial({ color: '#7a4a2a', map: T.woodTexture(), roughness: 0.85 }); break;
      case 'metalPanel': m = PhysMat({ color: '#ffffff', map: T.metalPanelTexture(), roughness: 0.35, metalness: 0.7, clearcoat: 0.4 }); break;
      case 'coconut': m = new THREE.MeshStandardMaterial({ color: '#6b4426', map: T.woodTexture(), roughness: 0.9 }); break;
      case 'snowball': m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: T.snowTexture(), normalMap: T.snowNormal(), roughness: 0.85, emissive: '#d8ecff', emissiveIntensity: 0.15 }); break;
      case 'bouncePad': m = PhysMat({ color: '#7dffcf', emissive: '#1fd08a', emissiveIntensity: 0.6, roughness: 0.25, clearcoat: 1 }); break;
      // ---- factory / arcade / ocean / storm / bakery surfaces ----
      case 'tileSea': m = plastic('#ffffff', { map: T.tileTexture('#c4f6ff', '#aeeefa', '#5cc8e0'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'tileCoral': m = plastic('#ffffff', { map: T.tileTexture('#ffd0c4', '#ffbcae', '#f08a78'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'tileChoco': m = plastic('#ffffff', { map: T.tileTexture('#c98a5a', '#b97a4c', '#7a4426'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'tileCream': m = plastic('#ffffff', { map: T.tileTexture('#fff4dc', '#ffeccc', '#e8cfa0'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'tileGrey': m = plastic('#ffffff', { map: T.tileTexture('#e6eaf2', '#d8dde8', '#a2abc2'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'tileLime': m = plastic('#ffffff', { map: T.tileTexture('#e2ffbc', '#d2f8a4', '#94d45c'), normalMap: T.tileNormal(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.42, clearcoat: 0.35 }); break;
      case 'stripeTW': m = plastic('#ffffff', { map: T.stripeTexture('#21c7b4', '#ffffff', 4) }); break;
      case 'stripeCC': m = plastic('#ffffff', { map: T.stripeTexture('#8a5030', '#fff1d6', 4) }); break;
      case 'stripeGY': m = plastic('#ffffff', { map: T.stripeTexture('#4a5270', '#ffd23f', 4) }); break;
      case 'stripeVTeal': m = plastic('#ffffff', { map: T.stripeTexture('#21c7b4', '#ffffff', 6, false) }); break;
      case 'dotsTeal': m = plastic('#ffffff', { map: T.dotsTexture('#21c7b4', '#ffffff', 4) }); break;
      case 'coral': m = plastic('#ff7a6a', { roughness: 0.4, clearcoat: 0.5 }); break;
      case 'choco': m = plastic('#7a4426', { roughness: 0.3, clearcoat: 0.8 }); break;
      case 'cloudDark': m = new THREE.MeshStandardMaterial({ color: '#7a7a9a', roughness: 1, emissive: '#3a3a5a', emissiveIntensity: 0.3 }); break;
      case 'bubble': m = PhysMat({ color: '#cdf6ff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.42, clearcoat: 1, depthWrite: false, emissive: '#5fd8ff', emissiveIntensity: 0.15 }); break;
      case 'belt': {
        const tex = T.arrowTexture('#2b2d4a', '#ffd23f').clone(); tex.needsUpdate = true;
        m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex, roughness: 0.6 });
        break;
      }
      case 'shadow': m = new THREE.MeshBasicMaterial({ color: '#2a1a4a', transparent: true, opacity: 0.35, depthWrite: false, map: T.softCircleTexture() }); break;
      default:
        console.warn('unknown material', key);
        m = plastic('#ff00ff');
    }
  }
  m.name = key;
  lib.set(key, m);
  return m;
}

export function customPlastic(color, opts) { return plastic(color, opts); }
