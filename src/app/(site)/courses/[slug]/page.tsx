import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Award, Bot, CheckCircle2, Circle, Clock, Gift, GraduationCap, Infinity as InfinityIcon, Lock, MessagesSquare, PlayCircle } from "lucide-react";
import { Alert, ButtonLink, Chip, Container, Eyebrow, Progress } from "@/components/ui";
import { CourseCover } from "@/components/course/course-card";
import { ItemIcon, KIND_META } from "@/components/course/item-icon";
import { Markdown } from "@/components/markdown";
import { CheckoutButton } from "@/components/billing/checkout-button";
import { getViewer } from "@/lib/auth";
import { getCourseAccess, type PromoGrant } from "@/lib/access";
import { getClaimOffers, type ClaimOffer } from "@/lib/claims";
import { periodLabel } from "@/lib/promotions";
import { getCourseOwnership, getSellablePlans, hadLapsedAccess, type CourseOwnership, type PlanInterval } from "@/lib/billing/service";
import { serverEnv } from "@/lib/env";
import { flattenOutline, getCourseBySlug, getOutline } from "@/lib/catalog";
import { FREE_SECTIONS_PER_COURSE, freeSectionIds, isFreeItem } from "@/lib/free-access";
import { interviewFor } from "@/lib/site-links";
import { getCourseProgress } from "@/lib/progress";
import { createAdminClient } from "@/lib/supabase/server";
import { formatDate, formatPrice, pluralize } from "@/lib/utils";
import type { BillingPlan, Course, Item, RuntimeType } from "@/lib/types";
import { claimAction, enrollAction } from "./actions";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ error?: string; purchased?: string; claimed?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const course = await getCourseBySlug((await params).slug);
  return course ? { title: course.title, description: course.subtitle ?? undefined } : {};
}

export default async function CoursePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { error, purchased, claimed } = await searchParams;
  const [viewer, course] = await Promise.all([getViewer(), getCourseBySlug(slug)]);
  if (!course) notFound();

  const access = await getCourseAccess(viewer, course);
  if (course.status !== "published" && !access.isStaff) notFound();

  const outline = await getOutline(course.id);
  const items = flattenOutline(outline);
  const progress = viewer && access.enrolled ? await getCourseProgress(viewer.user.id, course.id, items) : null;

  // Runtime per lab item, for icons.
  const labIds = items.filter((i) => i.lab_id).map((i) => i.lab_id as string);
  const { data: labs } = labIds.length
    ? await createAdminClient().from("labs").select("id, runtime_type").in("id", labIds)
    : { data: [] as { id: string; runtime_type: RuntimeType }[] };
  const runtimeByLab = new Map((labs ?? []).map((l: { id: string; runtime_type: RuntimeType }) => [l.id, l.runtime_type]));

  const certificate =
    viewer && progress
      ? (await createAdminClient().from("certificates").select("public_code").eq("user_id", viewer.user.id).eq("course_id", course.id).maybeSingle<{ public_code: string }>()).data
      : null;

  const nextItem = progress ? items.find((i) => !progress.completed.has(i.id)) ?? items[0] : items[0];
  const resumeItem = access.enrollment?.last_item_id ? items.find((i) => i.id === access.enrollment?.last_item_id) ?? nextItem : nextItem;
  const counts = { article: 0, lab: 0, quiz: 0, session: 0 };
  items.forEach((i) => counts[i.kind]++);

  // Free sections are enforced on the server (src/lib/access.ts); this only decides what to link.
  // Signed-out visitors get links too: the lesson page sends them to sign in first.
  const freeIds = freeSectionIds(outline);
  const isFree = (item: Item) => isFreeItem(item, freeIds);
  const canOpen = (item: Item) => access.hasAccess || isFree(item);
  const freeCounts = { article: 0, lab: 0, quiz: 0, session: 0 };
  items.filter(isFree).forEach((i) => freeCounts[i.kind]++);
  const freeSummary = [pluralize(freeCounts.article, "article"), pluralize(freeCounts.lab, "lab"), pluralize(freeCounts.quiz, "quiz", "quizzes")].join(", ");

  const paid = !course.is_free;
  const locked = paid && !access.hasAccess;
  const [ownership, plans, lapsed, claimOffers, claimedUntil] = await Promise.all([
    viewer && paid ? getCourseOwnership(viewer.user.id, course.id) : Promise.resolve(null),
    paid ? getSellablePlans() : Promise.resolve(null),
    viewer && locked && access.enrolled ? hadLapsedAccess(viewer.user.id, course.id) : Promise.resolve(false),
    viewer && locked ? getClaimOffers(viewer, course.id) : Promise.resolve([] as ClaimOffer[]),
    viewer && paid && access.entitled ? getClaimedUntil(viewer.user.id, course.id) : Promise.resolve(null),
  ]);
  const expired = locked && lapsed;
  const continueItem =
    [resumeItem, nextItem].find((i) => i && canOpen(i) && !progress?.completed.has(i.id)) ??
    items.find((i) => isFree(i) && !progress?.completed.has(i.id)) ??
    items.find(isFree);
  const interview = interviewFor(course);

  return (
    <>
      <section className="border-b-4 border-ink bg-paper-sunk">
        <Container className="grid gap-10 py-[var(--sp-block)] lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5">
            <Link href="/courses" className="eyebrow hover:underline">← All courses</Link>
            <div className="flex flex-wrap gap-2">
              <Chip tone={course.level === "beginner" ? "mint" : course.level === "intermediate" ? "yellow" : "coral"}>{course.level}</Chip>
              {course.tags.map((t) => (
                <Chip key={t}>{t}</Chip>
              ))}
              {course.status !== "published" && <Chip tone="coral">{course.status}</Chip>}
            </div>
            <h1 className="text-display font-extrabold">{course.title}</h1>
            {course.subtitle && <p className="text-lead max-w-2xl text-ink/75">{course.subtitle}</p>}
            <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs font-bold uppercase tracking-wider text-ink/70">
              <span>{pluralize(outline.length, "section")}</span>
              <span>{pluralize(counts.article, "article")}</span>
              <span>{pluralize(counts.lab, "lab")}</span>
              <span>{pluralize(counts.quiz, "quiz", "quizzes")}</span>
              {counts.session > 0 && <span>{pluralize(counts.session, "interactive session")}</span>}
              {course.estimated_hours ? <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{course.estimated_hours} hours</span> : null}
            </div>
          </div>

          <div className="card-brut flex flex-col overflow-hidden">
            <div className="aspect-[16/8] border-b-4 border-ink">
              <CourseCover course={course} />
            </div>
            <div className="space-y-4 p-6">
              {error === "payment" && !access.hasAccess && (
                <Alert tone="warning" title="This is a paid course">Buy it or subscribe below to unlock every article, interactive session, lab and quiz.</Alert>
              )}
              {purchased && access.hasAccess && (
                <Alert tone="success" title="Payment received 🎉">
                  {ownership?.purchasedUntil ? `The course is yours until ${formatDate(ownership.purchasedUntil)}.` : "You now have full access."}
                </Alert>
              )}
              {error === "claim" && !access.hasAccess && (
                <Alert tone="warning" title="Couldn't claim this course">The offer may have ended, or you've already used it for this course.</Alert>
              )}
              {claimed && claimedUntil && (
                <Alert tone="success" title="Claimed 🎉">This course is free for you until {formatDate(claimedUntil, { dateStyle: "medium", timeStyle: "short" })}.</Alert>
              )}
              {expired && (
                <Alert tone="warning" title="Your access has ended">
                  Your progress is saved. Renew below to pick up where you left off.
                </Alert>
              )}
              {!locked ? (
                progress ? (
                  <>
                    <ProgressBlock percent={progress.percent} done={progress.completedCount} total={progress.total} />
                    {resumeItem && (
                      <ButtonLink href={`/learn/${course.slug}/${resumeItem.id}`} size="lg" className="w-full">
                        <PlayCircle className="size-5" /> {progress.completedCount ? "Continue" : "Start course"}
                      </ButtonLink>
                    )}
                    {certificate && (
                      <>
                        <ButtonLink href={`/verify/${certificate.public_code}`} variant="secondary" className="w-full">
                          <Award className="size-4" /> View certificate
                        </ButtonLink>
                        <a href={interview.href} target="_blank" rel="noopener noreferrer" className="block rounded-2xl border-[3px] border-ink bg-mint/40 p-4 hover:bg-mint/60">
                          <span className="eyebrow">Course complete</span>
                          <span className="mt-1 flex items-center gap-1.5 font-display font-bold">
                            Now take a {interview.label} <ArrowUpRight className="size-4" />
                          </span>
                          <span className="mt-1 block text-xs text-ink/70">An AI mock interview on what you just learned.</span>
                        </a>
                      </>
                    )}
                    {access.promo && !access.entitled ? (
                      <PromoNote promo={access.promo} />
                    ) : claimedUntil && !ownership?.purchasedUntil && !ownership?.viaSubscription ? (
                      <p className="text-xs text-ink/60">Free for you until <strong>{formatDate(claimedUntil, { dateStyle: "medium", timeStyle: "short" })}</strong>.</p>
                    ) : (
                      ownership && <AccessNote ownership={ownership} course={course} />
                    )}
                  </>
                ) : (
                  <>
                    {access.promo && !access.entitled ? (
                      <>
                        <p className="flex items-baseline gap-3 font-display text-3xl font-extrabold">
                          Free <s className="text-lg text-ink/50">{formatPrice(course.price_paise)}</s>
                        </p>
                        <PromoNote promo={access.promo} />
                      </>
                    ) : (
                      <p className="font-display text-3xl font-extrabold">{course.is_free ? "Free" : formatPrice(course.price_paise)}</p>
                    )}
                    {!viewer ? (
                      <ButtonLink href={`/login?next=${encodeURIComponent(`/courses/${course.slug}`)}`} size="lg" className="w-full">
                        Sign in to enroll
                      </ButtonLink>
                    ) : (
                      <form action={enrollAction}>
                        <input type="hidden" name="courseId" value={course.id} />
                        <button type="submit" className="btn btn-primary btn-lg w-full">
                          {access.isStaff && !course.is_free ? "Enroll (staff access)" : "Enroll now"}
                        </button>
                      </form>
                    )}
                  </>
                )
              ) : (
                <>
                  {claimOffers[0] && <ClaimCard offer={claimOffers[0]} courseId={course.id} />}
                  {progress && (
                    <>
                      <ProgressBlock percent={progress.percent} done={progress.completedCount} total={progress.total} />
                      {continueItem && (
                        <ButtonLink href={`/learn/${course.slug}/${continueItem.id}`} variant="secondary" className="w-full">
                          <PlayCircle className="size-4" /> {progress.completedCount ? "Continue the free sections" : "Start the free sections"}
                        </ButtonLink>
                      )}
                    </>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-display text-3xl font-extrabold">{formatPrice(course.price_paise)}</p>
                    {!progress &&
                      (viewer ? (
                        <form action={enrollAction}>
                          <input type="hidden" name="courseId" value={course.id} />
                          <button type="submit" className="btn btn-secondary">
                            <Gift className="size-4" /> Start free
                          </button>
                        </form>
                      ) : (
                        <ButtonLink href={`/signup?next=${encodeURIComponent(`/courses/${course.slug}`)}`} variant="secondary">
                          <Gift className="size-4" /> Start free
                        </ButtonLink>
                      ))}
                  </div>
                  <p className="text-xs text-ink/70">
                    <strong>The first {FREE_SECTIONS_PER_COURSE} sections are free</strong> for any signed-in learner: {freeSummary}. No card needed.
                  </p>
                  <Link href="/student" className="flex items-center gap-2 rounded-2xl border-[3px] border-ink bg-mint/30 p-3 text-sm hover:bg-mint/50">
                    <GraduationCap className="size-4 shrink-0" />
                    <span><strong>Student?</strong> Verify with your college email to get selected courses free.</span>
                  </Link>
                  {viewer ? (
                    <PurchaseOptions course={course} plans={plans} />
                  ) : (
                    <ButtonLink href={`/login?next=${encodeURIComponent(`/courses/${course.slug}`)}`} size="lg" className="w-full">
                      Sign in to buy
                    </ButtonLink>
                  )}
                </>
              )}
            </div>
          </div>
        </Container>
      </section>

      <Container className="grid gap-12 py-[var(--sp-block)] lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-10">
          {course.description && (
            <section className="space-y-4">
              <Eyebrow>About this course</Eyebrow>
              <Markdown>{course.description}</Markdown>
            </section>
          )}

          <section className="space-y-5">
            <Eyebrow>Course outline</Eyebrow>
            {outline.length === 0 && <p className="text-ink/60">No sections yet.</p>}
            {outline.map((section, si) => (
              <div key={section.id} className="card-brut overflow-hidden">
                <div className="flex items-center gap-3 border-b-4 border-ink bg-paper-sunk px-5 py-3">
                  <span className="font-mono text-xs font-bold text-ink/50">{String(si + 1).padStart(2, "0")}</span>
                  <h3 className="font-display text-lg font-bold">{section.title}</h3>
                  {locked && freeIds.has(section.id) && <Chip tone="mint"><Gift className="size-3" />Free</Chip>}
                  <span className="ml-auto font-mono text-[11px] font-bold uppercase tracking-wider text-ink/50">{pluralize(section.items.length, "item")}</span>
                </div>
                {section.description && <p className="border-b-2 border-ink/10 px-5 py-3 text-sm text-ink/70">{section.description}</p>}
                <ul>
                  {section.items.map((item) => {
                    const done = progress?.completed.has(item.id);
                    const open = canOpen(item);
                    const content = (
                      <>
                        <ItemIcon kind={item.kind} runtime={item.lab_id ? runtimeByLab.get(item.lab_id) : null} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{item.title}</span>
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink/50">
                            {item.kind === "lab" && item.lab_id ? `${runtimeByLab.get(item.lab_id) ?? ""} ` : ""}
                            {KIND_META[item.kind].label}
                            {item.estimated_minutes ? ` · ${item.estimated_minutes} min` : ""}
                            {!item.required ? " · optional" : ""}
                          </span>
                        </span>
                        {locked && isFree(item) && <Chip tone="mint"><Gift className="size-3" />Free</Chip>}
                        {done ? (
                          <CheckCircle2 className="size-5 text-ink" aria-label="Completed" />
                        ) : open ? (
                          <Circle className="size-5 text-ink/30" aria-hidden />
                        ) : (
                          <Lock className="size-4 text-ink/40" aria-label="Locked" />
                        )}
                      </>
                    );
                    return (
                      <li key={item.id} className="border-b-2 border-ink/10 last:border-0">
                        {open ? (
                          <Link href={`/learn/${course.slug}/${item.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-paper-sunk/70">
                            {content}
                          </Link>
                        ) : (
                          <div className="flex items-center gap-3 px-5 py-3 opacity-80">{content}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
        </div>

        <aside className="space-y-6">
          {course.skills.length > 0 && (
            <div className="card-brut p-6">
              <Eyebrow>Skills you&apos;ll practise</Eyebrow>
              <div className="mt-4 flex flex-wrap gap-2">
                {course.skills.map((s) => (
                  <Chip key={s} tone="brand">{s}</Chip>
                ))}
              </div>
            </div>
          )}
          <a href={interview.href} target="_blank" rel="noopener noreferrer" className="card-brut card-hover block p-6">
            <div className="flex items-start gap-4">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl border-4 border-ink bg-sky">
                <MessagesSquare className="size-6" />
              </div>
              <div className="space-y-1">
                <Eyebrow>AI Interview Prep</Eyebrow>
                <p className="flex items-center gap-1 font-display text-lg font-bold leading-tight">
                  Test yourself with an AI mock interview <ArrowUpRight className="size-4 shrink-0" />
                </p>
                <p className="text-sm text-ink/70">Practise a {interview.label} on interview.devtrackacademy.tech, then come back to the labs you found hardest.</p>
              </div>
            </div>
          </a>
          <div className="card-brut p-6">
            <Eyebrow>Certificate</Eyebrow>
            <p className="mt-3 text-sm text-ink/75">
              Complete every required item to earn a certificate with a public verification link. Coding labs and quizzes are verified on our servers.
            </p>
          </div>
        </aside>
      </Container>
    </>
  );
}

function ProgressBlock({ percent, done, total }: { percent: number; done: number; total: number }) {
  return (
    <>
      <div className="flex items-baseline justify-between">
        <span className="eyebrow">Your progress</span>
        <span className="font-display text-2xl font-extrabold tabular-nums">{percent}%</span>
      </div>
      <Progress value={percent} />
      <p className="text-sm text-ink/70">
        {done} of {total} items complete
      </p>
    </>
  );
}

/** The two ways to unlock a paid course: own it for N months, or subscribe to everything. */
function PurchaseOptions({ course, plans }: { course: Course; plans: Record<PlanInterval, BillingPlan | null> | null }) {
  if (!serverEnv.razorpayConfigured()) {
    return <Alert tone="info">Online payments aren&apos;t switched on yet. Contact us to get access.</Alert>;
  }
  const months = serverEnv.billing().courseAccessMonths;
  const offers = (["year", "month"] as const).flatMap((interval) => {
    const plan = plans?.[interval];
    return plan ? [{ interval, plan }] : [];
  });
  return (
    <div className="space-y-4">
      {course.price_paise ? (
        <div className="space-y-2">
          <CheckoutButton kind="course" courseId={course.id}>
            Buy for {formatPrice(course.price_paise)}
          </CheckoutButton>
          <p className="text-xs text-ink/60">One-time payment · this course for {months} months · articles, interactive sessions, labs, quizzes, certificate and Glitch, the AI tutor.</p>
        </div>
      ) : null}
      {offers.length > 0 && (
        <div className="space-y-2 rounded-2xl border-[3px] border-ink bg-sky/20 p-4">
          <p className="flex items-center gap-1.5 font-display font-bold">
            <InfinityIcon className="size-4" /> Or get every course
          </p>
          <p className="text-sm text-ink/75">
            All-Access unlocks the whole catalog, plus every new course the day it launches and <Bot className="inline size-3.5" /> Glitch, the AI tutor. Cancel anytime.
          </p>
          {offers.map(({ interval, plan }) => (
            <CheckoutButton key={interval} kind="subscription" interval={interval} variant={interval === "year" ? "dark" : "secondary"} size="sm">
              Subscribe · {formatPrice(plan.amount_paise)}/{interval === "year" ? "year" : "month"}
            </CheckoutButton>
          ))}
          <Link href="/pricing" className="block text-center text-xs font-bold underline">Compare plans</Link>
        </div>
      )}
    </div>
  );
}

function ClaimCard({ offer, courseId }: { offer: ClaimOffer; courseId: string }) {
  const length = periodLabel(offer.period);
  return (
    <form action={claimAction} className="space-y-3 rounded-2xl border-[3px] border-ink bg-mint/40 p-4">
      <input type="hidden" name="courseId" value={courseId} />
      <p className="flex items-start gap-2 text-sm">
        <GraduationCap className="mt-0.5 size-4 shrink-0" />
        <span>
          <strong>{offer.label}</strong>: get this course free for <strong>{length}</strong>, starting when you claim it. Claim by {formatDate(offer.claimBy, { dateStyle: "medium" })}.
        </span>
      </p>
      <button type="submit" className="btn btn-primary w-full">
        <Gift className="size-4" /> Claim free for {length}
      </button>
    </form>
  );
}

/** When a claimed (promotion / student) course stops being free. */
async function getClaimedUntil(userId: string, courseId: string): Promise<string | null> {
  const { data } = await createAdminClient()
    .from("entitlements")
    .select("ends_at")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .eq("status", "active")
    .in("source", ["promotion", "student_verification"])
    .gt("ends_at", new Date().toISOString())
    .order("ends_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ ends_at: string }>();
  return data?.ends_at ?? null;
}

function PromoNote({ promo }: { promo: PromoGrant }) {
  return (
    <p className="flex items-start gap-2 rounded-2xl border-[3px] border-ink bg-mint/40 p-3 text-sm">
      <GraduationCap className="mt-0.5 size-4 shrink-0" />
      <span>
        <strong>{promo.name}</strong>: free for your college email until <strong>{formatDate(promo.endsAt, { dateStyle: "medium", timeStyle: "short" })}</strong>.
      </span>
    </p>
  );
}

function AccessNote({ ownership, course }: { ownership: CourseOwnership; course: Course }) {
  if (ownership.viaSubscription) {
    return <p className="text-xs text-ink/60">Included in your All-Access subscription. <Link href="/billing" className="font-bold underline">Billing</Link></p>;
  }
  if (!ownership.purchasedUntil) return null;
  const daysLeft = Math.ceil((new Date(ownership.purchasedUntil).getTime() - Date.now()) / 86_400_000);
  return (
    <div className="space-y-2 border-t-2 border-ink/10 pt-3">
      <p className="text-xs text-ink/60">
        Your access runs until <strong>{formatDate(ownership.purchasedUntil)}</strong>
        {daysLeft <= 30 ? ` (${pluralize(daysLeft, "day")} left)` : ""}.
      </p>
      {daysLeft <= 30 && course.price_paise && serverEnv.razorpayConfigured() ? (
        <CheckoutButton kind="course" courseId={course.id} variant="secondary" size="sm">
          Extend {serverEnv.billing().courseAccessMonths} months · {formatPrice(course.price_paise)}
        </CheckoutButton>
      ) : null}
    </div>
  );
}
