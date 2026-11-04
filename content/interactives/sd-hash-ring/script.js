// Modulo hashing vs consistent hashing with virtual nodes.
// 1,000 keys are assigned to nodes; adding or removing a node shows how many keys move.
// props: { scheme: "mod" | "ring", vnodes, goal: true }
// Session outcomes: correct, modulo-reshuffle, unbalanced.

const COLORS = ["#4EA8FF", "#FF6B35", "#6EE7B7", "#B794F4", "#FFC93C", "#FF5C7A", "#1B1F3B", "#2EC4B6"];
const KEYS = Array.from({ length: 1000 }, (_, i) => `user:${i}`);
const SHOWN = 90; // dots drawn on the ring
const NS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);

function fnv(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // final avalanche so neighbouring names spread out
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return h >>> 0;
}
const MAX = 2 ** 32;

let P = {};
let scheme = "mod";
let vnodes = 1;
let nodes = ["n1", "n2", "n3", "n4"];
let owners = [];
let movedPct = null;

function ringPoints() {
  const pts = [];
  for (const n of nodes) for (let v = 0; v < vnodes; v++) pts.push({ pos: fnv(`${n}#${v}`), node: n });
  return pts.sort((a, b) => a.pos - b.pos);
}
function assign() {
  if (scheme === "mod") return KEYS.map((k) => nodes[fnv(k) % nodes.length]);
  const pts = ringPoints();
  return KEYS.map((k) => {
    const h = fnv(k);
    let lo = 0;
    let hi = pts.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid].pos < h) lo = mid + 1;
      else hi = mid;
    }
    return pts[lo === pts.length ? 0 : lo].node;
  });
}
const colorOf = (n) => COLORS[(Number(n.slice(1)) - 1) % COLORS.length];

function el(tag, attrs, parent) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent.appendChild(n);
  return n;
}
const xy = (pos, r) => {
  const a = (pos / MAX) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
};

function counts() {
  const c = Object.fromEntries(nodes.map((n) => [n, 0]));
  owners.forEach((n) => c[n]++);
  return c;
}

function render() {
  for (const b of document.querySelectorAll(".scheme")) b.setAttribute("aria-pressed", String(b.dataset.scheme === scheme));
  $("vnodes-wrap").hidden = scheme !== "ring";
  $("vnodes-out").textContent = String(vnodes);
  $("nodes-chip").textContent = `${nodes.length} nodes`;
  const svg = $("ring");
  svg.replaceChildren();
  el("circle", { cx: 0, cy: 0, r: 100, fill: "none", stroke: "#1B1F3B", "stroke-width": 3 }, svg);
  if (scheme === "ring") {
    for (const p of ringPoints().slice(0, 400)) {
      const [x1, y1] = xy(p.pos, 92);
      const [x2, y2] = xy(p.pos, 112);
      el("line", { x1, y1, x2, y2, stroke: colorOf(p.node), "stroke-width": vnodes > 40 ? 1.5 : 4 }, svg);
    }
  } else {
    el("text", { x: 0, y: 4, "text-anchor": "middle", "font-size": 11, "font-family": "monospace", "font-weight": 700, fill: "#1B1F3B" }, svg).textContent = `owner = hash % ${nodes.length}`;
  }
  KEYS.slice(0, SHOWN).forEach((k, i) => {
    const [x, y] = xy(fnv(k), 76);
    el("circle", { cx: x, cy: y, r: 4.2, fill: colorOf(owners[i]), stroke: "#1B1F3B", "stroke-width": 1.2 }, svg);
  });
  const c = counts();
  const most = Math.max(...Object.values(c));
  $("loads").replaceChildren(
    ...nodes.map((n) => {
      const row = document.createElement("div");
      row.className = "load";
      row.innerHTML = `<span>${n}</span><span class="bar"><i style="width:${(c[n] / Math.max(most, 1)) * 100}%;background:${colorOf(n)}"></i></span><span>${c[n]}</span>`;
      return row;
    }),
  );
  $("moved").textContent = movedPct === null ? "–" : `${movedPct.toFixed(1)}%`;
  $("note").textContent = note(c);
  $("remove").disabled = nodes.length <= 2;
  $("add").disabled = nodes.length >= 8;
}

function ratio(c) {
  const v = Object.values(c);
  return Math.max(...v) / Math.max(1, Math.min(...v));
}
function note(c) {
  if (movedPct === null) return scheme === "mod" ? "Each key goes to node hash(key) % N. Simple and even, until N changes. Add a node." : "Nodes and keys are hashed onto the same circle. A key belongs to the next node clockwise.";
  if (scheme === "mod") return `Changing N changed almost every key's owner: ${movedPct.toFixed(0)}% of the cache just became misses at once.`;
  if (ratio(c) > 1.4) return `Only ${movedPct.toFixed(0)}% moved, but with few points per node the arcs are uneven, so one node owns far more keys. Add virtual nodes.`;
  return `Only about 1/N of keys moved, the share the new node should take, and virtual nodes keep the load even.`;
}

function change(fn) {
  const before = owners;
  fn();
  owners = assign();
  movedPct = (100 * owners.filter((o, i) => o !== before[i]).length) / KEYS.length;
  render();
}
function nextName() {
  for (let i = 1; i <= 8; i++) if (!nodes.includes(`n${i}`)) return `n${i}`;
  return null;
}
function reset() {
  nodes = ["n1", "n2", "n3", "n4"];
  owners = assign();
  movedPct = null;
  $("verdict").textContent = "";
  render();
}
function judge() {
  const c = counts();
  let outcome = "correct";
  if (movedPct > 30) outcome = "modulo-reshuffle";
  else if (ratio(c) > 1.4) outcome = "unbalanced";
  const ok = outcome === "correct";
  const v = $("verdict");
  v.className = "verdict " + (ok ? "ok" : "bad");
  v.textContent = `${movedPct.toFixed(1)}% of keys moved; busiest/quietest = ${ratio(c).toFixed(2)}×.`;
  DTA.session.attempt({ outcome, correct: ok, detail: { scheme, vnodes, moved: movedPct, ratio: ratio(c) } });
  if (ok) {
    DTAKit.celebrate($("add"));
    DTA.session.complete({ outcome: "correct" });
  } else {
    DTAKit.shake($("add"));
  }
}

for (const b of document.querySelectorAll(".scheme"))
  b.addEventListener("click", () => {
    scheme = b.dataset.scheme;
    reset();
  });
$("vnodes").addEventListener("input", (e) => {
  vnodes = Number(e.target.value);
  reset();
});
$("add").addEventListener("click", () => {
  const n = nextName();
  if (!n) return;
  change(() => nodes.push(n));
  if (P.goal) {
    judge();
    $("add").disabled = true;
  }
});
$("remove").addEventListener("click", () => change(() => nodes.pop()));
$("reset").addEventListener("click", reset);
DTA.session.onHint(() => DTAKit.highlight(".dk-row[role=group]"));

DTA.onProps((p) => {
  P = p || {};
  scheme = P.scheme === "ring" ? "ring" : "mod";
  vnodes = Number(P.vnodes) || 1;
  $("vnodes").value = vnodes;
  $("goal").hidden = !P.goal;
  $("remove").hidden = Boolean(P.goal);
  reset();
});
