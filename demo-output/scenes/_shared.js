// Shared scene runtime: a tiny timeline, a fake cursor, typing and counters.
// The recorder calls window.__start() once fonts are ready, then waits for window.__done.
(() => {
  const queue = [];
  let started = false;
  const S = (window.S = {
    /** Run fn at `sec` seconds after the scene starts. */
    at(sec, fn) { queue.push([sec, fn]); return S; },
    /** Mark the scene finished at `sec`. */
    end(sec) { queue.push([sec, () => (window.__done = true)]); return S; },
    $(sel, root = document) { return root.querySelector(sel); },
    $$(sel, root = document) { return [...root.querySelectorAll(sel)]; },
    on(sel) { S.$$(sel).forEach((e) => e.classList.add("on")); },
    /** Stagger `.on` across matches. */
    stagger(sel, gap = 0.12) { S.$$(sel).forEach((e, i) => setTimeout(() => e.classList.add("on"), i * gap * 1000)); },
    wait(ms) { return new Promise((r) => setTimeout(r, ms)); },
    /** Type text into el, character by character. */
    async type(el, text, cps = 28) {
      for (const ch of text) { el.textContent += ch; await S.wait(1000 / cps * (ch === " " ? 0.6 : 1)); }
    },
    /** Count an element's number up to `to`. */
    count(el, to, ms = 900, fmt = (n) => Math.round(n).toLocaleString()) {
      const t0 = performance.now();
      const step = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    },
  });

  // Cursor
  let cx = 960, cy = 1180;
  function cursorEl() {
    let c = document.getElementById("cursor");
    if (!c) {
      c = document.createElement("div");
      c.id = "cursor";
      c.innerHTML = `<svg viewBox="0 0 40 40" width="40" height="40"><path d="M6 3 L6 31 L13.5 24.5 L18.5 36 L24 33.5 L19 22.5 L29 22.5 Z" fill="#fff" stroke="#1B1F3B" stroke-width="3" stroke-linejoin="round"/></svg>`;
      document.body.appendChild(c);
    }
    return c;
  }
  const ease = (k) => 1 - Math.pow(1 - k, 4);
  S.cursor = {
    show(x = cx, y = cy) { cx = x; cy = y; const c = cursorEl(); c.style.transform = `translate(${x}px,${y}px)`; c.classList.add("on"); },
    hide() { cursorEl().classList.remove("on"); },
    move(x, y, ms = 700) {
      const c = cursorEl(); c.classList.add("on");
      const x0 = cx, y0 = cy, t0 = performance.now();
      return new Promise((res) => {
        const step = (t) => {
          const k = Math.min(1, (t - t0) / ms), e = ease(k);
          // A slight arc makes it feel hand-driven.
          const arc = Math.sin(k * Math.PI) * Math.min(60, Math.hypot(x - x0, y - y0) * 0.08);
          cx = x0 + (x - x0) * e; cy = y0 + (y - y0) * e - arc;
          c.style.transform = `translate(${cx}px,${cy}px)`;
          if (k < 1) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
      });
    },
    ripple(x = cx, y = cy) {
      const r = document.createElement("div"); r.className = "ripple";
      r.style.left = x + 6 + "px"; r.style.top = y + 4 + "px";
      document.body.appendChild(r); setTimeout(() => r.remove(), 700);
    },
    /** Move onto an element (optionally inside an iframe), ripple, then click it. */
    async click(el, { ms = 700, frame = null, dx = 0.5, dy = 0.5, press = true } = {}) {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const f = frame ? frame.getBoundingClientRect() : { left: 0, top: 0 };
      const scale = frame ? f.width / frame.offsetWidth : 1;
      const x = f.left + (r.left + r.width * dx) * scale, y = f.top + (r.top + r.height * dy) * scale;
      await S.cursor.move(x - 6, y - 4, ms);
      S.cursor.ripple();
      if (press && el.classList) { el.classList.add("pressed"); setTimeout(() => el.classList.remove("pressed"), 160); }
      el.click?.();
    },
  };

  window.__start = () => {
    if (started) return; started = true;
    for (const [sec, fn] of queue) setTimeout(fn, sec * 1000);
  };
  // Opened by hand (not by the recorder)? Start on its own.
  window.addEventListener("load", () => setTimeout(() => { if (!navigator.webdriver) window.__start(); }, 300));
})();
