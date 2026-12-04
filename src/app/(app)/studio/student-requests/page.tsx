import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { StudentRequestsList } from "@/components/studio/student-requests";
import { requireAdmin } from "@/lib/auth";
import { getStudentVerificationDefaults } from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import type { StudentRequestStatus, StudentVerificationRequest } from "@/lib/types";

export const metadata: Metadata = { title: "Studio · Student requests" };

const TABS: { status: StudentRequestStatus; label: string }[] = [
  { status: "pending", label: "To review" },
  { status: "approved", label: "Approved" },
  { status: "rejected", label: "Rejected" },
  { status: "revoked", label: "Revoked" },
];

export default async function StudentRequestsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const raw = (await searchParams).status;
  const status = TABS.find((t) => t.status === raw)?.status ?? "pending";
  const admin = createAdminClient();
  const [{ data: requests }, { data: courses }, defaults, counts] = await Promise.all([
    admin
      .from("student_verification_requests")
      .select("*")
      .eq("status", status)
      .order("created_at", { ascending: status === "pending" })
      .limit(200),
    admin.from("courses").select("id, title, status, is_free").order("title"),
    getStudentVerificationDefaults(),
    Promise.all(TABS.map((t) => admin.from("student_verification_requests").select("id", { count: "exact", head: true }).eq("status", t.status).then((r) => r.count ?? 0))),
  ]);

  return (
    <div className="space-y-8 p-4 md:p-8">
      <PageHeader
        eyebrow="Studio · admin"
        title="Student requests"
        description="Students from colleges without a promotion apply here, signed in with their verified college email. Approve to pick which courses are free for them and until when."
      />
      <nav aria-label="Request status" className="flex flex-wrap gap-2">
        {TABS.map((t, i) => (
          <Link
            key={t.status}
            href={`/studio/student-requests?status=${t.status}`}
            aria-current={t.status === status ? "page" : undefined}
            className={cn("chip", t.status === status ? "bg-ink !text-paper" : "bg-white hover:bg-paper-sunk")}
          >
            {t.label} · {counts[i]}
          </Link>
        ))}
      </nav>
      <StudentRequestsList
        requests={(requests ?? []) as StudentVerificationRequest[]}
        courses={(courses ?? []) as { id: string; title: string; status: string; is_free: boolean }[]}
        defaults={defaults}
      />
    </div>
  );
}
