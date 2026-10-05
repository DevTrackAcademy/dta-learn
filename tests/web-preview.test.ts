import { describe, expect, it } from "vitest";
import { WEB_LAB_TEMPLATE, isWebSpec, parseLabYaml, type WebCheck } from "@/lib/labs/spec";
import { buildPreviewDocument, checksByPage, describeWebCheck, evaluateFileCheck, monacoLanguageFor, resolvePath } from "@/lib/labs/web-preview";

const files = [
  {
    path: "index.html",
    content: [
      "<!doctype html>",
      '<html lang="en">',
      "  <head>",
      '    <link rel="stylesheet" href="styles.css" />',
      '    <script src="late.js" defer></script>',
      "  </head>",
      "  <body>",
      '    <img src="img/logo.svg" alt="logo" />',
      '    <script src="app.js"></script>',
      '    <script src="https://cdn.example.com/lib.js"></script>',
      '    <script src="missing.js"></script>',
      "  </body>",
      "</html>",
    ].join("\n"),
  },
  { path: "styles.css", content: "h1 { color: red; }" },
  { path: "app.js", content: "const a = 1;\nthrow new Error('boom');" },
  { path: "late.js", content: "console.log('late');" },
  { path: "img/logo.svg", content: '<svg xmlns="http://www.w3.org/2000/svg"/>' },
];

function harnessOf(html: string): string {
  const m = /<script>(\(function \(\) \{ var TOKEN[\s\S]*?\}\)\(\);)<\/script>/.exec(html);
  if (!m) throw new Error("harness not found");
  return m[1];
}

describe("web lab spec", () => {
  it("parses the studio template", () => {
    const r = parseLabYaml(WEB_LAB_TEMPLATE);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(isWebSpec(r.spec)).toBe(true);
      expect(r.spec.steps[0].checks.map((c) => (c as WebCheck).id)).toEqual(["c1", "c2"]);
    }
  });

  it("rejects a missing entry page, unbounded dom.count and bad regexes", () => {
    const yaml = `
metadata: { slug: bad-web, title: Bad }
runtime: { type: web, entry: home.html }
files:
  - { path: index.html, content: "<h1>x</h1>" }
steps:
  - id: s1
    title: Step
    checks:
      - { type: dom.count, selector: li }
      - { type: dom.text, selector: h1, pattern: "(" }
`;
    const r = parseLabYaml(yaml);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.join("\n")).toMatch(/runtime\.entry/);
      expect(r.errors.join("\n")).toMatch(/dom\.count needs/);
      expect(r.errors.join("\n")).toMatch(/not a valid regular expression/);
    }
  });

  it("rejects paths outside the project", () => {
    const r = parseLabYaml(`
metadata: { slug: bad-path, title: Bad }
runtime: { type: web }
files:
  - { path: ../index.html, content: "" }
steps: [{ id: s1, title: Step }]
`);
    expect(r.ok).toBe(false);
  });
});

describe("resolvePath", () => {
  it("resolves relative, root and parent paths and ignores external URLs", () => {
    expect(resolvePath("index.html", "styles.css")).toBe("styles.css");
    expect(resolvePath("pages/about.html", "../styles.css")).toBe("styles.css");
    expect(resolvePath("pages/about.html", "./x.js?v=2#top")).toBe("pages/x.js");
    expect(resolvePath("pages/about.html", "/app.js")).toBe("app.js");
    expect(resolvePath("index.html", "https://cdn.example.com/a.js")).toBeNull();
    expect(resolvePath("index.html", "//cdn.example.com/a.js")).toBeNull();
    expect(resolvePath("index.html", "data:image/png;base64,xx")).toBeNull();
  });
});

describe("buildPreviewDocument", () => {
  const doc = buildPreviewDocument(files, "index.html", { token: "tok-1" });

  it("keeps the doctype first and puts the harness at the top of <head>", () => {
    expect(doc.html.startsWith("<!doctype html>")).toBe(true);
    expect(doc.html.indexOf("var TOKEN")).toBeGreaterThan(doc.html.indexOf("<head>"));
    expect(doc.html.indexOf("var TOKEN")).toBeLessThan(doc.html.indexOf("<style"));
  });

  it("inlines local CSS and JS, keeps external scripts, and stubs missing files", () => {
    expect(doc.html).toContain('<style data-file="styles.css">\nh1 { color: red; }');
    expect(doc.html).toContain('<script data-file="app.js">\nconst a = 1;');
    expect(doc.html).not.toContain('src="app.js"');
    expect(doc.html).toContain('<script src="https://cdn.example.com/lib.js"></script>');
    expect(doc.html).not.toContain('src="missing.js"');
    expect(doc.html).toContain("Could not find missing.js");
  });

  it("moves deferred scripts to the end of <body>, in order", () => {
    const late = doc.html.indexOf('data-file="late.js"');
    expect(late).toBeGreaterThan(doc.html.indexOf('data-file="app.js"'));
    expect(late).toBeLessThan(doc.html.indexOf("</body>"));
  });

  it("turns local assets into data: URLs", () => {
    expect(doc.html).toContain('src="data:image/svg+xml;charset=utf-8,');
  });

  it("maps bundled lines back to source files", () => {
    const lines = doc.html.split("\n");
    const throwLine = lines.findIndex((l) => l.includes("throw new Error('boom')")) + 1;
    const seg = [...doc.segments].reverse().find((s) => s.line <= throwLine)!;
    expect(seg.file).toBe("app.js");
    expect(seg.from + throwLine - seg.line).toBe(2);

    const bodyLine = lines.findIndex((l) => l.includes("<body>")) + 1;
    const bodySeg = [...doc.segments].reverse().find((s) => s.line <= bodyLine)!;
    expect(bodySeg.file).toBe("index.html");
    expect(bodySeg.from + bodyLine - bodySeg.line).toBe(7);
  });

  it("produces a harness that is valid JavaScript on a single line", () => {
    const h = harnessOf(doc.html);
    expect(h).not.toContain("\n");
    expect(() => new Function(h)).not.toThrow();
  });

  it("embeds checks safely even when they contain </script>", () => {
    const checks = [{ id: "c1", type: "js.assert", script: 'return "</script><b>" !== "";' }] as WebCheck[];
    const withChecks = buildPreviewDocument(files, "index.html", { token: "tok-2", checks });
    const h = harnessOf(withChecks.html);
    expect(h).toContain("\\u003c/script>");
    expect(() => new Function(h)).not.toThrow();
  });

  it("escapes </script> inside inlined code", () => {
    const d = buildPreviewDocument([{ path: "index.html", content: '<body><script src="a.js"></script></body>' }, { path: "a.js", content: 'const s = "</script>";' }], "index.html", { token: "t" });
    expect(d.html).toContain('const s = "<\\/script>";');
  });

  it("works for fragments without <html> or <head>", () => {
    const d = buildPreviewDocument([{ path: "index.html", content: "<h1>Hi</h1>" }], "index.html", { token: "t" });
    expect(d.html.indexOf("var TOKEN")).toBeLessThan(d.html.indexOf("<h1>"));
    expect(() => new Function(harnessOf(d.html))).not.toThrow();
  });

  it("shows a friendly page for a missing file", () => {
    expect(buildPreviewDocument(files, "nope.html", { token: "t" }).html).toContain("No file named");
  });
});

describe("web checks", () => {
  it("evaluates file checks without a browser", () => {
    expect(evaluateFileCheck({ id: "a", type: "file.exists", path: "app.js" }, files).passed).toBe(true);
    expect(evaluateFileCheck({ id: "b", type: "file.exists", path: "nope.js" }, files)).toEqual({ passed: false, message: "There is no file named nope.js" });
    expect(evaluateFileCheck({ id: "c", type: "file.contains", path: "styles.css", pattern: "color:\\s*red", fixed: false }, files).passed).toBe(true);
    expect(evaluateFileCheck({ id: "d", type: "file.contains", path: "styles.css", pattern: "h1 {", fixed: true }, files).passed).toBe(true);
    expect(evaluateFileCheck({ id: "e", type: "file.contains", path: "styles.css", pattern: "blue", fixed: true }, files).passed).toBe(false);
  });

  it("groups browser checks by page and skips file checks", () => {
    const checks = [
      { id: "a", type: "dom.exists", selector: "h1" },
      { id: "b", type: "dom.exists", selector: "h1", page: "contact.html" },
      { id: "c", type: "file.exists", path: "x.js" },
      { id: "d", type: "console.logged", pattern: "hi" },
    ] as WebCheck[];
    const groups = checksByPage(checks, "index.html");
    expect([...groups.keys()]).toEqual(["index.html", "contact.html"]);
    expect(groups.get("index.html")!.map((c) => c.id)).toEqual(["a", "d"]);
  });

  it("describes checks for learners", () => {
    expect(describeWebCheck({ id: "a", type: "css.property", selector: "h1", property: "color", equals: "red" })).toBe("h1 has color: red");
    expect(describeWebCheck({ id: "b", type: "dom.count", selector: "li", min: 3 })).toBe("At least 3 × li");
    expect(describeWebCheck({ id: "c", type: "dom.exists", selector: "nav", title: "Has a nav" })).toBe("Has a nav");
  });

  it("picks Monaco languages by extension", () => {
    expect(monacoLanguageFor("a/b.html")).toBe("html");
    expect(monacoLanguageFor("x.JS")).toBe("javascript");
    expect(monacoLanguageFor("x.css")).toBe("css");
    expect(monacoLanguageFor("x.txt")).toBe("plaintext");
  });
});
