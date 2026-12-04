"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { enroll, getCourseAccess } from "@/lib/access";
import { claimCourse } from "@/lib/claims";
import { flattenOutline, getOutline } from "@/lib/catalog";
import { logEvent } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/server";
import type { Course } from "@/lib/types";

export async function enrollAction(formData: FormData): Promise<void> {
  const courseId = String(formData.get("courseId") ?? "");
  const viewer = await getViewer();
  const { data: course } = await createAdminClient().from("courses").select("*").eq("id", courseId).maybeSingle<Course>();
  if (!course) redirect("/courses");
  if (!viewer) redirect(`/login?next=${encodeURIComponent(`/courses/${course.slug}`)}`);

  const access = await getCourseAccess(viewer, course);
  if (course.status !== "published" && !access.isStaff) redirect("/courses");
  // Any signed-in learner may enroll in a paid course to use its free sections.
  // Enrolling never grants paid access: that still needs an entitlement (src/lib/access.ts).
  if (!access.canEnroll && !access.canStartFree) redirect(`/courses/${course.slug}?error=payment`);

  if (!access.enrolled) {
    const source = course.is_free ? "free" : access.entitled ? "entitlement" : access.promo ? "promotion" : access.isStaff ? "staff" : "free_sections";
    await enroll(viewer.user.id, course.id, source);
    await logEvent({ actorId: viewer.user.id, verb: "enrolled", objectType: "course", objectId: course.id });
  }
  const first = flattenOutline(await getOutline(course.id))[0];
  redirect(first ? `/learn/${course.slug}/${first.id}` : `/courses/${course.slug}`);
}

/** "Claim free": starts a promotion / student-approval period for this course now. */
export async function claimAction(formData: FormData): Promise<void> {
  const courseId = String(formData.get("courseId") ?? "");
  const viewer = await getViewer();
  const { data: course } = await createAdminClient().from("courses").select("*").eq("id", courseId).maybeSingle<Course>();
  if (!course || course.status !== "published") redirect("/courses");
  if (!viewer) redirect(`/login?next=${encodeURIComponent(`/courses/${course.slug}`)}`);

  const result = await claimCourse(viewer, course.id);
  if (!result.ok) redirect(`/courses/${course.slug}?error=claim`);
  await logEvent({ actorId: viewer.user.id, verb: "claimed", objectType: "course", objectId: course.id, result: { ends_at: result.endsAt } });
  revalidatePath(`/courses/${course.slug}`);
  revalidatePath("/student");
  redirect(`/courses/${course.slug}?claimed=1`);
}
