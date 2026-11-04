// A queue between the order service and its workers. Orders arrive at 10/s; each worker
// handles 5/s. A dinner rush adds 600 orders at t = 5 s. A poison message can block a worker.
// props: { workers, poison, dlq, goal: { deadline } }
// Session outcomes: correct, poison-blocks, backlog-grows, too-many.

const BASE = 10;        // orders per second
const PER_WORKER = 5;   // messages per second per worker
const SPIKE = 600;
const SPIKE_AT = 5;
const DURATION = 90;
const DLQ_AFTER = 3;    // seconds of retries before the poison message is dead-lettered

const $ = (id) => document.getElementById(id);
let P = {};
const cfg = { workers: 3, poison: false, dlq: false };
let sim = null;
let timer = null;

function fresh() {
  return { t: 0, batches: [], depth: 0, done: 0, dead: 0, history: [], poisonStuck: cfg.poison, spiked: false, drainedAt: null };
}

function step(s, autoSpike) {
  if (autoSpike && s.t === SPIKE_AT) addSpike(s);
  s.batches.push({ t: s.t, n: BASE });
  s.depth += BASE;
  if (s.poisonStuck && cfg.dlq && s.t >= DLQ_AFTER) {
    s.poisonStuck = false;
    s.dead++;
  }
  let capacity = (cfg.workers - (s.poisonStuck ? 1 : 0)) * PER_WORKER;
  while (capacity > 0 && s.batches.length) {
    const b = s.batches[0];
    const take = Math.min(b.n, capacity);
    b.n -= take;
    capacity -= take;
    s.depth -= take;
    s.done += take;
    if (!b.n) s.batches.shift();
  }
  if (s.spiked && s.drainedAt === null && s.depth === 0) s.drainedAt = s.t;
  s.history.push(s.depth);
  s.t++;
}
function addSpike(s) {
  s.batches.push({ t: s.t, n: SPIKE });
  s.depth += SPIKE;
  s.spiked = true;
}

function render() {
  $("workers-out").textContent = `${cfg.workers} × ${PER_WORKER}/s = ${cfg.workers * PER_WORKER} msg/s`;
  $("clock").textContent = `t = ${sim.t} s`;
  const max = Math.max(200, ...sim.history);
  const chart = $("chart");
  chart.replaceChildren(
    ...sim.history.slice(-DURATION).map((d) => {
      const bar = document.createElement("span");
      bar.style.height = `${(d / max) * 100}%`;
      if (d > 300) bar.className = "over";
      return bar;
    }),
  );
  $("depth").textContent = sim.depth;
  const wb = $("worker-box");
  wb.replaceChildren();
  for (let i = 0; i < cfg.workers; i++) {
    const w = document.createElement("span");
    w.className = "worker" + (i === 0 && sim.poisonStuck ? " stuck" : sim.depth === 0 && sim.t > 0 ? " idle" : "");
    w.title = i === 0 && sim.poisonStuck ? "stuck retrying the poison message" : "worker";
    wb.appendChild(w);
  }
  $("q").textContent = sim.depth;
  $("age").textContent = `${sim.batches.length ? sim.t - sim.batches[0].t : 0} s`;
  $("done").textContent = sim.done;
  $("dl").textContent = sim.dead;
  $("note").textContent = note();
}

function note() {
  if (sim.poisonStuck && sim.t > DLQ_AFTER) return "One worker is stuck retrying a message that can never succeed. Without a dead-letter queue it will retry forever.";
  if (sim.spiked && sim.depth > 0) return `The rush is waiting in the queue instead of crashing the service. Workers drain ${cfg.workers * PER_WORKER - BASE - (sim.poisonStuck ? PER_WORKER : 0)} extra msg/s beyond the steady 10/s.`;
  if (sim.spiked && sim.depth === 0) return `Backlog drained${sim.drainedAt !== null ? ` at t = ${sim.drainedAt} s` : ""}. The queue turned a spike into a delay instead of an outage.`;
  if (cfg.workers * PER_WORKER < BASE) return "Workers are slower than arrivals: the queue grows forever. Watch the oldest message's age.";
  return "Orders arrive at 10/s. Press Run, then hit the dinner rush.";
}

function stop() {
  clearInterval(timer);
  timer = null;
  $("run").textContent = sim && sim.t >= DURATION ? "Run again" : "Run 90 seconds";
}
function reset() {
  stop();
  sim = fresh();
  $("verdict").textContent = "";
  render();
}
function run() {
  if (timer) return stop();
  if (sim.t >= DURATION) reset();
  $("run").textContent = "Pause";
  timer = setInterval(() => {
    step(sim, Boolean(P.goal));
    render();
    if (sim.t >= DURATION) {
      stop();
      if (P.goal) judge();
    }
  }, 90);
}

function minWorkers(deadline) {
  // spare capacity must clear the spike within the deadline
  return Math.ceil((BASE + SPIKE / deadline) / PER_WORKER);
}
function judge() {
  const g = P.goal;
  const deadline = SPIKE_AT + g.deadline;
  let outcome = "correct";
  if (cfg.poison && !cfg.dlq) outcome = "poison-blocks";
  else if (sim.drainedAt === null || sim.drainedAt > deadline) outcome = "backlog-grows";
  else if (cfg.workers > minWorkers(g.deadline)) outcome = "too-many";
  const ok = outcome === "correct";
  const v = $("verdict");
  v.className = "verdict " + (ok ? "ok" : "bad");
  v.textContent = {
    correct: `Drained at t = ${sim.drainedAt} s with ${cfg.workers} workers.`,
    "poison-blocks": "A worker is still stuck on the poison message, and it always will be.",
    "backlog-grows": sim.drainedAt === null ? "The backlog never cleared." : `Drained at t = ${sim.drainedAt} s, after the deadline (t = ${deadline} s).`,
    "too-many": `It works, but ${cfg.workers} workers is more than you need.`,
  }[outcome];
  DTA.session.attempt({ outcome, correct: ok, detail: { ...cfg, drainedAt: sim.drainedAt } });
  if (ok) {
    DTAKit.celebrate($("run"));
    DTA.session.complete({ outcome: "correct" });
  }
}

$("workers").addEventListener("input", (e) => ((cfg.workers = Number(e.target.value)), reset()));
$("poison").addEventListener("change", (e) => ((cfg.poison = e.target.checked), reset()));
$("dlq").addEventListener("change", (e) => ((cfg.dlq = e.target.checked), reset()));
$("run").addEventListener("click", run);
$("spike").addEventListener("click", () => {
  addSpike(sim);
  render();
  DTAKit.pulse(".queue");
});
$("reset").addEventListener("click", reset);
DTA.session.onHint(() => DTAKit.highlight(".controls"));

DTA.onProps((p) => {
  P = p || {};
  cfg.workers = Number(P.workers) || 3;
  cfg.poison = Boolean(P.poison);
  cfg.dlq = Boolean(P.dlq);
  if (P.goal) {
    cfg.poison = true;
    $("poison").disabled = true;
    $("goal").hidden = false;
    $("goal-text").textContent = `A rush of ${SPIKE} orders lands at t = ${SPIKE_AT} s on top of the steady 10/s, and a poison message is stuck in the queue. Clear the backlog within ${P.goal.deadline} s of the rush, using as few workers as possible.`;
  }
  $("spike").hidden = Boolean(P.goal);
  $("workers").value = cfg.workers;
  $("poison").checked = cfg.poison;
  $("dlq").checked = cfg.dlq;
  reset();
});
