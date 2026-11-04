/**
 * The optional session kit (course-design.md §8.6): design tokens, feedback
 * motion and interaction primitives an animation CAN use and never HAS to.
 * It is a library, not a layout.
 *
 * Studio-written (`code`) animations opt in by linking the virtual files
 *   <link rel="stylesheet" href="dta-kit.css" />
 *   <script src="dta-kit.js"></script>
 * which buildCodeDocument() inlines when the animation has no file of that name.
 * Uploaded builds load them from /embed/kit/v1/dta-kit.css and /embed/kit/v1/dta-kit.js.
 *
 * The JS is plain ES5 (no template literals) and exposes window.DTAKit.
 */

export const KIT_VERSION = "v1";
export const KIT_FILES = { js: "dta-kit.js", css: "dta-kit.css" } as const;

export const KIT_CSS = `
:root {
  --dk-ink: #1B1F3B; --dk-paper: #FFF8F0; --dk-sunk: #F5EBE0; --dk-white: #FFFFFF;
  --dk-orange: #FF6B35; --dk-sky: #4EA8FF; --dk-yellow: #FFC93C; --dk-mint: #6EE7B7; --dk-coral: #FF5C7A;
  --dk-shadow: 4px 4px 0 #1B1F3B; --dk-shadow-sm: 2px 2px 0 #1B1F3B; --dk-radius: 14px;
  --dk-ease: cubic-bezier(0.16, 1, 0.3, 1); --dk-snap: cubic-bezier(0.34, 1.56, 0.64, 1);
  --dk-font: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  --dk-display: "Space Grotesk", "Inter", system-ui, sans-serif;
  --dk-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
}
.dk, .dk * { box-sizing: border-box; }
[hidden] { display: none !important; }
.dk { margin: 0; font-family: var(--dk-font); color: var(--dk-ink); background: var(--dk-white); line-height: 1.5; -webkit-font-smoothing: antialiased; }
.dk-stage { display: flex; flex-direction: column; gap: 1rem; padding: clamp(0.75rem, 3vw, 1.5rem); }
.dk-title { margin: 0; font-family: var(--dk-display); font-size: 1.1rem; font-weight: 700; letter-spacing: -0.01em; }
.dk-eyebrow { margin: 0; font-family: var(--dk-mono); font-size: 0.7rem; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; opacity: 0.65; }
.dk-mono { font-family: var(--dk-mono); }
.dk-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
.dk-grid { display: grid; gap: 0.75rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); }
.dk-card { border: 3px solid var(--dk-ink); border-radius: var(--dk-radius); background: var(--dk-white); box-shadow: var(--dk-shadow); padding: 0.9rem; }
.dk-sunk { background: var(--dk-paper); }
.dk-chip { display: inline-flex; align-items: center; gap: 0.3rem; border: 2px solid var(--dk-ink); border-radius: 999px; padding: 0.05rem 0.55rem; font-family: var(--dk-mono); font-size: 0.7rem; font-weight: 700; background: var(--dk-white); }
.dk-btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; font: inherit; font-size: 0.85rem; font-weight: 700; padding: 0.45rem 0.95rem; border: 3px solid var(--dk-ink); border-radius: 12px; background: var(--dk-white); color: var(--dk-ink); cursor: pointer; box-shadow: var(--dk-shadow-sm); transition: transform 150ms var(--dk-ease), box-shadow 150ms var(--dk-ease); touch-action: manipulation; }
.dk-btn:hover { transform: translate(-1px, -1px); box-shadow: 3px 3px 0 var(--dk-ink); }
.dk-btn:active { transform: translate(2px, 2px); box-shadow: none; }
.dk-btn:disabled { opacity: 0.4; cursor: default; transform: none; box-shadow: none; }
.dk-btn.dk-ok:disabled, .dk-btn.dk-bad:disabled { opacity: 1; }
.dk-btn.dk-primary { background: var(--dk-orange); color: var(--dk-white); }
.dk-btn.dk-ghost { border-color: transparent; box-shadow: none; background: transparent; }
:focus-visible { outline: 3px solid var(--dk-orange); outline-offset: 2px; }

.dk-zone { position: relative; min-height: 6rem; border: 3px dashed color-mix(in srgb, var(--dk-ink) 45%, transparent); border-radius: var(--dk-radius); padding: 0.6rem; background: var(--dk-paper); transition: background 150ms, border-color 150ms, transform 200ms var(--dk-snap); }
.dk-zone-label { margin: 0 0 0.5rem; font-family: var(--dk-mono); font-size: 0.7rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; }
.dk-zone-items { display: flex; flex-wrap: wrap; gap: 0.45rem; min-height: 2.5rem; }
.dk-zone.dk-over { border-style: solid; border-color: var(--dk-ink); background: color-mix(in srgb, var(--dk-yellow) 35%, white); transform: scale(1.01); }
.dk-token { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.35rem 0.7rem; border: 3px solid var(--dk-ink); border-radius: 10px; background: var(--dk-white); box-shadow: var(--dk-shadow-sm); font-weight: 600; font-size: 0.85rem; cursor: grab; user-select: none; touch-action: none; transition: box-shadow 150ms, transform 150ms var(--dk-ease); }
.dk-token.dk-dragging { cursor: grabbing; z-index: 50; box-shadow: 6px 6px 0 var(--dk-ink); transition: none; position: relative; }
.dk-token.dk-picked { background: var(--dk-yellow); transform: translateY(-2px); box-shadow: 4px 4px 0 var(--dk-ink); }

.dk-sortable { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.5rem; }
.dk-sortable > li { display: flex; align-items: center; gap: 0.6rem; padding: 0.55rem 0.8rem; border: 3px solid var(--dk-ink); border-radius: 12px; background: var(--dk-white); box-shadow: var(--dk-shadow-sm); font-weight: 600; cursor: grab; user-select: none; touch-action: none; transition: transform 180ms var(--dk-ease), background 150ms; }
.dk-sortable > li::before { content: "\\2630"; opacity: 0.4; font-size: 0.85rem; }
.dk-sortable > li.dk-dragging { z-index: 5; cursor: grabbing; box-shadow: 6px 6px 0 var(--dk-ink); transition: none; position: relative; }
.dk-sortable > li.dk-picked { background: var(--dk-yellow); }

.dk-choices { display: grid; gap: 0.5rem; }
.dk-choice { text-align: left; justify-content: flex-start; width: 100%; padding: 0.65rem 0.9rem; }
.dk-choice[aria-pressed="true"] { background: color-mix(in srgb, var(--dk-orange) 25%, white); }
.dk-choice.dk-right { background: var(--dk-mint); }
.dk-choice.dk-wrong { background: color-mix(in srgb, var(--dk-coral) 30%, white); }

.dk-slider { display: grid; gap: 0.35rem; }
.dk-slider input[type="range"] { width: 100%; accent-color: var(--dk-orange); }
.dk-slider output { font-family: var(--dk-mono); font-weight: 700; }

.dk-ok { background: var(--dk-mint) !important; }
.dk-bad { background: color-mix(in srgb, var(--dk-coral) 30%, white) !important; }
.dk-live { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@keyframes dk-shake { 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
@keyframes dk-pulse { 50% { transform: scale(1.06); } }
@keyframes dk-pop { 0% { transform: scale(0.94); } 60% { transform: scale(1.04); } 100% { transform: none; } }
@keyframes dk-glow { 0%, 100% { box-shadow: 0 0 0 0 rgba(255, 201, 60, 0); } 40% { box-shadow: 0 0 0 6px rgba(255, 201, 60, 0.9); } }
@keyframes dk-confetti { to { transform: translate(var(--dx), var(--dy)) rotate(var(--rot)); opacity: 0; } }
.dk-shake { animation: dk-shake 420ms ease; }
.dk-pulse { animation: dk-pulse 500ms var(--dk-snap); }
.dk-pop { animation: dk-pop 480ms var(--dk-snap); }
.dk-highlight { animation: dk-glow 900ms ease 2; }
.dk-confetti { position: fixed; z-index: 1000; width: 8px; height: 12px; border: 1.5px solid var(--dk-ink); border-radius: 2px; pointer-events: none; animation: dk-confetti 850ms var(--dk-ease) forwards; }
@media (prefers-reduced-motion: reduce) {
  .dk-shake, .dk-pulse, .dk-pop, .dk-highlight { animation: none; }
  .dk-confetti { display: none; }
  .dk-btn, .dk-token, .dk-zone, .dk-sortable > li { transition: none; }
}
`.trim();

export const KIT_JS = `
(function () {
  "use strict";
  var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var COLORS = ["#FF6B35", "#4EA8FF", "#FFC93C", "#6EE7B7", "#FF5C7A"];

  function one(sel, root) { return typeof sel === "string" ? (root || document).querySelector(sel) : sel; }
  function all(sel, root) {
    if (typeof sel === "string") return Array.prototype.slice.call((root || document).querySelectorAll(sel));
    if (!sel) return [];
    return sel.length !== undefined ? Array.prototype.slice.call(sel) : [sel];
  }
  function replay(el, cls, ms) {
    el = one(el);
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms);
  }
  function label(el) { return (el.getAttribute("aria-label") || el.textContent || "").trim(); }

  var live = null;
  function announce(text) {
    if (!live) {
      live = document.createElement("div");
      live.className = "dk-live";
      live.setAttribute("aria-live", "polite");
      document.body.appendChild(live);
    }
    live.textContent = "";
    setTimeout(function () { live.textContent = text; }, 30);
  }

  function celebrate(el) {
    el = one(el) || document.body;
    replay(el, "dk-pop", 520);
    if (reduced) return;
    var r = el.getBoundingClientRect();
    for (var i = 0; i < 18; i++) {
      var p = document.createElement("span");
      var a = Math.random() * Math.PI * 2;
      var d = 50 + Math.random() * 90;
      p.className = "dk-confetti";
      p.style.left = (r.left + r.width / 2) + "px";
      p.style.top = (r.top + Math.min(r.height / 2, 120)) + "px";
      p.style.background = COLORS[i % COLORS.length];
      p.style.setProperty("--dx", Math.cos(a) * d + "px");
      p.style.setProperty("--dy", Math.sin(a) * d - 40 + "px");
      p.style.setProperty("--rot", (Math.random() * 540 - 270) + "deg");
      document.body.appendChild(p);
      setTimeout(p.remove.bind(p), 900);
    }
  }

  function zoneAt(zones, x, y) {
    var hit = document.elementsFromPoint ? document.elementsFromPoint(x, y) : [document.elementFromPoint(x, y)];
    for (var i = 0; i < hit.length; i++) {
      for (var j = 0; j < zones.length; j++) if (zones[j] === hit[i] || zones[j].contains(hit[i])) return zones[j];
    }
    return null;
  }

  /**
   * Drag tokens into zones. Pointer drag, tap-to-pick then tap-a-zone, and keyboard
   * (Enter/Space picks, arrows choose a zone, Enter drops, Escape cancels).
   *   opts.tokens  selector or elements (.dk-token)
   *   opts.zones   selector or elements (.dk-zone; items go into a .dk-zone-items child if present)
   *   opts.onDrop(token, zone, fromZone)   opts.accept(token, zone) -> false to refuse
   */
  function dragToZones(opts) {
    var zones = all(opts.zones);
    var picked = null;
    var target = -1;
    function holder(zone) { return zone.querySelector(".dk-zone-items") || zone; }
    function zoneOf(token) { for (var i = 0; i < zones.length; i++) if (zones[i].contains(token)) return zones[i]; return null; }
    function clearOver() { zones.forEach(function (z) { z.classList.remove("dk-over"); }); }
    function drop(token, zone) {
      var from = zoneOf(token);
      clearOver();
      if (!zone || zone === from || (opts.accept && opts.accept(token, zone) === false)) {
        if (zone && zone !== from) replay(token, "dk-shake", 440);
        return false;
      }
      holder(zone).appendChild(token);
      replay(token, "dk-pop", 480);
      announce(label(token) + " moved to " + (zone.getAttribute("aria-label") || label(zone.querySelector(".dk-zone-label") || zone)));
      if (opts.onDrop) opts.onDrop(token, zone, from);
      return true;
    }
    function unpick() { if (picked) picked.classList.remove("dk-picked"); picked = null; target = -1; clearOver(); }
    function pick(token) {
      unpick();
      picked = token;
      token.classList.add("dk-picked");
      announce("Picked " + label(token) + ". Choose where it goes.");
    }

    zones.forEach(function (zone) {
      zone.addEventListener("click", function (e) {
        if (!picked || picked.contains(e.target)) return;
        var t = picked;
        unpick();
        drop(t, zone);
      });
    });

    function wire(token) {
      if (token.__dk) return;
      token.__dk = true;
      token.setAttribute("tabindex", "0");
      token.setAttribute("role", "button");
      var startX = 0, startY = 0, dragging = false, down = false;
      token.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        down = true; dragging = false; startX = e.clientX; startY = e.clientY;
        try { token.setPointerCapture(e.pointerId); } catch (err) {}
      });
      token.addEventListener("pointermove", function (e) {
        if (!down) return;
        var dx = e.clientX - startX, dy = e.clientY - startY;
        if (!dragging && Math.abs(dx) + Math.abs(dy) < 5) return;
        if (!dragging) { dragging = true; unpick(); token.classList.add("dk-dragging"); }
        token.style.transform = "translate(" + dx + "px," + dy + "px)";
        var z = zoneAt(zones, e.clientX, e.clientY);
        zones.forEach(function (x) { x.classList.toggle("dk-over", x === z); });
      });
      function end(e) {
        if (!down) return;
        down = false;
        if (!dragging) {
          // Tapping a piece that sits in a zone while another piece is picked drops the picked one there.
          var into = picked && picked !== token ? zoneOf(token) : null;
          if (into) { var moving = picked; unpick(); drop(moving, into); return; }
          if (picked === token) unpick(); else pick(token);
          return;
        }
        dragging = false;
        token.classList.remove("dk-dragging");
        token.style.transform = "";
        drop(token, e.type === "pointercancel" ? null : zoneAt(zones, e.clientX, e.clientY));
      }
      token.addEventListener("pointerup", end);
      token.addEventListener("pointercancel", end);
      token.addEventListener("keydown", function (e) {
        var k = e.key;
        if (k === "Enter" || k === " ") {
          e.preventDefault();
          if (picked !== token) { pick(token); return; }
          var z = zones[target];
          unpick();
          if (z) drop(token, z);
        } else if (picked === token && (k === "ArrowRight" || k === "ArrowDown" || k === "ArrowLeft" || k === "ArrowUp")) {
          e.preventDefault();
          var step = k === "ArrowRight" || k === "ArrowDown" ? 1 : -1;
          target = ((target < 0 ? zones.indexOf(zoneOf(token)) : target) + step + zones.length) % zones.length;
          clearOver();
          zones[target].classList.add("dk-over");
          announce((zones[target].getAttribute("aria-label") || label(zones[target].querySelector(".dk-zone-label") || zones[target])) + ". Press Enter to drop.");
        } else if (k === "Escape") {
          unpick();
        }
      });
    }
    all(opts.tokens).forEach(wire);
    return {
      add: function (token) { wire(token); },
      zoneOf: zoneOf,
      move: function (token, zone) { return drop(token, zone); },
      cancel: unpick
    };
  }

  /**
   * Reorder the children of a list by dragging, or with the keyboard
   * (Enter/Space picks an item, arrows move it, Enter/Space drops).
   *   opts.onChange(order)  order = array of each item's data-id (or text)
   */
  function sortable(list, opts) {
    list = one(list);
    opts = opts || {};
    list.classList.add("dk-sortable");
    list.setAttribute("role", "listbox");
    function items() { return Array.prototype.slice.call(list.children); }
    function order() { return items().map(function (li) { return li.getAttribute("data-id") || label(li); }); }
    function changed() { if (opts.onChange) opts.onChange(order()); }
    items().forEach(function (li) {
      li.setAttribute("tabindex", "0");
      li.setAttribute("role", "option");
      var down = false, dragging = false, startY = 0, offset = 0;
      li.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        down = true; dragging = false; startY = e.clientY; offset = 0;
        try { li.setPointerCapture(e.pointerId); } catch (err) {}
      });
      li.addEventListener("pointermove", function (e) {
        if (!down) return;
        var dy = e.clientY - startY - offset;
        if (!dragging && Math.abs(dy) < 5) return;
        dragging = true;
        li.classList.add("dk-dragging");
        li.style.transform = "translateY(" + dy + "px)";
        var sib = dy < 0 ? li.previousElementSibling : li.nextElementSibling;
        if (sib) {
          var r = sib.getBoundingClientRect();
          var mid = r.top + r.height / 2;
          if ((dy < 0 && e.clientY < mid) || (dy > 0 && e.clientY > mid)) {
            var before = li.getBoundingClientRect().top;
            if (dy < 0) list.insertBefore(li, sib); else list.insertBefore(sib, li);
            offset += li.getBoundingClientRect().top - before;
            li.style.transform = "translateY(" + (e.clientY - startY - offset) + "px)";
          }
        }
      });
      function end() {
        if (!down) return;
        down = false;
        li.classList.remove("dk-dragging");
        li.style.transform = "";
        if (dragging) changed();
        dragging = false;
      }
      li.addEventListener("pointerup", end);
      li.addEventListener("pointercancel", end);
      li.addEventListener("keydown", function (e) {
        var picked = li.classList.contains("dk-picked");
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          li.classList.toggle("dk-picked");
          if (picked) { changed(); announce(label(li) + " dropped at position " + (items().indexOf(li) + 1)); }
          else announce("Picked " + label(li) + ". Use the arrow keys to move it.");
        } else if (picked && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
          e.preventDefault();
          var sib = e.key === "ArrowUp" ? li.previousElementSibling : li.nextElementSibling;
          if (!sib) return;
          if (e.key === "ArrowUp") list.insertBefore(li, sib); else list.insertBefore(sib, li);
          li.focus();
          announce("Position " + (items().indexOf(li) + 1) + " of " + items().length);
        }
      });
    });
    return { order: order };
  }

  /** A labelled range input with a live readout.  opts: { min, max, step, value, label, format(v), onInput(v) }  (onInput runs on changes, not on creation) */
  function slider(el, opts) {
    el = one(el);
    opts = opts || {};
    el.classList.add("dk-slider");
    var id = "dk-s-" + Math.random().toString(36).slice(2, 8);
    var lab = document.createElement("label");
    lab.setAttribute("for", id);
    lab.className = "dk-eyebrow";
    lab.textContent = opts.label || "";
    var input = document.createElement("input");
    input.type = "range";
    input.id = id;
    input.min = String(opts.min == null ? 0 : opts.min);
    input.max = String(opts.max == null ? 100 : opts.max);
    input.step = String(opts.step == null ? 1 : opts.step);
    input.value = String(opts.value == null ? input.min : opts.value);
    var out = document.createElement("output");
    out.setAttribute("for", id);
    function show(fire) {
      var v = Number(input.value);
      out.textContent = opts.format ? opts.format(v) : String(v);
      if (fire && opts.onInput) opts.onInput(v);
    }
    input.addEventListener("input", function () { show(true); });
    if (opts.label) el.appendChild(lab);
    el.appendChild(input);
    el.appendChild(out);
    show(false);
    return { input: input, get: function () { return Number(input.value); }, set: function (v) { input.value = String(v); show(true); } };
  }

  /** Choice buttons.  opts: { options: [{ id, label }], multiple, onChange(ids) } */
  function choices(el, opts) {
    el = one(el);
    el.classList.add("dk-choices");
    var selected = [];
    var buttons = (opts.options || []).map(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "dk-btn dk-choice";
      b.setAttribute("aria-pressed", "false");
      b.setAttribute("data-id", o.id);
      b.textContent = o.label;
      b.addEventListener("click", function () {
        var i = selected.indexOf(o.id);
        if (opts.multiple) { if (i >= 0) selected.splice(i, 1); else selected.push(o.id); }
        else selected = i >= 0 ? [] : [o.id];
        buttons.forEach(function (x) { x.setAttribute("aria-pressed", selected.indexOf(x.getAttribute("data-id")) >= 0 ? "true" : "false"); });
        if (opts.onChange) opts.onChange(selected.slice());
      });
      el.appendChild(b);
      return b;
    });
    return {
      selected: function () { return selected.slice(); },
      mark: function (id, verdict) {
        buttons.forEach(function (b) {
          if (b.getAttribute("data-id") !== id) return;
          b.classList.remove("dk-right", "dk-wrong");
          if (verdict) b.classList.add(verdict === "right" ? "dk-right" : "dk-wrong");
          if (verdict === "wrong") replay(b, "dk-shake", 440);
        });
      },
      reset: function () {
        selected = [];
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", "false"); b.classList.remove("dk-right", "dk-wrong"); });
      }
    };
  }

  /** Step-through controller for animated sequences.  opts: { count, interval, onStep(index) } */
  function stepper(opts) {
    var i = 0, timer = null;
    var api = {
      get index() { return i; },
      go: function (n) { i = Math.max(0, Math.min(opts.count - 1, n)); opts.onStep(i); return api; },
      next: function () { return api.go(i + 1); },
      back: function () { return api.go(i - 1); },
      reset: function () { api.pause(); return api.go(0); },
      playing: function () { return timer !== null; },
      play: function () {
        api.pause();
        if (i >= opts.count - 1) api.go(0);
        timer = setInterval(function () {
          if (i >= opts.count - 1) { api.pause(); return; }
          api.next();
        }, reduced ? Math.max(opts.interval || 1600, 2400) : opts.interval || 1600);
        return api;
      },
      pause: function () { if (timer !== null) clearInterval(timer); timer = null; return api; }
    };
    return api;
  }

  window.DTAKit = {
    version: "v1",
    reduced: reduced,
    one: one,
    all: all,
    announce: announce,
    celebrate: celebrate,
    shake: function (el) { replay(el, "dk-shake", 440); },
    pulse: function (el) { replay(el, "dk-pulse", 520); },
    pop: function (el) { replay(el, "dk-pop", 500); },
    highlight: function (el) { replay(el, "dk-highlight", 1850); },
    dragToZones: dragToZones,
    sortable: sortable,
    slider: slider,
    choices: choices,
    stepper: stepper
  };
  if (document.body) document.body.classList.add("dk");
  else document.addEventListener("DOMContentLoaded", function () { document.body.classList.add("dk"); });
})();
`.trim();
