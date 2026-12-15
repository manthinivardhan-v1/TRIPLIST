import { CHECK_CATS } from "../data.js";
import { $, esc, burstAt, burst, flip, toast, formDialog } from "../util.js";

let el, A, filter = "all", holdUntil = 0, holdT;

export function mount(app, sec) {
  A = app; el = sec;
  sec.innerHTML = `<header class="phead"><div class="wrap">
    <div><h1>Checklist book</h1><p>Prep, packing and trip to-dos for all 7 of us. Tick as you go; everyone sees it.</p><div class="bar" style="max-width:420px"><u id="ckBar" style="width:0"></u></div></div>
    <div class="bigstat" id="ckStat">0 / 0<small>items done</small></div></div></header>
   <div class="wrap pad">
    <div class="filters" id="ckFilters" role="group" aria-label="Show"></div>
    <div class="cats" id="ckCats"></div>
    <div class="btnrow"><button class="btn pri" id="ckAdd" type="button">Add an item</button><button class="btn" id="ckCat" type="button">Add a new list</button><button class="btn" id="ckReset" type="button">Untick everything</button><button class="btn" id="ckRestore" type="button">Restore preset items</button></div>
    <p class="hint">Tap an item's text to edit or delete it.</p>
   </div>`;
  sec.addEventListener("click", onClick);
  $("#ckAdd", sec).onclick = () => editItem(null);
  $("#ckCat", sec).onclick = () => formDialog({ title: "New list", fields: [{ id: "cat", label: "List name", required: true, max: 50, placeholder: "e.g. New Year's Eve" }, { id: "text", label: "First item", required: true, max: 120 }],
    onSubmit: (f) => { A.store.add("checklist", { cat: f.cat.trim(), text: f.text.trim(), note: "", done: false, order: nextOrder() }); toast("List added"); } });
  $("#ckReset", sec).onclick = () => {
    const done = A.data.checklist.filter((c) => c.done);
    if (!done.length) return toast("Nothing is ticked yet.");
    done.forEach((c) => A.store.update("checklist", c.id, { done: false, doneBy: null }));
    toast(`Unticked ${done.length} items`, () => done.forEach((c) => A.store.update("checklist", c.id, { done: true, doneBy: c.doneBy || null })));
  };
  $("#ckRestore", sec).onclick = () => { A.store.reseed("checklist"); toast("Preset items restored (your own items are kept)"); };
}
export function update(app, what) {
  if (!el || !["checklist", "all"].includes(what)) return;
  if (Date.now() < holdUntil) { clearTimeout(holdT); holdT = setTimeout(() => update(app, what), holdUntil - Date.now() + 10); return; }
  render();
}
const nextOrder = () => Math.max(0, ...A.data.checklist.map((c) => c.order ?? 0)) + 1;
const cats = () => { const s = new Set(CHECK_CATS); A.data.checklist.forEach((c) => s.add(c.cat || "Other")); return [...s]; };

function render() {
  const all = A.data.checklist, done = all.filter((c) => c.done).length;
  $("#ckStat", el).innerHTML = `${done} / ${all.length}<small>items done</small>`;
  $("#ckBar", el).style.width = (all.length ? (100 * done) / all.length : 0) + "%";
  $("#ckFilters", el).innerHTML = [["all", "Everything"], ["todo", "Still to do"], ["done", "Done"]].map(([v, l]) => `<button class="chip" data-f="${v}" aria-pressed="${filter === v}">${l}</button>`).join("");
  const after = flip(el, ".ck");
  $("#ckCats", el).innerHTML = cats().map((cat, ci) => {
    const items = all.filter((c) => (c.cat || "Other") === cat).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    if (!items.length) return "";
    const k = items.filter((c) => c.done).length;
    const shown = items.filter((c) => filter === "all" || (filter === "done" ? c.done : !c.done));
    return `<section class="cat${k === items.length ? " full" : ""}" style="animation-delay:${ci * 50}ms"><header><h2>${esc(cat)}</h2><span class="cnt">${k}/${items.length}</span></header><div class="mbar"><u style="width:${(100 * k) / items.length}%"></u></div>
      ${shown.map((c) => `<div class="ck${c.done ? " done" : ""}" data-id="${esc(c.id)}"><button class="tick" type="button" aria-pressed="${!!c.done}" aria-label="${c.done ? "Untick" : "Tick"}: ${esc(c.text)}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
       <button class="ibtn" style="justify-items:start;text-align:left;color:inherit;font-size:16px;padding:6px 0" data-edit="${esc(c.id)}"><span><span class="t strike">${esc(c.text)}</span>${c.note || (c.done && c.doneBy) ? `<span class="n">${esc(c.note || "")}${c.done && c.doneBy ? (c.note ? " · " : "") + "done by " + esc(c.doneBy) : ""}</span>` : ""}</span></button><span></span></div>`).join("") || `<p class="hint" style="margin:6px 0">${filter === "done" ? "Nothing done here yet." : "All done here."}</p>`}
      <div class="addline"><button class="btn sm" data-addcat="${esc(cat)}">+ Add to ${esc(cat.length > 22 ? "this list" : cat)}</button></div></section>`;
  }).join("") || `<p class="empty">The checklist is empty. Add an item or restore the preset.</p>`;
  after();
}

function onClick(e) {
  const f = e.target.closest("[data-f]"); if (f) { filter = f.dataset.f; render(); return; }
  const t = e.target.closest(".tick");
  if (t) {
    const row = t.closest(".ck"), id = row.dataset.id, c = A.data.checklist.find((x) => x.id === id), v = !c.done;
    row.classList.toggle("done", v); t.classList.add("pop");
    holdUntil = Date.now() + 420;
    A.store.update("checklist", id, { done: v, doneBy: v ? A.me.name : null });
    if (v) { burstAt(t); const items = A.data.checklist.filter((x) => x.cat === c.cat); if (items.every((x) => x.id === id || x.done)) setTimeout(() => burst(innerWidth / 2, innerHeight / 2.4, true), 350); }
    return;
  }
  const ed = e.target.closest("[data-edit]"); if (ed) { editItem(ed.dataset.edit); return; }
  const ac = e.target.closest("[data-addcat]"); if (ac) editItem(null, ac.dataset.addcat);
}

function editItem(id, cat) {
  const c = id ? A.data.checklist.find((x) => x.id === id) : null;
  const opts = cats().map((x) => [x, x]);
  formDialog({
    title: c ? "Edit item" : "Add an item",
    fields: [
      { id: "text", label: "Item", value: c?.text || "", required: true, max: 120, placeholder: "e.g. Extra power bank" },
      { id: "cat", label: "List", type: "select", value: c?.cat || cat || CHECK_CATS[0], options: opts },
      { id: "note", label: "Note", hint: "optional", value: c?.note || "", max: 160 },
    ],
    submit: c ? "Save" : "Add",
    onSubmit: (f) => {
      const d = { text: f.text.trim().slice(0, 120), cat: f.cat, note: f.note.trim().slice(0, 160) };
      if (c) A.store.update("checklist", c.id, d);
      else { A.store.add("checklist", { ...d, done: false, doneBy: null, order: nextOrder() }); toast("Added " + d.text); }
    },
    onDelete: c ? () => { const { id: _, ...copy } = c; A.store.remove("checklist", c.id); toast("Deleted " + c.text, () => A.store.set("checklist", c.id, copy)); } : null,
  });
}
