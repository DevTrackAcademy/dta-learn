// Pick the right undo. Every command really runs on a small model of the repo,
// so a wrong pick shows its consequence (rewritten shared history, lost work…).
// Session outcomes: correct, rewrote-shared-history, lost-work, wrong-tool.

const $ = (id) => document.getElementById(id);
const CMDS = [
  { id: "restore", label: "git restore config.txt" },
  { id: "amend", label: "git commit --amend" },
  { id: "soft", label: "git reset --soft HEAD~1" },
  { id: "hard", label: "git reset --hard HEAD~1" },
  { id: "revert", label: "git revert b2c4" },
];

// Each situation: commits (oldest first), how many are pushed, working-directory edits, and the right command.
const ROUNDS = [
  {
    story: "You just committed <code>e9f1 Fix tpyo in header</code>, and the message itself has a typo. You haven't pushed. Fix the message.",
    commits: [["a1d3", "Create project"], ["b2c4", "Add header"], ["e9f1", "Fix tpyo in header"]],
    pushed: 2,
    working: [],
    answer: "amend",
    why: "Right. <code>--amend</code> replaced the last commit with a fixed copy (new hash). Safe here because nobody else has it yet.",
  },
  {
    story: "Commit <code>b2c4 Add debug logging</code> was pushed yesterday and your teammates already pulled it. Undo its changes.",
    commits: [["a1d3", "Create project"], ["b2c4", "Add debug logging"], ["c7a2", "Update config"]],
    pushed: 3,
    working: [],
    answer: "revert",
    why: "Right. <code>revert</code> added a new commit that undoes b2c4. Nothing your teammates have was rewritten.",
  },
  {
    story: "You edited <code>config.txt</code> to try something, but it didn't work. You haven't staged or committed it. Throw the edits away.",
    commits: [["a1d3", "Create project"], ["b2c4", "Add header"], ["c7a2", "Update config"]],
    pushed: 3,
    working: ["config.txt"],
    answer: "restore",
    why: "Right. <code>git restore</code> put config.txt back to the last committed version. No commits were touched.",
  },
  {
    story: "Your last commit <code>f3b8 Add login and footer</code> mixes two ideas. It isn't pushed. Undo the commit but <b>keep the changes</b> so you can commit them separately.",
    commits: [["a1d3", "Create project"], ["c7a2", "Update config"], ["f3b8", "Add login and footer", ["login.js", "footer.css"]]],
    pushed: 2,
    working: [],
    answer: "soft",
    why: "Right. <code>reset --soft</code> removed the commit but kept its changes staged, ready to be committed as two separate commits.",
  },
];

let round = 0;
let solved = [];
let s = null; // { commits: [{h, msg, files, pushed, cls}], working: [{f, cls}], staged: [], alert }
let answered = false;

function load() {
  const r = ROUNDS[round];
  s = {
    commits: r.commits.map(([h, msg, files], i) => ({ h, msg, files: files || [], pushed: i < r.pushed, cls: "" })),
    working: r.working.map((f) => ({ f, cls: "mod" })),
    staged: [],
    alert: "",
  };
  answered = false;
  $("count").textContent = `Situation ${round + 1} of ${ROUNDS.length}`;
  $("story").innerHTML = r.story;
  $("result").textContent = "";
  $("result").className = "result";
  $("next").hidden = true;
  $("again").hidden = true;
  for (const b of $("cmds").children) {
    b.disabled = false;
    b.classList.remove("dk-ok", "dk-bad");
  }
  draw();
}

function draw() {
  const live = s.commits.filter((c) => c.cls !== "gone");
  const headH = live.length ? live[live.length - 1].h : null;
  $("commits").innerHTML = s.commits
    .map((c) => `<li class="commit ${c.pushed ? "pushed" : ""} ${c.cls}"><span class="hash">${c.h}</span>${c.msg}${c.h === headH ? ' <span class="head-tag">HEAD</span>' : ""}</li>`)
    .join("");
  const files = (list) => (list.length ? list.map((x) => `<span class="file ${x.cls}">${x.f}${x.cls === "mod" ? " (modified)" : ""}</span>`).join("") : '<span class="empty">clean</span>');
  $("working").innerHTML = files(s.working);
  $("staged").innerHTML = files(s.staged);
  $("alert").hidden = !s.alert;
  $("alert").textContent = s.alert;
}

const hash = () => Math.random().toString(16).slice(2, 6);

// Run a command on the model. Returns { rewroteShared, lostWork, text }.
function run(cmd) {
  const live = s.commits.filter((c) => c.cls !== "gone");
  const last = live[live.length - 1];
  const out = { rewroteShared: false, lostWork: false, text: "" };
  switch (cmd) {
    case "restore": {
      const had = s.working.some((w) => w.f === "config.txt" && w.cls === "mod");
      s.working = s.working.filter((w) => w.f !== "config.txt");
      out.text = had ? "config.txt is back to its last committed version." : "Nothing happened: config.txt had no uncommitted edits. restore only touches uncommitted changes.";
      break;
    }
    case "amend": {
      const fixed = { ...last, h: hash(), msg: last.msg.replace("tpyo", "typo"), pushed: false, cls: "new" };
      last.cls = "gone";
      s.commits.push(fixed);
      out.rewroteShared = last.pushed;
      out.text = `The last commit was replaced by a new one (${fixed.h}).`;
      break;
    }
    case "soft":
    case "hard": {
      last.cls = "gone";
      out.rewroteShared = last.pushed;
      if (cmd === "soft") {
        s.staged = (last.files.length ? last.files : ["(its changes)"]).map((f) => ({ f, cls: "" }));
        out.text = `${last.h} is gone from the history, and its changes are back in the staging area.`;
      } else {
        const lost = [...last.files, ...s.working.map((w) => w.f)];
        s.working = lost.map((f) => ({ f, cls: "lost" }));
        out.lostWork = true; // the commit's changes are deleted, whatever else was there
        out.text = `${last.h} is gone, and so are its changes${s.working.length ? " and your uncommitted edits" : ""}. reset --hard doesn't ask first.`;
      }
      break;
    }
    case "revert": {
      const target = s.commits.find((c) => c.h === "b2c4");
      if (!target) {
        out.text = "There's no b2c4 here to revert.";
        break;
      }
      s.commits.push({ h: hash(), msg: `Revert "${target.msg}"`, files: [], pushed: false, cls: "new" });
      out.text = `A new commit undoes b2c4. The original stays in the history.`;
      break;
    }
  }
  if (out.rewroteShared) s.alert = "⚠ That commit was already pushed. Your history no longer matches your teammates': they still have the old commit.";
  return out;
}

function choose(cmd, btn) {
  if (answered) return;
  answered = true;
  const r = ROUNDS[round];
  const res = run(cmd);
  draw();
  for (const b of $("cmds").children) b.disabled = true;
  if (cmd === r.answer) {
    btn.classList.add("dk-ok");
    $("result").innerHTML = r.why;
    $("result").classList.add("ok");
    DTAKit.pop("#commits");
    if (!solved.includes(round)) solved.push(round);
    DTA.session.attempt({ outcome: "correct", correct: true, detail: { round } });
    DTA.session.progress(solved.length / ROUNDS.length);
    DTA.session.save({ round, solved });
    if (solved.length >= ROUNDS.length) {
      DTAKit.celebrate("#commits");
      DTA.session.complete({ outcome: "correct" });
    } else {
      $("next").hidden = false;
      $("next").focus();
    }
    return;
  }
  btn.classList.add("dk-bad");
  DTAKit.shake(".repo");
  $("result").textContent = `${res.text} Not what this situation needed.`;
  $("again").hidden = false;
  const outcome = res.rewroteShared ? "rewrote-shared-history" : res.lostWork ? "lost-work" : "wrong-tool";
  DTA.session.attempt({ outcome, correct: false, detail: { round, cmd } });
}

for (const c of CMDS) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "dk-btn";
  b.textContent = c.label;
  b.addEventListener("click", () => choose(c.id, b));
  $("cmds").appendChild(b);
}

$("again").addEventListener("click", load);
$("next").addEventListener("click", () => {
  round = Math.min(ROUNDS.length - 1, round + 1);
  load();
  DTA.session.save({ round, solved });
});

DTA.session.onHint(() => DTAKit.highlight(".lane-head"));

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
