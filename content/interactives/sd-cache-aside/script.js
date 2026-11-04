// Cache-aside simulator: 20 menu items with skewed popularity, an LRU cache with a TTL,
// and occasional price changes. Same random sequence every run, so results are comparable.
// props: { size, ttl (index into TTLS), invalidate, goal: { hitRate, maxSize } }
// Session outcomes: correct, stale-reads, low-hit-rate, too-big.

const KEYS = 20;
const REQUESTS = 400;
const WRITE_EVERY = 12;                      // every 12th request is a price change
const TTLS = [0, 5, 20, 50, 100, 200, Infinity]; // in requests
const TTL_LABEL = ["no caching", "5 req", "20 req", "50 req", "100 req", "200 req", "forever"];

const $ = (id) => document.getElementById(id);
let P = {};
const cfg = { size: 6, ttl: 3, invalidate: false };
let sim = null;
let timer = null;

function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Zipf-like popularity: item 0 is the biryani everyone orders.
const WEIGHTS = Array.from({ length: KEYS }, (_, i) => 1 / Math.pow(i + 1, 1.7));
const TOTAL_W = WEIGHTS.reduce((a, b) => a + b, 0);
function popular(r) {
  let x = r * TOTAL_W;
  for (let i = 0; i < KEYS; i++) {
    x -= WEIGHTS[i];
    if (x <= 0) return i;
  }
  return KEYS - 1;
}

function fresh() {
  return { t: 0, rand: mulberry32(42), db: Array.from({ length: KEYS }, () => 1), cache: new Map(), hits: 0, reads: 0, dbReads: 0, stale: 0, log: [], lastKey: null, lastKind: "" };
}

function step(s) {
  const ttl = TTLS[cfg.ttl];
  const t = s.t++;
  if (t % WRITE_EVERY === WRITE_EVERY - 1) {
    const k = Math.floor(s.rand() * 6); // price changes hit the popular items
    s.db[k]++;
    if (cfg.invalidate) s.cache.delete(k);
    s.lastKey = k;
    s.lastKind = "write";
    s.log.unshift({ cls: "write", text: `PUT item${k} price v${s.db[k]}${cfg.invalidate ? " · cache key deleted" : ""}` });
  } else {
    const k = popular(s.rand());
    s.reads++;
    const e = s.cache.get(k);
    if (e && t < e.expires && cfg.size > 0) {
      s.cache.delete(k);
      s.cache.set(k, e); // most recently used
      s.hits++;
      const stale = e.version !== s.db[k];
      if (stale) s.stale++;
      s.lastKind = stale ? "stale" : "hit";
      s.log.unshift({ cls: stale ? "stale" : "hit", text: `GET item${k} HIT${stale ? ` · STALE v${e.version}, DB has v${s.db[k]}` : ""}` });
    } else {
      if (e) s.cache.delete(k);
      s.dbReads++;
      if (cfg.size > 0 && ttl > 0) {
        s.cache.set(k, { version: s.db[k], expires: t + ttl });
        while (s.cache.size > cfg.size) s.cache.delete(s.cache.keys().next().value); // evict LRU
      }
      s.lastKind = "new";
      s.log.unshift({ cls: "miss", text: `GET item${k} MISS → DB` });
    }
    s.lastKey = k;
  }
  s.log.length = Math.min(s.log.length, 7);
}

function render() {
  $("size-out").textContent = `${cfg.size} item${cfg.size === 1 ? "" : "s"}`;
  $("ttl-out").textContent = TTL_LABEL[cfg.ttl];
  const slots = $("slots");
  slots.replaceChildren();
  const entries = [...sim.cache.entries()].reverse(); // most recent first
  for (let i = 0; i < Math.max(cfg.size, 1); i++) {
    const d = document.createElement("div");
    const e = entries[i];
    d.className = "slot";
    if (cfg.size === 0) d.textContent = "–";
    if (e) {
      const [k, v] = e;
      d.classList.add("full");
      if (v.version !== sim.db[k]) d.classList.add("stale");
      else if (k === sim.lastKey && sim.lastKind === "hit") d.classList.add("hit");
      else if (k === sim.lastKey && sim.lastKind === "new") d.classList.add("new");
      d.textContent = `item${k}`;
    }
    slots.appendChild(d);
  }
  const log = $("log");
  log.replaceChildren(...sim.log.map((l) => Object.assign(document.createElement("li"), { className: l.cls, textContent: l.text })));
  $("clock").textContent = `${sim.t} / ${REQUESTS} requests`;
  $("hit").textContent = sim.reads ? `${Math.round((100 * sim.hits) / sim.reads)}%` : "–";
  $("db").textContent = sim.dbReads;
  $("stale").textContent = sim.stale;
  $("note").textContent = note();
}

function note() {
  if (!sim.t) return "Each request reads a menu item; every 12th changes a price. Run it and watch the hit rate, the database load, and stale prices.";
  if (cfg.size === 0 || cfg.ttl === 0) return "No cache: every read goes to the database.";
  if (sim.stale && !cfg.invalidate) return "Prices changed in the database, but the cache kept serving the old price until the TTL ran out. Deleting the key on every write fixes this.";
  if (sim.reads && sim.hits / sim.reads < 0.7) return "A low hit rate: the cache is too small for the popular items, or entries expire before they're reused.";
  return "Popular items stay hot in the cache, so most reads never touch the database. A small cache goes a long way because popularity is skewed (the 80/20 rule).";
}

function stop() {
  clearInterval(timer);
  timer = null;
  $("run").textContent = sim && sim.t >= REQUESTS ? "Run again" : "Run 400 requests";
}
function reset() {
  stop();
  sim = fresh();
  $("verdict").textContent = "";
  render();
}
function run() {
  if (timer) return stop();
  if (sim.t >= REQUESTS) reset();
  $("run").textContent = "Pause";
  timer = setInterval(() => {
    for (let i = 0; i < 4 && sim.t < REQUESTS; i++) step(sim);
    render();
    if (sim.t >= REQUESTS) {
      stop();
      if (P.goal) judge();
    }
  }, 50);
}

function judge() {
  const g = P.goal;
  const rate = (100 * sim.hits) / sim.reads;
  let outcome = "correct";
  if (cfg.size > g.maxSize) outcome = "too-big";
  else if (sim.stale > 0) outcome = "stale-reads";
  else if (rate < g.hitRate) outcome = "low-hit-rate";
  const ok = outcome === "correct";
  const v = $("verdict");
  v.className = "verdict " + (ok ? "ok" : "bad");
  v.textContent = ok
    ? `${Math.round(rate)}% hit rate, no stale prices, ${cfg.size} slots.`
    : outcome === "too-big"
      ? `That's ${cfg.size} slots. The budget is ${g.maxSize}.`
      : outcome === "stale-reads"
        ? `${sim.stale} customers saw an old price.`
        : `Hit rate ${Math.round(rate)}%. The goal is ${g.hitRate}%.`;
  DTA.session.attempt({ outcome, correct: ok, detail: { ...cfg, ttl: TTL_LABEL[cfg.ttl], rate: Math.round(rate), stale: sim.stale } });
  if (ok) {
    DTAKit.celebrate($("run"));
    DTA.session.complete({ outcome: "correct" });
  }
}

$("size").addEventListener("input", (e) => ((cfg.size = Number(e.target.value)), reset()));
$("ttl").addEventListener("input", (e) => ((cfg.ttl = Number(e.target.value)), reset()));
$("invalidate").addEventListener("change", (e) => ((cfg.invalidate = e.target.checked), reset()));
$("run").addEventListener("click", run);
$("reset").addEventListener("click", reset);
DTA.session.onHint(() => DTAKit.highlight(".toggle"));

DTA.onProps((p) => {
  P = p || {};
  cfg.size = Number.isFinite(P.size) ? P.size : 6;
  cfg.ttl = Number.isFinite(P.ttl) ? P.ttl : 3;
  cfg.invalidate = Boolean(P.invalidate);
  $("size").value = cfg.size;
  $("ttl").value = cfg.ttl;
  $("invalidate").checked = cfg.invalidate;
  if (P.goal) {
    $("goal").hidden = false;
    $("goal-text").textContent = `Reach a hit rate of at least ${P.goal.hitRate}% with no stale prices, using a cache of at most ${P.goal.maxSize} items (memory costs money).`;
  }
  reset();
});
