import type { WebCheck } from "./spec";

/**
 * Web labs (runtime.type = "web"): the learner's HTML, CSS and JS files are
 * bundled into ONE document and shown in an <iframe sandbox="allow-scripts
 * allow-forms allow-modals" srcdoc>. Without allow-same-origin the page runs
 * on an opaque origin, so learner code can never reach the app's cookies,
 * storage or DOM; it talks to the app only through postMessage.
 *
 * Pure and shared: the learn page uses it to render the live preview and run
 * checks, the tests use it directly.
 */

export interface WebFile {
  path: string;
  content: string;
}

/** Maps a line of the bundled document back to a line of a source file. */
export interface LineSegment {
  line: number; // first line in the bundled document
  file: string;
  from: number; // matching line in `file`
}

export interface PreviewDocument {
  html: string;
  segments: LineSegment[];
}

export type ConsoleLevel = "log" | "info" | "warn" | "error" | "debug";

/** Messages the iframe posts to the app (always tagged with the render token). */
export type HarnessMessage =
  | { type: "console"; level: ConsoleLevel; text: string }
  | { type: "console-clear" }
  | { type: "navigate"; href: string }
  | { type: "title"; title: string }
  | { type: "results"; results: Array<{ id: string; passed: boolean; message?: string }> };

const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

export function extensionOf(path: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(path);
  return m ? m[1].toLowerCase() : "";
}

export function monacoLanguageFor(path: string): string {
  return { html: "html", css: "css", js: "javascript", json: "json", svg: "xml", md: "markdown" }[extensionOf(path)] ?? "plaintext";
}

/** Resolve `ref` (an href/src in `fromPath`) to a project path, or null for external URLs. */
export function resolvePath(fromPath: string, ref: string): string | null {
  const clean = ref.trim().split(/[?#]/)[0];
  if (!clean || EXTERNAL.test(clean)) return null;
  const parts = clean.startsWith("/") ? [] : fromPath.split("/").slice(0, -1);
  for (const seg of clean.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") parts.pop();
    else parts.push(seg);
  }
  return parts.join("/") || null;
}

function attr(attrs: string, name: string): string | null {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3] ?? "") : null;
}

function hasAttr(attrs: string, name: string): boolean {
  return new RegExp(`(?:^|\\s)${name}(?:\\s|=|$)`, "i").test(attrs);
}

function removeAttr(attrs: string, name: string): string {
  return attrs.replace(new RegExp(`\\s${name}(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s>]+))?`, "gi"), "");
}

const newlines = (s: string) => {
  let n = 0;
  for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) n++;
  return n;
};

const MIME: Record<string, string> = { svg: "image/svg+xml", json: "application/json", txt: "text/plain", md: "text/markdown", css: "text/css", js: "text/javascript", html: "text/html" };

function dataUrl(file: WebFile): string {
  const mime = MIME[extensionOf(file.path)] ?? "text/plain";
  return `data:${mime};charset=utf-8,${encodeURIComponent(file.content)}`;
}

/** Inline local @import rules and point url(...) at data: URLs for local assets. */
function resolveCss(css: string, cssPath: string, files: Map<string, WebFile>, depth = 0): string {
  return css
    .replace(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?\s*;/gi, (all, ref: string) => {
      const target = resolvePath(cssPath, ref);
      const f = target ? files.get(target) : undefined;
      if (!f || depth > 3) return all;
      return `/* ${target} */\n${resolveCss(f.content, f.path, files, depth + 1)}\n`;
    })
    .replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi, (all, _q: string, ref: string) => {
      const target = resolvePath(cssPath, ref);
      const f = target ? files.get(target) : undefined;
      return f ? `url("${dataUrl(f)}")` : all;
    });
}

// Text that would end the inline element early.
const escapeScript = (js: string) => js.replace(/<\/script/gi, "<\\/script");
const escapeStyle = (css: string) => css.replace(/<\/style/gi, "<\\/style");

/** JSON that is safe inside an inline <script>. */
function scriptJson(value: unknown): string {
  return JSON.stringify(value ?? null)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * The in-page harness. Written as plain ES5-style JS on purpose: it is
 * collapsed onto ONE line so injecting it never shifts the learner's line
 * numbers. So: semicolons everywhere and no // comments.
 */
const HARNESS = `
(function () {
  var TOKEN = __TOKEN__; var CHECKS = __CHECKS__; var MAP = __MAP__; var logs = [];
  function post(msg) { msg.__dtaLab = TOKEN; try { parent.postMessage(msg, "*"); } catch (e) {} }
  function where(line) {
    if (!line || !MAP.length) return "";
    var seg = null; for (var i = 0; i < MAP.length; i++) { if (MAP[i].line <= line) seg = MAP[i]; else break; }
    return seg ? " (" + seg.file + ":" + (seg.from + line - seg.line) + ")" : "";
  }
  function fmt(v, depth) {
    try {
      if (v === undefined) return "undefined";
      if (v === null) return "null";
      if (typeof v === "string") return depth ? JSON.stringify(v) : v;
      if (typeof v === "function") return "f " + (v.name || "anonymous") + "()";
      if (typeof v !== "object") return String(v);
      if (v instanceof Error) return v.name + ": " + v.message;
      if (typeof Element !== "undefined" && v instanceof Element) {
        var s = "<" + v.tagName.toLowerCase(); if (v.id) s += " id=\\"" + v.id + "\\"";
        if (typeof v.className === "string" && v.className) s += " class=\\"" + v.className + "\\""; return s + ">";
      }
      if (depth > 2) return Array.isArray(v) ? "[...]" : "{...}";
      if (Array.isArray(v)) return "[" + v.slice(0, 50).map(function (x) { return fmt(x, depth + 1); }).join(", ") + (v.length > 50 ? ", ..." : "") + "]";
      var keys = Object.keys(v);
      return "{" + keys.slice(0, 30).map(function (k) { return k + ": " + fmt(v[k], depth + 1); }).join(", ") + (keys.length > 30 ? ", ..." : "") + "}";
    } catch (e) { return String(v); }
  }
  function record(level, args) {
    var text = Array.prototype.map.call(args, function (a) { return fmt(a, 0); }).join(" ");
    if (text.length > 5000) text = text.slice(0, 5000) + "...";
    logs.push({ level: level, text: text });
    if (logs.length > 500) logs.shift();
    if (!CHECKS) post({ type: "console", level: level, text: text });
  }
  ["log", "info", "warn", "error", "debug"].forEach(function (level) {
    var orig = console[level];
    console[level] = function () { record(level, arguments); try { if (orig) orig.apply(console, arguments); } catch (e) {} };
  });
  console.clear = function () { logs.length = 0; if (!CHECKS) post({ type: "console-clear" }); };
  window.addEventListener("error", function (e) { record("error", ["Uncaught " + (e.message || "Error").replace(/^Uncaught /, "") + where(e.lineno)]); });
  window.addEventListener("unhandledrejection", function (e) { record("error", ["Uncaught (in promise) " + fmt(e.reason, 0)]); });
  function memoryStorage() {
    var d = {};
    return { getItem: function (k) { k = String(k); return Object.prototype.hasOwnProperty.call(d, k) ? d[k] : null; },
      setItem: function (k, v) { d[String(k)] = String(v); }, removeItem: function (k) { delete d[String(k)]; },
      clear: function () { d = {}; }, key: function (i) { return Object.keys(d)[i] || null; },
      get length() { return Object.keys(d).length; } };
  }
  try { window.localStorage.getItem("x"); } catch (e) {
    try { Object.defineProperty(window, "localStorage", { value: memoryStorage(), configurable: true });
      Object.defineProperty(window, "sessionStorage", { value: memoryStorage(), configurable: true }); } catch (e2) {}
  }
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || e.defaultPrevented) return;
    var href = a.getAttribute("href") || "";
    if (href.charAt(0) === "#" || /^javascript:/i.test(href)) return;
    e.preventDefault();
    if (/^([a-z][a-z0-9+.-]*:|\\/\\/)/i.test(href)) { record("info", ["Links to other websites are disabled in the preview: " + href]); return; }
    if (!CHECKS) post({ type: "navigate", href: href });
  });
  window.addEventListener("submit", function (e) {
    if (e.defaultPrevented) return;
    e.preventDefault();
    record("info", ["Form submitted. (The preview stays on this page; call event.preventDefault() in a submit handler to handle forms with JavaScript.)"]);
  });
  window.addEventListener("load", function () {
    if (!CHECKS) { post({ type: "title", title: document.title || "" }); return; }
    setTimeout(runChecks, 30);
  });
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function need(sel) { var el = $(sel); if (!el) throw new Error("Nothing matches " + sel); return el; }
  function click(sel) { var el = typeof sel === "string" ? need(sel) : sel; el.click(); return el; }
  function type(sel, text) {
    var el = typeof sel === "string" ? need(sel) : sel; el.focus(); el.value = text;
    el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); return el;
  }
  function text(sel) { var el = typeof sel === "string" ? $(sel) : sel; return el ? el.textContent.replace(/\\s+/g, " ").trim() : null; }
  function style(sel, prop) { var el = typeof sel === "string" ? need(sel) : sel; return getComputedStyle(el).getPropertyValue(prop).trim(); }
  function normalizeCss(el, prop, value) {
    var probe = document.createElement("div");
    probe.style.setProperty(prop, value);
    if (!probe.style.getPropertyValue(prop)) return value.trim();
    (el.parentElement || document.body || document.documentElement).appendChild(probe);
    var v = getComputedStyle(probe).getPropertyValue(prop).trim(); probe.remove(); return v;
  }
  function withTimeout(p, ms) { return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error("Timed out after " + ms / 1000 + "s")); }, ms); })]); }
  var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  function evaluate(c) {
    var el, n, v, actual;
    switch (c.type) {
      case "dom.exists": return $(c.selector) ? true : "Nothing on the page matches " + c.selector;
      case "dom.count":
        n = $$(c.selector).length;
        if (c.equals != null && n !== c.equals) return "Found " + n + " " + c.selector + ", expected " + c.equals;
        if (c.min != null && n < c.min) return "Found " + n + " " + c.selector + ", expected at least " + c.min;
        if (c.max != null && n > c.max) return "Found " + n + " " + c.selector + ", expected at most " + c.max;
        return true;
      case "dom.text":
        el = $(c.selector); if (!el) return "Nothing on the page matches " + c.selector;
        v = text(el);
        if (c.equals != null) return v === c.equals.replace(/\\s+/g, " ").trim() ? true : c.selector + " says \\"" + v + "\\", expected \\"" + c.equals + "\\"";
        if (c.pattern != null) return new RegExp(c.pattern, c.flags || "").test(v) ? true : c.selector + " says \\"" + v + "\\"";
        return v ? true : c.selector + " is empty";
      case "dom.attribute":
        el = $(c.selector); if (!el) return "Nothing on the page matches " + c.selector;
        v = el.getAttribute(c.name); if (v === null) return c.selector + " has no " + c.name + " attribute";
        if (c.equals != null) return v === c.equals ? true : c.selector + " has " + c.name + "=\\"" + v + "\\", expected \\"" + c.equals + "\\"";
        if (c.pattern != null) return new RegExp(c.pattern).test(v) ? true : c.selector + " has " + c.name + "=\\"" + v + "\\"";
        return true;
      case "css.property":
        el = $(c.selector); if (!el) return "Nothing on the page matches " + c.selector;
        actual = style(el, c.property);
        return actual === normalizeCss(el, c.property, c.equals) || actual === c.equals.trim() ? true : c.selector + " has " + c.property + ": " + (actual || "(none)") + ", expected " + c.equals;
      case "console.logged":
        return new RegExp(c.pattern, c.flags || "").test(logs.map(function (l) { return l.text; }).join("\\n")) ? true : "Nothing matching /" + c.pattern + "/ was logged to the console";
      case "js.assert":
        return withTimeout(new AsyncFunction("$", "$$", "sleep", "click", "type", "text", "style", "logs", c.script)($, $$, sleep, click, type, text, style, logs.map(function (l) { return l.text; })), 3000);
    }
    return "Unknown check " + c.type;
  }
  async function runChecks() {
    var results = [];
    for (var i = 0; i < CHECKS.length; i++) {
      var c = CHECKS[i], out;
      try { out = await evaluate(c); } catch (e) { out = (e && e.message) || String(e); }
      results.push(out === true ? { id: c.id, passed: true } : { id: c.id, passed: false, message: typeof out === "string" && out ? out : "Check failed" });
    }
    post({ type: "results", results: results });
  }
})();
`
  .trim()
  .replace(/\n\s*/g, " ");

/**
 * Bundle a page and the files it links into a single HTML document.
 * - <link rel="stylesheet" href="x.css"> → inline <style>
 * - <script src="x.js"> → inline <script> (defer/async scripts move to the end of <body>, in order)
 * - local images/assets in src, href and CSS url() → data: URLs
 * - the harness goes first in <head>, on one line, so line numbers stay put
 * - `head` (optional, must be one line) goes right after the harness, e.g. an import map
 */
export function buildPreviewDocument(files: WebFile[], pagePath: string, opts: { token: string; checks?: WebCheck[] | null; head?: string }): PreviewDocument {
  const byPath = new Map(files.map((f) => [f.path, f]));
  const page = byPath.get(pagePath);
  const src = page ? page.content : `<!doctype html><html><body><p style="font:14px system-ui;padding:1rem">No file named <b>${pagePath.replace(/[<>&]/g, "")}</b>.</p></body></html>`;

  const segments: LineSegment[] = [];
  let out = "";
  let outLine = 1;
  const emit = (text: string, file?: string, from?: number) => {
    if (file && from) segments.push({ line: outLine, file, from });
    out += text;
    outLine += newlines(text);
  };
  const srcLineAt = (index: number) => newlines(src.slice(0, index)) + 1;

  const deferred: Array<{ attrs: string; file: WebFile }> = [];
  const inlineScript = (attrs: string, file: WebFile, resumeAt: number) => {
    emit(`<script${attrs} data-file="${file.path}">\n`);
    emit(`${escapeScript(file.content)}\n`, file.path, 1);
    emit("</script>", pagePath, srcLineAt(resumeAt));
  };
  const flushDeferred = (resumeAt: number) => {
    for (const d of deferred.splice(0)) inlineScript(d.attrs, d.file, resumeAt);
  };

  const assetUrls = (html: string) =>
    html.replace(/(\s(?:src|href|poster)\s*=\s*)(["'])([^"']*)\2/gi, (all, pre: string, q: string, ref: string) => {
      const target = resolvePath(pagePath, ref);
      const f = target ? byPath.get(target) : undefined;
      if (!f || ["html", "css", "js"].includes(extensionOf(f.path))) return all;
      return `${pre}${q}${dataUrl(f)}${q}`;
    });

  // Copy src[from, to) to the output, inlining what it links to.
  const TOKEN_RE = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>|<link\b([^>]*)>|<\/body\s*>/gi;
  const missing = (target: string) => emit(`<script>console.error(${scriptJson(`Could not find ${target} (linked from ${pagePath})`)})</script>`);
  const copy = (from: number, to: number) => {
    const chunk = src.slice(from, to);
    let last = 0;
    TOKEN_RE.lastIndex = 0;
    for (let m = TOKEN_RE.exec(chunk); m; m = TOKEN_RE.exec(chunk)) {
      const start = from + m.index;
      const end = start + m[0].length;
      emit(assetUrls(chunk.slice(last, m.index)), pagePath, srcLineAt(from + last));
      last = m.index + m[0].length;

      if (m[0].toLowerCase().startsWith("</body")) {
        flushDeferred(start);
        emit(m[0], pagePath, srcLineAt(start));
        continue;
      }
      if (m[3] !== undefined) {
        const attrs = m[3];
        const rel = (attr(attrs, "rel") ?? "").toLowerCase();
        const target = rel.split(/\s+/).includes("stylesheet") ? resolvePath(pagePath, attr(attrs, "href") ?? "") : null;
        const f = target ? byPath.get(target) : undefined;
        if (f) {
          emit(`<style data-file="${f.path}">\n`);
          emit(`${escapeStyle(resolveCss(f.content, f.path, byPath))}\n`, f.path, 1);
          emit("</style>", pagePath, srcLineAt(end));
        } else if (target && rel.split(/\s+/).includes("stylesheet")) {
          missing(target); // a local file that doesn't exist: never let the browser fetch it from the app
        } else {
          emit(m[0], pagePath, srcLineAt(start));
        }
        continue;
      }
      const attrs = m[1];
      const ref = attr(attrs, "src");
      const target = ref !== null ? resolvePath(pagePath, ref) : null;
      const f = target ? byPath.get(target) : undefined;
      if (!f) {
        if (target) missing(target);
        else emit(m[0], pagePath, srcLineAt(start)); // inline code or an external URL: keep as written
        continue;
      }
      const isModule = (attr(attrs, "type") ?? "").toLowerCase() === "module";
      const cleaned = removeAttr(removeAttr(removeAttr(removeAttr(attrs, "src"), "defer"), "async"), "integrity");
      if (!isModule && (hasAttr(attrs, "defer") || hasAttr(attrs, "async"))) deferred.push({ attrs: cleaned, file: f });
      else inlineScript(cleaned, f, end);
    }
    emit(assetUrls(chunk.slice(last)), pagePath, srcLineAt(from + last));
  };

  // Harness position: right after <head>, else after <html>, else after <!doctype>, else first.
  const anchor = /<head\b[^>]*>/i.exec(src) ?? /<html\b[^>]*>/i.exec(src) ?? /<!doctype[^>]*>/i.exec(src);
  const at = anchor ? anchor.index + anchor[0].length : 0;
  copy(0, at);
  emit(`<script>__HARNESS__</script>${(opts.head ?? "").replace(/\r?\n/g, " ")}`);
  copy(at, src.length);
  if (deferred.length) flushDeferred(src.length);

  const harness = HARNESS.replace("__TOKEN__", () => scriptJson(opts.token))
    .replace("__CHECKS__", () => scriptJson(opts.checks?.length ? opts.checks : null))
    .replace("__MAP__", () => scriptJson(segments));
  return { html: out.replace("__HARNESS__", () => harness), segments };
}

/** File checks need no browser: they read the submitted files directly. */
export function evaluateFileCheck(check: Extract<WebCheck, { type: "file.exists" | "file.contains" }>, files: WebFile[]): { passed: boolean; message?: string } {
  const file = files.find((f) => f.path === check.path);
  if (!file) return { passed: false, message: `There is no file named ${check.path}` };
  if (check.type === "file.exists") return { passed: true };
  const ok = check.fixed ? file.content.includes(check.pattern) : new RegExp(check.pattern, check.flags ?? "").test(file.content);
  return ok ? { passed: true } : { passed: false, message: `${check.path} doesn't contain ${check.fixed ? `"${check.pattern}"` : `/${check.pattern}/`}` };
}

export function isFileCheck(check: WebCheck): check is Extract<WebCheck, { type: "file.exists" | "file.contains" }> {
  return check.type === "file.exists" || check.type === "file.contains";
}

/** Short label the learner sees next to a check (also what the tutor sees). */
export function describeWebCheck(c: WebCheck): string {
  if (c.title) return c.title;
  switch (c.type) {
    case "dom.exists":
      return `The page has ${c.selector}`;
    case "dom.count":
      return c.equals !== undefined ? `Exactly ${c.equals} × ${c.selector}` : `${c.min !== undefined ? `At least ${c.min}` : ""}${c.min !== undefined && c.max !== undefined ? " and " : ""}${c.max !== undefined ? `at most ${c.max}` : ""} × ${c.selector}`;
    case "dom.text":
      return c.equals !== undefined ? `${c.selector} says "${c.equals}"` : c.pattern !== undefined ? `${c.selector} text matches /${c.pattern}/` : `${c.selector} has text`;
    case "dom.attribute":
      return c.equals !== undefined ? `${c.selector} has ${c.name}="${c.equals}"` : `${c.selector} has a ${c.name} attribute`;
    case "css.property":
      return `${c.selector} has ${c.property}: ${c.equals}`;
    case "console.logged":
      return `The console shows /${c.pattern}/`;
    case "js.assert":
      return "Your page behaves as described";
    case "file.exists":
      return `${c.path} exists`;
    case "file.contains":
      return `${c.path} contains ${c.fixed ? `"${c.pattern}"` : `/${c.pattern}/`}`;
  }
}

/** Group a step's browser checks by the page they load (file checks run outside the browser). */
export function checksByPage(checks: WebCheck[], entry: string): Map<string, WebCheck[]> {
  const groups = new Map<string, WebCheck[]>();
  for (const c of checks) {
    if (isFileCheck(c)) continue;
    const page = ("page" in c && c.page) || entry;
    groups.set(page, [...(groups.get(page) ?? []), c]);
  }
  return groups;
}
