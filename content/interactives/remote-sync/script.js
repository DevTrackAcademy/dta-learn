// Fetch, pull or push? A small model of a local repo and its GitHub remote.
// Commands really move commits, so the learner sees what each one does.
// Session outcomes: correct, pull-not-fetch, fetch-not-pull, wrong-direction,
// push-rejected, force-deleted-work.

const $ = (id) => document.getElementById(id);
const who = { A: "", B: "", C: "team", D: "mine", E: "team", F: "mine" };

const ROUNDS = [
  {
    goal: "A teammate pushed to GitHub. <b>See</b> what they pushed, without changing your files or your main yet.",
    local: ["A", "B"],
    tracking: ["A", "B"],
    remote: ["A", "B", "C"],
    done: (s) => s.tracking.includes("C") && !s.local.includes("C"),
    wrong: { pull: "pull-not-fetch", push: "push-rejected" },
  },
  {
    goal: "You've looked at commit C and it's fine. Now <b>bring it into</b> your main.",
    local: ["A", "B"],
    tracking: ["A", "B", "C"],
    remote: ["A", "B", "C"],
    done: (s) => s.local.includes("C"),
    wrong: { fetch: "fetch-not-pull", push: "push-rejected" },
  },
  {
    goal: "You made commit D on main. <b>Share</b> it with your team on GitHub.",
    local: ["A", "B", "C", "D"],
    tracking: ["A", "B", "C"],
    remote: ["A", "B", "C"],
    done: (s) => s.remote.includes("D"),
    wrong: { fetch: "wrong-direction", pull: "wrong-direction" },
  },
  {
    goal: "You made commit F, but a teammate pushed E first. Get <b>both</b> E and F onto GitHub, without losing anyone's work.",
    local: ["A", "B", "C", "D", "F"],
    tracking: ["A", "B", "C", "D"],
    remote: ["A", "B", "C", "D", "E"],
    done: (s) => s.remote.includes("E") && s.remote.includes("F"),
    wrong: {},
    multiStep: true,
  },
];

let round = 0;
let solved = [];
let s = null;
let finished = false;
let fresh = new Set();

function load() {
  const r = ROUNDS[round];
  s = { local: [...r.local], tracking: [...r.tracking], remote: [...r.remote], lost: [] };
  finished = false;
  fresh = new Set();
  $("count").textContent = `Goal ${round + 1} of ${ROUNDS.length}`;
  $("goal").innerHTML = r.goal;
  $("term").textContent = "$ ";
  $("next").hidden = true;
  $("again").hidden = true;
  for (const b of $("cmds").children) b.disabled = false;
  draw();
}

const chip = (id) => `<li class="c ${who[id] || ""} ${id.startsWith("M") ? "merge" : ""} ${fresh.has(id) ? "new" : ""}">${id}</li>`;

function draw() {
  $("local").innerHTML = s.local.map(chip).join("");
  $("tracking").innerHTML = s.tracking.map(chip).join("");
  $("remote").innerHTML = s.remote.map(chip).join("") + s.lost.map((id) => `<li class="c lost">${id}</li>`).join("");
  const top = s.local[s.local.length - 1];
  $("files").textContent = `Files on disk match: ${top}`;
}

function term(lines) {
  $("term").innerHTML = lines.join("\n");
}

const contains = (list, other) => other.every((x) => list.includes(x));

function run(cmd) {
  fresh = new Set();
  const before = JSON.stringify(s);
  if (cmd === "fetch") {
    const add = s.remote.filter((x) => !s.tracking.includes(x));
    s.tracking = [...s.remote];
    add.forEach((x) => fresh.add(x));
    term([`$ git fetch`, add.length ? `   ${add.join(", ")} downloaded into origin/main. Your main and your files didn't change.` : "   Nothing new on GitHub."]);
  } else if (cmd === "pull") {
    s.tracking = [...s.remote];
    const add = s.remote.filter((x) => !s.local.includes(x));
    if (!add.length) {
      term(["$ git pull", "   Already up to date."]);
    } else if (contains(s.remote, s.local)) {
      s.local = [...s.remote];
      add.forEach((x) => fresh.add(x));
      term(["$ git pull", `   Fast-forward: ${add.join(", ")} added to your main. Your files changed.`]);
    } else {
      s.local = [...s.local, ...add, "M"];
      [...add, "M"].forEach((x) => fresh.add(x));
      term(["$ git pull", `   Merge made by the 'ort' strategy: ${add.join(", ")} merged into your main as merge commit M.`]);
    }
  } else if (cmd === "push" || cmd === "force") {
    const behind = s.remote.filter((x) => !s.local.includes(x));
    if (behind.length && cmd === "push") {
      term(["$ git push", `<span class="err"> ! [rejected]  main -> main (fetch first)</span>`, `<span class="err">   The remote contains work that you do not have locally (${behind.join(", ")}).</span>`]);
      return { rejected: true, changed: false };
    }
    const add = s.local.filter((x) => !s.remote.includes(x));
    s.lost = behind;
    s.remote = [...s.local];
    s.tracking = [...s.local];
    add.forEach((x) => fresh.add(x));
    term([
      `$ git push${cmd === "force" ? " --force" : ""}`,
      add.length ? `<span class="ok">   ${add.join(", ")} uploaded to GitHub.</span>` : "   Everything up-to-date.",
      ...(behind.length ? [`<span class="err">   ${behind.join(", ")} was overwritten on GitHub: your teammate's work is gone.</span>`] : []),
    ]);
  }
  return { rejected: false, changed: JSON.stringify(s) !== before, lostWork: s.lost.length > 0 };
}

function press(cmd, btn) {
  if (finished) return;
  const r = ROUNDS[round];
  const res = run(cmd);
  draw();
  if (res.lostWork) return fail("force-deleted-work");
  if (r.done(s)) return succeed();
  if (res.rejected) {
    DTAKit.shake(".remote");
    DTA.session.attempt({ outcome: "push-rejected", correct: false, detail: { round } });
    return;
  }
  if (r.multiStep && res.changed) return; // a good intermediate step (pulling first)
  const outcome = r.wrong[cmd] || "wrong-direction";
  DTAKit.shake(btn);
  fail(outcome, !res.changed);
}

function fail(outcome, harmless) {
  DTA.session.attempt({ outcome, correct: false, detail: { round } });
  if (!harmless) {
    finished = true;
    for (const b of $("cmds").children) b.disabled = true;
    $("again").hidden = false;
  }
}

function succeed() {
  finished = true;
  for (const b of $("cmds").children) b.disabled = true;
  if (!solved.includes(round)) solved.push(round);
  DTA.session.attempt({ outcome: "correct", correct: true, detail: { round } });
  DTA.session.progress(solved.length / ROUNDS.length);
  DTA.session.save({ round, solved });
  if (solved.length >= ROUNDS.length) {
    DTAKit.celebrate(".remote");
    DTA.session.complete({ outcome: "correct" });
  } else {
    $("next").hidden = false;
    $("next").focus();
  }
}

for (const [id, label, cls] of [["fetch", "git fetch"], ["pull", "git pull"], ["push", "git push"], ["force", "git push --force", "danger"]]) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `dk-btn ${cls || ""}`;
  b.textContent = label;
  b.addEventListener("click", () => press(id, b));
  $("cmds").appendChild(b);
}

$("again").addEventListener("click", load);
$("next").addEventListener("click", () => {
  round = Math.min(ROUNDS.length - 1, round + 1);
  load();
  DTA.session.save({ round, solved });
});

DTA.session.onHint(() => DTAKit.highlight(".sides"));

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
