/**
 * The free tier: the first sections of every course are open to any
 * signed-in learner, including their labs and quizzes. Pure functions only,
 * so the rule can be unit-tested and shared by server code and pages.
 *
 * The database mirrors this rule in public.is_free_section_item()
 * (supabase/migrations/20261111000000_free_sections_plans_waitlist.sql).
 * Change both together.
 */

/** How many leading sections of each course are free. */
export const FREE_SECTIONS_PER_COURSE = 2;

/** Ids of a course's free sections: the first N by position. */
export function freeSectionIds(sections: { id: string; position: number }[], count = FREE_SECTIONS_PER_COURSE): Set<string> {
  return new Set(
    [...sections]
      .sort((a, b) => a.position - b.position)
      .slice(0, Math.max(0, count))
      .map((s) => s.id),
  );
}

/** An item is free if it sits in a free section, or is flagged as a preview in the Studio. */
export function isFreeItem(item: { section_id: string; is_preview: boolean }, freeIds: Set<string>): boolean {
  return item.is_preview || freeIds.has(item.section_id);
}

/**
 * The single "may this viewer open this item" decision.
 * Staff see everything; nobody sees unpublished courses otherwise; free items
 * need a sign-in (so progress, labs and quizzes have an owner); everything
 * else needs course access (free course + enrollment, or an entitlement).
 */
export function canViewItem(input: { isStaff: boolean; published: boolean; signedIn: boolean; free: boolean; hasAccess: boolean }): boolean {
  if (input.isStaff) return true;
  if (!input.published) return false;
  if (input.hasAccess) return true;
  return input.free && input.signedIn;
}
