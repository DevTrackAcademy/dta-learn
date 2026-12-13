/**
 * Links to the rest of DevTrackAcademy, plus the static marketing facts the
 * public pages share. Kept in one place so every page says the same thing.
 */

const MAIN_SITE = (process.env.NEXT_PUBLIC_MAIN_SITE_URL ?? "https://www.devtrackacademy.tech").replace(/\/+$/, "");
const INTERVIEW_SITE = (process.env.NEXT_PUBLIC_INTERVIEW_URL ?? "https://interview.devtrackacademy.tech").replace(/\/+$/, "");

export const SUPPORT_EMAIL = "support@devtrackacademy.com";

/** Legal pages live on the main site and cover every DevTrackAcademy product. */
export const LEGAL_LINKS = {
  terms: `${MAIN_SITE}/terms`,
  privacy: `${MAIN_SITE}/privacy`,
  refund: `${MAIN_SITE}/refund`,
} as const;

export const INTERVIEW_URL = INTERVIEW_SITE;

/** The DevTrackAcademy family of sites, for the footer catalog. */
export const DTA_SITES = [
  { label: "Main website", href: process.env.NEXT_PUBLIC_MAIN_SITE_HOME ?? "https://devtrackacademy.tech/" },
  { label: "Workshops", href: process.env.NEXT_PUBLIC_WORKSHOPS_URL ?? "https://workshop.devtrackacademy.tech/" },
  { label: "Interview platform", href: `${INTERVIEW_SITE}/` },
] as const;

/** The AI mock interview that matches a course, for course pages and completion. */
export function interviewFor(course: { tags: string[] }): { label: string; href: string } {
  if (course.tags.includes("system-design")) return { label: "system design interview", href: INTERVIEW_SITE };
  if (course.tags.some((t) => t === "git" || t === "github")) return { label: "Git & GitHub interview", href: INTERVIEW_SITE };
  return { label: "technical interview", href: INTERVIEW_SITE };
}

/** Languages the coding-lab editor and compile service run. */
export const CODING_LANGUAGES = ["Python", "Java", "C / C++", "Go", "Rust", "JavaScript", "SQL"] as const;

/** Real lab outputs from the published courses (lab slugs in labs/). */
export const SHOWCASE_LABS: { title: string; text: string; course: string; courseSlug: string; runtime: "compile" | "terminal" | "web" }[] = [
  { title: "Load balancer", text: "Round robin, health checks and least connections.", course: "System Design Foundations", courseSlug: "system-design-foundations", runtime: "compile" },
  { title: "LRU cache with TTLs", text: "LRU eviction, TTL expiry and invalidate-on-write.", course: "System Design Foundations", courseSlug: "system-design-foundations", runtime: "compile" },
  { title: "Token-bucket rate limiter", text: "Bursts, per-client buckets and Retry-After.", course: "System Design Foundations", courseSlug: "system-design-foundations", runtime: "compile" },
  { title: "Idempotent queue worker", text: "Drops duplicates, retries and parks poison messages.", course: "System Design Foundations", courseSlug: "system-design-foundations", runtime: "compile" },
  { title: "URL shortener", text: "Base62 codes, idempotent shortening and custom aliases.", course: "System Design Foundations", courseSlug: "system-design-foundations", runtime: "compile" },
  { title: "GitHub Flow capstone", text: "Clone, branch, fix, push and merge a real bug fix.", course: "GitHub Foundations", courseSlug: "github-foundations", runtime: "terminal" },
  { title: "GitHub Pages portfolio", text: "A two-page static site with a dark-mode toggle.", course: "GitHub Foundations", courseSlug: "github-foundations", runtime: "web" },
];

/** Courses in the works. `topic` is the waitlist key (course_waitlist.topic). */
export const COMING_NEXT: { topic: string; title: string; text: string }[] = [
  { topic: "frontend-react", title: "Frontend & React", text: "Components, state and data fetching, built in live web labs." },
  { topic: "dsa", title: "DSA with complexity analysis", text: "Core data structures and algorithms, with the Big-O behind each one." },
  { topic: "sql", title: "SQL", text: "Queries, joins, indexes and transactions, graded on hidden datasets." },
  { topic: "docker-linux", title: "Docker & Linux", text: "Shell, processes, images and containers in a real terminal." },
];

export const COMING_NEXT_TOPICS = COMING_NEXT.map((c) => c.topic);
