/**
 * Student promotions: pure helpers shared by Studio and the access check.
 * The SQL mirror is public.email_domain_matches() / public.has_promo_access()
 * in supabase/migrations/20261204000000_student_promotions.sql.
 */

export interface PromotionWindow {
  active: boolean;
  starts_at: string;
  ends_at: string;
}

export type PromotionStatus = "live" | "scheduled" | "ended" | "paused";

const DOMAIN_RE = /^(?=.{3,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** "@IITB.ac.in", " iitb.ac.in " → "iitb.ac.in"; null when it isn't a domain. */
export function normalizeDomain(input: string): string | null {
  const d = input.trim().toLowerCase().replace(/^.*@/, "").replace(/\.$/, "");
  return DOMAIN_RE.test(d) ? d : null;
}

/** Split a pasted list (commas, spaces or new lines) into unique domains, plus the entries that aren't domains. */
export function parseDomainList(text: string): { domains: string[]; invalid: string[] } {
  const domains = new Set<string>();
  const invalid: string[] = [];
  for (const raw of text.split(/[\s,;]+/)) {
    if (!raw) continue;
    const d = normalizeDomain(raw);
    if (d) domains.add(d);
    else invalid.push(raw);
  }
  return { domains: [...domains], invalid };
}

export function emailDomain(email: string | null | undefined): string | null {
  const at = (email ?? "").lastIndexOf("@");
  return at > 0 ? email!.slice(at + 1).toLowerCase() : null;
}

/** Exact domain or any subdomain: "cse.iitb.ac.in" matches "iitb.ac.in"; "notiitb.ac.in" does not. */
export function emailMatchesDomains(email: string | null | undefined, domains: readonly string[]): boolean {
  const host = emailDomain(email);
  if (!host) return false;
  return domains.some((d) => host === d || host.endsWith(`.${d}`));
}

export function promotionStatus(p: PromotionWindow, now: number = Date.now()): PromotionStatus {
  if (now >= new Date(p.ends_at).getTime()) return "ended";
  if (!p.active) return "paused";
  if (now < new Date(p.starts_at).getTime()) return "scheduled";
  return "live";
}

export function isPromotionLive(p: PromotionWindow, now: number = Date.now()): boolean {
  return promotionStatus(p, now) === "live";
}

// ── Access period counted from the claim ─────────────────────────────────────
export const PERIOD_UNITS = ["days", "weeks", "months"] as const;
export type PeriodUnit = (typeof PERIOD_UNITS)[number];

export interface AccessPeriod {
  value: number;
  unit: PeriodUnit;
}

/** Row columns → period, or null for "until a fixed date". */
export function periodOf(row: { access_period_value: number | null; access_period_unit: string | null }): AccessPeriod | null {
  return row.access_period_value && PERIOD_UNITS.includes(row.access_period_unit as PeriodUnit)
    ? { value: row.access_period_value, unit: row.access_period_unit as PeriodUnit }
    : null;
}

/**
 * Claim time + period. Months are calendar months, clamped to the last day:
 * 1 Jan + 2 months = 1 Mar; 31 Jan + 1 month = 28/29 Feb.
 */
export function addPeriod(from: Date, period: AccessPeriod): Date {
  const d = new Date(from.getTime());
  if (period.unit === "days") d.setUTCDate(d.getUTCDate() + period.value);
  else if (period.unit === "weeks") d.setUTCDate(d.getUTCDate() + period.value * 7);
  else {
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + period.value);
    const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, lastDay));
  }
  return d;
}

export function periodLabel(period: AccessPeriod): string {
  const unit = period.value === 1 ? period.unit.slice(0, -1) : period.unit;
  return `${period.value} ${unit}`;
}
