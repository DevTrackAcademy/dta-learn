// Partitions and consumer groups (Kafka-style). Events are keyed by order id, so all events of one
// order land in the same partition, in order. Each partition is read by exactly ONE consumer in the
// group, so consumers beyond the partition count sit idle.
// props: { partitions, consumers, hot, goal: { rate, perConsumer } }
// Session outcomes: correct, idle-consumers, lagging.

const KEYS = ["o101", "o102", "o103", "o104", "o105", "o106", "o107", "o108", "o109", "o110"];
const COLORS = ["#4EA8FF", "#FF6B35", "#6EE7B7", "#B794F4", "#FFC93C", "#FF5C7A", "#2EC4B6", "#F4A261", "#90BE6D", "#E9C46A"];
const EVENTS = ["placed", "paid", "accepted", "picked", "delivered"];
const RATE = 600;          // events per second (default)
const PER_CONSUMER = 100;  // events per second one consumer can handle

const $ = (id) => document.getElementById(id);
let P = {};
const cfg = { p: 3, c: 2, hot: false };

function fnv(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
const partitionOf = (key) => fnv(key) % cfg.p;
const rate = () => (P.goal && P.goal.rate) || RATE;
const per = () => (P.goal && P.goal.perConsumer) || PER_CONSUMER;

function loads() {
  // traffic per partition: spread evenly over many keys, plus an optional hot key
  const share = Array.from({ length: cfg.p }, () => (cfg.hot ? 0.6 : 1) / cfg.p);
  if (cfg.hot) share[partitionOf("chain:biryani-house")] += 0.4;
  const owner = (part) => part % cfg.c; // round-robin assignment
  const cons = Array.from({ length: cfg.c }, (_, i) => ({ parts: [], load: 0, idle: i >= cfg.p }));
  share.forEach((s, part) => {
    const o = cons[owner(part)];
    o.parts.push(part);
    o.load += s * rate();
  });
  return cons;
}

function render() {
  $("p-out").textContent = cfg.p;
  $("c-out").textContent = cfg.c;
  $("rate").textContent = `${rate()} events/s · ${per()}/s per consumer`;
  // lanes with sample messages: the events of each order, in order
  const lanes = Array.from({ length: cfg.p }, () => []);
  for (let round = 0; round < EVENTS.length; round++) {
    KEYS.forEach((k, ki) => {
      if ((ki + round) % 3 === 0 || round < 2) lanes[partitionOf(k)].push({ k, ki, e: EVENTS[round] });
    });
  }
  $("lanes").replaceChildren(
    ...lanes.map((msgs, i) => {
      const lane = document.createElement("div");
      lane.className = "lane";
      lane.innerHTML = `<span class="pid">P${i}</span><div class="track"></div>`;
      const track = lane.querySelector(".track");
      msgs.slice(0, 9).forEach((m) => {
        const s = document.createElement("span");
        s.className = "msg";
        s.style.background = COLORS[m.ki];
        s.textContent = `${m.k}:${m.e}`;
        track.appendChild(s);
      });
      return lane;
    }),
  );
  const cons = loads();
  $("consumers").replaceChildren(
    ...cons.map((c, i) => {
      const d = document.createElement("div");
      const pct = Math.round((c.load / per()) * 100);
      d.className = "cons" + (c.idle ? " idle" : pct > 100 ? " over" : "");
      d.innerHTML = c.idle
        ? `<span><b>C${i}</b> idle</span>`
        : `<span><b>C${i}</b> ← ${c.parts.map((p) => "P" + p).join(",")} · ${pct}%</span><span class="meter"><i style="width:${Math.min(100, pct)}%"></i></span>`;
      return d;
    }),
  );
  $("note").textContent = note(cons);
}

function note(cons) {
  const idle = cons.filter((c) => c.idle).length;
  const over = cons.filter((c) => !c.idle && c.load > per() + 1e-6);
  if (idle) return `${idle} consumer${idle > 1 ? "s are" : " is"} idle: a partition is read by only one consumer in a group, so parallelism is capped by the partition count.`;
  if (cfg.hot && over.length) return "A hot key sends 40% of the traffic to a single partition, and only one consumer can read it. Adding consumers won't help; split the key (e.g. add a suffix) or give it its own topic.";
  if (over.length) return `Consumer${over.length > 1 ? "s" : ""} ${over.map((c) => "C" + cons.indexOf(c)).join(", ")} can't keep up, so consumer lag grows. Add partitions and consumers.`;
  return "Every event of one order shares a key, so it lands in one partition and is read in order. Different orders are processed in parallel.";
}

function check() {
  const cons = loads();
  let outcome = "correct";
  if (cons.some((c) => c.idle)) outcome = "idle-consumers";
  else if (cons.some((c) => c.load > per() + 1e-6)) outcome = "lagging";
  const ok = outcome === "correct";
  const v = $("verdict");
  v.className = "verdict " + (ok ? "ok" : "bad");
  v.textContent = {
    correct: `${cfg.p} partitions, ${cfg.c} consumers: everyone keeps up and per-order ordering holds.`,
    "idle-consumers": "Some consumers have no partition to read, so you're paying for idle machines.",
    lagging: "At least one consumer gets more than it can handle, so lag will grow during the rush.",
  }[outcome];
  DTA.session.attempt({ outcome, correct: ok, detail: { ...cfg } });
  if (ok) {
    DTAKit.celebrate($("check"));
    DTA.session.complete({ outcome: "correct" });
  } else DTAKit.shake($("check"));
}

$("p").addEventListener("input", (e) => ((cfg.p = Number(e.target.value)), render()));
$("c").addEventListener("input", (e) => ((cfg.c = Number(e.target.value)), render()));
$("hot").addEventListener("change", (e) => ((cfg.hot = e.target.checked), render()));
$("check").addEventListener("click", check);
DTA.session.onHint(() => DTAKit.highlight(".controls"));

DTA.onProps((p) => {
  P = p || {};
  cfg.p = Number(P.partitions) || 3;
  cfg.c = Number(P.consumers) || 2;
  cfg.hot = Boolean(P.hot) && !P.goal;
  $("p").value = cfg.p;
  $("c").value = cfg.c;
  $("hot").checked = cfg.hot;
  $("hot-wrap").hidden = Boolean(P.goal);
  $("goal").hidden = !P.goal;
  $("check").hidden = !P.goal;
  if (P.goal) $("goal-text").textContent = `Dinner peak: ${rate()} order events per second, and one consumer handles ${per()} per second. Choose partitions and consumers so no consumer falls behind, events of the same order stay in order, and no consumer sits idle.`;
  render();
});
