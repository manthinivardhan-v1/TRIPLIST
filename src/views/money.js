import { DAYS, PAYMENTS, TRIP } from "../data.js";
import { $, esc, rupees, fmtDay, fmtDateTime, toast, formDialog, burstAt } from "../util.js";

let el, A;
const CATS = ["Entry fees", "Food", "Activities", "Boating", "Parking / tolls", "Shopping", "Tips", "Other"];

export function mount(app, sec) {
  A = app; el = sec;
  sec.innerHTML = `<header class="phead"><div class="wrap">
    <div><h1>Money</h1><p>Package payments to the agent, plus everything we spend on the way (entry fees, food and activities aren't in the package). Split evenly; see who owes whom.</p></div>
    <div class="bigstat" id="mnStat"></div></div></header>
   <div class="wrap pad mgrid">
    <section>
     <div class="panel" style="margin-bottom:18px">
      <h2>Trip spending</h2>
      <div class="btnrow" style="margin:0 0 6px"><button class="btn pri" id="exAdd" type="button">Add an expense</button></div>
      <div id="exList"></div>
     </div>
    </section>
    <aside>
     <div class="panel"><h2>Split</h2><div id="split"></div></div>
     <div class="panel"><h2>Package · ${rupees(TRIP.cost)}</h2>
      <div class="split" aria-hidden="true"><span style="width:40%;background:#8ff0e3">40%</span><span style="width:50%;background:#ffc94d">50%</span><span style="width:10%;background:#d5e4dc">10%</span></div>
      <div id="pays"></div>
      <p class="hint">Plus ${TRIP.gstPct}% GST if taken (${rupees((TRIP.cost * TRIP.gstPct) / 100)}). Bookings are non-refundable.</p>
     </div>
    </aside>
   </div>`;
  $("#exAdd", sec).onclick = () => edit(null);
  sec.addEventListener("click", (e) => {
    const t = e.target.closest("[data-pay]");
    if (t) { const id = t.dataset.pay, cur = !!A.data.trip?.payments?.[id]; A.store.updateTrip({ ["payments." + id]: cur ? null : { at: Date.now(), by: A.me.name } }); if (!cur) burstAt(t); return; }
    const ed = e.target.closest("[data-edit]"); if (ed) edit(ed.dataset.edit);
    const pp = e.target.closest("#people"); if (pp) people();
  });
}
export function update(app, what) { if (el && ["expenses", "trip", "members", "all"].includes(what)) render(); }

const people = () => formDialog({ title: "How many people share costs?", fields: [{ id: "n", label: "People", type: "number", value: A.data.trip?.people || TRIP.people, required: true }],
  onSubmit: (f) => { const n = Math.max(1, Math.round(+f.n || 1)); A.store.updateTrip({ people: n }); } });

function render() {
  const ex = A.data.expenses.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const total = ex.reduce((s, x) => s + (+x.amount || 0), 0);
  const n = A.data.trip?.people || TRIP.people;
  $("#mnStat", el).innerHTML = `${rupees(total)}<small>spent on the way · ${rupees(total / n)} each</small>`;
  $("#exList", el).innerHTML = ex.length ? ex.map((x, i) => `<div class="exp" data-id="${esc(x.id)}" style="animation-delay:${Math.min(i, 10) * 35}ms"><div><span>${esc(x.title)}</span><small>${esc(x.cat || "Other")}${x.day ? " · Day " + x.day : ""} · paid by ${esc(x.paidBy || "?")}${x.createdAt ? " · " + fmtDateTime(x.createdAt) : ""}</small></div><b>${rupees(x.amount)}</b><button class="ibtn" data-edit="${esc(x.id)}" aria-label="Edit ${esc(x.title)}"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button></div>`).join("")
    : `<p class="empty">No expenses yet. Add the first entry ticket or chai stop.</p>`;

  // split: who paid what, then the fewest transfers to settle up
  const paid = {};
  ex.forEach((x) => { const k = (x.paidBy || "?").trim(); paid[k] = (paid[k] || 0) + (+x.amount || 0); });
  A.data.members.forEach((m) => { if (m.name && paid[m.name] == null) paid[m.name] = 0; });
  const names = Object.keys(paid);
  const share = total / n;
  const max = Math.max(1, ...Object.values(paid));
  const bal = names.map((k) => [k, paid[k] - share]);
  const deb = bal.filter((b) => b[1] < -0.5).map((b) => [b[0], -b[1]]).sort((a, b) => b[1] - a[1]);
  const cre = bal.filter((b) => b[1] > 0.5).sort((a, b) => b[1] - a[1]);
  const moves = [];
  let i = 0, j = 0;
  while (i < deb.length && j < cre.length) {
    const m = Math.min(deb[i][1], cre[j][1]);
    moves.push(`${esc(deb[i][0])} pays ${esc(cre[j][0])} <b>${rupees(m)}</b>`);
    deb[i][1] -= m; cre[j][1] -= m;
    if (deb[i][1] < 0.5) i++;
    if (cre[j][1] < 0.5) j++;
  }
  const unnamed = n - names.length;
  $("#split", el).innerHTML = `<p style="margin:0 0 8px">Split between <button class="btn sm" id="people">${n} people</button> · ${rupees(share)} each</p>
    ${names.length ? names.map((k) => `<div class="who"><span>${esc(k)}</span><i style="width:${(100 * paid[k]) / max}%"></i><b>${rupees(paid[k])}</b></div>`).join("") : ""}
    ${moves.length ? `<div class="sub">To settle up</div><ul class="settle">${moves.map((m) => `<li>${m}</li>`).join("")}</ul>` : total ? `<p class="hint">All square.</p>` : ""}
    ${unnamed > 0 && total ? `<p class="hint">${unnamed} of the ${n} people haven't paid for anything yet; each still owes ${rupees(share)}.</p>` : ""}`;

  const pays = A.data.trip?.payments || {};
  const paidAmt = PAYMENTS.filter((p) => pays[p.id]).reduce((s, p) => s + p.amount, 0);
  $("#pays", el).innerHTML = PAYMENTS.map((p) => `<div class="pay${pays[p.id] ? " done" : ""}"><button class="tick" style="${pays[p.id] ? "background:var(--acc);border-color:var(--acc)" : ""}" data-pay="${p.id}" type="button" aria-pressed="${!!pays[p.id]}" aria-label="Mark paid: ${esc(p.label)}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" style="${pays[p.id] ? "stroke-dashoffset:0" : ""}"/></svg></button><div><span>${esc(p.label)}</span>${pays[p.id] ? `<small style="display:block;color:var(--mute);font-size:13px">Paid · ${esc(pays[p.id].by || "")} · ${fmtDateTime(pays[p.id].at)}</small>` : ""}</div><b>${rupees(p.amount)}</b></div>`).join("") +
    `<p style="margin:10px 0 0"><b>${rupees(paidAmt)}</b> paid · <b>${rupees(TRIP.cost - paidAmt)}</b> left · ${rupees(TRIP.cost / n)} per person</p>`;
}

function edit(id) {
  const x = id ? A.data.expenses.find((e) => e.id === id) : null;
  const names = [...new Set([A.me.name, ...A.data.members.map((m) => m.name).filter(Boolean), ...A.data.expenses.map((e) => e.paidBy).filter(Boolean)])];
  formDialog({
    title: x ? "Edit expense" : "Add an expense",
    fields: [
      { id: "title", label: "What for", value: x?.title || "", required: true, max: 80, placeholder: "e.g. Nohkalikai entry tickets" },
      { id: "amount", label: "Amount (₹)", type: "number", value: x?.amount ?? "", required: true },
      { id: "paidBy", label: "Paid by", type: "select", value: x?.paidBy || A.me.name, options: names.map((n) => [n, n]).concat([["__other", "Someone else…"]]) },
      { id: "other", label: "Their name", hint: "if someone else", value: "", max: 40 },
      { id: "cat", label: "Category", type: "select", value: x?.cat || "Entry fees", options: CATS.map((c) => [c, c]) },
      { id: "day", label: "Day", type: "select", value: x?.day ?? (A.todayN || ""), options: [["", "Not tied to a day"], ...DAYS.map((d) => [d.n, `Day ${d.n} · ${fmtDay(d)}`])] },
    ],
    submit: x ? "Save" : "Add",
    onSubmit: (f) => {
      const amount = Math.round(+f.amount * 100) / 100;
      if (!(amount > 0)) return false;
      const paidBy = f.paidBy === "__other" ? f.other.trim() || "Someone" : f.paidBy;
      const d = { title: f.title.trim().slice(0, 80), amount, paidBy, cat: f.cat, day: f.day ? +f.day : 0 };
      if (x) A.store.update("expenses", x.id, d);
      else { A.store.add("expenses", d); toast(`Added ${rupees(amount)} · ${d.title}`); }
    },
    onDelete: x ? () => { const { id: _, ...copy } = x; A.store.remove("expenses", x.id); toast("Expense deleted", () => A.store.set("expenses", x.id, copy)); } : null,
  });
}
