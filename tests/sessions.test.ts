import { existsSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import {
  emptyScene,
  gradeCheck,
  isSessionComplete,
  parseFrameMessage,
  parseScenes,
  parseSettings,
  sceneReducers,
  sessionScore,
  summarize,
  toPublicScene,
  type CheckScene,
  type SceneStates,
} from "@/lib/sessions/schema";
import { STARTER_FILES, bridgeScript, buildCodeDocument, withKitFiles } from "@/lib/interactives/document";
import { SESSION_STARTER_FILES } from "@/lib/interactives/session-starter";
import { KIT_JS } from "@/lib/interactives/kit";
import { courses } from "../content/courses";

const ID = "7d2b8c1e-4f3a-4b6d-9e8f-0a1b2c3d4e5f";

const interactive = (over: Record<string, unknown> = {}) => ({ id: "play", type: "interactive", interactive_id: ID, ...over });
const check = (over: Record<string, unknown> = {}) => ({
  id: "q",
  type: "check",
  question: {
    type: "single",
    prompt: "Which?",
    options: [
      { id: "a", text: "A" },
      { id: "b", text: "B" },
    ],
    correct: ["b"],
    explanation: "Because B.",
    ...over,
  },
  feedback: { "opt:a": { tone: "incorrect", md: "A is the misconception." } },
});

describe("session scenes", () => {
  it("accepts the three scene types and fills in defaults", () => {
    const { scenes, errors } = parseScenes([
      { id: "intro", type: "explain", blocks: [{ id: "b1", type: "markdown", v: 1, data: { md: "Hi" } }] },
      interactive(),
      check(),
    ]);
    expect(errors).toEqual([]);
    expect(scenes[1]).toMatchObject({ layout: "stage", complete_on: "complete", feedback_display: "panel", required: true, hints: [], props: {} });
  });

  it("reports problems with a scene number", () => {
    const bad: [unknown, RegExp][] = [
      [interactive({ interactive_id: "staging-sorter" }), /pick an animation/],
      [{ ...interactive(), id: "Has Spaces" }, /scene ids/],
      [check({ correct: [] }), /exactly one correct/],
      [check({ type: "text", accepted: [" "] }), /accepted answer/],
      [check({ options: [{ id: "a", text: "only one" }], correct: ["a"] }), /two options/],
      [{ id: "e", type: "explain", blocks: [{ id: "f", type: "file", v: 1, data: { key: "k", name: "x" } }] }, /file downloads/],
      [{ ...interactive(), feedback: { "Bad Key!": { md: "" } } }, /outcome keys/],
    ];
    for (const [scene, msg] of bad) {
      const { errors } = parseScenes([scene]);
      expect(errors.join(" "), JSON.stringify(scene)).toMatch(msg);
      expect(errors.join(" ")).toMatch(/^Scene 1:/);
    }
    expect(parseScenes([interactive(), interactive()]).errors.join(" ")).toMatch(/used twice/);
    expect(parseScenes("nope").errors).toHaveLength(1);
  });

  it("starts new scenes from valid defaults once the author fills them in", () => {
    expect(parseScenes([emptyScene("explain", "x")]).errors).toEqual([]);
    expect(parseScenes([{ ...emptyScene("interactive", "y"), interactive_id: ID }]).errors).toEqual([]);
  });

  it("parses settings with defaults and ignores junk", () => {
    expect(parseSettings(undefined)).toEqual({ allowSkip: false, completion: "required_scenes", celebrate: true });
    expect(parseSettings({ allowSkip: true })).toMatchObject({ allowSkip: true, completion: "required_scenes" });
    expect(parseSettings({ completion: "sometimes" })).toEqual(parseSettings({}));
  });
});

describe("check scenes", () => {
  const scene = parseScenes([check()]).scenes[0] as CheckScene;

  it("never sends the answer key or per-option feedback to the browser", () => {
    const pub = toPublicScene(scene);
    const json = JSON.stringify(pub);
    expect(json).not.toContain("correct\":");
    expect(json).not.toContain("Because B");
    expect(json).not.toContain("misconception");
    expect(pub.type === "check" && pub.question.options).toHaveLength(2);
  });

  it("returns the feedback for the chosen option and reveals the answer only when right", () => {
    const wrong = gradeCheck(scene, ["a"]);
    expect(wrong).toMatchObject({ correct: false, outcome: "opt:a", correctOptionIds: null, explanation: null });
    expect(wrong.feedback.md).toBe("A is the misconception.");
    const right = gradeCheck(scene, ["b"]);
    expect(right).toMatchObject({ correct: true, outcome: "opt:b", correctOptionIds: ["b"], explanation: "Because B." });
    expect(right.feedback.tone).toBe("correct"); // default when the author wrote none
  });

  it("grades multiple-choice and typed answers", () => {
    const multi = parseScenes([check({ type: "multiple", options: [{ id: "a", text: "A" }, { id: "b", text: "B" }, { id: "c", text: "C" }], correct: ["a", "c"] })]).scenes[0] as CheckScene;
    expect(gradeCheck(multi, ["c", "a"]).correct).toBe(true);
    expect(gradeCheck(multi, ["a"])).toMatchObject({ correct: false, outcome: "incorrect" });
    expect(gradeCheck(multi, ["a", "b"])).toMatchObject({ correct: false, outcome: "opt:b" });
    const text = parseScenes([check({ type: "text", options: [], correct: [], accepted: ["git add"] })]).scenes[0] as CheckScene;
    expect(gradeCheck(text, ["  Git   ADD "]).correct).toBe(true);
    expect(gradeCheck(text, ["git commit"]).correct).toBe(false);
  });
});

describe("scene state", () => {
  it("counts attempts and remembers whether the first try was right", () => {
    let s = sceneReducers.attempt(undefined, { outcome: "too-short", correct: false });
    s = sceneReducers.attempt(s, { outcome: "correct", correct: true });
    s = sceneReducers.complete(s, "2026-11-04T00:00:00.000Z");
    expect(s).toMatchObject({ attempts: 2, wrong: 1, firstTry: false, status: "completed", outcomes: ["too-short", "correct"] });
    expect(sceneReducers.complete(sceneReducers.seen(undefined)).firstTry).toBe(true);
    expect(sceneReducers.complete(s).completedAt).toBe("2026-11-04T00:00:00.000Z"); // completing twice keeps the first time
  });

  it("caps hints at the number of hints the scene has", () => {
    let s = sceneReducers.hint(undefined, 2);
    s = sceneReducers.hint(s, 2);
    s = sceneReducers.hint(s, 2);
    expect(s.hintsUsed).toBe(2);
  });

  const scenes = parseScenes([
    { id: "intro", type: "explain", required: false, blocks: [] },
    interactive({ id: "a", concept: "Staging", takeaway_md: "Stage on purpose." }),
    interactive({ id: "b", concept: "Merging", required: false }),
  ]).scenes;
  const settings = parseSettings({});

  it("completes when every required scene is done (or every scene, if set)", () => {
    const states: SceneStates = { a: sceneReducers.complete(undefined) };
    expect(isSessionComplete(scenes, settings, {})).toBe(false);
    expect(isSessionComplete(scenes, settings, states)).toBe(true);
    expect(isSessionComplete(scenes, { ...settings, completion: "all_scenes" }, states)).toBe(false);
    expect(isSessionComplete(scenes, { ...settings, completion: "all_scenes" }, { ...states, intro: sceneReducers.seen(undefined), b: sceneReducers.complete(undefined) })).toBe(true);
    expect(isSessionComplete([], settings, {})).toBe(false);
  });

  it("summarises learning, not marks", () => {
    const states: SceneStates = {
      a: sceneReducers.complete(sceneReducers.attempt(undefined, { outcome: "correct", correct: true })),
      b: sceneReducers.complete(sceneReducers.attempt(sceneReducers.attempt(sceneReducers.attempt(undefined, { outcome: "x", correct: false }), { outcome: "x", correct: false }), { outcome: "x", correct: false })),
    };
    const sum = summarize(scenes, states);
    expect(sum).toMatchObject({ finished: 2, total: 3, graded: 2, firstTry: 1 });
    expect(sum.concepts).toEqual([
      { concept: "Staging", mastery: "solid", scenes: ["a"] },
      { concept: "Merging", mastery: "revisit", scenes: ["b"] },
    ]);
    expect(sum.takeaways).toEqual([{ sceneId: "a", title: null, md: "Stage on purpose." }]);
    expect(sum.unfinished).toEqual([{ sceneId: "intro", title: null }]);
    expect(sessionScore(scenes, states)).toBe(50);
  });
});

describe("bridge messages from a scene", () => {
  it("validates and normalises what the frame sends", () => {
    expect(parseFrameMessage({ type: "dta:attempt", outcome: "Too-Short", correct: false })).toEqual({ type: "dta:attempt", outcome: "too-short", correct: false, detail: undefined });
    expect(parseFrameMessage({ type: "dta:attempt", outcome: "!!", correct: true })).toMatchObject({ outcome: "correct" });
    expect(parseFrameMessage({ type: "dta:progress", value: 3 })).toEqual({ type: "dta:progress", value: 1 });
    expect(parseFrameMessage({ type: "dta:complete", outcome: "", score: 140 })).toEqual({ type: "dta:complete", outcome: null, score: 100 });
    expect(parseFrameMessage({ type: "dta:save", state: { x: "y".repeat(20_000) } })).toBeNull();
    expect(parseFrameMessage({ type: "dta:resize", height: 10 })).toBeNull();
    expect(parseFrameMessage("junk")).toBeNull();
  });
});

describe("bridge v2", () => {
  /** Run the injected bridge in a fake frame and collect what it posts to the parent. */
  function frame() {
    const posted: Record<string, unknown>[] = [];
    const handlers: ((e: { source: unknown; data: unknown }) => void)[] = [];
    const parent = { postMessage: (m: Record<string, unknown>) => posted.push(m) };
    const sandbox: Record<string, unknown> = {
      parent,
      console,
      document: { documentElement: { getBoundingClientRect: () => ({ height: 120 }) } },
      localStorage: { getItem: () => null },
      addEventListener: (type: string, fn: (e: { source: unknown; data: unknown }) => void) => type === "message" && handlers.push(fn),
    };
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    const code = bridgeScript({ color: "red" }).replace(/^<script>|<\/script>$/g, "");
    vm.runInContext(code, sandbox);
    const send = (data: unknown) => handlers.forEach((h) => h({ source: parent, data }));
    return { DTA: sandbox.DTA as Record<string, any>, posted, send };
  }

  it("keeps v1 working exactly as before", () => {
    const { DTA, posted, send } = frame();
    expect(posted).toEqual([{ type: "dta:ready" }]);
    const seen: unknown[] = [];
    DTA.onProps((p: unknown) => seen.push(p));
    send({ type: "dta:props", props: { size: 2 } });
    expect(seen).toEqual([{ color: "red" }, { color: "red", size: 2 }]);
  });

  it("does nothing outside a session player, then delivers once initialised", () => {
    const { DTA, posted, send } = frame();
    expect(DTA.session.available).toBe(false);
    DTA.session.attempt({ outcome: "early", correct: false });
    expect(posted).toHaveLength(1); // only dta:ready: an article never receives session messages

    const inits: unknown[] = [];
    DTA.session.onInit((s: { state: unknown }) => inits.push(s.state));
    send({ type: "dta:session-init", state: { v: 1 }, hintsUsed: 1 });
    expect(DTA.session.available).toBe(true);
    expect(inits).toEqual([{ v: 1 }]);
    expect(posted[1]).toMatchObject({ type: "dta:attempt", outcome: "early", correct: false }); // queued call flushed

    DTA.session.complete({ outcome: "correct" });
    DTA.session.progress(0.5);
    expect(posted.slice(2)).toEqual([
      { type: "dta:complete", outcome: "correct", score: null },
      { type: "dta:progress", value: 0.5 },
    ]);

    const hints: unknown[] = [];
    DTA.session.onHint((i: number, text: string) => hints.push([i, text]));
    send({ type: "dta:hint", index: 1, text: "Look left" });
    expect(hints).toEqual([[1, "Look left"]]);
    expect(DTA.session.hintsUsed).toBe(2);
  });

  it("is still injected as a single line", () => {
    expect(bridgeScript({})).not.toContain("\n");
  });
});

describe("session kit", () => {
  it("is inlined only for pages that link it", () => {
    expect(withKitFiles(STARTER_FILES)).toBe(STARTER_FILES); // existing animations bundle exactly as before
    const html = buildCodeDocument({ files: SESSION_STARTER_FILES, entry: "index.html", packages: {}, tailwind: false, default_props: {} });
    expect(html).toContain("window.DTAKit");
    expect(html).toContain("--dk-ink");
    expect(html).not.toContain("Could not find dta-kit");
  });

  it("lets an animation's own file of the same name win", () => {
    const files = [
      { path: "index.html", content: '<script src="dta-kit.js"></script>' },
      { path: "dta-kit.js", content: "window.MINE = 1" },
    ];
    expect(withKitFiles(files)).toBe(files);
  });

  it("is valid ES5-compatible script that defines DTAKit", () => {
    const sandbox: Record<string, unknown> = { document: { body: { classList: { add() {} } } } };
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(KIT_JS, sandbox);
    expect(Object.keys(sandbox.DTAKit as object)).toEqual(expect.arrayContaining(["dragToZones", "sortable", "slider", "choices", "stepper", "celebrate"]));
  });
});

describe("seeded session content", () => {
  const sessions = courses.flatMap((c) => c.sections.flatMap((s) => s.items.filter((i) => i.kind === "session").map((i) => ({ course: c.slug, item: i }))));

  it("includes the GitHub Foundations practice sessions", () => {
    expect(sessions.filter((s) => s.course === "github-foundations")).toHaveLength(8);
    expect(sessions.filter((s) => s.course === "github-foundations").every((s) => s.item.kind === "session" && s.item.required === false)).toBe(true);
  });

  it.each(sessions.map((s) => [`${s.course} › ${s.item.title}`, s.item] as const))("%s has valid scenes and known animations", (_, item) => {
    if (item.kind !== "session") return;
    const scenes = item.scenes.map((s) => {
      if (s.type !== "interactive") return s;
      expect(existsSync(path.join(process.cwd(), "content", "interactives", String(s.interactive_id), "interactive.json")), String(s.interactive_id)).toBe(true);
      return { ...s, interactive_id: ID };
    });
    const withBlockIds = scenes.map((s) => (s.type === "explain" ? { ...s, blocks: (s.blocks as object[]).map((b, i) => ({ ...b, id: `b${i}`, v: 1 })) } : s));
    expect(parseScenes(withBlockIds).errors).toEqual([]);
  });

  it("gives every graded check option and every scenario-picker option some feedback", () => {
    for (const { item } of sessions) {
      if (item.kind !== "session") continue;
      for (const scene of parseScenes(item.scenes.map((s) => (s.type === "interactive" ? { ...s, interactive_id: ID } : s))).scenes) {
        if (scene.type === "check" && scene.question.type !== "text") {
          for (const o of scene.question.options) expect(scene.feedback[`opt:${o.id}`], `${item.title} › ${scene.id} › opt:${o.id}`).toBeTruthy();
        }
        const props = scene.type === "interactive" ? (scene.props as { options?: { id: string }[]; ranked?: boolean; rounds?: { answer: string; options?: { id: string }[] }[] }) : null;
        if (props?.rounds) {
          for (const r of props.rounds) expect((r.options ?? props.options ?? []).some((o) => o.id === r.answer), `${scene.id}: answer ${r.answer}`).toBe(true);
          if (!props.ranked) for (const o of props.options ?? []) expect(scene.feedback[`chose:${o.id}`], `${item.title} › ${scene.id} › chose:${o.id}`).toBeTruthy();
          else expect(scene.feedback["too-much"] && scene.feedback["too-little"]).toBeTruthy();
        }
      }
    }
  });
});
