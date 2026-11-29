// Dev-only: seeded randomness for deterministic trailer capture (?capture=1&seed=N).
// Stripped from production builds (import.meta.env.DEV is false there).
if (import.meta.env.DEV) {
  const p = new URLSearchParams(location.search);
  if (p.get('capture')) {
    // separate stream while rendering so preview (sparse renders) and final
    // capture (every frame rendered) simulate exactly the same match
    const st = [(+p.get('seed') || 1) >>> 0, 0x9e3779b9];
    Math.random = () => {
      const k = window.__capRender ? 1 : 0;
      st[k] = (st[k] + 0x6d2b79f5) >>> 0;
      let t = st[k];
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
}
