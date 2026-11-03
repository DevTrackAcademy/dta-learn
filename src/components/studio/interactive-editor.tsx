"use client";

import Editor from "@monaco-editor/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, FilePlus2, FolderUp, History, Loader2, Plus, Rocket, Save, Trash2, Upload, X } from "lucide-react";
import { Alert, Chip, Field, Input, Select, Textarea } from "@/components/ui";
import { InteractiveBlock } from "@/components/interactives/interactive-block";
import { CODE_EXTENSIONS, aspectSchema, buildCodeDocument, bundleContentType, filePathSchema, packagesSchema, TAILWIND_BROWSER_URL } from "@/lib/interactives/document";
import { monacoLanguageFor, type WebFile } from "@/lib/labs/web-preview";
import type { Interactive, InteractiveVersion } from "@/lib/types";
import { cn, relativeTime } from "@/lib/utils";
import { useAction } from "./use-action";
import {
  deleteInteractive,
  presignInteractiveBundle,
  saveInteractiveBundle,
  saveInteractiveCode,
  setInteractiveVersion,
  updateInteractiveMeta,
} from "@/app/(app)/studio/actions";

type UsedBy = { itemId: string; title: string; courseSlug: string };

const NO_PROPS: Record<string, unknown> = {};

export function InteractiveEditor({ interactive, versions, usedBy }: { interactive: Interactive; versions: InteractiveVersion[]; usedBy: UsedBy[] }) {
  const current = versions.find((v) => v.id === interactive.current_version_id) ?? null;
  // Remount the editors when a new version becomes current, so their state reloads from it.
  const editorKey = current?.id ?? "none";
  return (
    <div className="space-y-6">
      <MetaCard interactive={interactive} />
      {interactive.kind === "code" ? (
        <CodeEditor key={editorKey} interactive={interactive} current={current} versions={versions} usedBy={usedBy} />
      ) : (
        <BundleEditor key={editorKey} interactive={interactive} current={current} versions={versions} usedBy={usedBy} />
      )}
    </div>
  );
}

function MetaCard({ interactive }: { interactive: Interactive }) {
  const { run, pending, error } = useAction();
  const [title, setTitle] = useState(interactive.title);
  const [description, setDescription] = useState(interactive.description ?? "");
  const dirty = title !== interactive.title || description !== (interactive.description ?? "");
  return (
    <div className="card-brut grid gap-3 p-5 md:grid-cols-[1fr_2fr_auto] md:items-end">
      <Field label="Title" htmlFor="ia-title">
        <Input id="ia-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Description (shown to authors in the article editor)" htmlFor="ia-desc">
        <Input id="ia-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does it teach? Which props does it take?" />
      </Field>
      <button type="button" className="btn btn-secondary btn-sm" disabled={!dirty || pending} onClick={() => run(() => updateInteractiveMeta(interactive.id, { title, description }))}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save
      </button>
      {error && <Alert tone="danger" className="md:col-span-3">{error}</Alert>}
    </div>
  );
}

// ─── Settings shared by both kinds ───────────────────────────────────────────
function useSettings(current: InteractiveVersion | null) {
  const [propsText, setPropsText] = useState(() => JSON.stringify(current?.default_props ?? {}, null, 2));
  const [aspect, setAspect] = useState(current?.default_aspect ?? "");
  const parsedProps = useMemo((): { ok: true; value: Record<string, unknown> } | { ok: false; error: string } => {
    try {
      const v = JSON.parse(propsText || "{}");
      if (!v || typeof v !== "object" || Array.isArray(v)) return { ok: false, error: "Default props must be a JSON object { … }" };
      return { ok: true, value: v };
    } catch {
      return { ok: false, error: "Default props: invalid JSON" };
    }
  }, [propsText]);
  const aspectError = aspect.trim() && !aspectSchema.safeParse(aspect.trim()).success ? 'Aspect ratio must look like "16/9"' : null;
  const errors = [parsedProps.ok ? null : parsedProps.error, aspectError].filter((e): e is string => Boolean(e));
  const value = { default_props: parsedProps.ok ? parsedProps.value : {}, default_aspect: aspect.trim() || null };
  const dirty = JSON.stringify(value) !== JSON.stringify({ default_props: current?.default_props ?? {}, default_aspect: current?.default_aspect ?? null });
  const load = (v: InteractiveVersion) => {
    setPropsText(JSON.stringify(v.default_props ?? {}, null, 2));
    setAspect(v.default_aspect ?? "");
  };
  return { propsText, setPropsText, aspect, setAspect, errors, value, dirty, load };
}

function SettingsFields({ s }: { s: ReturnType<typeof useSettings> }) {
  return (
    <>
      <Field label="Default props (JSON)" htmlFor="ia-props" hint="Read in the animation as DTA.props. Each article block can override them.">
        <Textarea
          id="ia-props"
          rows={Math.min(12, Math.max(3, s.propsText.split("\n").length + 1))}
          value={s.propsText}
          onChange={(e) => s.setPropsText(e.target.value)}
          spellCheck={false}
          className="font-mono text-[13px]"
        />
      </Field>
      <Field label="Suggested aspect ratio" htmlFor="ia-aspect" hint="Prefilled when an author adds this animation to an article. Empty = size to content.">
        <Input id="ia-aspect" value={s.aspect} onChange={(e) => s.setAspect(e.target.value)} placeholder="16/9" className="font-mono" />
      </Field>
    </>
  );
}

// ─── Sidebar: versions, usage, delete ────────────────────────────────────────
function Sidebar({
  interactive,
  versions,
  usedBy,
  onLoad,
  children,
}: {
  interactive: Interactive;
  versions: InteractiveVersion[];
  usedBy: UsedBy[];
  onLoad: (v: InteractiveVersion) => void;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { run, pending, error } = useAction();
  return (
    <aside className="space-y-5">
      {children}

      <div className="card-brut space-y-3 p-5">
        <p className="eyebrow flex items-center gap-1.5"><History className="size-3.5" /> Versions</p>
        <p className="text-xs text-ink/60">Every save is a new version. Articles always show the current one.</p>
        {versions.length ? (
          <ul className="max-h-64 space-y-1.5 overflow-y-auto">
            {versions.map((v) => (
              <li key={v.id} className={cn("flex items-center gap-2 rounded-xl border-[3px] px-2.5 py-1.5 text-sm", v.id === interactive.current_version_id ? "border-ink bg-mint/40" : "border-transparent")}>
                <span className="font-mono font-bold">v{v.version}</span>
                <span className="text-xs text-ink/60">{relativeTime(v.created_at)}</span>
                <span className="ml-auto flex gap-2">
                  <a className="text-xs font-semibold underline" href={`/embed/interactives/${interactive.id}/v${v.version}/${v.entry}`} target="_blank" rel="noreferrer">Open</a>
                  <button type="button" className="text-xs font-semibold underline" onClick={() => onLoad(v)}>Load</button>
                  {v.id !== interactive.current_version_id && (
                    <button type="button" className="text-xs font-semibold underline" disabled={pending} onClick={() => run(() => setInteractiveVersion(interactive.id, v.id))}>
                      Make current
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Nothing published yet.</p>
        )}
      </div>

      <div className="card-brut space-y-2 p-5">
        <p className="eyebrow">Used in</p>
        {usedBy.length ? (
          usedBy.map((u) => (
            <a key={u.itemId} href={`/learn/${u.courseSlug}/${u.itemId}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-semibold underline">
              {u.title} <ExternalLink className="size-3" />
            </a>
          ))
        ) : (
          <p className="text-sm text-ink/60">No articles yet. Add an <b>Interactive animation</b> block to an article and pick “{interactive.title}”.</p>
        )}
      </div>

      {error && <Alert tone="danger">{error}</Alert>}
      <button
        type="button"
        className="btn btn-danger btn-sm w-full"
        disabled={pending || usedBy.length > 0}
        title={usedBy.length ? "Remove it from every article first" : undefined}
        onClick={() => {
          if (confirm(`Delete “${interactive.title}”, all its versions${interactive.kind === "bundle" ? " and uploaded files" : ""}? This can't be undone.`)) {
            run(() => deleteInteractive(interactive.id), { onSuccess: () => router.push("/studio/interactives"), refresh: false });
          }
        }}
      >
        <Trash2 className="size-4" /> Delete animation
      </button>
    </aside>
  );
}

// ─── Code animations: write HTML/CSS/JS in Studio ────────────────────────────
type PackageRow = { name: string; version: string };

function CodeEditor({ interactive, current, versions, usedBy }: { interactive: Interactive; current: InteractiveVersion | null; versions: InteractiveVersion[]; usedBy: UsedBy[] }) {
  const { run, pending, error } = useAction();
  const [files, setFiles] = useState<WebFile[]>(current?.files ?? []);
  const [entry, setEntry] = useState(current?.entry ?? "index.html");
  const [active, setActive] = useState(current?.entry ?? files[0]?.path ?? "");
  const [packages, setPackages] = useState<PackageRow[]>(() => Object.entries(current?.packages ?? {}).map(([name, version]) => ({ name, version })));
  const [tailwind, setTailwind] = useState(current?.tailwind ?? false);
  const settings = useSettings(current);
  const [saved, setSaved] = useState<number | null>(null);
  const fontFamily = useMonoFont();

  const packageMap = Object.fromEntries(packages.filter((p) => p.name.trim()).map((p) => [p.name.trim(), p.version.trim()]));
  const pkgCheck = packagesSchema.safeParse(packageMap);
  const errors = [...settings.errors, ...(pkgCheck.success ? [] : pkgCheck.error.issues.map((i) => `Packages: ${i.path.join(" ")} ${i.message}`))];
  if (!files.some((f) => f.path === entry)) errors.push(`The entry page ${entry} is not one of the files`);

  const snapshot = JSON.stringify({ files, entry, packages: packageMap, tailwind });
  const dirty = snapshot !== JSON.stringify({ files: current?.files ?? [], entry: current?.entry ?? "index.html", packages: current?.packages ?? {}, tailwind: current?.tailwind ?? false }) || settings.dirty;

  // Live preview: rebuild the document a moment after typing stops.
  const [token] = useState(() => `studio-${Math.random().toString(36).slice(2)}`);
  const [doc, setDoc] = useState<string | undefined>(undefined);
  const [logs, setLogs] = useState<{ level: string; text: string }[]>([]);
  useEffect(() => {
    const t = setTimeout(() => {
      setLogs([]);
      setDoc(buildCodeDocument({ files, entry, packages: pkgCheck.success ? packageMap : {}, tailwind, default_props: settings.value.default_props }, token));
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- snapshot covers files/entry/packages/tailwind
  }, [snapshot, settings.propsText, token]);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { __dtaLab?: string; type?: string; level?: string; text?: string } | null;
      if (!d || d.__dtaLab !== token) return;
      if (d.type === "console-clear") setLogs([]);
      if (d.type === "console") setLogs((l) => [...l.slice(-49), { level: d.level ?? "log", text: d.text ?? "" }]);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [token]);

  const activeFile = files.find((f) => f.path === active);

  const addFile = () => {
    const name = prompt(`New file name (${CODE_EXTENSIONS.map((e) => `.${e}`).join(", ")})`, "helpers.js")?.trim();
    if (!name) return;
    const check = filePathSchema.safeParse(name);
    if (!check.success) return alert(`${name}: ${check.error.issues[0]?.message}`);
    if (!CODE_EXTENSIONS.some((ext) => name.toLowerCase().endsWith(`.${ext}`))) return alert(`Only ${CODE_EXTENSIONS.join(", ")} files. For images, fonts or a build output, create an uploaded animation instead.`);
    if (files.some((f) => f.path === name)) return alert(`${name} already exists`);
    setFiles((fs) => [...fs, { path: name, content: "" }]);
    setActive(name);
  };

  const loadVersion = (v: InteractiveVersion) => {
    setFiles(v.files ?? []);
    setEntry(v.entry);
    setActive(v.entry);
    setPackages(Object.entries(v.packages ?? {}).map(([name, version]) => ({ name, version })));
    setTailwind(v.tailwind);
    settings.load(v);
  };

  const save = () =>
    run(() => saveInteractiveCode(interactive.id, { files, entry, packages: packageMap, tailwind, ...settings.value }), {
      onSuccess: (d) => setSaved(d?.version ?? null),
    });

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-4 border-ink bg-white px-4 py-2.5 shadow-brut-sm">
          <Chip tone="mint">Written in Studio</Chip>
          {dirty && <span className="chip bg-yellow text-[10px]">unsaved</span>}
          {saved && !dirty && <span className="text-sm font-semibold">Published v{saved} ✓</span>}
          <button type="button" className="btn btn-primary btn-sm ml-auto" onClick={save} disabled={pending || !dirty || errors.length > 0}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />} Publish new version
          </button>
        </div>
        {(error || errors.length > 0) && (
          <Alert tone="danger" title={error ?? "Fix these before publishing"}>
            {errors.length > 0 && (
              <ul className="list-disc pl-5">
                {errors.map((e) => (
                  <li key={e} className="text-xs">{e}</li>
                ))}
              </ul>
            )}
          </Alert>
        )}

        <div className="overflow-hidden rounded-3xl border-4 border-ink shadow-brut-sm">
          <div className="flex items-center gap-1 overflow-x-auto border-b-4 border-ink bg-paper-sunk px-2 py-1.5">
            {files.map((f) => (
              <span key={f.path} className={cn("flex items-center rounded-lg border-[3px] font-mono text-xs font-bold", f.path === active ? "border-ink bg-white" : "border-transparent")}>
                <button type="button" className="px-2 py-1" onClick={() => setActive(f.path)}>
                  {f.path}
                  {f.path === entry && <span className="ml-1 text-ink/40">(entry)</span>}
                </button>
                {f.path !== entry && (
                  <button
                    type="button"
                    aria-label={`Delete ${f.path}`}
                    className="pr-1.5 text-ink/40 hover:text-ink"
                    onClick={() => {
                      if (!confirm(`Delete ${f.path}?`)) return;
                      setFiles((fs) => fs.filter((x) => x.path !== f.path));
                      if (active === f.path) setActive(entry);
                    }}
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </span>
            ))}
            <button type="button" className="btn btn-ghost btn-sm ml-1 shrink-0" onClick={addFile}>
              <FilePlus2 className="size-4" /> File
            </button>
          </div>
          <div className="h-[55vh]">
            {activeFile ? (
              <Editor
                path={activeFile.path}
                language={monacoLanguageFor(activeFile.path)}
                value={activeFile.content}
                onChange={(v) => setFiles((fs) => fs.map((f) => (f.path === activeFile.path ? { ...f, content: v ?? "" } : f)))}
                theme="vs-dark"
                options={{ fontFamily, fontSize: 13, minimap: { enabled: false }, tabSize: 2, scrollBeyondLastLine: false, automaticLayout: true, wordWrap: "on" }}
              />
            ) : (
              <p className="p-6 text-sm">Pick a file.</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <p className="eyebrow">Live preview</p>
          <div className="@container">
            <InteractiveBlock interactive_id={interactive.id} srcDoc={doc ?? ""} props={NO_PROPS} width="prose" aspect={settings.value.default_aspect ?? undefined} />
          </div>
          <div className="max-h-40 overflow-y-auto rounded-2xl border-4 border-ink bg-ink p-3 font-mono text-xs text-white">
            {logs.length ? (
              logs.map((l, i) => (
                <p key={i} className={cn(l.level === "error" ? "text-coral" : l.level === "warn" ? "text-yellow" : "text-white/80")}>{l.text}</p>
              ))
            ) : (
              <p className="text-white/40">Console output and errors from the preview show here.</p>
            )}
          </div>
        </div>
      </div>

      <Sidebar interactive={interactive} versions={versions} usedBy={usedBy} onLoad={loadVersion}>
        <div className="card-brut space-y-4 p-5">
          <p className="eyebrow">Settings</p>
          <Field label="Entry page" htmlFor="ia-entry">
            <Select id="ia-entry" value={entry} onChange={(e) => setEntry(e.target.value)}>
              {files.filter((f) => /\.html?$/i.test(f.path)).map((f) => (
                <option key={f.path} value={f.path}>{f.path}</option>
              ))}
            </Select>
          </Field>
          <div className="space-y-2">
            <p className="label-brut">npm packages</p>
            {packages.map((p, i) => (
              <div key={i} className="flex gap-2">
                <Input aria-label="Package name" value={p.name} placeholder="motion" className="input-sm font-mono" onChange={(e) => setPackages((ps) => ps.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                <Input aria-label="Version" value={p.version} placeholder="13.4.6" className="input-sm w-28 font-mono" onChange={(e) => setPackages((ps) => ps.map((x, j) => (j === i ? { ...x, version: e.target.value } : x)))} />
                <button type="button" aria-label="Remove package" className="btn btn-ghost btn-sm" onClick={() => setPackages((ps) => ps.filter((_, j) => j !== i))}>
                  <X className="size-4" />
                </button>
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPackages((ps) => [...ps, { name: "", version: "" }])}>
              <Plus className="size-4" /> Add package
            </button>
            <p className="text-xs text-ink/60">
              Loaded from esm.sh, so <code>import {"{ animate }"} from &quot;motion&quot;</code> works in a <code>type=&quot;module&quot;</code> script. Pin exact versions.
            </p>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={tailwind} onChange={(e) => setTailwind(e.target.checked)} />
            <span>
              <b>Tailwind CSS</b>: use utility classes and <code>@theme</code> in <code>&lt;style type=&quot;text/tailwindcss&quot;&gt;</code>.{" "}
              <span className="text-ink/60">Loads {TAILWIND_BROWSER_URL.split("/npm/")[1]}.</span>
            </span>
          </label>
          <SettingsFields s={settings} />
        </div>
      </Sidebar>
    </div>
  );
}

// ─── Bundle animations: upload a built folder ────────────────────────────────
type Picked = { file: File; path: string };

const JUNK = /(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|\.git(\/|$)|node_modules\/)/i;

/** Relative paths for the picked files, without the shared top folder of a folder upload. */
function pickFiles(list: FileList): { picked: Picked[]; skipped: string[] } {
  const all = Array.from(list).map((file) => ({ file, path: (file.webkitRelativePath || file.name).replace(/\\/g, "/") }));
  const tops = new Set(all.map((p) => (p.path.includes("/") ? p.path.split("/")[0] : "")));
  const strip = tops.size === 1 && !tops.has("") ? `${[...tops][0]}/` : "";
  const picked: Picked[] = [];
  const skipped: string[] = [];
  for (const p of all) {
    const path = strip ? p.path.slice(strip.length) : p.path;
    if (JUNK.test(path)) continue;
    if (!bundleContentType(path) || !filePathSchema.safeParse(path).success) skipped.push(path);
    else picked.push({ file: p.file, path });
  }
  return { picked, skipped };
}

function BundleEditor({ interactive, current, versions, usedBy }: { interactive: Interactive; current: InteractiveVersion | null; versions: InteractiveVersion[]; usedBy: UsedBy[] }) {
  const { run, pending, error, setError } = useAction();
  const settings = useSettings(current);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [entry, setEntry] = useState(current?.entry ?? "index.html");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [saved, setSaved] = useState<number | null>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const filesInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    folderInput.current?.setAttribute("webkitdirectory", "");
  }, []);

  const pagePaths = (picked.length ? picked.map((p) => p.path) : (current?.manifest ?? []).map((f) => f.path)).filter((p) => /\.html?$/i.test(p));
  const totalBytes = picked.reduce((n, p) => n + p.file.size, 0);
  const errors = [...settings.errors];
  if (picked.length && !pagePaths.includes(entry)) errors.push("The upload needs an .html entry page");
  const canSave = picked.length > 0 || (Boolean(current) && (settings.dirty || entry !== current?.entry));

  const onPick = (list: FileList | null) => {
    if (!list?.length) return;
    const { picked: p, skipped: s } = pickFiles(list);
    setPicked(p);
    setSkipped(s);
    const pages = p.map((x) => x.path).filter((x) => /\.html?$/i.test(x));
    setEntry(pages.includes("index.html") ? "index.html" : pages[0] ?? "index.html");
  };

  const publish = () =>
    run(
      async () => {
        if (!picked.length) return saveInteractiveBundle(interactive.id, { entry, ...settings.value });
        const files = picked.map((p) => ({ path: p.path, size: p.file.size }));
        const presign = await presignInteractiveBundle(interactive.id, files);
        if (!presign.ok || !presign.data) return presign.ok ? { ok: false as const, error: "Could not start the upload" } : presign;
        const { uploadId, uploads } = presign.data;
        const byPath = new Map(picked.map((p) => [p.path, p.file]));
        setProgress({ done: 0, total: uploads.length });
        let next = 0;
        const worker = async () => {
          while (next < uploads.length) {
            const u = uploads[next++];
            let res: Response;
            try {
              res = await fetch(u.url, { method: "PUT", body: byPath.get(u.path), headers: { "Content-Type": u.contentType } });
            } catch {
              throw new Error("Upload blocked before reaching storage. Check the bucket's CORS settings for this site's origin.");
            }
            if (!res.ok) throw new Error(`Uploading ${u.path} failed (${res.status})`);
            setProgress((p) => (p ? { ...p, done: p.done + 1 } : p));
          }
        };
        try {
          await Promise.all(Array.from({ length: Math.min(6, uploads.length) }, worker));
        } finally {
          setProgress(null);
        }
        return saveInteractiveBundle(interactive.id, { entry, ...settings.value, upload: { id: uploadId, files } });
      },
      {
        onSuccess: (d) => {
          setSaved(d?.version ?? null);
          setPicked([]);
          setSkipped([]);
        },
      },
    );

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-4 border-ink bg-white px-4 py-2.5 shadow-brut-sm">
          <Chip tone="sky">Uploaded bundle</Chip>
          {current && <span className="text-sm">v{current.version} · {current.manifest?.length ?? 0} files</span>}
          {saved && !picked.length && <span className="text-sm font-semibold">Published v{saved} ✓</span>}
          <button type="button" className="btn btn-primary btn-sm ml-auto" onClick={publish} disabled={pending || !canSave || errors.length > 0}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : picked.length ? <Upload className="size-4" /> : <Rocket className="size-4" />}
            {progress ? `Uploading ${progress.done}/${progress.total}…` : picked.length ? "Upload & publish" : "Publish settings"}
          </button>
        </div>
        {(error || errors.length > 0) && (
          <Alert tone="danger" title={error ?? "Fix these before publishing"}>
            {errors.length > 0 && (
              <ul className="list-disc pl-5">
                {errors.map((e) => (
                  <li key={e} className="text-xs">{e}</li>
                ))}
              </ul>
            )}
          </Alert>
        )}

        <div className="card-brut space-y-4 p-5">
          <p className="eyebrow">Upload a build</p>
          <p className="text-sm">
            Build the animation anywhere (Vite, Svelte, p5.js, Three.js, plain HTML…) and upload the output folder. It must contain an <code>.html</code> entry page.
            For Vite, set <code>base: &quot;./&quot;</code> so asset paths are relative. Read <code>DTA.props</code> or call <code>DTA.onProps(fn)</code> for the block&apos;s props.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => folderInput.current?.click()} disabled={pending}>
              <FolderUp className="size-4" /> Choose folder
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => filesInput.current?.click()} disabled={pending}>
              <Upload className="size-4" /> Choose files
            </button>
            {picked.length > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setPicked([]); setSkipped([]); setError(null); }}>
                <X className="size-4" /> Clear
              </button>
            )}
            <input ref={folderInput} type="file" multiple hidden onChange={(e) => { onPick(e.target.files); e.target.value = ""; }} />
            <input ref={filesInput} type="file" multiple hidden onChange={(e) => { onPick(e.target.files); e.target.value = ""; }} />
          </div>
          {picked.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">
                {picked.length} file{picked.length === 1 ? "" : "s"} · {formatBytes(totalBytes)} ready to upload as a new version
              </p>
              <ul className="max-h-48 overflow-y-auto rounded-xl border-[3px] border-ink bg-paper p-2 font-mono text-xs">
                {picked.map((p) => (
                  <li key={p.path} className="flex justify-between gap-3">
                    <span className="truncate">{p.path}</span>
                    <span className="shrink-0 text-ink/50">{formatBytes(p.file.size)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {skipped.length > 0 && (
            <Alert tone="warning" title={`${skipped.length} file${skipped.length === 1 ? "" : "s"} skipped (unsupported type or name)`}>
              <p className="font-mono text-xs">{skipped.slice(0, 10).join(", ")}{skipped.length > 10 ? ", …" : ""}</p>
            </Alert>
          )}
          {!picked.length && current?.manifest && (
            <details>
              <summary className="cursor-pointer text-sm font-semibold">Current files ({current.manifest.length})</summary>
              <ul className="mt-2 max-h-48 overflow-y-auto font-mono text-xs">
                {current.manifest.map((f) => (
                  <li key={f.path}>{f.path} <span className="text-ink/50">{formatBytes(f.size)}</span></li>
                ))}
              </ul>
            </details>
          )}
        </div>

        <div className="space-y-2">
          <p className="eyebrow">Preview (current version)</p>
          {current ? (
            <div className="@container">
              <InteractiveBlock interactive_id={interactive.id} src={`/embed/interactives/${interactive.id}/v${current.version}/${current.entry}`} props={NO_PROPS} width="prose" aspect={current.default_aspect ?? undefined} />
            </div>
          ) : (
            <p className="text-sm text-ink/60">Upload a build to see it here.</p>
          )}
        </div>
      </div>

      <Sidebar interactive={interactive} versions={versions} usedBy={usedBy} onLoad={(v) => { settings.load(v); setEntry(v.entry); }}>
        <div className="card-brut space-y-4 p-5">
          <p className="eyebrow">Settings</p>
          <Field label="Entry page" htmlFor="ia-entry">
            <Select id="ia-entry" value={entry} onChange={(e) => setEntry(e.target.value)} disabled={!pagePaths.length}>
              {pagePaths.length ? pagePaths.map((p) => <option key={p} value={p}>{p}</option>) : <option value={entry}>{entry}</option>}
            </Select>
          </Field>
          <SettingsFields s={settings} />
        </div>
      </Sidebar>
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function useMonoFont() {
  const [fontFamily, setFontFamily] = useState("ui-monospace, monospace");
  useEffect(() => {
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains-mono").trim();
    if (family) setFontFamily(`${family}, ui-monospace, monospace`);
  }, []);
  return fontFamily;
}
