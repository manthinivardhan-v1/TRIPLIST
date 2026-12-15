import { DAYS } from "../data.js";
import { $, $$, esc, hav, kmTxt, ROAD, SPEED, minsTxt, hasLL, ll, dirUrl, toast, burst } from "../util.js";
import { placesOf, herePoint, editPlace } from "./days.js";

let el, A, map, ML, popup, manifest = null, ready = false, downloading = false;
const OFF_KEY = "mgl-map-offline";
const TILE_CACHE = "map-tiles";
const DAY_COL = ["#0fb9a6", "#ff8a5c", "#7cc4ff", "#ffc94d", "#c792ea", "#5fd38d", "#ff6f91", "#f6f1e9"];

export function mount(app, sec) {
  A = app; el = sec;
  sec.innerHTML = `<div class="mapwrap">
    <div id="mapEl" role="region" aria-label="Map of Meghalaya with all trip places"></div>
    <div class="mapbar" id="mapBar"></div>
    <div class="offcard" id="offCard"></div>
  </div>`;
  $("#mapBar", sec).addEventListener("click", (e) => {
    const c = e.target.closest("[data-md]"); if (!c) return;
    A.ui.mapDay = +c.dataset.md; A.saveUI(); renderBar(); refreshData(true);
  });
  init();
}

export function show() { if (map) setTimeout(() => { map.resize(); refreshData(A.ui.mapDay); }, 30); }
export function update(app, what) { if (!el || !ready) return; if (["places", "all", "gps"].includes(what)) refreshData(false); }

async function init() {
  renderBar();
  renderOffline();
  try { manifest = await (await fetch("/map/manifest.json")).json(); } catch { manifest = null; }
  renderOffline();
  const [mod, basemaps, worker] = await Promise.all([import("maplibre-gl"), import("@protomaps/basemaps"), import("maplibre-gl/dist/maplibre-gl-worker.mjs?url"), import("maplibre-gl/dist/maplibre-gl.css")]);
  ML = mod.default || mod;
  (mod.setWorkerUrl || ML.setWorkerUrl)?.(new URL(worker.default, location.href).href);
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  const flavor = dark ? "dark" : "light";
  const origin = location.origin;
  const b = manifest?.bounds || [89.7, 25.0, 92.85, 26.25];
  const style = {
    version: 8,
    glyphs: origin + "/map/fonts/{fontstack}/{range}.pbf",
    sprite: origin + "/map/sprites/" + flavor,
    sources: {
      protomaps: { type: "vector", tiles: [origin + "/map/tiles/{z}/{x}/{y}.pbf"], minzoom: 0, maxzoom: manifest?.maxzoom || 13, bounds: b, attribution: '<a href="https://openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · <a href="https://protomaps.com" target="_blank" rel="noopener">Protomaps</a>' },
    },
    layers: basemaps.layers("protomaps", basemaps.namedFlavor(flavor), { lang: "en" }),
  };
  map = new ML.Map({
    container: $("#mapEl", el), style, center: [91.3, 25.55], zoom: 7.4, minZoom: 6, maxZoom: 17,
    maxBounds: [[b[0] - 1.2, b[1] - 0.8], [b[2] + 1.2, b[3] + 0.8]], attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new ML.NavigationControl({ showCompass: false }), "top-right");
  const geo = new ML.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true, showAccuracyCircle: true });
  map.addControl(geo, "top-right");
  geo.on("geolocate", (p) => { A.gps = [p.coords.latitude, p.coords.longitude]; A.gpsAcc = p.coords.accuracy; });
  map.addControl(new ML.ScaleControl({ unit: "metric" }), "bottom-right");
  map.on("error", (e) => { if (!/tiles\/\d+/.test(e?.error?.url || e?.error?.message || "")) console.warn(e.error); });
  map.on("load", () => {
    map.addSource("routes", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    map.addSource("places", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    map.addLayer({ id: "route-line", type: "line", source: "routes", layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": ["get", "col"], "line-width": ["case", ["get", "sel"], 4, 2], "line-opacity": ["case", ["get", "sel"], 0.95, 0.45], "line-dasharray": [1.5, 1.5] } });
    map.addLayer({ id: "pl-halo", type: "circle", source: "places", filter: ["==", ["get", "next"], true],
      paint: { "circle-radius": 18, "circle-color": "#ffc94d", "circle-opacity": 0.35 } });
    map.addLayer({ id: "pl", type: "circle", source: "places",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 6, 12, 11],
        "circle-color": ["case", ["get", "done"], "#0fb9a6", ["==", ["get", "kind"], "optional"], "#ffffff", ["get", "col"]],
        "circle-stroke-color": ["case", ["get", "done"], "#ffffff", "#0a3328"], "circle-stroke-width": 2.5,
        "circle-opacity": ["case", ["get", "dim"], 0.35, 1], "circle-stroke-opacity": ["case", ["get", "dim"], 0.35, 1],
      } });
    map.addLayer({ id: "pl-num", type: "symbol", source: "places",
      layout: { "text-field": ["case", ["get", "done"], "✓", ["to-string", ["get", "day"]]], "text-font": ["Noto Sans Medium"], "text-size": ["interpolate", ["linear"], ["zoom"], 6, 9, 12, 13], "text-allow-overlap": true, "text-ignore-placement": true },
      paint: { "text-color": ["case", ["get", "done"], "#ffffff", "#0a3328"], "text-opacity": ["case", ["get", "dim"], 0.35, 1] } });
    map.addLayer({ id: "pl-label", type: "symbol", source: "places", minzoom: 9.5, filter: ["!", ["get", "dim"]],
      layout: { "text-field": ["get", "name"], "text-font": ["Noto Sans Medium"], "text-size": 13, "text-offset": [0, 1.3], "text-anchor": "top", "text-max-width": 10, "text-optional": true },
      paint: { "text-color": dark ? "#e4f0ea" : "#0e2a22", "text-halo-color": dark ? "#0a1c17" : "#ffffff", "text-halo-width": 1.6 } });
    let pulse = 0;
    const anim = () => { if (!map.getLayer("pl-halo")) return; pulse = (pulse + 0.04) % (Math.PI * 2); map.setPaintProperty("pl-halo", "circle-radius", 14 + Math.sin(pulse) * 6); map.setPaintProperty("pl-halo", "circle-opacity", 0.25 + 0.2 * Math.cos(pulse)); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(anim); };
    anim();
    ["pl", "pl-num"].forEach((l) => {
      map.on("click", l, (e) => openPlace(e.features[0].properties.id, e.lngLat));
      map.on("mouseenter", l, () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", l, () => (map.getCanvas().style.cursor = ""));
    });
    map.on("contextmenu", (e) => addHere(e.lngLat));
    // long-press on touch
    let lp, start;
    map.on("touchstart", (e) => { if (e.points?.length !== 1) return; start = e.point; lp = setTimeout(() => addHere(e.lngLat), 650); });
    map.on("touchmove", (e) => { if (start && Math.hypot(e.point.x - start.x, e.point.y - start.y) > 8) clearTimeout(lp); });
    map.on("touchend", () => clearTimeout(lp));
    map.on("movestart", () => clearTimeout(lp));
    ready = true;
    refreshData(A.ui.mapDay ?? 0);
  });
}

function renderBar() {
  const md = A.ui.mapDay ?? 0;
  $("#mapBar", el).innerHTML = `<button class="chip" data-md="0" aria-pressed="${md === 0}">Whole trip</button>` +
    DAYS.map((d) => `<button class="chip" data-md="${d.n}" aria-pressed="${md === d.n}"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${DAY_COL[d.n - 1]};margin-right:6px;vertical-align:0"></span>Day ${d.n}</button>`).join("");
}

function refreshData(fit) {
  if (!map || !map.getSource("places")) return;
  const md = A.ui.mapDay ?? 0;
  const feats = [], routes = [];
  for (const d of DAYS) {
    const ps = placesOf(A, d.n).filter(hasLL);
    const nextId = ps.find((p) => !p.done && p.kind !== "optional")?.id;
    ps.forEach((p) => feats.push({ type: "Feature", geometry: { type: "Point", coordinates: [p.lng, p.lat] },
      properties: { id: p.id, name: p.name, day: d.n, done: !!p.done, kind: p.kind || "sight", col: DAY_COL[d.n - 1], dim: md !== 0 && md !== d.n, next: (md === 0 ? d.n === (A.todayN || A.ui.day) : md === d.n) && p.id === nextId } }));
    const coords = ps.filter((p) => p.kind !== "optional").map((p) => [p.lng, p.lat]);
    if (coords.length > 1) routes.push({ type: "Feature", geometry: { type: "LineString", coordinates: coords }, properties: { col: DAY_COL[d.n - 1], sel: md === d.n } });
  }
  map.getSource("places").setData({ type: "FeatureCollection", features: feats.sort((a, b) => a.properties.dim - b.properties.dim) });
  map.getSource("routes").setData({ type: "FeatureCollection", features: routes });
  if (fit !== false && fit !== undefined) {
    const pts = feats.filter((f) => !f.properties.dim).map((f) => f.geometry.coordinates);
    if (pts.length) {
      const bb = pts.reduce((b, c) => [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])], [180, 90, -180, -90]);
      map.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding: { top: 80, bottom: 120, left: 40, right: 60 }, maxZoom: 13, duration: 1200 });
    }
  }
}

function openPlace(id, lngLat) {
  const p = A.data.places.find((x) => x.id === id); if (!p) return;
  const here = herePoint(A);
  let dist = "";
  if (here) { const k = hav(here.ll, ll(p)); dist = k < 0.15 ? "You're here" : `${kmTxt(k)} from ${esc(here.label)} · ≈ ${kmTxt(k * ROAD)} by road, ${minsTxt(((k * ROAD) / SPEED) * 60)}`; }
  const html = `<h3>${esc(p.name)}</h3><p>Day ${p.day}${p.kind === "optional" ? " · optional" : ""}${p.done ? " · visited" : ""}</p>${p.note ? `<p>${esc(p.note)}</p>` : ""}${dist ? `<p>${dist}</p>` : ""}
   <div class="btnrow" style="margin-top:6px"><button class="btn sm ${p.done ? "" : "acc"}" id="ppTick">${p.done ? "Bring back" : "Mark visited"}</button><button class="btn sm" id="ppEdit">Edit</button><a class="btn sm" href="${dirUrl(p)}" target="_blank" rel="noopener">Directions</a></div>`;
  popup?.remove();
  popup = new ML.Popup({ offset: 14, maxWidth: "290px" }).setLngLat([p.lng, p.lat]).setHTML(html).addTo(map);
  const pe = popup.getElement();
  $("#ppTick", pe).onclick = (e) => {
    const v = !p.done;
    A.store.update("places", p.id, { done: v, doneAt: v ? Date.now() : null, doneBy: v ? A.me.name : null });
    if (v) { const r = e.target.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, false); }
    toast((v ? "Visited: " : "Back on the list: ") + p.name, () => A.store.update("places", p.id, { done: !v, doneAt: p.doneAt || null, doneBy: p.doneBy || null }));
    popup.remove();
  };
  $("#ppEdit", pe).onclick = () => { popup.remove(); editPlace(p.id); };
}

function addHere(lngLat) {
  popup?.remove();
  const day = A.ui.mapDay || A.ui.day;
  popup = new ML.Popup({ offset: 8 }).setLngLat(lngLat).setHTML(`<h3>Add a place here?</h3><p>${lngLat.lat.toFixed(4)}, ${lngLat.lng.toFixed(4)}</p><button class="btn sm acc" id="ppAdd">Add to Day ${day}</button>`).addTo(map);
  $("#ppAdd", popup.getElement()).onclick = () => { popup.remove(); editPlace(null, { day, lat: +lngLat.lat.toFixed(5), lng: +lngLat.lng.toFixed(5) }); };
}

/* ---------- offline download of the whole Meghalaya map ---------- */
function offState() { try { return JSON.parse(localStorage.getItem(OFF_KEY) || "null"); } catch { return null; } }
function renderOffline(prog) {
  const c = $("#offCard", el); if (!c) return;
  const st = offState();
  const mb = manifest ? (manifest.bytes / 1e6).toFixed(0) : "about 20";
  if (prog != null) { c.className = "offcard"; c.innerHTML = `<b>Saving the Meghalaya map…</b><div class="bar"><u style="width:${(prog * 100).toFixed(1)}%"></u></div><span>${Math.round(prog * 100)}% · keep this screen open</span>`; return; }
  if (st?.done && (!manifest || st.build === manifest.build)) {
    c.className = "offcard min";
    c.innerHTML = `<span><b style="display:inline">Offline map ready.</b> All of Meghalaya works without signal. Long-press the map to add a place.</span> <button class="ibtn" id="offHide" aria-label="Hide" style="display:inline-grid;vertical-align:middle">✕</button>`;
    $("#offHide", c).onclick = () => (c.hidden = true);
    return;
  }
  if (!manifest) { c.className = "offcard"; c.innerHTML = navigator.onLine ? "<b>Loading map…</b>" : "<b>Map not saved yet</b><span>Connect to the internet once and tap Download here.</span>"; return; }
  c.className = "offcard";
  c.innerHTML = `<b>Save the whole Meghalaya map for offline use</b><span>${mb} MB · every road, village and place on our route, no signal needed. Do it on Wi-Fi before the trip.</span><div class="btnrow" style="margin-top:8px"><button class="btn sm acc" id="offGo">Download offline map</button></div>`;
  $("#offGo", c).onclick = downloadAll;
}

async function downloadAll() {
  if (downloading || !manifest) return;
  if (!("caches" in window)) { toast("This browser can't save maps offline."); return; }
  downloading = true;
  try { await navigator.storage?.persist?.(); } catch {}
  const cache = await caches.open(TILE_CACHE);
  const urls = [...manifest.tiles.map((t) => `/map/tiles/${t}.pbf`), ...manifest.assets.map((a) => "/map/" + a.split("/").map(encodeURIComponent).join("/")), "/map/manifest.json"];
  let done = 0, failed = 0, i = 0, last = 0;
  renderOffline(0);
  const worker = async () => {
    while (i < urls.length) {
      const u = urls[i++];
      try {
        const hit = await cache.match(u);
        if (!hit) { const r = await fetch(u); if (r.ok) await cache.put(u, r); else if (r.status !== 404) failed++; }
      } catch { failed++; }
      done++;
      if (Date.now() - last > 120) { last = Date.now(); renderOffline(done / urls.length); }
    }
  };
  await Promise.all(Array.from({ length: 10 }, worker));
  downloading = false;
  if (failed > 20) { renderOffline(); toast(`Map download stopped with ${failed} missing pieces. Tap Download again to resume.`); return; }
  localStorage.setItem(OFF_KEY, JSON.stringify({ done: true, build: manifest.build, at: Date.now() }));
  renderOffline();
  burst(innerWidth / 2, innerHeight / 2, true);
  toast("Offline map saved: all of Meghalaya");
}
