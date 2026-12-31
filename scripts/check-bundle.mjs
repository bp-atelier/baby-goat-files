import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const MAX_CORE_GZIP_BYTES = 100 * 1024;
const distDir = resolve(process.cwd(), 'dist');
const indexHtml = readFileSync(join(distDir, 'index.html'), 'utf8');

// Extract only initially loaded JS/CSS assets from index.html
const assetRefs = new Set();
const regex = /(?:src|href)="\/baby-goat-files\/(assets\/[^"]+)"/g;
let match;
while ((match = regex.exec(indexHtml)) !== null) {
  assetRefs.add(match[1]);
}

let totalRaw = 0;
let totalGzip = 0;
console.log('Initial core bundle (loaded on boot):');
for (const rel of assetRefs) {
  const full = join(distDir, rel);
  const buf = readFileSync(full);
  const gz = gzipSync(buf).length;
  totalRaw += buf.length;
  totalGzip += gz;
  console.log(`  - ${rel}: ${(buf.length / 1024).toFixed(2)} KB raw / ${(gz / 1024).toFixed(2)} KB gzip`);
}

console.log(`Total core: ${(totalRaw / 1024).toFixed(2)} KB raw / ${(totalGzip / 1024).toFixed(2)} KB gzip (limit: 100.00 KB gzip)`);

// Also show lazy chunks for visibility
const allAssets = readdirSync(join(distDir, 'assets')).sort();
console.log('\nLazy-loaded & static chunks:');
for (const file of allAssets) {
  const rel = `assets/${file}`;
  if (assetRefs.has(rel) || (!file.endsWith('.js') && !file.endsWith('.css'))) continue;
  const buf = readFileSync(join(distDir, rel));
  const gz = gzipSync(buf).length;
  console.log(`  - ${rel}: ${(buf.length / 1024).toFixed(1)} KB raw / ${(gz / 1024).toFixed(1)} KB gzip`);
}

if (totalGzip > MAX_CORE_GZIP_BYTES) {
  console.error(`\nFAIL: Core bundle exceeds 100 KB gzipped budget!`);
  process.exit(1);
}
console.log('\nPASS: Core bundle is within the 100 KB gzipped budget.');
