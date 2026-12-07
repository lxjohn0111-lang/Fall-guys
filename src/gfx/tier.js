// Device quality tier, decided ONCE at boot (before any material exists) so shader programs never change mid-game.
import * as THREE from 'three';

export const TIER = {
  name: 'high', // 'high' | 'medium' | 'low'
  phys: true, // world materials use MeshPhysicalMaterial (clear coat)
  skinPhys: true, // character skin uses MeshPhysicalMaterial
  sheen: true, // character sheen layer
  detail: 1, // curved-geometry segment multiplier
  boxDetail: 1, // rounded-box corner segment multiplier
  gpu: '',
};

// Look at the GPU, CPU and memory and pick a starting tier. Errs on the fast side: a smooth game scores better than a pretty one.
export function detectTier(gl, isMobile, forced) {
  let gpu = '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
  } catch (e) { /* ignore */ }
  const g = gpu.toLowerCase();
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  let tier;
  if (/swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/.test(g)) tier = 'low';
  else if (isMobile) {
    if (/apple/.test(g)) tier = 'medium'; // iPhone / iPad: Safari hides memory and core counts, GPUs are solid
    else {
      const strong = /adreno \(tm\) [6-9][4-9]\d|adreno \(tm\) [7-9]\d\d|mali-g7[1-9]|mali-g[6-9]\d\d|immortalis|xclipse/.test(g);
      tier = strong && mem >= 4 && cores >= 6 ? 'medium' : 'low';
    }
  } else if (cores <= 2 || mem <= 2) tier = 'low';
  else if (/nvidia|geforce|quadro|rtx|gtx|radeon rx|radeon pro|radeon \(tm\) rx|radeon r9|apple m\d|arc\(tm\) a|intel\(r\) arc|arc a\d/.test(g) && !/mx ?1\d0|mx ?2\d0|gt ?[1-7]\d0\b/.test(g)) tier = 'high';
  else if (/(^|[^u])hd graphics( [2-5]\d{3}\b|(?! \d))|gma |mali|adreno|powervr|videocore/.test(g)) tier = 'low'; // old Intel HD, ARM GPUs on Chromebooks
  else tier = 'medium'; // Intel UHD / Iris, AMD integrated, unknown GPUs
  if (forced && forced !== 'auto') tier = forced;
  TIER.name = tier;
  TIER.gpu = gpu;
  TIER.phys = tier === 'high';
  TIER.skinPhys = tier !== 'low';
  TIER.sheen = tier === 'high';
  TIER.detail = tier === 'high' ? 1 : tier === 'medium' ? 0.75 : 0.5;
  TIER.boxDetail = tier === 'high' ? 1 : tier === 'medium' ? 0.67 : 0.34;
  return tier;
}

const PHYS_ONLY = ['clearcoat', 'clearcoatRoughness', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatNormalScale', 'clearcoatRoughnessMap',
  'sheen', 'sheenRoughness', 'sheenColor', 'sheenColorMap', 'sheenRoughnessMap', 'transmission', 'transmissionMap', 'thickness',
  'ior', 'iridescence', 'specularIntensity', 'specularColor', 'reflectivity', 'attenuationColor', 'attenuationDistance', 'dispersion', 'anisotropy'];

// MeshPhysicalMaterial on capable devices; a cheaper MeshStandardMaterial look-alike everywhere else.
export function PhysMat(params = {}, usePhys = TIER.phys) {
  if (usePhys) return new THREE.MeshPhysicalMaterial(params);
  const p = { ...params };
  const cc = p.clearcoat || 0;
  for (const k of PHYS_ONLY) delete p[k];
  // make up for the missing clear coat with a slightly glossier base
  if (cc > 0) p.roughness = Math.max(0.06, (p.roughness ?? 1) * (1 - 0.3 * cc));
  return new THREE.MeshStandardMaterial(p);
}
