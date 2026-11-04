// Grid-cell geo search. The city is cut into 2.5 km cells (like geohash or H3 cells). To find riders
// within 2 km, search the restaurant's cell and its 8 neighbours, then filter by real distance.
// props: { mode: "all" | "one" | "nine" }. Article animation.

const W = 400;
const H = 280;
const CELL = 50;       // px per cell
const KM_PER_PX = 2.5 / CELL;
const RADIUS_KM = 2;
const NS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);

function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(7);
const RIDERS = Array.from({ length: 140 }, () => ({ x: 6 + rand() * (W - 12), y: 6 + rand() * (H - 12) }));
let mode = "nine";
let here = { x: 148, y: 102 }; // near a cell corner, so "only my cell" misses riders

function el(tag, attrs, parent) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent.appendChild(n);
  return n;
}
const cellOf = (p) => [Math.floor(p.x / CELL), Math.floor(p.y / CELL)];

function render() {
  for (const b of document.querySelectorAll(".mode")) b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
  const svg = $("map");
  svg.replaceChildren();
  const [cx, cy] = cellOf(here);
  const inSearch = (c) => (mode === "all" ? true : mode === "one" ? c[0] === cx && c[1] === cy : Math.abs(c[0] - cx) <= 1 && Math.abs(c[1] - cy) <= 1);
  for (let gx = 0; gx < W / CELL; gx++)
    for (let gy = 0; gy < Math.ceil(H / CELL); gy++) {
      const searched = mode !== "all" && inSearch([gx, gy]);
      el("rect", { x: gx * CELL, y: gy * CELL, width: CELL, height: CELL, fill: searched ? (gx === cx && gy === cy ? "#FFC93C" : "#FFE7A3") : "none", stroke: "#1B1F3B", "stroke-opacity": 0.25 }, svg);
    }
  el("circle", { cx: here.x, cy: here.y, r: RADIUS_KM / KM_PER_PX, fill: "#4EA8FF", "fill-opacity": 0.12, stroke: "#4EA8FF", "stroke-width": 2, "stroke-dasharray": "5 4" }, svg);
  let checked = 0;
  let found = 0;
  let missed = 0;
  for (const r of RIDERS) {
    const d = Math.hypot(r.x - here.x, r.y - here.y) * KM_PER_PX;
    const looked = inSearch(cellOf(r));
    const near = d <= RADIUS_KM;
    if (looked) checked++;
    if (looked && near) found++;
    if (!looked && near) missed++;
    el("circle", { cx: r.x, cy: r.y, r: near ? 4.5 : 3.2, fill: near ? (looked ? "#6EE7B7" : "#FF5C7A") : looked ? "#1B1F3B" : "#b8b3ad", stroke: "#1B1F3B", "stroke-width": near ? 1.5 : 0 }, svg);
  }
  el("text", { x: here.x, y: here.y + 6, "text-anchor": "middle", "font-size": 18 }, svg).textContent = "🍛";
  $("cell").textContent = `cell (${cx}, ${cy}) · cells are 2.5 km`;
  $("total").textContent = RIDERS.length;
  $("checked").textContent = checked;
  $("found").textContent = found;
  $("missed").textContent = missed;
  $("note").textContent =
    mode === "all"
      ? `Correct, but it computes ${RIDERS.length} distances per query. With 160,000 riders and thousands of orders per minute, that's far too slow.`
      : mode === "one"
        ? missed
          ? `Fast, but wrong: ${missed} nearby rider${missed > 1 ? "s are" : " is"} just across the cell border (red). Near an edge, your cell alone isn't enough.`
          : "Fast, and correct this time only because no rider is just across the border. Move the restaurant near a cell edge."
        : `Search 9 cells, then filter by real distance: ${checked} distances instead of ${RIDERS.length}, and nothing missed. That's the standard pattern (geohash, H3, S2).`;
}

for (const b of document.querySelectorAll(".mode")) b.addEventListener("click", () => ((mode = b.dataset.mode), render()));
$("map").addEventListener("click", (e) => {
  const box = $("map").getBoundingClientRect();
  here = { x: ((e.clientX - box.left) / box.width) * W, y: ((e.clientY - box.top) / box.height) * H };
  render();
});

DTA.onProps((p) => {
  mode = p && ["all", "one", "nine"].includes(p.mode) ? p.mode : "nine";
  render();
});
