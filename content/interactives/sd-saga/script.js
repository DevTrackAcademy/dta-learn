// An orchestrated saga: run local transactions in order; on failure, run the compensations of
// the completed steps in reverse. props: { fail: -1 | 1 | 2 | 3 }. Article animation.

const STEPS = [
  { svc: "order-service", name: "Create order (PENDING)", undo: "Cancel order" },
  { svc: "payment-service", name: "Charge ₹349 via UPI", undo: "Refund ₹349" },
  { svc: "restaurant-service", name: "Restaurant accepts (3-min timer)", undo: "Tell the restaurant to drop it" },
  { svc: "dispatch-service", name: "Assign a nearby rider", undo: null },
];
const WHY = {
  1: "UPI declined",
  2: "restaurant didn't accept within 3 minutes",
  3: "no rider within 3 km",
};

const $ = (id) => document.getElementById(id);
let fail = -1;
let state = [];
let timer = null;
const log = [];

function say(text, cls = "") {
  log.push({ text, cls });
  $("log").replaceChildren(...log.map((l) => Object.assign(document.createElement("li"), { className: l.cls, textContent: l.text })));
}
function render() {
  for (const b of document.querySelectorAll(".fail")) b.setAttribute("aria-pressed", String(Number(b.dataset.fail) === fail));
  $("steps").replaceChildren(
    ...STEPS.map((s, i) => {
      const li = document.createElement("li");
      li.className = "step " + (state[i] || "");
      const badge = { running: "…", done: "✓ done", failed: "✗ failed", undone: "↩ undone" }[state[i]] || "";
      li.innerHTML = `<div><div class="svc">${s.svc}</div><div class="name"></div></div><span class="badge"${badge ? "" : " hidden"}>${badge}</span>`;
      li.querySelector(".name").textContent = s.name;
      return li;
    }),
  );
}

function* script() {
  for (let i = 0; i < STEPS.length; i++) {
    state[i] = "running";
    yield;
    if (i === fail) {
      state[i] = "failed";
      say(`✗ ${STEPS[i].svc}: ${WHY[i]}`, "bad");
      yield;
      for (let j = i - 1; j >= 0; j--) {
        if (!STEPS[j].undo) continue;
        state[j] = "running";
        yield;
        state[j] = "undone";
        say(`↩ compensate ${STEPS[j].svc}: ${STEPS[j].undo}`, "undo");
        yield;
      }
      $("status").className = "dk-chip bad";
      $("status").textContent = "COMPENSATED";
      $("note").textContent =
        i === 1
          ? "Payment failed, so only the order needed undoing. Compensations run newest-first, and only for steps that actually completed."
          : "Every completed step was undone in reverse order. There was never a global lock or a distributed transaction: each service committed locally, and the saga semantically undid the work.";
      return;
    }
    state[i] = "done";
    say(`✓ ${STEPS[i].svc}: ${STEPS[i].name}`, "good");
    yield;
  }
  $("status").className = "dk-chip ok";
  $("status").textContent = "COMPLETED";
  $("note").textContent = "All four local transactions committed. The orchestrator stores its progress after each step, so a crash resumes the saga instead of starting it again.";
}

let it = null;
function play() {
  if (timer) return;
  reset();
  it = script();
  $("status").textContent = "running";
  timer = setInterval(() => {
    const r = it.next();
    render();
    if (r.done) {
      clearInterval(timer);
      timer = null;
    }
  }, 650);
}
function reset() {
  clearInterval(timer);
  timer = null;
  state = [];
  log.length = 0;
  $("log").replaceChildren();
  $("status").className = "dk-chip";
  $("status").textContent = "ready";
  $("note").textContent = "Pick a step to fail, then run. Four services, four local transactions, no distributed transaction.";
  render();
}

for (const b of document.querySelectorAll(".fail"))
  b.addEventListener("click", () => {
    fail = Number(b.dataset.fail);
    reset();
  });
$("play").addEventListener("click", play);
$("reset").addEventListener("click", reset);

DTA.onProps((p) => {
  fail = p && [1, 2, 3].includes(p.fail) ? p.fail : -1;
  reset();
});
