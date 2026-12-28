import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = resolve(root, 'public/assets/btc-qr.svg');
const address = JSON.parse(await readFile(resolve(root, 'locales/en.json'), 'utf8')).messages['donate.fixed.0001'];

if (typeof address !== 'string' || !/^bc1[0-9a-z]{25,62}$/i.test(address)) {
  throw new Error(`Refusing to render a QR code for an unexpected BTC address: ${address}`);
}

const qr = QRCode.create(address, { errorCorrectionLevel: 'M' });
const { size, data } = qr.modules;
const quiet = 4;
const span = size + quiet * 2;

let path = '';
for (let y = 0; y < size; y += 1) {
  let run = 0;
  for (let x = 0; x <= size; x += 1) {
    const dark = x < size && data[y * size + x] === 1;
    if (dark) {
      run += 1;
      continue;
    }
    if (run > 0) {
      path += `M${x - run + quiet} ${y + quiet}h${run}v1h-${run}z`;
      run = 0;
    }
  }
}

const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${span} ${span}" width="256" height="256" shape-rendering="crispEdges">`,
  `<rect width="${span}" height="${span}" fill="#ffffff"/>`,
  `<path fill="#0b1530" d="${path}"/>`,
  '</svg>',
  '',
].join('\n');

await writeFile(target, svg, 'utf8');
console.log(`Generated btc-qr.svg for a version ${qr.version} QR (${size}x${size} modules, quiet zone ${quiet}).`);
