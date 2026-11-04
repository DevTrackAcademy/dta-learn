// Quorums: a write is acknowledged by W replicas, a read asks R replicas and keeps the newest.
// Writes land on the first W live replicas (left to right) and reads ask the last R live ones
// (right to left): the worst case, so a stale read shows up whenever R + W <= N.
// props: { n, w, r, goal: true }   Session outcomes: correct, stale-possible, not-available.

const $ = (id) => document.getElementById(id);
let P = {};
const cfg = { n: 3, w: 1, r: 1 };
let reps = [];
let latest = 1;
let lastRead = [];
let lastWrite = [];
const log = [];

function say(text, cls = "") {
  log.unshift({ text, cls });
  log.length = Math.min(log.length, 4);
  $("log").replaceChildren(...log.map((l) => Object.assign(document.createElement("li"), { className: l.cls, textContent: l.text })));
}

function render() {
  cfg.w = Math.min(cfg.w, cfg.n);
  cfg.r = Math.min(cfg.r, cfg.n);
  $("w").max = $("r").max = cfg.n;
  $("n-out").textContent = cfg.n;
  $("w-out").textContent = cfg.w;
  $("r-out").textContent = cfg.r;
  const strong = cfg.r + cfg.w > cfg.n;
  $("rule").textContent = `R + W = ${cfg.r + cfg.w} ${strong ? ">" : "≤"} N = ${cfg.n}${strong ? " · overlap" : " · may be stale"}`;
  const box = $("replicas");
  box.replaceChildren();
  reps.forEach((rep, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "rep" + (rep.down ? " down" : rep.v === latest ? (lastWrite.includes(i) ? " wrote" : "") : " behind") + (lastRead.includes(i) ? " read" : "");
    b.innerHTML = `<small>replica ${i + 1}</small><b>v${rep.v}</b><small>${rep.down ? "DOWN" : rep.v === latest ? "latest" : "behind"}</small>`;
    b.setAttribute("aria-label", `replica ${i + 1}, version ${rep.v}${rep.down ? ", down" : ""}. Click to toggle.`);
    b.addEventListener("click", () => {
      rep.down = !rep.down;
      say(`replica ${i + 1} is ${rep.down ? "down" : "back"}`);
      render();
    });
    box.appendChild(b);
  });
}

function write() {
  const live = reps.map((r, i) => (r.down ? -1 : i)).filter((i) => i >= 0);
  if (live.length < cfg.w) {
    say(`write FAILED: only ${live.length} replicas up, W = ${cfg.w}`, "bad");
    lastWrite = [];
    return render();
  }
  latest++;
  lastWrite = live.slice(0, cfg.w);
  lastWrite.forEach((i) => (reps[i].v = latest));
  lastRead = [];
  say(`write v${latest} acknowledged by replica ${lastWrite.map((i) => i + 1).join(", ")} (W = ${cfg.w})`, "good");
  render();
}
function read() {
  const live = reps.map((r, i) => (r.down ? -1 : i)).filter((i) => i >= 0);
  if (live.length < cfg.r) {
    say(`read FAILED: only ${live.length} replicas up, R = ${cfg.r}`, "bad");
    lastRead = [];
    return render();
  }
  lastRead = live.slice(-cfg.r);
  const best = Math.max(...lastRead.map((i) => reps[i].v));
  const stale = best < latest;
  say(`read asked replica ${lastRead.map((i) => i + 1).join(", ")} → v${best}${stale ? ` STALE (latest is v${latest})` : " ✓ latest"}`, stale ? "bad" : "good");
  render();
}
function reset() {
  reps = Array.from({ length: cfg.n }, () => ({ v: 1, down: false }));
  latest = 1;
  lastRead = [];
  lastWrite = [];
  log.length = 0;
  $("log").replaceChildren();
  $("verdict").textContent = "";
  render();
}
function check() {
  let outcome = "correct";
  if (cfg.r + cfg.w <= cfg.n) outcome = "stale-possible";
  else if (cfg.w > cfg.n - 1 || cfg.r > cfg.n - 1) outcome = "not-available";
  const ok = outcome === "correct";
  const v = $("verdict");
  v.className = "verdict " + (ok ? "ok" : "bad");
  v.textContent = {
    correct: `W = ${cfg.w}, R = ${cfg.r}: they always overlap, and either still works with one replica down.`,
    "stale-possible": `R + W = ${cfg.r + cfg.w} is not more than N = ${cfg.n}: a read can miss the latest write.`,
    "not-available": `With one replica down, ${cfg.w > cfg.n - 1 ? "writes" : "reads"} can't reach a quorum of ${Math.max(cfg.w, cfg.r)}.`,
  }[outcome];
  DTA.session.attempt({ outcome, correct: ok, detail: { ...cfg } });
  if (ok) {
    DTAKit.celebrate($("check"));
    DTA.session.complete({ outcome: "correct" });
  } else DTAKit.shake($("check"));
}

$("n").addEventListener("input", (e) => ((cfg.n = Number(e.target.value)), reset()));
$("w").addEventListener("input", (e) => ((cfg.w = Number(e.target.value)), render()));
$("r").addEventListener("input", (e) => ((cfg.r = Number(e.target.value)), render()));
$("write").addEventListener("click", write);
$("read").addEventListener("click", read);
$("check").addEventListener("click", check);
$("reset").addEventListener("click", reset);
DTA.session.onHint(() => DTAKit.highlight("#rule"));

DTA.onProps((p) => {
  P = p || {};
  cfg.n = P.goal ? 3 : Number(P.n) === 5 ? 5 : 3;
  cfg.w = Number(P.w) || 1;
  cfg.r = Number(P.r) || 1;
  $("n").value = cfg.n;
  $("w").value = cfg.w;
  $("r").value = cfg.r;
  $("n-wrap").hidden = Boolean(P.goal);
  $("goal").hidden = !P.goal;
  $("check").hidden = !P.goal;
  reset();
});
