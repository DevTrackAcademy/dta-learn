import { z } from "zod";
import { buildPreviewDocument, extensionOf, type WebFile } from "@/lib/labs/web-preview";
import { KIT_CSS, KIT_FILES, KIT_JS } from "@/lib/interactives/kit";

/**
 * Interactive animations (supabase/migrations/…_interactives.sql) are data:
 *   code    HTML/CSS/JS files written in Studio. Bundled into ONE document with
 *           the web-lab bundler; npm packages come from esm.sh via an import map.
 *   bundle  A built folder uploaded to S3 and served file by file through
 *           /embed/interactives/<id>/v<n>/<path>.
 * Either way the page runs in <iframe sandbox="allow-scripts"> (opaque origin)
 * and gets the bridge below, which exposes the article block's props and
 * reports its height.
 *
 * Pure and shared: the embed route, Studio's live preview and the tests use it.
 */

export const TAILWIND_BROWSER_URL = "https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.3";
export const ESM_CDN = "https://esm.sh";

export const CODE_LIMITS = { files: 30, totalBytes: 1_000_000 };
export const BUNDLE_LIMITS = { files: 500, fileBytes: 25 * 1024 * 1024, totalBytes: 100 * 1024 * 1024 };

export const CODE_EXTENSIONS = ["html", "css", "js", "mjs", "json", "svg", "txt", "md"];

/** What a bundle may contain, and the Content-Type it's served with. */
export const BUNDLE_CONTENT_TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  htm: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  json: "application/json",
  map: "application/json",
  txt: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  xml: "application/xml",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  ico: "image/x-icon",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  wasm: "application/wasm",
  glb: "model/gltf-binary",
  gltf: "model/gltf+json",
  bin: "application/octet-stream",
  hdr: "application/octet-stream",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  mp4: "video/mp4",
  webm: "video/webm",
  riv: "application/octet-stream",
  lottie: "application/zip",
};

export function bundleContentType(path: string): string | null {
  return BUNDLE_CONTENT_TYPES[extensionOf(path)] ?? null;
}

/** A relative file path inside an animation: "index.html", "assets/app-1a2b.js". */
export const filePathSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[\w.@~+-]+(\/[\w.@~+-]+)*$/, "use letters, digits, - _ . @ and / only")
  .refine((p) => !p.split("/").some((seg) => seg === "." || seg === ".."), "must not contain . or .. segments");

export const packagesSchema = z
  .record(
    z.string().regex(/^(@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/, "is not a valid npm package name"),
    z.string().regex(/^[\w.^~+-]{1,40}$/, "must be a version like 13.4.6 (or ^13, latest)"),
  )
  .refine((p) => Object.keys(p).length <= 30, "at most 30 packages");

export const propsSchema = z.record(z.string(), z.unknown());
export const aspectSchema = z.string().regex(/^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/, 'must look like "16/9"');

export const codeFilesSchema = z
  .array(z.object({ path: filePathSchema, content: z.string() }))
  .min(1, "add at least one file")
  .max(CODE_LIMITS.files, `at most ${CODE_LIMITS.files} files`)
  .superRefine((files, ctx) => {
    const seen = new Set<string>();
    let total = 0;
    for (const f of files) {
      if (seen.has(f.path)) ctx.addIssue({ code: "custom", message: `${f.path} appears twice` });
      seen.add(f.path);
      if (!CODE_EXTENSIONS.includes(extensionOf(f.path))) ctx.addIssue({ code: "custom", message: `${f.path}: only ${CODE_EXTENSIONS.join(", ")} files` });
      total += f.content.length;
    }
    if (total > CODE_LIMITS.totalBytes) ctx.addIssue({ code: "custom", message: "the files are too large (1 MB max); upload a bundle instead" });
  });

/** JSON that is safe inside an inline <script>. */
function scriptJson(value: unknown): string {
  return JSON.stringify(value ?? null)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * The bridge between an animation and the article that embeds it. One line,
 * ES5, no // comments (it's injected without shifting line numbers).
 *
 *   DTA.props            the block's props merged over the version's default_props
 *   DTA.onProps(fn)      fn(props) now, and again whenever they change (Studio edits live)
 *   DTA.resize()         report the height now (automatic via ResizeObserver)
 *
 * page → frame  { type: "dta:props", props }
 * frame → page  { type: "dta:ready" } and { type: "dta:resize", height }
 *
 * v2 (interactive sessions, course-design.md §8.6). Inert outside a session
 * player: `available` stays false and messages are queued, never delivered.
 *
 *   DTA.session.available       true once a session player has initialised the scene
 *   DTA.session.state           what this scene saved earlier (or null)
 *   DTA.session.hintsUsed       how many hints the learner has revealed
 *   DTA.session.save(state)     persist JSON state for this scene (≤ 16 KB)
 *   DTA.session.attempt({ outcome, correct, detail })   show the author's feedback for `outcome`
 *   DTA.session.progress(0..1)  fill the scene's progress segment
 *   DTA.session.complete({ outcome, score })            finish the scene (unlocks Continue)
 *   DTA.session.onInit(fn)      fn(session) once the player has sent the saved state
 *   DTA.session.onHint(fn)      fn(index, text) when the learner reveals a hint
 *
 * page → frame  { type: "dta:session-init", state, hintsUsed } and { type: "dta:hint", index, text }
 * frame → page  { type: "dta:save" | "dta:attempt" | "dta:progress" | "dta:complete", … }
 */
const BRIDGE = `
(function () {
  var DEFAULTS = __DEFAULTS__; var listeners = [];
  function merge(p) { var o = {}, k; for (k in DEFAULTS) o[k] = DEFAULTS[k]; if (p) for (k in p) o[k] = p[k]; return o; }
  function height() { try { parent.postMessage({ type: "dta:resize", height: Math.ceil(document.documentElement.getBoundingClientRect().height) }, "*"); } catch (e) {} }
  window.DTA = { props: merge(null), onProps: function (fn) { listeners.push(fn); fn(window.DTA.props); }, resize: height };
  var queue = [], initFns = [], hintFns = [];
  function each(list, a, b) { list.forEach(function (fn) { try { fn(a, b); } catch (err) { console.error(err); } }); }
  function post(m) { try { parent.postMessage(m, "*"); } catch (e) { console.error(e); } }
  function send(m) { if (S.available) post(m); else if (queue.length < 50) queue.push(m); }
  var S = window.DTA.session = {
    available: false, state: null, hintsUsed: 0,
    save: function (state) { S.state = state; send({ type: "dta:save", state: state }); },
    attempt: function (r) { r = r || {}; send({ type: "dta:attempt", outcome: r.outcome == null ? "" : String(r.outcome), correct: !!r.correct, detail: r.detail }); },
    progress: function (v) { send({ type: "dta:progress", value: Number(v) || 0 }); },
    complete: function (r) { r = r || {}; send({ type: "dta:complete", outcome: r.outcome == null ? "" : String(r.outcome), score: typeof r.score === "number" ? r.score : null }); },
    onInit: function (fn) { if (S.available) each([fn], S); else initFns.push(fn); },
    onHint: function (fn) { hintFns.push(fn); }
  };
  window.addEventListener("message", function (e) {
    if (e.source !== window.parent || !e.data) return;
    var d = e.data;
    if (d.type === "dta:session-init") { S.available = true; S.state = d.state == null ? null : d.state; S.hintsUsed = d.hintsUsed || 0; queue.splice(0).forEach(post); each(initFns.splice(0), S); return; }
    if (d.type === "dta:hint" && S.available) { S.hintsUsed = (d.index || 0) + 1; each(hintFns, d.index || 0, d.text); return; }
    if (d.type !== "dta:props") return;
    window.DTA.props = merge(e.data.props);
    listeners.forEach(function (fn) { try { fn(window.DTA.props); } catch (err) { console.error(err); } });
  });
  try { window.localStorage.getItem("x"); } catch (e) {
    var mem = function () { var d = {}; return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(d, k) ? d[k] : null; }, setItem: function (k, v) { d[k] = String(v); }, removeItem: function (k) { delete d[k]; }, clear: function () { d = {}; }, key: function (i) { return Object.keys(d)[i] || null; }, get length() { return Object.keys(d).length; } }; };
    try { Object.defineProperty(window, "localStorage", { value: mem(), configurable: true }); Object.defineProperty(window, "sessionStorage", { value: mem(), configurable: true }); } catch (e2) {}
  }
  if ("ResizeObserver" in window) new ResizeObserver(height).observe(document.documentElement);
  window.addEventListener("load", height);
  try { parent.postMessage({ type: "dta:ready" }, "*"); } catch (e) {}
})();
`
  .trim()
  .replace(/\n\s*/g, " ");

export function bridgeScript(defaultProps: Record<string, unknown>): string {
  return `<script>${BRIDGE.replace("__DEFAULTS__", () => scriptJson(defaultProps))}</script>`;
}

/** { motion: "13.4.6" } → an import map so `import { animate } from "motion"` works. */
export function importMapScript(packages: Record<string, string>): string {
  const names = Object.keys(packages);
  if (!names.length) return "";
  const imports: Record<string, string> = {};
  for (const name of names) {
    const url = `${ESM_CDN}/${name}@${packages[name]}`;
    imports[name] = url;
    imports[`${name}/`] = `${url}/`;
  }
  return `<script type="importmap">${scriptJson({ imports })}</script>`;
}

export interface CodeVersionInput {
  files: WebFile[];
  entry: string;
  packages: Record<string, string>;
  tailwind: boolean;
  default_props: Record<string, unknown>;
}

/**
 * The optional session kit as virtual files: a page that links dta-kit.js or
 * dta-kit.css gets them inlined unless the animation has its own file of that
 * name. Animations that don't link them are bundled exactly as before.
 */
export function withKitFiles(files: WebFile[]): WebFile[] {
  const has = new Set(files.map((f) => f.path));
  const wants = (name: string) => !has.has(name) && files.some((f) => /\.html?$/i.test(f.path) && f.content.includes(name));
  const extra: WebFile[] = [];
  if (wants(KIT_FILES.js)) extra.push({ path: KIT_FILES.js, content: KIT_JS });
  if (wants(KIT_FILES.css)) extra.push({ path: KIT_FILES.css, content: KIT_CSS });
  return extra.length ? [...files, ...extra] : files;
}

/** One self-contained HTML document for a `code` animation. */
export function buildCodeDocument(v: CodeVersionInput, token = "interactive"): string {
  const head = [bridgeScript(v.default_props), importMapScript(v.packages), v.tailwind ? `<script src="${TAILWIND_BROWSER_URL}"></script>` : ""].join("");
  return buildPreviewDocument(withKitFiles(v.files), v.entry, { token, head }).html;
}

/** Put the bridge first in an uploaded bundle's HTML page. */
export function injectBridge(html: string, defaultProps: Record<string, unknown>): string {
  const tag = bridgeScript(defaultProps);
  const anchor = /<head\b[^>]*>/i.exec(html) ?? /<html\b[^>]*>/i.exec(html) ?? /<!doctype[^>]*>/i.exec(html);
  if (!anchor) return tag + html;
  const at = anchor.index + anchor[0].length;
  return html.slice(0, at) + tag + html.slice(at);
}

/** Starter files for a new `code` animation. */
export const STARTER_FILES: WebFile[] = [
  {
    path: "index.html",
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <main class="stage">
      <div id="box" class="box"></div>
      <button id="go">Animate</button>
    </main>
    <script type="module" src="script.js"></script>
  </body>
</html>
`,
  },
  {
    path: "style.css",
    content: `body { margin: 0; font-family: system-ui, sans-serif; }
.stage { display: grid; place-items: center; gap: 1rem; padding: 2rem; }
.box { width: 64px; height: 64px; border: 4px solid #1b1b2f; border-radius: 12px; background: #ff6b35; }
button { font: inherit; font-weight: 700; padding: .5rem 1rem; border: 3px solid #1b1b2f; border-radius: 10px; background: #ffd23f; cursor: pointer; }
`,
  },
  {
    path: "script.js",
    content: `// Packages listed in the Packages panel can be imported by name, e.g.
//   import { animate } from "motion";
// DTA.props holds the article block's props (merged over this version's default props).

const box = document.getElementById("box");
let turns = 0;

document.getElementById("go").addEventListener("click", () => {
  turns += 1;
  box.animate([{ transform: \`rotate(\${(turns - 1) * 90}deg)\` }, { transform: \`rotate(\${turns * 90}deg)\` }], {
    duration: 500,
    easing: "cubic-bezier(.2,.9,.3,1.3)",
    fill: "forwards",
  });
});

DTA.onProps((props) => {
  if (props.color) box.style.background = props.color;
});
`,
  },
];
