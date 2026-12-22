// Walk the filesystem tree: a fake terminal whose cd/pwd/ls move a "you are here"
// marker through a folder tree, one path segment at a time.
// Session outcomes (bridge v2): reached, bad-path, absolute-used, relative-used.

const HOME = "/home/user";
const $ = (id) => document.getElementById(id);
const historyEl = $("history");
const input = $("cmd");
const promptEl = $("prompt");
const chipsEl = $("chips");
const treeEl = $("tree");
const crumb = $("crumb");
const caption = $("caption");
const goalEl = $("goal");
const reduced = DTAKit.reduced;

let props = {};
let tree = {};
let cwd = HOME;
let prev = null;
let busy = false;
let won = false;
const past = [];
let pastIdx = 0;

const isDir = (p) => Object.prototype.hasOwnProperty.call(tree, p);
const join = (dir, name) => (dir === "/" ? `/${name}` : `${dir}/${name}`);
const parent = (p) => (p === "/" ? "/" : p.slice(0, p.lastIndexOf("/")) || "/");
const tilde = (p) => (p === HOME ? "~" : p.startsWith(HOME + "/") ? "~" + p.slice(HOME.length) : p);
const sleep = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

function print(text, cls = "out") {
  const div = document.createElement("div");
  div.className = cls;
  div.textContent = text;
  historyEl.appendChild(div);
  historyEl.scrollTop = historyEl.scrollHeight;
}

function echoCommand(cmd) {
  const div = document.createElement("div");
  div.className = "in";
  div.innerHTML = `<span class="p">user@dta:${esc(tilde(cwd))}$</span> ${esc(cmd)}`;
  historyEl.appendChild(div);
}

// ── tree ────────────────────────────────────────────────────────────────────
function renderTree() {
  const build = (dir, depth) => {
    const kids = (tree[dir] || []).slice().sort((a, b) => a.replace(/^\./, "").localeCompare(b.replace(/^\./, "")));
    return kids
      .map((name) => {
        const p = join(dir, name);
        const dirNode = isDir(p);
        const cls = ["node", dirNode ? "dir" : "file", name.startsWith(".") ? "hidden" : ""].join(" ");
        const btn = dirNode
          ? `<button type="button" class="${cls}" data-path="${esc(p)}" role="treeitem" aria-level="${depth}" aria-label="${esc(p)}">📁 ${esc(name)}/</button>`
          : `<span class="${cls}" data-path="${esc(p)}" role="treeitem" aria-level="${depth}">📄 ${esc(name)}</span>`;
        const sub = dirNode && (tree[p] || []).length ? `<ul role="group">${build(p, depth + 1)}</ul>` : "";
        return `<li>${btn}${sub}</li>`;
      })
      .join("");
  };
  treeEl.innerHTML = `<li><button type="button" class="node dir" data-path="/" role="treeitem" aria-level="1" aria-label="/">📁 /</button><ul role="group">${build("/", 2)}</ul></li>`;
  markHere();
}

function nodeFor(p) {
  return treeEl.querySelector(`[data-path="${CSS.escape(p)}"]`);
}

function markHere(at = cwd) {
  treeEl.querySelectorAll(".node").forEach((n) => {
    const here = n.dataset.path === at;
    n.classList.toggle("here", here);
    n.classList.toggle("goal", n.dataset.path === props.challenge);
    if (here) n.setAttribute("aria-current", "location");
    else n.removeAttribute("aria-current");
    const pin = n.querySelector(".pin");
    if (pin) pin.remove();
    if (here) n.insertAdjacentHTML("beforeend", ' <span class="pin" aria-hidden="true">📍</span>');
  });
  crumb.textContent = at;
  promptEl.textContent = `user@dta:${tilde(at)}$`;
}

// ── commands ────────────────────────────────────────────────────────────────
function resolveTarget(arg) {
  if (arg === undefined || arg === "" || arg === "~") return { start: HOME, segs: [], absolute: true, viaHome: true };
  if (arg === "-") return { start: prev ?? cwd, segs: [], absolute: true, back: true };
  if (arg.startsWith("~/")) return { start: HOME, segs: arg.slice(2).split("/"), absolute: true, viaHome: true };
  if (arg.startsWith("/")) return { start: "/", segs: arg.slice(1).split("/"), absolute: true };
  return { start: cwd, segs: arg.split("/"), absolute: false };
}

async function cd(arg) {
  const t = resolveTarget(arg);
  if (t.back && prev === null) {
    print("bash: cd: OLDPWD not set", "err");
    return;
  }
  const segs = t.segs.filter((s) => s !== "");
  const label = t.viaHome ? "~" : t.absolute ? "/" : null;
  chipsEl.innerHTML = [label ? `<span class="chip">${label}</span>` : "", ...segs.map((s) => `<span class="chip">${esc(s)}</span>`)].join("");
  const chips = [...chipsEl.children];
  let at = t.absolute || t.back ? t.start : cwd;
  let ci = 0;
  if (label) {
    chips[0].classList.add("on");
    markHere(at);
    await sleep(260);
    chips[0].classList.replace("on", "done");
    ci = 1;
  }
  for (const seg of segs) {
    const chip = chips[ci++];
    chip.classList.add("on");
    let next = at;
    if (seg === "..") next = parent(at);
    else if (seg !== ".") next = join(at, seg);
    if (seg !== "." && seg !== ".." && !isDir(next)) {
      chip.classList.replace("on", "bad");
      const node = nodeFor(at);
      if (node) DTAKit.shake(node);
      const why = (tree[at] || []).includes(seg) ? "Not a directory" : "No such file or directory";
      print(`bash: cd: ${arg}: ${why}`, "err");
      caption.textContent = `"${seg}" isn't a folder inside ${at}. You stayed in ${cwd}.`;
      markHere(cwd);
      DTAKit.announce(`cd failed: ${why}. Still in ${cwd}`);
      DTA.session.attempt({ outcome: "bad-path", correct: false, detail: { path: arg, from: cwd } });
      return;
    }
    at = next;
    markHere(at);
    if (seg === "." && nodeFor(at)) DTAKit.pulse(nodeFor(at));
    await sleep(260);
    chip.classList.replace("on", "done");
  }
  const from = cwd;
  if (at !== cwd) prev = cwd;
  cwd = at;
  markHere(cwd);
  if (t.back) print(cwd);
  caption.textContent = t.back ? `cd - went back to ${cwd}.` : t.absolute ? `Absolute: started from ${t.viaHome ? "~ (" + HOME + ")" : "/"}.` : `Relative: started from ${from}.`;
  const startNode = nodeFor(t.absolute ? (t.viaHome ? HOME : "/") : from);
  if (startNode) {
    startNode.classList.add("start");
    setTimeout(() => startNode.classList.remove("start"), reduced ? 600 : 1400);
  }
  DTAKit.announce(`Now in ${cwd}`);
  DTA.session.attempt({ outcome: t.absolute ? "absolute-used" : "relative-used", correct: true });
  checkGoal();
}

function ls(args) {
  const all = args.includes("-a") || args.includes("-la") || args.includes("-al") || args.includes("-A");
  const target = args.find((a) => !a.startsWith("-"));
  let dir = cwd;
  if (target) {
    const t = resolveTarget(target);
    dir = t.start;
    for (const seg of t.segs.filter(Boolean)) dir = seg === ".." ? parent(dir) : seg === "." ? dir : join(dir, seg);
    if (!isDir(dir)) {
      const base = parent(dir);
      if ((tree[base] || []).includes(dir.slice(dir.lastIndexOf("/") + 1))) return print(target);
      return print(`ls: cannot access '${target}': No such file or directory`, "err");
    }
  }
  const kids = (tree[dir] || []).filter((n) => all || !n.startsWith(".")).sort();
  const names = all ? [".", "..", ...kids] : kids;
  print(names.map((n) => (isDir(join(dir, n)) && n !== "." && n !== ".." ? n + "/" : n)).join("  ") || "");
  kids.forEach((n) => {
    const node = nodeFor(join(dir, n));
    if (node) DTAKit.pulse(node);
  });
  caption.textContent = all ? "-a shows hidden names that start with a dot." : kids.length < (tree[dir] || []).length ? "Some names are hidden. Try ls -a." : `Listed ${dir}.`;
}

async function run(raw) {
  const cmd = raw.trim();
  if (!cmd) return;
  past.push(cmd);
  pastIdx = past.length;
  echoCommand(cmd);
  const [name, ...args] = cmd.split(/\s+/);
  if (name === "pwd") {
    print(cwd);
    crumb.classList.remove("flash");
    void crumb.offsetWidth;
    crumb.classList.add("flash");
    caption.textContent = "pwd prints the absolute path of where you are.";
  } else if (name === "ls") ls(args);
  else if (name === "cd") {
    if (args.length > 1) return print("bash: cd: too many arguments", "err");
    busy = true;
    input.disabled = true;
    await cd(args[0]);
    busy = false;
    input.disabled = false;
    input.focus();
  } else if (name === "clear") historyEl.innerHTML = "";
  else print(`${name}: command not found in this demo (try pwd, ls, cd)`, "err");
}

function checkGoal() {
  if (won || !props.challenge || cwd !== props.challenge) return;
  won = true;
  goalEl.classList.add("won");
  goalEl.textContent = `✓ You reached ${props.challenge}`;
  DTAKit.celebrate(goalEl);
  DTAKit.announce(`Challenge complete: you reached ${props.challenge}`);
  DTA.session.attempt({ outcome: "reached", correct: true });
  DTA.session.complete({ outcome: "reached" });
}

// ── wiring ──────────────────────────────────────────────────────────────────
$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (busy) return;
  const v = input.value;
  input.value = "";
  run(v);
});

input.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp" && past.length) {
    pastIdx = Math.max(0, pastIdx - 1);
    input.value = past[pastIdx];
    e.preventDefault();
  } else if (e.key === "ArrowDown") {
    pastIdx = Math.min(past.length, pastIdx + 1);
    input.value = past[pastIdx] ?? "";
    e.preventDefault();
  }
});

function relativePath(from, to) {
  if (from === to) return ".";
  const a = from === "/" ? [] : from.slice(1).split("/");
  const b = to === "/" ? [] : to.slice(1).split("/");
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return [...Array(a.length - i).fill(".."), ...b.slice(i)].join("/") || ".";
}

treeEl.addEventListener("click", (e) => {
  const node = e.target.closest("button.node");
  if (!node || busy) return;
  const p = node.dataset.path;
  input.value = `cd ${e.shiftKey ? p : relativePath(cwd, p)}`;
  caption.textContent = e.shiftKey ? "Shift+click typed the absolute path." : "Click typed the relative path. Shift+click types the absolute one. Both reach the same folder.";
  input.focus();
});

function reset() {
  cwd = props.start || HOME;
  prev = null;
  won = false;
  historyEl.innerHTML = "";
  chipsEl.innerHTML = "";
  caption.textContent = "";
  goalEl.classList.remove("won");
  goalEl.textContent = props.challenge ? `Challenge: get to ${props.challenge}` : "Explore freely.";
  goalEl.hidden = false;
  renderTree();
  print("Type a command and press Enter. Try: pwd, ls, cd projects");
}

$("reset").addEventListener("click", () => {
  reset();
  input.focus();
});

DTA.onProps((p) => {
  props = p || {};
  tree = props.tree || {};
  if (!isDir("/")) tree["/"] = [];
  reset();
});

DTA.session.onHint(() => DTAKit.highlight(goalEl));
