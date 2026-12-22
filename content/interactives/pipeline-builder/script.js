// Build a pipeline: stations on a conveyor, each showing its own output, so
// learners see exactly what grep, cut, sort, uniq, head and wc do at each stage.
// Session outcomes (bridge v2): solved, uniq-unsorted, header-included, wrong-column, wrong-answer.

const $ = (id) => document.getElementById(id);
const belt = $("belt");
const reduced = DTAKit.reduced;
const MAX_LINES = 10;

let props = {};
let goalId = "";
let stations = []; // { id, tool }
let nextId = 1;
let dragId = null;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const norm = (lines) => lines.map((l) => l.trim().replace(/\s+/g, " ")).filter((l, i, a) => l !== "" || i < a.length - 1);

// ── the tools, as pure functions over string[] ──────────────────────────────
function apply(tool, input) {
  const parts = tool.trim().split(/\s+/);
  const name = parts[0];
  const flags = parts.slice(1).filter((p) => p.startsWith("-")).join("");
  const args = parts.slice(1).filter((p) => !p.startsWith("-"));
  switch (name) {
    case "tail": {
      const m = tool.match(/-n\s*\+(\d+)/);
      if (m) return input.slice(Number(m[1]) - 1);
      const n = Number((tool.match(/-n\s*(\d+)/) || tool.match(/-(\d+)/) || [0, 10])[1]);
      return input.slice(-n);
    }
    case "head": {
      const n = Number((tool.match(/-n\s*(\d+)/) || tool.match(/-(\d+)/) || [0, 10])[1]);
      return input.slice(0, n);
    }
    case "grep": {
      const pat = args.join(" ").replace(/^['"]|['"]$/g, "");
      const ci = flags.includes("i");
      const hit = (l) => (ci ? l.toLowerCase().includes(pat.toLowerCase()) : l.includes(pat));
      const out = input.filter((l) => (flags.includes("v") ? !hit(l) : hit(l)));
      return flags.includes("c") ? [String(out.length)] : out;
    }
    case "cut": {
      const d = (tool.match(/-d\s*(\S)/) || [0, "\t"])[1];
      const fields = ((tool.match(/-f\s*([\d,]+)/) || [0, "1"])[1]).split(",").map(Number);
      return input.map((l) => {
        const cols = l.split(d);
        return fields.map((f) => cols[f - 1] ?? "").join(d);
      });
    }
    case "sort": {
      const num = flags.includes("n");
      const key = (l) => parseFloat(l.trim()) || 0;
      let out = input.slice().sort((a, b) => (num ? key(a) - key(b) || (a < b ? -1 : a > b ? 1 : 0) : a < b ? -1 : a > b ? 1 : 0));
      if (flags.includes("r")) out.reverse();
      if (flags.includes("u")) out = out.filter((l, i) => i === 0 || l !== out[i - 1]);
      return out;
    }
    case "uniq": {
      const out = [];
      for (const l of input) {
        const last = out[out.length - 1];
        if (last && last.line === l) last.n++;
        else out.push({ line: l, n: 1 });
      }
      return out.map((o) => (flags.includes("c") ? `${String(o.n).padStart(7)} ${o.line}` : o.line));
    }
    case "wc":
      return [String(input.length)];
    default:
      return [`${name}: not supported in this demo`];
  }
}

function runAll() {
  const outputs = [];
  let data = (props.lines || []).slice();
  for (const s of stations) {
    const before = data;
    data = apply(s.tool, data);
    const isUniq = s.tool.startsWith("uniq");
    const seen = new Map();
    before.forEach((l) => seen.set(l, (seen.get(l) || 0) + 1));
    const split = isUniq && before.some((l, i) => i > 0 && l !== before[i - 1] && before.slice(0, i - 1).includes(l));
    outputs.push({ input: before, output: data, split });
  }
  return outputs;
}

// ── rendering ───────────────────────────────────────────────────────────────
function linesHtml(lines, dupSet) {
  const shown = lines.slice(0, MAX_LINES).map((l) => `<span class="ln ${dupSet && dupSet.has(l.trim().replace(/^\d+\s+/, "")) ? "dup" : ""}">${esc(l) || " "}</span>`);
  if (lines.length > MAX_LINES) shown.push(`<span class="ln more">+${lines.length - MAX_LINES} more</span>`);
  return shown.join("") || '<span class="ln more">(no output)</span>';
}

function render(animateId = null) {
  const outs = runAll();
  const src = props.lines || [];
  let html = `<li class="station source" aria-label="Source file ${esc(props.file || "orders.csv")}"><div class="station-head"><span class="n">0</span>${esc(props.file || "orders.csv")}</div><pre class="out">${linesHtml(src)}</pre><span class="count">${src.length} lines</span></li>`;
  stations.forEach((s, i) => {
    const o = outs[i];
    let dupSet = null;
    if (o.split) {
      const counts = new Map();
      o.output.forEach((l) => {
        const v = l.trim().replace(/^\d+\s+/, "");
        counts.set(v, (counts.get(v) || 0) + 1);
      });
      dupSet = new Set([...counts].filter(([, c]) => c > 1).map(([v]) => v));
    }
    html += `<li class="station" draggable="true" tabindex="0" data-id="${s.id}" aria-label="Station ${i + 1}: ${esc(s.tool)}">
      <div class="station-head"><span class="n">${i + 1}</span>${esc(s.tool)}<button type="button" class="x" data-remove="${s.id}" aria-label="Remove ${esc(s.tool)}">×</button></div>
      ${o.split ? '<p class="badge">⚠ unsorted input: counts split!</p>' : ""}
      <pre class="out">${linesHtml(o.output, dupSet)}</pre><span class="count">${o.output.length} line${o.output.length === 1 ? "" : "s"}</span></li>`;
  });
  belt.innerHTML = html;
  if (animateId != null && !reduced) {
    const el = belt.querySelector(`[data-id="${animateId}"]`);
    if (el) {
      el.animate([{ transform: "translateY(-12px) scale(0.96)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(0.34,1.56,0.64,1)" });
      el.querySelectorAll(".ln").forEach((ln, i) => ln.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 120 + i * 30, fill: "backwards" }));
    }
  }
  $("status").textContent = "";
}

function commandString() {
  if (!stations.length) return `cat ${props.file || "orders.csv"}`;
  const [first, ...rest] = stations;
  return `${first.tool} ${props.file || "orders.csv"}${rest.map((s) => ` | ${s.tool}`).join("")}`;
}

function refresh(animateId) {
  render(animateId);
  $("command").textContent = commandString();
}

// ── goals ───────────────────────────────────────────────────────────────────
function goal() {
  return (props.goals || {})[goalId];
}

function showGoal() {
  const g = goal();
  $("goal").textContent = g ? g.prompt : "Explore freely.";
  $("goal").classList.remove("won");
}

function check() {
  const g = goal();
  if (!g) return;
  const outs = runAll();
  const last = outs.length ? outs[outs.length - 1].output : props.lines || [];
  const got = norm(last);
  const want = norm(g.expect);
  if (got.length === want.length && got.every((l, i) => l === want[i])) {
    $("goal").classList.add("won");
    $("status").textContent = "✓ That's it!";
    DTAKit.celebrate($("goal"));
    DTAKit.announce("Correct. The pipeline produces the answer.");
    DTA.session.attempt({ outcome: "solved", correct: true });
    DTA.session.complete({ outcome: "solved" });
    return;
  }
  let outcome = "wrong-answer";
  let hint = "Not yet. Compare the last station's output with the goal, and fix the stage where it goes wrong.";
  const uniqIdx = stations.findIndex((s) => s.tool.startsWith("uniq"));
  const cutCol = stations.map((s) => s.tool.match(/^cut .*-f\s*(\d+)/)).find(Boolean);
  if (uniqIdx >= 0 && !(uniqIdx > 0 && stations[uniqIdx - 1].tool.startsWith("sort"))) {
    outcome = "uniq-unsorted";
    hint = "uniq only merges neighbours. Put a sort right before uniq -c.";
  } else if (got.some((l) => /(^|\s|,)(product|city|status)(,|$)|^id,/.test(l))) {
    outcome = "header-included";
    hint = "The header line sneaked in. Skip it with tail -n +2.";
  } else if (g.column && cutCol && Number(cutCol[1]) !== g.column) {
    outcome = "wrong-column";
    hint = `Check the cut field: the column you need is field ${g.column}.`;
  }
  $("status").textContent = hint;
  DTAKit.shake(belt.lastElementChild || belt);
  DTAKit.announce(hint);
  DTA.session.attempt({ outcome, correct: false, detail: { pipeline: commandString() } });
}

// ── interactions ────────────────────────────────────────────────────────────
function add(tool) {
  const id = nextId++;
  stations.push({ id, tool });
  refresh(id);
  DTAKit.announce(`Added ${tool}. ${runAll().pop().output.length} lines come out.`);
}
function remove(id) {
  const i = stations.findIndex((s) => s.id === Number(id));
  if (i < 0) return;
  const [s] = stations.splice(i, 1);
  refresh();
  DTAKit.announce(`Removed ${s.tool}`);
  const next = belt.querySelectorAll(".station")[Math.min(i + 1, stations.length)];
  if (next) next.focus();
}
function move(id, delta) {
  const i = stations.findIndex((s) => s.id === Number(id));
  const j = i + delta;
  if (i < 0 || j < 0 || j >= stations.length) return;
  [stations[i], stations[j]] = [stations[j], stations[i]];
  refresh();
  belt.querySelector(`[data-id="${id}"]`)?.focus();
  DTAKit.announce(`Moved to position ${j + 1}`);
}

belt.addEventListener("click", (e) => {
  const b = e.target.closest("[data-remove]");
  if (b) remove(b.dataset.remove);
});
belt.addEventListener("keydown", (e) => {
  const li = e.target.closest(".station[data-id]");
  if (!li || e.target !== li) return;
  if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    remove(li.dataset.id);
  } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
    e.preventDefault();
    move(li.dataset.id, -1);
  } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
    e.preventDefault();
    move(li.dataset.id, 1);
  }
});
belt.addEventListener("dragstart", (e) => {
  const li = e.target.closest(".station[data-id]");
  if (!li) return;
  dragId = Number(li.dataset.id);
  li.classList.add("dk-dragging");
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", String(dragId));
});
belt.addEventListener("dragover", (e) => {
  if (dragId != null) e.preventDefault();
});
belt.addEventListener("drop", (e) => {
  e.preventDefault();
  const li = e.target.closest(".station[data-id]");
  if (dragId == null || !li) return;
  const from = stations.findIndex((s) => s.id === dragId);
  const to = stations.findIndex((s) => s.id === Number(li.dataset.id));
  if (from >= 0 && to >= 0 && from !== to) {
    const [s] = stations.splice(from, 1);
    stations.splice(to, 0, s);
    refresh();
  }
  dragId = null;
});
belt.addEventListener("dragend", () => {
  dragId = null;
  belt.querySelectorAll(".dk-dragging").forEach((x) => x.classList.remove("dk-dragging"));
});

$("goal-pick").addEventListener("change", (e) => {
  goalId = e.target.value;
  showGoal();
  DTAKit.announce(`Goal: ${goal()?.prompt ?? "explore"}`);
});
$("check").addEventListener("click", check);
$("reset").addEventListener("click", () => {
  stations = [];
  refresh();
  showGoal();
});

DTA.onProps((p) => {
  props = p || {};
  const goals = props.goals || {};
  goalId = goals[props.challenge] ? props.challenge : Object.keys(goals)[0] || "";
  $("goal-pick").innerHTML = Object.entries(goals)
    .map(([id, g]) => `<option value="${esc(id)}" ${id === goalId ? "selected" : ""}>${esc(id.replace(/-/g, " "))}</option>`)
    .join("");
  $("palette").innerHTML = (props.palette || []).map((t) => `<button type="button" class="dk-btn tool" data-tool="${esc(t)}">${esc(t)}</button>`).join("");
  $("palette")
    .querySelectorAll(".tool")
    .forEach((b) => b.addEventListener("click", () => add(b.dataset.tool)));
  stations = [];
  refresh();
  showGoal();
});
DTA.session.onHint(() => DTAKit.highlight($("goal")));
