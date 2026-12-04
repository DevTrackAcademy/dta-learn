import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Clock, Gift, GraduationCap, Mail } from "lucide-react";
import { Alert, ButtonLink, Container, Eyebrow } from "@/components/ui";
import { StudentRequestForm } from "@/components/student/student-request-form";
import { getViewer, displayName } from "@/lib/auth";
import { isPersonalEmail } from "@/lib/student-verification";
import { periodLabel, periodOf } from "@/lib/promotions";
import { claimAction } from "@/app/(site)/courses/[slug]/actions";
import { createAdminClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import type { StudentVerificationRequest } from "@/lib/types";

export const metadata: Metadata = { title: "Student verification", description: "Verify your student status to get selected courses free." };

const HERE = "/student";

export default async function StudentPage() {
  const viewer = await getViewer();
  return (
    <div className="bg-grid border-b-4 border-ink">
      <Container className="flex min-h-[calc(100dvh-72px)] justify-center py-12">
        <div className="w-full max-w-xl space-y-6">
          <div className="space-y-3">
            <Eyebrow>Students</Eyebrow>
            <h1 className="text-h2 font-extrabold">Get selected courses free as a student</h1>
            <p className="text-ink/75">
              Verify your student status with your college email. Once we approve it, selected courses unlock for free for a limited time.
            </p>
          </div>
          <div className="card-brut p-6 sm:p-8">{await body(viewer)}</div>
        </div>
      </Container>
    </div>
  );
}

async function body(viewer: Awaited<ReturnType<typeof getViewer>>) {
  // 1. Applicants must be signed in with their college email.
  if (!viewer) {
    return (
      <div className="space-y-5">
        <Step icon={<Mail className="size-5" />} title="Sign in with your college email">
          We verify your email with a one-time link, so use the address your college gave you (e.g. you@college.edu). Don&apos;t use Google or GitHub unless that account uses your college email.
        </Step>
        <div className="grid gap-3 sm:grid-cols-2">
          <ButtonLink href={`/signup?next=${encodeURIComponent(HERE)}`} size="lg">Sign up with college email</ButtonLink>
          <ButtonLink href={`/login?next=${encodeURIComponent(HERE)}`} variant="secondary" size="lg">I have an account</ButtonLink>
        </div>
      </div>
    );
  }

  const email = viewer.user.email ?? "";
  if (!viewer.user.email_confirmed_at || isPersonalEmail(email)) {
    return (
      <div className="space-y-5">
        <Step icon={<Mail className="size-5" />} title="Switch to your college email">
          You&apos;re signed in as <strong>{email || "an account without an email"}</strong>
          {viewer.user.email_confirmed_at ? ", which is a personal address." : ", which isn't verified yet."} To apply, sign in with your college email instead.
        </Step>
        <form action="/auth/signout" method="post">
          <input type="hidden" name="next" value={`/signup?next=${encodeURIComponent(HERE)}`} />
          <button type="submit" className="btn btn-primary btn-lg w-full">Sign out and use my college email</button>
        </form>
        <p className="text-xs text-ink/60">Your current account and its progress stay as they are; the college account is a separate account.</p>
      </div>
    );
  }

  // 2. Show the latest request, or the form.
  const admin = createAdminClient();
  const { data: latest } = await admin
    .from("student_verification_requests")
    .select("*")
    .eq("user_id", viewer.user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<StudentVerificationRequest>();

  if (latest?.status === "pending") {
    return (
      <Step icon={<Clock className="size-5" />} title="Your request is under review" tone="bg-yellow">
        We received your details for <strong>{latest.college_name}</strong> on {formatDate(latest.created_at)}. We&apos;ll review it soon; come back here to see the result.
      </Step>
    );
  }

  const approved = latest?.status === "approved" ? latest : null;
  const period = approved ? periodOf(approved) : null;
  const now = Date.now();
  // Courses this approval already unlocked (fixed mode: all of them; period mode: the claimed ones).
  const { data: grants } = approved
    ? await admin.from("entitlements").select("course_id, ends_at").eq("student_request_id", approved.id).eq("status", "active")
    : { data: [] };
  const activeGrants = new Map(
    ((grants ?? []) as { course_id: string; ends_at: string | null }[])
      .filter((g) => !g.ends_at || new Date(g.ends_at).getTime() > now)
      .map((g) => [g.course_id, g.ends_at]),
  );
  const claimedIds = new Set(((grants ?? []) as { course_id: string }[]).map((g) => g.course_id));
  const canStillClaim = Boolean(period && approved?.claim_deadline && new Date(approved.claim_deadline).getTime() > now);
  const stillActive = approved && (period ? canStillClaim || activeGrants.size > 0 : approved.access_ends_at && new Date(approved.access_ends_at).getTime() > now);

  if (approved && stillActive) {
    const { data: courses } = approved.granted_course_ids.length
      ? await admin.from("courses").select("id, slug, title").in("id", approved.granted_course_ids).eq("status", "published").order("title")
      : { data: [] };
    const fmt = (iso: string) => formatDate(iso, { dateStyle: "medium", timeStyle: "short" });
    return (
      <div className="space-y-5">
        <Step icon={<BadgeCheck className="size-5" />} title="You're a verified student 🎉" tone="bg-mint">
          {period ? (
            <>
              Each course below is free for <strong>{periodLabel(period)}</strong> from the moment you claim it, so claim a course when you&apos;re ready to start it.
              {canStillClaim && approved.claim_deadline && <> Claim by <strong>{fmt(approved.claim_deadline)}</strong>.</>}
            </>
          ) : (
            <>These courses are free for you until <strong>{fmt(approved.access_ends_at!)}</strong>.</>
          )}
        </Step>
        <ul className="space-y-2">
          {((courses ?? []) as { id: string; slug: string; title: string }[]).map((c) => {
            const endsAt = activeGrants.get(c.id);
            const claimable = period && canStillClaim && !claimedIds.has(c.id);
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-2xl border-[3px] border-ink bg-white px-4 py-3">
                <Link href={`/courses/${c.slug}`} className="flex min-w-0 flex-1 items-center gap-2 font-semibold hover:underline">
                  <GraduationCap className="size-4 shrink-0" /> <span className="truncate">{c.title}</span>
                </Link>
                {endsAt ? (
                  <span className="text-xs text-ink/70">Free until {fmt(endsAt)}</span>
                ) : claimable ? (
                  <form action={claimAction}>
                    <input type="hidden" name="courseId" value={c.id} />
                    <button type="submit" className="btn btn-primary btn-sm"><Gift className="size-4" /> Claim {periodLabel(period)}</button>
                  </form>
                ) : (
                  <span className="text-xs text-ink/50">{claimedIds.has(c.id) ? "Free period ended" : "Claim period ended"}</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {latest?.status === "rejected" && (
        <Alert tone="danger" title="Your last request wasn't approved">
          {latest.review_note || "We couldn't verify your student status from the details you gave."} You can correct your details and apply again.
        </Alert>
      )}
      {latest && (latest.status === "revoked" || latest.status === "approved") && (
        <Alert tone="info" title="Your student access has ended">You can apply again if you're still a student.</Alert>
      )}
      <StudentRequestForm
        email={email}
        defaults={{
          fullName: latest?.full_name ?? displayName(viewer.profile),
          collegeName: latest?.college_name ?? "",
          collegeAddress: latest?.college_address ?? "",
          collegeId: latest?.college_id ?? "",
          phone: latest?.phone ?? "",
        }}
      />
    </div>
  );
}

function Step({ icon, title, tone = "bg-sky", children }: { icon: React.ReactNode; title: string; tone?: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className={`grid size-11 shrink-0 place-items-center rounded-2xl border-4 border-ink ${tone}`}>{icon}</div>
      <div className="space-y-1">
        <p className="font-display text-lg font-bold">{title}</p>
        <p className="text-sm text-ink/75">{children}</p>
      </div>
    </div>
  );
}

