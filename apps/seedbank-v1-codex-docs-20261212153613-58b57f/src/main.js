import "@c2n/components/theme.css";
import "@c2n/components/button";
import "@c2n/components/select";
import "@c2n/components/text-field";
import "./style.css";
import {
  createElement,
  Sprout,
  HardDrive,
  Plus,
  Search,
  Carrot,
  Leaf,
  Flower2,
  SlidersHorizontal,
  PackageOpen,
  Layers,
  TriangleAlert,
} from "lucide";
import { categories, seed, status, update } from "./stock.js";
const $ = (s) => document.querySelector(s);
function icon(shape, slot) {
  const svg = createElement(shape);
  svg.setAttribute("aria-hidden", "true");
  if (slot) svg.slot = slot;
  return svg.outerHTML;
}
const key = "seedbank-v1";
let rows = JSON.parse(localStorage.getItem(key)) ?? seed();
const select = (id, label, options) =>
  `<c2-select id="${id}" aria-label="${label}" value="${options[0]}">${options.map((x) => `<c2-list-item value="${x}">${x}</c2-list-item>`).join("")}</c2-select>`;
const button = (id, label, cls = "") =>
  `<c2-button id="${id}" class="${cls}" type="button">${label}</c2-button>`;
$("#app").innerHTML = `
<header><div class="wrap"><strong>${icon(Sprout)}Seedbank</strong><small>${icon(HardDrive)} Saved on this device</small></div></header>
<div class="wrap">
<section class="hero"><h1>Seed inventory</h1>
<div class="stats" aria-live="polite">${[Layers, PackageOpen, TriangleAlert].map((s, i) => `<div>${icon(s)}<b></b>${["Varieties", "Total packets", "Need restocking"][i]}</div>`).join("")}</div></section>
<div class="bar"><c2-text-field id="search" aria-label="Search varieties" placeholder="Search varieties…" clearable>${icon(Search, "prefix-icon")}</c2-text-field>
${select("category", "Filter category", ["All categories", ...categories])}
${select("stock", "Filter stock", ["All statuses", "Stocked", "Low", "Empty"])}
${button("add", icon(Plus) + " Add variety", "green")}</div>
<div class="panel"><div class="line heading"><span>Variety</span><span>Category</span><span>Packets</span><span>Status</span><span>Action</span></div>
<div id="list"></div><div id="empty" hidden>No varieties match your filters. ${button("reset", "Clear filters")}</div></div></div>
<dialog aria-labelledby="title"><h2 id="title"></h2>
<div id="details"><label>Variety name<c2-text-field aria-label="Variety name" id="name"></c2-text-field></label>
<label>Category${select("kind", "Category", categories)}</label></div>
<div id="actions">${button("receive", "Receive")}${button("withdraw", "Withdraw")}</div>
<label>Packets<c2-text-field aria-label="Packets" id="quantity" placeholder="Enter packet count"></c2-text-field></label>
<p role="alert"></p><footer>${button("cancel", "Cancel")}${button("save", "Save", "green")}</footer></dialog>`;
const search = $("#search"),
  category = $("#category"),
  stock = $("#stock"),
  dialog = $("dialog");
function clear() {
  search.value = "";
  category.value = ["All categories"];
  stock.value = ["All statuses"];
  render();
}
function render() {
  const result = rows
    .filter(
      (r) =>
        r.name.toLowerCase().includes(search.value.trim().toLowerCase()) &&
        (!categories.includes(category.value[0]) ||
          category.value[0] === r.category) &&
        (!stock.value[0] ||
          stock.value[0] === "All statuses" ||
          stock.value[0] === status(r.count)),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  const totals = [
    result.length,
    result.reduce((n, r) => n + r.count, 0),
    result.filter((r) => r.count <= 5).length,
  ];
  document
    .querySelectorAll(".stats b")
    .forEach((el, i) => (el.textContent = totals[i]));
  document.querySelector(".stats b").nextSibling.textContent =
    result.length === 1 ? "Variety" : "Varieties";
  $("#empty").hidden = !!result.length;
  $("#list").replaceChildren(
    ...result.map((r) => {
      const el = document.createElement("div");
      el.className = "line row";
      const i = categories.indexOf(r.category),
        state = status(r.count);
      el.innerHTML = `<strong><i class="c${i}">${icon([Carrot, Leaf, Flower2][i])}</i><span></span></strong><span>${r.category}</span><b>${r.count}</b><span><em class="${state}">${state}</em></span><c2-button type="button">${icon(SlidersHorizontal)} Adjust</c2-button>`;
      el.querySelector("strong span").textContent = r.name;
      const btn = el.querySelector("c2-button");
      btn.setAttribute("aria-label", "Adjust " + r.name);
      btn.onclick = () => openEditor(r);
      return el;
    }),
  );
}
search.oninput = category.onchange = stock.onchange = render;
$("#reset").onclick = () => {
  clear();
  search.focus();
};
$("#add").onclick = () => openEditor(null);
$("#cancel").onclick = () => dialog.close();
function openEditor(row) {
  const name = $("#name"),
    kind = $("#kind"),
    qty = $("#quantity"),
    error = $("[role=alert]");
  let sign = 1;
  function choose(s) {
    sign = s;
    for (const [id, n] of [
      ["receive", 1],
      ["withdraw", -1],
    ]) {
      $("#" + id).classList.toggle("green", n === s);
      $("#" + id).setAttribute("aria-pressed", String(n === s));
    }
  }
  choose(1);
  $("#receive").onclick = () => choose(1);
  $("#withdraw").onclick = () => choose(-1);
  $("#title").textContent = row
    ? row.name + " · " + row.count + " packets"
    : "Add variety";
  $("#details").hidden = !!row;
  $("#actions").hidden = !row;
  name.value = qty.value = error.textContent = "";
  kind.value = [categories[0]];
  $("#save").onclick = () => {
    try {
      const next = update(
        rows,
        row,
        name.value,
        kind.value[0],
        qty.value,
        sign,
      );
      localStorage.setItem(key, JSON.stringify(next));
      rows = next;
      dialog.close();
      if (!row) clear();
      else {
        render();
        search.focus();
      }
    } catch (e) {
      error.textContent = e.message;
    }
  };
  dialog.showModal();
  if (!row) name.focus();
}
render();
