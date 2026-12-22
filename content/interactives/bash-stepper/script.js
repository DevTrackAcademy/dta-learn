// Step through a script: a deliberately tiny Bash interpreter that runs one logical
// line at a time and shows $1, variables, the [ ] test, output and $?. Nothing real runs.
// Session outcomes (bridge v2): predicted-right, predicted-wrong, finished.

const $ = (id) => document.getElementById(id);
const reduced = DTAKit.reduced;

let props = {};
let progId = "";
let prog = null; // { lines, fs, args, presets }
let ops = []; // parsed instructions, one per line
let st = null; // execution state
let timer = null;
const finishedWith = new Set();

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// ── parsing ─────────────────────────────────────────────────────────────────
function parse(lines) {
  const out = lines.map((raw) => {
    const s = raw.trim();
    let m;
    if (!s || s.startsWith("#")) return { t: "skip" };
    if ((m = s.match(/^for (\w+) in (.+); do$/))) return { t: "for", v: m[1], list: m[2] };
    if (s === "done") return { t: "done" };
    if ((m = s.match(/^if \[ (.+) \]; then$/))) return { t: "if", test: m[1] };
    if (s === "else") return { t: "else" };
    if (s === "fi") return { t: "fi" };
    if ((m = s.match(/^exit(?: (\d+))?$/))) return { t: "exit", code: Number(m[1] ?? 0) };
    if ((m = s.match(/^echo(?: (-n))?(?: (.*))?$/))) return { t: "echo", n: Boolean(m[1]), arg: m[2] ?? "" };
    if ((m = s.match(/^(\w+)=(.*)$/))) return { t: "assign", v: m[1], val: m[2] };
    return { t: "bad" };
  });
  // Pair for/done and if/else/fi.
  const stack = [];
  out.forEach((op, i) => {
    if (op.t === "for" || op.t === "if") stack.push(i);
    else if (op.t === "done") {
      const f = stack.pop();
      if (f !== undefined) {
        out[f].end = i;
        op.start = f;
      }
    } else if (op.t === "else") {
      const f = stack[stack.length - 1];
      if (f !== undefined) out[f].else = i;
      op.owner = f;
    } else if (op.t === "fi") {
      const f = stack.pop();
      if (f !== undefined) {
        out[f].end = i;
        if (out[f].else !== undefined) out[out[f].else].end = i;
      }
    }
  });
  return out;
}

// ── expansion ───────────────────────────────────────────────────────────────
function lookup(name) {
  if (/^\d+$/.test(name)) return name === "0" ? `./${progId}.sh` : st.argv[Number(name) - 1] ?? "";
  if (name === "#") return String(st.argv.length);
  if (name === "@") return st.argv.join(" ");
  if (name === "?") return String(st.status);
  return st.vars[name] ?? "";
}
function expand(word) {
  let s = word.trim();
  if (s.startsWith("'") && s.endsWith("'")) return s.slice(1, -1);
  if (s.startsWith('"') && s.endsWith('"')) s = s.slice(1, -1);
  return s
    .replace(/\$\{(\w+|#|@):-([^}]*)\}/g, (_, n, d) => lookup(n) || d)
    .replace(/\$\{(\w+|#|@)\}/g, (_, n) => lookup(n))
    .replace(/\$(\d|#|@|\?|\w+)/g, (_, n) => lookup(n));
}
function words(list) {
  const seq = list.match(/^\$\(seq (\S+) (\S+)\)$/);
  if (seq) {
    const a = Number(expand(seq[1]));
    const b = Number(expand(seq[2]));
    return Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => String(a + i));
  }
  return list.split(/\s+/).map(expand).filter((w) => w !== "");
}

function evalTest(src) {
  const toks = src.match(/"[^"]*"|'[^']*'|\S+/g) || [];
  let neg = false;
  if (toks[0] === "!") {
    neg = true;
    toks.shift();
  }
  const fs = prog.fs || {};
  let shown = "";
  let result = false;
  let note = "";
  if (toks.length === 2 && /^-[fdzne]$/.test(toks[0])) {
    const v = expand(toks[1]);
    shown = `[ ${neg ? "! " : ""}${toks[0]} "${v}" ]`;
    if (toks[0] === "-f") (result = fs[v] === "f"), (note = fs[v] === "d" ? `${v} is a directory, not a regular file` : fs[v] ? `${v} is a file` : `${v} doesn't exist`);
    if (toks[0] === "-d") (result = fs[v] === "d"), (note = fs[v] === "d" ? `${v} is a directory` : fs[v] ? `${v} is a file` : `${v} doesn't exist`);
    if (toks[0] === "-e") (result = Boolean(fs[v])), (note = fs[v] ? `${v} exists` : `${v} doesn't exist`);
    if (toks[0] === "-z") (result = v === ""), (note = v === "" ? "the string is empty" : "the string isn't empty");
    if (toks[0] === "-n") (result = v !== ""), (note = v !== "" ? "the string isn't empty" : "the string is empty");
  } else if (toks.length === 3) {
    const a = expand(toks[0]);
    const b = expand(toks[2]);
    shown = `[ ${neg ? "! " : ""}"${a}" ${toks[1]} "${b}" ]`;
    const na = Number(a);
    const nb = Number(b);
    result = { "=": a === b, "==": a === b, "!=": a !== b, "-eq": na === nb, "-ne": na !== nb, "-lt": na < nb, "-le": na <= nb, "-gt": na > nb, "-ge": na >= nb }[toks[1]] ?? false;
  } else return { ok: false };
  if (neg) result = !result;
  return { ok: true, shown, result, note };
}

// ── rendering ───────────────────────────────────────────────────────────────
function highlight(line) {
  if (/^\s*#/.test(line)) return `<span class="tok-c">${esc(line)}</span>`;
  return esc(line)
    .replace(/(&quot;.*?&quot;)/g, '<span class="tok-s">$1</span>')
    .replace(/(\$\{?[\w#@?]+(?::-[^}]*)?\}?)/g, '<span class="tok-v">$1</span>')
    .replace(/^(\s*)(if|then|else|fi|for|in|do|done|exit|echo)\b/g, '$1<span class="tok-k">$2</span>')
    .replace(/; (then|do)$/g, '; <span class="tok-k">$1</span>');
}

function renderCode() {
  $("code").innerHTML = prog.lines
    .map((l, i) => `<li data-i="${i}" class="${ops[i].t === "bad" ? "unsupported" : ""}"><span class="ln">${i + 1}</span><span class="src">${highlight(l)}</span></li>`)
    .join("");
}

function placeArrow() {
  const arrow = $("arrow");
  const li = $("code").children[st.pc];
  $("code").querySelectorAll("li").forEach((x) => x.classList.toggle("cur", x === li));
  if (!li || st.finished) {
    arrow.classList.add("hidden");
    return;
  }
  arrow.classList.remove("hidden");
  arrow.style.height = `${li.offsetHeight}px`;
  arrow.style.transform = `translateY(${li.offsetTop}px)`;
}

function renderPanels(changed = null) {
  $("argv").innerHTML = st.argv.length
    ? st.argv.map((a, i) => `<div class="row"><span>$${i + 1}</span><b>"${esc(a)}"</b></div>`).join("") + `<div class="row"><span>$#</span><b>${st.argv.length}</b></div>`
    : '<span class="empty">no arguments ($# = 0)</span>';
  const names = Object.keys(st.vars);
  $("vars").innerHTML = names.length
    ? names.map((n) => `<div class="row ${n === changed ? "flash" : ""}"><span>${esc(n)}${st.iter && st.iter.v === n ? `<span class="iter">iteration ${st.iter.k} of ${st.iter.n}</span>` : ""}</span><b>"${esc(st.vars[n])}"</b></div>`).join("")
    : '<span class="empty">none yet</span>';
  $("output").textContent = st.out;
  const exit = $("exit");
  exit.textContent = st.finished ? String(st.exitCode) : "…";
  exit.className = `exit-badge dk-mono ${st.finished ? (st.exitCode === 0 ? "ok" : "bad") : ""}`;
  $("run-as").textContent = `./${progId}.sh${st.argv.map((a) => ` ${/\s/.test(a) || a === "" ? `"${a}"` : a}`).join("")}`;
  $("step").disabled = st.finished || st.awaitingGuess;
  $("run").disabled = st.finished || st.awaitingGuess;
}

// ── execution ───────────────────────────────────────────────────────────────
function skipToExecutable() {
  while (st.pc < ops.length && ops[st.pc].t === "skip") st.pc++;
  if (st.pc >= ops.length && !st.finished) finish(st.status);
}

function finish(code) {
  st.finished = true;
  st.exitCode = code;
  st.status = code;
  $("status").textContent = `Script finished: exit ${code}`;
  DTAKit.announce(`Script finished with exit code ${code}`);
  if (!reduced) DTAKit.pop($("exit"));
  finishedWith.add(st.argv.join(" "));
  if (finishedWith.size >= 2) {
    DTA.session.attempt({ outcome: "finished", correct: true });
    DTA.session.complete({ outcome: "finished" });
  }
}

function dim(from, to) {
  for (let i = from; i <= to; i++) $("code").children[i]?.classList.add("dim");
}

function step() {
  if (st.finished || st.awaitingGuess) return;
  const op = ops[st.pc];
  let changed = null;
  $("status").textContent = "";
  switch (op.t) {
    case "assign":
      st.vars[op.v] = expand(op.val);
      changed = op.v;
      st.status = 0;
      st.pc++;
      break;
    case "echo": {
      const text = op.arg ? op.arg.match(/"[^"]*"|'[^']*'|\S+/g).map(expand).join(" ") : "";
      st.out += text + (op.n ? "" : "\n");
      st.status = 0;
      st.pc++;
      break;
    }
    case "for": {
      let loop = st.loops[st.pc];
      if (!loop) loop = st.loops[st.pc] = { items: words(op.list), idx: -1 };
      loop.idx++;
      if (loop.idx < loop.items.length) {
        st.vars[op.v] = loop.items[loop.idx];
        st.iter = { v: op.v, k: loop.idx + 1, n: loop.items.length };
        changed = op.v;
        st.pc++;
      } else {
        delete st.loops[st.pc];
        st.iter = null;
        $("status").textContent = `Loop done: ${loop.items.length} iterations.`;
        st.pc = op.end + 1;
      }
      break;
    }
    case "done":
      st.pc = op.start;
      break;
    case "if": {
      if (props.predict && !st.guessed[st.pc]) {
        st.awaitingGuess = true;
        const r = evalTest(op.test);
        $("test").innerHTML = r.ok ? `<span>${esc(r.shown)}</span>` : esc(op.test);
        $("predict").hidden = false;
        renderPanels();
        return;
      }
      const r = evalTest(op.test);
      if (!r.ok) {
        $("status").textContent = "That test isn't supported in this demo.";
        return;
      }
      $("test").innerHTML = `<span>[ ${esc(op.test)} ]</span><span class="arrowr">→</span><span>${esc(r.shown)}</span><span class="arrowr">→</span><span class="res ${r.result ? "t" : "f"}">${r.result ? "true" : "false"}</span>${r.note ? `<span class="arrowr">(${esc(r.note)})</span>` : ""}`;
      if (!reduced) DTAKit.pop($("test"));
      if (r.result) {
        if (op.else !== undefined) dim(op.else, op.end - 1);
        st.pc++;
      } else {
        dim(st.pc + 1, (op.else ?? op.end) - 1);
        st.pc = op.else !== undefined ? op.else + 1 : op.end + 1;
      }
      st.status = r.result ? 0 : 1;
      DTAKit.announce(`Test ${r.shown} is ${r.result ? "true" : "false"}`);
      break;
    }
    case "else":
      st.pc = op.end + 1;
      break;
    case "fi":
      st.pc++;
      break;
    case "exit":
      placeArrow();
      finish(op.code);
      renderPanels();
      return;
    default:
      $("status").textContent = "This line isn't supported in this demo.";
      stop();
      return;
  }
  skipToExecutable();
  placeArrow();
  renderPanels(changed);
}

function restart() {
  stop();
  const raw = $("args").value.trim();
  const argv = raw ? raw.match(/"[^"]*"|\S+/g).map((a) => a.replace(/^"|"$/g, "")) : [];
  st = { pc: 0, vars: {}, argv, out: "", status: 0, finished: false, exitCode: 0, loops: {}, iter: null, guessed: {}, awaitingGuess: false };
  $("code").querySelectorAll("li").forEach((x) => x.classList.remove("dim"));
  $("test").textContent = "—";
  $("predict").hidden = true;
  $("status").textContent = "";
  skipToExecutable();
  placeArrow();
  renderPanels();
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  $("run").textContent = "⏩ Run to end";
}

function runToEnd() {
  if (timer) return stop();
  $("run").textContent = "⏸ Pause";
  let guard = 0;
  timer = setInterval(() => {
    if (st.finished || st.awaitingGuess || guard++ > 500) return stop();
    step();
  }, reduced ? 60 : Number($("speed").value));
}

function loadProgram(id) {
  progId = id;
  prog = (props.programs || {})[id];
  if (!prog) return;
  ops = parse(prog.lines);
  $("args").value = (prog.args || []).join(" ");
  $("presets").innerHTML = (prog.presets || [])
    .filter((p, i, a) => a.length > 1 || p)
    .map((p) => `<button type="button" class="dk-btn preset" data-arg="${esc(p)}">${p === "" ? "(no args)" : esc(p)}</button>`)
    .join("");
  renderCode();
  restart();
}

// ── wiring ──────────────────────────────────────────────────────────────────
$("step").addEventListener("click", step);
$("restart").addEventListener("click", restart);
$("run").addEventListener("click", runToEnd);
$("args").addEventListener("input", restart);
$("program").addEventListener("change", (e) => loadProgram(e.target.value));
$("presets").addEventListener("click", (e) => {
  const b = e.target.closest("[data-arg]");
  if (!b) return;
  $("args").value = b.dataset.arg;
  restart();
});
$("predict").addEventListener("click", (e) => {
  const b = e.target.closest("[data-guess]");
  if (!b) return;
  const r = evalTest(ops[st.pc].test);
  const right = (b.dataset.guess === "yes") === r.result;
  st.guessed[st.pc] = true;
  st.awaitingGuess = false;
  $("predict").hidden = true;
  DTA.session.attempt({ outcome: right ? "predicted-right" : "predicted-wrong", correct: right });
  step();
  $("status").textContent = right ? "✓ You predicted it!" : "Not this time. Read the test panel to see why.";
});
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input, select, textarea")) return;
  if (e.key === " " || e.key === "ArrowRight") {
    e.preventDefault();
    step();
  } else if (e.key === "r" || e.key === "R") restart();
});
window.addEventListener("resize", () => st && placeArrow());

DTA.onProps((p) => {
  props = p || {};
  const ids = Object.keys(props.programs || {});
  const first = ids.includes(props.program) ? props.program : ids[0];
  $("program").innerHTML = ids.map((id) => `<option value="${esc(id)}" ${id === first ? "selected" : ""}>${esc(id)}.sh</option>`).join("");
  $("prog-wrap").hidden = props.allowSwitch === false;
  finishedWith.clear();
  if (first) loadProgram(first);
});
DTA.session.onHint(() => DTAKit.highlight($("test-panel")));
