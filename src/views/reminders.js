import { DAYS } from "../data.js";
import { $, esc, fmtDay, fmtTime, dayDate, ics, download, toast, formDialog, toLocalInput, fromLocalInput, burstAt } from "../util.js";

let el, A, showDone = false;

export function mount(app, sec) {
  A = app; el = sec;
  sec.innerHTML = `<header class="phead"><div class="wrap">
    <div><h1>Reminders</h1><p>Payments, early starts and things not to forget. They pop up while the app is open; add them to your phone's calendar for alarms even when it's closed.</p></div>
    <div class="bigstat" id="rmStat"></div></div></header>
   <div class="wrap pad">
    <div class="btnrow" style="margin-top:0">
     <button class="btn pri" id="rmAdd" type="button">New reminder</button>
     <button class="btn" id="rmIcs" type="button">Add all to my calendar</button>
     <button class="btn" id="rmNotify" type="button"></button>
     <button class="chip" id="rmDone" aria-pressed="false" type="button">Show done</button>
    </div>
    <div id="rmList"></div>
    <p class="hint">Times are in your phone's time zone (India time on the trip). The calendar file works with Google Calendar, Apple Calendar and Outlook.</p>
   </div>`;
  $("#rmAdd", sec).onclick = () => edit(null);
  $("#rmIcs", sec).onclick = () => {
    const list = A.data.reminders.filter((r) => !r.done && r.at > Date.now());
    if (!list.length) return toast("No upcoming reminders to export.");
    download("meghalaya-reminders.ics", ics(list));
    toast(`Calendar file with ${list.length} reminders downloaded. Open it to add them.`);
  };
  $("#rmNotify", sec).onclick = async () => {
    if (!("Notification" in window)) return toast("This browser can't show notifications. Use the calendar file instead.");
    const p = await Notification.requestPermission();
    toast(p === "granted" ? "Notifications on while the app is open." : "Notifications are blocked. Use the calendar file instead.");
    renderBtn();
  };
  $("#rmDone", sec).onclick = (e) => { showDone = !showDone; e.currentTarget.setAttribute("aria-pressed", showDone); render(); };
  sec.addEventListener("click", (e) => {
    const t = e.target.closest(".tick");
    if (t) { const id = t.closest(".rem").dataset.id, r = A.data.reminders.find((x) => x.id === id); t.closest(".rem").classList.toggle("done", !r.done); A.store.update("reminders", id, { done: !r.done }); if (!r.done) burstAt(t); toast(r.done ? "Reminder back on" : "Done: " + r.text, () => A.store.update("reminders", id, { done: !!r.done })); return; }
    const c = e.target.closest("[data-cal]"); if (c) { const r = A.data.reminders.find((x) => x.id === c.dataset.cal); download("reminder.ics", ics([r])); return; }
    const ed = e.target.closest("[data-edit]"); if (ed) edit(ed.dataset.edit);
  });
}
export function update(app, what) { if (el && ["reminders", "all", "tick"].includes(what)) render(); }

function renderBtn() {
  const b = $("#rmNotify", el);
  const p = "Notification" in window ? Notification.permission : "unsupported";
  b.textContent = p === "granted" ? "Notifications on" : "Turn on notifications";
  b.disabled = p === "granted" || p === "unsupported";
}

function render() {
  renderBtn();
  const now = Date.now();
  const all = A.data.reminders.slice().sort((a, b) => a.at - b.at);
  const up = all.filter((r) => !r.done && r.at > now);
  const nxt = up[0];
  $("#rmStat", el).innerHTML = nxt ? `${countdown(nxt.at - now)}<small>until: ${esc(nxt.text)}</small>` : `${all.filter((r) => !r.done).length}<small>open reminders</small>`;
  const shown = all.filter((r) => showDone || !r.done);
  const groups = new Map();
  for (const r of shown) {
    const d = new Date(r.at), key = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  $("#rmList", el).innerHTML = [...groups].map(([k, rs]) => {
    const td = DAYS.find((d) => dayDate(d).getTime() === k);
    const label = td ? `Day ${td.n} · ${fmtDay(td)}` : new Date(k).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) + (k < dayDate(DAYS[0]).getTime() ? " · before the trip" : "");
    return `<div class="rgroup"><h2>${esc(label)}</h2>${rs.map((r, i) => {
      const past = r.at <= now, due = past && !r.done && now - r.at < 3 * 3600e3;
      return `<div class="rem${r.done ? " done" : ""}${past ? " past" : ""}${due ? " due" : ""}" data-id="${esc(r.id)}" style="animation-delay:${i * 40}ms"><button class="tick" type="button" aria-pressed="${!!r.done}" aria-label="${r.done ? "Mark not done" : "Mark done"}: ${esc(r.text)}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
       <div><time>${fmtTime(r.at)}${due ? " · now" : ""}</time><span class="strike">${esc(r.text)}</span></div>
       <div class="acts" style="display:flex"><button class="ibtn" data-cal="${esc(r.id)}" aria-label="Add to calendar"><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg></button><button class="ibtn" data-edit="${esc(r.id)}" aria-label="Edit"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button></div></div>`;
    }).join("")}</div>`;
  }).join("") || `<p class="empty">${showDone ? "No reminders yet." : "Everything's done. Tap Show done to see them."}</p>`;
}
function countdown(ms) {
  const m = Math.round(ms / 60000);
  if (m < 60) return m + " min";
  const h = Math.floor(m / 60);
  if (h < 48) return h + " h " + (m % 60) + " m";
  return Math.round(h / 24) + " days";
}

function edit(id) {
  const r = id ? A.data.reminders.find((x) => x.id === id) : null;
  const def = new Date(); def.setMinutes(0, 0, 0); def.setHours(def.getHours() + 1);
  formDialog({
    title: r ? "Edit reminder" : "New reminder",
    fields: [
      { id: "text", label: "Remind us to…", value: r?.text || "", required: true, max: 140, placeholder: "e.g. Book the Dawki kayak" },
      { id: "at", label: "When", type: "datetime", value: toLocalInput(r?.at || def.getTime()), required: true },
      { id: "day", label: "Trip day", hint: "optional", type: "select", value: r?.day ?? "", options: [["", "Not tied to a day"], ...DAYS.map((d) => [d.n, `Day ${d.n} · ${fmtDay(d)}`])] },
    ],
    submit: r ? "Save" : "Add reminder",
    onSubmit: (f) => {
      const at = fromLocalInput(f.at);
      if (!at) return false;
      const d = { text: f.text.trim().slice(0, 140), at, day: f.day ? +f.day : 0 };
      if (r) { A.store.update("reminders", r.id, d); try { const fired = JSON.parse(localStorage.getItem("mgl-fired") || "{}"); delete fired[r.id]; localStorage.setItem("mgl-fired", JSON.stringify(fired)); } catch {} }
      else { A.store.add("reminders", { ...d, done: false }); toast("Reminder added"); }
    },
    onDelete: r ? () => { const { id: _, ...copy } = r; A.store.remove("reminders", r.id); toast("Reminder deleted", () => A.store.set("reminders", r.id, copy)); } : null,
  });
}
