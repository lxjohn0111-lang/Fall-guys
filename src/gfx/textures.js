// Procedural canvas textures (color maps + normal maps generated from heightfields)
import * as THREE from 'three';

const cache = new Map();

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  // keep texture canvases on the CPU: pixel reads/writes (noise, grain) are much faster there
  try { c.getContext('2d', { willReadFrequently: true }); } catch (e) { /* ignore */ }
  return c;
}

function toTex(c, { repeat = true, srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

// Build a normal map from a height function sampled on a grid
function normalFromHeight(size, heightFn, strength = 2.0) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = heightFn(x / size, y / size);
  const c = canvas(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xl = h[y * size + ((x - 1 + size) % size)], xr = h[y * size + ((x + 1) % size)];
      const yu = h[((y - 1 + size) % size) * size + x], yd = h[((y + 1) % size) * size + x];
      let nx = (xl - xr) * strength, ny = (yd - yu) * strength, nz = 1;
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const i = (y * size + x) * 4;
      img.data[i] = (nx * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      img.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return toTex(c, { srgb: false });
}

// value noise on an integer lattice (integer hash: ~10x faster than the classic sin() hash, same look)
function hash2(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) * 2.3283064365386963e-10;
}
function vnoise(x, y, period) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const p = period | 0;
  let x0 = xi % p; if (x0 < 0) x0 += p;
  let y0 = yi % p; if (y0 < 0) y0 += p;
  const x1 = x0 + 1 === p ? 0 : x0 + 1, y1 = y0 + 1 === p ? 0 : y0 + 1;
  const a = hash2(x0, y0), b = hash2(x1, y0), c = hash2(x0, y1), d = hash2(x1, y1);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, period = 8, oct = 4) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += amp * vnoise(x * f, y * f, period * f); amp *= 0.5; f *= 2; }
  return s;
}

function grain(ctx, w, h, amount = 10, alpha = 0.06) {
  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

function cached(key, fn) {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key);
}

// Soft rounded tile floor (2x2 tiles per texture)
export function tileTexture(c1 = '#ffffff', c2 = '#f2e9ff', grout = '#d9c8f0') {
  return cached(`tile${c1}${c2}${grout}`, () => {
    const S = 512; const c = canvas(S, S); const x = c.getContext('2d');
    x.fillStyle = grout; x.fillRect(0, 0, S, S);
    const n = 2, ts = S / n, gap = 10, r = 26;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const g = x.createLinearGradient(0, j * ts, 0, (j + 1) * ts);
      const base = (i + j) % 2 ? c1 : c2;
      g.addColorStop(0, base); g.addColorStop(1, shade(base, -0.05));
      x.fillStyle = g;
      roundRect(x, i * ts + gap / 2, j * ts + gap / 2, ts - gap, ts - gap, r); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.35)';
      roundRect(x, i * ts + gap / 2 + 8, j * ts + gap / 2 + 6, ts - gap - 16, 14, 7); x.fill();
    }
    grain(x, S, S, 8);
    return toTex(c);
  });
}

export function tileNormal() {
  return cached('tileN', () => normalFromHeight(256, (u, v) => {
    const fx = (u * 2) % 1, fy = (v * 2) % 1;
    const e = Math.min(fx, 1 - fx, fy, 1 - fy);
    return Math.min(1, e * 18) * 0.6 + fbm(u * 16, v * 16, 16, 2) * 0.05;
  }, 3.0));
}

export function stripeTexture(a = '#ff5fa2', b = '#ffd23f', n = 4, diag = true) {
  return cached(`stripe${a}${b}${n}${diag}`, () => {
    const S = 256; const c = canvas(S, S); const x = c.getContext('2d');
    x.fillStyle = a; x.fillRect(0, 0, S, S);
    x.fillStyle = b;
    const w = S / n;
    if (diag) {
      for (let i = -n; i < n * 2; i++) {
        x.beginPath();
        x.moveTo(i * w, 0); x.lineTo(i * w + w / 2, 0); x.lineTo(i * w + w / 2 + S, S); x.lineTo(i * w + S, S);
        x.closePath(); x.fill();
      }
    } else {
      for (let i = 0; i < n; i++) x.fillRect(i * w, 0, w / 2, S);
    }
    grain(x, S, S, 6);
    return toTex(c);
  });
}

export function checkerTexture(a = '#ffffff', b = '#222235', n = 8) {
  return cached(`checker${a}${b}${n}`, () => {
    const S = 256; const c = canvas(S, S); const x = c.getContext('2d');
    const w = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * w, j * w, w, w); }
    return toTex(c);
  });
}

export function dotsTexture(bg = '#7ad7ff', dot = '#ffffff', n = 4) {
  return cached(`dots${bg}${dot}${n}`, () => {
    const S = 256; const c = canvas(S, S); const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, S, S);
    x.fillStyle = dot;
    const w = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const ox = (j % 2) * w / 2;
      x.beginPath(); x.arc(i * w + w / 2 + ox, j * w + w / 2, w * 0.22, 0, Math.PI * 2); x.fill();
      if (ox) { x.beginPath(); x.arc(i * w + w / 2 + ox - S, j * w + w / 2, w * 0.22, 0, Math.PI * 2); x.fill(); }
    }
    return toTex(c);
  });
}

// Quilted foam padding normal map
export function foamNormal() {
  return cached('foamN', () => normalFromHeight(256, (u, v) => {
    const fx = (u * 4) % 1 - 0.5, fy = (v * 2) % 1 - 0.5;
    const d = Math.sqrt(fx * fx * 1.0 + fy * fy * 1.0);
    return Math.cos(Math.min(d * 2.2, 1) * Math.PI * 0.5) + fbm(u * 32, v * 32, 32, 2) * 0.04;
  }, 2.2));
}

// Generic subtle noise bump for plastics
export function plasticNormal() {
  return cached('plasticN', () => normalFromHeight(256, (u, v) => fbm(u * 24, v * 24, 24, 3) * 0.6, 0.8));
}

export function rockTexture() {
  return cached('rock', () => {
    const S = 512; const c = canvas(S, S); const x = c.getContext('2d');
    const img = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const n = fbm(i / S * 8, j / S * 8, 8, 5);
      const strata = Math.sin(j / S * 40 + n * 6) * 0.5 + 0.5;
      const k = (j * S + i) * 4;
      const r = 150 + n * 70 + strata * 20, g = 110 + n * 50 + strata * 14, b = 160 + n * 60 + strata * 18;
      img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return toTex(c);
  });
}

export function rockNormal() {
  return cached('rockN', () => normalFromHeight(256, (u, v) => fbm(u * 8, v * 8, 8, 5) + Math.sin(v * 40 + fbm(u * 8, v * 8, 8, 2) * 6) * 0.08, 4));
}

export function grassTexture() {
  return cached('grass', () => {
    const S = 512; const c = canvas(S, S); const x = c.getContext('2d');
    const img = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const n = fbm(i / S * 16, j / S * 16, 16, 4);
      const k = (j * S + i) * 4;
      const blade = hash2(i, j) * 0.25;
      img.data[k] = 90 + n * 60 + blade * 40; img.data[k + 1] = 200 + n * 50 + blade * 30; img.data[k + 2] = 90 + n * 30; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // flowers specks
    for (let i = 0; i < 120; i++) {
      x.fillStyle = ['#fff', '#ffe066', '#ff8fc8', '#bfa8ff'][i % 4];
      x.beginPath(); x.arc(Math.random() * S, Math.random() * S, 2 + Math.random() * 2, 0, Math.PI * 2); x.fill();
    }
    return toTex(c);
  });
}

export function slimeNormal() {
  return cached('slimeN', () => normalFromHeight(512, (u, v) => {
    let s = 0;
    s += Math.sin((u * 6 + v * 2) * Math.PI * 2) * 0.3;
    s += Math.sin((u * -3 + v * 7) * Math.PI * 2) * 0.25;
    s += fbm(u * 8, v * 8, 8, 4) * 0.9;
    return s;
  }, 5));
}

export function arrowTexture(bg = '#3a3f6b', fg = '#ffd23f') {
  return cached(`arrow${bg}${fg}`, () => {
    const S = 256; const c = canvas(S, S); const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, S, S);
    x.fillStyle = shade(bg, 0.08);
    for (let i = 0; i < 8; i++) x.fillRect(0, i * 32, S, 3);
    x.fillStyle = fg;
    for (let k = 0; k < 2; k++) {
      const oy = k * 128;
      x.beginPath();
      x.moveTo(128, oy + 18); x.lineTo(210, oy + 96); x.lineTo(170, oy + 96); x.lineTo(128, oy + 56); x.lineTo(86, oy + 96); x.lineTo(46, oy + 96);
      x.closePath(); x.fill();
    }
    return toTex(c);
  });
}

export function woodTexture() {
  return cached('wood', () => {
    const S = 256; const c = canvas(S, S); const x = c.getContext('2d');
    const img = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const n = fbm(i / S * 4, j / S * 32, 4, 3);
      const ring = Math.sin((i / S * 30 + n * 8) * Math.PI) * 0.5 + 0.5;
      const k = (j * S + i) * 4;
      img.data[k] = 200 + ring * 30; img.data[k + 1] = 140 + ring * 25; img.data[k + 2] = 90 + ring * 15; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return toTex(c);
  });
}

// Banner / sign with text
export function textTexture(text, { w = 1024, h = 256, bg = '#ff4f9a', fg = '#ffffff', stroke = '#5b1a6b', font = 150, border = '#ffd23f' } = {}) {
  return cached(`text${text}${w}${h}${bg}${fg}`, () => {
    const c = canvas(w, h); const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    if (border) { x.strokeStyle = border; x.lineWidth = 16; roundRect(x, 12, 12, w - 24, h - 24, 40); x.stroke(); }
    x.font = `700 ${font}px Fredoka, "Arial Rounded MT Bold", Arial, sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 18; x.strokeStyle = stroke; x.lineJoin = 'round';
    x.strokeText(text, w / 2, h / 2 + 8);
    x.fillStyle = fg; x.fillText(text, w / 2, h / 2 + 8);
    return toTex(c, { repeat: false });
  });
}

export function radialTexture(colors = ['#ff5fa2', '#ffffff'], n = 16) {
  return cached(`radial${colors.join()}${n}`, () => {
    const S = 512; const c = canvas(S, S); const x = c.getContext('2d');
    for (let i = 0; i < n; i++) {
      x.fillStyle = colors[i % colors.length];
      x.beginPath(); x.moveTo(S / 2, S / 2);
      x.arc(S / 2, S / 2, S * 0.75, (i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2);
      x.closePath(); x.fill();
    }
    const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.4, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    grain(x, S, S, 6);
    return toTex(c, { repeat: false });
  });
}

export function softCircleTexture() {
  return cached('softCircle', () => {
    const S = 128; const c = canvas(S, S); const x = c.getContext('2d');
    const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    return toTex(c, { repeat: false, srgb: false });
  });
}

export function starIconTexture() {
  return cached('staricon', () => {
    const S = 128; const c = canvas(S, S); const x = c.getContext('2d');
    x.translate(S / 2, S / 2);
    x.fillStyle = '#ffd23f'; x.strokeStyle = '#ff8a00'; x.lineWidth = 8;
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 24 : 56; const a = -Math.PI / 2 + i * Math.PI / 5;
      x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    x.closePath(); x.fill(); x.stroke();
    return toTex(c, { repeat: false });
  });
}

export function roundRect(x, X, Y, W, H, r) {
  x.beginPath();
  x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
}

export function shade(hex, amt) {
  const c = new THREE.Color(hex);
  const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amt)));
  return '#' + c.getHexString();
}

// ---------- Themed surfaces ----------
export function iceTexture() {
  return cached('ice', () => {
    const S = 512; const c = canvas(S, S); const x = c.getContext('2d');
    const img = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const n = fbm(i / S * 6, j / S * 6, 6, 4);
      const k = (j * S + i) * 4;
      img.data[k] = 190 + n * 50; img.data[k + 1] = 228 + n * 25; img.data[k + 2] = 250; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      x.beginPath(); let px = Math.random() * S, py = Math.random() * S; x.moveTo(px, py);
      for (let k = 0; k < 5; k++) { px += (Math.random() - 0.5) * 90; py += (Math.random() - 0.5) * 90; x.lineTo(px, py); }
      x.stroke();
    }
    x.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 300; i++) x.fillRect(Math.random() * S, Math.random() * S, 2, 2);
    return toTex(c);
  });
}

export function snowTexture() {
  return cached('snow', () => {
    const S = 256; const c = canvas(S, S); const x = c.getContext('2d');
    const img = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const n = fbm(i / S * 8, j / S * 8, 8, 3);
      const k = (j * S + i) * 4;
      const v = 232 + n * 22;
      img.data[k] = v; img.data[k + 1] = v + 2; img.data[k + 2] = 255; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return toTex(c);
  });
}

export function snowNormal() {
  return cached('snowN', () => normalFromHeight(256, (u, v) => fbm(u * 10, v * 10, 10, 4), 3));
}

// dark tile with glowing grid lines (also used as emissive map)
export function neonTileTexture(line = '#ff3df0', base = '#16102e') {
  return cached(`neon${line}${base}`, () => {
    const S = 256; const c = canvas(S, S); const x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, S, S);
    const g = x.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.1)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    x.strokeStyle = line; x.lineWidth = 6; x.shadowColor = line; x.shadowBlur = 14;
    x.strokeRect(6, 6, S - 12, S - 12);
    x.lineWidth = 2; x.strokeRect(22, 22, S - 44, S - 44);
    return toTex(c);
  });
}

export function basaltTexture() {
  return cached('basalt', () => {
    const S = 512; const c = canvas(S, S); const x = c.getContext('2d');
    const img = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const n = fbm(i / S * 10, j / S * 10, 10, 4);
      const k = (j * S + i) * 4;
      const v = 38 + n * 40;
      img.data[k] = v + 6; img.data[k + 1] = v; img.data[k + 2] = v + 4; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return toTex(c);
  });
}

// glowing lava cracks (emissive map for basalt)
export function lavaCrackTexture() {
  return cached('lavacrack', () => {
    const S = 512; const c = canvas(S, S); const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
    x.strokeStyle = '#ff7a1a'; x.lineCap = 'round'; x.shadowColor = '#ff5a00'; x.shadowBlur = 10;
    for (let i = 0; i < 18; i++) {
      x.lineWidth = 2 + Math.random() * 4;
      x.beginPath(); let px = Math.random() * S, py = Math.random() * S; x.moveTo(px, py);
      for (let k = 0; k < 6; k++) { px += (Math.random() - 0.5) * 120; py += (Math.random() - 0.5) * 120; x.lineTo(px, py); }
      x.stroke();
    }
    return toTex(c);
  });
}

export function planksTexture() {
  return cached('planks', () => {
    const S = 512; const c = canvas(S, S); const x = c.getContext('2d');
    const n = 6, h = S / n;
    for (let r = 0; r < n; r++) {
      const base = ['#b9783f', '#a86a34', '#c48649'][r % 3];
      x.fillStyle = base; x.fillRect(0, r * h, S, h);
      for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(80,40,10,${Math.random() * 0.15})`; x.fillRect(0, r * h + Math.random() * h, S, 1 + Math.random() * 2); }
      x.fillStyle = 'rgba(50,25,5,0.6)'; x.fillRect(0, r * h, S, 4);
      const off = (r * 173) % S;
      x.fillRect(off, r * h, 4, h);
      x.fillStyle = '#5a5a66';
      x.beginPath(); x.arc(off + 14, r * h + 14, 4, 0, 7); x.arc(off + 14, r * h + h - 14, 4, 0, 7); x.fill();
    }
    grain(x, S, S, 10);
    return toTex(c);
  });
}

export function sandTexture() {
  return cached('sand', () => {
    const S = 256; const c = canvas(S, S); const x = c.getContext('2d');
    const img = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const n = fbm(i / S * 12, j / S * 12, 12, 3) + Math.sin((i + j * 0.3) / 9) * 0.05;
      const k = (j * S + i) * 4;
      img.data[k] = 238 + n * 15; img.data[k + 1] = 208 + n * 18; img.data[k + 2] = 150 + n * 20; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    grain(x, S, S, 14);
    return toTex(c);
  });
}

export function metalPanelTexture() {
  return cached('metalpanel', () => {
    const S = 512; const c = canvas(S, S); const x = c.getContext('2d');
    x.fillStyle = '#9aa6bd'; x.fillRect(0, 0, S, S);
    const n = 2, w = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const g = x.createLinearGradient(i * w, j * w, i * w + w, j * w + w);
      g.addColorStop(0, '#c7d0e0'); g.addColorStop(1, '#8e9ab2');
      x.fillStyle = g; x.fillRect(i * w + 4, j * w + 4, w - 8, w - 8);
      x.fillStyle = '#5d6780';
      for (const [a, b] of [[14, 14], [w - 14, 14], [14, w - 14], [w - 14, w - 14]]) { x.beginPath(); x.arc(i * w + a, j * w + b, 6, 0, 7); x.fill(); }
    }
    x.fillStyle = '#3fd0ff'; x.fillRect(0, S / 2 - 3, S, 6); x.fillRect(S / 2 - 3, 0, 6, S);
    grain(x, S, S, 8);
    return toTex(c);
  });
}
