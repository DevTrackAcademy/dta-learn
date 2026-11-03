import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseBlocks } from "@/lib/blocks/schema";
import {
  STARTER_FILES,
  buildCodeDocument,
  bundleContentType,
  codeFilesSchema,
  filePathSchema,
  importMapScript,
  injectBridge,
  packagesSchema,
} from "@/lib/interactives/document";

const ID = "7d2b8c1e-4f3a-4b6d-9e8f-0a1b2c3d4e5f";
const block = (data: unknown) => ({ id: "b1", type: "interactive", v: 1, data });

describe("interactive blocks", () => {
  it("accepts a library id and fills in defaults", () => {
    const { blocks, errors } = parseBlocks([block({ interactive_id: ID, props: { start: "branched" } })]);
    expect(errors).toEqual([]);
    expect(blocks[0].data).toMatchObject({ interactive_id: ID, width: "prose", props: { start: "branched" } });
  });

  it("accepts sizing options", () => {
    const { errors } = parseBlocks([block({ interactive_id: ID, aspect: "16 / 9", height: 400, width: "full", title: "T", caption: "C" })]);
    expect(errors).toEqual([]);
  });

  it("rejects blocks that can't render", () => {
    const bad = [
      {},
      { interactive_id: "" },
      { interactive_id: "git-branch-graph" }, // a slug must be resolved to an id before saving
      { interactive_id: ID, aspect: "wide" },
      { interactive_id: ID, height: 20 },
      { interactive_id: ID, width: "huge" },
      { interactive_id: ID, props: [1, 2] },
    ];
    for (const data of bad) expect(parseBlocks([block(data)]).errors, JSON.stringify(data)).toHaveLength(1);
  });
});

describe("animation documents", () => {
  const v = { files: STARTER_FILES, entry: "index.html", packages: { motion: "13.4.6" }, tailwind: true, default_props: { color: "</script><b>" } };

  it("inlines the files and adds the bridge, import map and Tailwind", () => {
    const html = buildCodeDocument(v);
    expect(html).toContain("window.DTA");
    expect(html).toContain('"motion":"https://esm.sh/motion@13.4.6"');
    expect(html).toContain("@tailwindcss/browser@4.3.3");
    expect(html).toContain(".box {"); // style.css inlined
    expect(html).toContain('getElementById("go")'); // script.js inlined
    expect(html).not.toMatch(/src="script\.js"/);
  });

  it("keeps default props from breaking out of the script tag", () => {
    expect(buildCodeDocument(v)).not.toContain("</script><b>");
  });

  it("puts the bridge before any page script in a bundle", () => {
    const html = injectBridge('<!doctype html><html><head><script src="app.js"></script></head><body></body></html>', { a: 1 });
    expect(html.indexOf("window.DTA")).toBeLessThan(html.indexOf('src="app.js"'));
    expect(injectBridge("<p>no head</p>", {})).toMatch(/^<script>/);
  });

  it("maps packages and their subpaths", () => {
    expect(importMapScript({})).toBe("");
    const map = JSON.parse(/>(.*)</.exec(importMapScript({ three: "0.170.0" }))![1]);
    expect(map.imports).toEqual({ three: "https://esm.sh/three@0.170.0", "three/": "https://esm.sh/three@0.170.0/" });
  });
});

describe("validation", () => {
  it("accepts safe file paths only", () => {
    for (const ok of ["index.html", "assets/app-1a2b.js", "fonts/Inter@2x.woff2"]) expect(filePathSchema.safeParse(ok).success, ok).toBe(true);
    for (const bad of ["../secret", "/abs.html", "a//b.js", "a/./b.js", "a\\b.js", "a b.js", ""]) expect(filePathSchema.safeParse(bad).success, bad).toBe(false);
  });

  it("checks package names and versions", () => {
    expect(packagesSchema.safeParse({ motion: "13.4.6", "@react-three/fiber": "^9", three: "latest" }).success).toBe(true);
    expect(packagesSchema.safeParse({ "Bad Name": "1.0.0" }).success).toBe(false);
    expect(packagesSchema.safeParse({ motion: "1.0.0 || evil" }).success).toBe(false);
  });

  it("limits Studio-written files to text types", () => {
    expect(codeFilesSchema.safeParse(STARTER_FILES).success).toBe(true);
    expect(codeFilesSchema.safeParse([{ path: "logo.png", content: "" }]).success).toBe(false);
    expect(codeFilesSchema.safeParse([{ path: "a.js", content: "" }, { path: "a.js", content: "" }]).success).toBe(false);
  });

  it("serves bundle files with known types only", () => {
    expect(bundleContentType("index.html")).toMatch(/^text\/html/);
    expect(bundleContentType("assets/app.mjs")).toMatch(/^text\/javascript/);
    expect(bundleContentType("model.glb")).toBe("model/gltf-binary");
    expect(bundleContentType("run.exe")).toBeNull();
    expect(bundleContentType("noext")).toBeNull();
  });
});

describe("demo animations in content/interactives", () => {
  const dir = path.join(process.cwd(), "content", "interactives");
  for (const slug of readdirSync(dir)) {
    it(`${slug} is a valid Studio animation`, () => {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      const meta = JSON.parse(readFileSync(path.join(dir, slug, "interactive.json"), "utf8"));
      expect(typeof meta.title).toBe("string");
      expect(packagesSchema.safeParse(meta.packages ?? {}).success).toBe(true);
      const files = readdirSync(path.join(dir, slug))
        .filter((f) => f !== "interactive.json")
        .map((f) => ({ path: f, content: readFileSync(path.join(dir, slug, f), "utf8") }));
      expect(codeFilesSchema.safeParse(files).success).toBe(true);
      expect(files.some((f) => f.path === (meta.entry ?? "index.html"))).toBe(true);
    });
  }
});
