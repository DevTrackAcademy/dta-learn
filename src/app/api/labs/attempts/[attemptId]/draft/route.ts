import { z } from "zod";
import { HttpError, handle, readJson } from "@/lib/http";
import { attemptContext } from "@/lib/labs/route-helpers";
import { sanitizeFiles } from "@/lib/compile/service";
import { sanitizeWebFiles } from "@/lib/labs/server";
import { createAdminClient } from "@/lib/supabase/server";
import type { CompileLabSpec, WebLabSpec } from "@/lib/labs/spec";

const bodySchema = z.object({
  files: z.array(z.object({ path: z.string().max(200), content: z.string() })).max(50),
});

/** Autosave editor files (compile and web labs; the client calls this every 5 s while dirty). */
export async function PUT(request: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  return handle(async () => {
    const { attempt, version } = await attemptContext(request, (await params).attemptId);
    if (version.runtime_type === "terminal") throw new HttpError(400, "Terminal labs don't keep a draft");
    const { files } = await readJson(request, bodySchema);
    if (version.runtime_type === "web") {
      const clean = sanitizeWebFiles(version.spec as WebLabSpec, files);
      await createAdminClient().from("lab_attempts").update({ draft: { files: clean } }).eq("id", attempt.id);
      return Response.json({ ok: true, savedAt: new Date().toISOString() });
    }
    const spec = version.spec as CompileLabSpec;
    const editable = new Set(spec.files.filter((f) => f.editable).map((f) => f.path));
    const clean = sanitizeFiles(spec, files).filter((f) => editable.has(f.path));
    await createAdminClient().from("lab_attempts").update({ draft: { files: clean } }).eq("id", attempt.id);
    return Response.json({ ok: true, savedAt: new Date().toISOString() });
  });
}
