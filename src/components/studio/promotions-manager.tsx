"use client";

import { useMemo, useState } from "react";
import { GraduationCap, Pause, Pencil, Play, Plus, Save, Trash2, X } from "lucide-react";
import { Alert, Chip, EmptyState, Field, Input, Textarea, type ChipTone } from "@/components/ui";
import { useAction } from "./use-action";
import { deletePromotion, savePromotion, setPromotionActive } from "@/app/(app)/studio/actions";
import { parseDomainList, periodLabel, periodOf, promotionStatus, type AccessPeriod, type PromotionStatus } from "@/lib/promotions";
import { AccessPeriodPicker } from "./access-period-picker";
import { formatDate, pluralize } from "@/lib/utils";
import type { Promotion } from "@/lib/types";

export type PromotionRow = Promotion & { course_ids: string[]; matching_learners: number };
type CourseOption = { id: string; title: string; status: string; is_free: boolean };

const STATUS: Record<PromotionStatus, { label: string; tone: ChipTone }> = {
  live: { label: "Live", tone: "mint" },
  scheduled: { label: "Scheduled", tone: "sky" },
  paused: { label: "Paused", tone: "yellow" },
  ended: { label: "Ended", tone: "sunk" },
};

const when = (iso: string) => formatDate(iso, { dateStyle: "medium", timeStyle: "short" });

/** ISO → value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PromotionsManager({ promotions, courses }: { promotions: PromotionRow[]; courses: CourseOption[] }) {
  const [editing, setEditing] = useState<PromotionRow | "new" | null>(promotions.length ? null : "new");
  const titleBy = useMemo(() => new Map(courses.map((c) => [c.id, c.title])), [courses]);

  return (
    <div className="space-y-6">
      {editing ? (
        <PromotionForm key={editing === "new" ? "new" : editing.id} promotion={editing === "new" ? null : editing} courses={courses} onDone={() => setEditing(null)} />
      ) : (
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing("new")}>
          <Plus className="size-4" /> New promotion
        </button>
      )}

      {promotions.length === 0 ? (
        <EmptyState icon={<GraduationCap className="size-8" />} title="No promotions yet" description="Create one to give students from partner colleges free access for a limited time." />
      ) : (
        <ul className="space-y-4">
          {promotions.map((p) => (
            <PromotionCard key={p.id} promotion={p} titleBy={titleBy} onEdit={() => setEditing(p)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function PromotionCard({ promotion: p, titleBy, onEdit }: { promotion: PromotionRow; titleBy: Map<string, string>; onEdit: () => void }) {
  const { run, pending, error } = useAction();
  const status = promotionStatus(p);
  const period = periodOf(p);
  return (
    <li className="card-brut space-y-3 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-display text-lg font-bold">{p.name}</span>
        <Chip tone={STATUS[status].tone}>{STATUS[status].label}</Chip>
        <span className="font-mono text-xs text-ink/60">
          {when(p.starts_at)} → {when(p.ends_at)}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          {status !== "ended" && (
            <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(() => setPromotionActive(p.id, !p.active))}>
              {p.active ? <><Pause className="size-4" /> Pause</> : <><Play className="size-4" /> Resume</>}
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-sm" disabled={pending} onClick={onEdit}>
            <Pencil className="size-4" /> Edit
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={pending}
            aria-label={`Delete ${p.name}`}
            onClick={() =>
              confirm(
                period
                  ? `Delete “${p.name}”? No one can claim from it any more; courses already claimed stay free until their period ends.`
                  : `Delete “${p.name}”? Learners lose the free access it gives right away.`,
              ) && run(() => deletePromotion(p.id))
            }
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        {p.email_domains.map((d) => (
          <Chip key={d} tone="brand">@{d}</Chip>
        ))}
      </div>
      <p className="text-sm text-ink/75">
        <strong>{pluralize(p.course_ids.length, "course")}:</strong> {p.course_ids.map((id) => titleBy.get(id) ?? "deleted course").join(", ")}
      </p>
      <p className="text-sm">
        {period ? (
          <>Each student gets <strong>{periodLabel(period)}</strong> free from when they claim a course; they can claim until {when(p.ends_at)}.</>
        ) : (
          <>Free until <strong>{when(p.ends_at)}</strong>, no claim needed.</>
        )}
      </p>
      <p className="text-xs text-ink/60">{pluralize(p.matching_learners, "existing account")} with a matching email (only verified emails get access).</p>
    </li>
  );
}

function PromotionForm({ promotion, courses, onDone }: { promotion: PromotionRow | null; courses: CourseOption[]; onDone: () => void }) {
  const { run, pending, error } = useAction();
  const [name, setName] = useState(promotion?.name ?? "");
  const [domains, setDomains] = useState(promotion ? promotion.email_domains.map((d) => `@${d}`).join("\n") : "");
  const [selected, setSelected] = useState<Set<string>>(new Set(promotion?.course_ids ?? []));
  const [startsAt, setStartsAt] = useState(toLocalInput(promotion?.starts_at ?? new Date().toISOString()));
  const [endsAt, setEndsAt] = useState(promotion ? toLocalInput(promotion.ends_at) : toLocalInput(new Date(Date.now() + 30 * 86_400_000).toISOString()));
  const [active, setActive] = useState(promotion?.active ?? true);
  const [accessPeriod, setAccessPeriod] = useState<AccessPeriod | null>(promotion ? periodOf(promotion) : null);
  const parsed = parseDomainList(domains);
  const paidCourses = courses.filter((c) => !c.is_free);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <form
      className="card-brut space-y-5 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            savePromotion({
              id: promotion?.id ?? null,
              name,
              domains,
              courseIds: [...selected],
              startsAt: new Date(startsAt).toISOString(),
              endsAt: new Date(endsAt).toISOString(),
              active,
              accessPeriod,
            }),
          { onSuccess: onDone },
        );
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-lg font-bold">{promotion ? `Edit “${promotion.name}”` : "New promotion"}</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDone} aria-label="Close"><X className="size-4" /></button>
      </div>

      <Field label="Name" htmlFor="promo-name" hint="Shown to learners on the course page, e.g. “IIT Bombay — Winter 2026”.">
        <Input id="promo-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
      </Field>

      <Field
        label="College email domains"
        htmlFor="promo-domains"
        hint={<>One per line (or comma-separated). <code>@iitb.ac.in</code> also covers subdomains such as <code>@cse.iitb.ac.in</code>.</>}
      >
        <Textarea id="promo-domains" rows={4} value={domains} onChange={(e) => setDomains(e.target.value)} placeholder={"@iitb.ac.in\n@bits-pilani.ac.in"} className="font-mono" required />
      </Field>
      {parsed.invalid.length > 0 && <Alert tone="warning">Not an email domain: {parsed.invalid.join(", ")}</Alert>}

      <AccessPeriodPicker
        idPrefix="promo"
        value={accessPeriod}
        onChange={setAccessPeriod}
        fixedLabel="Every matching student gets access between the two dates below, without claiming."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={accessPeriod ? "Students can claim from" : "Free from"} htmlFor="promo-start" hint="Your local time.">
          <Input id="promo-start" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
        </Field>
        <Field
          label={accessPeriod ? "Students can claim until" : "Free until"}
          htmlFor="promo-end"
          hint={accessPeriod ? "Courses claimed before this stay free for their full period." : "Access ends automatically at this time."}
        >
          <Input id="promo-end" type="datetime-local" value={endsAt} min={startsAt} onChange={(e) => setEndsAt(e.target.value)} required />
        </Field>
      </div>

      <fieldset className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <legend className="label-brut">Courses ({selected.size} selected)</legend>
          <div className="flex gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set(paidCourses.map((c) => c.id)))}>Select all paid</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set())}>Clear</button>
          </div>
        </div>
        {paidCourses.length === 0 ? (
          <p className="text-sm text-ink/60">Every course is already free.</p>
        ) : (
          <div className="grid max-h-72 gap-1 overflow-y-auto rounded-2xl border-[3px] border-ink bg-white p-2 sm:grid-cols-2">
            {paidCourses.map((c) => (
              <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-paper-sunk">
                <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} className="size-4 accent-[#1B1F3B]" />
                <span className="truncate font-semibold">{c.title}</span>
                {c.status !== "published" && <Chip tone="coral" className="ml-auto">{c.status}</Chip>}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <label className="flex items-center gap-2 font-semibold">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-4 accent-[#1B1F3B]" />
        Active (untick to pause without deleting)
      </label>

      {error && <Alert tone="danger">{error}</Alert>}
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending || selected.size === 0 || parsed.domains.length === 0}>
        <Save className="size-4" /> {promotion ? "Save changes" : "Create promotion"}
      </button>
    </form>
  );
}
