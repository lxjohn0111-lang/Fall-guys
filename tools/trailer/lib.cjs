const { chromium } = require('playwright');
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const HIDE = '#hud,#touch,#skip,#toast,#intro,#transition{display:none!important}';
async function open(browser, { w, h, level, seed, q = 'high', extra = '' }) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(`http://localhost:${process.env.PORT || 5173}/?level=${level}&autoplay=1&capture=1&seed=${seed}&q=${q}${extra}`);
  await page.waitForFunction(() => window.__captureReady, null, { timeout: 180000 });
  await page.addStyleTag({ content: HIDE });
  return page;
}
// run (no render) until phase reached; returns {phase,t,frames}
const toPhase = (page, phase, maxSec = 900) => page.evaluate(([phase, maxSec]) => {
  let st, n = 0;
  for (; n < maxSec * 30; n++) { st = window.__step(1 / 30, 1, false); if (st.phase === phase) break; }
  return { ...st, frames: n + 1 };
}, [phase, maxSec]);
const stepN = (page, n) => page.evaluate((n) => { let st; for (let i = 0; i < n; i++) st = window.__step(1 / 30, 1, false); return st; }, n);
const renderFrame = (page) => page.evaluate(() => window.__step(1 / 30, 1, true));
// go to shot start: from (sec relative to GO; negative = during countdown)
async function seek(page, from) {
  if (from < 0) {
    await toPhase(page, 'countdown');
    const k = Math.round((3.2 + from) * 30);
    if (k > 0) await stepN(page, k);
  } else {
    await toPhase(page, 'play');
    const k = Math.round(from * 30);
    if (k > 0) await stepN(page, k);
  }
}
module.exports = { chromium, ARGS, open, toPhase, stepN, renderFrame, seek };
