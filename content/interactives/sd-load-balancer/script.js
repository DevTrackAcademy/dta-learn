// Load balancer simulator: round robin vs least connections, with and without health checks.
// One request arrives every 100 ms. Every 4th request is slow (40 ticks), the rest take 3 ticks.
// props: { algo: "rr" | "least", health: bool, goal: bool }
// Session outcomes (goal mode): correct, no-health-checks, round-robin-piles-up.

const NAMES = ["s1", "s2", "s3", "s4"];
const TICKS = 120;          // a run lasts 12 s
const CRASH_AT = 30;        // goal mode: s2 crashes at 3 s
const PROBE_EVERY = 5;      // health check every 0.5 s
const EJECT_AFTER = 2;      // failed probes before ejection
const LIMIT = 8;            // goal: max open requests per server

const $ = (id) => document.getElementById(id);
let P = {};
let algo = "rr";
let health = false;
let sim = null;
let timer = null;

function fresh() {
  return {
    t: 0,
    rr: -1,
    served: 0,
    failed: 0,
    peak: 0,
    lastFailT: -1,
    last: null,
    servers: NAMES.map((name) => ({ name, dead: false, ejected: false, probeFails: 0, active: [] })),
  };
}

function pick(s) {
  const pool = s.servers.filter((x) => !(health && x.ejected));
  if (!pool.length) return null;
  if (algo === "least") {
    return pool.reduce((best, x) => (x.active.length < best.active.length ? x : best), pool[0]);
  }
  const all = s.servers;
  for (let k = 1; k <= all.length; k++) {
    const i = (s.rr + k) % all.length;
    if (pool.includes(all[i])) {
      s.rr = i;
      return all[i];
    }
  }
  return null;
}

function step(s, crashAt) {
  if (crashAt !== null && s.t === crashAt) s.servers[1].dead = true;
  // finish work
  for (const x of s.servers) {
    x.active = x.active.map((r) => r - 1).filter((r) => r > 0);
    if (x.dead) x.active = [];
  }
  // health checks
  if (health && s.t % PROBE_EVERY === 0) {
    for (const x of s.servers) {
      x.probeFails = x.dead ? x.probeFails + 1 : 0;
      x.ejected = x.probeFails >= EJECT_AFTER;
    }
  }
  // one new request
  const duration = s.t % 4 === 3 ? 40 : 3;
  const target = pick(s);
  if (!target || target.dead) {
    s.failed++;
    s.lastFailT = s.t;
    s.last = target ? target.name : null;
  } else {
    target.active.push(duration);
    s.served++;
    s.last = target.name;
  }
  for (const x of s.servers) s.peak = Math.max(s.peak, x.active.length);
  s.t++;
}

function render() {
  const box = $("servers");
  box.replaceChildren();
  for (const x of sim.servers) {
    const row = document.createElement("div");
    row.className = "srv" + (x.dead ? " dead" : "") + (health && x.ejected ? " ejected" : "") + (sim.last === x.name ? " flash" : "");
    const n = x.active.length;
    row.innerHTML = `<span class="name">${x.name}</span><div class="track"><div class="fill ${n > LIMIT ? "hot" : n > 5 ? "warn" : ""}" style="width:${Math.min(100, (n / 12) * 100)}%"></div><span class="num">${n}</span></div><span class="state">${x.dead ? (health && x.ejected ? "ejected" : "DOWN") : "healthy"}</span>`;
    box.appendChild(row);
  }
  $("clock").textContent = `t = ${(sim.t / 10).toFixed(1)} s`;
  $("last").textContent = sim.last ? `→ ${sim.last}` : "→";
  $("served").textContent = sim.served;
  $("failed").textContent = sim.failed;
  $("peak").textContent = sim.peak;
  for (const b of document.querySelectorAll(".algo")) b.setAttribute("aria-pressed", String(b.dataset.algo === algo));
  $("note").textContent = note();
}

function note() {
  const dead = sim.servers[1].dead;
  if (dead && !health && algo === "least") return "s2 is down and has zero open requests, so least connections thinks it's the least busy server and sends it almost everything. Without health checks, a smarter algorithm makes failures worse.";
  if (dead && !health) return "s2 is down, but nothing told the load balancer. It keeps sending s2 its share of traffic, and every one of those requests fails.";
  if (dead && health) return sim.servers[1].ejected ? "Health checks failed twice, so s2 was ejected. Traffic now goes only to healthy servers." : "s2 just crashed. The next health checks will notice…";
  if (algo === "rr" && sim.peak > LIMIT) return "Round robin hands out requests in turn and ignores how busy a server is. Here the slow requests keep landing on the same server and pile up.";
  if (algo === "least") return "Least connections sends each request to the server with the fewest open requests, so slow requests spread out.";
  return "Requests arrive every 100 ms. Watch how many each server has open.";
}

function stop() {
  clearInterval(timer);
  timer = null;
  $("play").textContent = sim && sim.t >= TICKS ? "Run again" : "Run";
}

function run() {
  if (timer) return stop();
  if (sim.t >= TICKS) reset();
  $("play").textContent = "Pause";
  timer = setInterval(() => {
    step(sim, P.goal ? CRASH_AT : null);
    render();
    if (sim.t >= TICKS) {
      stop();
      if (P.goal) judge();
    }
  }, 60);
}

function reset() {
  stop();
  sim = fresh();
  $("verdict").textContent = "";
  render();
}

function judge() {
  const v = $("verdict");
  const failingLate = sim.lastFailT > CRASH_AT + 15;
  let outcome = "correct";
  if (!health || failingLate) outcome = "no-health-checks";
  else if (sim.peak > LIMIT) outcome = "round-robin-piles-up";
  const ok = outcome === "correct";
  v.className = "verdict " + (ok ? "ok" : "bad");
  v.textContent = ok
    ? `Peak ${sim.peak} open on one server, and failures stopped within a second of the crash.`
    : outcome === "no-health-checks"
      ? `${sim.failed} requests failed: traffic kept going to the dead server.`
      : `A server reached ${sim.peak} open requests: the slow ones piled up.`;
  DTA.session.attempt({ outcome, correct: ok, detail: { algo, health, peak: sim.peak, failed: sim.failed } });
  if (ok) {
    DTAKit.celebrate($("play"));
    DTA.session.complete({ outcome: "correct" });
  }
}

for (const b of document.querySelectorAll(".algo"))
  b.addEventListener("click", () => {
    algo = b.dataset.algo;
    reset();
  });
$("health").addEventListener("change", (e) => {
  health = e.target.checked;
  reset();
});
$("play").addEventListener("click", run);
$("reset").addEventListener("click", reset);
$("kill").addEventListener("click", () => {
  sim.servers[1].dead = !sim.servers[1].dead;
  sim.servers[1].probeFails = 0;
  sim.servers[1].ejected = false;
  $("kill").textContent = sim.servers[1].dead ? "Repair s2" : "Crash s2";
  render();
});
DTA.session.onHint(() => DTAKit.highlight(".dk-row[role=group]"));

DTA.onProps((p) => {
  P = p || {};
  algo = P.algo === "least" ? "least" : "rr";
  health = Boolean(P.health);
  $("health").checked = health;
  $("kill").hidden = Boolean(P.goal);
  $("goal").hidden = !P.goal;
  reset();
});
