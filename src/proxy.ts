import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase session cookie on every page request so Server
 * Components always see a valid user. Authorization is still enforced in
 * every page, route handler and server action — never only here.
 */
export async function proxy(request: NextRequest) {
  // Email links sent by the old template, built as "<Site URL>/&token_hash=…&type=…"
  // when Supabase fell back to the Site URL: send them to the auth callback.
  const legacy = request.nextUrl.pathname.match(/^\/+&(token_hash=.*)$/);
  if (legacy) {
    const target = request.nextUrl.clone();
    target.pathname = "/auth/callback";
    target.search = `?${legacy[1]}`;
    return NextResponse.redirect(target);
  }

  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  // Do not remove: validates and refreshes the auth token.
  await supabase.auth.getUser();

  return response;
}

// /embed/* serves sandboxed, sessionless iframe content: no session refresh needed.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|embed/|favicon.ico|icon.svg|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
