// find, test by test: every entry under the root is checked against every test
// (they combine with AND); entries that fail drop out with the test that stopped them.
// Session outcomes (bridge v2): solved, included-dirs, size-sign, unquoted-glob, wrong.

const $ = (id) => document.getElementById(id);
const reduced = DTAKit.reduced;
const PLACEHOLDER = { "-name": "*.csv", "-iname": "*.CSV", "-type": "f", "-size": "+1M", "-mtime": "-7" };

let props = {};
let goalId = "";
let entries = []; // { rel, type, size, days }
let tests = []; // { test, value, quoted, expanded? }

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const baseName = (rel) => rel.replace(/\/$/, "").split("/").pop();
const display = (e) => (e.rel === "" ? props.root || "~/data" : `${props.root || "~/data"}/${e.rel.replace(/\/$/, "")}`);
function human(n) {
  if (n >= 1048576) return `${(n / 1048576).toFixed(1)}M`;
  if (n >= 1024) return `${(n / 1024).toFixed(n >= 10240 ? 0 : 1)}K`;
  return `${n}B`;
}

// ── data ────────────────────────────────────────────────────────────────────
function buildEntries() {
  const map = new Map();
  map.set("", { rel: "", type: "d", size: 4096, days: 1 });
  for (const f of props.files || []) {
    const isDir = f.type === "d" || f.path.endsWith("/");
    const rel = f.path.replace(/\/$/, "");
    const parts = rel.split("/");
    for (let i = 1; i < parts.length; i++) {
      const d = parts.slice(0, i).join("/");
      if (!map.has(d)) map.set(d, { rel: d, type: "d", size: 4096, days: f.days ?? 1 });
      else map.get(d).days = Math.min(map.get(d).days, f.days ?? 1);
    }
    map.set(rel, { rel, type: isDir ? "d" : "f", size: isDir ? 4096 : f.size ?? 0, days: f.days ?? 0 });
  }
  entries = [...map.values()].sort((a, b) => {
    const pa = a.rel.split("/");
    const pb = b.rel.split("/");
    for (let i = 0; i < Math.min(pa.length, pb.length); i++) if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
    return pa.length - pb.length;
  });
}

// ── tests ───────────────────────────────────────────────────────────────────
function globRe(pattern, ci) {
  return new RegExp("^" + pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", ci ? "i" : "");
}

function numeric(value, actual) {
  const m = String(value).match(/^([+-]?)(\d+)$/);
  if (!m) return null;
  const n = Number(m[2]);
  return m[1] === "+" ? actual > n : m[1] === "-" ? actual < n : actual === n;
}

function passes(t, e) {
  const value = t.expanded ?? t.value;
  switch (t.test) {
    case "-name":
    case "-iname":
      return globRe(value, t.test === "-iname").test(e.rel === "" ? baseName(props.root || "data") : baseName(e.rel));
    case "-type":
      return e.type === value;
    case "-size": {
      const m = String(value).match(/^([+-]?\d+)([ckMGb]?)$/);
      if (!m) return false;
      const unit = { c: 1, k: 1024, M: 1048576, G: 1073741824, b: 512, "": 512 }[m[2]];
      return numeric(m[1], Math.ceil(e.size / unit));
    }
    case "-mtime":
      return numeric(value, Math.floor(e.days));
  }
  return true;
}

function validate(test, value) {
  if (!value) return "Type a value.";
  if (test === "-type" && !/^[fd]$/.test(value)) return "-type takes f (files) or d (directories).";
  if (test === "-size" && !/^[+-]?\d+[ckMGb]?$/.test(value)) return "Like +1M, -10k or 20c.";
  if (test === "-mtime" && !/^[+-]?\d+$/.test(value)) return "Like -7 or +30 (days).";
  return "";
}

// ── rendering ───────────────────────────────────────────────────────────────
function label(t) {
  if (t.test === "-name" || t.test === "-iname") return t.expanded ? `${t.test} ${t.expanded}` : t.quoted ? `${t.test} "${t.value}"` : `${t.test} ${t.value}`;
  return `${t.test} ${t.value}`;
}

function results() {
  return entries.filter((e) => tests.every((t) => passes(t, e)));
}

function render(sweep = false) {
  $("root").textContent = props.root || "~/data";
  $("chips").innerHTML = tests
    .map((t, i) => `<span class="tchip ${t.warn ? "warn" : ""}">${esc(label(t))}<button type="button" data-rm="${i}" aria-label="Remove ${esc(label(t))}">×</button></span>`)
    .join("");
  const maxSize = Math.max(...entries.filter((e) => e.type === "f").map((e) => e.size), 1);
  $("rows").innerHTML = entries
    .map((e) => {
      const fail = tests.find((t) => !passes(t, e));
      const depth = e.rel === "" ? 0 : e.rel.split("/").length;
      const name = e.rel === "" ? `${props.root || "~/data"}/` : `${baseName(e.rel)}${e.type === "d" ? "/" : ""}`;
      const pct = e.type === "f" ? Math.max(2, Math.round((Math.log10(e.size + 1) / Math.log10(maxSize + 1)) * 100)) : 0;
      return `<li class="row ${e.type === "d" ? "dir" : ""} ${fail ? "out" : tests.length ? "pass" : ""}" data-rel="${esc(e.rel)}">
        <span class="name" style="padding-left:${depth * 0.9}rem">${e.type === "d" ? "📁" : "📄"} ${esc(name)}</span>
        ${fail ? `<span class="why">✗ ${esc(label(fail))}</span>` : `<span class="size-bar">${e.type === "f" ? `<b style="width:${pct}%"></b>` : ""}</span>`}
        <span class="size">${e.type === "f" ? human(e.size) : "dir"}</span>
        <span class="age">${e.days === 0 ? "today" : `${e.days}d ago`}</span>
      </li>`;
    })
    .join("");
  const res = results();
  $("results").innerHTML = res.length ? res.map((e) => `<li>${esc(display(e))}</li>`).join("") : '<li class="none">(nothing matches every test)</li>';
  if (sweep && !reduced) {
    const rows = [...$("rows").children];
    rows.forEach((r, i) => setTimeout(() => {
      r.classList.add("sweep");
      setTimeout(() => r.classList.remove("sweep"), 140);
    }, (i * 600) / rows.length));
  }
  $("status").textContent = "";
}

function showRibbon() {
  const bad = tests.find((t) => (t.test === "-name" || t.test === "-iname") && !t.quoted && /[*?]/.test(t.value));
  if (!bad) {
    $("ribbon").hidden = true;
    return;
  }
  $("ribbon").hidden = false;
  $("ribbon").textContent = bad.expanded
    ? `Unquoted, the shell expanded ${bad.value} to "${bad.expanded}" using the current folder before find even ran. Quote the pattern!`
    : `Unquoted ${bad.value} only works here because nothing in the current folder matches it. Quote it anyway.`;
}

// ── interactions ────────────────────────────────────────────────────────────
$("test").addEventListener("change", () => {
  const t = $("test").value;
  $("value").placeholder = PLACEHOLDER[t];
  $("quoted-wrap").hidden = !(t === "-name" || t === "-iname");
});

$("add").addEventListener("submit", (e) => {
  e.preventDefault();
  const test = $("test").value;
  const value = $("value").value.trim().replace(/^["']|["']$/g, "");
  const err = validate(test, value);
  $("add-help").textContent = err;
  if (err) {
    DTAKit.shake($("value"));
    return;
  }
  const t = { test, value, quoted: (test === "-name" || test === "-iname") ? $("quoted").checked : true };
  if (!t.quoted && /[*?]/.test(value)) {
    const re = globRe(value, false);
    const hits = (props.cwdFiles || []).filter((f) => re.test(f));
    if (hits.length) {
      t.expanded = hits.join(" ");
      t.warn = true;
    }
  }
  tests.push(t);
  $("value").value = "";
  render(true);
  showRibbon();
  DTAKit.announce(`Added ${label(t)}. ${results().length} matches.`);
});

$("chips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-rm]");
  if (!b) return;
  const [t] = tests.splice(Number(b.dataset.rm), 1);
  render(true);
  showRibbon();
  DTAKit.announce(`Removed ${label(t)}. ${results().length} matches.`);
});

function goal() {
  return (props.challenges || {})[goalId];
}
function showGoal() {
  $("goal").textContent = goal()?.prompt ?? "Explore freely.";
  $("goal").classList.remove("won");
}
$("goal-pick").addEventListener("change", (e) => {
  goalId = e.target.value;
  showGoal();
});

$("check").addEventListener("click", () => {
  const g = goal();
  if (!g) return;
  const got = results().map((e) => e.rel).sort();
  const want = g.expect.map((p) => p.replace(/\/$/, "")).sort();
  const unquoted = tests.some((t) => (t.test === "-name" || t.test === "-iname") && !t.quoted && /[*?]/.test(t.value));
  if (!unquoted && got.length === want.length && got.every((p, i) => p === want[i])) {
    $("goal").classList.add("won");
    $("status").textContent = "✓ Exactly right!";
    DTAKit.celebrate($("goal"));
    DTA.session.attempt({ outcome: "solved", correct: true });
    DTA.session.complete({ outcome: "solved" });
    return;
  }
  let outcome = "wrong";
  let msg = "Not quite. Compare find's output with the goal.";
  const sizeChip = tests.find((t) => t.test === "-size");
  if (unquoted) {
    outcome = "unquoted-glob";
    msg = "Quote the -name pattern so the shell passes it to find unchanged.";
  } else if (want.every((p) => got.includes(p)) && results().some((e) => e.type === "d")) {
    outcome = "included-dirs";
    msg = "Folders sneaked in. Add -type f to keep only files.";
  } else if (sizeChip && /^-/.test(sizeChip.value) && g.expect.some((p) => entries.find((e) => e.rel === p)?.size > 1048576)) {
    outcome = "size-sign";
    msg = "-size -1M means smaller than 1 MiB. Use + for bigger.";
  }
  $("status").textContent = msg;
  DTAKit.shake($("goal"));
  DTAKit.announce(msg);
  DTA.session.attempt({ outcome, correct: false, detail: { got } });
});

$("reset").addEventListener("click", () => {
  tests = [];
  render();
  showRibbon();
  showGoal();
});

DTA.onProps((p) => {
  props = p || {};
  buildEntries();
  const ch = props.challenges || {};
  goalId = ch[props.challenge] ? props.challenge : Object.keys(ch)[0] || "";
  $("goal-pick").innerHTML = Object.keys(ch)
    .map((id) => `<option value="${esc(id)}" ${id === goalId ? "selected" : ""}>${esc(id.replace(/-/g, " "))}</option>`)
    .join("");
  tests = [];
  $("value").placeholder = PLACEHOLDER[$("test").value];
  render();
  showRibbon();
  showGoal();
});
DTA.session.onHint(() => DTAKit.highlight($("add")));
