import { requireStaff } from "@/lib/auth";
import { StudioNav } from "@/components/studio/studio-nav";
import { createAdminClient } from "@/lib/supabase/server";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireStaff();
  const isAdmin = viewer.profile.role === "admin";
  const pending = isAdmin
    ? (await createAdminClient().from("student_verification_requests").select("id", { count: "exact", head: true }).eq("status", "pending")).count ?? 0
    : 0;
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <StudioNav isAdmin={isAdmin} pendingStudentRequests={pending} />
      <div className="min-w-0 flex-1 bg-paper">{children}</div>
    </div>
  );
}
