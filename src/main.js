import "./styles.css";
import { createStore, FIREBASE } from "./store.js";
import { DAYS } from "./data.js";
import { $, $$, esc, dayDate, todayLocal, initToast, toast } from "./util.js";
import { heroSVG } from "./hero.js";
import * as Days from "./views/days.js";
import * as MapV from "./views/map.js";
import * as Check from "./views/checklist.js";
import * as Remind from "./views/reminders.js";
import * as Money from "./views/money.js";
import * as Guide from "./views/guide.js";

const VIEWS = { days: Days, map: MapV, check: Check, remind: Remind, money: Money, guide: Guide };
const UI_KEY = "mgl-ui";

const todayN = (DAYS.find((d) => dayDate(d).getTime() === todayLocal().getTime()) || {}).n || 0;
let ui = {};
try { ui = JSON.parse(localStorage.getItem(UI_KEY) || "{}"); } catch {}
if (!ui.day) ui.day = todayN || (todayLocal() < dayDate(DAYS[0]) ? 1 : 8);
if (todayN) ui.day = todayN; // on a trip day, always open on today

export const app = {
  store: null,
  me: null,
  todayN,
  data: { places: [], checklist: [], reminders: [], diary: [], expenses: [], members: [], trip: {} },
  loaded: new Set(),
  ui,
  gps: null, gpsAcc: null, gpsErr: null,
  view: null,
  saveUI() { try { localStorage.setItem(UI_KEY, JSON.stringify(this.ui)); } catch {} },
  refresh(what) { const v = VIEWS[this.view]; v && v.update && v.update(app, what); },
  go(v) { location.hash = v; },
};

initToast();

function route() {
  const v = (location.hash.replace("#", "").split("-")[0]) || "days";
  const name = VIEWS[v] ? v : "days";
  $$(".nav a").forEach((a) => { if (a.dataset.v === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  const main = $("#view");
  if (app.view === name) return;
  if (app.view && VIEWS[app.view].leave) VIEWS[app.view].leave(app);
  app.view = name;
  // map keeps its own persistent container
  $$(":scope > section", main).forEach((s) => (s.hidden = true));
  let sec = $(`#v-${name}`, main);
  if (!sec) { sec = document.createElement("section"); sec.id = "v-" + name; main.appendChild(sec); VIEWS[name].mount(app, sec); }
  sec.hidden = false;
  sec.classList.remove("view-in"); void sec.offsetWidth; sec.classList.add("view-in");
  VIEWS[name].show && VIEWS[name].show(app, sec);
  app.refresh("all");
  if (name !== "map") scrollTo({ top: 0 });
}

/* ---------- live GPS (works on https, e.g. Vercel) ---------- */
let watchId = null;
export function startGPS(force) {
  if (!navigator.geolocation || (watchId !== null && !force)) return;
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = navigator.geolocation.watchPosition(
    (p) => { const first = !app.gps; app.gps = [p.coords.latitude, p.coords.longitude]; app.gpsAcc = p.coords.accuracy; app.gpsErr = null; if (first && app.ui.here !== "manual") { app.ui.here = "gps"; } app.refresh("gps"); },
    (e) => { app.gpsErr = e.code === 1 ? "Location permission is off for this site." : "Couldn't get a GPS fix yet."; app.refresh("gps"); },
    { enableHighAccuracy: true, maximumAge: 30000, timeout: 20000 });
}
app.startGPS = startGPS;

/* ---------- reminder notifications while the app is open ---------- */
function checkReminders() {
  const now = Date.now();
  let fired;
  try { fired = JSON.parse(localStorage.getItem("mgl-fired") || "{}"); } catch { fired = {}; }
  for (const r of app.data.reminders) {
    if (r.done || !r.at || r.at > now || now - r.at > 6 * 3600e3 || fired[r.id]) continue;
    fired[r.id] = 1;
    toast("Reminder: " + r.text);
    if ("Notification" in window && Notification.permission === "granted") {
      navigator.serviceWorker?.ready.then((reg) => reg.showNotification("Meghalaya trip", { body: r.text, icon: "/icon-192.png", tag: r.id })).catch(() => new Notification("Meghalaya trip", { body: r.text }));
    }
  }
  try { localStorage.setItem("mgl-fired", JSON.stringify(fired)); } catch {}
  if (app.view === "remind") app.refresh("tick");
}

/* ---------- status pill ---------- */
let stT;
function status(s) {
  const el = $("#status");
  const msg = !s.online ? "Offline · changes saved, will sync" : s.pending ? "Syncing…" : "";
  el.textContent = msg || (s.local ? "" : "All changes saved");
  el.classList.toggle("off", !s.online);
  el.classList.toggle("show", !!msg || el.dataset.was === "1");
  el.dataset.was = msg ? "1" : "0";
  clearTimeout(stT);
  if (!msg) stT = setTimeout(() => el.classList.remove("show"), 1600);
}

/* ---------- join / create screen ---------- */
function joinScreen(store) {
  return new Promise((resolve) => {
    const app$ = $("#app");
    app$.hidden = true;
    const w = document.createElement("div");
    w.className = "join";
    const def = import.meta.env.VITE_DEFAULT_TRIP || "meghalaya-dec-2026";
    let mode = "join";
    w.innerHTML = `<div class="hero">${heroSVG(false)}<div class="over"><div class="wrap"><h1>Meghalaya travel diary</h1><p>26 Dec – 2 Jan · 7 nights, 8 days</p></div></div></div>
     <form id="joinForm" autocomplete="on">
      ${FIREBASE ? `<div class="seg" role="group" aria-label="Join or create"><button type="button" data-m="join" aria-pressed="true">Join our trip</button><button type="button" data-m="create" aria-pressed="false">Create the trip</button></div>` : `<p class="hint" style="margin:0">Running in local mode: everything stays on this device. Add Firebase keys to share with the group.</p>`}
      <label>Your name<input class="inp" id="jName" required maxlength="40" autocomplete="nickname" placeholder="So the group sees who ticked what"></label>
      ${FIREBASE ? `<label>Trip code<input class="inp" id="jTrip" required maxlength="60" value="${esc(def)}"></label>
      <label>Passcode <small id="jHint">Ask whoever created the trip</small><input class="inp" id="jCode" required minlength="4" maxlength="64" type="password" autocomplete="current-password"></label>` : ""}
      <p class="err" id="jErr" role="alert"></p>
      <button class="btn pri" type="submit" id="jGo">${FIREBASE ? "Join trip" : "Start the diary"}</button>
     </form>`;
    document.body.appendChild(w);
    $("#boot").classList.add("out");
    $$(".seg button", w).forEach((b) => (b.onclick = () => {
      mode = b.dataset.m;
      $$(".seg button", w).forEach((x) => x.setAttribute("aria-pressed", x === b));
      $("#jGo").textContent = mode === "create" ? "Create trip with full itinerary" : "Join trip";
      $("#jHint").textContent = mode === "create" ? "Pick one (6+ characters) and share it with the group" : "Ask whoever created the trip";
    }));
    $("#joinForm").onsubmit = async (e) => {
      e.preventDefault();
      const name = $("#jName").value.trim();
      const err = $("#jErr");
      err.textContent = "";
      $("#jGo").disabled = true;
      $("#jGo").textContent = mode === "create" ? "Creating and loading the itinerary…" : "Joining…";
      try {
        if (!navigator.onLine && FIREBASE) throw new Error("offline");
        await store.join({ name, tripId: FIREBASE ? $("#jTrip").value : "local", code: FIREBASE ? $("#jCode").value : "", create: mode === "create" });
        w.remove();
        resolve();
      } catch (ex) {
        console.warn(ex);
        err.textContent = ex.message === "offline" ? "You need internet once to join. After that everything works offline."
          : mode === "create" ? "Couldn't create it. That trip code may already exist: try joining instead, or pick another code."
          : "Wrong trip code or passcode.";
        $("#jGo").disabled = false;
        $("#jGo").textContent = mode === "create" ? "Create trip with full itinerary" : "Join trip";
      }
    };
  });
}

/* ---------- boot ---------- */
(async () => {
  const store = await createStore();
  app.store = store;
  if (!store.session()) await joinScreen(store);
  app.me = store.session();
  $("#boot").classList.add("out");
  setTimeout(() => $("#boot")?.remove(), 500);
  $("#app").hidden = false;

  for (const c of ["places", "checklist", "reminders", "diary", "expenses", "members"]) {
    store.sub(c, (rows, meta) => {
      if (rows === null) {
        if (c === "places" && meta?.error?.code === "permission-denied") { toast("You're not a member of this trip any more. Join again."); store.leave(); setTimeout(() => location.reload(), 2000); }
        return;
      }
      app.data[c] = rows;
      app.loaded.add(c);
      app.refresh(c);
      if (c === "reminders") checkReminders();
    });
  }
  store.subTrip((t) => { app.data.trip = t || {}; app.refresh("trip"); });
  store.onStatus(status);

  addEventListener("hashchange", route);
  route();
  setInterval(checkReminders, 30000);
  if (navigator.permissions?.query) navigator.permissions.query({ name: "geolocation" }).then((p) => { if (p.state === "granted") startGPS(); }).catch(() => {});
})();
