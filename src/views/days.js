import { DAYS, STAYS } from "../data.js";
import { $, $$, esc, fmtDay, fmtTime, fmtDateTime, dayDate, todayLocal, hav, ROAD, SPEED, kmTxt, minsTxt, hasLL, ll, parseLL, dirUrl, sunTimes, burstAt, burst, flip, toast, formDialog } from "../util.js";
import { heroSVG } from "../hero.js";

const KINDS = [["sight", "Sightseeing"], ["activity", "Activity"], ["stay", "Check in / stay"], ["drive", "On the road"], ["optional", "Optional"]];
let el, A, holdUntil = 0, holdT;

export const placesOf = (app, n) => app.data.places.filter((p) => +p.day === n).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt ?? 0) - (b.createdAt ?? 0));
const findPlace = (id) => A.data.places.find((p) => p.id === id);
const counted = (p) => p.kind !== "optional"; // optional stops don't block a day from being "complete"

export function herePoint(app) {
  if (app.ui.here === "gps" && app.gps) return { ll: app.gps, label: "your GPS position", gps: true };
  if (app.ui.here && !["gps", "auto"].includes(app.ui.here)) { const p = app.data.places.find((x) => x.id === app.ui.here); if (p && hasLL(p)) return { ll: ll(p), label: p.name }; }
  const done = app.data.places.filter((p) => p.done && hasLL(p)).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  if (done[0]) return { ll: ll(done[0]), label: done[0].name };
  const f = placesOf(app, app.ui.day).find(hasLL);
  return f ? { ll: ll(f), label: f.name } : null;
}

export function mount(app, sec) {
  A = app; el = sec;
  sec.innerHTML = `
  <header class="hero">${heroSVG(true)}
   <div class="over"><div class="wrap row">
    <div><h1>Meghalaya travel diary</h1><p id="hSub"></p></div>
    <div class="ring" aria-live="polite"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="5"/><circle id="ringArc" cx="20" cy="20" r="16" fill="none" stroke="var(--acc)" stroke-width="5" stroke-linecap="round" stroke-dasharray="100.5" stroke-dashoffset="100.5" style="transition:stroke-dashoffset 1s"/></svg><div><b id="ringNum">0 / 0</b><span>places visited</span></div></div>
   </div></div>
  </header>
  <nav class="tabs" aria-label="Days"><div class="wrap" id="dTabs" role="tablist"></div></nav>
  <div class="wrap pad daygrid">
   <section aria-live="polite">
    <div class="dayhead" id="dHead"></div>
    <div class="here">
     <label for="hereSel">I'm at</label>
     <select id="hereSel"></select>
     <button class="btn" id="gpsBtn" type="button">Use GPS</button>
     <p class="gpsmsg" id="gpsMsg"></p>
    </div>
    <div class="left" id="dLeft"></div>
    <ul class="list" id="dTodo"></ul>
    <div id="dDone"></div>
    <div class="btnrow">
     <button class="btn pri" id="addPlace" type="button">Add a place to this day</button>
     <button class="btn" id="mapDay" type="button">See this day on the map</button>
    </div>
    <p class="hint">Tap the circle or swipe a card right to tick it off. Swipe a visited card left to bring it back. Tap a card's pencil to edit, move or delete it.</p>
   </section>
   <aside>
    <div class="panel">
     <h2 id="dDiaryT">Day diary</h2>
     <ul class="entries" id="dEntries"></ul>
     <label for="dDraft" class="sub" style="display:block;margin-top:0">Add to today's story</label>
     <textarea id="dDraft" placeholder="The mist rolled in just as we reached the falls…"></textarea>
     <div class="btnrow" style="margin-top:8px"><button class="btn acc" id="dSave" type="button">Add diary entry</button></div>
    </div>
    <div class="panel"><h2>Reminders this day</h2><ul class="rem-mini" id="dRem"></ul><div class="btnrow"><a class="btn sm" href="#remind">All reminders</a></div></div>
    <div class="panel"><h2>Where we sleep</h2><ul class="stays" id="dStays"></ul></div>
   </aside>
  </div>`;

  const route = $("#route", sec), len = route.getTotalLength();
  route.style.strokeDasharray = len; route.style.strokeDashoffset = len;
  A._route = { route, len };

  sec.addEventListener("click", onClick);
  $("#dTabs", sec).addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    setDay(Math.min(8, Math.max(1, A.ui.day + (e.key === "ArrowRight" ? 1 : -1))));
    $("#tab" + A.ui.day, sec)?.focus();
  });
  $("#hereSel", sec).onchange = (e) => { A.ui.here = e.target.value; A.saveUI(); renderList(); };
  $("#gpsBtn", sec).onclick = () => { A.ui.here = "gps"; A.saveUI(); $("#gpsMsg", sec).textContent = "Finding you…"; A.startGPS(true); };
  $("#addPlace", sec).onclick = () => editPlace(null);
  $("#mapDay", sec).onclick = () => { A.ui.mapDay = A.ui.day; A.saveUI(); A.go("map"); };
  $("#dSave", sec).onclick = saveEntry;
  $("#dDraft", sec).addEventListener("input", (e) => { A.ui.draft = { ...(A.ui.draft || {}), [A.ui.day]: e.target.value }; A.saveUI(); });
  swipe(sec);
}

export function show() { setTimeout(() => $("#tab" + A.ui.day, el)?.scrollIntoView({ inline: "center", block: "nearest" }), 60); }

export function update(app, what) {
  if (!el) return;
  if (what === "gps") { renderHere(); renderList(); return; }
  if (what === "places" && Date.now() < holdUntil) { clearTimeout(holdT); holdT = setTimeout(() => update(app, "places"), holdUntil - Date.now() + 10); return; }
  renderHero(); renderTabs(); renderHead(); renderHere(); renderList(); renderSide();
}

function setDay(n, anim = true) {
  A.ui.day = n; if (A.ui.here !== "gps" && A.ui.here !== "auto") A.ui.here = "auto"; A.saveUI();
  renderHero(); renderTabs(); renderHead(anim); renderHere(); renderList(); renderSide(true);
  $("#tab" + n, el)?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
}

/* ---------- hero ---------- */
function renderHero() {
  const all = A.data.places.filter(counted), n = all.filter((p) => p.done).length;
  $("#ringNum", el).textContent = n + " / " + all.length;
  $("#ringArc", el).style.strokeDashoffset = 100.5 * (1 - (all.length ? n / all.length : 0));
  let frac = 0;
  DAYS.forEach((d) => { const st = placesOf(A, d.n).filter(counted); frac += st.length ? st.filter((p) => p.done).length / st.length : 0; });
  const { route, len } = A._route;
  route.style.strokeDashoffset = len * (1 - frac / DAYS.length);
  $("#pins", el).innerHTML = DAYS.map((d, i) => {
    const p = route.getPointAtLength((len * i) / (DAYS.length - 1));
    const st = placesOf(A, d.n).filter(counted), full = st.length && st.every((s) => s.done);
    return `<g class="pin${full ? " on" : ""}${d.n === A.ui.day ? " now" : ""}" data-day="${d.n}"><circle class="halo" cx="${p.x}" cy="${p.y}" r="10" fill="var(--sun)" opacity="0"/><circle class="dot" cx="${p.x}" cy="${p.y}" r="${d.n === A.ui.day ? 10 : 8}" fill="#fff" stroke="#0a3328" stroke-width="3"/><text x="${p.x}" y="${p.y - 17}" text-anchor="middle" fill="#fff" font-size="16" font-weight="700" font-family="Figtree,sans-serif">${d.n}</text></g>`;
  }).join("");
  const left = Math.round((dayDate(DAYS[0]) - todayLocal()) / 864e5);
  $("#hSub", el).textContent = "26 Dec – 2 Jan · 7 nights, 8 days" + (left > 0 ? ` · ${left} day${left > 1 ? "s" : ""} to go` : A.todayN ? ` · Day ${A.todayN} today` : "") + (A.me ? ` · Hi ${A.me.name}` : "");
}

function renderTabs() {
  $("#dTabs", el).innerHTML = DAYS.map((d) => {
    const st = placesOf(A, d.n).filter(counted), k = st.filter((s) => s.done).length;
    return `<button class="tab${d.n === A.todayN ? " today" : ""}" role="tab" id="tab${d.n}" aria-selected="${d.n === A.ui.day}" data-day="${d.n}"><b>Day ${d.n}</b><small>${fmtDay(d)}</small><i><u style="width:${st.length ? (100 * k) / st.length : 0}%"></u></i></button>`;
  }).join("");
}

function renderHead(anim) {
  const d = DAYS[A.ui.day - 1], st = placesOf(A, d.n);
  const stay = STAYS.find((s) => s.k === d.stay);
  const base = st.find(hasLL);
  const sun = sunTimes(d.date[0], d.date[1], d.date[2], base ? base.lat : d.base[0], base ? base.lng : d.base[1]);
  const hd = $("#dHead", el);
  hd.innerHTML = `<div class="kick">Day ${d.n} · ${fmtDay(d)}${d.n === A.todayN ? " · today" : ""}</div><h2>${esc(d.title)}</h2>
   <div class="facts">${d.km ? `<span>${d.km} km</span>` : ""}${d.hrs ? `<span>${esc(d.hrs)}</span>` : ""}<span>${st.length} places</span>
   <span class="sunf">Sunrise ${fmtTime(sun.rise)} · sunset ${fmtTime(sun.set)}</span>${stay ? `<span>Night: ${esc(stay.where)}</span>` : "<span>Fly / train home</span>"}</div>
   <p class="desc">${esc(d.desc)}</p>`;
  if (anim) { hd.classList.remove("rise"); void hd.offsetWidth; hd.classList.add("rise"); }
}

function renderHere() {
  const sel = $("#hereSel", el);
  if (document.activeElement !== sel) {
    const opts = [`<option value="auto">Last place we ticked</option>`, `<option value="gps">My GPS position${A.gps ? "" : " (tap Use GPS)"}</option>`];
    DAYS.forEach((d) => opts.push(`<optgroup label="Day ${d.n} · ${esc(d.title)}">` + placesOf(A, d.n).filter(hasLL).map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("") + "</optgroup>"));
    sel.innerHTML = opts.join("");
    sel.value = A.ui.here || "auto";
    if (sel.value !== (A.ui.here || "auto")) sel.value = "auto";
  }
  const m = $("#gpsMsg", el);
  if (A.ui.here === "gps") {
    if (A.gps) {
      const near = A.data.places.filter(hasLL).map((p) => [hav(A.gps, ll(p)), p]).sort((a, b) => a[0] - b[0])[0];
      m.textContent = `Live GPS (±${Math.round(A.gpsAcc || 0)} m).` + (near ? ` Closest itinerary place: ${near[1].name}, ${kmTxt(near[0])}.` : "");
    } else m.textContent = A.gpsErr ? A.gpsErr + " Pick where you are from the list instead." : "Waiting for GPS…";
  } else m.textContent = "Distances are measured from here. Tick a place and this follows you automatically.";
}

/* ---------- the checklist of places ---------- */
function card(p, i, isNext, here) {
  let dist = "";
  if (hasLL(p) && here) {
    const k = hav(here.ll, ll(p));
    dist = k < 0.15 ? `<span class="d">You're here</span>` : `<span class="d">${kmTxt(k)} away</span><span>≈ ${kmTxt(k * ROAD)} by road · ${minsTxt(((k * ROAD) / SPEED) * 60)}</span>`;
  } else if (!hasLL(p)) dist = "<span>On the road</span>";
  const opt = p.kind === "optional";
  return `<li class="item${p.done ? " done" : ""}${opt ? " opt" : ""}" data-id="${esc(p.id)}" style="animation-delay:${Math.min(i, 10) * 40}ms"><div class="under">${p.done ? "Bring back" : "Visited"}</div>
  <div class="card"><button class="tick" type="button" aria-label="${p.done ? "Mark not visited" : "Mark visited"}: ${esc(p.name)}" aria-pressed="${!!p.done}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
   <div><h3 class="strike">${esc(p.name)}</h3>${isNext ? '<span class="badge next">Next up</span>' : ""}${opt ? '<span class="badge opt">Optional</span>' : ""}${!p.preset ? '<span class="badge mine">Added</span>' : ""}</div>
   <div class="acts"><a class="ibtn go" href="${dirUrl(p)}" target="_blank" rel="noopener" aria-label="Directions to ${esc(p.name)}"><svg viewBox="0 0 24 24"><path d="M3 11l18-8-8 18-2-8z"/></svg></a><button class="ibtn" type="button" data-edit="${esc(p.id)}" aria-label="Edit ${esc(p.name)}"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button></div>
   <div class="meta">${p.done ? `<span class="d">Visited ${p.doneAt ? fmtDateTime(p.doneAt) : ""}${p.doneBy ? " · ticked by " + esc(p.doneBy) : ""}</span>` : dist}</div>
   ${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}
  </div></li>`;
}

function renderList() {
  const after = flip(el, ".item");
  const st = placesOf(A, A.ui.day);
  const todo = st.filter((p) => !p.done), done = st.filter((p) => p.done).sort((a, b) => (a.doneAt || 0) - (b.doneAt || 0));
  const here = herePoint(A);
  const nextIdx = todo.findIndex((p) => p.kind !== "optional");
  $("#dTodo", el).innerHTML = todo.map((p, i) => card(p, i, i === nextIdx, here)).join("");
  let route = 0, prev = here ? here.ll : null;
  todo.filter(counted).forEach((p) => { if (hasLL(p)) { if (prev) route += hav(prev, ll(p)); prev = ll(p); } });
  const need = todo.filter(counted).length, total = st.filter(counted).length;
  $("#dLeft", el).innerHTML = !A.loaded.has("places") ? "<span>Loading places…</span>" : need ? `<b>${need} of ${total} left</b><span>${here ? "From " + esc(here.label) + ": " : ""}≈ ${kmTxt(route * ROAD)} by road to finish the day</span>` : "";
  const doneList = done.length ? `<div class="sub">Visited (${done.length})</div><ul class="list">${done.map((p, i) => card(p, i, false, here)).join("")}</ul>` : "";
  $("#dDone", el).innerHTML = (!need && total ? `<div class="alldone"><svg width="46" height="46" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="var(--acc)"/><path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg><div><h3>Day ${A.ui.day} complete</h3><p>Every place visited. Write it in the diary before you forget.</p></div></div>` : "") + doneList;
  if (!st.length && A.loaded.has("places")) $("#dTodo", el).innerHTML = `<li class="empty">No places on this day yet. Add one below.</li>`;
  after();
}

function setDone(id, v, fromEl) {
  const p = findPlace(id); if (!p) return;
  const prev = { done: !!p.done, doneAt: p.doneAt || null, doneBy: p.doneBy || null };
  holdUntil = Date.now() + (v ? 450 : 220);
  A.store.update("places", id, { done: v, doneAt: v ? Date.now() : null, doneBy: v ? A.me.name : null });
  if (v && A.ui.here !== "gps") A.ui.here = "auto";
  if (v && fromEl) burstAt(fromEl);
  const st = placesOf(A, +p.day).filter(counted);
  if (v && st.every((x) => x.id === id || x.done)) setTimeout(() => burst(innerWidth / 2, innerHeight / 2.4, true), 380);
  toast((v ? "Visited: " : "Back on the list: ") + p.name, () => { holdUntil = Date.now() + 220; A.store.update("places", id, prev); });
}

function onClick(e) {
  const t = e.target.closest(".tick");
  if (t) { const li = t.closest(".item"), v = !li.classList.contains("done"); li.classList.toggle("done", v); t.classList.add("pop"); setDone(li.dataset.id, v, t); return; }
  const tb = e.target.closest(".tab,.pin");
  if (tb) { setDay(+tb.dataset.day); return; }
  const ed = e.target.closest("[data-edit]");
  if (ed) { editPlace(ed.dataset.edit); return; }
  const de = e.target.closest("[data-entry]");
  if (de) { editEntry(de.dataset.entry); return; }
}

/* ---------- swipe to tick ---------- */
function swipe(root) {
  let sw = null;
  root.addEventListener("pointerdown", (e) => { const c = e.target.closest(".card"); if (!c || e.target.closest("a,button")) return; sw = { c, x: e.clientX, y: e.clientY, dx: 0, on: false, id: e.pointerId }; });
  root.addEventListener("pointermove", (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (Math.abs(dx) < 10) return; sw.on = true; sw.c.classList.add("drag"); sw.c.setPointerCapture?.(e.pointerId); }
    const li = sw.c.closest(".item"), done = li.classList.contains("done");
    sw.dx = done ? Math.min(0, dx) : Math.max(0, dx);
    li.classList.toggle("undo", done);
    sw.c.style.transform = `translateX(${sw.dx}px)`;
    li.querySelector(".under").style.opacity = Math.min(1, Math.abs(sw.dx) / 90);
  });
  const end = () => {
    if (!sw) return;
    const { c, dx, on } = sw; sw = null;
    if (!on) return;
    c.classList.remove("drag");
    const li = c.closest(".item");
    if (Math.abs(dx) > Math.min(110, c.offsetWidth * 0.33)) {
      const v = dx > 0;
      c.style.transform = `translateX(${v ? "110%" : "-110%"})`;
      li.classList.toggle("done", v);
      setDone(li.dataset.id, v, c.querySelector(".tick"));
    } else { c.style.transform = ""; li.querySelector(".under").style.opacity = 0; }
  };
  root.addEventListener("pointerup", end); root.addEventListener("pointercancel", end);
}

/* ---------- create / edit / move / delete a place ---------- */
export function editPlace(id, preset = {}) {
  const p = id ? findPlace(id) : null;
  const dayN = p ? +p.day : preset.day || A.ui.day;
  const v = p || preset;
  const dlg = formDialog({
    title: p ? "Edit place" : "Add a place",
    fields: [
      { id: "name", label: "Name", value: v.name || "", required: true, max: 80, placeholder: "e.g. Double-decker root bridge" },
      { id: "day", label: "Day", type: "select", value: dayN, options: DAYS.map((d) => [d.n, `Day ${d.n} · ${fmtDay(d)} · ${d.title}`]) },
      { id: "kind", label: "Type", type: "select", value: v.kind || "sight", options: KINDS },
      { id: "note", label: "Note", hint: "optional", type: "textarea", rows: 2, value: v.note || "", placeholder: "Café the driver recommended" },
      { id: "loc", label: "Location", hint: "Google Maps link or “lat, lng”; or long-press the map", value: hasLL(v) ? `${v.lat}, ${v.lng}` : "", placeholder: "25.2702, 91.7323" },
      { id: "q", label: "Name for Google Maps directions", hint: "optional", value: v.q || "", placeholder: "Searches this when you tap Directions" },
    ],
    extra: p ? `<div class="btnrow" style="margin:0"><button type="button" class="btn sm" id="mvUp">Move earlier</button><button type="button" class="btn sm" id="mvDn">Move later</button>${A.gps ? '<button type="button" class="btn sm" id="useGps">Use my GPS position</button>' : ""}</div>` : A.gps ? `<div class="btnrow" style="margin:0"><button type="button" class="btn sm" id="useGps">Use my GPS position</button></div>` : "",
    submit: p ? "Save" : "Add to diary",
    onDelete: p ? () => {
      const { id: _, ...copy } = p;
      A.store.remove("places", p.id);
      toast("Deleted " + p.name, () => A.store.set("places", p.id, copy));
    } : null,
    onSubmit: (f) => {
      const loc = f.loc.trim(), pt = parseLL(loc);
      if (loc && !pt) { $("#f-loc").setCustomValidity("Couldn't read a location from that. Try “25.27, 91.73”."); $("#f-loc").reportValidity(); return false; }
      const data = { name: f.name.trim().slice(0, 80), day: +f.day, kind: f.kind, note: f.note.trim().slice(0, 400), lat: pt ? pt[0] : null, lng: pt ? pt[1] : null, q: f.q.trim().slice(0, 120) };
      if (p) { A.store.update("places", p.id, data); toast("Saved " + data.name); }
      else {
        const max = Math.max(0, ...A.data.places.map((x) => x.order ?? 0));
        const nid = A.store.add("places", { ...data, order: max + 1, done: false, doneAt: null, doneBy: null, preset: false });
        if (A.view === "days") setDay(data.day, false);
        toast(`Added ${data.name} to Day ${data.day}`);
        setTimeout(() => { const li = $(`.item[data-id="${nid}"]`); if (li) { li.scrollIntoView({ block: "center", behavior: "smooth" }); burstAt(li.querySelector(".tick")); } }, 350);
      }
    },
  });
  $("#f-loc", dlg).addEventListener("input", (e) => e.target.setCustomValidity(""));
  const g = $("#useGps", dlg); if (g) g.onclick = () => { $("#f-loc", dlg).value = `${A.gps[0].toFixed(5)}, ${A.gps[1].toFixed(5)}`; };
  const mv = (dir) => {
    const list = placesOf(A, +p.day), i = list.findIndex((x) => x.id === p.id), j = i + dir;
    if (j < 0 || j >= list.length) return;
    // normalise orders for the day, then swap
    const base = Math.min(...list.map((x) => x.order ?? 0));
    list.forEach((x, k) => { if ((x.order ?? 0) !== base + k) A.store.update("places", x.id, { order: base + k }); x.order = base + k; });
    A.store.update("places", list[i].id, { order: base + j });
    A.store.update("places", list[j].id, { order: base + i });
    dlg.close();
    toast(`Moved ${p.name} ${dir < 0 ? "earlier" : "later"}`);
  };
  if (p) { $("#mvUp", dlg).onclick = () => mv(-1); $("#mvDn", dlg).onclick = () => mv(1); }
}

/* ---------- side: diary, reminders, stays ---------- */
function renderSide(dayChanged) {
  const n = A.ui.day;
  $("#dDiaryT", el).textContent = `Day ${n} diary`;
  const entries = A.data.diary.filter((x) => +x.day === n).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  $("#dEntries", el).innerHTML = entries.length ? entries.map((x) => `<li data-id="${esc(x.id)}"><p>${esc(x.text)}</p><small>${esc(x.createdBy || "")} · ${x.createdAt ? fmtDateTime(x.createdAt) : ""}<button class="ibtn" type="button" data-entry="${esc(x.id)}">Edit</button></small></li>`).join("") : `<li style="border:0;padding:0;color:var(--mute)">Nothing written yet for Day ${n}.</li>`;
  const ta = $("#dDraft", el);
  if (dayChanged || document.activeElement !== ta) ta.value = A.ui.draft?.[n] || "";
  const d = DAYS[n - 1], start = dayDate(d).getTime(), endT = start + 864e5;
  const rems = A.data.reminders.filter((r) => +r.day === n || (r.at >= start && r.at < endT)).sort((a, b) => a.at - b.at);
  $("#dRem", el).innerHTML = rems.length ? rems.map((r) => `<li style="${r.done ? "opacity:.55;text-decoration:line-through" : ""}"><time>${fmtTime(r.at)}</time><span>${esc(r.text)}</span></li>`).join("") : `<li style="color:var(--mute)">No reminders for this day.</li>`;
  $("#dStays", el).innerHTML = STAYS.map((s) => `<li class="${s.days.includes(n) ? "cur" : ""}"><b>${esc(s.where)}</b><span>${esc(s.hotel)}<br><small>${s.nights}${s.note ? " · " + esc(s.note) : ""}</small></span></li>`).join("");
}

function saveEntry() {
  const ta = $("#dDraft", el), text = ta.value.trim();
  if (!text) { ta.focus(); return; }
  A.store.add("diary", { day: A.ui.day, text: text.slice(0, 4000) });
  ta.value = ""; A.ui.draft = { ...(A.ui.draft || {}), [A.ui.day]: "" }; A.saveUI();
  toast("Added to the Day " + A.ui.day + " diary");
  burstAt($("#dSave", el));
}
function editEntry(id) {
  const x = A.data.diary.find((d) => d.id === id); if (!x) return;
  formDialog({
    title: "Edit diary entry",
    fields: [{ id: "text", label: "Entry", type: "textarea", rows: 6, value: x.text, required: true }, { id: "day", label: "Day", type: "select", value: x.day, options: DAYS.map((d) => [d.n, `Day ${d.n} · ${fmtDay(d)}`]) }],
    onSubmit: (f) => { A.store.update("diary", id, { text: f.text.trim().slice(0, 4000), day: +f.day }); },
    onDelete: () => { const { id: _, ...copy } = x; A.store.remove("diary", id); toast("Entry deleted", () => A.store.set("diary", id, copy)); },
  });
}
