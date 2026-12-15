// Builds the offline map: vector tiles for all of Meghalaya (+ Guwahati),
// plus the fonts and sprites the style needs, into public/map/.
// Data © OpenStreetMap contributors (ODbL), tiles from the Protomaps daily build.
//
//   npm run map            (uses the latest Protomaps build)
//   MAP_BUILD=20261215 npm run map
import { PMTiles, FetchSource } from "pmtiles";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const OUT = path.resolve("public/map");
const STATE = { w: 89.70, s: 25.00, e: 92.85, n: 26.25 }; // all of Meghalaya + Guwahati
const STATE_MAXZ = 13;

const lon2x = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z);
const lat2y = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};
function tilesFor(b, z) {
  const out = [];
  for (let x = lon2x(b.w, z); x <= lon2x(b.e, z); x++)
    for (let y = lat2y(b.n, z); y <= lat2y(b.s, z); y++) out.push([z, x, y]);
  return out;
}

async function latestBuild() {
  if (process.env.MAP_BUILD) return process.env.MAP_BUILD;
  const r = await fetch("https://build-metadata.protomaps.dev/builds.json");
  const list = await r.json();
  return list[list.length - 1].key.replace(".pmtiles", "");
}

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); }));
}

async function get(url, dest) {
  for (let a = 0; a < 4; a++) {
    try {
      const r = await fetch(url);
      if (r.status === 404) return false;
      if (!r.ok) throw new Error(r.status + " " + url);
      await mkdir(path.dirname(dest), { recursive: true });
      await writeFile(dest, Buffer.from(await r.arrayBuffer()));
      return true;
    } catch (e) { if (a === 3) throw e; await new Promise((s) => setTimeout(s, 800 * (a + 1))); }
  }
}

const build = await latestBuild();
console.log("Protomaps build", build);
const pm = new PMTiles(new FetchSource(`https://build.protomaps.com/${build}.pmtiles`));
const header = await pm.getHeader();
console.log("Source max zoom", header.maxZoom);

if (existsSync(path.join(OUT, "tiles"))) await rm(path.join(OUT, "tiles"), { recursive: true });

const want = new Map();
for (let z = 0; z <= STATE_MAXZ; z++) for (const t of tilesFor(STATE, z)) want.set(t.join("/"), t);
const list = [...want.values()];
console.log("Tiles to fetch:", list.length);

let done = 0, bytes = 0;
const written = [];
await pool(list, 12, async ([z, x, y]) => {
  let res;
  for (let a = 0; a < 4; a++) {
    try { res = await pm.getZxy(z, x, y); break; }
    catch (e) { if (a === 3) throw e; await new Promise((s) => setTimeout(s, 1000 * (a + 1))); }
  }
  done++;
  if (res && res.data && res.data.byteLength) {
    const f = path.join(OUT, "tiles", String(z), String(x), `${y}.pbf`);
    await mkdir(path.dirname(f), { recursive: true });
    await writeFile(f, Buffer.from(res.data));
    bytes += res.data.byteLength;
    written.push(`${z}/${x}/${y}`);
  }
  if (done % 250 === 0) console.log(`  ${done}/${list.length}  ${(bytes / 1e6).toFixed(1)} MB`);
});

// fonts + sprites used by @protomaps/basemaps
const A = "https://protomaps.github.io/basemaps-assets";
const fonts = ["Noto Sans Regular", "Noto Sans Medium", "Noto Sans Italic"];
const ranges = ["0-255", "256-511", "512-767", "768-1023", "1024-1279", "2304-2559", "2432-2559", "8192-8447", "8448-8703"];
const assets = [];
for (const f of fonts) for (const r of ranges) assets.push([`${A}/fonts/${encodeURIComponent(f)}/${r}.pbf`, path.join(OUT, "fonts", f, `${r}.pbf`), `fonts/${f}/${r}.pbf`]);
for (const fl of ["light", "dark"]) for (const s of [".json", ".png", "@2x.json", "@2x.png"])
  assets.push([`${A}/sprites/v4/${fl}${s}`, path.join(OUT, "sprites", `${fl}${s}`), `sprites/${fl}${s}`]);
const assetFiles = [];
await pool(assets, 6, async ([u, d, rel]) => { if (await get(u, d)) assetFiles.push(rel); });

await writeFile(path.join(OUT, "manifest.json"), JSON.stringify({
  build, bounds: [STATE.w, STATE.s, STATE.e, STATE.n], maxzoom: STATE_MAXZ,
  bytes, tiles: written.sort(), assets: assetFiles.sort(),
  attribution: "© OpenStreetMap contributors · Protomaps",
}));
console.log(`Done: ${written.length} tiles, ${(bytes / 1e6).toFixed(1)} MB, ${assetFiles.length} font/sprite files`);
