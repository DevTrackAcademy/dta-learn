"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Copy, Eye, Loader2, MessageSquarePlus, Pencil, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Alert, Field, Input, Select, Textarea } from "@/components/ui";
import { BLOCK_LABELS, BLOCK_TYPES, emptyBlock, type Block, type BlockType } from "@/lib/blocks/schema";
import {
  SCENE_LABELS,
  emptyScene,
  parseScenes,
  toPublicScene,
  type CheckScene,
  type ExplainScene,
  type Feedback,
  type InteractiveScene,
  type Scene,
  type SceneType,
  type SessionSettings,
} from "@/lib/sessions/schema";
import { SessionPlayer, type PlayerEvent } from "@/components/session/session-player";
import { BlockFields, InteractiveLibraryProvider, PropsField, type LibraryInteractive } from "./article-editor";
import { useAction } from "./use-action";
import { saveSession } from "@/app/(app)/studio/actions";
import { cn } from "@/lib/utils";

/**
 * Studio editor for an interactive session: an ordered list of scenes, each
 * with its prompt, hints, takeaway and an outcome → feedback table. The live
 * preview plays the unsaved session locally and logs every DTA.session call,
 * so authors can see which outcome keys their animation sends and which ones
 * still need feedback.
 */

const SCENE_TYPES: SceneType[] = ["interactive", "explain", "check"];
const EXPLAIN_BLOCKS = BLOCK_TYPES.filter((t) => t !== "file"); // downloads stay in articles

type LogEntry = PlayerEvent & { at: number };

export function SessionEditor({
  itemId,
  initial,
  initialSettings,
  interactives,
}: {
  itemId: string;
  initial: Scene[];
  initialSettings: SessionSettings;
  interactives: LibraryInteractive[];
}) {
  const { run, pending, error, setError } = useAction();
  const [scenes, setScenes] = useState<Scene[]>(initial);
  const [settings, setSettings] = useState<SessionSettings>(initialSettings);
  const [open, setOpen] = useState<string | null>(initial[0]?.id ?? null);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const parsed = useMemo(() => parseScenes(scenes), [scenes]);

  const touch = () => {
    setDirty(true);
    setSavedMsg(null);
  };
  const patchScene = (id: string, patch: Record<string, unknown>) => {
    setScenes((all) => all.map((s) => (s.id === id ? ({ ...s, ...patch } as Scene) : s)));
    touch();
  };
  const renameScene = (from: string, to: string) => {
    setScenes((all) => all.map((s) => (s.id === from ? ({ ...s, id: to } as Scene) : s)));
    if (open === from) setOpen(to);
    touch();
  };
  const move = (i: number, d: -1 | 1) => {
    setScenes((all) => {
      const next = [...all];
      const j = i + d;
      if (j < 0 || j >= next.length) return all;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    touch();
  };
  const freshId = (base: string) => {
    const taken = new Set(scenes.map((s) => s.id));
    for (let n = 1; ; n++) {
      const id = `${base}-${n}`;
      if (!taken.has(id)) return id;
    }
  };
  const add = (type: SceneType) => {
    const scene = emptyScene(type, freshId(type === "interactive" ? "play" : type));
    setScenes((all) => [...all, scene]);
    setOpen(scene.id);
    touch();
  };
  const duplicate = (i: number) => {
    const copy = { ...structuredClone(scenes[i]), id: freshId(scenes[i].id.replace(/-\d+$/, "")) } as Scene;
    setScenes((all) => [...all.slice(0, i + 1), copy, ...all.slice(i + 1)]);
    setOpen(copy.id);
    touch();
  };
  const remove = (id: string) => {
    setScenes((all) => all.filter((s) => s.id !== id));
    touch();
  };

  const save = () =>
    run(() => saveSession(itemId, { scenes, settings }), {
      onSuccess: (d) => {
        setDirty(false);
        setSavedMsg(`Saved · ${d?.scenes ?? scenes.length} scenes`);
      },
    });

  const missingFeedback = useMemo(() => {
    const out = new Map<string, Set<string>>();
    for (const e of log) {
      if (e.kind !== "attempt" || e.hasFeedback) continue;
      const scene = scenes.find((s) => s.id === e.sceneId);
      if (!scene || scene.feedback[e.outcome]) continue;
      out.set(e.sceneId, (out.get(e.sceneId) ?? new Set()).add(e.outcome));
    }
    return out;
  }, [log, scenes]);

  const addFeedback = (sceneId: string, outcome: string, correct: boolean) => {
    const scene = scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    patchScene(sceneId, { feedback: { ...scene.feedback, [outcome]: { tone: correct ? "correct" : "incorrect", md: "" } } });
    setPreview(false);
    setOpen(sceneId);
  };

  return (
    <InteractiveLibraryProvider value={interactives}>
      <div className="space-y-5">
        <div className="sticky top-[72px] z-20 flex flex-wrap items-center gap-3 rounded-2xl border-4 border-ink bg-white px-4 py-2.5 shadow-brut-sm">
          <span className="font-display font-bold">Session · {scenes.length} scenes</span>
          {dirty && <span className="chip bg-yellow text-[10px]">unsaved</span>}
          {parsed.errors.length > 0 && <span className="chip bg-coral text-[10px] !text-white">{parsed.errors.length} to fix</span>}
          {savedMsg && <span className="text-sm font-semibold">{savedMsg}</span>}
          <div className="ml-auto flex gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPreview((p) => !p)}>
              {preview ? <Pencil className="size-4" /> : <Eye className="size-4" />} {preview ? "Edit" : "Preview"}
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={pending || !dirty}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save session
            </button>
          </div>
        </div>
        {error && (
          <Alert tone="danger">
            {error}{" "}
            <button type="button" className="font-bold underline" onClick={() => setError(null)}>
              Dismiss
            </button>
          </Alert>
        )}

        {preview ? (
          <div className="space-y-4">
            {parsed.errors.length > 0 && <Alert tone="warning" title="Scenes with problems are left out of the preview">{parsed.errors.join("; ")}</Alert>}
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-ink/70">Plays your unsaved session. Nothing is recorded. Animations play their published version.</p>
              <button type="button" className="btn btn-ghost btn-sm ml-auto" onClick={() => { setPreviewKey((k) => k + 1); setLog([]); }}>
                <RotateCcw className="size-4" /> Restart preview
              </button>
            </div>
            <div className="card-brut @container p-4 md:p-6">
              <SessionPlayer
                key={previewKey}
                itemId={itemId}
                scenes={parsed.scenes.map(toPublicScene)}
                studioScenes={parsed.scenes}
                settings={settings}
                initial={{ currentScene: null, states: {} }}
                completed={false}
                mode="studio"
                nextHref={null}
                onEvent={(e) => e.kind !== "progress" && setLog((l) => [...l.slice(-49), { ...e, at: Date.now() }])}
              />
            </div>
            <OutcomeLog log={log} missing={missingFeedback} onAddFeedback={addFeedback} />
          </div>
        ) : (
          <>
            <SettingsCard settings={settings} onChange={(s) => { setSettings(s); touch(); }} />
            {parsed.errors.length > 0 && <Alert tone="warning" title="Fix before saving">{parsed.errors.join("; ")}</Alert>}
            {scenes.map((scene, i) => (
              <div key={`${i}-${scene.id}`} className="card-brut overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 border-b-[3px] border-ink bg-paper-sunk px-4 py-2">
                  <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setOpen(open === scene.id ? null : scene.id)} aria-expanded={open === scene.id}>
                    {open === scene.id ? <ChevronDown className="size-4 shrink-0" /> : <ChevronRight className="size-4 shrink-0" />}
                    <span className="font-mono text-xs font-bold text-ink/50">{String(i + 1).padStart(2, "0")}</span>
                    <span className="chip bg-white text-[10px]">{SCENE_LABELS[scene.type]}</span>
                    <span className="truncate font-semibold">{scene.title || <span className="text-ink/50">Untitled · {scene.id}</span>}</span>
                    {!scene.required && <span className="font-mono text-[10px] font-bold uppercase text-ink/50">optional</span>}
                  </button>
                  <div className="flex">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp className="size-4" /></button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, 1)} disabled={i === scenes.length - 1} aria-label="Move down"><ArrowDown className="size-4" /></button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => duplicate(i)} aria-label="Duplicate scene"><Copy className="size-4" /></button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => confirm("Delete this scene?") && remove(scene.id)} aria-label="Delete scene"><Trash2 className="size-4" /></button>
                  </div>
                </div>
                {open === scene.id && (
                  <div className="space-y-5 p-4">
                    <CommonFields scene={scene} onChange={(p) => patchScene(scene.id, p)} onRename={(to) => renameScene(scene.id, to)} />
                    {scene.type === "interactive" && <InteractiveFields scene={scene} library={interactives} onChange={(p) => patchScene(scene.id, p)} />}
                    {scene.type === "explain" && <ExplainFields scene={scene} onChange={(p) => patchScene(scene.id, p)} />}
                    {scene.type === "check" && <CheckFields scene={scene} onChange={(p) => patchScene(scene.id, p)} />}
                    <HintsField hints={scene.hints} onChange={(hints) => patchScene(scene.id, { hints })} />
                    {scene.type !== "explain" && (
                      <FeedbackTable
                        scene={scene}
                        suggestions={
                          scene.type === "check"
                            ? ["correct", "incorrect", ...(scene.question.type === "text" ? [] : scene.question.options.map((o) => `opt:${o.id}`))]
                            : ["correct", "incorrect", ...(missingFeedback.get(scene.id) ?? [])]
                        }
                        onChange={(feedback) => patchScene(scene.id, { feedback })}
                      />
                    )}
                  </div>
                )}
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2 rounded-3xl border-4 border-dashed border-ink/40 p-4">
              <span className="eyebrow mr-2">Add scene</span>
              {SCENE_TYPES.map((t) => (
                <button key={t} type="button" className="btn btn-secondary btn-sm" onClick={() => add(t)}>
                  <Plus className="size-4" /> {SCENE_LABELS[t]}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </InteractiveLibraryProvider>
  );
}

function SettingsCard({ settings, onChange }: { settings: SessionSettings; onChange: (s: SessionSettings) => void }) {
  return (
    <div className="card-brut flex flex-wrap items-end gap-5 p-4">
      <Field label="Completes when" htmlFor="sess-completion">
        <Select id="sess-completion" value={settings.completion} onChange={(e) => onChange({ ...settings, completion: e.target.value as SessionSettings["completion"] })}>
          <option value="required_scenes">Every required scene is done</option>
          <option value="all_scenes">Every scene is done</option>
        </Select>
      </Field>
      <label className="flex items-center gap-2 pb-2 text-sm font-semibold">
        <input type="checkbox" className="size-4 accent-[#1B1F3B]" checked={settings.allowSkip} onChange={(e) => onChange({ ...settings, allowSkip: e.target.checked })} />
        Let learners skip ahead
      </label>
      <label className="flex items-center gap-2 pb-2 text-sm font-semibold">
        <input type="checkbox" className="size-4 accent-[#1B1F3B]" checked={settings.celebrate} onChange={(e) => onChange({ ...settings, celebrate: e.target.checked })} />
        Celebrate on completion
      </label>
    </div>
  );
}

function CommonFields({ scene, onChange, onRename }: { scene: Scene; onChange: (p: Record<string, unknown>) => void; onRename: (id: string) => void }) {
  const [id, setId] = useState(scene.id);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr]">
        <Field label="Title" htmlFor={`${scene.id}-title`}>
          <Input id={`${scene.id}-title`} value={scene.title ?? ""} onChange={(e) => onChange({ title: e.target.value || undefined })} placeholder="What this scene is about" />
        </Field>
        <Field label="Scene id" htmlFor={`${scene.id}-id`} hint="Keeps learner progress; avoid changing it once published.">
          <Input
            id={`${scene.id}-id`}
            value={id}
            className="font-mono"
            onChange={(e) => setId(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 40))}
            onBlur={() => id && id !== scene.id && onRename(id)}
          />
        </Field>
        <Field label="Concept (optional)" htmlFor={`${scene.id}-concept`} hint="Groups results on the completion screen.">
          <Input id={`${scene.id}-concept`} value={scene.concept ?? ""} onChange={(e) => onChange({ concept: e.target.value || undefined })} placeholder="fast-forward" />
        </Field>
      </div>
      <Field label="Prompt (Markdown)" htmlFor={`${scene.id}-prompt`} hint="One or two lines: what to do. Let the scene do the teaching.">
        <Textarea id={`${scene.id}-prompt`} rows={2} value={scene.prompt_md ?? ""} onChange={(e) => onChange({ prompt_md: e.target.value || undefined })} className="font-mono text-[13px]" />
      </Field>
      <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
        <Field label="Takeaway (Markdown, optional)" htmlFor={`${scene.id}-take`} hint="Shown on the completion screen.">
          <Textarea id={`${scene.id}-take`} rows={2} value={scene.takeaway_md ?? ""} onChange={(e) => onChange({ takeaway_md: e.target.value || undefined })} className="font-mono text-[13px]" />
        </Field>
        <label className="flex items-center gap-2 pb-3 text-sm font-semibold">
          <input type="checkbox" className="size-4 accent-[#1B1F3B]" checked={scene.required} onChange={(e) => onChange({ required: e.target.checked })} /> Required
        </label>
      </div>
    </div>
  );
}

function InteractiveFields({ scene, library, onChange }: { scene: InteractiveScene; library: LibraryInteractive[]; onChange: (p: Record<string, unknown>) => void }) {
  const picked = library.find((i) => i.id === scene.interactive_id);
  return (
    <div className="space-y-4 rounded-2xl border-[3px] border-ink/15 p-4">
      <Field
        label="Animation"
        htmlFor={`${scene.id}-ia`}
        hint={
          picked ? (
            <>
              {picked.description ?? "From the Studio library."}{" "}
              <a href={`/studio/interactives/${picked.id}`} target="_blank" rel="noreferrer" className="font-semibold underline">Edit animation</a>
            </>
          ) : (
            <>
              Build one in <a href="/studio/interactives" target="_blank" rel="noreferrer" className="font-semibold underline">Studio → Animations</a> (tick the interactive-session starter), publish it, then pick it here.
            </>
          )
        }
      >
        <Select
          id={`${scene.id}-ia`}
          value={scene.interactive_id}
          onChange={(e) => {
            const next = library.find((i) => i.id === e.target.value);
            onChange({ interactive_id: e.target.value, ...(next?.default_aspect && !scene.aspect && !scene.height ? { aspect: next.default_aspect } : {}) });
          }}
        >
          <option value="">Choose…</option>
          {library.map((i) => (
            <option key={i.id} value={i.id} disabled={!i.published}>
              {i.title} ({i.slug}){i.published ? "" : " · not published"}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Layout" htmlFor={`${scene.id}-layout`}>
          <Select id={`${scene.id}-layout`} value={scene.layout} onChange={(e) => onChange({ layout: e.target.value })}>
            <option value="stage">Prompt above a large stage</option>
            <option value="split">Prompt beside the stage</option>
          </Select>
        </Field>
        <Field label="Scene finishes" htmlFor={`${scene.id}-done`}>
          <Select id={`${scene.id}-done`} value={scene.complete_on} onChange={(e) => onChange({ complete_on: e.target.value })}>
            <option value="complete">When the animation calls complete()</option>
            <option value="correct">On the first correct attempt</option>
          </Select>
        </Field>
        <Field label="Feedback shown by" htmlFor={`${scene.id}-fd`}>
          <Select id={`${scene.id}-fd`} value={scene.feedback_display} onChange={(e) => onChange({ feedback_display: e.target.value })}>
            <option value="panel">The player (from the table below)</option>
            <option value="inline">The animation itself</option>
          </Select>
        </Field>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Aspect ratio (optional)" htmlFor={`${scene.id}-ar`} hint="e.g. 16/9. Empty = fit content.">
          <Input id={`${scene.id}-ar`} value={scene.aspect ?? ""} onChange={(e) => onChange({ aspect: e.target.value.trim() || undefined })} placeholder="16/9" className="font-mono" />
        </Field>
        <Field label="Height in px (optional)" htmlFor={`${scene.id}-h`}>
          <Input id={`${scene.id}-h`} type="number" min={160} max={2000} value={scene.height ?? ""} onChange={(e) => onChange({ height: e.target.value ? Number(e.target.value) : undefined })} />
        </Field>
      </div>
      <PropsField key={scene.interactive_id} id={`${scene.id}-props`} value={scene.props} onChange={(props) => onChange({ props })} />
    </div>
  );
}

function ExplainFields({ scene, onChange }: { scene: ExplainScene; onChange: (p: Record<string, unknown>) => void }) {
  const blocks = scene.blocks as Block[];
  const set = (next: Block[]) => onChange({ blocks: next });
  return (
    <div className="space-y-3 rounded-2xl border-[3px] border-ink/15 p-4">
      {blocks.map((block, i) => (
        <div key={block.id} className="overflow-hidden rounded-xl border-[3px] border-ink">
          <div className="flex items-center gap-2 border-b-[3px] border-ink bg-paper-sunk px-3 py-1.5">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider">{BLOCK_LABELS[block.type]}</span>
            <div className="ml-auto flex">
              <button type="button" className="btn btn-ghost btn-sm" disabled={i === 0} onClick={() => { const n = [...blocks]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set(n); }} aria-label="Move block up"><ArrowUp className="size-4" /></button>
              <button type="button" className="btn btn-ghost btn-sm" disabled={i === blocks.length - 1} onClick={() => { const n = [...blocks]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; set(n); }} aria-label="Move block down"><ArrowDown className="size-4" /></button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => set(blocks.filter((b) => b.id !== block.id))} aria-label="Delete block"><Trash2 className="size-4" /></button>
            </div>
          </div>
          <div className="space-y-3 p-3">
            <BlockFields block={block} onChange={(patch) => set(blocks.map((b) => (b.id === block.id ? ({ ...b, data: { ...b.data, ...patch } } as Block) : b)))} />
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        {EXPLAIN_BLOCKS.map((t: BlockType) => (
          <button key={t} type="button" className="btn btn-ghost btn-sm" onClick={() => set([...blocks, emptyBlock(t)])}>
            <Plus className="size-4" /> {BLOCK_LABELS[t]}
          </button>
        ))}
      </div>
    </div>
  );
}

function CheckFields({ scene, onChange }: { scene: CheckScene; onChange: (p: Record<string, unknown>) => void }) {
  const q = scene.question;
  const setQ = (patch: Partial<CheckScene["question"]>) => onChange({ question: { ...q, ...patch } });
  const nextOptionId = () => {
    const taken = new Set(q.options.map((o) => o.id));
    return "abcdefghij".split("").find((c) => !taken.has(c)) ?? `o${q.options.length + 1}`;
  };
  return (
    <div className="space-y-4 rounded-2xl border-[3px] border-ink/15 p-4">
      <div className="grid gap-3 md:grid-cols-[200px_1fr]">
        <Field label="Answer type" htmlFor={`${scene.id}-qt`}>
          <Select id={`${scene.id}-qt`} value={q.type} onChange={(e) => setQ({ type: e.target.value as CheckScene["question"]["type"], correct: [] })}>
            <option value="single">One correct option</option>
            <option value="multiple">Several correct options</option>
            <option value="text">Typed answer</option>
          </Select>
        </Field>
        <Field label="Question (Markdown)" htmlFor={`${scene.id}-qp`}>
          <Textarea id={`${scene.id}-qp`} rows={2} value={q.prompt} onChange={(e) => setQ({ prompt: e.target.value })} className="font-mono text-[13px]" />
        </Field>
      </div>
      {q.type === "text" ? (
        <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
          <Field label="Accepted answers (one per line)" htmlFor={`${scene.id}-qa`}>
            <Textarea id={`${scene.id}-qa`} rows={3} value={q.accepted.join("\n")} onChange={(e) => setQ({ accepted: e.target.value.split("\n") })} className="font-mono text-[13px]" />
          </Field>
          <label className="flex items-center gap-2 pb-3 text-sm font-semibold">
            <input type="checkbox" className="size-4 accent-[#1B1F3B]" checked={q.case_sensitive} onChange={(e) => setQ({ case_sensitive: e.target.checked })} /> Case sensitive
          </label>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="label-brut">Options · tick the correct {q.type === "single" ? "one" : "ones"}</p>
          {q.options.map((o, oi) => (
            <div key={o.id} className="flex items-center gap-2">
              <input
                type={q.type === "single" ? "radio" : "checkbox"}
                name={`${scene.id}-correct`}
                className="size-4 accent-[#1B1F3B]"
                checked={q.correct.includes(o.id)}
                onChange={(e) => setQ({ correct: q.type === "single" ? [o.id] : e.target.checked ? [...q.correct, o.id] : q.correct.filter((c) => c !== o.id) })}
                aria-label={`Option ${o.id} is correct`}
              />
              <span className="w-12 font-mono text-xs font-bold">opt:{o.id}</span>
              <Input value={o.text} onChange={(e) => setQ({ options: q.options.map((x, xi) => (xi === oi ? { ...x, text: e.target.value } : x)) })} className="min-w-0 flex-1" aria-label={`Option ${o.id}`} />
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQ({ options: q.options.filter((x) => x.id !== o.id), correct: q.correct.filter((c) => c !== o.id) })} aria-label="Remove option"><Trash2 className="size-4" /></button>
            </div>
          ))}
          {q.options.length < 10 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQ({ options: [...q.options, { id: nextOptionId(), text: "" }] })}>
              <Plus className="size-4" /> Option
            </button>
          )}
        </div>
      )}
      <Field label="Explanation once correct (Markdown, optional)" htmlFor={`${scene.id}-qe`}>
        <Textarea id={`${scene.id}-qe`} rows={2} value={q.explanation ?? ""} onChange={(e) => setQ({ explanation: e.target.value || undefined })} className="font-mono text-[13px]" />
      </Field>
    </div>
  );
}

function HintsField({ hints, onChange }: { hints: string[]; onChange: (h: string[]) => void }) {
  return (
    <div className="space-y-2">
      <p className="label-brut">Hints · revealed one at a time</p>
      {hints.map((h, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="mt-2 font-mono text-xs font-bold text-ink/50">{i + 1}</span>
          <Textarea rows={1} value={h} onChange={(e) => onChange(hints.map((x, xi) => (xi === i ? e.target.value : x)))} className="min-w-0 flex-1 text-sm" aria-label={`Hint ${i + 1}`} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(hints.filter((_, xi) => xi !== i))} aria-label="Remove hint"><Trash2 className="size-4" /></button>
        </div>
      ))}
      {hints.length < 10 && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([...hints, ""])}>
          <Plus className="size-4" /> Hint
        </button>
      )}
    </div>
  );
}

function FeedbackTable({ scene, suggestions, onChange }: { scene: Scene; suggestions: string[]; onChange: (f: Record<string, Feedback>) => void }) {
  const [newKey, setNewKey] = useState("");
  const entries = Object.entries(scene.feedback);
  const set = (key: string, patch: Partial<Feedback>) => onChange({ ...scene.feedback, [key]: { ...scene.feedback[key], ...patch } });
  const addKey = (key: string) => {
    const k = key.trim().toLowerCase();
    if (!k || scene.feedback[k]) return;
    onChange({ ...scene.feedback, [k]: { tone: k === "correct" ? "correct" : k === "incorrect" || k.startsWith("opt:") ? "incorrect" : "neutral", md: "" } });
    setNewKey("");
  };
  const unused = [...new Set(suggestions)].filter((s) => !scene.feedback[s]);
  return (
    <div className="space-y-2">
      <p className="label-brut">Feedback per outcome</p>
      <p className="text-xs text-ink/60">
        {scene.type === "check"
          ? "Keys: correct, incorrect, or opt:<id> for a specific choice (the misconception behind it). The answer key stays on the server."
          : "Your animation reports an outcome key with DTA.session.attempt({ outcome, correct }). correct / incorrect are the fallbacks."}
      </p>
      {entries.map(([key, fb]) => (
        <div key={key} className="grid gap-2 rounded-xl border-[3px] border-ink/15 p-3 md:grid-cols-[10rem_8rem_1fr_auto]">
          <span className="self-center font-mono text-xs font-bold">{key}</span>
          <Select value={fb.tone} onChange={(e) => set(key, { tone: e.target.value as Feedback["tone"] })} aria-label={`Tone for ${key}`} className="input-sm">
            <option value="correct">Correct</option>
            <option value="incorrect">Not yet</option>
            <option value="neutral">Neutral</option>
          </Select>
          <div className="space-y-2">
            <Textarea rows={3} value={fb.md} onChange={(e) => set(key, { md: e.target.value })} placeholder={fb.tone === "correct" ? "Why it works…" : "What went wrong, and the idea behind it…"} className="text-sm" aria-label={`Feedback for ${key}`} />
            {fb.tone !== "correct" && <Input value={fb.hint ?? ""} onChange={(e) => set(key, { hint: e.target.value || undefined })} placeholder="Hint (optional)" className="input-sm" aria-label={`Hint for ${key}`} />}
          </div>
          <button type="button" className="btn btn-ghost btn-sm self-start" onClick={() => { const next = { ...scene.feedback }; delete next[key]; onChange(next); }} aria-label={`Remove ${key}`}><Trash2 className="size-4" /></button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <Input value={newKey} onChange={(e) => setNewKey(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addKey(newKey))} placeholder="outcome-key" className="input-sm w-44 font-mono" aria-label="New outcome key" />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => addKey(newKey)} disabled={!newKey.trim()}>
          <Plus className="size-4" /> Outcome
        </button>
        {unused.map((s) => (
          <button key={s} type="button" className="chip bg-white text-[10px] hover:bg-yellow" onClick={() => addKey(s)}>
            + {s}
          </button>
        ))}
      </div>
    </div>
  );
}

function OutcomeLog({ log, missing, onAddFeedback }: { log: LogEntry[]; missing: Map<string, Set<string>>; onAddFeedback: (sceneId: string, outcome: string, correct: boolean) => void }) {
  const lastCorrect = new Map(log.filter((e) => e.kind === "attempt").map((e) => [`${e.sceneId}:${(e as Extract<PlayerEvent, { kind: "attempt" }>).outcome}`, (e as Extract<PlayerEvent, { kind: "attempt" }>).correct]));
  const missingCount = [...missing.values()].reduce((n, s) => n + s.size, 0);
  return (
    <div className="card-brut space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-display font-bold">Outcome log</p>
        <span className="text-xs text-ink/60">Every DTA.session call from the preview.</span>
        {missingCount > 0 && <span className="chip ml-auto bg-yellow text-[10px]">{missingCount} outcome{missingCount === 1 ? "" : "s"} with no feedback</span>}
      </div>
      {missingCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {[...missing.entries()].flatMap(([sceneId, outcomes]) =>
            [...outcomes].map((o) => (
              <button key={`${sceneId}:${o}`} type="button" className="btn btn-secondary btn-sm" onClick={() => onAddFeedback(sceneId, o, lastCorrect.get(`${sceneId}:${o}`) ?? false)}>
                <MessageSquarePlus className="size-4" /> Write feedback for <span className="font-mono">{o}</span> in {sceneId}
              </button>
            )),
          )}
        </div>
      )}
      {log.length ? (
        <ol className="max-h-64 space-y-1 overflow-y-auto font-mono text-xs">
          {[...log].reverse().map((e, i) => (
            <li key={`${e.at}-${i}`} className={cn("rounded-lg px-2 py-1", e.kind === "attempt" && !e.hasFeedback ? "bg-yellow/40" : "bg-paper-sunk")}>
              <span className="text-ink/50">{new Date(e.at).toLocaleTimeString()}</span> · {e.sceneId} ·{" "}
              {e.kind === "attempt"
                ? `attempt "${e.outcome}" ${e.correct ? "✓" : "✗"}${e.hasFeedback ? "" : " (no feedback)"}`
                : e.kind === "complete"
                  ? `complete${e.outcome ? ` "${e.outcome}"` : ""}`
                  : e.kind === "save"
                    ? `save (${e.bytes} bytes)`
                    : `progress ${Math.round(e.value * 100)}%`}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-ink/60">Interact with a hands-on scene to see what it reports.</p>
      )}
    </div>
  );
}
