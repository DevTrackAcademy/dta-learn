// Scenario picker: a reusable "which one fits this situation?" scene, configured
// entirely by props, so authors can reuse it for any concept.
//
// props: {
//   eyebrow: "Pick the role",
//   ranked: true,                       // options are ordered least → most (e.g. access levels)
//   options: [{ id, label, desc }],     // shared options (a round can override with its own)
//   rounds: [{ scenario, code?, answer, why?, options? }]
// }
// Session outcomes: "correct"; wrong picks report "chose:<id>", or "too-much" /
// "too-little" when ranked is true.

const $ = (id) => document.getElementById(id);
let P = null;
let round = 0;
let solved = [];

// Tiny, safe formatting: escape HTML, then `code` and **bold**.
function fmt(text) {
  const esc = String(text ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  return esc.replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
}

const optionsFor = (r) => r.options || P.options || [];

function render() {
  const r = P.rounds[round];
  const opts = optionsFor(r);
  $("eyebrow").textContent = P.eyebrow || "Pick the best fit";
  $("count").textContent = `${round + 1} / ${P.rounds.length}`;
  $("scenario").innerHTML = fmt(r.scenario);
  $("code").hidden = !r.code;
  $("code").textContent = r.code || "";
  $("why").textContent = "";
  $("why").className = "why";
  $("next").hidden = true;
  const box = $("options");
  box.replaceChildren();
  opts.forEach((o, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "dk-btn option";
    b.dataset.id = o.id;
    b.innerHTML = `<span class="label">${fmt(o.label)}</span>${o.desc ? `<span class="desc">${fmt(o.desc)}</span>` : ""}`;
    if (P.ranked) {
      const m = document.createElement("span");
      m.className = "meter";
      m.setAttribute("aria-hidden", "true");
      for (let k = 0; k < opts.length; k++) m.appendChild(Object.assign(document.createElement("i"), { className: k <= i ? "on" : "" }));
      b.appendChild(m);
    }
    b.addEventListener("click", () => choose(o.id, b));
    box.appendChild(b);
  });
  DTAKit.pop("#scenario-card");
}

function choose(id, btn) {
  const r = P.rounds[round];
  if (solved.includes(round) && $("next").hidden === false) return;
  if (id === r.answer) {
    btn.classList.add("dk-ok");
    DTA_lock();
    $("why").innerHTML = fmt(r.why || "That's the one.");
    $("why").classList.add("ok");
    if (!solved.includes(round)) solved.push(round);
    DTA.session.attempt({ outcome: "correct", correct: true, detail: { round } });
    DTA.session.progress(solved.length / P.rounds.length);
    DTA.session.save({ round, solved });
    if (solved.length >= P.rounds.length) {
      DTAKit.celebrate(btn);
      DTA.session.complete({ outcome: "correct" });
    } else {
      $("next").hidden = false;
      $("next").focus();
    }
    return;
  }
  btn.classList.add("dk-bad");
  btn.disabled = true;
  DTAKit.shake(btn);
  let outcome = `chose:${id}`;
  if (P.ranked) {
    const ids = optionsFor(r).map((o) => o.id);
    outcome = ids.indexOf(id) > ids.indexOf(r.answer) ? "too-much" : "too-little";
  }
  $("why").textContent = "Not that one. Think about what the situation really needs, then try another.";
  DTA.session.attempt({ outcome, correct: false, detail: { round, chose: id } });
}

function DTA_lock() {
  for (const b of $("options").querySelectorAll("button")) b.disabled = true;
}

$("next").addEventListener("click", () => {
  round = Math.min(P.rounds.length - 1, round + 1);
  render();
  DTA.session.save({ round, solved });
});

DTA.session.onHint(() => DTAKit.highlight("#scenario-card"));

DTA.onProps((props) => {
  P = props;
  if (!Array.isArray(P.rounds) || !P.rounds.length) return;
  round = Math.min(round, P.rounds.length - 1);
  render();
});

DTA.session.onInit((session) => {
  const st = session.state;
  if (!st || !P) return;
  solved = Array.isArray(st.solved) ? st.solved.filter((i) => i < P.rounds.length) : [];
  const next = typeof st.round === "number" ? st.round + (solved.includes(st.round) ? 1 : 0) : 0;
  round = Math.min(P.rounds.length - 1, Math.max(0, next));
  render();
  DTA.session.progress(solved.length / P.rounds.length);
});
