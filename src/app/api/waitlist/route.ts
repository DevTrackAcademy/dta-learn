import { z } from "zod";
import { getViewer } from "@/lib/auth";
import { assertSameOrigin, handle, readJson } from "@/lib/http";
import { COMING_NEXT_TOPICS } from "@/lib/site-links";
import { createAdminClient } from "@/lib/supabase/server";

const bodySchema = z.object({
  topic: z.string().refine((t) => COMING_NEXT_TOPICS.includes(t), "Unknown course"),
  email: z.email().max(254),
  // Honeypot: real users never see or fill this field.
  website: z.string().max(200).optional(),
});

/** "Notify me" for an upcoming course. Idempotent: signing up twice is a no-op. */
export async function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const { topic, email, website } = await readJson(request, bodySchema);
    if (website) return Response.json({ ok: true }); // a bot filled the honeypot: pretend it worked
    const viewer = await getViewer();
    const { error } = await createAdminClient()
      .from("course_waitlist")
      .upsert({ topic, email: email.trim().toLowerCase(), user_id: viewer?.user.id ?? null }, { onConflict: "topic,email", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
    return Response.json({ ok: true });
  });
}
