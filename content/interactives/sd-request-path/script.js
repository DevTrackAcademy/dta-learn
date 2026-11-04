// The life of a request, hop by hop, with the time each hop adds.
// props: { kind: "api" | "static", repeat: false }. Article animation (no session outcomes).

const COLORS = ["#4EA8FF", "#FFC93C", "#6EE7B7", "#FF6B35", "#FF5C7A", "#B794F4", "#4EA8FF", "#FFC93C", "#6EE7B7", "#FF6B35"];
const HOPS = {
  api: [
    { name: "DNS", ms: 25, cached: 0, title: "1 · DNS: name → IP address", text: "The browser asks a resolver for the IP of api.example.com. The answer is cached for the record's TTL, so on a second visit this costs nothing." },
    { name: "TCP + TLS", ms: 60, cached: 0, title: "2 · TCP + TLS handshake", text: "Round trips to set up a reliable, encrypted connection. Browsers keep connections open, so the next request reuses it. HTTP/3 (QUIC) needs fewer round trips." },
    { name: "CDN edge", ms: 4, title: "3 · CDN edge", text: "The nearest CDN point of presence terminates TLS. An API write can't be cached, so the edge forwards it to your origin over a fast, warm connection." },
    { name: "Load balancer", ms: 1, title: "4 · Load balancer (L7)", text: "Picks a healthy API gateway instance, using health checks and least connections." },
    { name: "API gateway", ms: 3, title: "5 · API gateway", text: "Verifies the JWT, applies this user's rate limit, and routes POST /v1/orders to the order service." },
    { name: "Order service", ms: 12, title: "6 · Order service", text: "Stateless application code. It validates the request and checks the Idempotency-Key, so a retry can't create a second order." },
    { name: "Redis", ms: 1, title: "7 · Cache (Redis)", text: "Reads the restaurant's menu from cache: about 1 ms instead of 10–50 ms from the database." },
    { name: "Postgres", ms: 15, title: "8 · Database (primary)", text: "Writes the order in a transaction on the primary. Writes can't go to read replicas." },
    { name: "Response", ms: 30, title: "9 · The response travels back", text: "201 Created goes back through each hop. Most of the total time is network round trips, not your code." },
  ],
  static: [
    { name: "DNS", ms: 25, cached: 0, title: "1 · DNS: name → IP address", text: "cdn.example.com resolves to a nearby edge location (GeoDNS or anycast)." },
    { name: "TCP + TLS", ms: 30, cached: 0, title: "2 · TCP + TLS handshake", text: "A short handshake, because the edge is close to the user." },
    { name: "CDN edge (HIT)", ms: 5, title: "3 · CDN edge: cache HIT", text: "The image is cached at the edge, so the request never reaches your servers. That's why static files belong on a CDN with long cache headers and hashed filenames." },
    { name: "Response", ms: 10, title: "4 · Bytes to the browser", text: "Done in a few milliseconds. Your origin, load balancer and database did no work at all." },
  ],
};

const $ = (id) => document.getElementById(id);
let kind = "api";
let repeat = false;
let step = -1;
let timer = null;

const hops = () => HOPS[kind];
const costOf = (h) => (repeat && h.cached !== undefined ? h.cached : h.ms);

function render() {
  const list = $("path");
  list.replaceChildren();
  hops().forEach((h, i) => {
    const li = document.createElement("li");
    li.textContent = h.name;
    if (i < step) li.className = "done";
    if (i === step) li.className = "now";
    if (repeat && h.cached === 0 && i <= step) li.classList.add("skip");
    list.appendChild(li);
  });
  const total = hops().reduce((s, h) => s + costOf(h), 0);
  const bar = $("bar");
  bar.replaceChildren();
  let sofar = 0;
  hops().forEach((h, i) => {
    if (i > step) return;
    const c = costOf(h);
    sofar += c;
    const seg = document.createElement("span");
    seg.style.width = `${(c / total) * 100}%`;
    seg.style.background = COLORS[i % COLORS.length];
    seg.title = `${h.name}: ${c} ms`;
    bar.appendChild(seg);
  });
  $("total").textContent = `${sofar} ms${step === hops().length - 1 ? " total" : ""}`;
  $("count").textContent = step < 0 ? "ready" : `hop ${step + 1} / ${hops().length}`;
  if (step < 0) {
    $("hop-title").textContent = kind === "api" ? "An order is placed from a phone" : "A logo image is requested";
    $("hop-text").textContent = "Press Next to follow the request one hop at a time. Watch which hops add the most time.";
  } else {
    const h = hops()[step];
    $("hop-title").textContent = `${h.title} · +${costOf(h)} ms`;
    $("hop-text").textContent = h.text + (repeat && h.cached === 0 ? " (Second visit: skipped.)" : "");
  }
  $("back").disabled = step < 0;
  $("next").disabled = step >= hops().length - 1;
  for (const b of document.querySelectorAll(".kind")) b.setAttribute("aria-pressed", String(b.dataset.kind === kind));
}

function go(n) {
  step = Math.max(-1, Math.min(hops().length - 1, n));
  render();
}
function stop() {
  clearInterval(timer);
  timer = null;
  $("play").textContent = "Play";
}

$("next").addEventListener("click", () => go(step + 1));
$("back").addEventListener("click", () => go(step - 1));
$("reset").addEventListener("click", () => {
  stop();
  go(-1);
});
$("play").addEventListener("click", () => {
  if (timer) return stop();
  if (step >= hops().length - 1) go(-1);
  $("play").textContent = "Pause";
  timer = setInterval(() => (step >= hops().length - 1 ? stop() : go(step + 1)), 1400);
});
for (const b of document.querySelectorAll(".kind"))
  b.addEventListener("click", () => {
    kind = b.dataset.kind;
    stop();
    go(-1);
  });
$("repeat").addEventListener("change", (e) => {
  repeat = e.target.checked;
  render();
});

DTA.onProps((p) => {
  kind = p && p.kind === "static" ? "static" : "api";
  repeat = Boolean(p && p.repeat);
  $("repeat").checked = repeat;
  go(-1);
});
