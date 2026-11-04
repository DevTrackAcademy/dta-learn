import { z } from "zod";
import { HttpError, handle, readJson } from "@/lib/http";
import { logEvent } from "@/lib/events";
import { normalizeOutcome, sceneReducers } from "@/lib/sessions/schema";
import { updateSessionProgress, withScene } from "@/lib/sessions/server";
import { findScene, sceneIdSchema, sessionGate } from "@/lib/sessions/route-helpers";

/**
 * Record what a learner did in a hands-on scene ({ scene_id, outcome, correct },
 * reported by the animation through DTA.session.attempt). Counts the attempt,
 * keeps a short outcome log for the completion screen and Studio insights,
 * and completes the scene when it is set to finish on the first correct attempt.
 */
const body = z.object({ scene_id: sceneIdSchema, outcome: z.string().max(64).default(""), correct: z.boolean() });

export async function POST(request: Request, { params }: { params: Promise<{ itemId: string }> }) {
  return handle(async () => {
    const { itemId } = await params;
    const { viewer, item, session } = await sessionGate(request, itemId, { requireEnrollment: true });
    const input = await readJson(request, body);
    const scene = findScene(session, input.scene_id);
    if (scene.type !== "interactive") throw new HttpError(400, "Only hands-on scenes report attempts");
    const outcome = normalizeOutcome(input.outcome, input.correct);

    const next = await updateSessionProgress(viewer.user.id, item, (p) => {
      let st = sceneReducers.attempt(p.states[scene.id], { outcome, correct: input.correct });
      if (input.correct && scene.complete_on === "correct") st = sceneReducers.complete(st);
      return { states: withScene(p.states, scene.id, st) };
    });
    await logEvent({ actorId: viewer.user.id, verb: "attempted", objectType: "session", objectId: item.id, result: { scene: scene.id, outcome, correct: input.correct } });
    return Response.json({ ok: true, states: next.states });
  });
}
