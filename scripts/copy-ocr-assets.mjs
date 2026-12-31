import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(process.cwd());
const outDir = join(root, 'public', 'ocr');

mkdirSync(outDir, { recursive: true });

// 1. Copy Tesseract worker script
copyFileSync(
  join(root, 'node_modules', 'tesseract.js', 'dist', 'worker.min.js'),
  join(outDir, 'worker.min.js')
);

// 2. Copy Tesseract WASM core files (LSTM + SIMD variants for mobile compatibility)
const coreDir = join(root, 'node_modules', 'tesseract.js-core');
for (const entry of readdirSync(coreDir)) {
  if (entry.startsWith('tesseract-core') && (entry.endsWith('.js') || entry.endsWith('.wasm'))) {
    copyFileSync(join(coreDir, entry), join(outDir, entry));
  }
}

// 3. Copy English traineddata model (2.8 MB quantized best_int model)
copyFileSync(
  join(root, 'node_modules', '@tesseract.js-data', 'eng', '4.0.0_best_int', 'eng.traineddata.gz'),
  join(outDir, 'eng.traineddata.gz')
);

console.log('Copied self-hosted Tesseract OCR assets to public/ocr/');
