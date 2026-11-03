import { animate } from "motion";

const BRANCH_NAMES = ["main", "feature", "bugfix"];
const MAX_COMMITS = 14;
const LANE_COLORS = ["#ff6b35", "#4ea8ff", "#6ee7b7"];
const COL = 64;
const LANE = 72;
const PAD = 40;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ─── State ────────────────────────────────────────────────────────────────
let start = "linear";
let s;

function addCommit(parents, lane) {
  const id = `C${s.commits.length + 1}`;
  const col = Math.max(-1, ...s.commits.map((c) => c.col)) + 1;
  s.commits.push({ id, parents, lane, col });
  return id;
}

function isAncestor(ancestor, of) {
  const byId = new Map(s.commits.map((c) => [c.id, c]));
  const stack = [of];
  while (stack.length) {
    const id = stack.pop();
    if (id === ancestor) return true;
    stack.push(...(byId.get(id)?.parents ?? []));
  }
  return false;
}

function reset() {
  s = { commits: [], branches: {}, lanes: { main: 0 }, head: "main", message: "" };
  const commitOn = (b) => (s.branches[b] = addCommit(s.branches[b] ? [s.branches[b]] : [], s.lanes[b]));
  commitOn("main");
  commitOn("main");
  if (start === "branched") {
    s.branches.feature = s.branches.main;
    s.lanes.feature = 1;
    commitOn("feature");
    commitOn("main");
    commitOn("feature");
    s.head = "feature";
    s.message = "main and feature have both moved on since they split at C2. Try merging feature into main.";
  } else {
    commitOn("main");
    s.message = "Three commits on main. Create a branch, commit on it, then merge it back.";
  }
}

const actions = {
  commit() {
    const id = addCommit([s.branches[s.head]], s.lanes[s.head]);
    s.branches[s.head] = id;
    s.message = `New commit ${id} on ${s.head}. Only the ${s.head} pointer moved forward; other branches stayed put.`;
  },
  branch() {
    const name = BRANCH_NAMES.find((n) => !(n in s.branches));
    if (!name) return;
    const at = s.branches[s.head];
    s.branches[name] = at;
    s.lanes[name] = Math.max(...Object.values(s.lanes)) + 1;
    s.head = name;
    s.message = `Created ${name} at ${at} and switched to it (git switch -c ${name}). A branch is just a pointer to a commit: no files were copied.`;
  },
  switchTo(name) {
    s.head = name;
    s.message = `HEAD now points to ${name}, so your files match ${s.branches[name]}. New commits will go on ${name}.`;
  },
  merge() {
    const src = s.head;
    const main = s.branches.main;
    const tip = s.branches[src];
    s.head = "main";
    if (isAncestor(tip, main)) {
      s.message = `main already contains everything in ${src}. Nothing to merge.`;
    } else if (isAncestor(main, tip)) {
      s.branches.main = tip;
      s.message = `Fast-forward: main had no new commits, so Git just slid the main pointer up to ${tip}. No merge commit needed.`;
    } else {
      const id = addCommit([main, tip], 0);
      s.branches.main = id;
      s.message = `Both branches had new work, so Git made merge commit ${id} with two parents: ${main} and ${tip}.`;
    }
  },
};

// ─── Drawing (plain SVG; motion animates what's new) ─────────────────────────
const svg = document.getElementById("graph");
const NS = "http://www.w3.org/2000/svg";
const drawn = new Set(); // ids of edges/commits/labels already on screen
const labelPos = new Map();

function el(tag, attrs, parent = svg) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent.appendChild(node);
  return node;
}

function draw() {
  const tips = Object.values(s.branches);
  const maxStack = Math.max(...tips.map((t) => tips.filter((u) => u === t).length));
  const top = PAD + 24 * maxStack;
  const xy = (c) => ({ x: PAD + c.col * COL, y: top + c.lane * LANE });
  const byId = new Map(s.commits.map((c) => [c.id, c]));
  const width = PAD * 2 + Math.max(...s.commits.map((c) => c.col)) * COL + 60;
  const height = top + Math.max(...Object.values(s.lanes)) * LANE + PAD;
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.style.width = `${width}px`; // natural size; the canvas scrolls sideways when it is wider than the frame
  svg.replaceChildren();
  const fresh = new Set();

  for (const c of s.commits) {
    for (const pid of c.parents) {
      const p = xy(byId.get(pid));
      const q = xy(c);
      const mx = (p.x + q.x) / 2;
      const d = p.y === q.y ? `M${p.x} ${p.y} L${q.x} ${q.y}` : `M${p.x} ${p.y} C${mx} ${p.y}, ${mx} ${q.y}, ${q.x} ${q.y}`;
      const path = el("path", { d, fill: "none", stroke: "#1b1f3b", "stroke-width": 4 });
      const key = `edge:${pid}-${c.id}`;
      if (!drawn.has(key) && !reduced) {
        const len = path.getTotalLength();
        path.style.strokeDasharray = `${len}`;
        animate(path, { strokeDashoffset: [len, 0] }, { duration: 0.4, ease: "easeOut" });
      }
      fresh.add(key);
    }
  }

  for (const c of s.commits) {
    const { x, y } = xy(c);
    const g = el("g", { transform: `translate(${x} ${y})` });
    const circle = el("circle", { r: 15, fill: LANE_COLORS[c.lane % LANE_COLORS.length], stroke: "#1b1f3b", "stroke-width": 4 }, g);
    const text = el("text", { "text-anchor": "middle", y: 4, "font-size": 11 }, g);
    text.textContent = c.id;
    const key = `commit:${c.id}`;
    if (!drawn.has(key) && !reduced) animate(circle, { scale: [0, 1] }, { type: "spring", stiffness: 260, damping: 18 });
    fresh.add(key);
  }

  const names = Object.keys(s.branches);
  for (const name of names) {
    const { x, y } = xy(byId.get(s.branches[name]));
    const stack = names.filter((n) => s.branches[n] === s.branches[name]).indexOf(name);
    const head = s.head === name;
    const label = head ? `HEAD → ${name}` : name;
    const w = label.length * 7 + 14;
    const to = { x: x - w / 2, y: y - 44 - stack * 24 };
    const from = labelPos.get(name) ?? to;
    const g = el("g", { class: "label", transform: `translate(${from.x} ${from.y})` });
    el("rect", { width: w, height: 20, rx: 6, fill: head ? "#ffc93c" : "#fff", stroke: "#1b1f3b", "stroke-width": 2.5 }, g);
    const text = el("text", { x: w / 2, y: 14, "text-anchor": "middle", "font-size": 11 }, g);
    text.textContent = label;
    g.addEventListener("click", () => !head && run(() => actions.switchTo(name)));
    if (!reduced && (from.x !== to.x || from.y !== to.y)) {
      // motion can tween a plain object; we copy the values onto the SVG transform.
      const pos = { ...from };
      animate(pos, to, { type: "spring", stiffness: 260, damping: 24, onUpdate: () => g.setAttribute("transform", `translate(${pos.x} ${pos.y})`) });
    } else {
      g.setAttribute("transform", `translate(${to.x} ${to.y})`);
    }
    labelPos.set(name, to);
  }

  drawn.clear();
  for (const k of fresh) drawn.add(k);

  document.getElementById("message").textContent = s.message;
  const full = s.commits.length >= MAX_COMMITS;
  document.getElementById("commit").disabled = full;
  document.getElementById("branch").disabled = names.length >= BRANCH_NAMES.length;
  const merge = document.getElementById("merge");
  merge.disabled = s.head === "main" || full;
  merge.textContent = s.head === "main" ? "merge into main" : `merge ${s.head} into main`;
}

function run(fn) {
  fn();
  draw();
}

document.getElementById("commit").onclick = () => run(actions.commit);
document.getElementById("branch").onclick = () => run(actions.branch);
document.getElementById("merge").onclick = () => run(actions.merge);
document.getElementById("reset").onclick = () => {
  labelPos.clear();
  drawn.clear();
  run(reset);
};

// Props from the article block: { start: "linear" | "branched" }.
DTA.onProps((props) => {
  const next = props.start === "branched" ? "branched" : "linear";
  if (s && next === start) return;
  start = next;
  labelPos.clear();
  drawn.clear();
  run(reset);
});
