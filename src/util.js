export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const dayDate = (d) => new Date(d.date[0], d.date[1] - 1, d.date[2]);
export const fmtDay = (d) => { const x = dayDate(d); return `${WD[x.getDay()]} ${x.getDate()} ${MO[x.getMonth()]}`; };
export const IST = "Asia/Kolkata";
export const fmtTime = (ms) => new Date(ms).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: IST });
export const fmtDateTime = (ms) => new Date(ms).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: IST });
export const rupees = (n) => "\u20b9" + Math.round(n || 0).toLocaleString("en-IN");
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const todayLocal = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return t; };

/* ---------- geo ---------- */
export function hav(a, b) {
  const R = 6371, r = (x) => (x * Math.PI) / 180;
  const dl = r(b[0] - a[0]), dg = r(b[1] - a[1]);
  const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dg / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const ROAD = 1.4, SPEED = 30; // hill roads: ~1.4x straight line, ~30 km/h
export const kmTxt = (k) => (k < 1 ? Math.round(k * 1000) + " m" : k < 10 ? k.toFixed(1) + " km" : Math.round(k) + " km");
export const minsTxt = (m) => (m < 60 ? Math.max(1, Math.round(m)) + " min" : Math.floor(m / 60) + " h " + String(Math.round(m % 60)).padStart(2, "0") + " min");
export const hasLL = (p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng);
export const ll = (p) => [p.lat, p.lng];
export function parseLL(raw) {
  if (!raw) return null;
  const m = raw.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || raw.match(/[?&](?:q|query|destination|ll)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i) || raw.match(/(-?\d{1,2}\.\d+)\s*[, ]\s*(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  const a = +m[1], b = +m[2];
  return Math.abs(a) <= 90 && Math.abs(b) <= 180 ? [a, b] : null;
}
export const dirUrl = (p) => "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(p.q ? p.q + ", India" : hasLL(p) ? `${p.lat},${p.lng}` : p.name + ", Meghalaya");

/* ---------- sunrise / sunset (sunrise equation, ~1 min accuracy) ---------- */
export function sunTimes(y, m, d, lat, lng) {
  const rad = Math.PI / 180;
  const jd = Date.UTC(y, m - 1, d, 12) / 864e5 + 2440587.5;
  const n = Math.round(jd - 2451545 + 0.0008);
  const Js = n - lng / 360;
  const M = (357.5291 + 0.98560028 * Js) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + C + 180 + 102.9372) % 360;
  const Jt = 2451545 + Js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
  const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.4397 * rad));
  const w = Math.acos((Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec))) / rad;
  const toMs = (j) => (j - 2440587.5) * 864e5;
  return { rise: toMs(Jt - w / 360), set: toMs(Jt + w / 360) };
}

/* ---------- calendar (.ics) ---------- */
const icsDate = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
export function ics(events) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Meghalaya Trip//EN", "CALSCALE:GREGORIAN"];
  for (const e of events) {
    lines.push("BEGIN:VEVENT", `UID:${e.id}@meghalaya-trip`, `DTSTAMP:${icsDate(Date.now())}`, `DTSTART:${icsDate(e.at)}`, "DURATION:PT15M",
      `SUMMARY:${icsText(e.text)}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(e.text)}`, "TRIGGER:-PT0M", "END:VALARM", "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
export function download(name, text, type = "text/calendar") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ---------- motion ---------- */
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
export function burst(x, y, big = false) {
  if (reduce.matches) return;
  const cols = ["#0fb9a6", "#ffc94d", "#ffffff", "#8ff0e3", "#2f7558"];
  for (let i = 0; i < (big ? 46 : 16); i++) {
    const b = document.createElement("span");
    b.className = "bit";
    const a = Math.random() * Math.PI * 2, r = (big ? 140 : 60) + Math.random() * (big ? 170 : 70);
    b.style.cssText = `left:${x}px;top:${y}px;background:${cols[i % 5]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r - (big ? 60 : 20)}px;--r:${Math.random() * 720}deg`;
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 950);
  }
}
export const burstAt = (el, big) => { const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, big); };

// FLIP: call before re-render, run returned fn after
export function flip(container, sel = "[data-id]") {
  const prev = {};
  $$(sel, container).forEach((el) => (prev[el.dataset.id] = el.getBoundingClientRect().top));
  return () => {
    if (reduce.matches) return;
    $$(sel, container).forEach((el) => {
      const t = prev[el.dataset.id];
      if (t == null) return;
      el.style.animation = "none";
      const dy = t - el.getBoundingClientRect().top;
      if (Math.abs(dy) < 2) return;
      el.style.transition = "none";
      el.style.transform = `translateY(${dy}px)`;
      requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = "transform .55s cubic-bezier(.2,.8,.2,1)"; el.style.transform = ""; }));
    });
  };
}

/* ---------- toast ---------- */
let toastT, undoFn;
export function toast(msg, undo) {
  const t = $("#toast");
  $("#toastMsg").textContent = msg;
  undoFn = undo || null;
  $("#toastBtn").hidden = !undo;
  t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 4500);
}
export function initToast() {
  $("#toastBtn").onclick = () => { const f = undoFn; undoFn = null; $("#toast").classList.remove("show"); f && f(); };
}

/* ---------- form dialog (used by every create / edit) ---------- */
// fields: [{id,label,type:'text'|'textarea'|'select'|'number'|'datetime'|'hint',value,options:[[v,label]],required,placeholder,hint}]
export function formDialog({ title, fields, submit = "Save", onSubmit, onDelete, deleteLabel = "Delete", extra = "" }) {
  const dlg = $("#dlg");
  const f = (x) => {
    if (x.type === "hint") return `<p class="fhint">${x.html}</p>`;
    const common = `id="f-${x.id}" name="${x.id}" ${x.required ? "required" : ""} ${x.placeholder ? `placeholder="${esc(x.placeholder)}"` : ""}`;
    let input;
    if (x.type === "textarea") input = `<textarea ${common} rows="${x.rows || 4}">${esc(x.value)}</textarea>`;
    else if (x.type === "select") input = `<select ${common}>${x.options.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(x.value ?? "") ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    else input = `<input ${common} type="${x.type === "datetime" ? "datetime-local" : x.type || "text"}" value="${esc(x.value ?? "")}" ${x.type === "number" ? 'inputmode="decimal" step="any" min="0"' : ""} ${x.max ? `maxlength="${x.max}"` : ""}>`;
    return `<label>${esc(x.label)}${x.hint ? ` <small>${esc(x.hint)}</small>` : ""}${input}</label>`;
  };
  dlg.innerHTML = `<form method="dialog" id="dlgForm"><h2>${esc(title)}</h2>${fields.map(f).join("")}${extra}
    <div class="dlgbtns">${onDelete ? `<button type="button" class="btn danger" id="dlgDel">${esc(deleteLabel)}</button>` : ""}<span style="flex:1"></span><button type="button" class="btn" id="dlgCancel">Cancel</button><button class="btn pri" type="submit">${esc(submit)}</button></div></form>`;
  const close = () => (dlg.close ? dlg.close() : dlg.removeAttribute("open"));
  $("#dlgCancel").onclick = close;
  if (onDelete) $("#dlgDel").onclick = () => { close(); onDelete(); };
  $("#dlgForm").onsubmit = (e) => {
    e.preventDefault();
    const v = {};
    for (const x of fields) if (x.id) v[x.id] = $("#f-" + x.id).value;
    if (onSubmit(v, close) !== false) close();
  };
  dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
  setTimeout(() => $("#dlgForm input, #dlgForm textarea, #dlgForm select")?.focus(), 60);
  return dlg;
}

// datetime-local value <-> epoch (device local time)
export const toLocalInput = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
export const fromLocalInput = (s) => { const t = new Date(s).getTime(); return Number.isFinite(t) ? t : null; };
