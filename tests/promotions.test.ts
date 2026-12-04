import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { addPeriod, emailDomain, emailMatchesDomains, isPromotionLive, normalizeDomain, parseDomainList, periodLabel, promotionStatus } from "@/lib/promotions";

describe("college domains", () => {
  it("normalizes what an admin types", () => {
    expect(normalizeDomain("@IITB.ac.in")).toBe("iitb.ac.in");
    expect(normalizeDomain("  bits-pilani.ac.in. ")).toBe("bits-pilani.ac.in");
    expect(normalizeDomain("student@college.edu")).toBe("college.edu");
    expect(normalizeDomain("college")).toBeNull();
    expect(normalizeDomain("*.edu")).toBeNull();
    expect(normalizeDomain("ex_ample.com")).toBeNull();
  });

  it("parses a pasted list and reports bad entries", () => {
    expect(parseDomainList("@a.edu, @b.ac.in\n@A.EDU  nonsense")).toEqual({ domains: ["a.edu", "b.ac.in"], invalid: ["nonsense"] });
  });

  it("matches the exact domain and its subdomains only", () => {
    const domains = ["iitb.ac.in"];
    expect(emailMatchesDomains("ravi@iitb.ac.in", domains)).toBe(true);
    expect(emailMatchesDomains("Ravi@CSE.IITB.ac.in", domains)).toBe(true);
    expect(emailMatchesDomains("ravi@notiitb.ac.in", domains)).toBe(false);
    expect(emailMatchesDomains("ravi@iitb.ac.in.evil.com", domains)).toBe(false);
    expect(emailMatchesDomains("iitb.ac.in@gmail.com", domains)).toBe(false);
    expect(emailMatchesDomains(null, domains)).toBe(false);
    expect(emailDomain("a@b@c.edu")).toBe("c.edu");
  });
});

describe("promotion window", () => {
  const now = Date.parse("2026-12-04T12:00:00Z");
  const p = { active: true, starts_at: "2026-12-01T00:00:00Z", ends_at: "2026-12-31T00:00:00Z" };

  it("is live only between start and end while active", () => {
    expect(promotionStatus(p, now)).toBe("live");
    expect(isPromotionLive(p, now)).toBe(true);
    expect(promotionStatus({ ...p, starts_at: "2026-12-05T00:00:00Z" }, now)).toBe("scheduled");
    expect(promotionStatus({ ...p, ends_at: "2026-12-04T12:00:00Z" }, now)).toBe("ended");
    expect(promotionStatus({ ...p, active: false }, now)).toBe("paused");
    expect(isPromotionLive({ ...p, active: false }, now)).toBe(false);
  });
});

describe("SQL mirror", () => {
  const sql = readFileSync(path.join(process.cwd(), "supabase/migrations/20261204000000_student_promotions.sql"), "utf8");

  it("requires a verified email, a live window and a domain or subdomain match", () => {
    expect(sql).toMatch(/email_confirmed_at is not null/);
    expect(sql).toMatch(/now\(\) >= p\.starts_at\s+and now\(\) < p\.ends_at/);
    expect(sql).toMatch(/= '\.' \|\| d/);
    expect(sql).toMatch(/or public\.has_promo_access\(p_course\)/);
  });
});

describe("access period from the claim", () => {
  const add = (iso: string, value: number, unit: "days" | "weeks" | "months") => addPeriod(new Date(iso), { value, unit }).toISOString();

  it("counts calendar months from the claim time", () => {
    expect(add("2027-01-01T10:30:00Z", 2, "months")).toBe("2027-03-01T10:30:00.000Z");
    expect(add("2027-11-15T00:00:00Z", 3, "months")).toBe("2028-02-15T00:00:00.000Z");
  });

  it("clamps to the end of shorter months", () => {
    expect(add("2027-01-31T00:00:00Z", 1, "months")).toBe("2027-02-28T00:00:00.000Z");
    expect(add("2028-01-31T00:00:00Z", 1, "months")).toBe("2028-02-29T00:00:00.000Z");
  });

  it("supports days and weeks, and labels periods", () => {
    expect(add("2027-01-01T00:00:00Z", 2, "weeks")).toBe("2027-01-15T00:00:00.000Z");
    expect(add("2027-01-01T00:00:00Z", 45, "days")).toBe("2027-02-15T00:00:00.000Z");
    expect(periodLabel({ value: 1, unit: "months" })).toBe("1 month");
    expect(periodLabel({ value: 2, unit: "weeks" })).toBe("2 weeks");
  });
});
