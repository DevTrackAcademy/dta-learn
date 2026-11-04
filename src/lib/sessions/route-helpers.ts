import "server-only";
import { z } from "zod";
import { getViewer, type Viewer } from "@/lib/auth";
import { loadItemForViewer } from "@/lib/access";
import { HttpError, assertSameOrigin } from "@/lib/http";
import { loadSession, type LoadedSession } from "@/lib/sessions/server";
import type { Scene } from "@/lib/sessions/schema";
import type { Item } from "@/lib/types";

export interface SessionContext {
  viewer: Viewer;
  item: Item;
  session: LoadedSession;
  /** Progress is saved only for enrolled learners; previews and staff run without saving. */
  persist: boolean;
}

/** Shared checks for /api/sessions/<itemId>/… (same pattern as /api/items/<id>/complete). */
export async function sessionGate(request: Request, itemId: string, opts: { requireEnrollment: boolean }): Promise<SessionContext> {
  assertSameOrigin(request);
  const viewer = await getViewer();
  if (!viewer) throw new HttpError(401, "Sign in required");
  if (!z.uuid().safeParse(itemId).success) throw new HttpError(404, "Item not found");
  const loaded = await loadItemForViewer(viewer, itemId);
  if (!loaded || !loaded.canView) throw new HttpError(404, "Item not found");
  if (loaded.item.kind !== "session") throw new HttpError(400, "This item isn't an interactive session");
  const session = await loadSession(itemId);
  if (!session) throw new HttpError(404, "This session has no content yet");
  const persist = loaded.access.enrolled;
  if (opts.requireEnrollment && !persist) throw new HttpError(403, "Enroll in the course to track progress");
  return { viewer, item: loaded.item, session, persist };
}

export function findScene(session: LoadedSession, sceneId: string): Scene {
  const scene = session.scenes.find((s) => s.id === sceneId);
  if (!scene) throw new HttpError(404, "Scene not found. The session may have changed; reload the page.");
  return scene;
}

export const sceneIdSchema = z.string().min(1).max(40);
