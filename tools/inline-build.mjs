// Post-build step: turn dist/ into ONE self-contained dist/index.html
// (JS, CSS and fonts inlined; no assets folder). Run after `vite build`.
import { readFileSync, writeFileSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const assets = join(dist, 'assets');
let html = readFileSync(join(dist, 'index.html'), 'utf8');

const MIME = { woff2: 'font/woff2', woff: 'font/woff', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', webp: 'image/webp' };
const dataUri = (file) => {
  const ext = file.split('.').pop().toLowerCase();
  return `data:${MIME[ext] || 'application/octet-stream'};base64,${readFileSync(file).toString('base64')}`;
};

// CSS: inline every stylesheet; fonts become data URIs (woff2 only - every browser that runs WebGL2 supports it)
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/assets\/([^"]+\.css)"[^>]*>/g, (_, name) => {
  let css = readFileSync(join(assets, name), 'utf8');
  css = css.replace(/,\s*url\(\.\/[^)]+\.woff\)\s*format\("woff"\)/g, '');
  css = css.replace(/url\(\.\/([^)]+)\)/g, (m, f) => `url(${dataUri(join(assets, f))})`);
  return `<style>\n${css}\n</style>`;
});

// JS: inline the module bundle
html = html.replace(/<script type="module"[^>]*src="\.\/assets\/([^"]+\.js)"[^>]*><\/script>/g, (_, name) => {
  const js = readFileSync(join(assets, name), 'utf8').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  return `<script type="module">\n${js}\n</script>`;
});

if (/\.\/assets\//.test(html)) throw new Error('inline-build: some ./assets/ references were not inlined');
writeFileSync(join(dist, 'index.html'), html);
if (existsSync(assets)) rmSync(assets, { recursive: true, force: true });
const left = readdirSync(dist);
console.log(`inline-build: dist/index.html ${(html.length / 1024).toFixed(0)} KB, dist now contains: ${left.join(', ')}`);
