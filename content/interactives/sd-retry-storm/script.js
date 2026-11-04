// Retry storms and metastable failure. Users send 100 req/s; the DB can serve 150/s.
// The DB is down from t = 10 s to t = 20 s. Each layer retries failed calls; retries multiply
// across layers. If retry traffic stays above capacity after the outage, the DB never recovers.
// props: { layers, retries, jitter, budget, breaker, goal: true }
// Session outcomes: correct, storm, no-retries.

const BASE = 100;
const CAP = 150;
const OUT_FROM = 10;
const OUT_TO = 20;
const T = 45;
const HOPS = ["mobile app", "API gateway", "order service", "pricing service"];

const $ = (id) => document.getElementById(id);
let P = {};
const cfg = { layers: 3, retries: 2, jitter: false, budget: false, breaker: false };
let series = [];
let shown = 0;
let timer = null;

// attempts per call at one layer when a fraction f of calls fail
function perLayer(f) {
  let a = 0;
  for (let k = 0; k <= cfg.retries; k++) a += Math.pow(f, k);
  return cfg.budget ? Math.min(a, 1.1) : a;
}
function simulate() {
  const out = [];
  let f = 0;
  let open = false;
  for (let t = 0; t < T; t++) {
    const cap = t >= OUT_FROM && t < OUT_TO ? 0 : CAP;
    let load;
    if (cfg.breaker && open) {
      load = BASE * 0.05; // a few probe calls; everything else fails fast
    } else {
      load = BASE * Math.pow(perLayer(f), cfg.layers) * (cfg.jitter ? 1 : 1.3); // synchronized retries arrive in waves
    }
    const nf = load > cap ? 1 - cap / load : 0;
    if (cfg.breaker) open = open ? nf > 0 : nf > 0.5;
    f = cfg.breaker && open ? 1 : nf;
    out.push({ t, load, cap, fail: nf });
  }
  return out;
}
const worstCase = () => (cfg.budget ? Math.pow(1.1, cfg.layers) : Math.pow(cfg.retries + 1, cfg.layers));

function render() {
  $("layers-out").textContent = cfg.layers;
  $("retries-out").textContent = cfg.retries;
  $("amp").textContent = `worst case: ${worstCase() < 10 ? worstCase().toFixed(1) : Math.round(worstCase())}× DB calls per user request`;
  const chain = $("chain");
  chain.replaceChildren();
  HOPS.forEach((h, i) => {
    chain.appendChild(Object.assign(document.createElement("span"), { className: "hop" + (i < cfg.layers && cfg.retries ? " retry" : ""), textContent: h + (i < cfg.layers && cfg.retries ? ` ×${cfg.retries + 1}` : "") }));
    chain.appendChild(document.createTextNode("→"));
  });
  chain.appendChild(Object.assign(document.createElement("span"), { className: "hop db", textContent: "database" }));

  const svg = $("chart");
  const NS = "http://www.w3.org/2000/svg";
  svg.replaceChildren();
  const max = Math.max(400, ...series.map((p) => p.load));
  const x = (t) => (t / (T - 1)) * 400;
  const y = (v) => 150 - (Math.min(v, max) / max) * 140;
  const rect = document.createElementNS(NS, "rect");
  Object.entries({ x: x(OUT_FROM), y: 0, width: x(OUT_TO) - x(OUT_FROM), height: 150, fill: "#ffd6dd" }).forEach(([k, v]) => rect.setAttribute(k, v));
  svg.appendChild(rect);
  const cap = document.createElementNS(NS, "line");
  Object.entries({ x1: 0, x2: 400, y1: y(CAP), y2: y(CAP), stroke: "#1B1F3B", "stroke-width": 2, "stroke-dasharray": "6 4" }).forEach(([k, v]) => cap.setAttribute(k, v));
  svg.appendChild(cap);
  const pts = series.slice(0, shown).map((p) => `${x(p.t)},${y(p.load)}`).join(" ");
  if (pts) {
    const line = document.createElementNS(NS, "polyline");
    Object.entries({ points: pts, fill: "none", stroke: "#FF6B35", "stroke-width": 3, "stroke-linejoin": "round" }).forEach(([k, v]) => line.setAttribute(k, v));
    svg.appendChild(line);
  }
  $("note").textContent = note();
}

function recovered() {
  return series.length && series[T - 1].fail === 0;
}
function note() {
  if (shown < T) return shown ? "The database is down: every call fails, and every layer retries…" : `Users send ${BASE} req/s; the database can serve ${CAP}/s. Press Run: it goes down for 10 s.`;
  if (!cfg.retries) return "No retries: the outage hurts while it lasts, and the system recovers at once. But real systems need some retries for blips.";
  if (recovered()) {
    if (cfg.breaker) return "The breaker opened, so the database got only a trickle of probe calls while it recovered, then traffic resumed.";
    return "The database came back and recovered: retry traffic stayed below its capacity.";
  }
  return "The outage ended, but the database never recovered: retries keep the load above capacity, so calls fail, which causes more retries. This is a metastable failure.";
}

function stop() {
  clearInterval(timer);
  timer = null;
}
function reset() {
  stop();
  series = simulate();
  shown = 0;
  $("verdict").textContent = "";
  render();
}
function run() {
  reset();
  timer = setInterval(() => {
    shown++;
    render();
    if (shown >= T) {
      stop();
      if (P.goal) judge();
    }
  }, 70);
}
function judge() {
  let outcome = "correct";
  if (!cfg.retries) outcome = "no-retries";
  else if (!recovered()) outcome = "storm";
  const ok = outcome === "correct";
  const v = $("verdict");
  v.className = "verdict " + (ok ? "ok" : "bad");
  v.textContent = { correct: "Recovered after the outage, with retries still in place.", storm: "The database is still drowning in retries.", "no-retries": "It recovers, but with zero retries every blip becomes a user-facing error." }[outcome];
  DTA.session.attempt({ outcome, correct: ok, detail: { ...cfg } });
  if (ok) {
    DTAKit.celebrate($("run"));
    DTA.session.complete({ outcome: "correct" });
  }
}

for (const id of ["layers", "retries"]) $(id).addEventListener("input", (e) => ((cfg[id] = Number(e.target.value)), reset()));
for (const id of ["jitter", "budget", "breaker"]) $(id).addEventListener("change", (e) => ((cfg[id] = e.target.checked), reset()));
$("run").addEventListener("click", run);
$("reset").addEventListener("click", reset);
DTA.session.onHint(() => DTAKit.highlight(".toggles"));

DTA.onProps((p) => {
  P = p || {};
  for (const k of ["layers", "retries"]) if (Number.isFinite(P[k])) cfg[k] = P[k];
  for (const k of ["jitter", "budget", "breaker"]) cfg[k] = Boolean(P[k]);
  $("layers").value = cfg.layers;
  $("retries").value = cfg.retries;
  for (const k of ["jitter", "budget", "breaker"]) $(k).checked = cfg[k];
  $("goal").hidden = !P.goal;
  reset();
});
