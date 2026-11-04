// Scale up vs scale out. Article mode: explore. Session mode (props.goal): size a fleet for a peak.
// props: { qps, mode: "up" | "out", servers, goal: { qps, maxUtil } }
// Session outcomes: correct, scale-up-ceiling, spof, overloaded, no-headroom, too-many.

const SIZES = [
  { name: "small", qps: 2000, cost: 60 },
  { name: "medium", qps: 5000, cost: 180 },
  { name: "large", qps: 10000, cost: 480 },
  { name: "x-large", qps: 18000, cost: 1100 },
  { name: "biggest there is", qps: 25000, cost: 2600 },
];
const PER_SERVER = 4000; // a commodity server in "scale out" mode
const PER_SERVER_COST = 140;

const $ = (id) => document.getElementById(id);
const S = { mode: "out", qps: 12000, size: 1, count: 4, failed: false };
let P = {};

function capacityPerBox() {
  return S.mode === "up" ? SIZES[S.size].qps : PER_SERVER;
}
function liveBoxes() {
  const n = S.mode === "up" ? 1 : S.count;
  return Math.max(0, n - (S.failed ? 1 : 0));
}
function model() {
  const live = liveBoxes();
  const cap = live * capacityPerBox();
  const util = cap ? S.qps / cap : Infinity;
  const dropped = cap >= S.qps ? 0 : 1 - cap / S.qps;
  const lat = util >= 1 ? null : Math.round(40 / (1 - Math.min(util, 0.98)));
  const cost = S.mode === "up" ? SIZES[S.size].cost : S.count * PER_SERVER_COST;
  return { live, util, dropped, lat, cost };
}

function render() {
  const m = model();
  for (const b of document.querySelectorAll(".mode")) b.setAttribute("aria-pressed", String(b.dataset.mode === S.mode));
  $("size-wrap").hidden = S.mode !== "up";
  $("count-wrap").hidden = S.mode !== "out";
  $("qps-out").textContent = `${S.qps.toLocaleString("en-IN")} req/s`;
  $("size-out").textContent = `${SIZES[S.size].name} · ${SIZES[S.size].qps.toLocaleString("en-IN")} req/s`;
  $("count-out").textContent = `${S.count} × ${PER_SERVER.toLocaleString("en-IN")} req/s`;

  const farm = $("farm");
  farm.replaceChildren();
  if (S.mode === "out") {
    const lb = document.createElement("span");
    lb.className = "lb";
    lb.textContent = "LB";
    farm.appendChild(lb);
  }
  const total = S.mode === "up" ? 1 : S.count;
  for (let i = 0; i < total; i++) {
    const dead = S.failed && i === 0;
    const box = document.createElement("div");
    box.className = "server" + (dead ? " dead" : "") + (S.mode === "up" ? (S.size >= 3 ? " huge" : S.size >= 1 ? " big" : "") : "");
    const u = dead ? 0 : Math.min(m.util, 1);
    const fill = document.createElement("div");
    fill.className = "fill" + (m.util >= 1 ? " hot" : m.util > 0.7 ? " warn" : "");
    fill.style.height = `${Math.round(u * 100)}%`;
    const pct = document.createElement("span");
    pct.className = "pct";
    pct.textContent = dead ? "" : m.util === Infinity ? "–" : `${Math.round(Math.min(m.util, 9.99) * 100)}%`;
    box.append(fill, pct);
    box.setAttribute("aria-label", dead ? "failed server" : `server at ${pct.textContent} utilisation`);
    farm.appendChild(box);
  }

  $("util").textContent = m.util === Infinity ? "no servers" : `${Math.round(m.util * 100)}%`;
  $("lat").textContent = m.lat === null ? "timeouts" : `${m.lat} ms`;
  $("drop").textContent = `${Math.round(m.dropped * 100)}%`;
  $("cost").textContent = `$${m.cost.toLocaleString("en-US")}`;
  const st = $("status");
  st.className = "dk-chip" + (m.dropped > 0 ? " bad" : m.util > 0.7 ? " warn" : "");
  st.textContent = m.dropped > 0 ? "OVERLOADED" : m.util > 0.7 ? "RUNNING HOT" : "OK";
  $("kill").textContent = S.failed ? "Repair the server" : "Fail a server";
  $("note").textContent = note(m);
}

function note(m) {
  if (S.mode === "up") {
    if (S.failed) return "The only server died, so the whole site is down. Scaling up keeps a single point of failure.";
    if (S.qps > SIZES[4].qps) return "Even the biggest machine you can buy can't take this load. Scaling up has a hardware ceiling.";
    return "One bigger box: no code changes and nothing to coordinate. But cost climbs faster than capacity, and there's still one point of failure.";
  }
  if (S.failed && m.dropped > 0) return "One server died and the others can't absorb its share. That's why you provision headroom.";
  if (S.failed) return "A server died, the load balancer moved its traffic, and users didn't notice. That only works because the servers are stateless.";
  if (m.util > 0.7) return "Running above ~70%: latency climbs steeply as servers approach 100%, and there's no room to lose a machine.";
  return "Identical, stateless servers behind a load balancer. Add more as traffic grows, and lose any one of them safely.";
}

// ── session goal ──
function minServers(g) {
  const byHeadroom = Math.ceil(g.qps / (PER_SERVER * (g.maxUtil / 100)));
  const bySurvival = Math.ceil(g.qps / PER_SERVER) + 1;
  return Math.max(2, byHeadroom, bySurvival);
}
function verdict(ok, outcome, text) {
  const v = $("verdict");
  v.textContent = text;
  v.className = "verdict " + (ok ? "ok" : "bad");
  DTA.session.attempt({ outcome, correct: ok, detail: { mode: S.mode, servers: S.count, size: S.size } });
  if (ok) {
    DTAKit.celebrate($("check"));
    DTA.session.complete({ outcome: "correct" });
  } else DTAKit.shake($("check"));
}
function check() {
  const g = P.goal;
  if (S.mode === "up") {
    if (g.qps > SIZES[S.size].qps) return verdict(false, "scale-up-ceiling", "That box can't serve the peak.");
    return verdict(false, "spof", "It serves the peak, but if this one server fails the site is down.");
  }
  const util = g.qps / (S.count * PER_SERVER);
  const afterFailure = g.qps / ((S.count - 1) * PER_SERVER);
  if (util > 1) return verdict(false, "overloaded", "The fleet can't serve the peak: requests are dropped.");
  if (util * 100 > g.maxUtil || afterFailure > 1 || S.count < 2) return verdict(false, "no-headroom", `Servers run at ${Math.round(util * 100)}%. Lose one and the rest are overloaded.`);
  if (S.count > minServers(g)) return verdict(false, "too-many", "Safe, but you're paying for more servers than the goal needs.");
  return verdict(true, "correct", `${S.count} servers: ${Math.round(util * 100)}% busy, and still fine if one fails.`);
}

function wire() {
  for (const b of document.querySelectorAll(".mode"))
    b.addEventListener("click", () => {
      S.mode = b.dataset.mode;
      S.failed = false;
      render();
    });
  $("qps").addEventListener("input", (e) => ((S.qps = Number(e.target.value)), render()));
  $("size").addEventListener("input", (e) => ((S.size = Number(e.target.value)), render()));
  $("count").addEventListener("input", (e) => ((S.count = Number(e.target.value)), render()));
  $("kill").addEventListener("click", () => {
    S.failed = !S.failed;
    render();
    DTAKit.pulse("#farm");
  });
  $("check").addEventListener("click", check);
  DTA.session.onHint(() => DTAKit.highlight("#count-wrap"));
}

DTA.onProps((props) => {
  P = props || {};
  S.mode = P.mode === "up" ? "up" : "out";
  S.count = Number(P.servers) || S.count;
  S.qps = Number(P.qps) || S.qps;
  if (P.goal) {
    S.qps = P.goal.qps;
    S.count = 1;
    $("goal").hidden = false;
    $("goal-text").textContent = `Serve ${P.goal.qps.toLocaleString("en-IN")} req/s at peak. Keep every server at or below ${P.goal.maxUtil}% busy, survive one server failing, and use as few servers as possible.`;
    $("qps").disabled = true;
    $("check").hidden = false;
  }
  $("qps").value = S.qps;
  $("size").value = S.size;
  $("count").value = S.count;
  render();
});
wire();
