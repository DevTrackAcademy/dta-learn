// Token bucket: tokens refill at `rate` per second up to `capacity`; each request spends one.
// props: { capacity, rate, goal: true }
// Session outcomes: correct, blocks-real-user, scraper-gets-through, starves-real-user.

const $ = (id) => document.getElementById(id);
let P = {};
const cfg = { capacity: 5, rate: 2 };
let tokens = 5;
let last = performance.now();
let ok = 0;
let no = 0;
let botTimer = null;
let tickTimer = null;
const log = [];

function refill(now) {
  tokens = Math.min(cfg.capacity, tokens + ((now - last) / 1000) * cfg.rate);
  last = now;
}
function request(label) {
  refill(performance.now());
  const allowed = tokens >= 1;
  if (allowed) {
    tokens -= 1;
    ok++;
  } else no++;
  const wait = allowed ? 0 : Math.ceil(((1 - tokens) / cfg.rate) * 1000);
  log.unshift({ cls: allowed ? "ok" : "no", text: `${label}: ${allowed ? "200 OK" : `429 · Retry-After ${wait} ms`}` });
  log.length = Math.min(log.length, 8);
  render();
}

function render() {
  refill(performance.now());
  $("cap-out").textContent = `${cfg.capacity} tokens`;
  $("rate-out").textContent = `${cfg.rate} / second`;
  $("tokens").textContent = `${tokens.toFixed(1)} / ${cfg.capacity} tokens`;
  const b = $("bucket");
  b.replaceChildren();
  const whole = Math.floor(tokens);
  for (let i = 0; i < whole; i++) b.appendChild(Object.assign(document.createElement("span"), { className: "token" }));
  if (tokens - whole > 0.05) b.appendChild(Object.assign(document.createElement("span"), { className: "token part" }));
  $("log").replaceChildren(...log.map((l) => Object.assign(document.createElement("li"), { className: l.cls, textContent: l.text })));
  $("ok").textContent = ok;
  $("no").textContent = no;
  $("note").textContent = botTimer
    ? `The scraper sends 10 requests per second, but only ${cfg.rate} tokens arrive per second, so most of its requests get 429.`
    : "A full bucket allows a burst of up to capacity requests at once. After that, requests are allowed only as fast as tokens refill.";
}

function reset() {
  stopBot();
  tokens = cfg.capacity;
  last = performance.now();
  ok = no = 0;
  log.length = 0;
  $("verdict").textContent = "";
  render();
}
function stopBot() {
  clearInterval(botTimer);
  botTimer = null;
  $("bot").textContent = "Start the scraper";
}

// ── goal: simulate 30 s for both clients against the current settings ──
function simulate(arrivals) {
  let t0 = 0;
  let tk = cfg.capacity;
  let allowed = 0;
  for (const t of arrivals) {
    tk = Math.min(cfg.capacity, tk + (t - t0) * cfg.rate);
    t0 = t;
    if (tk >= 1) {
      tk -= 1;
      allowed++;
    }
  }
  return allowed;
}
function judge() {
  const user = [0, 0, 0, 0, 0, 0];
  for (let s = 1; s <= 29; s++) user.push(s);
  const scraper = [];
  for (let i = 0; i < 300; i++) scraper.push(i / 10);
  const userOk = simulate(user);
  const botRate = simulate(scraper) / 30;
  let outcome = "correct";
  if (cfg.capacity < 6) outcome = "blocks-real-user";
  else if (userOk < user.length) outcome = "starves-real-user";
  else if (botRate > 3) outcome = "scraper-gets-through";
  const good = outcome === "correct";
  const v = $("verdict");
  v.className = "verdict " + (good ? "ok" : "bad");
  v.textContent = {
    correct: `User: ${userOk}/${user.length} allowed. Scraper: ${botRate.toFixed(1)} req/s.`,
    "blocks-real-user": `The user's opening burst of 6 hits a bucket that only holds ${cfg.capacity}.`,
    "starves-real-user": `The user had ${user.length - userOk} requests rejected.`,
    "scraper-gets-through": `The scraper still gets ${botRate.toFixed(1)} req/s.`,
  }[outcome];
  DTA.session.attempt({ outcome, correct: good, detail: { ...cfg, userOk, botRate } });
  if (good) {
    DTAKit.celebrate($("test"));
    DTA.session.complete({ outcome: "correct" });
  } else DTAKit.shake($("test"));
}

$("cap").addEventListener("input", (e) => ((cfg.capacity = Number(e.target.value)), reset()));
$("rate").addEventListener("input", (e) => ((cfg.rate = Number(e.target.value)), reset()));
$("one").addEventListener("click", () => request("you"));
$("burst").addEventListener("click", () => {
  for (let i = 0; i < 10; i++) request(`burst #${i + 1}`);
});
$("bot").addEventListener("click", () => {
  if (botTimer) return stopBot(), render();
  $("bot").textContent = "Stop the scraper";
  botTimer = setInterval(() => request("scraper"), 100);
});
$("reset").addEventListener("click", reset);
$("test").addEventListener("click", judge);
DTA.session.onHint(() => DTAKit.highlight(".controls"));
tickTimer = setInterval(() => {
  if (!botTimer) render();
}, 250);

DTA.onProps((p) => {
  P = p || {};
  cfg.capacity = Number(P.capacity) || 5;
  cfg.rate = Number(P.rate) || 2;
  $("cap").value = cfg.capacity;
  $("rate").value = cfg.rate;
  $("goal").hidden = !P.goal;
  $("test").hidden = !P.goal;
  reset();
});
