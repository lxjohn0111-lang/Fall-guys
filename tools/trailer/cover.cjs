// cover.cjs <w> <h> <out.png> <fov> <layout:line|stack> <fontVw> <topPct>
const { chromium, ARGS, open, seek } = require('./lib.cjs');
const SHOTS = require('./shots.cjs');
(async () => {
  const [w, h, out, fov, layout, fvw, top] = [+process.argv[2], +process.argv[3], process.argv[4], +process.argv[5], process.argv[6], +process.argv[7], +process.argv[8]];
  const S = SHOTS[0];
  const browser = await chromium.launch({ args: ARGS });
  const page = await open(browser, { w, h, level: S.level, seed: S.seed });
  await page.addStyleTag({ content: `#countdown,#banner{display:none!important}
    #coverlogo{position:fixed;left:0;right:0;top:${top}%;text-align:center;font-family:Fredoka,sans-serif;font-weight:700;line-height:.92;color:#fff;
      font-size:${fvw}vw;-webkit-text-stroke:.075em #2a1b5e;paint-order:stroke fill;letter-spacing:.01em;
      text-shadow:0 .09em 0 #2a1b5e,0 .16em .25em rgba(40,20,90,.35);transform:rotate(-3deg);z-index:99;pointer-events:none}
    #coverlogo .l2{color:#ffd23f}` });
  await page.evaluate((layout) => { const d = document.createElement('div'); d.id = 'coverlogo'; d.innerHTML = layout === 'stack' ? '<span>WOBBLE</span><br><span class="l2">ROYALE</span>' : '<span>WOBBLE</span> <span class="l2">ROYALE</span>'; document.body.appendChild(d); }, layout);
  await page.evaluate(() => document.fonts.ready);
  await seek(page, S.from - 1 / 30);
  await page.evaluate(([S, fov]) => {
    window.__step(1 / 30, 1, false);
    const c = __G.camera; c.position.set(...S.cam.p0); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(...S.cam.l0);
    __G.show.marker.visible = false;
    window.__capRender = true; __G.gfx.render(__G.time); window.__capRender = false;
  }, [S, fov]);
  await page.screenshot({ path: out, type: 'png' });
  await browser.close();
  console.log('cover', out);
})();
