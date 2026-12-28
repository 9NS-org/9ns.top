import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import jsQR from 'jsqr';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const address = JSON.parse(await readFile(join(root, 'locales/en.json'), 'utf8')).messages['donate.fixed.0001'];
const svg = await readFile(join(root, 'out/assets/btc-qr.svg'), 'utf8');

const viewBox = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
assert.ok(viewBox, 'BTC QR code declares a viewBox');
assert.equal(viewBox[1], viewBox[2], 'BTC QR code viewBox is square');
const quiet = 4;
const size = Number(viewBox[1]) - quiet * 2;
assert.ok(size > 20, 'BTC QR code has a plausible module count');

// Rebuild the module matrix from the emitted path so the renderer is checked, not just the encoder.
const matrix = Array.from({ length: size }, () => new Array(size).fill(0));
let x = 0;
let y = 0;
const path = svg.match(/<path fill="#0b1530" d="([^"]+)"/)?.[1];
assert.ok(path, 'BTC QR code draws its modules as a single path');
for (const [, kind, args] of path.matchAll(/([Mhvz])([^Mhvz]*)/g)) {
  const values = args.trim().split(/\s+/).filter(Boolean).map(Number);
  if (kind === 'M') {
    [x, y] = values;
  } else if (kind === 'h') {
    const run = values[0];
    assert.ok(Number.isFinite(run), 'QR horizontal run is a number');
    for (let i = 0; i < run; i += 1) {
      const column = x + i - quiet;
      const row = y - quiet;
      assert.ok(column >= 0 && row >= 0 && column < size && row < size, 'QR module stays inside the matrix');
      matrix[row][column] = 1;
    }
    x += run;
  } else if (kind === 'v') {
    assert.equal(values[0], 1, 'QR renderer emits single-row runs');
    y += values[0];
  } else {
    assert.equal(kind, 'z', 'QR path uses only M/h/v/z commands');
  }
}

function hasFinder(top, left) {
  for (let row = 0; row < 7; row += 1) {
    for (let column = 0; column < 7; column += 1) {
      const edge = row === 0 || row === 6 || column === 0 || column === 6;
      const core = row >= 2 && row <= 4 && column >= 2 && column <= 4;
      if (matrix[top + row][left + column] !== (edge || core ? 1 : 0)) return false;
    }
  }
  return true;
}
for (const [top, left] of [[0, 0], [0, size - 7], [size - 7, 0]]) {
  assert.ok(hasFinder(top, left), `QR finder pattern renders at ${top},${left}`);
}
for (let i = 8; i < size - 8; i += 1) {
  assert.equal(matrix[6][i], i % 2 === 0 ? 1 : 0, 'QR horizontal timing pattern');
  assert.equal(matrix[i][6], i % 2 === 0 ? 1 : 0, 'QR vertical timing pattern');
}

// Rasterise with the quiet zone and decode with an independent reader.
const scale = 8;
const pixels = (size + quiet * 2) * scale;
const rgba = new Uint8ClampedArray(pixels * pixels * 4).fill(255);
for (let row = 0; row < size; row += 1) {
  for (let column = 0; column < size; column += 1) {
    if (!matrix[row][column]) continue;
    for (let py = 0; py < scale; py += 1) {
      for (let px = 0; px < scale; px += 1) {
        const offset = (((row + quiet) * scale + py) * pixels + (column + quiet) * scale + px) * 4;
        rgba[offset] = 11;
        rgba[offset + 1] = 21;
        rgba[offset + 2] = 48;
        rgba[offset + 3] = 255;
      }
    }
  }
}

const decoded = jsQR(rgba, pixels, pixels);
assert.ok(decoded, 'BTC QR code decodes');
assert.equal(decoded.data, address, 'BTC QR code decodes to the catalog address');
console.log(`BTC QR checks passed: ${size}x${size} modules decode back to ${address}`);
