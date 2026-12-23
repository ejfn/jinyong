import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'dist', 'canvas', 'index.html');
const DEST = path.join(ROOT, 'dist', 'jinyong-canvas.html');
const CANVAS_DIR = path.join(ROOT, 'dist', 'canvas');

if (!fs.existsSync(SRC)) {
  console.error(`Missing single-file build output: ${SRC}`);
  process.exit(1);
}

const html = fs.readFileSync(SRC, 'utf8');

if (/<script[^>]*\ssrc=/i.test(html)) {
  console.error('Assertion failed: dist/jinyong-canvas.html still contains an external <script src=...>');
  process.exit(1);
}

if (/<link[^>]*rel=["']stylesheet["']/i.test(html)) {
  console.error('Assertion failed: dist/jinyong-canvas.html still contains an external <link rel="stylesheet">');
  process.exit(1);
}

if (!html.includes('ARTIFACT_READY')) {
  console.error('Assertion failed: dist/jinyong-canvas.html is missing the ARTIFACT_READY marker');
  process.exit(1);
}

fs.renameSync(SRC, DEST);
fs.rmSync(CANVAS_DIR, { recursive: true, force: true });

const sizeKb = Math.round(Buffer.byteLength(html, 'utf8') / 1024);
console.log(`Finalized ${DEST} (${sizeKb} KB)`);
