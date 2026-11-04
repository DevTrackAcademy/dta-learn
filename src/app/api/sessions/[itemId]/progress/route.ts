import { z } from "zod";
import { HttpError, handle, readJson } from "@/lib/http";
import { SESSION_LIMITS, jsonBytes, sceneReducers } from "@/lib/sessions/schema";
import { updateSessionProgress, withScene } from "@/lib/sessions/server";
import { findScene, sceneIdSchema, sessionGate } from "@/lib/sessions/route-helpers";

/**
 * Save a learner's place and per-scene state in an interactive session.
 *   { op: "seen",     scene_id }          the learner opened a scene (also sets current_scene)
 *   { op: "save",     scene_id, state }   what the animation saved with DTA.session.save()
 *   { op: "hint",     scene_id }          one more hint revealed
 *   { op: "complete", scene_id }          a hands-on scene called DTA.session.complete()
 *   { op: "reset" }                       Replay: clear the scene states (completion is kept)
 */
const body = z.discriminatedUnion("op", [
  z.object({ op: z.literal("seen"), scene_id: sceneIdSchema }),
  z.object({ op: z.literal("save"), scene_id: sceneIdSchema, state: z.unknown() }),
  z.object({ op: z.literal("hint"), scene_id: sceneIdSchema }),
  z.object({ op: z.literal("complete"), scene_id: sceneIdSchema }),
  z.object({ op: z.literal("reset") }),
]);

export async function POST(request: Request, { params }: { params: Promise<{ itemId: string }> }) {
  return handle(async () => {
    const { itemId } = await params;
    const { viewer, item, session } = await sessionGate(request, itemId, { requireEnrollment: true });
    const input = await readJson(request, body);

    const next = await updateSessionProgress(viewer.user.id, item, (p) => {
      if (input.op === "reset") return { states: {}, currentScene: session.scenes[0]?.id ?? null };
      const scene = findScene(session, input.scene_id);
      const cur = p.states[scene.id];
      switch (input.op) {
        case "seen":
          return { currentScene: scene.id, states: withScene(p.states, scene.id, sceneReducers.seen(cur)) };
        case "save":
          if (jsonBytes(input.state) > SESSION_LIMITS.stateBytes) throw new HttpError(413, "Scene state is too large (16 KB max)");
          return { states: withScene(p.states, scene.id, sceneReducers.save(cur, input.state)) };
        case "hint":
          return { states: withScene(p.states, scene.id, sceneReducers.hint(cur, scene.hints.length)) };
        case "complete":
          // Check scenes are completed by /check (graded here); explain scenes by being seen.
          if (scene.type !== "interactive") throw new HttpError(400, "Only hands-on scenes complete this way");
          return { states: withScene(p.states, scene.id, sceneReducers.complete(cur)) };
      }
    });
    return Response.json({ ok: true, states: next.states });
  });
}
