import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  assert.deepEqual(
    Array.from(buf.subarray(0, 8)),
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    `${filePath} must be a valid PNG file`
  );
  // IHDR chunk starts at offset 8 (length 4, type 4, width 4, height 4)
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR', `${filePath} must contain IHDR chunk`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

interface WebManifest {
  display: string;
  start_url: string;
  scope: string;
  icons: ManifestIcon[];
}

test('PWA manifest declares standalone mode, relative paths, and valid PNG icons', () => {
  const manifestPath = path.join(PUBLIC_DIR, 'manifest.webmanifest');
  assert.equal(fs.existsSync(manifestPath), true, 'public/manifest.webmanifest must exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as WebManifest;
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3, 'manifest must declare at least 3 icons');

  for (const icon of manifest.icons) {
    assert.ok(icon.src.startsWith('./'), `icon src must be relative: ${icon.src}`);
    const rel = icon.src.replace(/^\.\//, '');
    const iconPath = path.join(PUBLIC_DIR, rel);
    assert.equal(fs.existsSync(iconPath), true, `icon file must exist: ${iconPath}`);
    const dims = readPngDimensions(iconPath);
    assert.equal(`${dims.width}x${dims.height}`, icon.sizes, `${icon.src} dimensions must match sizes`);
  }
});

test('PWA favicons, apple-touch-icon, and service worker exist and are valid', () => {
  const appleDims = readPngDimensions(path.join(PUBLIC_DIR, 'apple-touch-icon.png'));
  assert.deepEqual(appleDims, { width: 180, height: 180 });

  const fav32Dims = readPngDimensions(path.join(PUBLIC_DIR, 'favicon-32x32.png'));
  assert.deepEqual(fav32Dims, { width: 32, height: 32 });

  const fav16Dims = readPngDimensions(path.join(PUBLIC_DIR, 'favicon-16x16.png'));
  assert.deepEqual(fav16Dims, { width: 16, height: 16 });

  const icoBuf = fs.readFileSync(path.join(PUBLIC_DIR, 'favicon.ico'));
  assert.deepEqual(
    Array.from(icoBuf.subarray(0, 4)),
    [0x00, 0x00, 0x01, 0x00],
    'public/favicon.ico must have valid ICO header'
  );

  const swPath = path.join(PUBLIC_DIR, 'sw.js');
  assert.equal(fs.existsSync(swPath), true, 'public/sw.js must exist');
  const swText = fs.readFileSync(swPath, 'utf8');
  assert.match(swText, /addEventListener\(\s*['"]fetch['"]/);
});

test('index.html includes PWA manifest, icons, and viewport-fit=cover', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /href="\.\/manifest\.webmanifest"/);
  assert.match(html, /href="\.\/favicon\.ico"/);
  assert.match(html, /href="\.\/apple-touch-icon\.png"/);
});
