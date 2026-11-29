// find seeds where the player wins a final; prints win time after GO
const { chromium, ARGS, open, toPhase } = require('./lib.cjs');
(async () => {
  const level = process.argv[2]; const seeds = process.argv[3].split(',').map(Number);
  const browser = await chromium.launch({ args: ARGS });
  for (const seed of seeds) {
    const page = await open(browser, { w: 320, h: 180, level, seed, q: 'low' });
    await toPhase(page, 'play');
    const st = await toPhase(page, 'roundOver', 400);
    const r = await page.evaluate(() => { const s = __G.show; return { phase: s.phase, roundT: +s.roundT.toFixed(2), win: s.winner ? (s.winner.isPlayer ? 'PLAYER' : s.winner.name) : null, q: s.qualifiedCount, pq: s.player.qualified }; });
    console.log(level, seed, JSON.stringify(r));
    await page.close();
  }
  await browser.close();
})();
