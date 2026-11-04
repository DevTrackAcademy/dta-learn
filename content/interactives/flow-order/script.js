// Put the GitHub Flow in order. Correct positions light up after each check,
// so the learner can discover the sequence instead of being told it.
// Session outcomes (bridge v2): correct, branch-not-first, pr-before-commits,
// merge-before-review, delete-too-early, out-of-order.

const ORDER = ["branch", "commit", "pr", "review", "merge", "delete"];
const list = document.getElementById("steps");
const status = document.getElementById("status");
const checkBtn = document.getElementById("check");
let done = false;

const sorter = DTAKit.sortable(list, {
  onChange: (order) => {
    clearMarks();
    DTA.session.save({ order, done });
    status.textContent = "";
  },
});

const items = () => Array.from(list.children);
const clearMarks = () => items().forEach((li) => li.classList.remove("dk-ok", "dk-bad"));
const before = (order, a, b) => order.indexOf(a) < order.indexOf(b);

function diagnose(order) {
  if (order[0] !== "branch") return "branch-not-first";
  if (before(order, "pr", "commit")) return "pr-before-commits";
  if (before(order, "merge", "review")) return "merge-before-review";
  if (order.indexOf("delete") !== ORDER.length - 1) return "delete-too-early";
  return "out-of-order";
}

checkBtn.addEventListener("click", () => {
  if (done) return;
  const order = sorter.order();
  let right = 0;
  items().forEach((li, i) => {
    const ok = li.dataset.id === ORDER[i];
    li.classList.toggle("dk-ok", ok);
    if (ok) right++;
  });
  DTA.session.progress(right / ORDER.length);
  if (right === ORDER.length) {
    done = true;
    checkBtn.disabled = true;
    status.textContent = "That's the GitHub Flow.";
    DTAKit.celebrate(list);
    DTA.session.attempt({ outcome: "correct", correct: true });
    DTA.session.complete({ outcome: "correct" });
  } else {
    status.textContent = `${right} of ${ORDER.length} in the right place.`;
    DTAKit.shake(list);
    DTA.session.attempt({ outcome: diagnose(order), correct: false, detail: { order } });
  }
  DTA.session.save({ order, done });
});

// Hints: first point at the first step, then at the review/merge pair.
DTA.session.onHint((index) => {
  const target = index === 0 ? "branch" : "review";
  const li = items().find((x) => x.dataset.id === target);
  if (li) DTAKit.highlight(li);
});

DTA.session.onInit((session) => {
  const st = session.state;
  if (!st || !Array.isArray(st.order)) return;
  for (const id of st.order) {
    const li = items().find((x) => x.dataset.id === id);
    if (li) list.appendChild(li);
  }
  if (st.done) {
    done = true;
    checkBtn.disabled = true;
    items().forEach((li) => li.classList.add("dk-ok"));
    status.textContent = "That's the GitHub Flow.";
  }
});
