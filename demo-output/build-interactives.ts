// Builds each content/interactives/<id> into one self-contained HTML page using the app's own builder.
import fs from "node:fs";
import path from "node:path";
import { buildCodeDocument } from "../src/lib/interactives/document";
const root = path.resolve("content/interactives");
const out = path.resolve("demo-output/interactives");
for (const id of fs.readdirSync(root)) {
  const dir = path.join(root, id);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, "interactive.json"), "utf8"));
  const files = fs.readdirSync(dir).filter((f) => f !== "interactive.json").map((f) => ({ path: f, content: fs.readFileSync(path.join(dir, f), "utf8") }));
  const html = buildCodeDocument({ files, entry: "index.html", packages: meta.packages ?? {}, tailwind: !!meta.tailwind, default_props: meta.default_props ?? {} });
  fs.writeFileSync(path.join(out, `${id}.html`), html);
}
console.log("built", fs.readdirSync(out).length);
