import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function assert(condition, message) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exit(1);
  }
  console.log(`PASS: ${message}`);
}

console.log('1. Building production bundle...');
execSync('npm run build', { stdio: 'inherit' });

const distHtmlPath = path.join(root, 'dist', 'index.html');
assert(fs.existsSync(distHtmlPath), 'dist/index.html exists');

const distHtml = fs.readFileSync(distHtmlPath, 'utf8');
assert(distHtml.includes('./assets/'), 'dist/index.html uses relative ./assets/ paths (GitHub Pages subpath safe)');
const externalUrls = (distHtml.match(/https?:\/\/[^\s"'<>]+/gi) || []).filter(
  (u) => !u.startsWith('http://www.w3.org/2000/svg')
);
assert(externalUrls.length === 0, 'Zero external HTTP/CDN URLs in dist/index.html');

for (let i = 0; i < 9; i += 1) {
  assert(distHtml.includes(`data-band="${i}"`), `Band ${i + 1} present in dist/index.html`);
}

for (const style of ['funny', 'heartfelt', 'whatsapp']) {
  assert(distHtml.includes(`data-style="${style}"`), `Band 9 "${style}" preset present`);
}

const assetsDir = path.join(root, 'dist', 'assets');
const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
assert(assetFiles.some((f) => f.endsWith('.js')), 'Bundled JS asset exists in dist/assets');
assert(assetFiles.some((f) => f.endsWith('.css')), 'Bundled CSS asset exists in dist/assets');

const scanFiles = [
  'index.html',
  'vite.config.js',
  '.github/workflows/deploy.yml',
  ...fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js') || f.endsWith('.css')).map((f) => `src/${f}`),
  ...fs.readdirSync(path.join(root, 'src', 'scene')).filter((f) => f.endsWith('.js')).map((f) => `src/scene/${f}`),
];

for (const rel of scanFiles) {
  const content = fs.readFileSync(path.join(root, rel), 'utf8');
  assert(!/\b(TODO|FIXME)\b/.test(content), `${rel} has zero TODO/FIXME markers`);
}

assert(fs.existsSync(path.join(root, '.github', 'workflows', 'deploy.yml')), 'GitHub Pages deploy workflow exists');
console.log('\nAll static & bundle verification checks passed!');
