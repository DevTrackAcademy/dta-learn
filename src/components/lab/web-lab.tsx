"use client";

import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  AppWindow,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  FilePlus2,
  Lightbulb,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  PanelBottom,
  PanelLeft,
  Pin,
  PinOff,
  Play,
  RefreshCw,
  Rocket,
  RotateCcw,
  Terminal as TerminalIcon,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { Markdown } from "@/components/markdown";
import { TutorChat, type TutorContext } from "@/components/ai/tutor-chat";
import { Chip } from "@/components/ui";
import { api, ApiError } from "@/lib/api-client";
import type { StepEvaluation, WebPayload } from "@/lib/labs/server";
import { WEB_NEW_FILE_RE, type WebCheck } from "@/lib/labs/spec";
import {
  buildPreviewDocument,
  checksByPage,
  evaluateFileCheck,
  extensionOf,
  isFileCheck,
  monacoLanguageFor,
  resolvePath,
  type ConsoleLevel,
  type HarnessMessage,
} from "@/lib/labs/web-preview";
import { cn } from "@/lib/utils";

type LabFile = WebPayload["files"][number];
type CheckResult = { passed: boolean; message?: string };
type ConsoleLine = { id: number; level: ConsoleLevel; text: string };
type PreviewMode = "float" | "dock" | "max";
type Notice = { tone: "danger" | "warning" | "success" | "info"; text: string };

interface LabContext {
  courseTitle: string;
  courseHref: string;
  itemTitle: string;
  estimatedMinutes?: number | null;
}

const SANDBOX = "allow-scripts allow-forms allow-modals";
const CHECK_TIMEOUT_MS = 10_000;
const MAX_CONSOLE = 300;

const NEW_FILE_TEMPLATES: Record<string, (name: string) => string> = {
  html: (name) =>
    `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8" />\n    <title>${name.replace(/\.html$/i, "")}</title>\n  </head>\n  <body>\n    \n  </body>\n</html>\n`,
  css: () => "",
  js: () => "",
};

const draftKey = (attemptId: string) => `web-lab-draft:${attemptId}`;
const RECT_KEY = "web-lab-preview-rect";
const editableFiles = (files: LabFile[]) => files.filter((f) => f.editable).map(({ path, content }) => ({ path, content }));

function readLocalDraft(attemptId: string): { files: { path: string; content: string }[]; synced: boolean } | null {
  try {
    const raw = localStorage.getItem(draftKey(attemptId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalDraft(attemptId: string, files: LabFile[], synced: boolean) {
  try {
    localStorage.setItem(draftKey(attemptId), JSON.stringify({ files: editableFiles(files), synced }));
  } catch {
    /* storage full or blocked: the server autosave still runs */
  }
}

function randomToken(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

/** Restore unsynced local edits on top of the server payload (a refresh never loses work). */
function withLocalDraft(payload: WebPayload): LabFile[] {
  const local = readLocalDraft(payload.attemptId);
  if (!local || local.synced) return payload.files;
  const byPath = new Map(local.files.map((f) => [f.path, f.content]));
  const merged = payload.files.map((f) => (f.editable && byPath.has(f.path) ? { ...f, content: byPath.get(f.path) as string } : f));
  const known = new Set(payload.files.map((f) => f.path));
  const added = payload.allowNewFiles
    ? local.files.filter((f) => !known.has(f.path) && WEB_NEW_FILE_RE.test(f.path)).map((f) => ({ ...f, editable: true, custom: true }))
    : [];
  return [...merged, ...added];
}

const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme("dta-ink", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "8F96C8", fontStyle: "italic" },
      { token: "keyword", foreground: "FF5C7A" },
      { token: "string", foreground: "6EE7B7" },
      { token: "number", foreground: "FFC93C" },
      { token: "type", foreground: "FFB38F" },
      { token: "tag", foreground: "FF5C7A" },
      { token: "attribute.name", foreground: "FFB38F" },
      { token: "attribute.value", foreground: "6EE7B7" },
      { token: "function", foreground: "4EA8FF" },
    ],
    colors: {
      "editor.background": "#1B1F3B",
      "editor.lineHighlightBackground": "#24294A",
      "editorLineNumber.foreground": "#6B7099",
      "editorLineNumber.activeForeground": "#FFF8F0",
      "editorCursor.foreground": "#FF6B35",
      "editor.selectionBackground": "#4EA8FF55",
      "editorIndentGuide.background1": "#2E3460",
    },
  });
};

// ═══ Entry point: a "Start lab" card, then the full-screen IDE ══════════════
export function WebLab({ payload, nextHref, tutorItemId, context }: { payload: WebPayload; nextHref: string | null; tutorItemId?: string | null; context: LabContext }) {
  const [started, setStarted] = useState(false);
  const [progress, setProgress] = useState({ stepsPassed: payload.stepsPassed, done: payload.status === "completed" });

  return (
    <>
      <WebLabIntro payload={payload} context={context} stepsPassed={progress.stepsPassed} done={progress.done} onStart={() => setStarted(true)} />
      {/* Portaled to <body>: a transformed/contained ancestor would otherwise
          become the containing block of the fixed overlay and cut it short. */}
      {started &&
        createPortal(
          <WebLabIde
            payload={payload}
            context={context}
            nextHref={nextHref}
            tutorItemId={tutorItemId}
            onProgress={(stepsPassed, done) => setProgress({ stepsPassed, done })}
            onExit={() => setStarted(false)}
          />,
          document.body,
        )}
    </>
  );
}

function WebLabIntro({ payload, context, stepsPassed, done, onStart }: { payload: WebPayload; context: LabContext; stepsPassed: string[]; done: boolean; onStart: () => void }) {
  const graded = payload.steps.filter((s) => s.checks.length > 0);
  const passed = graded.filter((s) => stepsPassed.includes(s.id)).length;
  const label = done ? "Review lab" : passed > 0 ? "Resume lab" : "Start lab";

  return (
    <div className="space-y-6">
      <div className="section-dark overflow-hidden rounded-3xl border-4 border-ink shadow-brut">
        <div className="flex flex-col gap-6 p-7 md:flex-row md:items-center">
          <div className="grid size-16 shrink-0 place-items-center rounded-2xl border-4 border-paper bg-brand text-on-brand">
            <AppWindow className="size-8" />
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap gap-2">
              <Chip tone="brand">Web lab</Chip>
              <Chip tone="sunk" className="!border-paper">{passed}/{graded.length} steps</Chip>
              {context.estimatedMinutes ? <Chip tone="sunk" className="!border-paper">~{context.estimatedMinutes} min</Chip> : null}
              {done && <Chip tone="mint">Completed</Chip>}
            </div>
            <p className="text-paper/80">Write HTML, CSS and JavaScript in separate files, like a real project, and watch the page render live as you type.</p>
          </div>
          <button type="button" className="btn btn-primary btn-lg !border-paper" onClick={onStart}>
            <Rocket className="size-5" /> {label}
          </button>
        </div>
      </div>

      {payload.lab.description && <Markdown>{payload.lab.description}</Markdown>}

      <div className="card-brut p-6">
        <p className="eyebrow mb-4">Steps</p>
        <ol className="space-y-2">
          {payload.steps.map((s, i) => {
            const ok = stepsPassed.includes(s.id);
            return (
              <li key={s.id} className="flex items-center gap-3">
                {ok ? <CheckCircle2 className="size-5" aria-label="Passed" /> : <Circle className="size-5 text-ink/30" aria-hidden />}
                <span className="font-mono text-xs font-bold text-ink/50">{String(i + 1).padStart(2, "0")}</span>
                <span className={ok ? "font-semibold" : ""}>{s.title}</span>
              </li>
            );
          })}
        </ol>
        <p className="eyebrow mb-2 mt-6">Project files</p>
        <div className="flex flex-wrap gap-1.5">
          {payload.files.map((f) => (
            <span key={f.path} className="chip bg-paper-sunk font-mono text-[11px] normal-case">
              {f.path}
            </span>
          ))}
        </div>
      </div>
      <p className="text-xs text-ink/60">
        Web lab checks run in your browser, so they count toward progress as <strong>self-verified</strong>. Your files are saved automatically.
      </p>
    </div>
  );
}

// ═══ The IDE ════════════════════════════════════════════════════════════════
function WebLabIde({
  payload,
  context,
  nextHref,
  tutorItemId,
  onProgress,
  onExit,
}: {
  payload: WebPayload;
  context: LabContext;
  nextHref: string | null;
  tutorItemId?: string | null;
  onProgress: (stepsPassed: string[], done: boolean) => void;
  onExit: () => void;
}) {
  const router = useRouter();
  const [files, setFiles] = useState<LabFile[]>(payload.files);
  const [activePath, setActivePath] = useState(payload.entry);
  const [openTabs, setOpenTabs] = useState<string[]>([payload.entry]);
  const [history, setHistory] = useState<{ pages: string[]; index: number }>({ pages: [payload.entry], index: 0 });
  const previewPath = history.pages[history.index];
  const [preview, setPreview] = useState<{ token: string; html: string } | null>(null);
  const [previewTitle, setPreviewTitle] = useState("");
  const [previewMode, setPreviewMode] = useState<PreviewMode>("float");
  const [showPreview, setShowPreview] = useState(true);
  const [autoRun, setAutoRun] = useState(true);
  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>([]);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [consoleHeight, setConsoleHeight] = useState(220);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [interacting, setInteracting] = useState(false);
  const [testFrames, setTestFrames] = useState<{ token: string; html: string }[]>([]);
  const [busy, setBusy] = useState<"check" | "reset" | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "dirty" | "saving">("saved");
  const [stepIdx, setStepIdx] = useState(() => {
    const i = payload.steps.findIndex((s) => s.checks.length > 0 && !payload.stepsPassed.includes(s.id));
    return i < 0 ? 0 : i;
  });
  const [stepsPassed, setStepsPassed] = useState<string[]>(payload.stepsPassed);
  const [results, setResults] = useState<Record<string, Record<string, CheckResult>>>({});
  const [checksOpen, setChecksOpen] = useState(false);
  const [hints, setHints] = useState<Record<string, string[]>>(payload.hints);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [labDone, setLabDone] = useState(payload.status === "completed");
  const [fontFamily, setFontFamily] = useState("ui-monospace, monospace");
  const [tutorOpen, setTutorOpen] = useState(false);
  const [newFile, setNewFile] = useState<string | null>(null);
  const [newFileError, setNewFileError] = useState<string | null>(null);

  const dirtyRef = useRef(false);
  const filesRef = useRef(files);
  filesRef.current = files;
  const previewPathRef = useRef(previewPath);
  previewPathRef.current = previewPath;
  const previewTokenRef = useRef<string | null>(null);
  const pendingChecks = useRef(new Map<string, (r: Array<{ id: string; passed: boolean; message?: string }> | null) => void>());
  const lineId = useRef(0);
  const consoleEndRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);

  const step = payload.steps[stepIdx];
  const activeFile = files.find((f) => f.path === activePath) ?? files[0];
  const htmlPages = useMemo(() => files.filter((f) => extensionOf(f.path) === "html").map((f) => f.path), [files]);
  const errorCount = consoleLines.filter((l) => l.level === "error").length;
  const gradedCount = payload.steps.filter((s) => s.checks.length > 0).length;

  const pushConsole = useCallback((level: ConsoleLevel, text: string) => {
    setConsoleLines((cur) => [...cur.slice(-(MAX_CONSOLE - 1)), { id: ++lineId.current, level, text }]);
  }, []);

  /** Re-render the live preview from the current files. */
  const refresh = useCallback((page?: string) => {
    const token = randomToken();
    previewTokenRef.current = token;
    const doc = buildPreviewDocument(filesRef.current, page ?? previewPathRef.current, { token });
    setConsoleLines([]);
    setPreviewTitle("");
    setPreview({ token, html: doc.html });
  }, []);

  const goTo = useCallback(
    (page: string) => {
      setHistory((h) => ({ pages: [...h.pages.slice(0, h.index + 1), page], index: h.index + 1 }));
      previewPathRef.current = page;
      refresh(page);
    },
    [refresh],
  );

  const moveHistory = (delta: number) => {
    const index = history.index + delta;
    if (index < 0 || index >= history.pages.length) return;
    setHistory({ ...history, index });
    previewPathRef.current = history.pages[index];
    refresh(history.pages[index]);
  };

  // Mount: lock page scroll, restore local edits, first render.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const restored = withLocalDraft(payload);
    if (restored !== payload.files) {
      setFiles(restored);
      filesRef.current = restored;
      dirtyRef.current = true;
      setSaveState("dirty");
    }
    refresh(payload.entry);
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains-mono").trim();
    if (family) setFontFamily(`${family}, ui-monospace, monospace`);
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
      setConsoleHeight(160);
    }
    return () => {
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [payload, refresh]);

  // Live reload: re-render shortly after typing stops.
  const firstFiles = useRef(true);
  useEffect(() => {
    if (firstFiles.current) {
      firstFiles.current = false;
      return;
    }
    if (!autoRun) return;
    const t = setTimeout(() => refresh(), 500);
    return () => clearTimeout(t);
  }, [files, autoRun, refresh]);

  // Messages from the preview and from check runs. Tokens are unguessable per render.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const data = e.data as (HarnessMessage & { __dtaLab?: string }) | null;
      if (!data || typeof data !== "object" || typeof data.__dtaLab !== "string") return;
      if (data.type === "results") {
        pendingChecks.current.get(data.__dtaLab)?.(Array.isArray(data.results) ? data.results : null);
        return;
      }
      if (data.__dtaLab !== previewTokenRef.current) return;
      if (data.type === "console") pushConsole(data.level, String(data.text));
      else if (data.type === "console-clear") setConsoleLines([]);
      else if (data.type === "title") setPreviewTitle(String(data.title).slice(0, 120));
      else if (data.type === "navigate") {
        const target = resolvePath(previewPathRef.current, String(data.href));
        if (target && filesRef.current.some((f) => f.path === target && extensionOf(f.path) === "html")) goTo(target);
        else pushConsole("error", `Page not found: ${data.href}`);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [pushConsole, goTo]);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ block: "nearest" });
  }, [consoleLines]);

  // Success and info notices fade on their own.
  useEffect(() => {
    if (!notice || notice.tone === "danger" || notice.tone === "warning") return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const saveNow = useCallback(async () => {
    if (!dirtyRef.current) return;
    dirtyRef.current = false;
    setSaveState("saving");
    try {
      await api(`/api/labs/attempts/${payload.attemptId}/draft`, { method: "PUT", body: { files: editableFiles(filesRef.current) } });
      writeLocalDraft(payload.attemptId, filesRef.current, true);
      setSaveState(dirtyRef.current ? "dirty" : "saved");
    } catch (e) {
      dirtyRef.current = true;
      setSaveState("dirty");
      if (e instanceof ApiError && e.status === 413) setNotice({ tone: "warning", text: e.message });
    }
  }, [payload.attemptId]);

  // Server autosave every 5 s while dirty.
  useEffect(() => {
    const timer = setInterval(() => void saveNow(), 5000);
    return () => clearInterval(timer);
  }, [saveNow]);

  const updateFiles = (next: LabFile[]) => {
    setFiles(next);
    filesRef.current = next;
    writeLocalDraft(payload.attemptId, next, false);
    dirtyRef.current = true;
    setSaveState("dirty");
  };

  const openFile = (path: string) => {
    setActivePath(path);
    setOpenTabs((tabs) => (tabs.includes(path) ? tabs : [...tabs, path]));
  };

  const closeTab = (path: string) => {
    setOpenTabs((tabs) => {
      const next = tabs.filter((t) => t !== path);
      if (path === activePath) setActivePath(next[next.length - 1] ?? payload.entry);
      return next.length ? next : [payload.entry];
    });
  };

  const onChange = (value: string | undefined) => {
    if (!activeFile?.editable) return;
    updateFiles(filesRef.current.map((f) => (f.path === activeFile.path ? { ...f, content: value ?? "" } : f)));
  };

  function createFile() {
    const name = (newFile ?? "").trim().replace(/^\.?\//, "");
    if (!name) return setNewFile(null);
    if (!WEB_NEW_FILE_RE.test(name)) return setNewFileError("End the name in .html, .css or .js");
    if (filesRef.current.some((f) => f.path.toLowerCase() === name.toLowerCase())) return setNewFileError("That file already exists");
    updateFiles([...filesRef.current, { path: name, content: NEW_FILE_TEMPLATES[extensionOf(name)]?.(name) ?? "", editable: true, custom: true }]);
    openFile(name);
    setNewFile(null);
    setNewFileError(null);
  }

  function deleteFile(path: string) {
    if (!confirm(`Delete ${path}?`)) return;
    updateFiles(filesRef.current.filter((f) => f.path !== path));
    closeTab(path);
    if (previewPath === path) goTo(payload.entry);
  }

  const handleError = (e: unknown) => {
    if (e instanceof ApiError && e.status === 429) setNotice({ tone: "warning", text: e.message });
    else setNotice({ tone: "danger", text: (e as Error).message });
  };

  /** Load `page` in a hidden iframe with the checks injected and wait for its report. */
  const runInFrame = useCallback((page: string, checks: WebCheck[]) => {
    const token = randomToken();
    const doc = buildPreviewDocument(filesRef.current, page, { token, checks });
    return new Promise<Array<{ id: string; passed: boolean; message?: string }> | null>((resolve) => {
      const done = (r: Array<{ id: string; passed: boolean; message?: string }> | null) => {
        clearTimeout(timer);
        pendingChecks.current.delete(token);
        setTestFrames((cur) => cur.filter((f) => f.token !== token));
        resolve(r);
      };
      const timer = setTimeout(() => done(null), CHECK_TIMEOUT_MS);
      pendingChecks.current.set(token, done);
      setTestFrames((cur) => [...cur, { token, html: doc.html }]);
    });
  }, []);

  const doCheck = useCallback(async () => {
    if (busy || !step) return;
    if (!step.checks.length) {
      setNotice({ tone: "info", text: "This step has nothing to check. Read it, then move on." });
      return;
    }
    setBusy("check");
    setNotice(null);
    try {
      const current = filesRef.current;
      const out: Record<string, CheckResult> = {};
      for (const { check } of step.checks) if (isFileCheck(check)) out[check.id] = evaluateFileCheck(check, current);
      const groups = checksByPage(
        step.checks.map((c) => c.check),
        payload.entry,
      );
      await Promise.all(
        [...groups].map(async ([page, checks]) => {
          const res = await runInFrame(page, checks);
          for (const c of checks) {
            const r = res?.find((x) => x.id === c.id);
            out[c.id] = r
              ? { passed: Boolean(r.passed), message: r.message ? String(r.message).slice(0, 400) : undefined }
              : { passed: false, message: res ? "This check did not report back" : `${page} did not finish loading within ${CHECK_TIMEOUT_MS / 1000}s. Is there an endless loop?` };
          }
        }),
      );
      setResults((r) => ({ ...r, [step.id]: out }));

      const evaluation = await api<StepEvaluation>(`/api/labs/attempts/${payload.attemptId}/results`, {
        body: {
          results: step.checks.map(({ check }) => ({
            stepId: step.id,
            checkId: check.id,
            passed: out[check.id]?.passed ?? false,
            details: out[check.id]?.message ? { message: out[check.id].message } : undefined,
          })),
        },
      });
      void saveNow();
      setStepsPassed(evaluation.stepsPassed);
      onProgress(evaluation.stepsPassed, evaluation.labCompleted);
      const failing = step.checks.filter(({ check }) => !out[check.id]?.passed).length;
      if (evaluation.labCompleted) {
        setLabDone(true);
        setNotice({ tone: "success", text: "Lab complete! Every step passed." });
        if (evaluation.certificateCode) router.push(`/verify/${evaluation.certificateCode}?new=1`);
        router.refresh();
      } else if (!failing) {
        const nextIdx = payload.steps.findIndex((s, i) => i > stepIdx && s.checks.length > 0 && !evaluation.stepsPassed.includes(s.id));
        setNotice({ tone: "success", text: nextIdx >= 0 ? "Step passed. On to the next one." : "Step passed." });
        if (nextIdx >= 0) {
          setStepIdx(nextIdx);
          setChecksOpen(false);
        }
      } else {
        setNotice({ tone: "warning", text: `${failing} of ${step.checks.length} checks failing. Open "Checks" in the left panel to see why.` });
      }
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, step, stepIdx, payload.attemptId, payload.entry, runInFrame, saveNow]);

  // Ctrl/Cmd+Enter re-runs the preview, Ctrl/Cmd+Shift+Enter checks, Ctrl/Cmd+S saves.
  const checkRef = useRef(doCheck);
  checkRef.current = doCheck;
  const saveAndRun = useCallback(() => {
    void saveNow();
    refresh();
  }, [saveNow, refresh]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (e.shiftKey) void checkRef.current();
        else refresh();
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveAndRun();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [refresh, saveAndRun]);

  const onMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => refresh());
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => void checkRef.current());
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, saveAndRun);
  };

  async function revealHint() {
    if (!step) return;
    try {
      const res = await api<{ hints: string[] }>(`/api/labs/attempts/${payload.attemptId}/hint`, { body: { stepId: step.id } });
      setHints((h) => ({ ...h, [step.id]: res.hints }));
    } catch (e) {
      handleError(e);
    }
  }

  async function resetFiles() {
    if (!confirm("Reset every file to the starter code? Your changes and any files you added will be lost.")) return;
    setBusy("reset");
    try {
      const res = await api<{ files: LabFile[] }>(`/api/labs/attempts/${payload.attemptId}/reset`, { body: {} });
      setFiles(res.files);
      filesRef.current = res.files;
      writeLocalDraft(payload.attemptId, res.files, true);
      dirtyRef.current = false;
      setSaveState("saved");
      setActivePath(payload.entry);
      setOpenTabs([payload.entry]);
      setHistory({ pages: [payload.entry], index: 0 });
      previewPathRef.current = payload.entry;
      refresh(payload.entry);
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(null);
    }
  }

  async function exit() {
    await saveNow();
    onExit();
  }

  // Drag the console's top edge to resize it.
  const startConsoleResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const startY = e.clientY;
    const startH = consoleHeight;
    const max = (workspaceRef.current?.clientHeight ?? 600) - 120;
    setInteracting(true);
    const onMove = (ev: PointerEvent) => setConsoleHeight(Math.max(90, Math.min(max, startH - (ev.clientY - startY))));
    const onUp = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      setInteracting(false);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  };

  const stepResults = step ? results[step.id] : undefined;
  const hintsShown = step ? hints[step.id] ?? [] : [];
  const checksPassing = step && stepResults ? step.checks.filter(({ check }) => stepResults[check.id]?.passed).length : null;

  // What Glitch sees when the learner asks: this step, their files, the console and the last Check.
  const tutorContext = (): TutorContext => ({
    stepId: step?.id,
    files: editableFiles(filesRef.current).slice(0, 12),
    console: consoleLines.length ? consoleLines.slice(-60).map((l) => `[${l.level}] ${l.text}`).join("\n") : undefined,
    check:
      step && stepResults
        ? step.checks.map(({ check, label }) => `${stepResults[check.id]?.passed ? "PASS" : "FAIL"}: ${label}${stepResults[check.id]?.message ? ` — ${stepResults[check.id].message}` : ""}`).join("\n")
        : undefined,
  });

  const docked = showPreview && previewMode === "dock";

  return (
    <div className="fixed inset-0 z-[45] flex h-dvh w-screen flex-col overflow-hidden bg-[#12152B] text-paper" role="dialog" aria-modal="true" aria-label={`${payload.lab.title}, web lab`}>
      {/* ── Top bar ── */}
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-white/10 px-2 sm:px-3">
        <IconButton label="Exit lab" onClick={exit}>
          <ArrowLeft className="size-4" />
        </IconButton>
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
          <Link href={context.courseHref} className="hidden truncate text-sky hover:underline md:inline">{context.courseTitle}</Link>
          <span className="hidden text-paper/30 md:inline">/</span>
          <button type="button" onClick={exit} className="hidden max-w-[16rem] truncate text-sky hover:underline sm:inline">{context.itemTitle}</button>
          <span className="hidden text-paper/30 sm:inline">/</span>
          <span className="truncate font-semibold">{payload.lab.title}</span>
        </nav>
        <span className="ml-2 hidden shrink-0 font-mono text-[10px] uppercase tracking-wider text-paper/45 lg:inline">
          Ctrl+S to save · {saveState === "saving" ? "saving…" : saveState === "dirty" ? "unsaved" : "saved"}
        </span>
        {gradedCount > 0 && (
          <span className={cn("ml-1 hidden shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase sm:inline", labDone ? "bg-mint text-ink" : "bg-white/10 text-paper/80")}>
            {stepsPassed.length}/{gradedCount} steps
          </span>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => refresh()}
            title="Run (Ctrl/Cmd+Enter)"
            className="flex items-center gap-1.5 rounded-md bg-[#1E4D35] px-2.5 py-1.5 font-mono text-xs font-bold uppercase text-mint hover:bg-[#256043]"
          >
            <Play className="size-3.5 fill-current" /> Run
          </button>
          <button
            type="button"
            onClick={doCheck}
            disabled={!!busy}
            title="Check this step (Ctrl/Cmd+Shift+Enter)"
            className="flex items-center gap-1.5 rounded-md bg-brand px-2.5 py-1.5 font-mono text-xs font-bold uppercase text-on-brand hover:bg-brand-hover disabled:opacity-60"
          >
            {busy === "check" ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />} Check
          </button>
          {tutorItemId && (
            <button
              type="button"
              onClick={() => setTutorOpen((o) => !o)}
              aria-pressed={tutorOpen}
              title="Ask Glitch, the AI tutor"
              className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-xs font-bold uppercase text-sky hover:bg-white/10 sm:flex"
            >
              <Bot className="size-3.5" /> Ask Glitch
            </button>
          )}
          {labDone && nextHref && (
            <button type="button" onClick={() => router.push(nextHref)} className="hidden items-center gap-1.5 rounded-md bg-mint px-2.5 py-1.5 font-mono text-xs font-bold uppercase text-ink sm:flex">
              Next <ArrowRight className="size-3.5" />
            </button>
          )}
          <span className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />
          <IconButton label="Reset files to the starter code" onClick={resetFiles} disabled={!!busy}>
            {busy === "reset" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
          </IconButton>
          <IconButton label={sidebarOpen ? "Hide files and steps" : "Show files and steps"} onClick={() => setSidebarOpen((o) => !o)} active={sidebarOpen}>
            <PanelLeft className="size-4" />
          </IconButton>
          <IconButton label={consoleOpen ? "Hide console" : "Show console"} onClick={() => setConsoleOpen((o) => !o)} active={consoleOpen}>
            <PanelBottom className="size-4" />
          </IconButton>
          <IconButton label={showPreview ? "Hide preview" : "Show preview"} onClick={() => setShowPreview((o) => !o)} active={showPreview}>
            <AppWindow className="size-4" />
          </IconButton>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ── Sidebar: files + steps ── */}
        {sidebarOpen && (
          <aside className="absolute bottom-0 left-0 top-12 z-30 flex w-[min(300px,85vw)] shrink-0 flex-col border-r border-white/10 bg-[#12152B] md:static md:z-auto">
            <div className="flex max-h-[40%] shrink-0 flex-col border-b border-white/10">
              <div className="flex items-center justify-between px-4 pb-1 pt-3">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-paper/70">Files</span>
                {payload.allowNewFiles && (
                  <IconButton
                    label="New file"
                    small
                    onClick={() => {
                      setNewFile("");
                      setNewFileError(null);
                    }}
                  >
                    <FilePlus2 className="size-4" />
                  </IconButton>
                )}
              </div>
              <ul className="min-h-0 overflow-y-auto px-2 pb-3">
                {files.map((f) => (
                  <li key={f.path} className="group relative">
                    <button
                      type="button"
                      onClick={() => openFile(f.path)}
                      className={cn("flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm", f.path === activePath ? "bg-white/10 text-paper" : "text-paper/75 hover:bg-white/5 hover:text-paper")}
                      title={f.editable ? f.path : `${f.path} (read-only)`}
                    >
                      <FileGlyph path={f.path} />
                      <span className="min-w-0 flex-1 truncate">{f.path}</span>
                      {!f.editable && <Lock className="size-3 shrink-0 text-paper/40" />}
                    </button>
                    {f.custom && (
                      <button
                        type="button"
                        onClick={() => deleteFile(f.path)}
                        className="absolute right-1.5 top-1/2 hidden -translate-y-1/2 rounded p-1 text-paper/60 hover:bg-coral hover:text-white group-hover:block focus:block"
                        title={`Delete ${f.path}`}
                        aria-label={`Delete ${f.path}`}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </li>
                ))}
                {newFile !== null && (
                  <li className="px-1 pt-1">
                    <input
                      autoFocus
                      value={newFile}
                      onChange={(e) => {
                        setNewFile(e.target.value);
                        setNewFileError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") createFile();
                        if (e.key === "Escape") setNewFile(null);
                      }}
                      onBlur={() => (newFile.trim() ? createFile() : setNewFile(null))}
                      placeholder="about.html"
                      aria-label="New file name"
                      className="w-full rounded-md border border-sky bg-[#1B1F3B] px-2.5 py-1.5 font-mono text-sm text-paper outline-none"
                    />
                    {newFileError && <p className="mt-1 px-1 text-[11px] text-coral">{newFileError}</p>}
                  </li>
                )}
              </ul>
            </div>

            {/* Steps */}
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center gap-1 overflow-x-auto px-3 pb-2 pt-3">
                <span className="mr-1 font-mono text-[11px] font-bold uppercase tracking-wider text-paper/70">Steps</span>
                {payload.steps.map((s, i) => {
                  const ok = stepsPassed.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setStepIdx(i);
                        setChecksOpen(false);
                      }}
                      title={s.title}
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-md font-mono text-xs font-bold",
                        i === stepIdx ? "bg-sky text-ink" : ok ? "bg-mint/20 text-mint hover:bg-mint/30" : "bg-white/5 text-paper/70 hover:bg-white/10",
                      )}
                    >
                      {ok && i !== stepIdx ? <CheckCircle2 className="size-3.5" /> : i + 1}
                    </button>
                  );
                })}
              </div>
              {step && (
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                  <h2 className="flex items-start gap-2 font-display text-lg font-bold leading-snug">
                    {stepsPassed.includes(step.id) && <CheckCircle2 className="mt-1 size-4 shrink-0 text-mint" />}
                    {step.title}
                  </h2>
                  <Markdown compact className="prose-ide">{step.instructions}</Markdown>

                  {step.checks.length > 0 && (
                    <div className="overflow-hidden rounded-lg border border-white/10">
                      <button
                        type="button"
                        onClick={() => setChecksOpen((o) => !o)}
                        aria-expanded={checksOpen}
                        className="flex w-full items-center gap-2 bg-white/5 px-3 py-2 text-left text-sm font-semibold hover:bg-white/10"
                      >
                        {checksOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                        <span className="flex-1">Checks</span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold",
                            checksPassing === null ? "bg-white/10 text-paper/70" : checksPassing === step.checks.length ? "bg-mint text-ink" : "bg-coral text-white",
                          )}
                        >
                          {checksPassing === null ? step.checks.length : `${checksPassing}/${step.checks.length}`}
                        </span>
                      </button>
                      {checksOpen && (
                        <ul className="divide-y divide-white/5">
                          {step.checks.map(({ check, label }) => {
                            const r = stepResults?.[check.id];
                            return (
                              <li key={check.id} className="px-3 py-2 text-sm">
                                <div className="flex items-start gap-2">
                                  {r ? r.passed ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-mint" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-coral" /> : <Circle className="mt-0.5 size-4 shrink-0 text-paper/30" />}
                                  <span className="min-w-0 text-paper/90">{label}</span>
                                </div>
                                {r && !r.passed && <p className="mt-1 pl-6 text-xs text-coral/90">{check.fail ?? r.message}</p>}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  )}

                  {step.hintCount > 0 && (
                    <div className="space-y-2">
                      {hintsShown.map((h, i) => (
                        <div key={i} className="rounded-lg border border-yellow/30 bg-yellow/10 p-3">
                          <p className="mb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-yellow">Hint {i + 1}</p>
                          <Markdown compact className="prose-ide">{h}</Markdown>
                        </div>
                      ))}
                      {hintsShown.length < step.hintCount && (
                        <button type="button" onClick={revealHint} className="flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-semibold text-yellow hover:bg-white/5">
                          <Lightbulb className="size-4" /> {hintsShown.length ? "Another hint" : "Show a hint"} ({hintsShown.length}/{step.hintCount})
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex justify-between pt-1">
                    <button type="button" className="flex items-center gap-1 rounded-md px-2 py-1 text-sm text-paper/70 hover:bg-white/5 disabled:opacity-30" disabled={stepIdx === 0} onClick={() => setStepIdx((i) => i - 1)}>
                      <ChevronLeft className="size-4" /> Previous
                    </button>
                    <button
                      type="button"
                      className="flex items-center gap-1 rounded-md px-2 py-1 text-sm text-paper/70 hover:bg-white/5 disabled:opacity-30"
                      disabled={stepIdx >= payload.steps.length - 1}
                      onClick={() => setStepIdx((i) => i + 1)}
                    >
                      Next step <ChevronRight className="size-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* ── Workspace: editor + console, with the floating preview on top ── */}
        <div ref={workspaceRef} className="relative flex min-w-0 flex-1 flex-col bg-[#1B1F3B]">
          <div className="flex min-h-0 flex-1 flex-col" style={docked ? { marginRight: "45%" } : undefined}>
            {/* Tabs */}
            <div className="flex h-10 shrink-0 items-end gap-0.5 overflow-x-auto border-b border-white/10 bg-[#161A33] px-2">
              {openTabs.map((p) => {
                const f = files.find((x) => x.path === p);
                if (!f) return null;
                return (
                  <div
                    key={p}
                    className={cn("group flex shrink-0 items-center gap-2 rounded-t-md px-3 py-2 text-sm", p === activePath ? "bg-[#1B1F3B] text-paper" : "text-paper/55 hover:text-paper")}
                  >
                    <button type="button" onClick={() => setActivePath(p)} className="flex items-center gap-2">
                      <FileGlyph path={p} />
                      {p}
                      {!f.editable && <Lock className="size-3 text-paper/40" />}
                    </button>
                    {openTabs.length > 1 && (
                      <button type="button" onClick={() => closeTab(p)} className="rounded p-0.5 text-paper/40 opacity-0 hover:bg-white/10 hover:text-paper group-hover:opacity-100" aria-label={`Close ${p}`}>
                        <X className="size-3" />
                      </button>
                    )}
                  </div>
                );
              })}
              {payload.allowNewFiles && (
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(true);
                    setNewFile("");
                    setNewFileError(null);
                  }}
                  className="mb-1.5 ml-1 grid size-7 shrink-0 place-items-center rounded-md text-sky hover:bg-white/10"
                  title="New file"
                  aria-label="New file"
                >
                  <FilePlus2 className="size-4" />
                </button>
              )}
            </div>

            {/* Editor */}
            <div className="min-h-0 flex-1">
              {activeFile && (
                <Editor
                  path={activeFile.path}
                  language={monacoLanguageFor(activeFile.path)}
                  value={activeFile.content}
                  theme="dta-ink"
                  beforeMount={defineTheme}
                  onMount={onMount}
                  onChange={onChange}
                  loading={<div className="grid h-full place-items-center text-paper/60"><Loader2 className="size-6 animate-spin" /></div>}
                  options={{
                    readOnly: !activeFile.editable,
                    fontFamily,
                    fontSize: 15,
                    lineHeight: 26,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 2,
                    wordWrap: "on",
                    padding: { top: 14 },
                    renderLineHighlight: "line",
                    linkedEditing: true,
                  }}
                />
              )}
            </div>

            {/* Console */}
            {consoleOpen ? (
              <div className="relative flex shrink-0 flex-col border-t border-white/10 bg-[#161A33]" style={{ height: consoleHeight }}>
                <div onPointerDown={startConsoleResize} className="absolute inset-x-0 -top-1 z-10 h-2 cursor-row-resize hover:bg-sky/40" aria-hidden />
                <div className="flex h-9 shrink-0 items-center gap-2 px-3">
                  <TerminalIcon className="size-3.5 text-paper/60" />
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-paper/80">Console</span>
                  {errorCount > 0 && <span className="rounded-full bg-coral px-2 py-0.5 font-mono text-[10px] font-bold text-white">{errorCount} error{errorCount === 1 ? "" : "s"}</span>}
                  <label className="ml-auto flex cursor-pointer items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-paper/60" title="Re-run the page as you type">
                    <input type="checkbox" checked={autoRun} onChange={(e) => setAutoRun(e.target.checked)} className="accent-[#4EA8FF]" /> Live reload
                  </label>
                  <IconButton label="Clear console" small onClick={() => setConsoleLines([])}>
                    <Trash2 className="size-3.5" />
                  </IconButton>
                  <IconButton label="Close console" small onClick={() => setConsoleOpen(false)}>
                    <X className="size-3.5" />
                  </IconButton>
                </div>
                <div className="min-h-0 flex-1 overflow-auto pb-2 font-mono text-[13px]" role="log" aria-live="polite">
                  {consoleLines.length === 0 ? (
                    <p className="px-4 py-1 text-paper/35">console.log() output and errors from your page appear here.</p>
                  ) : (
                    consoleLines.map((l) => (
                      <div
                        key={l.id}
                        className={cn(
                          "flex gap-2 whitespace-pre-wrap break-words border-b border-white/5 px-4 py-1",
                          l.level === "error" && "bg-coral/10 text-[#FF8FA3]",
                          l.level === "warn" && "bg-yellow/10 text-yellow",
                          (l.level === "info" || l.level === "debug") && "text-paper/60",
                          l.level === "log" && "text-paper/90",
                        )}
                      >
                        <span className="select-none text-paper/35">{l.level === "error" ? "✕" : l.level === "warn" ? "!" : "›"}</span>
                        <span className="min-w-0 flex-1">{l.text}</span>
                      </div>
                    ))
                  )}
                  <div ref={consoleEndRef} />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConsoleOpen(true)}
                className="flex h-8 shrink-0 items-center gap-2 border-t border-white/10 bg-[#161A33] px-3 font-mono text-[11px] font-bold uppercase tracking-wider text-paper/70 hover:text-paper"
              >
                <ChevronUp className="size-3.5" /> Console
                {errorCount > 0 && <span className="rounded-full bg-coral px-2 py-0.5 text-[10px] text-white">{errorCount}</span>}
              </button>
            )}
          </div>

          {showPreview && (
            <PreviewWindow
              containerRef={workspaceRef}
              mode={previewMode}
              setMode={setPreviewMode}
              interacting={interacting}
              setInteracting={setInteracting}
              preview={preview}
              page={previewPath}
              pages={htmlPages}
              title={previewTitle}
              canBack={history.index > 0}
              canForward={history.index < history.pages.length - 1}
              onBack={() => moveHistory(-1)}
              onForward={() => moveHistory(1)}
              onReload={() => refresh()}
              onPage={goTo}
              onClose={() => setShowPreview(false)}
            />
          )}

          {notice && (
            <div
              role={notice.tone === "danger" ? "alert" : "status"}
              className={cn(
                "absolute left-1/2 top-3 z-40 flex max-w-[min(560px,90%)] -translate-x-1/2 items-start gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold shadow-lg",
                notice.tone === "success" && "bg-mint text-ink",
                notice.tone === "info" && "bg-sky text-ink",
                notice.tone === "warning" && "bg-yellow text-ink",
                notice.tone === "danger" && "bg-coral text-white",
              )}
            >
              <span className="flex-1">{notice.text}</span>
              <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="rounded p-0.5 hover:bg-black/10">
                <X className="size-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Check runs: fresh copies of the page, off screen, with the step's checks injected. */}
      <div aria-hidden className="pointer-events-none fixed -left-[10000px] top-0 h-[768px] w-[1024px] overflow-hidden">
        {testFrames.map((f) => (
          <iframe key={f.token} title="Check run" tabIndex={-1} sandbox={SANDBOX} srcDoc={f.html} className="h-[768px] w-[1024px] border-0" />
        ))}
      </div>

      {tutorItemId && <TutorChat itemId={tutorItemId} kind="lab" trigger="none" dark open={tutorOpen} onOpenChange={setTutorOpen} getContext={tutorContext} />}
    </div>
  );
}

// ═══ Floating browser window ════════════════════════════════════════════════
type Rect = { right: number; top: number; w: number; h: number };
const MIN_W = 260;
const MIN_H = 200;

function clampMove(r: Rect, cw: number, ch: number): Rect {
  const w = Math.max(MIN_W, Math.min(r.w, cw - 8));
  const h = Math.max(MIN_H, Math.min(r.h, ch - 8));
  return { w, h, right: Math.max(0, Math.min(r.right, cw - w)), top: Math.max(0, Math.min(r.top, ch - h)) };
}

function PreviewWindow({
  containerRef,
  mode,
  setMode,
  interacting,
  setInteracting,
  preview,
  page,
  pages,
  title,
  canBack,
  canForward,
  onBack,
  onForward,
  onReload,
  onPage,
  onClose,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  mode: PreviewMode;
  setMode: (m: PreviewMode) => void;
  interacting: boolean;
  setInteracting: (v: boolean) => void;
  preview: { token: string; html: string } | null;
  page: string;
  pages: string[];
  title: string;
  canBack: boolean;
  canForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onPage: (p: string) => void;
  onClose: () => void;
}) {
  const [rect, setRect] = useState<Rect | null>(null);
  const [sizeBadge, setSizeBadge] = useState(false);
  const rectRef = useRef(rect);
  rectRef.current = rect;

  // Default placement: top-right of the workspace (or where the learner left it last time).
  useEffect(() => {
    const c = containerRef.current;
    if (!c) return;
    const fit = () => {
      const { width, height } = c.getBoundingClientRect();
      setRect((cur) => {
        if (cur) return clampMove(cur, width, height);
        let saved: Rect | null = null;
        try {
          saved = JSON.parse(localStorage.getItem(RECT_KEY) ?? "null");
        } catch {
          saved = null;
        }
        const initial = saved && typeof saved.w === "number" ? saved : { right: 20, top: 16, w: Math.min(420, width * 0.42), h: Math.min(480, height * 0.68) };
        return clampMove(initial, width, height);
      });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    return () => ro.disconnect();
  }, [containerRef]);

  const startPointer = (e: React.PointerEvent<HTMLElement>, kind: "move" | "resize-left" | "resize-right") => {
    if (mode !== "float" || !rectRef.current || !containerRef.current) return;
    if (kind === "move" && (e.target as HTMLElement).closest("button, select, input")) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const start = { x: e.clientX, y: e.clientY, r: rectRef.current };
    const { width, height } = containerRef.current.getBoundingClientRect();
    setInteracting(true);
    if (kind !== "move") setSizeBadge(true);
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      const s = start.r;
      if (kind === "move") {
        setRect(clampMove({ ...s, right: s.right - dx, top: s.top + dy }, width, height));
        return;
      }
      const h = Math.max(MIN_H, Math.min(s.h + dy, height - s.top));
      if (kind === "resize-left") {
        setRect({ ...s, h, w: Math.max(MIN_W, Math.min(s.w - dx, width - s.right)) });
      } else {
        const w = Math.max(MIN_W, Math.min(s.w + dx, s.w + s.right));
        setRect({ ...s, h, w, right: s.right - (w - s.w) });
      }
    };
    const onUp = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      setInteracting(false);
      setSizeBadge(false);
      try {
        localStorage.setItem(RECT_KEY, JSON.stringify(rectRef.current));
      } catch {
        /* a remembered position is only a convenience */
      }
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  };

  const style: React.CSSProperties =
    mode === "max"
      ? { inset: 8 }
      : mode === "dock"
        ? { top: 0, right: 0, bottom: 0, width: "45%" }
        : rect
          ? { top: rect.top, right: rect.right, width: rect.w, height: rect.h }
          : { visibility: "hidden" };

  return (
    <div
      className={cn(
        "absolute z-20 flex flex-col overflow-hidden bg-white text-ink",
        mode === "dock" ? "border-l border-white/10" : "rounded-lg shadow-[0_18px_50px_rgba(0,0,0,0.55)] ring-1 ring-black/20",
      )}
      style={style}
    >
      {/* Browser chrome (drag handle in floating mode) */}
      <div
        onPointerDown={(e) => startPointer(e, "move")}
        onDoubleClick={(e) => {
          if (!(e.target as HTMLElement).closest("button, select, input")) setMode(mode === "max" ? "float" : "max");
        }}
        className={cn("flex h-10 shrink-0 select-none items-center gap-1 border-b border-ink/10 bg-[#ECEEF3] px-2", mode === "float" && "cursor-grab active:cursor-grabbing")}
      >
        <ChromeButton label="Back" onClick={onBack} disabled={!canBack}>
          <ArrowLeft className="size-3.5" />
        </ChromeButton>
        <ChromeButton label="Forward" onClick={onForward} disabled={!canForward}>
          <ArrowRight className="size-3.5" />
        </ChromeButton>
        <ChromeButton label="Reload" onClick={onReload}>
          <RefreshCw className="size-3.5" />
        </ChromeButton>
        <div className="mx-1 flex min-w-0 flex-1 items-center rounded-md border border-ink/15 bg-white px-2 py-1">
          {pages.length > 1 ? (
            <select value={page} onChange={(e) => onPage(e.target.value)} className="min-w-0 flex-1 cursor-pointer bg-transparent text-xs text-ink/80 outline-none" aria-label="Page to preview">
              {pages.map((p) => (
                <option key={p} value={p}>/{p}</option>
              ))}
            </select>
          ) : (
            <span className="min-w-0 flex-1 truncate text-xs text-ink/80" title={title || undefined}>/{page}</span>
          )}
        </div>
        <ChromeButton label={mode === "dock" ? "Float the preview" : "Dock the preview to the right"} onClick={() => setMode(mode === "dock" ? "float" : "dock")} active={mode === "dock"}>
          {mode === "dock" ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
        </ChromeButton>
        <ChromeButton label={mode === "max" ? "Restore" : "Maximize"} onClick={() => setMode(mode === "max" ? "float" : "max")}>
          {mode === "max" ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
        </ChromeButton>
        <ChromeButton label="Close preview" onClick={onClose}>
          <X className="size-3.5" />
        </ChromeButton>
      </div>

      <div className="relative min-h-0 flex-1 bg-white">
        {preview ? (
          <iframe
            key={preview.token}
            title="Live preview"
            sandbox={SANDBOX}
            srcDoc={preview.html}
            className="block size-full border-0 bg-white"
            style={interacting ? { pointerEvents: "none" } : undefined}
          />
        ) : (
          <div className="grid h-full place-items-center text-ink/40"><Loader2 className="size-6 animate-spin" /></div>
        )}
        {sizeBadge && rect && (
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded bg-ink/80 px-2 py-0.5 font-mono text-[11px] text-paper">
            {Math.round(rect.w)} × {Math.round(rect.h - 40)}
          </span>
        )}
      </div>

      {mode === "float" && (
        <>
          <div onPointerDown={(e) => startPointer(e, "resize-left")} className="absolute bottom-0 left-0 z-10 size-4 cursor-nesw-resize" aria-hidden />
          <div onPointerDown={(e) => startPointer(e, "resize-right")} className="absolute bottom-0 right-0 z-10 size-4 cursor-nwse-resize" aria-hidden>
            <svg viewBox="0 0 10 10" className="absolute bottom-0.5 right-0.5 size-2.5 text-ink/35" aria-hidden>
              <path d="M9 1 1 9M9 5 5 9" stroke="currentColor" strokeWidth="1.5" fill="none" />
            </svg>
          </div>
        </>
      )}
    </div>
  );
}

// ═══ Small pieces ═══════════════════════════════════════════════════════════
function IconButton({ label, onClick, children, disabled, active, small }: { label: string; onClick: () => void; children: ReactNode; disabled?: boolean; active?: boolean; small?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "grid shrink-0 place-items-center rounded-md text-paper/70 hover:bg-white/10 hover:text-paper disabled:opacity-40",
        small ? "size-6" : "size-8",
        active && "text-sky",
      )}
    >
      {children}
    </button>
  );
}

function ChromeButton({ label, onClick, children, disabled, active }: { label: string; onClick: () => void; children: ReactNode; disabled?: boolean; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn("grid size-7 shrink-0 place-items-center rounded-md text-ink/60 hover:bg-black/5 hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent", active && "text-sky")}
    >
      {children}
    </button>
  );
}

const GLYPHS: Record<string, { text: string; className: string }> = {
  html: { text: "<>", className: "text-brand" },
  css: { text: "#", className: "text-sky" },
  js: { text: "JS", className: "text-yellow" },
  json: { text: "{}", className: "text-mint" },
  md: { text: "M↓", className: "text-paper/60" },
  svg: { text: "◇", className: "text-mint" },
};

function FileGlyph({ path }: { path: string }) {
  const g = GLYPHS[extensionOf(path)] ?? { text: "≡", className: "text-paper/50" };
  return <span className={cn("w-5 shrink-0 text-center font-mono text-[11px] font-bold", g.className)}>{g.text}</span>;
}
