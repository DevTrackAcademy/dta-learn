// Records every scene in scenes.json to clips/<id>.mp4 (1920x1080, 30 fps, exact duration).
//   node record.mjs            # all scenes
//   node record.mjs 06 07      # only scenes whose id starts with these
// Needs: the static server on :3300 serving demo-output/, and `next dev` on :3100 for the live scene.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = await import(pathToFileURL(path.join(here, "../node_modules/playwright/index.mjs")).href);
const manifest = JSON.parse(fs.readFileSync(path.join(here, "scenes.json"), "utf8"));
const only = process.argv.slice(2);
const STATIC = "http://localhost:3300";
const APP = process.env.APP_URL ?? "http://localhost:3100";
const raw = path.join(here, "raw"), clips = path.join(here, "clips");
fs.mkdirSync(raw, { recursive: true });
fs.mkdirSync(clips, { recursive: true });

const browser = await chromium.launch();

for (const scene of manifest.scenes) {
  if (only.length && !only.some((o) => scene.id.startsWith(o))) continue;
  const dir = path.join(raw, scene.id);
  fs.rmSync(dir, { recursive: true, force: true });
  const t0 = Date.now();
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, recordVideo: { dir, size: { width: 1920, height: 1080 } } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`  [${scene.id}] page error: ${e.message}`));
  let offset;
  if (scene.kind === "live") offset = await recordLive(page, t0);
  else {
    await page.goto(`${STATIC}/scenes/${scene.id}.html`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500); // let iframes boot
    offset = (Date.now() - t0) / 1000;
    await page.evaluate(() => window.__start());
    await page.waitForFunction(() => window.__done === true, null, { timeout: 60000, polling: 50 });
  }
  await page.waitForTimeout(400);
  const video = page.video();
  await ctx.close();
  const src = await video.path();
  const out = path.join(clips, `${scene.id}.mp4`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", offset.toFixed(3), "-i", src, "-t", String(scene.duration),
    "-vf", "fps=30,scale=1920:1080:flags=lanczos,format=yuv420p,tpad=stop_mode=clone:stop_duration=1", "-t", String(scene.duration),
    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-an", out]);
  console.log(`✓ ${scene.id}  (trimmed ${offset.toFixed(2)}s of load)`);
}
await browser.close();

/** Scene 03: the real site. Home → Browse courses → System Design Foundations. */
async function recordLive(page, t0) {
  const overlay = fs.readFileSync(path.join(here, "scenes/_shared.js"), "utf8");
  const css = `
    #cursor{position:fixed;left:0;top:0;width:40px;height:40px;z-index:2147483647;pointer-events:none;opacity:0;transition:opacity .3s}
    #cursor.on{opacity:1}
    .ripple{position:fixed;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:4px solid #FF6B35;z-index:2147483646;pointer-events:none;animation:ripple .6s cubic-bezier(.16,1,.3,1) forwards}
    @keyframes ripple{from{transform:scale(.4);opacity:1}to{transform:scale(3.2);opacity:0}}
    nextjs-portal{display:none!important}
    #stepchip{position:fixed;right:40px;bottom:40px;z-index:2147483645;display:flex;align-items:center;gap:12px;background:#1B1F3B;color:#FFF8F0;font:700 22px/1 "JetBrains Mono",monospace;letter-spacing:.14em;text-transform:uppercase;padding:14px 22px;border-radius:999px;box-shadow:6px 6px 0 #FF6B35}
    #stepchip b{background:#FF6B35;color:#fff;border-radius:999px;padding:5px 11px}`;
  await page.addInitScript(({ overlay, css }) => {
    Object.defineProperty(navigator, "webdriver", { get: () => true });
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
      const chip = document.createElement("div"); chip.id = "stepchip"; chip.innerHTML = "<b>01</b> Pick a course"; document.body.appendChild(chip);
    });
    // eslint-disable-next-line no-eval
    (0, eval)(overlay);
  }, { overlay, css });

  await page.goto(`${APP}/`, { waitUntil: "networkidle" });
  // Warm the next two pages so navigation is instant on camera.
  await Promise.all(["/courses", "/courses/system-design-foundations"].map((u) => page.request.get(APP + u)));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const offset = (Date.now() - t0) / 1000;

  const at = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2 - 6, b.y + b.height / 2 - 4]; };
  const glide = async (x, y, ms) => { await page.evaluate(({ x, y, ms }) => S.cursor.move(x, y, ms), { x, y, ms }); };
  const tap = async (sel, ms = 800) => {
    const [x, y] = await at(sel);
    await glide(x, y, ms);
    await page.evaluate(() => S.cursor.ripple());
    await page.waitForTimeout(160);
    return [x, y];
  };

  await page.evaluate(() => S.cursor.show(1200, 900));
  await page.waitForTimeout(500);
  let [x, y] = await tap('a:has-text("Browse courses")', 900);
  await Promise.all([page.waitForURL("**/courses"), page.locator('a:has-text("Browse courses")').first().click()]);
  await page.waitForLoadState("networkidle");
  await page.evaluate(({ x, y }) => S.cursor.show(x, y), { x, y });
  await page.waitForTimeout(300);
  await page.waitForTimeout(700);
  [x, y] = await tap('a[href="/courses/system-design-foundations"] >> nth=0', 900);
  await page.waitForTimeout(300);
  await Promise.all([page.waitForURL("**/system-design-foundations"), page.locator('a[href="/courses/system-design-foundations"]').first().click()]);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(({ x, y }) => S.cursor.show(x, y), { x, y });
  await page.waitForTimeout(400);
  // Point at the content mix: articles · labs · quizzes · interactive sessions.
  await tap('text=/interactive sessions/i', 900);
  await page.waitForTimeout(1600);
  const used = (Date.now() - t0) / 1000 - offset;
  console.log(`  live scene ran ${used.toFixed(1)}s`);
  return offset;
}
