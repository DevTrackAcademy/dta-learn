// Canary vs all-at-once deploys. A bad release raises the error rate on the new version;
// automatic analysis compares canary with baseline and rolls back before the next stage.
// props: { strategy: "canary" | "bigbang", bad, auto }. Article animation.

const USERS = 2_000_000;
const BASE_ERR = 0.004;  // 0.4%
const BAD_ERR = 0.05;    // the bug: 5% of requests fail on v2.4
const STAGES = { canary: [0.01, 0.1, 0.5, 1], bigbang: [1] };

const $ = (id) => document.getElementById(id);
const cfg = { strat: "canary", bad: false, auto: false };
let stage = -1;
let rolledAt = -1;
let hurt = 0;
let timer = null;

const fmt = (n) => Math.round(n).toLocaleString("en-IN");
const pct = (x) => `${(x * 100).toFixed(1)}%`;
const canErr = () => (cfg.bad ? BAD_ERR : BASE_ERR);
const unhealthy = () => canErr() > 2 * BASE_ERR + 0.001;

function render() {
  for (const b of document.querySelectorAll(".strat")) b.setAttribute("aria-pressed", String(b.dataset.strat === cfg.strat));
  const st = STAGES[cfg.strat];
  $("stages").replaceChildren(
    ...st.map((s, i) => {
      const li = document.createElement("li");
      li.textContent = `${s * 100}%`;
      if (i === rolledAt) li.className = "rolled";
      else if (i < stage || (i === stage && stage === st.length - 1)) li.className = "done";
      else if (i === stage) li.className = "now";
      return li;
    }),
  );
  const live = stage >= 0 && rolledAt < 0;
  const share = stage >= 0 ? st[Math.min(stage, st.length - 1)] : 0;
  $("base").textContent = pct(BASE_ERR);
  $("can").textContent = stage >= 0 ? pct(canErr()) : "–";
  $("base-bar").style.width = `${(BASE_ERR / 0.06) * 100}%`;
  $("can-bar").style.width = stage >= 0 ? `${(canErr() / 0.06) * 100}%` : "0";
  $("can-bar").className = stage >= 0 && unhealthy() ? "bad" : "";
  $("exposed").textContent = fmt(live ? share * USERS : 0);
  $("hurt").textContent = fmt(hurt);
}

function note(text) {
  $("note").textContent = text;
}
function stop() {
  clearInterval(timer);
  timer = null;
}
function reset() {
  stop();
  stage = -1;
  rolledAt = -1;
  hurt = 0;
  $("status").className = "dk-chip";
  $("status").textContent = "ready";
  note(cfg.strat === "canary" ? "Each stage runs for a while; metrics from the canary are compared with the old version before going further." : "Every user gets the new version at the same moment.");
  render();
}
function ship() {
  reset();
  const st = STAGES[cfg.strat];
  timer = setInterval(() => {
    stage++;
    const share = st[stage];
    if (cfg.bad) hurt += share * USERS * 0.3; // a share of exposed users hit the broken path during the stage
    $("status").textContent = `${share * 100}% on v2.4`;
    if (cfg.bad && cfg.auto && cfg.strat === "canary" && unhealthy()) {
      rolledAt = stage;
      stop();
      $("status").className = "dk-chip bad";
      $("status").textContent = "ROLLED BACK";
      note(`At ${share * 100}%, the canary's error rate (${pct(canErr())}) was far above the baseline's (${pct(BASE_ERR)}), so the rollout stopped and rolled back automatically. Only ${fmt(hurt)} users were affected.`);
    } else if (stage >= st.length - 1) {
      stop();
      $("status").className = "dk-chip " + (cfg.bad ? "bad" : "ok");
      $("status").textContent = cfg.bad ? "INCIDENT" : "SHIPPED";
      note(
        cfg.bad
          ? cfg.strat === "bigbang"
            ? `Everyone got the bug at once: ${fmt(hurt)} users hit it before anyone could react. Rolling back now is an incident.`
            : "The canary showed bad metrics at every stage, but nobody was watching and nothing stopped the rollout. A canary needs automatic analysis (or a human on watch)."
          : "A clean release. With canaries, a healthy release reaches everyone a little later; a bad one reaches almost no one.",
      );
    } else {
      note(`${share * 100}% of users are on v2.4. Comparing canary and baseline metrics…`);
    }
    render();
  }, 1100);
}

for (const b of document.querySelectorAll(".strat")) b.addEventListener("click", () => ((cfg.strat = b.dataset.strat), reset()));
$("bad").addEventListener("change", (e) => ((cfg.bad = e.target.checked), reset()));
$("auto").addEventListener("change", (e) => ((cfg.auto = e.target.checked), reset()));
$("ship").addEventListener("click", ship);
$("reset").addEventListener("click", reset);

DTA.onProps((p) => {
  cfg.strat = p && p.strategy === "bigbang" ? "bigbang" : "canary";
  cfg.bad = Boolean(p && p.bad);
  cfg.auto = Boolean(p && p.auto);
  $("bad").checked = cfg.bad;
  $("auto").checked = cfg.auto;
  reset();
});
