// render.cjs <w> <h> <outdir> [preview]  -> outdir/shot<k>/<frame>.jpg
const { chromium, ARGS, open, seek, stepN } = require('./lib.cjs');
const SHOTS = require('./shots.cjs');
const fs = require('fs');
(async () => {
  const [w, h, out, preview] = [+process.argv[2], +process.argv[3], process.argv[4], process.argv[5] === 'preview'];
  const only = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
  const browser = await chromium.launch({ args: ARGS });
  const t0 = Date.now();
  for (let k = 0; k < SHOTS.length; k++) {
    if (only && !only.includes(k)) continue;
    const S = SHOTS[k];
    const dir = `${out}/shot${k}`; fs.mkdirSync(dir, { recursive: true });
    const page = await open(browser, { w, h, level: S.level, seed: S.seed });
    await page.addStyleTag({ content: '#countdown{display:none!important}' });
    await seek(page, S.from - 1 / 30);
    const N = Math.round(S.dur * 30);
    const want = preview ? new Set([0, Math.floor(N / 2), N - 1]) : null;
    for (let i = 0; i < N; i++) {
      const fpath = `${dir}/${String(i).padStart(4, '0')}.jpg`;
      const render = (!want || want.has(i)) && !(!preview && fs.existsSync(fpath) && fs.statSync(fpath).size > 1000);
      await page.evaluate(([S, i, N, render, port]) => {
        if (!S.cam) { window.__step(1 / 30, 1, render); return; }
        window.__step(1 / 30, 1, false);
        if (!render) return;
        const k = i / Math.max(1, N - 1), e = k * k * (3 - 2 * k);
        const L = (a, b) => a.map((v, j) => v + (b[j] - v) * e);
        const c = __G.camera; c.position.set(...L(S.cam.p0, S.cam.p1)); c.fov = port ? S.cam.fovPort : S.cam.fov; c.updateProjectionMatrix(); c.lookAt(...L(S.cam.l0, S.cam.l1));
        __G.show.marker.visible = false;
        window.__capRender = true; __G.gfx.render(__G.time); window.__capRender = false;
      }, [S, i, N, render, h > w]);
      if (render) await page.screenshot({ path: fpath, type: 'jpeg', quality: preview ? 80 : 95 });
      if (!preview && i % 30 === 0) console.log(`shot ${k} frame ${i}/${N}  elapsed ${((Date.now() - t0) / 60000).toFixed(1)} min`);
    }
    await page.close();
    console.log(`shot ${k} done (${S.level})`);
  }
  await browser.close();
  console.log('ALL DONE', ((Date.now() - t0) / 60000).toFixed(1), 'min');
})();
