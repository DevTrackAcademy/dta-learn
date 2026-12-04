"use client";

import { useMemo, useState } from "react";
import { Check, GraduationCap, Undo2, X } from "lucide-react";
import { Alert, Chip, EmptyState, Field, Input, Textarea } from "@/components/ui";
import { useAction } from "./use-action";
import { approveStudentRequest, rejectStudentRequest, revokeStudentRequest } from "@/app/(app)/studio/actions";
import { emailDomain, periodLabel, periodOf, type AccessPeriod } from "@/lib/promotions";
import { AccessPeriodPicker } from "./access-period-picker";
import { formatDate, pluralize } from "@/lib/utils";
import type { StudentVerificationRequest } from "@/lib/types";

type CourseOption = { id: string; title: string; status: string; is_free: boolean };
type Defaults = { courseIds: string[]; days: number; period: AccessPeriod | null };

const when = (iso: string) => formatDate(iso, { dateStyle: "medium", timeStyle: "short" });

function localInputDaysFromNow(days: number): string {
  const d = new Date(Date.now() + days * 86_400_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:59`;
}

export function StudentRequestsList({ requests, courses, defaults }: { requests: StudentVerificationRequest[]; courses: CourseOption[]; defaults: Defaults }) {
  const titleBy = useMemo(() => new Map(courses.map((c) => [c.id, c.title])), [courses]);
  if (requests.length === 0) {
    return <EmptyState icon={<GraduationCap className="size-8" />} title="Nothing here" description="Students apply at /student after signing in with their college email." />;
  }
  return (
    <ul className="space-y-5">
      {requests.map((r) => (
        <RequestCard key={r.id} request={r} courses={courses} defaults={defaults} titleBy={titleBy} />
      ))}
    </ul>
  );
}

function RequestCard({ request: r, courses, defaults, titleBy }: { request: StudentVerificationRequest; courses: CourseOption[]; defaults: Defaults; titleBy: Map<string, string> }) {
  const { run, pending, error } = useAction();
  const [mode, setMode] = useState<"approve" | "reject" | null>(null);
  const period = periodOf(r);
  // Period mode: "ended" once the claim deadline passes (claimed courses run out on their own).
  const until = period ? r.claim_deadline : r.access_ends_at;
  const expired = r.status === "approved" && until && new Date(until).getTime() <= Date.now();

  return (
    <li className="card-brut space-y-4 p-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 space-y-1">
          <p className="font-display text-lg font-bold">{r.full_name}</p>
          <p className="font-mono text-sm">
            {r.college_email} <Chip tone="brand" className="ml-1">@{emailDomain(r.college_email)}</Chip>
          </p>
        </div>
        <span className="ml-auto font-mono text-xs text-ink/60">applied {when(r.created_at)}</span>
      </div>

      <dl className="grid gap-x-6 gap-y-2 rounded-2xl border-[3px] border-ink bg-paper-sunk/60 p-4 text-sm sm:grid-cols-2">
        <Detail label="College">{r.college_name}</Detail>
        <Detail label="College ID">{r.college_id}</Detail>
        <Detail label="Phone"><a href={`tel:${r.phone}`} className="underline">{r.phone}</a></Detail>
        <Detail label="Address" wide>{r.college_address}</Detail>
      </dl>

      {r.status !== "pending" && (
        <div className="space-y-1 text-sm">
          {r.status === "approved" && (
            <p>
              <Chip tone={expired ? "sunk" : "mint"}>{expired ? "Ended" : "Active"}</Chip>{" "}
              {period ? (
                <>
                  {pluralize(r.granted_course_ids.length, "course")}, each free for <strong>{periodLabel(period)}</strong> from when they claim it (claim by{" "}
                  <strong>{until ? when(until) : "—"}</strong>):{" "}
                </>
              ) : (
                <>
                  {pluralize(r.granted_course_ids.length, "course")} free until <strong>{until ? when(until) : "—"}</strong>:{" "}
                </>
              )}
              {r.granted_course_ids.map((id) => titleBy.get(id) ?? "deleted course").join(", ")}
            </p>
          )}
          {r.review_note && <p className="text-ink/70">Note: {r.review_note}</p>}
          {r.reviewed_at && <p className="text-xs text-ink/50">Reviewed {when(r.reviewed_at)}</p>}
        </div>
      )}

      {error && <Alert tone="danger">{error}</Alert>}

      {r.status === "pending" && mode === null && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setMode("approve")}><Check className="size-4" /> Approve…</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMode("reject")}><X className="size-4" /> Reject…</button>
        </div>
      )}
      {r.status === "pending" && mode === "approve" && (
        <ApproveForm
          courses={courses}
          defaults={defaults}
          pending={pending}
          onCancel={() => setMode(null)}
          onSubmit={(courseIds, endsAt, accessPeriod, note) => run(() => approveStudentRequest({ requestId: r.id, courseIds, endsAt, accessPeriod, note }))}
        />
      )}
      {r.status === "pending" && mode === "reject" && (
        <RejectForm pending={pending} onCancel={() => setMode(null)} onSubmit={(note) => run(() => rejectStudentRequest(r.id, note))} />
      )}
      {r.status === "approved" && (period || !expired) && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={pending}
          onClick={() => confirm(`Revoke ${r.full_name}'s free access now?`) && run(() => revokeStudentRequest(r.id))}
        >
          <Undo2 className="size-4" /> Revoke access
        </button>
      )}
    </li>
  );
}

function Detail({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink/60">{label}</dt>
      <dd className="whitespace-pre-line break-words font-semibold">{children}</dd>
    </div>
  );
}

function ApproveForm({
  courses,
  defaults,
  pending,
  onCancel,
  onSubmit,
}: {
  courses: CourseOption[];
  defaults: Defaults;
  pending: boolean;
  onCancel: () => void;
  onSubmit: (courseIds: string[], endsAtIso: string, accessPeriod: AccessPeriod | null, note: string) => void;
}) {
  const paid = courses.filter((c) => !c.is_free);
  const [selected, setSelected] = useState<Set<string>>(new Set(defaults.courseIds.filter((id) => paid.some((c) => c.id === id))));
  const [endsAt, setEndsAt] = useState(localInputDaysFromNow(defaults.days));
  const [note, setNote] = useState("");
  const [accessPeriod, setAccessPeriod] = useState<AccessPeriod | null>(defaults.period);

  return (
    <form
      className="space-y-4 rounded-2xl border-[3px] border-ink bg-mint/20 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit([...selected], new Date(endsAt).toISOString(), accessPeriod, note);
      }}
    >
      <fieldset className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <legend className="label-brut">Free courses ({selected.size} selected)</legend>
          <div className="flex gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set(paid.map((c) => c.id)))}>All paid</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set())}>Clear</button>
          </div>
        </div>
        <div className="grid max-h-60 gap-1 overflow-y-auto rounded-xl border-[3px] border-ink bg-white p-2 sm:grid-cols-2">
          {paid.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-paper-sunk">
              <input
                type="checkbox"
                checked={selected.has(c.id)}
                onChange={() =>
                  setSelected((prev) => {
                    const next = new Set(prev);
                    if (next.has(c.id)) next.delete(c.id);
                    else next.add(c.id);
                    return next;
                  })
                }
                className="size-4 accent-[#1B1F3B]"
              />
              <span className="truncate font-semibold">{c.title}</span>
              {c.status !== "published" && <Chip tone="coral" className="ml-auto">{c.status}</Chip>}
            </label>
          ))}
        </div>
      </fieldset>
      <AccessPeriodPicker idPrefix="sv" value={accessPeriod} onChange={setAccessPeriod} fixedLabel="The courses unlock now and stay free until the date below." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={accessPeriod ? "Can claim until" : "Free until"}
          htmlFor="sv-ends"
          hint={accessPeriod ? "Your local time. Courses claimed before this stay free for their full period." : "Your local time. Access ends on its own."}
        >
          <Input id="sv-ends" type="datetime-local" required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </Field>
        <Field label="Note (optional)" htmlFor="sv-note" hint="Shown to admins only.">
          <Input id="sv-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary btn-sm" disabled={pending || selected.size === 0}><Check className="size-4" /> Approve and grant</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function RejectForm({ pending, onCancel, onSubmit }: { pending: boolean; onCancel: () => void; onSubmit: (note: string) => void }) {
  const [note, setNote] = useState("");
  return (
    <form
      className="space-y-3 rounded-2xl border-[3px] border-ink bg-coral/15 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(note);
      }}
    >
      <Field label="Reason (shown to the student)" htmlFor="sv-reason">
        <Textarea id="sv-reason" rows={2} required maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. The college ID number doesn't match the college's format." />
      </Field>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-danger btn-sm" disabled={pending || !note.trim()}><X className="size-4" /> Reject</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
