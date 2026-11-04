// Turns an article .md file into DevTrackAcademy article blocks.
//
// Plain Markdown becomes `markdown` blocks. Three small directives add the other blocks:
//
//   :::tip Optional title          -> callout block (tone: info | tip | warning | danger)
//   Markdown body...
//   :::
//
//   ::video[Video title](https://youtu.be/xxxx)   -> video block (provider detected from URL)
//   ::video[Video title]()                        -> no URL yet: renders a "video coming soon" callout
//
//   ::interactive[git-branch-graph]                                 -> interactive block (animation slug)
//   ::interactive[git-branch-graph]{"width":"wide","props":{"start":"branched"}}
//     The animation lives in the database (Studio → Animations). The seed swaps
//     the slug for its id, so it must exist there (or in content/interactives/).
//     The optional {…} is JSON for the rest of the block: props, width, aspect, height, title, caption.
//
// Everything is plain JSON, so the same files can be pasted into Studio by hand:
// each ::: section is one Callout block, each ::video line is one Video block.

import { readFileSync } from "node:fs";
import { join } from "node:path";

type Block =
  | { type: "markdown"; data: { md: string } }
  | { type: "callout"; data: { tone: "info" | "tip" | "warning" | "danger"; title?: string; md: string } }
  | { type: "video"; data: { provider: "youtube" | "vimeo" | "bunny" | "file"; url: string; title?: string } }
  | { type: "interactive"; data: InteractiveData };

type InteractiveData = {
  interactive_id: string; // a slug here; scripts/seed.ts resolves it to the animation's id
  props: Record<string, unknown>;
  width: "prose" | "wide" | "full";
  aspect?: string;
  height?: number;
  title?: string;
  caption?: string;
};

const ARTICLES_DIR = join(process.cwd(), "content", "github-foundations", "articles");

function videoProvider(url: string): "youtube" | "vimeo" | "bunny" | "file" {
  if (/youtube\.com|youtu\.be/.test(url)) return "youtube";
  if (/vimeo\.com/.test(url)) return "vimeo";
  if (/mediadelivery\.net/.test(url)) return "bunny";
  return "file";
}

export function article(file: string): Block[] {
  return loadArticle(ARTICLES_DIR, file);
}

/** Same as article(), for any folder of article .md files (other courses reuse this loader). */
export function loadArticle(dir: string, file: string): Block[] {
  const lines = readFileSync(join(dir, file), "utf8").split(/\r?\n/);
  const blocks: Block[] = [];
  let buf: string[] = [];
  let inFence = false;

  const flush = () => {
    const md = buf.join("\n").trim();
    if (md) blocks.push({ type: "markdown", data: { md } });
    buf = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^```/.test(line)) inFence = !inFence;

    const callout = !inFence && line.match(/^:::(info|tip|warning|danger)\s*(.*)$/);
    if (callout) {
      flush();
      const body: string[] = [];
      let fence = false;
      for (i++; i < lines.length; i++) {
        if (/^```/.test(lines[i])) fence = !fence;
        if (!fence && lines[i].trim() === ":::") break;
        body.push(lines[i]);
      }
      const title = callout[2].trim();
      blocks.push({
        type: "callout",
        data: { tone: callout[1] as "info" | "tip" | "warning" | "danger", ...(title ? { title } : {}), md: body.join("\n").trim() },
      });
      continue;
    }

    const video = !inFence && line.match(/^::video\[(.+?)\]\((.*?)\)\s*$/);
    if (video) {
      flush();
      const [, title, url] = video;
      if (url.trim()) {
        blocks.push({ type: "video", data: { provider: videoProvider(url), url: url.trim(), title } });
      } else {
        blocks.push({ type: "callout", data: { tone: "info", title: "🎬 Video coming soon", md: `**${title}**` } });
      }
      continue;
    }

    const interactive = !inFence && line.match(/^::interactive\[(.+?)\](\{.*\})?\s*$/);
    if (interactive) {
      flush();
      const [, target, json] = interactive;
      let options: Partial<InteractiveData> = {};
      try {
        options = json ? JSON.parse(json) : {};
      } catch {
        throw new Error(`${file}:${i + 1}: invalid JSON in ::interactive options`);
      }
      // The seed validates the result with parseBlocks, so bad option values fail there.
      blocks.push({ type: "interactive", data: { props: {}, width: "prose", ...options, interactive_id: target.trim() } });
      continue;
    }

    buf.push(line);
  }
  flush();
  return blocks;
}
