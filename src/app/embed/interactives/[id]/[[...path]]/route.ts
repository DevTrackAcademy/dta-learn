import { createAdminClient } from "@/lib/supabase/server";
import { getObject } from "@/lib/s3";
import { serverEnv } from "@/lib/env";
import { buildCodeDocument, bundleContentType, filePathSchema, injectBridge } from "@/lib/interactives/document";
import type { Interactive, InteractiveVersion } from "@/lib/types";

/**
 * Serves interactive animations into article iframes (sandbox="allow-scripts",
 * so the page runs on an opaque origin and can't reach the app's cookies or DOM).
 *
 *   /embed/interactives/<id>                 → 302 to the current version's entry page
 *   /embed/interactives/<id>/v<n>/<path>     → one file of version n (immutable, cached for a year)
 *   /embed/interactives/<id>?bridge=2        → same, under v<n>-b2/: interactive sessions use this so a
 *                                              copy cached before bridge v2 shipped is never reused
 *
 * `code` versions render their entry page as one self-contained document.
 * `bundle` versions stream files from S3; HTML pages get the props bridge injected.
 * Animations are teaching material, not gated content: anyone with the link can load one.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IMMUTABLE = "public, max-age=31536000, immutable";

// The frame's origin is "null", so module scripts, fonts and fetch() back to
// this route are cross-origin requests.
const BASE_HEADERS = { "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff" };

export async function GET(request: Request, { params }: { params: Promise<{ id: string; path?: string[] }> }) {
  const { id, path = [] } = await params;
  if (!UUID.test(id)) return unavailable();
  const admin = createAdminClient();

  if (!path.length) {
    const { data: interactive } = await admin.from("interactives").select("id, current_version_id").eq("id", id).maybeSingle<Pick<Interactive, "id" | "current_version_id">>();
    if (!interactive?.current_version_id) return unavailable();
    const { data: v } = await admin.from("interactive_versions").select("version, entry").eq("id", interactive.current_version_id).maybeSingle<Pick<InteractiveVersion, "version" | "entry">>();
    if (!v) return unavailable();
    return new Response(null, {
      status: 302,
      headers: {
        ...BASE_HEADERS,
        Location: `/embed/interactives/${id}/v${v.version}${bridgeSuffix(request)}/${v.entry.split("/").map(encodeURIComponent).join("/")}`,
        "Cache-Control": "no-store",
      },
    });
  }

  const n = /^v(\d{1,6})(?:-b2)?$/.exec(path[0])?.[1];
  if (!n) return unavailable();
  const [{ data: interactive }, { data: v }] = await Promise.all([
    admin.from("interactives").select("kind").eq("id", id).maybeSingle<Pick<Interactive, "kind">>(),
    admin.from("interactive_versions").select("*").eq("interactive_id", id).eq("version", Number(n)).maybeSingle<InteractiveVersion>(),
  ]);
  if (!interactive || !v) return unavailable();
  const filePath = path.length > 1 ? path.slice(1).join("/") : v.entry;
  if (!filePathSchema.safeParse(filePath).success) return unavailable(404, "Not found");

  if (interactive.kind === "code") {
    // Everything a code page links to is inlined, so only its HTML pages are served.
    if (!v.files?.some((f) => f.path === filePath) || !/\.html?$/i.test(filePath)) return unavailable(404, "Not found");
    const html = buildCodeDocument({ files: v.files, entry: filePath, packages: v.packages, tailwind: v.tailwind, default_props: v.default_props });
    return new Response(html, { headers: { ...BASE_HEADERS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": IMMUTABLE } });
  }

  if (!v.storage_prefix || !serverEnv.s3Configured()) return unavailable();
  const listed = v.manifest?.find((f) => f.path === filePath);
  const type = bundleContentType(filePath);
  if (!listed || !type) return unavailable(404, "Not found");
  const object = await getObject(`${v.storage_prefix}${filePath}`);
  if (!object) return unavailable(404, "Not found");

  if (type.startsWith("text/html")) {
    const html = injectBridge(await new Response(object.body).text(), v.default_props);
    return new Response(html, { headers: { ...BASE_HEADERS, "Content-Type": type, "Cache-Control": IMMUTABLE } });
  }
  const headers: Record<string, string> = { ...BASE_HEADERS, "Content-Type": type, "Cache-Control": IMMUTABLE };
  if (object.contentLength != null) headers["Content-Length"] = String(object.contentLength);
  if (object.etag) headers.ETag = object.etag;
  return new Response(object.body, { headers });
}

/** "?bridge=2" → "-b2": a separate cache key for documents served with bridge v2. */
function bridgeSuffix(request: Request): string {
  return new URL(request.url).searchParams.get("bridge") === "2" ? "-b2" : "";
}

function unavailable(status = 404, message = "This animation isn't available. It may have been removed or not published yet.") {
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;display:grid;place-items:center;min-height:100vh;font:600 14px system-ui,sans-serif;color:#1b1b2f;background:#fde2e4;text-align:center;padding:1rem;box-sizing:border-box">${message}</body>`;
  return new Response(html, { status, headers: { ...BASE_HEADERS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
