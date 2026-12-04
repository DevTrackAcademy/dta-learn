import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { PromotionsManager, type PromotionRow } from "@/components/studio/promotions-manager";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import type { Promotion } from "@/lib/types";

export const metadata: Metadata = { title: "Studio · Promotions" };

export default async function PromotionsPage() {
  await requireAdmin();
  const admin = createAdminClient();
  const [{ data: promotions }, { data: links }, { data: courses }] = await Promise.all([
    admin.from("promotions").select("*").order("ends_at", { ascending: false }),
    admin.from("promotion_courses").select("promotion_id, course_id"),
    admin.from("courses").select("id, title, status, is_free").order("title"),
  ]);
  const linkRows = (links ?? []) as { promotion_id: string; course_id: string }[];

  // How many existing accounts each promotion reaches (domain or subdomain).
  const rows: PromotionRow[] = await Promise.all(
    ((promotions ?? []) as Promotion[]).map(async (p) => {
      const filter = p.email_domains.flatMap((d) => [`email.ilike.*@${d}`, `email.ilike.*.${d}`]).join(",");
      const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).or(filter);
      return { ...p, course_ids: linkRows.filter((l) => l.promotion_id === p.id).map((l) => l.course_id), matching_learners: count ?? 0 };
    }),
  );

  return (
    <div className="space-y-8 p-4 md:p-8">
      <PageHeader
        eyebrow="Studio · admin"
        title="Student promotions"
        description="Make selected courses free for a set time to learners whose verified email ends in a college domain. Access starts and stops on its own at the times you set."
      />
      <PromotionsManager promotions={rows} courses={(courses ?? []) as { id: string; title: string; status: string; is_free: boolean }[]} />
    </div>
  );
}
