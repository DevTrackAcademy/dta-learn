/**
 * Seeded challenges (design §6, trust model). The server issues a random
 * seed per attempt; the dataset is generated from it by a pure function and
 * written into the learner's VM; the learner analyses it in the terminal and
 * submits the answer in a form; the server recomputes the expected answer
 * from the same seed. A classmate's answer is useless because seeds differ.
 */

export interface ChallengeInstance {
  prompt: string;
  files: { path: string; content: string }[];
  answer: string;
  answerHint: string; // e.g. "a whole number"
}

type Generator = (rand: () => number) => ChallengeInstance;

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(rand: () => number, arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const int = (rand: () => number, min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

function ip(rand: () => number): string {
  return `${pick(rand, [10, 172, 192, 203])}.${int(rand, 0, 255)}.${int(rand, 0, 255)}.${int(rand, 1, 254)}`;
}

function timestamp(base: number, offsetSec: number): string {
  const d = new Date(base + offsetSec * 1000);
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()];
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${mon} ${String(d.getUTCDate()).padStart(2, " ")} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

const generators: Record<string, Generator> = {
  /** Count failed SSH logins for one user in an auth.log. */
  "failed-logins": (rand) => {
    const users = ["admin", "root", "deploy", "ubuntu", "postgres", "git", "alice", "bob"];
    const target = pick(rand, ["admin", "deploy", "postgres"]);
    const base = Date.UTC(2026, 8, 14, 6, 0, 0);
    const lines: string[] = [];
    let failedForTarget = 0;
    let t = 0;
    const total = int(rand, 220, 320);
    for (let i = 0; i < total; i++) {
      t += int(rand, 1, 90);
      const user = rand() < 0.35 ? target : pick(rand, users);
      const pid = int(rand, 1000, 65000);
      const host = ip(rand);
      const port = int(rand, 30000, 65000);
      const failed = rand() < 0.6;
      if (failed && user === target) failedForTarget++;
      lines.push(
        failed
          ? `${timestamp(base, t)} sandbox sshd[${pid}]: Failed password for ${user} from ${host} port ${port} ssh2`
          : `${timestamp(base, t)} sandbox sshd[${pid}]: Accepted password for ${user} from ${host} port ${port} ssh2`,
      );
      if (rand() < 0.15) lines.push(`${timestamp(base, t)} sandbox CRON[${pid + 1}]: pam_unix(cron:session): session opened for user root`);
      // Decoys: "invalid user" lines mention the target but are not "Failed password for <target>"
      if (rand() < 0.05) lines.push(`${timestamp(base, t)} sandbox sshd[${pid}]: Invalid user ${target}x from ${host} port ${port}`);
    }
    return {
      prompt: `How many **failed password** attempts were made for the user \`${target}\` in \`~/logs/auth.log\`?`,
      files: [{ path: "~/logs/auth.log", content: lines.join("\n") + "\n" }],
      answer: String(failedForTarget),
      answerHint: "a whole number",
    };
  },

  /** Find the IP address with the most requests in an access log. */
  "top-ip": (rand) => {
    const ips = Array.from({ length: 12 }, () => ip(rand));
    const weights = ips.map(() => rand());
    const winner = int(rand, 0, ips.length - 1);
    weights[winner] += 1.2;
    const sum = weights.reduce((a, b) => a + b, 0);
    const paths = ["/", "/login", "/api/courses", "/api/progress", "/static/app.js", "/favicon.ico", "/dashboard"];
    const counts = new Map<string, number>();
    const lines: string[] = [];
    const total = int(rand, 400, 600);
    for (let i = 0; i < total; i++) {
      let r = rand() * sum;
      let idx = 0;
      while (r > weights[idx] && idx < ips.length - 1) r -= weights[idx++];
      const addr = ips[idx];
      counts.set(addr, (counts.get(addr) ?? 0) + 1);
      const status = pick(rand, [200, 200, 200, 304, 404, 500]);
      lines.push(`${addr} - - [14/Sep/2026:${String(int(rand, 0, 23)).padStart(2, "0")}:${String(int(rand, 0, 59)).padStart(2, "0")}:00 +0000] "GET ${pick(rand, paths)} HTTP/1.1" ${status} ${int(rand, 200, 9000)}`);
    }
    // Ties are possible in theory; resolve to the lexicographically smallest of the top IPs.
    const max = Math.max(...counts.values());
    const top = [...counts.entries()].filter(([, c]) => c === max).map(([a]) => a).sort()[0];
    return {
      prompt: "Which IP address made the **most requests** in `~/logs/access.log`?",
      files: [{ path: "~/logs/access.log", content: lines.join("\n") + "\n" }],
      answer: top,
      answerHint: "an IPv4 address",
    };
  },

  // ── Linux Foundations capstone (labs/oncall-disk-hog)

  /**
   * One clearly largest file hidden among 14 files in ~/disk. The other 13
   * have distinct sizes of 2–20 KB; the hog is 2.5–4x the next biggest, so
   * `du`'s block rounding can never make it tie.
   */
  "disk-hog": (rand) => {
    const dirs = ["projects/site", "projects/api", "downloads", "backups", "cache/thumbs", "music/live", "videos/raw"];
    const names = ["data.bin", "dump.sql", "archive.tar", "frames.raw", "notes.log", "build.cache", "track.wav", "export.json", "old.iso", "session.dat"];
    const used = new Set<string>();
    const path = () => {
      let rel: string;
      do rel = `${pick(rand, dirs)}/${pick(rand, names)}`;
      while (used.has(rel));
      used.add(rel);
      return rel;
    };
    const sizes = Array.from({ length: 13 }, (_, i) => 2048 + i * 1500 + int(rand, 0, 900));
    const hog = { rel: path(), size: Math.round(Math.max(...sizes) * (2.5 + rand() * 1.5)) };
    const files = sizes.map((size) => ({ rel: path(), size }));
    files.splice(int(rand, 0, files.length), 0, hog);
    return {
      prompt: "A disk alert fired. Which single **file** under `~/disk` is the largest? Answer with its path relative to `~/disk`, for example `backups/dump.sql`.",
      files: files.map((f) => ({ path: `~/disk/${f.rel}`, content: "x".repeat(f.size - 1) + "\n" })),
      answer: hog.rel,
      answerHint: "a path relative to ~/disk, like backups/dump.sql",
    };
  },

  // ── System design: observability (labs/sd1-latency-detective). Log format, one request per line:
  //    <ISO time> <method> <path> <status> <duration_ms>

  /** p95 latency of one endpoint, nearest-rank method. */
  "p95-latency": (rand) => {
    const endpoints = ["/api/orders", "/api/menu", "/api/search", "/api/cart", "/api/profile"];
    const target = pick(rand, ["/api/orders", "/api/search", "/api/cart"]);
    const base = Date.UTC(2026, 8, 14, 13, 0, 0);
    const lines: string[] = [];
    const durations: number[] = [];
    let t = 0;
    const total = int(rand, 260, 340);
    for (let i = 0; i < total; i++) {
      t += int(rand, 1, 12);
      const path = rand() < 0.4 ? target : pick(rand, endpoints);
      // Mostly fast, with a long tail: what real latency looks like.
      const slow = rand() < 0.08;
      const ms = slow ? int(rand, 400, 2500) : int(rand, 15, 220);
      const status = rand() < 0.03 ? 500 : 200;
      if (path === target) durations.push(ms);
      lines.push(`${isoTime(base, t)} GET ${path} ${status} ${ms}`);
    }
    durations.sort((a, b) => a - b);
    const p95 = durations[Math.ceil(0.95 * durations.length) - 1];
    return {
      prompt: `What is the **p95 latency** (in ms) of \`GET ${target}\` in \`~/logs/latency.log\`? Use the nearest-rank method: sort that endpoint's durations from smallest to largest; p95 is the value at position ⌈0.95 × n⌉, counting from 1.`,
      files: [{ path: "~/logs/latency.log", content: lines.join("\n") + "\n" }],
      answer: String(p95),
      answerHint: "a whole number of milliseconds",
    };
  },

  /** Successful requests to one endpoint that breached a latency threshold. */
  "slow-requests": (rand) => {
    const endpoints = ["/api/checkout", "/api/orders", "/api/menu", "/api/track"];
    const threshold = pick(rand, [500, 800, 1000]);
    const base = Date.UTC(2026, 8, 14, 19, 0, 0);
    const lines: string[] = [];
    let count = 0;
    let t = 0;
    const total = int(rand, 240, 320);
    for (let i = 0; i < total; i++) {
      t += int(rand, 1, 15);
      const path = rand() < 0.45 ? "/api/checkout" : pick(rand, endpoints);
      const ms = rand() < 0.25 ? int(rand, threshold - 150, threshold + 900) : int(rand, 40, threshold - 1);
      const status = pick(rand, [200, 200, 200, 200, 201, 502, 504]);
      // Exactly at the threshold is not "more than": a deliberate edge case.
      const dur = rand() < 0.04 ? threshold : ms;
      if (path === "/api/checkout" && status < 300 && dur > threshold) count++;
      lines.push(`${isoTime(base, t)} POST ${path} ${status} ${dur}`);
    }
    return {
      prompt: `How many **successful** (2xx) requests to \`/api/checkout\` in \`~/logs/checkout.log\` took **more than ${threshold} ms**?`,
      files: [{ path: "~/logs/checkout.log", content: lines.join("\n") + "\n" }],
      answer: String(count),
      answerHint: "a whole number",
    };
  },

  /** The minute with the most server errors during an incident. */
  "error-burst": (rand) => {
    const endpoints = ["/api/orders", "/api/menu", "/api/pay", "/api/track", "/api/search"];
    const base = Date.UTC(2026, 8, 14, 20, 0, 0);
    const burstMinute = int(rand, 8, 50);
    const lines: string[] = [];
    const perMinute = new Map<string, number>();
    let t = 0;
    while (t < 3600) {
      t += int(rand, 2, 14);
      if (t >= 3600) break;
      const minute = Math.floor(t / 60);
      const inBurst = minute === burstMinute || (minute === burstMinute + 1 && rand() < 0.5);
      const errorRate = inBurst ? 0.55 : 0.04;
      const status = rand() < errorRate ? pick(rand, [500, 502, 503]) : pick(rand, [200, 200, 201, 304, 404]);
      const stamp = isoTime(base, t);
      if (status >= 500) {
        const key = stamp.slice(11, 16);
        perMinute.set(key, (perMinute.get(key) ?? 0) + 1);
      }
      lines.push(`${stamp} GET ${pick(rand, endpoints)} ${status} ${int(rand, 20, 900)}`);
    }
    const max = Math.max(...perMinute.values());
    const top = [...perMinute.entries()].filter(([, c]) => c === max).map(([m]) => m).sort()[0];
    return {
      prompt: "During tonight's incident, in which **minute** did the most **5xx** responses happen in `~/logs/errors.log`? Answer as `HH:MM` (UTC, as written in the log).",
      files: [{ path: "~/logs/errors.log", content: lines.join("\n") + "\n" }],
      answer: top,
      answerHint: "a time like 20:15",
    };
  },
};

function isoTime(base: number, offsetSec: number): string {
  return new Date(base + offsetSec * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
}

export const CHALLENGE_GENERATORS = Object.keys(generators);

export function generateChallenge(generator: string, seed: string): ChallengeInstance | null {
  const g = generators[generator];
  if (!g) return null;
  return g(mulberry32(fnv1a(`${generator}:${seed}`)));
}

export function normalizeAnswer(a: string): string {
  return (
    a
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      // disk-hog: accept a full or ./-prefixed path as well as the relative one
      .replace(/^(?:\/home\/user\/disk\/|~\/disk\/|\.\/)/, "")
  );
}
