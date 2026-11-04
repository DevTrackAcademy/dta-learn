import { KIT_CSS, KIT_FILES, KIT_JS, KIT_VERSION } from "@/lib/interactives/kit";

/**
 * The optional session kit for uploaded animation builds:
 *   /embed/kit/v1/dta-kit.js   and   /embed/kit/v1/dta-kit.css
 * Studio-written animations get the same files inlined instead (see withKitFiles).
 * Animation frames run on an opaque origin, so these are served with open CORS.
 */
const HEADERS = { "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=3600" };

export async function GET(_request: Request, { params }: { params: Promise<{ version: string; file: string }> }) {
  const { version, file } = await params;
  if (version !== KIT_VERSION) return new Response("Not found", { status: 404, headers: HEADERS });
  if (file === KIT_FILES.js) return new Response(KIT_JS, { headers: { ...HEADERS, "Content-Type": "text/javascript; charset=utf-8" } });
  if (file === KIT_FILES.css) return new Response(KIT_CSS, { headers: { ...HEADERS, "Content-Type": "text/css; charset=utf-8" } });
  return new Response("Not found", { status: 404, headers: HEADERS });
}
