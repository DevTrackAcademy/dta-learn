import { z } from "zod";
import { HttpError, handle, readJson } from "@/lib/http";
import { logEvent } from "@/lib/events";
import { gradeCheck, sceneReducers } from "@/lib/sessions/schema";
import { updateSessionProgress, withScene } from "@/lib/sessions/server";
import { findScene, sceneIdSchema, sessionGate } from "@/lib/sessions/route-helpers";

/**
 * Grade a `check` scene on the server (the answer key never reaches the
 * browser). Returns whether it's right and the author's feedback for the
 * choice. The correct options are only revealed once the learner gets there.
 * Previews (not enrolled) are graded but not saved.
 */
const body = z.object({ scene_id: sceneIdSchema, answer: z.array(z.string().max(500)).max(10) });

export async function POST(request: Request, { params }: { params: Promise<{ itemId: string }> }) {
  return handle(async () => {
    const { itemId } = await params;
    const { viewer, item, session, persist } = await sessionGate(request, itemId, { requireEnrollment: false });
    const input = await readJson(request, body);
    const scene = findScene(session, input.scene_id);
    if (scene.type !== "check") throw new HttpError(400, "This scene isn't a question");
    if (!input.answer.some((a) => a.trim())) throw new HttpError(400, "Choose an answer first");

    const result = gradeCheck(scene, input.answer);
    let states = null;
    if (persist) {
      const next = await updateSessionProgress(viewer.user.id, item, (p) => {
        let st = sceneReducers.attempt(p.states[scene.id], { outcome: result.outcome, correct: result.correct });
        if (result.correct) st = sceneReducers.complete(st);
        return { states: withScene(p.states, scene.id, st) };
      });
      states = next.states;
      await logEvent({ actorId: viewer.user.id, verb: "attempted", objectType: "session", objectId: item.id, result: { scene: scene.id, outcome: result.outcome, correct: result.correct } });
    }
    return Response.json({ ...result, states });
  });
}
