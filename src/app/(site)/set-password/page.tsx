import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { requireViewer } from "@/lib/auth";
import { safeNext } from "@/lib/utils";

export const metadata: Metadata = { title: "Choose a password" };

/** Where the first-time magic link lands: the email is verified, so pick a password once. */
export default async function SetPasswordPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  await requireViewer(`/set-password?next=${encodeURIComponent(next)}`);
  return (
    <AuthShell title="Email verified ✓" subtitle="Choose a password. Next time, sign in with your email and password — no link or code needed.">
      <ResetPasswordForm next={next} submitLabel="Save password and continue" skippable />
    </AuthShell>
  );
}
