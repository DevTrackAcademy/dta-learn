// Reads the Linux Foundations build pack (content/Linux-Foundations-build-pack/*.md)
// so the pack stays the single source for articles and quizzes.
//
// Articles: the "## N. Article" part of a section file is a list of blocks, each
// started by an HTML comment marker (see 00-course-overview.md §3.1):
//
//   <!-- BLOCK type=markdown -->                      + a ````markdown fence
//   <!-- BLOCK type=code language=bash filename=x -->  + a ```lang fence
//   <!-- BLOCK type=callout tone=tip title="..." -->   + a ````markdown fence
//   <!-- BLOCK type=video provider=file url=... title="..." -->       (no body; url=TODO is skipped)
//   <!-- BLOCK type=interactive slug=... title="..." caption="..." props={...} -->
//
// Quizzes: the ```yaml fence under the "## N. Quiz" heading.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";
import type { SeedQuestion } from "../courses";
import type { Block } from "../../src/lib/blocks/schema";

const PACK = join(process.cwd(), "content", "Linux-Foundations-build-pack");

type SeedBlock = Omit<Block, "id" | "v">;

function read(file: string): string[] {
  return readFileSync(join(PACK, file), "utf8").split(/\r?\n/);
}

/** key=value pairs from a marker; values may be "quoted", {json} (props, always last) or bare. */
function attrs(marker: string): Record<string, string> {
  const out: Record<string, string> = {};
  let rest = marker;
  const props = rest.match(/\sprops=(\{.*\})\s*$/);
  if (props) {
    out.props = props[1];
    rest = rest.slice(0, props.index);
  }
  for (const m of rest.matchAll(/(\w+)=("([^"]*)"|\S+)/g)) out[m[1]] = m[3] ?? m[2];
  return out;
}

/** The body fence right after a marker: returns its content and the index after it. */
function fence(lines: string[], from: number, file: string): { body: string; next: number } {
  let i = from;
  while (i < lines.length && lines[i].trim() === "") i++;
  const open = lines[i]?.match(/^(`{3,})(\S*)\s*$/);
  if (!open) throw new Error(`${file}:${i + 1}: expected a fenced body after the BLOCK marker`);
  const ticks = open[1];
  const body: string[] = [];
  for (i++; i < lines.length; i++) {
    if (lines[i].trim() === ticks) return { body: body.join("\n"), next: i + 1 };
    body.push(lines[i]);
  }
  throw new Error(`${file}: unterminated fence opened at line ${from + 1}`);
}

/** All article blocks of one section file. */
export function packArticle(file: string): SeedBlock[] {
  const lines = read(file);
  const start = lines.findIndex((l) => /^## \d+\. Article\b/.test(l));
  if (start < 0) throw new Error(`${file}: no "## N. Article" heading`);
  const end = lines.findIndex((l, i) => i > start && /^## \d+\. /.test(l));
  const blocks: SeedBlock[] = [];
  for (let i = start; i < (end < 0 ? lines.length : end); i++) {
    const m = lines[i].match(/^<!-- BLOCK (.*?) -->\s*$/);
    if (!m) continue;
    const a = attrs(m[1]);
    switch (a.type) {
      case "markdown": {
        const { body, next } = fence(lines, i + 1, file);
        blocks.push({ type: "markdown", data: { md: body.trim() } } as SeedBlock);
        i = next - 1;
        break;
      }
      case "code": {
        const { body, next } = fence(lines, i + 1, file);
        blocks.push({ type: "code", data: { language: a.language ?? "text", code: body, ...(a.filename ? { filename: a.filename } : {}) } } as SeedBlock);
        i = next - 1;
        break;
      }
      case "callout": {
        const { body, next } = fence(lines, i + 1, file);
        blocks.push({ type: "callout", data: { tone: a.tone as "info" | "tip" | "warning" | "danger", ...(a.title ? { title: a.title } : {}), md: body.trim() } } as SeedBlock);
        i = next - 1;
        break;
      }
      case "video":
        // Not recorded yet: leave it out rather than showing a "coming soon" card.
        if (!a.url || a.url === "TODO") break;
        blocks.push({ type: "video", data: { provider: (a.provider ?? "file") as "youtube" | "vimeo" | "bunny" | "file", url: a.url, ...(a.title ? { title: a.title } : {}) } } as SeedBlock);
        break;
      case "interactive":
        // No fixed aspect: the frame sizes itself to the animation, so stacked
        // phone layouts never get cut off.
        blocks.push({
          type: "interactive",
          data: {
            interactive_id: a.slug, // the seed resolves the slug to the animation's id
            props: a.props ? JSON.parse(a.props) : {},
            width: (a.width ?? "wide") as "prose" | "wide" | "full",
            ...(a.title ? { title: a.title } : {}),
            ...(a.caption ? { caption: a.caption } : {}),
          },
        } as SeedBlock);
        break;
      default:
        throw new Error(`${file}:${i + 1}: unknown block type "${a.type}"`);
    }
  }
  return blocks;
}

export interface PackQuiz {
  passScore?: number;
  shuffle?: boolean;
  maxAttempts?: number;
  showAnswers?: boolean;
  questions: SeedQuestion[];
}

/** The quiz of one section file. */
export function packQuiz(file: string): PackQuiz {
  const lines = read(file);
  const start = lines.findIndex((l) => /^## \d+\. Quiz\b/.test(l));
  if (start < 0) throw new Error(`${file}: no "## N. Quiz" heading`);
  const open = lines.findIndex((l, i) => i > start && /^```yaml\s*$/.test(l));
  const { body } = fence(lines, open, file);
  const q = YAML.parse(body) as {
    passScore?: number;
    maxAttempts?: number | null;
    shuffleQuestions?: boolean;
    showAnswers?: boolean;
    questions: Array<Record<string, unknown>>;
  };
  return {
    passScore: q.passScore,
    shuffle: q.shuffleQuestions,
    maxAttempts: q.maxAttempts ?? undefined,
    showAnswers: q.showAnswers,
    questions: q.questions.map((raw, n) => {
      const type = raw.type as SeedQuestion["type"];
      const common = {
        prompt: String(raw.prompt),
        ...(raw.code ? { code: String(raw.code).replace(/\n$/, "") } : {}),
        ...(raw.codeLanguage ? { codeLanguage: String(raw.codeLanguage) } : {}),
        ...(raw.explanation ? { explanation: String(raw.explanation) } : {}),
      };
      if (type === "single" || type === "multiple") {
        const options = raw.options as string[];
        const correct = raw.correct as number[];
        if (!options?.length || !correct?.length || correct.some((c) => c < 0 || c >= options.length)) throw new Error(`${file}: quiz question ${n + 1} has bad options/correct`);
        return { type, ...common, options, correct };
      }
      const accepted = (raw.accepted as unknown[]).map(String);
      if (!accepted.length) throw new Error(`${file}: quiz question ${n + 1} has no accepted answers`);
      return { type, ...common, accepted, caseSensitive: Boolean(raw.caseSensitive) };
    }),
  };
}
