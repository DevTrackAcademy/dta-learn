import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requestOrigin } from "@/lib/http";
import { safeNext } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  // Optional same-site "next" field, e.g. to switch to a college email account.
  const form = await request.formData().catch(() => null);
  const next = safeNext(form?.get("next") as string | null, "/");
  return NextResponse.redirect(new URL(next, requestOrigin(request)), { status: 303 });
}
