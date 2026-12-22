// Permission decoder: switches, the symbolic string, the octal number and a
// plain-English sentence, all kept in sync. Challenges ask for a target mode.
// Session outcomes (bridge v2): correct, too-open, too-closed, world-writable, wrong.

const $ = (id) => document.getElementById(id);
const WHO = [
  { key: "u", name: "User (owner)", short: "Owner" },
  { key: "g", name: "Group", short: "Group" },
  { key: "o", name: "Others", short: "Others" },
];
const BITS = [
  { key: "r", value: 4, file: "read", dir: "list" },
  { key: "w", value: 2, file: "change", dir: "change" },
  { key: "x", value: 1, file: "run", dir: "enter" },
];
const reduced = DTAKit.reduced;

let props = {};
let bits = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; // [who][bit]
let kind = "file";
let chIdx = -1;
let solved = [];

const digit = (w) => bits[w].reduce((s, on, b) => s + (on ? BITS[b].value : 0), 0);
const octal = () => WHO.map((_, w) => digit(w)).join("");
function setOctal(str) {
  bits = WHO.map((_, w) => {
    const d = Number(str[w] || 0);
    return BITS.map((b) => (d & b.value ? 1 : 0));
  });
}

// ── rendering ───────────────────────────────────────────────────────────────
function buildRows() {
  $("rows").innerHTML = WHO.map(
    (who, w) => `<tr><th scope="row" class="who"><i style="background:var(--${who.key})"></i>${who.name}</th>${BITS.map(
      (b, i) => `<td><button type="button" class="sw ${who.key}" role="switch" data-w="${w}" data-b="${i}" aria-label="${who.short} ${kind === "dir" ? b.dir : b.file === "run" ? "execute" : b.file === "change" ? "write" : "read"}"></button></td>`,
    ).join("")}<td class="sum" id="sum-${w}"></td></tr>`,
  ).join("");
  $("rows")
    .querySelectorAll(".sw")
    .forEach((sw) =>
      sw.addEventListener("click", () => {
        const w = Number(sw.dataset.w);
        const b = Number(sw.dataset.b);
        bits[w][b] = bits[w][b] ? 0 : 1;
        update([w * 3 + b]);
      }),
    );
}

function phrase(list) {
  if (!list.length) return "";
  if (list.length === 1) return list[0];
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

function sentence() {
  const verbs = WHO.map((_, w) => BITS.filter((b, i) => bits[w][i]).map((b) => (kind === "dir" ? b.dir : b.file)));
  const describe = (w) => {
    const v = verbs[w];
    if (!v.length) return "can do nothing";
    let s = `can ${phrase(v)}`;
    if (kind === "dir" && bits[w][2] && !bits[w][0]) s += " but not list";
    if (kind === "dir" && !bits[w][2] && (bits[w][0] || bits[w][1])) s += " but not enter";
    return s;
  };
  const parts = [];
  const owner = describe(0);
  const g = describe(1);
  const o = describe(2);
  parts.push(`Owner ${owner}`);
  if (g === o) parts.push(`group and others ${g}`);
  else parts.push(`group ${g}`, `others ${o}`);
  return parts.join("; ") + ".";
}

function update(changed = []) {
  const symbolic = [kind === "dir" ? "d" : "-"];
  WHO.forEach((_, w) => BITS.forEach((b, i) => symbolic.push(bits[w][i] ? b.key : "-")));
  $("symbolic").innerHTML = symbolic
    .map((ch, i) => {
      if (i === 0) return `<span class="cell type" title="type: ${kind === "dir" ? "directory" : "file"}">${ch}</span>`;
      const w = Math.floor((i - 1) / 3);
      return `<button type="button" class="cell ${WHO[w].key} ${ch === "-" ? "off" : ""}" data-i="${i - 1}" aria-label="${WHO[w].short} ${BITS[(i - 1) % 3].key}: ${ch === "-" ? "off" : "on"}">${ch}</button>`;
    })
    .join("");
  $("symbolic")
    .querySelectorAll("button.cell")
    .forEach((c) =>
      c.addEventListener("click", () => {
        const i = Number(c.dataset.i);
        bits[Math.floor(i / 3)][i % 3] ^= 1;
        update([i]);
        $("symbolic").querySelector(`[data-i="${i}"]`)?.focus();
      }),
    );
  changed.forEach((i) => {
    const cell = $("symbolic").querySelector(`[data-i="${i}"]`);
    if (cell && !reduced) cell.animate([{ transform: "rotateX(90deg)" }, { transform: "none" }], { duration: 260, easing: "ease-out" });
  });
  $("rows")
    .querySelectorAll(".sw")
    .forEach((sw) => sw.setAttribute("aria-checked", String(Boolean(bits[sw.dataset.w][sw.dataset.b]))));
  WHO.forEach((_, w) => {
    const terms = BITS.filter((b, i) => bits[w][i]).map((b) => b.value);
    const el = $(`sum-${w}`);
    const before = el.querySelector("b")?.textContent;
    el.innerHTML = `${terms.length ? terms.join("+") : "0"} = <b>${digit(w)}</b>`;
    if (before !== undefined && before !== String(digit(w)) && !reduced) el.querySelector("b").animate([{ transform: "translateY(-60%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260 });
  });
  if (document.activeElement !== $("octal")) $("octal").value = octal();
  $("octal").classList.remove("bad");
  $("octal-help").classList.remove("bad");
  $("octal-help").textContent = "Type 3 digits, each 0–7.";
  $("sentence").textContent = sentence();
  $("cmd").textContent = `chmod ${octal()} ${kind === "dir" ? "folder/" : "file"}`;
  const danger = octal() === "777" ? "⚠ Never 777: anyone can change or replace this." : bits[2][1] ? "⚠ Anyone on the machine can modify this." : "";
  $("danger").hidden = !danger;
  $("danger").textContent = danger;
  ["r", "w", "x"].forEach((k, i) => {
    const b = BITS[i];
    $(`col-${k}`).firstChild.textContent = `${kind === "dir" ? b.dir[0].toUpperCase() + b.dir.slice(1) : ["Read", "Write", "Execute"][i]} `;
  });
}

function setKind(k) {
  kind = k;
  document.querySelectorAll(".kind-btn").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.kind === k)));
  buildRows();
  update();
  DTAKit.announce(`${k === "dir" ? "Directory" : "File"} mode. ${sentence()}`);
}

$("octal").addEventListener("input", (e) => {
  const v = e.target.value.replace(/\s/g, "");
  if (/[^0-7]/.test(v)) {
    e.target.classList.add("bad");
    $("octal-help").classList.add("bad");
    $("octal-help").textContent = "Each digit is 0–7: r(4) + w(2) + x(1).";
    DTAKit.shake(e.target);
    return;
  }
  if (v.length === 3) {
    setOctal(v);
    update([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    DTAKit.announce(sentence());
  }
});
$("octal").addEventListener("blur", () => update());
document.querySelectorAll(".kind-btn").forEach((b) => b.addEventListener("click", () => setKind(b.dataset.kind)));

// ── challenges ──────────────────────────────────────────────────────────────
const challenges = () => props.challenges || [];
function showChallenge() {
  const list = challenges();
  const card = document.querySelector(".challenge");
  card.classList.remove("won");
  if (chIdx < 0 || !list.length) {
    $("ch-num").textContent = "";
    $("ch-prompt").textContent = list.length ? `${list.length} quick challenges: set the right mode, then press Check.` : "";
    $("ch-actions").hidden = true;
    $("start").hidden = !list.length;
    return;
  }
  const c = list[chIdx];
  $("start").hidden = true;
  $("ch-actions").hidden = false;
  $("ch-num").textContent = `${chIdx + 1} of ${list.length}`;
  $("ch-prompt").textContent = c.prompt;
  $("ch-status").textContent = "";
  if (c.kind && c.kind !== kind) setKind(c.kind);
}

function check() {
  const c = challenges()[chIdx];
  if (!c) return;
  const got = octal();
  const want = String(c.answer);
  if (got === want) {
    solved[chIdx] = true;
    document.querySelector(".challenge").classList.add("won");
    $("ch-status").textContent = "✓ Correct!";
    DTAKit.celebrate($("ch-prompt"));
    DTAKit.announce("Correct");
    DTA.session.attempt({ outcome: "correct", correct: true });
    DTA.session.progress(solved.filter(Boolean).length / challenges().length);
    setTimeout(() => {
      if (chIdx < challenges().length - 1) {
        chIdx++;
        showChallenge();
      } else {
        $("ch-prompt").textContent = "All challenges done! 🎉";
        $("ch-actions").hidden = true;
        DTA.session.complete({ outcome: "correct" });
      }
    }, reduced ? 300 : 1100);
    return;
  }
  const g = got.split("").map(Number);
  const w = want.split("").map(Number);
  const superset = g.every((d, i) => (d & w[i]) === w[i]);
  const subset = g.every((d, i) => (d & w[i]) === d);
  let outcome = "wrong";
  let msg = "Not quite. Read the prompt again: who needs which permission?";
  if (bits[2][1] && !(w[2] & 2)) {
    outcome = "world-writable";
    msg = "Others can write to it. That's almost never what you want.";
  } else if (superset) {
    outcome = "too-open";
    msg = "Too open: you've granted more than needed. Switch something off.";
  } else if (subset) {
    outcome = "too-closed";
    msg = "Too closed: someone is missing a permission they need.";
  }
  $("ch-status").textContent = msg;
  DTAKit.shake($("ch-prompt"));
  DTAKit.announce(msg);
  DTA.session.attempt({ outcome, correct: false, detail: { got, want } });
}

$("start").addEventListener("click", () => {
  chIdx = 0;
  showChallenge();
});
$("check").addEventListener("click", check);
$("skip").addEventListener("click", () => {
  chIdx = (chIdx + 1) % challenges().length;
  showChallenge();
});

function reset() {
  setOctal(String(props.start || "644"));
  solved = [];
  chIdx = props.mode === "challenge" ? 0 : -1;
  setKind(props.kind === "dir" ? "dir" : "file");
  showChallenge();
}
$("reset").addEventListener("click", reset);
DTA.onProps((p) => {
  props = p || {};
  reset();
});
DTA.session.onHint(() => DTAKit.highlight($("rows")));
