// Plumbing playground: stdout (blue) and stderr (red) droplets flow from a command
// "machine" to the screen, a file, /dev/null or a second command, depending on
// the operator. Challenge mode routes each stream separately.
// Session outcomes (bridge v2, challenge mode): solved, overwrote, stderr-leaked, wrong-stream.

const $ = (id) => document.getElementById(id);
const svg = $("pipes");
const stage = $("stage");
const reduced = DTAKit.reduced;
const NS = "http://www.w3.org/2000/svg";

const OPS = [
  { id: "none", label: "none", out: "screen", err: "screen", suffix: "" },
  { id: ">", label: ">", out: "truncate", err: "screen", suffix: " > FILE" },
  { id: ">>", label: ">>", out: "append", err: "screen", suffix: " >> FILE" },
  { id: "2>", label: "2>", out: "screen", err: "truncate", suffix: " 2> FILE" },
  { id: "2>/dev/null", label: "2>/dev/null", out: "screen", err: "null", suffix: " 2>/dev/null" },
  { id: "&>", label: "&>", out: "truncate", err: "truncate", suffix: " &> FILE" },
  { id: "|", label: "|", out: "pipe", err: "screen", suffix: " | NEXT" },
];
const OUT_ROUTES = [
  { id: "screen", label: "Screen" },
  { id: "truncate", label: "file (>)" },
  { id: "append", label: "file (>>)" },
  { id: "null", label: "/dev/null" },
];
const ERR_ROUTES = [
  { id: "screen", label: "Screen" },
  { id: "truncate", label: "file (2>)" },
  { id: "append", label: "file (2>>)" },
  { id: "null", label: "/dev/null" },
];

let props = {};
let mode = "play";
let op = "none";
let route = { out: "screen", err: "screen" };
let challengeIdx = 0;
let solved = [];
let running = false;
let bucket = [];

// ── controls ────────────────────────────────────────────────────────────────
function radios(el, items, current, onPick) {
  el.innerHTML = items.map((it) => `<button type="button" class="dk-btn op" role="radio" data-id="${it.id}" aria-checked="${it.id === current}">${it.label}</button>`).join("");
  el.querySelectorAll(".op").forEach((b) =>
    b.addEventListener("click", () => {
      el.querySelectorAll(".op").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      onPick(b.dataset.id);
    }),
  );
  el.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const bs = [...el.querySelectorAll(".op")];
    const i = bs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = bs[(i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length];
    n.focus();
    n.click();
    e.preventDefault();
  });
}

function currentRouting() {
  if (mode === "challenge") return route;
  const o = OPS.find((x) => x.id === op);
  return { out: o.out, err: o.err };
}

function commandText() {
  const file = props.file || "out.txt";
  const base = props.command || "ls /etc /nope";
  if (mode === "play") {
    const o = OPS.find((x) => x.id === op);
    return base + o.suffix.replace("FILE", file).replace("NEXT", props.pipeTo?.command || "wc -l");
  }
  const r = route;
  let s = base;
  if (r.out === "truncate") s += ` > ${file}`;
  if (r.out === "append") s += ` >> ${file}`;
  if (r.out === "null") s += " > /dev/null";
  if (r.err === "truncate") s += r.out === "truncate" || r.out === "append" ? " 2>&1" : ` 2> ${file}`;
  if (r.err === "append") s += r.out === "truncate" || r.out === "append" ? " 2>&1" : ` 2>> ${file}`;
  if (r.err === "null") s += " 2>/dev/null";
  return s;
}

function refresh() {
  const r = currentRouting();
  $("command").textContent = commandText();
  $("machine-name").textContent = props.command || "ls /etc /nope";
  $("machine2-name").textContent = props.pipeTo?.command || "wc -l";
  $("file-name").textContent = props.file || "out.txt";
  $("machine2").hidden = r.out !== "pipe";
  const used = new Set([r.out, r.err].map((x) => (x === "truncate" || x === "append" ? "bucket" : x === "pipe" ? "screen" : x)));
  $("screen").classList.toggle("idle", !used.has("screen"));
  $("bucket").classList.toggle("idle", !used.has("bucket"));
  $("hole").classList.toggle("idle", !used.has("null"));
  requestAnimationFrame(drawPipes);
}

// ── pipes ───────────────────────────────────────────────────────────────────
function anchor(el, side, frac = 0.5) {
  const s = stage.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: (side === "right" ? r.right : side === "left" ? r.left : r.left + r.width / 2) - s.left, y: r.top + r.height * frac - s.top };
}
function destEl(kind) {
  return kind === "truncate" || kind === "append" ? $("bucket") : kind === "null" ? $("hole") : kind === "pipe" ? $("machine2") : $("screen");
}
function curve(a, b) {
  const dx = Math.max(30, (b.x - a.x) / 2);
  return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
}
const paths = {};
function drawPipes() {
  const r = currentRouting();
  const m = $("machine");
  svg.innerHTML = "";
  const add = (key, d, cls) => {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("class", `pipe ${cls}`);
    svg.appendChild(p);
    paths[key] = p;
  };
  const outTarget = destEl(r.out);
  const errTarget = destEl(r.err);
  if (r.out !== "pipe") add("out", curve(anchor(m, "right", 0.35), anchor(outTarget, "left", 0.4)), "out");
  else {
    const a = anchor(m, "right", 0.35);
    const b = anchor($("machine2"), "right", 0.5);
    const top = anchor($("machine2"), "top", 0);
    add("out", `M ${a.x} ${a.y} C ${a.x + 40} ${a.y}, ${top.x + 60} ${top.y - 30}, ${top.x} ${top.y}`, "out");
    add("next", curve(b, anchor($("screen"), "left", 0.55)), "out");
  }
  add("err", curve(anchor(m, "right", 0.75), anchor(errTarget, "left", 0.7)), "err");
}

function travel(pathEl, color, delay) {
  return new Promise((resolve) => {
    const len = pathEl.getTotalLength();
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("r", "7");
    c.setAttribute("class", "drop");
    c.setAttribute("fill", color);
    const start = pathEl.getPointAtLength(0);
    c.setAttribute("cx", start.x);
    c.setAttribute("cy", start.y);
    if (reduced) return resolve();
    setTimeout(() => {
      svg.appendChild(c);
      const t0 = performance.now();
      const dur = 700;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const pt = pathEl.getPointAtLength(e * len);
        c.setAttribute("cx", pt.x);
        c.setAttribute("cy", pt.y);
        if (k < 1) requestAnimationFrame(step);
        else {
          c.remove();
          resolve();
        }
      };
      requestAnimationFrame(step);
    }, delay);
  });
}

// ── run ─────────────────────────────────────────────────────────────────────
function addLine(where, text, kind) {
  const el = where === "screen" ? $("screen-lines") : $("bucket-lines");
  const s = document.createElement("span");
  s.className = `l ${kind}`;
  s.textContent = text;
  el.appendChild(s);
  if (!reduced) s.animate([{ opacity: 0, transform: "translateX(-6px)" }, { opacity: 1, transform: "none" }], { duration: 250 });
  if (where === "bucket") bucket.push({ text, kind });
}

async function drain() {
  const lines = [...$("bucket-lines").children];
  $("bucket-flash").textContent = "emptied!";
  if (lines.length && !reduced) await Promise.all(lines.map((l) => l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: "forwards" }).finished));
  $("bucket-lines").innerHTML = "";
  bucket = [];
  setTimeout(() => ($("bucket-flash").textContent = ""), 1200);
}

async function run() {
  if (running) return;
  running = true;
  $("run").disabled = true;
  drawPipes();
  const r = currentRouting();
  const out = props.stdout || [];
  const err = props.stderr || [];
  if (r.out === "truncate" || r.err === "truncate") await drain();
  const jobs = [];
  const sink = (kind, dest, text) => {
    if (dest === "screen") addLine("screen", text, kind);
    else if (dest === "truncate" || dest === "append") addLine("bucket", text, kind);
  };
  out.forEach((line, i) =>
    jobs.push(
      travel(paths.out, "#2b7de9", i * 80).then(() => {
        if (r.out !== "pipe") sink("o", r.out, line);
      }),
    ),
  );
  err.forEach((line, i) => jobs.push(travel(paths.err, "#e5484d", i * 80 + 40).then(() => sink("e", r.err, line))));
  await Promise.all(jobs);
  if (r.out === "pipe") {
    const result = props.pipeTo?.output || [String(out.length)];
    await Promise.all(result.map((line, i) => travel(paths.next, "#2b7de9", i * 80).then(() => addLine("screen", line, "o"))));
  }
  running = false;
  $("run").disabled = false;
  const where = (d) => (d === "screen" ? "the screen" : d === "null" ? "/dev/null" : d === "pipe" ? `${props.pipeTo?.command || "wc -l"}` : `${props.file || "out.txt"}${d === "truncate" ? " (emptied first)" : " (appended)"}`);
  const msg = `stdout went to ${where(r.out)}. stderr went to ${where(r.err)}.`;
  $("status").textContent = r.out === "pipe" ? "Pipes carry stdout only: the error skipped the next command." : msg;
  DTAKit.announce(msg);
}

// ── challenges ──────────────────────────────────────────────────────────────
const challenges = () => props.challenges || [];

function showChallenge() {
  const c = challenges()[challengeIdx];
  const all = challenges().length;
  $("goal").classList.toggle("won", Boolean(solved[challengeIdx]));
  $("goal").textContent = c ? `Challenge ${challengeIdx + 1} of ${all}: ${c.prompt}` : "No challenges configured.";
  clearOutputs();
  if (c?.prefill) for (const line of props.stdout || []) addLine("bucket", line, "o");
  route = { out: "screen", err: "screen" };
  radios($("route-out"), OUT_ROUTES, route.out, (id) => ((route.out = id), refresh()));
  radios($("route-err"), ERR_ROUTES, route.err, (id) => ((route.err = id), refresh()));
  $("next").hidden = true;
  refresh();
}

async function check() {
  const c = challenges()[challengeIdx];
  if (!c) return;
  await run();
  const okOut = c.stdout.includes(route.out);
  const okErr = c.stderr.includes(route.err);
  if (okOut && okErr) {
    solved[challengeIdx] = true;
    $("goal").classList.add("won");
    $("status").textContent = "✓ Solved!";
    DTAKit.celebrate($("goal"));
    DTA.session.attempt({ outcome: "solved", correct: true });
    const allDone = challenges().every((_, i) => solved[i]);
    DTA.session.progress(solved.filter(Boolean).length / challenges().length);
    if (allDone) DTA.session.complete({ outcome: "solved" });
    $("next").hidden = challengeIdx >= challenges().length - 1;
    return;
  }
  let outcome = "wrong-stream";
  let hint = "Not quite. Which stream carries the listing, and which carries the error?";
  if (c.stdout.includes("append") && route.out === "truncate") {
    outcome = "overwrote";
    hint = "> emptied the file first, so yesterday's lines are gone. Which operator appends?";
  } else if (!okErr && route.err === "screen" && c.stderr.every((x) => x !== "screen")) {
    outcome = "stderr-leaked";
    hint = "The error still reached the screen. stderr needs its own redirect (2>).";
  }
  $("status").textContent = hint;
  DTAKit.shake($("goal"));
  DTA.session.attempt({ outcome, correct: false, detail: { route } });
}

// ── wiring ──────────────────────────────────────────────────────────────────
function clearOutputs() {
  $("screen-lines").innerHTML = "";
  $("bucket-lines").innerHTML = "";
  $("status").textContent = "";
  bucket = [];
}

function setMode(m) {
  mode = m;
  document.querySelectorAll(".mode").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.mode === m)));
  $("play-controls").hidden = m !== "play";
  $("challenge-controls").hidden = m !== "challenge";
  $("check").hidden = m !== "challenge";
  $("run").hidden = m === "challenge";
  $("next").hidden = true;
  clearOutputs();
  if (m === "challenge") showChallenge();
  else refresh();
}

document.querySelectorAll(".mode").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
$("run").addEventListener("click", run);
$("check").addEventListener("click", check);
$("next").addEventListener("click", () => {
  challengeIdx = Math.min(challenges().length - 1, challengeIdx + 1);
  showChallenge();
});
$("reset").addEventListener("click", () => {
  challengeIdx = 0;
  solved = [];
  op = props.scenario === "pipe" ? "|" : "none";
  radios($("ops"), OPS, op, (id) => ((op = id), refresh()));
  setMode(props.scenario === "challenge" ? "challenge" : mode);
});
new ResizeObserver(() => drawPipes()).observe(stage);

DTA.onProps((p) => {
  props = p || {};
  op = props.scenario === "pipe" ? "|" : "none";
  radios($("ops"), OPS, op, (id) => ((op = id), refresh()));
  challengeIdx = 0;
  solved = [];
  setMode(props.scenario === "challenge" ? "challenge" : "play");
});
DTA.session.onHint(() => DTAKit.highlight($("goal")));
