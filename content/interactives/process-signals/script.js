// Process control room: a fake shell with job control next to a live process table.
// & frees the prompt, Ctrl+Z pauses (it doesn't stop), TERM lets a program clean up,
// KILL doesn't, and a stubborn program ignores TERM.
// Session outcomes (bridge v2): task-<n>-done, used-kill9-first, ctrl-z-not-stop.

const $ = (id) => document.getElementById(id);
const historyEl = $("history");
const input = $("cmd");
const reduced = DTAKit.reduced;

let props = {};
let procs = []; // { pid, name, cmd, state: running|stopped|cleaning, lane: fg|bg, job, gotTerm, timer, ends }
let nextPid = 4211;
let nextJob = 1;
let done = [];
let events = new Set();
const past = [];
let pastIdx = 0;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const program = (name) => (props.programs || {})[name] || { handlesTerm: true, cleanupMs: 0 };
const fgProc = () => procs.find((p) => p.lane === "fg" && p.state !== "stopped");

function print(text, cls = "out") {
  const div = document.createElement("div");
  div.className = cls;
  div.textContent = text;
  historyEl.appendChild(div);
  historyEl.scrollTop = historyEl.scrollHeight;
}
function say(text) {
  $("caption").textContent = text;
  DTAKit.announce(text);
}

// ── table ───────────────────────────────────────────────────────────────────
function cardFor(p) {
  return document.querySelector(`.proc[data-pid="${p.pid}"]`);
}

function render(spawned = null) {
  const before = new Map();
  document.querySelectorAll(".proc").forEach((el) => before.set(el.dataset.pid, el.getBoundingClientRect()));
  for (const lane of ["fg", "bg"]) {
    $(lane).innerHTML = procs
      .filter((p) => p.lane === lane)
      .map(
        (p) => `<div class="proc" data-pid="${p.pid}" role="group" aria-label="Process ${p.pid} ${esc(p.name)} ${p.state}">
          <span class="pid">${p.pid}</span><span class="pname">${esc(p.cmd)}</span>
          <span class="badge ${p.state}">${p.state === "stopped" ? "⏸ stopped" : p.state === "cleaning" ? "cleaning up…" : p.name === "sleep" ? "sleeping" : "running"}</span>
          ${p.state === "cleaning" ? '<span class="bar"><i></i></span>' : ""}</div>`,
      )
      .join("");
  }
  const busy = Boolean(fgProc());
  input.disabled = busy;
  $("spinner").hidden = !busy;
  $("blocked").hidden = !busy;
  if (busy) $("term").focus();
  else if (document.activeElement === $("term") || document.activeElement === document.body) input.focus();
  if (reduced) return;
  document.querySelectorAll(".proc").forEach((el) => {
    const old = before.get(el.dataset.pid);
    const now = el.getBoundingClientRect();
    if (spawned && Number(el.dataset.pid) === spawned) {
      el.animate([{ transform: "scale(0.8)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 360, easing: "cubic-bezier(0.34,1.56,0.64,1)" });
      const pidEl = el.querySelector(".pid");
      const target = spawned;
      const t0 = performance.now();
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / 450);
        pidEl.textContent = String(Math.round(target * k));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } else if (old && (old.left !== now.left || old.top !== now.top)) {
      el.animate([{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(0.16,1,0.3,1)" });
    }
  });
}

function fly(symbol, toEl) {
  return new Promise((resolve) => {
    if (reduced || !toEl) return resolve();
    const from = $("term").getBoundingClientRect();
    const to = toEl.getBoundingClientRect();
    const f = document.createElement("span");
    f.className = "flyer";
    f.textContent = symbol;
    Object.assign(f.style, { left: `${from.left + from.width * 0.6}px`, top: `${from.top + from.height * 0.7}px` });
    document.body.appendChild(f);
    const dx = to.left + to.width / 2 - (from.left + from.width * 0.6);
    const dy = to.top + 10 - (from.top + from.height * 0.7);
    f.animate([{ transform: "none" }, { transform: `translate(${dx / 2}px, ${dy / 2 - 40}px) scale(1.2)`, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px)` }], { duration: 520, easing: "ease-in-out" }).onfinish = () => {
      f.remove();
      resolve();
    };
  });
}

function shatter(el) {
  if (reduced || !el) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 8; i++) {
    const s = document.createElement("span");
    s.className = "shard";
    const w = r.width / 4;
    const h = r.height / 2;
    Object.assign(s.style, { left: `${r.left + (i % 4) * w}px`, top: `${r.top + Math.floor(i / 4) * h}px`, width: `${w}px`, height: `${h}px` });
    document.body.appendChild(s);
    s.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${(i % 4 - 1.5) * 40}px, ${60 + Math.random() * 40}px) rotate(${(i - 4) * 25}deg)`, opacity: 0 }], { duration: 650, easing: "ease-in" }).onfinish = () => s.remove();
  }
}

// ── process lifecycle ───────────────────────────────────────────────────────
function spawn(name, cmd, background, seconds) {
  const pid = nextPid;
  nextPid += 1 + Math.floor(Math.random() * 7);
  const p = { pid, name, cmd: cmd + (background ? " &" : ""), state: "running", lane: background ? "bg" : "fg", job: nextJob++, gotTerm: false };
  if (seconds) p.timer = setTimeout(() => exit(p, "finished"), seconds * 1000);
  procs.push(p);
  if (background) print(`[${p.job}] ${pid}`);
  render(pid);
  if (background && name === "worker.sh") events.add("bg-running:worker.sh");
  say(background ? `${cmd} is running in the background as PID ${pid}. Your prompt is free.` : `${cmd} is running in the foreground. The prompt is blocked until it ends, or you press Ctrl+C or Ctrl+Z.`);
  checkTasks();
}

function exit(p, how) {
  clearTimeout(p.timer);
  const el = cardFor(p);
  procs = procs.filter((x) => x !== p);
  if (how === "killed") {
    shatter(el);
    events.add(`killed:${p.name}`);
  } else if (how === "terminated" || how === "interrupted") events.add(`terminated:${p.name}`);
  if (how === "finished" && p.lane === "fg") say(`${p.cmd} finished, so the prompt is back.`);
  if (p.lane === "bg" && how !== "interrupted") print(`[${p.job}]+  ${how === "killed" ? "Killed" : how === "finished" ? "Done" : "Terminated"}          ${p.cmd.replace(/ &$/, "")}`);
  if (el && !reduced && how !== "killed") el.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(0.9)" }], { duration: 300, fill: "forwards" }).onfinish = () => render();
  else render();
  checkTasks();
}

async function signal(p, sig) {
  const el = cardFor(p);
  const prog = program(p.name);
  if (sig === "KILL") {
    if (prog.handlesTerm && !p.gotTerm && (prog.cleanupMs || 0) > 0) {
      DTA.session.attempt({ outcome: "used-kill9-first", correct: false });
      say(`KILL stopped ${p.name} instantly: no cleanup, progress lost. Plain kill (TERM) would have let it save first.`);
    } else say(`KILL: the kernel removed ${p.pid} immediately. It can't be ignored.`);
    await fly("⚡", el);
    exit(p, "killed");
    return;
  }
  if (sig === "STOP") {
    p.state = "stopped";
    p.lane = "bg";
    render();
    return;
  }
  if (sig === "CONT") {
    p.state = "running";
    render();
    return;
  }
  // TERM or INT
  await fly("✉️", el);
  p.gotTerm = true;
  if (!prog.handlesTerm) {
    if (el) DTAKit.shake(el);
    print(`(${p.name} ignored ${sig})`, "sig");
    say(`${p.name} ignored ${sig}. When a program won't listen, kill -9 is the last resort.`);
    return;
  }
  if (p.state === "stopped") {
    p.state = "running";
    print(`(continuing ${p.pid} so it can handle ${sig})`, "sig");
  }
  if (prog.cleanupMs) {
    p.state = "cleaning";
    render();
    const bar = cardFor(p)?.querySelector(".bar i");
    if (bar && !reduced) bar.animate([{ width: "0%" }, { width: "100%" }], { duration: prog.cleanupMs, fill: "forwards" });
    say(`${p.name} received ${sig} and is cleaning up: ${prog.cleanupText || "finishing work"}`);
    await new Promise((r) => setTimeout(r, reduced ? 50 : prog.cleanupMs));
    if (prog.cleanupText) print(`${p.name}: ${prog.cleanupText}`);
  } else say(`${p.name} received ${sig} and exited.`);
  exit(p, sig === "INT" ? "interrupted" : "terminated");
}

function findTarget(arg) {
  if (!arg) return null;
  if (arg.startsWith("%")) return procs.find((p) => p.job === Number(arg.slice(1))) || null;
  return procs.find((p) => p.pid === Number(arg)) || null;
}

// ── shell ───────────────────────────────────────────────────────────────────
function run(raw) {
  const line = raw.trim();
  if (!line) return;
  past.push(line);
  pastIdx = past.length;
  const div = document.createElement("div");
  div.className = "in";
  div.innerHTML = `<b>user@dta:~$</b> ${esc(line)}`;
  historyEl.appendChild(div);
  const bgMode = /&\s*$/.test(line) && !/&&\s*$/.test(line);
  const words = line.replace(/&\s*$/, "").trim().split(/\s+/);
  const [cmd, ...args] = words;
  const name = cmd.replace(/^\.\//, "");

  if (cmd === "sleep") {
    const n = Number(args[0]);
    if (!(n > 0)) return print("sleep: missing operand", "err");
    return spawn("sleep", `sleep ${n}`, bgMode, Math.min(n, 600));
  }
  if (cmd === "./worker.sh" || cmd === "./stubborn") {
    const stoppedTwin = procs.find((p) => p.name === name && p.state === "stopped");
    if (stoppedTwin) {
      DTA.session.attempt({ outcome: "ctrl-z-not-stop", correct: false });
      say(`Careful: Ctrl+Z only paused ${name} (PID ${stoppedTwin.pid}). It's still there. Check jobs.`);
    }
    return spawn(name, cmd, bgMode);
  }
  if (cmd === "worker.sh" || cmd === "stubborn") return print(`bash: ${cmd}: command not found   (it's not on your PATH: run it as ./${cmd})`, "err");
  switch (cmd) {
    case "jobs":
      procs
        .filter((p) => p.lane === "bg")
        .forEach((p, i, arr) => print(`[${p.job}]${i === arr.length - 1 ? "+" : "-"}  ${p.state === "stopped" ? "Stopped" : "Running"}                 ${p.cmd.replace(/ &$/, "")}${p.state === "stopped" ? "" : " &"}`));
      return;
    case "ps":
      print("    PID TTY          TIME CMD");
      print("   4100 pts/0    00:00:00 bash");
      procs.forEach((p) => print(`${String(p.pid).padStart(7)} pts/0    00:00:00 ${p.name === "sleep" ? "sleep" : p.name === "worker.sh" ? "worker.sh" : p.name}`));
      print(`${String(nextPid).padStart(7)} pts/0    00:00:00 ps`);
      return;
    case "pgrep": {
      const pat = args.filter((a) => !a.startsWith("-")).join(" ");
      if (!pat) return print("pgrep: no matching criteria specified", "err");
      const full = args.includes("-a") || args.includes("-af") || args.includes("-fa");
      const hits = procs.filter((p) => p.cmd.includes(pat) || p.name.includes(pat));
      hits.forEach((p) => {
        print(full ? `${p.pid} ${p.cmd.replace(/ &$/, "")}` : String(p.pid));
        const el = cardFor(p);
        if (el) DTAKit.pulse(el);
      });
      return;
    }
    case "kill": {
      let sig = "TERM";
      const targets = [];
      for (const a of args) {
        if (/^-(9|KILL|SIGKILL)$/i.test(a)) sig = "KILL";
        else if (/^-(15|TERM|SIGTERM)$/i.test(a)) sig = "TERM";
        else if (/^-(2|INT|SIGINT)$/i.test(a)) sig = "INT";
        else if (/^-(STOP|SIGSTOP|19)$/i.test(a)) sig = "STOP";
        else if (/^-(CONT|SIGCONT|18)$/i.test(a)) sig = "CONT";
        else targets.push(a);
      }
      if (!targets.length) return print("kill: usage: kill [-s sigspec | -signum] pid | jobspec ...", "err");
      for (const t of targets) {
        const p = findTarget(t);
        if (!p) print(`bash: kill: (${t}) - No such process`, "err");
        else signal(p, sig);
      }
      return;
    }
    case "pkill": {
      const sig = args.some((a) => /^-(9|KILL)$/i.test(a)) ? "KILL" : "TERM";
      const pat = args.filter((a) => !a.startsWith("-")).join(" ");
      const hits = procs.filter((p) => p.cmd.includes(pat) || p.name.includes(pat));
      hits.forEach((p) => signal(p, sig));
      return;
    }
    case "fg":
    case "bg": {
      const p = args[0] ? findTarget(args[0]) : [...procs].reverse().find((x) => x.lane === "bg");
      if (!p) return print(`bash: ${cmd}: ${args[0] || "current"}: no such job`, "err");
      if (cmd === "fg") {
        if (fgProc()) return print("bash: fg: a job is already in the foreground", "err");
        p.lane = "fg";
        p.state = "running";
        p.cmd = p.cmd.replace(/ &$/, "");
        print(p.cmd);
        say(`${p.name} is back in the foreground: the prompt is blocked again.`);
      } else {
        p.state = "running";
        if (!p.cmd.endsWith("&")) p.cmd += " &";
        print(`[${p.job}]+ ${p.cmd}`);
        if (p.name === "worker.sh") events.add("bg-running:worker.sh");
        say(`${p.name} resumed in the background.`);
      }
      render();
      checkTasks();
      return;
    }
    case "clear":
      historyEl.innerHTML = "";
      return;
    default:
      print(`${cmd}: command not found in this demo`, "err");
  }
}

function ctrl(key) {
  const p = fgProc();
  if (!p) {
    print(key === "C" ? "^C" : "^Z");
    return;
  }
  print(key === "C" ? "^C" : "^Z", "sig");
  if (key === "C") {
    if (!program(p.name).handlesTerm) {
      DTAKit.shake(cardFor(p));
      say(`${p.name} ignored Ctrl+C too. Press Ctrl+Z, then kill -9 its PID.`);
      return;
    }
    signal(p, "INT");
  } else {
    p.state = "stopped";
    p.lane = "bg";
    print(`[${p.job}]+  Stopped                 ${p.cmd}`);
    render();
    say(`Ctrl+Z paused ${p.name} (PID ${p.pid}). It still exists: bg resumes it in the background, fg brings it back.`);
  }
}

// ── tasks ───────────────────────────────────────────────────────────────────
function renderTasks() {
  const list = props.tasks || [];
  $("tasks").hidden = !list.length || props.mode === "explore";
  $("tasks").innerHTML = list.map((t, i) => `<li class="${done[i] ? "done" : ""}">${esc(t.prompt)}</li>`).join("");
}
function checkTasks() {
  const list = props.mode === "explore" ? [] : props.tasks || [];
  list.forEach((t, i) => {
    if (!done[i] && events.has(t.expect)) {
      done[i] = true;
      DTA.session.attempt({ outcome: `task-${i + 1}-done`, correct: true });
    }
  });
  renderTasks();
  if (list.length) DTA.session.progress(done.filter(Boolean).length / list.length);
  if (list.length && done.filter(Boolean).length === list.length && !done.all) {
    done.all = true;
    DTAKit.celebrate($("tasks"));
    say("All tasks done! You can start, find and stop processes.");
    DTA.session.complete({ outcome: "all-done" });
  }
}

// ── wiring ──────────────────────────────────────────────────────────────────
$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (fgProc()) return;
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
document.addEventListener("keydown", (e) => {
  if (!e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === "z" || (k === "c" && (fgProc() || !window.getSelection()?.toString()))) {
    if (k === "c" && !fgProc() && document.activeElement !== input) return;
    e.preventDefault();
    ctrl(k.toUpperCase());
  }
});
$("ctrl-c").addEventListener("click", () => ctrl("C"));
$("ctrl-z").addEventListener("click", () => ctrl("Z"));

function reset() {
  procs.forEach((p) => clearTimeout(p.timer));
  procs = [];
  nextPid = 4211;
  nextJob = 1;
  done = [];
  events = new Set();
  historyEl.innerHTML = "";
  print("Try: ./worker.sh &   then   jobs   then   kill <PID>");
  $("caption").textContent = "";
  render();
  renderTasks();
}
$("reset").addEventListener("click", reset);
DTA.onProps((p) => {
  props = p || {};
  reset();
});
DTA.session.onHint(() => DTAKit.highlight($("tasks")));
