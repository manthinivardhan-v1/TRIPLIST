import { RULES, STAYS, TRIP, INCLUDED, EXCLUDED } from "../data.js";
import { $, $$, esc, burstAt, toast } from "../util.js";

let el, A;
const READ_KEY = "mgl-rules-read";
const getRead = () => { try { return JSON.parse(localStorage.getItem(READ_KEY) || "{}"); } catch { return {}; } };

export function mount(app, sec) {
  A = app; el = sec;
  sec.innerHTML = `<header class="phead"><div class="wrap">
    <div><h1>Rules for a December trip</h1><p>Ten things to remember in Meghalaya, each with what it means for our itinerary. Tick each one once you've read it.</p><div class="bar" style="max-width:420px"><u id="rlBar" style="width:0"></u></div></div>
    <div class="bigstat" id="rlStat"></div></div></header>
   <div class="wrap pad"><ol class="rules" id="rules"></ol></div>
   <section class="band pad"><div class="wrap">
    <h2>Trip at a glance</h2>
    <div class="grid">
     <div class="box"><h3>Where we sleep</h3><ul>${STAYS.map((s) => `<li><b>${esc(s.where)}</b>, ${esc(s.nights)}: ${esc(s.hotel)}${s.note ? ` (${esc(s.note)})` : ""}</li>`).join("")}</ul></div>
     <div class="box"><h3>Included</h3><ul>${INCLUDED.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
     <div class="box"><h3>Not included</h3><ul>${EXCLUDED.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p style="margin:10px 0 0">The car is point to point, not at disposal. 7 adults, 3 rooms + 1 extra bed. ${esc(TRIP.vehicle)}.</p></div>
     <div class="box"><h3>Travel agent</h3><p style="margin:0 0 6px">${esc(TRIP.agent.name)}, ${esc(TRIP.agent.address)}</p>
      <p style="margin:0 0 6px">${TRIP.agent.phones.map((p) => `<a href="tel:+91${p}">${p}</a>`).join(" · ")}</p>
      <p style="margin:0 0 6px">${esc(TRIP.agent.email)}</p><p style="margin:0"><a href="${TRIP.agent.web}" target="_blank" rel="noopener">${TRIP.agent.web.replace("https://www.", "")}</a></p>
      <p style="margin:10px 0 0">They may reorder days to suit hotel availability, keeping nights per town the same.</p></div>
     <div class="box"><h3>Emergency</h3><ul><li>All emergencies: <a href="tel:112">112</a></li><li>Ambulance: <a href="tel:108">108</a></li><li>Police: <a href="tel:100">100</a></li></ul><p style="margin:10px 0 0">Save the driver's number before Day 1. Signal is weak around Wari Chora and the border villages.</p></div>
     <div class="box"><h3>Signed in as</h3><p style="margin:0 0 10px">${esc(A.me?.name || "")} · ${A.store.mode === "firebase" ? "trip " + esc(A.me?.tripId || "") + ", shared with the group" : "local mode, this device only"}</p><button class="btn sm" id="leave" type="button" style="color:var(--ink)">Switch name or trip</button></div>
    </div>
    <p class="foot">Map data © OpenStreetMap contributors, via Protomaps. Distances are straight-line estimates with a hill-road factor; use Directions for real routes.</p>
   </div></section>`;
  sec.addEventListener("change", (e) => {
    const c = e.target.closest("input[data-r]"); if (!c) return;
    const r = getRead(); r[c.dataset.r] = c.checked; localStorage.setItem(READ_KEY, JSON.stringify(r));
    if (c.checked) burstAt(c);
    render();
    if (Object.values(getRead()).filter(Boolean).length === RULES.length && c.checked) toast("All 10 rules read. Have a great trip!");
  });
  $("#leave", sec).onclick = () => { A.store.leave(); location.reload(); };
  render(true);
}
export function update() {}

function render(first) {
  const r = getRead(), n = RULES.filter((_, i) => r[i]).length;
  $("#rlStat", el).innerHTML = `${n} / ${RULES.length}<small>rules read</small>`;
  $("#rlBar", el).style.width = (100 * n) / RULES.length + "%";
  if (first) {
    $("#rules", el).innerHTML = RULES.map((x, i) => `<li class="rule${r[i] ? " read" : ""}" style="animation-delay:${i * 45}ms"><h3>${esc(x.t)}</h3><p>${esc(x.b)}</p><div><div class="ours"><b>On our trip:</b> ${esc(x.ours)}</div><label><input type="checkbox" data-r="${i}" ${r[i] ? "checked" : ""}> Read it</label></div></li>`).join("");
  } else $$(".rule", el).forEach((li, i) => li.classList.toggle("read", !!r[i]));
}
