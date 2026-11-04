// Fast-forward or merge commit? The learner predicts, then sees what Git does.
// Session outcomes (bridge v2): "correct", "ff-but-diverged", "merge-but-linear".

// Each situation: commits on main after the split point, and commits on feature.
const ROUNDS = [
  { main: [], feature: ["C3", "C4"], answer: "ff" },
  { main: ["C5"], feature: ["C3", "C4"], answer: "merge" },
  { main: ["C4"], feature: ["C3"], answer: "merge" },
];
const BASE = ["C1", "C2"];
const COL = 70, PAD = 46, MAIN_Y = 70, FEAT_Y = 150;
const NS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("graph");
const explain = document.getElementById("explain");
const choices = DTAKit.all("#choices button");
const nextBtn = document.getElementById("next");
const retryBtn = document.getElementById("retry");

let round = 0;
let solved = []; // rounds answered correctly
let answered = false;

function el(tag, attrs, parent = svg) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent.appendChild(n);
  return n;
}

// Positions: base commits on the main lane, feature commits below, main's own commits after the split.
function layout(r) {
  const pos = new Map();
  BASE.forEach((id, i) => pos.set(id, { x: PAD + i * COL, y: MAIN_Y }));
  const split = PAD + (BASE.length - 1) * COL;
  r.feature.forEach((id, i) => pos.set(id, { x: split + (i + 1) * COL, y: FEAT_Y }));
  r.main.forEach((id, i) => pos.set(id, { x: split + (i + 1) * COL, y: MAIN_Y }));
  return pos;
}

function edge(a, b, cls = "") {
  const mx = (a.x + b.x) / 2;
  const d = a.y === b.y ? `M${a.x} ${a.y} L${b.x} ${b.y}` : `M${a.x} ${a.y} C${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
  const path = el("path", { d, fill: "none", stroke: "#1B1F3B", "stroke-width": 4, class: cls, "stroke-dasharray": cls ? 200 : "none" });
  svg.insertBefore(path, svg.firstChild); // edges sit under the commits
  return path;
}

function node(id, p, fill, cls = "") {
  const g = el("g", { transform: `translate(${p.x} ${p.y})` });
  const inner = el("g", { class: cls }, g);
  el("circle", { r: 16, fill, stroke: "#1B1F3B", "stroke-width": 4 }, inner);
  const t = el("text", { "text-anchor": "middle", y: 4, "font-size": 11 }, inner);
  t.textContent = id;
  return g;
}

function label(name, p, color, dy) {
  const w = name.length * 8 + 16;
  const g = el("g", { class: "label" });
  g.style.transform = `translate(${p.x - w / 2}px, ${p.y + dy}px)`;
  el("rect", { width: w, height: 22, rx: 6, fill: color, stroke: "#1B1F3B", "stroke-width": 2.5 }, g);
  const t = el("text", { x: w / 2, y: 15, "text-anchor": "middle", "font-size": 11 }, g);
  t.textContent = name;
  return { g, w, move: (q) => (g.style.transform = `translate(${q.x - w / 2}px, ${q.y + dy}px)`) };
}

let mainLabel = null;

function draw() {
  const r = ROUNDS[round];
  const pos = layout(r);
  const tips = [...r.main, ...r.feature].map((id) => pos.get(id).x);
  const width = Math.max(...tips, PAD + COL) + PAD + COL;
  svg.setAttribute("viewBox", `0 0 ${width} ${FEAT_Y + 50}`);
  svg.style.width = `${width}px`;
  svg.replaceChildren();

  const chain = (ids, from) => ids.reduce((prev, id) => (edge(pos.get(prev), pos.get(id)), id), from);
  chain(BASE.slice(1), BASE[0]);
  const featTip = chain(r.feature, BASE[BASE.length - 1]);
  const mainTip = chain(r.main, BASE[BASE.length - 1]);
  for (const id of [...BASE, ...r.main]) node(id, pos.get(id), "#FF6B35");
  for (const id of r.feature) node(id, pos.get(id), "#4EA8FF");
  mainLabel = label("main", pos.get(mainTip), "#FFC93C", -46);
  label("feature", pos.get(featTip), "#FFFFFF", 26);

  document.getElementById("round").textContent = `Situation ${round + 1} of ${ROUNDS.length}`;
  explain.textContent = "";
  explain.className = "explain";
  answered = false;
  choices.forEach((b) => {
    b.disabled = false;
    b.classList.remove("dk-ok", "dk-bad");
  });
  nextBtn.hidden = true;
  retryBtn.hidden = true;
  return { pos, mainTip, featTip };
}

let scene = draw();

// Play what Git actually does.
function play(kind) {
  const { pos, mainTip, featTip } = scene;
  if (kind === "ff") {
    mainLabel.move(pos.get(featTip));
    return "Fast-forward: main had no commits of its own since the split, so Git just slid the main pointer up to " + featTip + ". No new commit.";
  }
  const a = pos.get(mainTip), b = pos.get(featTip);
  const m = { x: Math.max(a.x, b.x) + COL, y: MAIN_Y };
  edge(a, m, "draw");
  edge(b, m, "draw");
  node("M", m, "#6EE7B7", "appear");
  svg.appendChild(mainLabel.g); // keep the label on top
  mainLabel.move(m);
  return "Both branches have their own new commits, so there's nothing to slide forward. Git makes merge commit M with two parents: " + mainTip + " and " + featTip + ".";
}

choices.forEach((btn) =>
  btn.addEventListener("click", () => {
    if (answered) return;
    answered = true;
    const r = ROUNDS[round];
    const guess = btn.dataset.answer;
    const correct = guess === r.answer;
    choices.forEach((b) => (b.disabled = true));
    btn.classList.add(correct ? "dk-ok" : "dk-bad");
    const story = play(r.answer); // always show the real result: cause and effect
    explain.textContent = (correct ? "Right. " : "Watch what really happens. ") + story;
    if (correct) {
      explain.classList.add("ok");
      if (!solved.includes(round)) solved.push(round);
      DTA.session.attempt({ outcome: "correct", correct: true, detail: { round } });
      DTA.session.progress(solved.length / ROUNDS.length);
      DTA.session.save({ round, solved });
      if (solved.length === ROUNDS.length) {
        DTAKit.celebrate(svg);
        DTA.session.complete({ outcome: "correct" });
      } else {
        nextBtn.hidden = false;
        nextBtn.focus();
      }
    } else {
      DTAKit.shake(btn);
      DTA.session.attempt({ outcome: r.answer === "merge" ? "ff-but-diverged" : "merge-but-linear", correct: false, detail: { round } });
      retryBtn.hidden = false;
    }
  }),
);

nextBtn.addEventListener("click", () => {
  round = Math.min(ROUNDS.length - 1, round + 1);
  scene = draw();
  DTA.session.save({ round, solved });
});
retryBtn.addEventListener("click", () => (scene = draw()));

// Hint: point at main's own commits (or their absence).
DTA.session.onHint(() => DTAKit.highlight(".canvas"));

DTA.session.onInit((session) => {
  const st = session.state;
  if (!st || typeof st.round !== "number") return;
  solved = Array.isArray(st.solved) ? st.solved : [];
  round = Math.min(ROUNDS.length - 1, st.solved && st.solved.includes(st.round) && st.round < ROUNDS.length - 1 ? st.round + 1 : st.round);
  scene = draw();
  DTA.session.progress(solved.length / ROUNDS.length);
});
