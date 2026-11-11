import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { FREE_SECTIONS_PER_COURSE, canViewItem, freeSectionIds, isFreeItem } from "@/lib/free-access";

const sections = [
  { id: "s3", position: 3 },
  { id: "s1", position: 1 },
  { id: "s4", position: 4 },
  { id: "s2", position: 2 },
];

describe("free sections", () => {
  it("frees the first two sections by position, not by array order", () => {
    expect(FREE_SECTIONS_PER_COURSE).toBe(2);
    expect([...freeSectionIds(sections)].sort()).toEqual(["s1", "s2"]);
  });

  it("handles courses with fewer sections than the free count", () => {
    expect([...freeSectionIds([{ id: "only", position: 0 }])]).toEqual(["only"]);
    expect(freeSectionIds([]).size).toBe(0);
  });

  it("marks items in free sections, and Studio previews anywhere, as free", () => {
    const free = freeSectionIds(sections);
    expect(isFreeItem({ section_id: "s2", is_preview: false }, free)).toBe(true);
    expect(isFreeItem({ section_id: "s3", is_preview: false }, free)).toBe(false);
    expect(isFreeItem({ section_id: "s4", is_preview: true }, free)).toBe(true);
  });

  it("matches the SQL mirror in the migration", () => {
    const sql = readFileSync(path.join(process.cwd(), "supabase/migrations/20261111000000_free_sections_plans_waitlist.sql"), "utf8");
    expect(sql).toMatch(new RegExp(`order by s\\.position\\s+limit ${FREE_SECTIONS_PER_COURSE}`));
  });
});

describe("canViewItem", () => {
  const base = { isStaff: false, published: true, signedIn: true, free: false, hasAccess: false };

  it("lets a signed-in learner open free items without paying", () => {
    expect(canViewItem({ ...base, free: true })).toBe(true);
  });

  it("keeps paid items locked without access", () => {
    expect(canViewItem(base)).toBe(false);
  });

  it("requires a sign-in even for free items", () => {
    expect(canViewItem({ ...base, signedIn: false, free: true })).toBe(false);
  });

  it("opens everything with course access", () => {
    expect(canViewItem({ ...base, hasAccess: true })).toBe(true);
  });

  it("hides unpublished courses from everyone but staff", () => {
    expect(canViewItem({ ...base, published: false, free: true, hasAccess: true })).toBe(false);
    expect(canViewItem({ ...base, published: false, isStaff: true })).toBe(true);
  });
});
