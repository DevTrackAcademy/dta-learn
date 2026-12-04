import { z } from "zod";
import { emailDomain } from "@/lib/promotions";

/**
 * Student verification: shared by the learner form and the server action.
 * The applicant must be signed in with their college email (verified by the
 * magic link or OAuth); personal mailboxes can't prove student status.
 */

const PERSONAL_EMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.in", "ymail.com", "rediffmail.com",
  "outlook.com", "outlook.in", "hotmail.com", "live.com", "msn.com", "icloud.com", "me.com", "mac.com",
  "aol.com", "proton.me", "protonmail.com", "pm.me", "zoho.com", "zohomail.in", "gmx.com", "gmx.net",
  "mail.com", "yandex.com", "yandex.ru", "tutanota.com", "tuta.io", "fastmail.com", "hey.com",
  "duck.com", "qq.com", "163.com", "126.com", "users.noreply.github.com",
]);

export function isPersonalEmail(email: string | null | undefined): boolean {
  const d = emailDomain(email);
  return !d || PERSONAL_EMAIL_DOMAINS.has(d) || [...PERSONAL_EMAIL_DOMAINS].some((p) => d.endsWith(`.${p}`));
}

/** "+91 98765-43210" → "+919876543210". */
export function normalizePhone(input: string): string {
  const trimmed = input.trim();
  return (trimmed.startsWith("+") ? "+" : "") + trimmed.replace(/\D/g, "");
}

export const studentRequestSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your full name").max(120),
  collegeName: z.string().trim().min(2, "Enter your college name").max(200),
  collegeAddress: z.string().trim().min(5, "Enter your college's address").max(500),
  collegeId: z.string().trim().min(2, "Enter your college ID number").max(64),
  phone: z
    .string()
    .transform(normalizePhone)
    .pipe(z.string().regex(/^\+?[0-9]{7,15}$/, "Enter a valid phone number, e.g. +91 98765 43210")),
});
export type StudentRequestInput = z.input<typeof studentRequestSchema>;
