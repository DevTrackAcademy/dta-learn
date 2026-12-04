import "server-only";
import { createAdminClient } from "@/lib/supabase/server";
import { isStaffRole, type Viewer } from "@/lib/auth";
import { FREE_SECTIONS_PER_COURSE, canViewItem, isFreeItem } from "@/lib/free-access";
import { emailMatchesDomains, isPromotionLive } from "@/lib/promotions";
import type { Course, Enrollment, Item, Promotion } from "@/lib/types";

/**
 * One access decision for the whole app (design §13): staff, a free course
 * the learner enrolled in, an active entitlement for the course or the
 * catalog, or a live student promotion for the learner's verified email
 * domain. Mirrors public.has_course_access() in the database.
 *
 * On top of that, the first sections of every course are free for any
 * signed-in learner (src/lib/free-access.ts). Those are checked per item
 * in resolveItemAccess(), never by hiding links in the UI.
 */
export interface CourseAccess {
  isStaff: boolean;
  enrolled: boolean;
  entitled: boolean;
  /** A live student promotion makes the course free for this learner. */
  promo: PromoGrant | null;
  /** Full access to every item of the course. */
  hasAccess: boolean;
  /** May enroll with full access (free course, entitlement or staff). */
  canEnroll: boolean;
  /** Signed in without full access to a paid course: may enroll to use the free sections. */
  canStartFree: boolean;
  enrollment: Enrollment | null;
}

export async function hasActiveEntitlement(userId: string, courseId: string): Promise<boolean> {
  const { data } = await createAdminClient()
    .from("entitlements")
    .select("scope_type, course_id, starts_at, ends_at")
    .eq("user_id", userId)
    .eq("status", "active");
  const now = Date.now();
  return (data ?? []).some(
    (e: { scope_type: string; course_id: string | null; starts_at: string; ends_at: string | null }) =>
      new Date(e.starts_at).getTime() <= now &&
      (e.ends_at === null || new Date(e.ends_at).getTime() > now) &&
      (e.scope_type === "catalog" || e.course_id === courseId),
  );
}

export interface PromoGrant {
  promotionId: string;
  name: string;
  endsAt: string;
}

/**
 * The live fixed-date promotion (ending last) that frees this course for the viewer, if any.
 * Only a verified email counts: OAuth emails and magic-link sign-ups are verified.
 */
export async function getPromoGrant(viewer: Viewer, courseId: string): Promise<PromoGrant | null> {
  const { user } = viewer;
  if (!user.email || !user.email_confirmed_at) return null;
  const { data } = await createAdminClient()
    .from("promotion_courses")
    .select("promotions!inner(id, name, email_domains, starts_at, ends_at, active)")
    .eq("course_id", courseId)
    .eq("promotions.active", true)
    // Period promotions grant access through claims (src/lib/claims.ts), not live.
    .is("promotions.access_period_value", null);
  const now = Date.now();
  const live = ((data ?? []) as unknown as { promotions: Pick<Promotion, "id" | "name" | "email_domains" | "starts_at" | "ends_at" | "active"> }[])
    .map((r) => r.promotions)
    .filter((p) => isPromotionLive(p, now) && emailMatchesDomains(user.email, p.email_domains))
    .sort((a, b) => b.ends_at.localeCompare(a.ends_at));
  return live[0] ? { promotionId: live[0].id, name: live[0].name, endsAt: live[0].ends_at } : null;
}

export async function getCourseAccess(viewer: Viewer | null, course: Pick<Course, "id" | "is_free">): Promise<CourseAccess> {
  if (!viewer) {
    return { isStaff: false, enrolled: false, entitled: false, promo: null, hasAccess: false, canEnroll: course.is_free, canStartFree: false, enrollment: null };
  }
  const isStaff = isStaffRole(viewer.profile.role);
  const admin = createAdminClient();
  const paid = !course.is_free;
  const [{ data: enrollment }, entitled, promo] = await Promise.all([
    admin.from("enrollments").select("*").eq("user_id", viewer.user.id).eq("course_id", course.id).maybeSingle<Enrollment>(),
    paid ? hasActiveEntitlement(viewer.user.id, course.id) : Promise.resolve(false),
    paid && !isStaff ? getPromoGrant(viewer, course.id) : Promise.resolve(null),
  ]);
  const enrolled = Boolean(enrollment);
  const hasAccess = isStaff || entitled || Boolean(promo) || (course.is_free && enrolled);
  const canEnroll = course.is_free || entitled || Boolean(promo) || isStaff;
  return { isStaff, enrolled, entitled, promo, hasAccess, canEnroll, canStartFree: !canEnroll, enrollment: enrollment ?? null };
}

/** Ids of the course's free sections (the first FREE_SECTIONS_PER_COURSE by position). */
export async function getFreeSectionIds(courseId: string): Promise<Set<string>> {
  const { data } = await createAdminClient()
    .from("sections")
    .select("id")
    .eq("course_id", courseId)
    .order("position")
    .limit(FREE_SECTIONS_PER_COURSE);
  return new Set(((data ?? []) as { id: string }[]).map((s) => s.id));
}

export interface ItemAccess {
  access: CourseAccess;
  /** The item is in a free section (or is a Studio preview). */
  free: boolean;
  /** True when the viewer may open the item's content. */
  canView: boolean;
}

/** The per-item access decision used by every page and API route. */
export async function resolveItemAccess(
  viewer: Viewer | null,
  item: Pick<Item, "section_id" | "is_preview">,
  course: Pick<Course, "id" | "is_free" | "status">,
): Promise<ItemAccess> {
  const access = await getCourseAccess(viewer, course);
  // Only look up the free sections when they could change the answer.
  const free = item.is_preview || (!access.hasAccess && isFreeItem(item, await getFreeSectionIds(course.id)));
  const canView = canViewItem({ isStaff: access.isStaff, published: course.status === "published", signedIn: Boolean(viewer), free, hasAccess: access.hasAccess });
  return { access, free, canView };
}

export interface LoadedItem {
  item: Item;
  course: Course;
  access: CourseAccess;
  /** The item is in a free section (or is a Studio preview). */
  free: boolean;
  /** True when the viewer may open the item's content. */
  canView: boolean;
}

/** Load an item with its course and the viewer's access to it. */
export async function loadItemForViewer(viewer: Viewer | null, itemId: string): Promise<LoadedItem | null> {
  const admin = createAdminClient();
  const { data: item } = await admin.from("items").select("*").eq("id", itemId).maybeSingle<Item>();
  if (!item) return null;
  const { data: course } = await admin.from("courses").select("*").eq("id", item.course_id).maybeSingle<Course>();
  if (!course) return null;
  const { access, free, canView } = await resolveItemAccess(viewer, item, course);
  if (course.status !== "published" && !access.isStaff) return null;
  return { item, course, access, free, canView };
}

/** Enroll a learner (idempotent). Paid courses need an entitlement first. */
export async function enroll(userId: string, courseId: string, source: string): Promise<Enrollment> {
  const admin = createAdminClient();
  const { error: upsertError } = await admin
    .from("enrollments")
    .upsert({ user_id: userId, course_id: courseId, source }, { onConflict: "user_id,course_id", ignoreDuplicates: true });
  if (upsertError) throw new Error(upsertError.message);
  const { data, error } = await admin
    .from("enrollments")
    .select("*")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .single<Enrollment>();
  if (error || !data) throw new Error(error?.message ?? "Enrollment failed");
  return data;
}
