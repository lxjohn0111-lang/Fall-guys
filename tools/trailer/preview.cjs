// preview.cjs level seed w h t1,t2,... -> prev/<level>_<seed>.jpg contact sheet
const { chromium, ARGS, open, seek, stepN, renderFrame } = require('./lib.cjs');
const { execSync } = require('child_process');
const fs = require('fs');
(async () => {
  const [level, seed, w, h, ts] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], process.argv[6].split(',').map(Number)];
  const dir = `prev/${level}_${seed}_${w}x${h}_${Date.now().toString(36)}`; fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ args: ARGS });
  const page = await open(browser, { w, h, level, seed });
  await seek(page, ts[0] - 1 / 30);
  let cur = ts[0] - 1 / 30;
  for (let i = 0; i < ts.length; i++) {
    const k = Math.round((ts[i] - cur) * 30) - 1;
    if (k > 0) await stepN(page, k);
    await renderFrame(page); cur = ts[i];
    await page.screenshot({ path: `${dir}/${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 85 });
  }
  await browser.close();
  const cols = w > h ? 4 : 6;
  execSync(`ffmpeg -y -loglevel error -pattern_type glob -i '${dir}/*.jpg' -vf "drawtext=text='%{n}':x=8:y=8:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.5,tile=${cols}x${Math.ceil(ts.length / cols)}:padding=4" -frames:v 1 ${dir}.jpg`);
  console.log('done', dir, ts.join(','));
})();
