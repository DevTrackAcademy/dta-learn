import "server-only";
import type { Viewer } from "@/lib/auth";
import { enroll } from "@/lib/access";
import { addPeriod, emailMatchesDomains, isPromotionLive, periodOf, type AccessPeriod } from "@/lib/promotions";
import { isPersonalEmail } from "@/lib/student-verification";
import { createAdminClient } from "@/lib/supabase/server";
import type { Promotion, StudentVerificationRequest } from "@/lib/types";

/**
 * "Claim free" for promotions and student approvals that give access for a
 * period from the claim (supabase/migrations/20261206000000_claim_periods.sql).
 * A course can be claimed once per promotion / approval.
 */
export interface ClaimOffer {
  kind: "promotion" | "student";
  /** Promotion id or student request id. */
  sourceId: string;
  /** Shown to the learner, e.g. the promotion name. */
  label: string;
  period: AccessPeriod;
  /** Last moment the course can be claimed. */
  claimBy: string;
}

export async function getClaimOffers(viewer: Viewer, courseId: string): Promise<ClaimOffer[]> {
  const { user } = viewer;
  if (!user.email || !user.email_confirmed_at) return [];
  const admin = createAdminClient();
  const now = Date.now();

  const [{ data: promoRows }, { data: requests }, { data: claimed }] = await Promise.all([
    admin
      .from("promotion_courses")
      .select("promotions!inner(id, name, email_domains, starts_at, ends_at, active, access_period_value, access_period_unit)")
      .eq("course_id", courseId)
      .eq("promotions.active", true)
      .not("promotions.access_period_value", "is", null),
    isPersonalEmail(user.email)
      ? Promise.resolve({ data: [] })
      : admin
          .from("student_verification_requests")
          .select("id, college_name, granted_course_ids, access_period_value, access_period_unit, claim_deadline")
          .eq("user_id", user.id)
          .eq("status", "approved")
          .not("access_period_value", "is", null)
          .gt("claim_deadline", new Date(now).toISOString())
          .contains("granted_course_ids", [courseId]),
    admin.from("entitlements").select("promotion_id, student_request_id").eq("user_id", user.id).eq("course_id", courseId),
  ]);
  const claimedPromos = new Set(((claimed ?? []) as { promotion_id: string | null }[]).map((e) => e.promotion_id).filter(Boolean));
  const claimedRequests = new Set(((claimed ?? []) as { student_request_id: string | null }[]).map((e) => e.student_request_id).filter(Boolean));

  const offers: ClaimOffer[] = [];
  for (const row of (promoRows ?? []) as unknown as { promotions: Pick<Promotion, "id" | "name" | "email_domains" | "starts_at" | "ends_at" | "active" | "access_period_value" | "access_period_unit"> }[]) {
    const p = row.promotions;
    const period = periodOf(p);
    if (!period || claimedPromos.has(p.id) || !isPromotionLive(p, now) || !emailMatchesDomains(user.email, p.email_domains)) continue;
    offers.push({ kind: "promotion", sourceId: p.id, label: p.name, period, claimBy: p.ends_at });
  }
  for (const r of (requests ?? []) as Pick<StudentVerificationRequest, "id" | "college_name" | "access_period_value" | "access_period_unit" | "claim_deadline">[]) {
    const period = periodOf(r);
    if (!period || !r.claim_deadline || claimedRequests.has(r.id)) continue;
    offers.push({ kind: "student", sourceId: r.id, label: "Verified student", period, claimBy: r.claim_deadline });
  }
  // Best offer first: the one that gives the longest access if claimed now.
  const from = new Date(now);
  return offers.sort((a, b) => addPeriod(from, b.period).getTime() - addPeriod(from, a.period).getTime());
}

/** Claim the best offer for the course. Returns the new access end, or an error message. */
export async function claimCourse(viewer: Viewer, courseId: string): Promise<{ ok: true; endsAt: string } | { ok: false; error: string }> {
  const [offer] = await getClaimOffers(viewer, courseId);
  if (!offer) return { ok: false, error: "There's nothing to claim for this course." };
  const now = new Date();
  const endsAt = addPeriod(now, offer.period).toISOString();
  const { error } = await createAdminClient()
    .from("entitlements")
    .insert({
      user_id: viewer.user.id,
      scope_type: "course",
      course_id: courseId,
      source: offer.kind === "promotion" ? "promotion" : "student_verification",
      starts_at: now.toISOString(),
      ends_at: endsAt,
      note: `Claimed · ${offer.label}`.slice(0, 200),
      promotion_id: offer.kind === "promotion" ? offer.sourceId : null,
      student_request_id: offer.kind === "student" ? offer.sourceId : null,
    });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "You've already claimed this course." };
    console.error("[claim]", error);
    return { ok: false, error: "Couldn't claim the course. Please try again." };
  }
  await enroll(viewer.user.id, courseId, offer.kind === "promotion" ? "promotion" : "student_verification");
  return { ok: true, endsAt };
}
