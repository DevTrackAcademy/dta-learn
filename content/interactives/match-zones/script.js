// Match it up: a reusable drag-and-match board configured by props.
//   cards mode: items go onto labelled target cards (several items may share a target)
//   code mode:  items go into the blanks of a code/config file (one item per blank)
// Items with zone: null are decoys and should stay in the pool.
// Session outcomes: "correct", "incomplete", "wrong:<itemId>".

const $ = (id) => document.getElementById(id);
const pool = $("pool");
const holder = (zone) => zone.querySelector(".dk-zone-items") || zone;
let P = null;
let tokens = [];
let zones = [];
let done = false;
let dnd = null;
let pending = null; // saved placement waiting for props

function esc(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

function build() {
  done = false;
  $("eyebrow").textContent = P.eyebrow || "Drag each item to where it belongs";
  const board = $("board");
  board.replaceChildren();
  holder(pool).replaceChildren();
  zones = [];

  if (P.mode === "code") {
    const pre = document.createElement("div");
    pre.className = "code";
    pre.setAttribute("role", "group");
    pre.setAttribute("aria-label", "File with blanks");
    for (const line of P.lines || []) {
      const row = document.createElement("div");
      for (const part of line) {
        if (typeof part === "string") {
          const span = document.createElement("span");
          if (part.trim().startsWith("#")) span.className = "comment";
          span.textContent = part;
          row.appendChild(span);
        } else {
          const slot = document.createElement("span");
          slot.className = "slot dk-zone";
          slot.dataset.zone = part.zone;
          slot.setAttribute("aria-label", part.label || `Blank: ${part.zone}`);
          row.appendChild(slot);
          zones.push(slot);
        }
      }
      if (!line.length) row.innerHTML = "&nbsp;";
      pre.appendChild(row);
    }
    board.appendChild(pre);
  } else {
    const grid = document.createElement("div");
    grid.className = "cards";
    for (const z of P.zones || []) {
      const sec = document.createElement("section");
      sec.className = "dk-zone";
      sec.dataset.zone = z.id;
      sec.setAttribute("aria-label", z.label);
      sec.innerHTML = `<p class="dk-zone-label">${esc(z.label)}</p><div class="dk-zone-items"></div>`;
      grid.appendChild(sec);
      zones.push(sec);
    }
    board.appendChild(grid);
  }
  pool.classList.toggle("mono-items", Boolean(P.monoItems));

  tokens = (P.items || []).map((it) => {
    const t = document.createElement("span");
    t.className = "dk-token";
    t.dataset.id = it.id;
    t.textContent = it.label;
    holder(pool).appendChild(t);
    return t;
  });

  dnd = DTAKit.dragToZones({
    tokens,
    zones: [pool, ...zones],
    accept: () => !done,
    onDrop: (token, zone) => {
      // A code blank holds one piece: send the previous one back to the pool.
      if (P.mode === "code" && zone !== pool) {
        for (const other of Array.from(zone.querySelectorAll(".dk-token"))) if (other !== token) holder(pool).appendChild(other);
      }
      clearMarks();
      $("status").textContent = "";
      save();
      progress();
    },
  });
  progress();
}

const zoneOfToken = (t) => {
  const z = zones.find((zz) => zz.contains(t));
  return z ? z.dataset.zone : null;
};
const itemFor = (t) => P.items.find((i) => i.id === t.dataset.id);
const clearMarks = () => tokens.forEach((t) => t.classList.remove("dk-ok", "dk-bad"));
function placement() {
  const out = {};
  for (const t of tokens) out[t.dataset.id] = zoneOfToken(t);
  return out;
}
function save() {
  DTA.session.save({ placement: placement(), done });
}
function progress() {
  const right = tokens.filter((t) => (itemFor(t).zone ?? null) === zoneOfToken(t)).length;
  DTA.session.progress(done ? 1 : (right / Math.max(1, tokens.length)) * 0.9);
}

function restore(pl) {
  for (const t of tokens) {
    const zid = pl[t.dataset.id];
    const z = zid ? zones.find((zz) => zz.dataset.zone === zid) : null;
    if (z) holder(z).appendChild(t);
  }
}

$("check").addEventListener("click", () => {
  if (done) return;
  clearMarks();
  let firstWrong = null;
  let right = 0;
  for (const t of tokens) {
    const want = itemFor(t).zone ?? null;
    const got = zoneOfToken(t);
    if (got === null) continue;
    if (got === want) {
      t.classList.add("dk-ok");
      right++;
    } else {
      t.classList.add("dk-bad");
      DTAKit.shake(t);
      if (!firstWrong) firstWrong = t.dataset.id;
    }
  }
  const required = P.items.filter((i) => i.zone).length;
  const missing = P.items.filter((i) => i.zone && placement()[i.id] === null).length;
  progress();
  if (firstWrong) {
    $("status").textContent = `${right} in the right place. The highlighted ones need another look.`;
    DTA.session.attempt({ outcome: `wrong:${firstWrong}`, correct: false, detail: { placement: placement() } });
    return;
  }
  if (missing) {
    $("status").textContent = `So far so good: ${right} of ${required} placed. Keep going.`;
    DTA.session.attempt({ outcome: "incomplete", correct: false });
    return;
  }
  done = true;
  $("status").textContent = "All matched.";
  $("check").disabled = true;
  DTAKit.celebrate($("board"));
  DTA.session.attempt({ outcome: "correct", correct: true });
  DTA.session.complete({ outcome: "correct" });
  save();
  progress();
});

$("reset").addEventListener("click", () => {
  if (done) return;
  for (const t of tokens) holder(pool).appendChild(t);
  clearMarks();
  $("status").textContent = "";
  save();
  progress();
});

DTA.session.onHint(() => {
  const wrong = tokens.find((t) => zoneOfToken(t) !== (itemFor(t).zone ?? null));
  if (wrong) DTAKit.highlight(wrong);
});

DTA.onProps((props) => {
  P = props;
  build();
  if (pending) restore(pending);
});

DTA.session.onInit((session) => {
  const st = session.state;
  if (!st || !st.placement) return;
  pending = st.placement;
  restore(st.placement);
  if (st.done) {
    done = true;
    tokens.forEach((t) => t.classList.add("dk-ok"));
    $("check").disabled = true;
    $("status").textContent = "All matched.";
  }
  progress();
});
