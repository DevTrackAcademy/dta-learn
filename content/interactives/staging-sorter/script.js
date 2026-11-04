// Staging area sorter: drag files into the staging area, then commit.
// In an interactive session it reports outcomes through DTA.session (bridge v2);
// in an article those calls do nothing and it still works as a playground.

const FIX = ["app.js", "app.test.js"];
const work = document.getElementById("work");
const stage = document.getElementById("stage");
const commits = document.getElementById("commits");
const status = document.getElementById("status");
const commitBtn = document.getElementById("commit");
const tokens = DTAKit.all(".dk-token");
const byFile = (f) => tokens.find((t) => t.dataset.file === f);
const holder = (zone) => zone.querySelector(".dk-zone-items");
let done = false;

DTAKit.dragToZones({
  tokens,
  zones: [work, stage],
  accept: () => !done,
  onDrop: () => {
    refresh();
    save();
  },
});

const staged = () => tokens.filter((t) => stage.contains(t)).map((t) => t.dataset.file);

function refresh() {
  const s = staged();
  status.textContent = done
    ? "Committed. notes.txt is still in your working directory, untouched."
    : s.length
      ? `${s.length} file${s.length === 1 ? "" : "s"} staged: ${s.join(", ")}`
      : "Nothing staged yet";
  commitBtn.disabled = done;
  const good = s.filter((f) => FIX.includes(f)).length;
  DTA.session.progress(done ? 1 : (good / FIX.length) * 0.8);
}

function save() {
  DTA.session.save({ staged: staged(), done });
}

function showCommit(animate) {
  done = true;
  const li = document.createElement("li");
  li.className = "commit new";
  li.innerHTML = `<span class="hash">b7d41e0</span> Fix login bug ${FIX.map((f) => `<span class="file">${f}</span>`).join(" ")}`;
  commits.appendChild(li);
  for (const f of FIX) {
    const t = byFile(f);
    if (!animate) {
      t.remove();
      continue;
    }
    t.classList.add("gone");
    setTimeout(() => t.remove(), 340);
  }
  if (animate) DTAKit.celebrate(li);
  refresh();
}

commitBtn.addEventListener("click", () => {
  const s = staged();
  let outcome = null;
  if (!s.length) outcome = "nothing-staged";
  else if (s.includes("notes.txt")) outcome = "staged-scratch";
  else if (!s.includes("app.js")) outcome = "missing-fix";
  else if (!s.includes("app.test.js")) outcome = "missing-test";

  if (outcome) {
    DTAKit.shake(outcome === "staged-scratch" ? byFile("notes.txt") : stage);
    status.textContent = outcome === "nothing-staged" ? "git commit: nothing added to commit" : "Hmm, look at what's in the staging area.";
    DTA.session.attempt({ outcome, correct: false, detail: { staged: s } });
    return;
  }
  showCommit(true);
  DTA.session.attempt({ outcome: "correct", correct: true });
  DTA.session.complete({ outcome: "correct" });
  save();
});

document.getElementById("reset").addEventListener("click", () => {
  if (done) {
    window.location.reload();
    return;
  }
  for (const t of tokens) holder(work).appendChild(t);
  refresh();
  save();
});

// A hint makes the staging area glow so the learner looks there.
DTA.session.onHint(() => DTAKit.highlight(stage));

// Resume where the learner left off.
DTA.session.onInit((session) => {
  const st = session.state;
  if (!st) return;
  for (const f of st.staged || []) {
    const t = byFile(f);
    if (t) holder(stage).appendChild(t);
  }
  if (st.done) showCommit(false);
  refresh();
});

refresh();
