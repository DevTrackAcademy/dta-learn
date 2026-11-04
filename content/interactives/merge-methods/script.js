// Merge, squash or rebase? Each button really builds the resulting main history,
// so the learner sees the difference instead of memorising it.
// Session outcomes: correct, chose-merge, chose-squash, chose-rebase.

const $ = (id) => document.getElementById(id);
const MAIN = [["a1", "Create app"], ["b2", "Add homepage"], ["c3", "Fix footer"]];
const FEAT = [["d4", "WIP login form"], ["e5", "Fix typo"], ["f6", "Add login tests"]];
const METHODS = [
  { id: "merge", label: "Create a merge commit" },
  { id: "squash", label: "Squash and merge" },
  { id: "rebase", label: "Rebase and merge" },
];
const ROUNDS = [
  {
    rule: "Every pull request should land on main as <b>one tidy commit</b>. Nobody needs to see “WIP” and “Fix typo”.",
    answer: "squash",
    why: "Squash and merge combined the three commits into one new commit on main.",
  },
  {
    rule: "Keep <b>every commit</b> from the branch, and keep a record of <b>when the branch was merged</b>.",
    answer: "merge",
    why: "A merge commit joins the branch into main. All three commits stay, and M records the merge.",
  },
  {
    rule: "Keep every commit, but main must have a <b>straight line</b> of history with <b>no merge commits</b>.",
    answer: "rebase",
    why: "Rebase and merge replayed the commits on top of main as new copies (new hashes), with no merge commit.",
  },
];

let round = 0;
let solved = [];
let answered = false;

const chip = (cls, h, msg, i = 0) => `<li class="c ${cls} in" style="animation-delay:${i * 90}ms"><b>${h}</b>${msg}</li>`;

function load() {
  answered = false;
  $("count").textContent = `Rule ${round + 1} of ${ROUNDS.length}`;
  $("rule").innerHTML = ROUNDS[round].rule;
  $("main").innerHTML = MAIN.map(([h, m]) => chip("main", h, m)).join("");
  $("feature").innerHTML = FEAT.map(([h, m]) => chip("feat", h, m)).join("");
  $("after").hidden = true;
  $("why").textContent = "";
  $("why").className = "why";
  $("next").hidden = true;
  $("again").hidden = true;
  for (const b of $("methods").children) {
    b.disabled = false;
    b.classList.remove("dk-ok", "dk-bad");
  }
}

function result(method) {
  const base = MAIN.map(([h, m]) => chip("main", h, m));
  if (method === "merge") return [...base, ...FEAT.map(([h, m], i) => chip("feat", h, m, i + 1)), chip("merge", "M", "Merge pull request #42<br><span class='note'>2 parents: c3 and f6</span>", 4)];
  if (method === "squash") return [...base, chip("squash", "s7", "Add login (#42)<br><span class='note'>all 3 changes in one commit</span>", 1)];
  return [...base, ...FEAT.map(([h, m], i) => chip("feat copy", `${h[0]}${Number(h[1]) + 5}′`, m, i + 1))];
}

function choose(method, btn) {
  if (answered) return;
  answered = true;
  for (const b of $("methods").children) b.disabled = true;
  $("after").hidden = false;
  $("after-title").textContent = `main after “${METHODS.find((m) => m.id === method).label}”`;
  $("result").innerHTML = result(method).join("");
  const r = ROUNDS[round];
  if (method === r.answer) {
    btn.classList.add("dk-ok");
    $("why").textContent = r.why;
    $("why").classList.add("ok");
    if (!solved.includes(round)) solved.push(round);
    DTA.session.attempt({ outcome: "correct", correct: true, detail: { round } });
    DTA.session.progress(solved.length / ROUNDS.length);
    DTA.session.save({ round, solved });
    if (solved.length >= ROUNDS.length) {
      DTAKit.celebrate("#after");
      DTA.session.complete({ outcome: "correct" });
    } else {
      $("next").hidden = false;
      $("next").focus();
    }
  } else {
    btn.classList.add("dk-bad");
    DTAKit.shake("#after");
    $("why").textContent = "That's the history this button leaves. Does it follow the team's rule?";
    $("again").hidden = false;
    DTA.session.attempt({ outcome: `chose-${method}`, correct: false, detail: { round } });
  }
}

for (const m of METHODS) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "dk-btn";
  b.textContent = m.label;
  b.addEventListener("click", () => choose(m.id, b));
  $("methods").appendChild(b);
}

$("again").addEventListener("click", load);
$("next").addEventListener("click", () => {
  round = Math.min(ROUNDS.length - 1, round + 1);
  load();
  DTA.session.save({ round, solved });
});

DTA.session.onHint(() => DTAKit.highlight(".graph"));

DTA.session.onInit((session) => {
  const st = session.state;
  if (!st) return;
  solved = Array.isArray(st.solved) ? st.solved : [];
  const next = typeof st.round === "number" ? st.round + (solved.includes(st.round) ? 1 : 0) : 0;
  round = Math.min(ROUNDS.length - 1, next);
  load();
  DTA.session.progress(solved.length / ROUNDS.length);
});

load();
