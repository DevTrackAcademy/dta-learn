// cp vs mv vs rm: commands animate file cards on a desk. cp peels off a copy,
// mv slides (or renames in place), rm shreds, and globs expand before running.
// Session outcomes (bridge v2): task-<n>-done, overwrote, used-cp-for-move, all-done.

const $ = (id) => document.getElementById(id);
const historyEl = $("history");
const input = $("cmd");
const loose = $("loose");
const trays = $("trays");
const shredder = $("shredder");
const caption = $("caption");
const reduced = DTAKit.reduced;

let props = {};
let files = new Set(); // "notes.txt" or "docs/notes.txt"
let dirs = new Set(); // top-level folder names
let done = [];
let busy = false;
const past = [];
let pastIdx = 0;

const base = (p) => p.slice(p.lastIndexOf("/") + 1);
const dirOf = (p) => (p.includes("/") ? p.slice(0, p.indexOf("/")) : "");
const clean = (p) => p.replace(/^\.\//, "").replace(/\/+$/, "");
const exists = (p) => files.has(p) || dirs.has(p);
const sleep = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const icon = (name) => (/\.(jpe?g|png|gif)$/i.test(name) ? "🖼" : /\.tmp$/.test(name) ? "🗑" : /\.bak$/.test(name) ? "📋" : "📄");

function print(text, cls = "out") {
  const div = document.createElement("div");
  div.className = cls;
  div.textContent = text;
  historyEl.appendChild(div);
  historyEl.scrollTop = historyEl.scrollHeight;
}
function say(text, warn = false) {
  caption.textContent = text;
  caption.classList.toggle("warn", warn);
}

// ── rendering with FLIP ─────────────────────────────────────────────────────
function snapshot() {
  const rects = new Map();
  document.querySelectorAll(".card[data-path]").forEach((el) => rects.set(el.dataset.path, { rect: el.getBoundingClientRect(), html: el.outerHTML }));
  return rects;
}

function cardHtml(p, extra = "") {
  const name = base(p);
  return `<span class="card ${/\.tmp$/.test(name) ? "tmp" : ""} ${extra}" data-path="${esc(p)}"><span class="ico" aria-hidden="true">${icon(name)}</span>${esc(name)}</span>`;
}

function render(t = {}) {
  const before = snapshot();
  const top = [...files].filter((p) => !p.includes("/")).sort();
  loose.innerHTML = top.map((p) => cardHtml(p)).join("") || '<span class="caption" style="opacity:.5">(empty)</span>';
  trays.innerHTML = [...dirs]
    .sort()
    .map((d) => {
      const kids = [...files].filter((p) => dirOf(p) === d).sort();
      return `<div class="tray" data-dir="${esc(d)}" aria-label="Folder ${esc(d)}"><p class="tray-name">📁 ${esc(d)}/</p><div class="tray-items">${kids.map((p) => cardHtml(p)).join("")}</div></div>`;
    })
    .join("");
  $("count").textContent = `${files.size} file${files.size === 1 ? "" : "s"}`;

  // Shred or fade out what disappeared, from where it was.
  for (const [p, { rect, html }] of before) {
    if (exists(p) && !(t.overwritten || []).includes(p)) continue;
    if (t.movedFrom && Object.values(t.movedFrom).includes(p)) continue;
    if ((t.overwritten || []).includes(p)) fadeOverwritten(rect, html);
    else if ((t.shred || []).includes(p)) shred(rect, html);
  }
  if (reduced) return;
  document.querySelectorAll(".card[data-path]").forEach((el) => {
    const p = el.dataset.path;
    const now = el.getBoundingClientRect();
    const fromPath = t.movedFrom?.[p] ?? t.copiedFrom?.[p] ?? (before.has(p) && !(t.overwritten || []).includes(p) ? p : null);
    const from = fromPath ? before.get(fromPath)?.rect : null;
    if (!from) {
      if (t.created?.includes(p)) el.animate([{ transform: "scale(0.6)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 380, easing: "cubic-bezier(0.34,1.56,0.64,1)" });
      return;
    }
    const dx = from.left - now.left;
    const dy = from.top - now.top;
    if (!dx && !dy && !t.copiedFrom?.[p] && !t.renamed?.[p]) return;
    if (t.copiedFrom?.[p]) {
      el.classList.add("new");
      el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 0.2 }, { transform: `translate(${dx}px, ${dy - 18}px) scale(1.08)`, opacity: 0.8, offset: 0.35 }, { transform: "none", opacity: 1 }], { duration: 700, easing: "cubic-bezier(0.16,1,0.3,1)" });
      setTimeout(() => el.classList.remove("new"), 1500);
    } else {
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(0.16,1,0.3,1)" });
      if (t.renamed?.[p]) el.animate([{ color: "transparent" }, { color: "inherit" }], { duration: 500 });
    }
  });
  // A dashed outline where a moved card used to sit.
  for (const [to, fromPath] of Object.entries(t.movedFrom || {})) {
    if (dirOf(to) === dirOf(fromPath)) continue;
    const r = before.get(fromPath)?.rect;
    if (!r) continue;
    const slot = document.createElement("span");
    slot.className = "ghost-slot flyer";
    Object.assign(slot.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    document.body.appendChild(slot);
    slot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900 }).onfinish = () => slot.remove();
  }
}

function clone(rect, html) {
  const wrap = document.createElement("div");
  wrap.className = "flyer";
  wrap.innerHTML = html;
  Object.assign(wrap.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px` });
  document.body.appendChild(wrap);
  return wrap;
}

function shred(rect, html) {
  if (reduced) return;
  const fly = clone(rect, html);
  const sr = shredder.getBoundingClientRect();
  const dx = sr.left + sr.width / 2 - rect.left - rect.width / 2;
  const dy = sr.top - rect.top - rect.height / 2;
  fly.animate([{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) scale(0.8)` }], { duration: 450, easing: "cubic-bezier(0.5,0,0.75,0)", fill: "forwards" }).onfinish = () => {
    fly.remove();
    for (let i = 0; i < 6; i++) {
      const s = document.createElement("span");
      s.className = "strip";
      Object.assign(s.style, { left: `${sr.left + sr.width / 2 - 18 + i * 6}px`, top: `${sr.top}px`, width: "5px", height: "16px" });
      document.body.appendChild(s);
      s.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${(i - 2.5) * 5}px, 28px) rotate(${(i - 2.5) * 9}deg)`, opacity: 0 }], { duration: 600, easing: "ease-in" }).onfinish = () => s.remove();
    }
  };
}

function fadeOverwritten(rect, html) {
  if (reduced) return;
  const fly = clone(rect, html);
  fly.firstElementChild.classList.add("over");
  fly.animate([{ opacity: 1, transform: "none" }, { opacity: 1, transform: "scale(1.06)", offset: 0.3 }, { opacity: 0, transform: "scale(0.7)" }], { duration: 900, fill: "forwards" }).onfinish = () => fly.remove();
}

function bounce(paths) {
  paths.forEach((p) => {
    const el = document.querySelector(`.card[data-path="${CSS.escape(p)}"]`);
    if (el) DTAKit.pulse(el);
  });
}

// ── commands ────────────────────────────────────────────────────────────────
function globMatch(pattern) {
  const re = new RegExp("^" + pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]") + "$");
  const depth = pattern.split("/").length;
  return [...files, ...dirs].filter((p) => p.split("/").length === depth && re.test(p)).sort();
}

function expand(args) {
  let changed = false;
  const out = [];
  for (const a of args) {
    if (/[*?]/.test(a)) {
      const m = globMatch(clean(a));
      if (m.length) {
        out.push(...m);
        changed = true;
        continue;
      }
    }
    out.push(a);
  }
  return { args: out, changed };
}

/** Where `src` ends up when copied or moved to `dst`. */
function target(src, dst) {
  const d = clean(dst);
  if (dirs.has(d)) return `${d}/${base(src)}`;
  if (d.includes("/") && !dirs.has(dirOf(d))) return { error: `'${dst}': No such file or directory` };
  if (d.split("/").length > 2) return { error: "only one folder level in this demo" };
  return d;
}

function cmdCpMv(kind, flags, args) {
  if (args.length < 2) return print(`${kind}: missing destination file operand`, "err");
  const dst = args[args.length - 1];
  const srcs = args.slice(0, -1).map(clean);
  if (srcs.length > 1 && !dirs.has(clean(dst))) return print(`${kind}: target '${dst}' is not a directory`, "err");
  const t = { movedFrom: {}, copiedFrom: {}, overwritten: [], renamed: {}, created: [] };
  let folderMsg = false;
  for (const src of srcs) {
    if (!exists(src)) {
      print(`${kind}: cannot stat '${src}': No such file or directory`, "err");
      continue;
    }
    if (dirs.has(src)) {
      if (kind === "cp" && !flags.includes("r")) {
        print(`cp: -r not specified; omitting directory '${src}'`, "err");
        const tray = document.querySelector(`.tray[data-dir="${CSS.escape(src)}"]`);
        if (tray) DTAKit.shake(tray);
        say("Copying a folder needs -r (recursive).", true);
        continue;
      }
      const d = clean(dst);
      if (dirs.has(d) || d.includes("/")) {
        print(`${kind}: nested folders aren't supported in this demo`, "err");
        continue;
      }
      dirs.add(d);
      for (const f of [...files].filter((p) => dirOf(p) === src)) {
        const nf = `${d}/${base(f)}`;
        files.add(nf);
        if (kind === "mv") {
          files.delete(f);
          t.movedFrom[nf] = f;
        } else t.copiedFrom[nf] = f;
      }
      if (kind === "mv") dirs.delete(src);
      folderMsg = true;
      say(kind === "mv" ? `Renamed the folder ${src} to ${d}. No -r needed for mv.` : `Copied ${src} and everything in it to ${d}.`);
      continue;
    }
    const to = target(src, dst);
    if (typeof to === "object") {
      print(`${kind}: ${to.error}`, "err");
      continue;
    }
    if (to === src) {
      print(`${kind}: '${src}' and '${to}' are the same file`, "err");
      continue;
    }
    if (files.has(to)) t.overwritten.push(to);
    files.add(to);
    if (kind === "mv") {
      files.delete(src);
      t.movedFrom[to] = src;
      if (dirOf(to) === dirOf(src)) t.renamed[to] = true;
    } else t.copiedFrom[to] = src;
  }
  render(t);
  if (t.overwritten.length) {
    say(`${t.overwritten.map(base).join(", ")} was overwritten (no warning!). Use -i to be asked first.`, true);
    DTA.session.attempt({ outcome: "overwrote", correct: false, detail: { overwritten: t.overwritten } });
  } else if (Object.keys(t.renamed).length) say("Rename = move in place. There is no separate rename command.");
  else if (folderMsg) {
    /* folder message already shown */
  } else if (kind === "cp" && Object.keys(t.copiedFrom).length) say(`cp: now there are ${files.size} files. The original stays where it was.`);
  else if (kind === "mv" && Object.keys(t.movedFrom).length ) say("mv: still the same number of files, just somewhere else.");
  if (kind === "cp") checkCpForMove();
}

function cmdRm(flags, args) {
  if (!args.length) return print("rm: missing operand", "err");
  const shredList = [];
  for (const raw of args.map(clean)) {
    if (dirs.has(raw)) {
      if (!flags.includes("r")) {
        print(`rm: cannot remove '${raw}': Is a directory`, "err");
        say("A folder needs rm -r. Check what's inside first with ls!", true);
        continue;
      }
      for (const f of [...files].filter((p) => dirOf(p) === raw)) {
        files.delete(f);
        shredList.push(f);
      }
      dirs.delete(raw);
      continue;
    }
    if (!files.has(raw)) {
      if (!flags.includes("f")) print(`rm: cannot remove '${raw}': No such file or directory`, "err");
      continue;
    }
    files.delete(raw);
    shredList.push(raw);
  }
  render({ shred: shredList });
  if (shredList.length) say(`Deleted ${shredList.length} file${shredList.length === 1 ? "" : "s"}. No recycle bin: they're gone.`);
}

async function run(raw) {
  const line = raw.trim();
  if (!line) return;
  past.push(line);
  pastIdx = past.length;
  const div = document.createElement("div");
  div.className = "in";
  div.innerHTML = `<b>user@dta:~/desk$</b> ${esc(line)}`;
  historyEl.appendChild(div);
  const [name, ...rest] = line.split(/\s+/);
  const flags = rest.filter((a) => /^-[a-zA-Z]+$/.test(a)).join("").replace(/-/g, "").toLowerCase();
  let args = rest.filter((a) => !/^-[a-zA-Z]+$/.test(a));
  const x = expand(args);
  if (x.changed) {
    print(`→ ${name}${flags ? " -" + flags : ""} ${x.args.join(" ")}`, "exp");
    say("The shell expanded the wildcard into names before the command ran.");
    await sleep(450);
    args = x.args;
  }
  switch (name) {
    case "ls": {
      const d = args[0] ? clean(args[0]) : "";
      if (d && !dirs.has(d)) {
        if (files.has(d)) print(d);
        else print(`ls: cannot access '${args[0]}': No such file or directory`, "err");
        break;
      }
      const list = d ? [...files].filter((p) => dirOf(p) === d) : [...files].filter((p) => !p.includes("/"));
      const names = [...list.map(base), ...(d ? [] : [...dirs].map((n) => n + "/"))].sort();
      print(names.join("  ") || "");
      bounce(list);
      break;
    }
    case "cp":
    case "mv":
      cmdCpMv(name, flags, args);
      break;
    case "rm":
      cmdRm(flags, args);
      break;
    case "rmdir":
      for (const a of args.map(clean)) {
        if (!dirs.has(a)) print(`rmdir: failed to remove '${a}': No such file or directory`, "err");
        else if ([...files].some((p) => dirOf(p) === a)) print(`rmdir: failed to remove '${a}': Directory not empty`, "err");
        else dirs.delete(a);
      }
      render({});
      break;
    case "mkdir": {
      const created = [];
      for (const a of args.map(clean)) {
        if (a.includes("/")) print("mkdir: only one folder level in this demo", "err");
        else if (exists(a)) {
          if (!flags.includes("p")) print(`mkdir: cannot create directory '${a}': File exists`, "err");
        } else {
          dirs.add(a);
          created.push(a);
        }
      }
      render({});
      created.forEach((d) => {
        const tray = document.querySelector(`.tray[data-dir="${CSS.escape(d)}"]`);
        if (tray && !reduced) tray.animate([{ transform: "translateY(-24px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(0.34,1.56,0.64,1)" });
      });
      break;
    }
    case "touch": {
      const created = [];
      for (const a of args.map(clean)) {
        const to = target(a, a);
        if (typeof to === "object") print(`touch: cannot touch '${a}': No such file or directory`, "err");
        else if (!exists(a)) {
          files.add(a);
          created.push(a);
        }
      }
      render({ created });
      break;
    }
    case "clear":
      historyEl.innerHTML = "";
      break;
    default:
      print(`${name}: command not found in this demo`, "err");
  }
  checkTasks();
  DTAKit.announce(`${files.size} files. ${caption.textContent}`);
}

// ── tasks ───────────────────────────────────────────────────────────────────
const tasks = () => (props.mode === "tasks" ? props.tasks || [] : []);
const satisfied = (task) => (task.expect.exists || []).every((p) => files.has(p)) && (task.expect.missing || []).every((p) => !files.has(p));

function renderTasks() {
  const list = tasks();
  $("tasks-card").hidden = !list.length;
  document.querySelector(".board").classList.toggle("with-tasks", list.length > 0);
  $("tasks").innerHTML = list.map((t, i) => `<li class="${done[i] ? "done" : ""}">${esc(t.prompt)}</li>`).join("");
}

function checkTasks() {
  const list = tasks();
  if (!list.length) return;
  list.forEach((t, i) => {
    if (!done[i] && satisfied(t)) {
      done[i] = true;
      DTA.session.attempt({ outcome: `task-${i + 1}-done`, correct: true });
    }
  });
  renderTasks();
  DTA.session.progress(done.filter(Boolean).length / list.length);
  if (done.filter(Boolean).length === list.length && !done.all) {
    done.all = true;
    DTAKit.celebrate($("tasks-card"));
    say("All tasks done!");
    DTA.session.attempt({ outcome: "all-done", correct: true });
    DTA.session.complete({ outcome: "all-done" });
  }
}

function checkCpForMove() {
  tasks().forEach((t, i) => {
    if (done[i] || !(t.expect.missing || []).length) return;
    const hasAll = (t.expect.exists || []).every((p) => files.has(p));
    const leftovers = (t.expect.missing || []).filter((p) => files.has(p));
    if (hasAll && leftovers.length) {
      say(`That made a copy, so ${leftovers.join(", ")} is still there. Moving needs mv.`, true);
      DTA.session.attempt({ outcome: "used-cp-for-move", correct: false });
    }
  });
}

// ── wiring ──────────────────────────────────────────────────────────────────
$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (busy) return;
  const v = input.value;
  input.value = "";
  busy = true;
  await run(v);
  busy = false;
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

function reset() {
  files = new Set(props.files || []);
  dirs = new Set(props.folders || []);
  done = [];
  historyEl.innerHTML = "";
  say(props.mode === "tasks" ? "Work through the tasks on the right." : "Try cp, then mv, then rm, and count the files each time.");
  print("Type a command and press Enter. Try: cp notes.txt notes.bak");
  render({});
  renderTasks();
}
$("reset").addEventListener("click", () => {
  reset();
  input.focus();
});
DTA.onProps((p) => {
  props = p || {};
  reset();
});
DTA.session.onHint(() => DTAKit.highlight($("tasks-card")));
