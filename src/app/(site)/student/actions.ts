"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import { logEvent } from "@/lib/events";
import { createAdminClient } from "@/lib/supabase/server";
import { isPersonalEmail, studentRequestSchema, type StudentRequestInput } from "@/lib/student-verification";

export type SubmitResult = { ok: true } | { ok: false; error: string };

export async function submitStudentRequest(input: StudentRequestInput): Promise<SubmitResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Sign in with your college email first." };
  const email = viewer.user.email ?? "";
  if (!viewer.user.email_confirmed_at) return { ok: false, error: "Verify your email first: open the link we sent you." };
  if (isPersonalEmail(email)) return { ok: false, error: "Sign in with your college email (not Gmail, Outlook, etc.) to apply." };

  const parsed = studentRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((i) => i.message).join(" · ") };
  const d = parsed.data;

  const admin = createAdminClient();
  const { data: open } = await admin
    .from("student_verification_requests")
    .select("id, status, access_ends_at")
    .eq("user_id", viewer.user.id)
    .in("status", ["pending", "approved"])
    .order("created_at", { ascending: false });
  const now = Date.now();
  for (const r of (open ?? []) as { status: string; access_ends_at: string | null }[]) {
    if (r.status === "pending") return { ok: false, error: "You already have a request under review." };
    if (r.access_ends_at && new Date(r.access_ends_at).getTime() > now) return { ok: false, error: "You're already verified." };
  }

  const { data, error } = await admin
    .from("student_verification_requests")
    .insert({
      user_id: viewer.user.id,
      full_name: d.fullName,
      college_email: email.toLowerCase(),
      college_name: d.collegeName,
      college_address: d.collegeAddress,
      college_id: d.collegeId,
      phone: d.phone,
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !data) {
    // The partial unique index catches a double submit.
    if (error?.code === "23505") return { ok: false, error: "You already have a request under review." };
    console.error("[student request]", error);
    return { ok: false, error: "Couldn't send your request. Please try again." };
  }
  await logEvent({ actorId: viewer.user.id, verb: "requested_student_verification", objectType: "student_request", objectId: data.id });
  revalidatePath("/student");
  revalidatePath("/studio/student-requests");
  return { ok: true };
}
