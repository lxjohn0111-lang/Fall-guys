// Dev-only (never bundled in production): deterministic frame stepping for recording trailers.
// Timers and CSS animations run on simulated time so every captured frame is exact.
// Usage: ?capture=1&seed=N&level=<id>&autoplay=1, then call window.__step(dt, n, render).
import { G } from './globals.js';

export function setupCapture(app, PARAMS) {
    app.capture = true;
    G.gfx.autoQuality = false;
    G.gfx.setQuality(PARAMS.get('q') || 'high');
    const timers = [];
    let vt = 0, nextId = 1;
    const realCT = window.clearTimeout.bind(window);
    window.setTimeout = (fn, ms = 0, ...args) => { const id = 1e7 + nextId++; timers.push({ id, at: vt + (+ms || 0) / 1000, fn, args }); return id; };
    window.clearTimeout = (id) => { const i = timers.findIndex((x) => x.id === id); if (i >= 0) timers.splice(i, 1); else realCT(id); };
    const advanceAnims = (ms) => {
      for (const a of document.getAnimations()) {
        if (!a.__cap) { a.__cap = true; a.pause(); a.currentTime = 0; }
        a.currentTime = (a.currentTime || 0) + ms;
      }
    };
    window.__step = (dt = 1 / 30, n = 1, render = true) => {
      for (let i = 0; i < n; i++) {
        vt += dt;
        timers.sort((a, b) => a.at - b.at);
        while (timers.length && timers[0].at <= vt) { const x = timers.shift(); try { x.fn(...x.args); } catch (e) { console.error(e); } }
        app.step(dt, vt * 1000, render && i === n - 1);
        advanceAnims(dt * 1000);
      }
      return { phase: G.show.phase, t: vt };
    };
    window.__captureReady = true;
}
