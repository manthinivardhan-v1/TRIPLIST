// Draws the app icon (hills, sun, river) as PNGs without any image library.
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";
const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function draw(S) {
  const px = Buffer.alloc(S * (S * 3 + 1));
  const hill = (x, base, amp, f, ph) => base + amp * Math.sin(x * f + ph);
  for (let y = 0; y < S; y++) {
    px[y * (S * 3 + 1)] = 0;
    for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      let c = hex("#0d4334");
      const sky = [13 + 60 * (1 - v), 67 + 80 * (1 - v), 52 + 70 * (1 - v)].map(Math.round);
      c = sky;
      if (Math.hypot(u - 0.7, v - 0.3) < 0.11) c = hex("#ffc94d");
      if (v > hill(u, 0.5, 0.06, 7, 1)) c = hex("#6fa98d");
      if (v > hill(u, 0.6, 0.05, 9, 3)) c = hex("#2f7558");
      if (v > hill(u, 0.72, 0.03, 5, 0.5)) c = hex("#0d4334");
      if (Math.abs(v - (0.84 + 0.04 * Math.sin(u * 6))) < 0.025) c = hex("#0fb9a6");
      px.set(c, y * (S * 3 + 1) + 1 + x * 3);
    }
  }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(S, 0); ih.writeUInt32BE(S, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", deflateSync(px)), chunk("IEND", Buffer.alloc(0))]);
}
for (const s of [192, 512]) writeFileSync(`public/icon-${s}.png`, draw(s));
writeFileSync("public/icon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0d4334"/><circle cx="45" cy="19" r="7" fill="#ffc94d"/><path d="M0 40 Q16 26 30 34 T64 30 V64 H0Z" fill="#6fa98d"/><path d="M0 48 Q20 38 36 46 T64 44 V64 H0Z" fill="#2f7558"/><path d="M4 56 Q24 50 40 55 T62 53" stroke="#0fb9a6" stroke-width="3" fill="none"/></svg>`);
console.log("icons written");
