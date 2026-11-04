// Two views of replication.
//  mode "lag": a primary and two async replicas. Save, then reload: does Asha see her own write?
//  mode "cap": three nodes, cut the network, and choose consistency (CP) or availability (AP).
// props: { mode: "lag" | "cap", lag: seconds, ryw: bool }. Article animation.

const $ = (id) => document.getElementById(id);
let mode = "lag";
let timers = [];
const log = [];

function say(text, cls = "") {
  log.unshift({ text, cls });
  log.length = Math.min(log.length, 5);
  $("log").replaceChildren(...log.map((l) => Object.assign(document.createElement("li"), { className: l.cls, textContent: l.text })));
}
function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

// ───────────── lag mode ─────────────
const L = { lag: 2, ryw: false, version: 1, replicas: [1, 1], lastWrite: -1e9, rr: 0, readAt: null, syncing: [false, false] };
const NAMES = ["Asha K", "Asha Kumar", "Asha R. Kumar", "Asha ✨", "A. Kumar"];
const nameOf = (v) => NAMES[(v - 1) % NAMES.length];

function renderLag() {
  $("lag-out").textContent = L.lag === 0 ? "0 s (synchronous)" : `${L.lag} s`;
  const nodes = [
    { role: "primary · writes", v: L.version, cls: "primary" + (L.readAt === "primary" ? " read" : "") },
    { role: "replica 1", v: L.replicas[0], cls: (L.syncing[0] ? "syncing" : "") + (L.readAt === 0 ? " read" : "") },
    { role: "replica 2", v: L.replicas[1], cls: (L.syncing[1] ? "syncing" : "") + (L.readAt === 1 ? " read" : "") },
  ];
  $("nodes").replaceChildren(
    ...nodes.map((n) => {
      const d = document.createElement("div");
      d.className = "node " + n.cls;
      d.innerHTML = `<p class="role">${n.role}</p><p class="val"></p>`;
      d.querySelector(".val").textContent = `${nameOf(n.v)} · v${n.v}`;
      return d;
    }),
  );
}
function save() {
  L.version++;
  L.lastWrite = performance.now();
  const v = L.version;
  say(`write → primary: name = "${nameOf(v)}" (v${v})`);
  [0, 1].forEach((i) => {
    L.syncing[i] = true;
    // replica 2 is a little further behind than replica 1
    timers.push(
      setTimeout(() => {
        L.replicas[i] = Math.max(L.replicas[i], v);
        L.syncing[i] = L.replicas[i] < L.version;
        renderLag();
      }, L.lag * 1000 * (i === 0 ? 1 : 1.4)),
    );
  });
  renderLag();
  $("note").textContent = L.lag ? "The primary has the new name. The replicas get it in the background, after the replication lag." : "Zero lag means synchronous replication: every write waits for the replicas, so writes are slower.";
}
function read() {
  const recent = performance.now() - L.lastWrite < 5000;
  let seen;
  if (L.ryw && recent) {
    L.readAt = "primary";
    seen = L.version;
    say(`read → primary (wrote ${((performance.now() - L.lastWrite) / 1000).toFixed(1)} s ago): "${nameOf(seen)}"`, "good");
  } else {
    L.readAt = L.rr;
    seen = L.replicas[L.rr];
    const stale = seen < L.version;
    say(`read → replica ${L.rr + 1}: "${nameOf(seen)}"${stale ? ` — STALE, primary has v${L.version}` : ""}`, stale ? "bad" : "good");
    L.rr = (L.rr + 1) % 2;
  }
  renderLag();
  if (seen < L.version) $("note").textContent = "Asha just saved her name and the page shows the old one. She'll think the save failed. That's replication lag. Turn on read-your-writes.";
  else if (L.ryw && recent) $("note").textContent = "Read-your-writes: for a few seconds after her own write, Asha's reads go to the primary. Everyone else still reads from replicas.";
  else $("note").textContent = "Reads spread across replicas, which is how replicas scale read traffic.";
}

// ───────────── cap mode ─────────────
const C = { choice: "cp", cut: false, vals: [1, 1, 1] };
function renderCap() {
  for (const b of document.querySelectorAll(".choice")) b.setAttribute("aria-pressed", String(b.dataset.choice === C.choice));
  const box = $("cap");
  box.replaceChildren();
  ["A", "B", "C"].forEach((n, i) => {
    const d = document.createElement("div");
    d.className = "node" + (C.cut && i === 2 ? " cut" : "");
    d.innerHTML = `<p class="role">node ${n}${C.cut ? (i < 2 ? " · majority" : " · minority") : ""}</p><p class="val">stock = ${C.vals[i]}</p>`;
    box.appendChild(d);
  });
  if (C.cut) box.appendChild(Object.assign(document.createElement("div"), { className: "wall" }));
  $("cut").textContent = C.cut ? "Heal the network" : "Cut the network";
}
function capWrite(side) {
  const idx = side === "left" ? [0, 1] : [2];
  const others = side === "left" ? [2] : [0, 1];
  const v = Math.max(...C.vals) + 1;
  if (!C.cut) {
    C.vals = [v, v, v];
    say(`write stock=${v} → replicated to all 3 nodes`, "good");
    $("note").textContent = "No partition: you get consistency and availability. CAP only forces a choice while the network is split.";
  } else if (C.choice === "cp" && side === "right") {
    say("write via C → 503: C can't reach a majority, so it refuses", "bad");
    $("note").textContent = "CP: the minority side stays consistent by refusing writes (and reads). Users on that side see errors. Right for payments and inventory.";
  } else {
    idx.forEach((i) => (C.vals[i] = v));
    say(`write stock=${v} via ${side === "left" ? "A" : "C"} → accepted (can't reach ${others.map((i) => "ABC"[i]).join(", ")})`, C.choice === "ap" && side === "right" ? "bad" : "good");
    $("note").textContent =
      C.choice === "ap" ? "AP: every node keeps answering, but the two sides now disagree. Fine for likes or ETAs; dangerous for stock." : "The majority side (A, B) still has a quorum, so it keeps working in CP mode.";
  }
  renderCap();
}
function capRead() {
  const diverged = new Set(C.vals).size > 1;
  say(`read from A: stock = ${C.vals[0]}${diverged ? ` (C says ${C.vals[2]})` : ""}`, diverged ? "bad" : "good");
}
function toggleCut() {
  if (C.cut) {
    const diverged = new Set(C.vals).size > 1;
    const winner = Math.max(...C.vals);
    if (diverged) say(`healed: nodes disagree. Last-write-wins keeps ${winner}, and the other side's write is silently lost`, "bad");
    else say("healed: nothing to reconcile");
    C.vals = [winner, winner, winner];
    $("note").textContent = diverged ? "AP systems must reconcile after a partition: last-write-wins (which loses data), version vectors, or CRDTs." : "In CP mode there's nothing to merge: the minority never accepted writes.";
  } else {
    say("network cut: C can't talk to A or B");
    $("note").textContent = "A partition. Now choose: should C keep answering (AP) or refuse until it can reach a majority (CP)?";
  }
  C.cut = !C.cut;
  renderCap();
}

// ───────────── wiring ─────────────
function reset() {
  clearTimers();
  log.length = 0;
  $("log").replaceChildren();
  Object.assign(L, { version: 1, replicas: [1, 1], lastWrite: -1e9, rr: 0, readAt: null, syncing: [false, false] });
  Object.assign(C, { cut: false, vals: [1, 1, 1] });
  $("note").textContent = mode === "lag" ? "Asha changes her display name, then reloads her profile. Try it with 2 s of lag." : "Three nodes hold the stock count for one item. Cut the network, then try writing on each side.";
  renderLag();
  renderCap();
}
$("lag").addEventListener("input", (e) => ((L.lag = Number(e.target.value)), renderLag()));
$("ryw").addEventListener("change", (e) => (L.ryw = e.target.checked));
$("save").addEventListener("click", save);
$("read").addEventListener("click", read);
$("cut").addEventListener("click", toggleCut);
$("w-left").addEventListener("click", () => capWrite("left"));
$("w-right").addEventListener("click", () => capWrite("right"));
$("r-left").addEventListener("click", capRead);
for (const b of document.querySelectorAll(".choice")) b.addEventListener("click", () => ((C.choice = b.dataset.choice), reset()));
$("reset").addEventListener("click", reset);

DTA.onProps((p) => {
  mode = p && p.mode === "cap" ? "cap" : "lag";
  L.lag = p && Number.isFinite(p.lag) ? p.lag : 2;
  L.ryw = Boolean(p && p.ryw);
  $("lag").value = L.lag;
  $("ryw").checked = L.ryw;
  $("lag-ui").hidden = mode !== "lag";
  $("cap-ui").hidden = mode !== "cap";
  $("eyebrow").textContent = mode === "lag" ? "Replication lag" : "CAP: a network partition";
  $("mode-chip").textContent = mode === "lag" ? "1 primary · 2 async replicas" : "3 nodes · majority = 2";
  reset();
});
