// Writes img/qr.svg and proves it scans back to the same address. Usage: node tools/qr.mjs <url>   (needs: qrcode jsqr)
import QR from 'qrcode'; import jsQR from 'jsqr'; import { writeFileSync } from 'fs';
const url = process.argv[2]; if (!/^https:\/\//.test(url ?? '')) throw Error('need an https url');
const { size, data } = QR.create(url, { errorCorrectionLevel: 'M' }).modules, q = 4, n = size + q * 2, k = 6;
let d = ''; const px = new Uint8ClampedArray((n * k) ** 2 * 4).fill(255);
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y * size + x]) {
  d += `M${x + q} ${y + q}h1v1h-1z`;
  for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) px.fill(0, (((y + q) * k + j) * n * k + (x + q) * k + i) * 4, (((y + q) * k + j) * n * k + (x + q) * k + i) * 4 + 3);
}
if (jsQR(px, n * k, n * k)?.data !== url) throw Error('QR does not decode');
writeFileSync(new URL('../img/qr.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="#f6e8d2" d="M0 0h${n}v${n}H0z"/><path fill="#1f1a14" d="${d}"/></svg>\n`);
console.log('ok', n, url);
