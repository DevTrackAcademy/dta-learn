// Resolve the conflict: keep or delete each line of a conflicted file, then commit.
// Round 1 needs one side (two values for the same setting can't both stay);
// round 2 needs both sides (two independent additions).
// Session outcomes: correct, markers-left, duplicate-setting, lost-setting,
// deleted-content, dropped-a-change.

const $ = (id) => document.getElementById(id);

// kind: plain | marker | ours | theirs
const ROUNDS = [
  {
    file: "settings.txt",
    branch: "dark-theme",
    terminal: '$ git merge dark-theme\nAuto-merging settings.txt\n<span class="warn">CONFLICT (content): Merge conflict in settings.txt</span>\nAutomatic merge failed; fix conflicts and then commit the result.',
    task: "Your team agreed the app should use the **dark** theme. Make settings.txt correct, then finish the merge.",
    lines: [
      ["plain", "Font size: 14"],
      ["plain", "Language: English"],
      ["marker", "<<<<<<< HEAD"],
      ["ours", "Theme: light"],
      ["marker", "======="],
      ["theirs", "Theme: dark"],
      ["marker", ">>>>>>> dark-theme"],
    ],
    check(kept) {
      if (kept.some((l) => l[0] === "marker")) return "markers-left";
      if (kept.filter((l) => l[0] === "plain").length < 2) return "deleted-content";
      const themes = kept.filter((l) => l[1].startsWith("Theme:"));
      if (themes.length > 1) return "duplicate-setting";
      if (themes.length === 0 || themes[0][1] !== "Theme: dark") return "lost-setting";
      return "correct";
    },
  },
  {
    file: "app.js",
    branch: "add-analytics",
    terminal: '$ git merge add-analytics\nAuto-merging app.js\n<span class="warn">CONFLICT (content): Merge conflict in app.js</span>\nAutomatic merge failed; fix conflicts and then commit the result.',
    task: "Your branch added logging. The other branch added analytics. The app needs **both**. Resolve app.js.",
    lines: [
      ["marker", "<<<<<<< HEAD"],
      ["ours", 'import { log } from "./log.js";'],
      ["marker", "======="],
      ["theirs", 'import { track } from "./analytics.js";'],
      ["marker", ">>>>>>> add-analytics"],
      ["plain", 'import { start } from "./server.js";'],
      ["plain", "start();"],
    ],
    check(kept) {
      if (kept.some((l) => l[0] === "marker")) return "markers-left";
      if (kept.filter((l) => l[0] === "plain").length < 2) return "deleted-content";
      if (!kept.some((l) => l[0] === "ours") || !kept.some((l) => l[0] === "theirs")) return "dropped-a-change";
      return "correct";
    },
  },
];

let round = 0;
let solved = [];
let deleted = new Set();
let committed = false;

const fmt = (t) => t.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");

function load() {
  const r = ROUNDS[round];
  deleted = new Set();
  committed = false;
  $("count").textContent = `Conflict ${round + 1} of ${ROUNDS.length}`;
  $("cmd").textContent = `git merge ${r.branch}`;
  $("terminal").innerHTML = r.terminal;
  $("task").innerHTML = fmt(r.task);
  $("theirs-name").textContent = `theirs (${r.branch})`;
  $("file-name").textContent = r.file;
  $("commit").textContent = `git add ${r.file} && git commit`;
  $("commit").disabled = false;
  $("result").textContent = "";
  $("result").className = "result";
  $("next").hidden = true;
  draw();
}

function draw() {
  const r = ROUNDS[round];
  const ol = $("lines");
  ol.replaceChildren();
  r.lines.forEach(([kind, text], i) => {
    const li = document.createElement("li");
    const gone = deleted.has(i);
    li.className = `line ${kind}${gone ? " deleted" : ""}`;
    const span = document.createElement("span");
    span.className = "text";
    span.textContent = text;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dk-btn";
    btn.textContent = gone ? "Keep" : "Delete";
    btn.disabled = committed;
    btn.setAttribute("aria-label", `${gone ? "Keep" : "Delete"} line ${i + 1}: ${text}`);
    btn.addEventListener("click", () => {
      if (gone) deleted.delete(i);
      else deleted.add(i);
      $("result").textContent = "";
      draw();
      ol.children[i].querySelector("button").focus();
      const markersLeft = r.lines.filter((l, k) => l[0] === "marker" && !deleted.has(k)).length;
      DTA.session.progress((3 - markersLeft) / 3 * 0.8 * ((solved.length + 1) / ROUNDS.length));
    });
    li.append(span, btn);
    ol.appendChild(li);
  });
}

$("commit").addEventListener("click", () => {
  if (committed) return;
  const r = ROUNDS[round];
  const kept = r.lines.filter((_, i) => !deleted.has(i));
  const outcome = r.check(kept);
  if (outcome !== "correct") {
    DTAKit.shake(".file");
    $("result").textContent =
      outcome === "markers-left"
        ? "Git would commit the file with the conflict markers still in it, and the file would be broken."
        : "That commit wouldn't do what the task asks. Look at the file again.";
    DTA.session.attempt({ outcome, correct: false, detail: { round } });
    return;
  }
  committed = true;
  $("commit").disabled = true;
  draw();
  $("result").innerHTML = `[main 4e1d2a9] Merge branch '${r.branch}'. The merge is complete.`;
  $("result").classList.add("ok");
  DTAKit.celebrate(".file");
  if (!solved.includes(round)) solved.push(round);
  DTA.session.attempt({ outcome: "correct", correct: true, detail: { round } });
  DTA.session.progress(solved.length / ROUNDS.length);
  DTA.session.save({ round, solved });
  if (solved.length >= ROUNDS.length) DTA.session.complete({ outcome: "correct" });
  else $("next").hidden = false;
});

$("reset").addEventListener("click", load);
$("next").addEventListener("click", () => {
  round = Math.min(ROUNDS.length - 1, round + 1);
  load();
  DTA.session.save({ round, solved });
});

// Hints make the marker lines glow: they're the part people forget.
DTA.session.onHint(() => document.querySelectorAll(".line.marker").forEach((l) => DTAKit.highlight(l)));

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
