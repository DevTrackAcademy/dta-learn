import { HttpError, handle } from "@/lib/http";
import { completeItem } from "@/lib/progress";
import { isSessionComplete, scenesToFinish, sessionScore } from "@/lib/sessions/schema";
import { loadSessionProgress, updateSessionProgress } from "@/lib/sessions/server";
import { sessionGate } from "@/lib/sessions/route-helpers";

/**
 * Finish an interactive session. The completion rule is checked against the
 * scene states stored on the server, then the item is completed through the
 * same completeItem() as articles, labs and quizzes, so course progress,
 * course completion and certificates work unchanged.
 *
 * Evidence: "server" when every scene that has to be finished is graded or
 * read on the server (check / explain); "client" when a hands-on animation
 * reported it (same trust level as terminal labs).
 */
export async function POST(request: Request, { params }: { params: Promise<{ itemId: string }> }) {
  return handle(async () => {
    const { itemId } = await params;
    const { viewer, item, session } = await sessionGate(request, itemId, { requireEnrollment: true });
    const progress = await loadSessionProgress(viewer.user.id, item.id);
    if (!isSessionComplete(session.scenes, session.settings, progress.states)) {
      throw new HttpError(409, "Finish the remaining scenes first.");
    }
    const evidence = scenesToFinish(session.scenes, session.settings).every((s) => s.type !== "interactive") ? "server" : "client";
    const score = sessionScore(session.scenes, progress.states);
    const outcome = await completeItem(viewer.user.id, item, { evidence, score });
    if (!progress.completedAt) await updateSessionProgress(viewer.user.id, item, () => ({ completedAt: new Date().toISOString() }));
    return Response.json({ ...outcome, score });
  });
}
