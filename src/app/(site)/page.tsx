import Link from "next/link";
import { ArrowRight, BookOpenText, Bot, CheckCircle2, Code2, Globe, MousePointerClick, SquareTerminal, Trophy } from "lucide-react";
import { ButtonLink, Chip, Container, Eyebrow } from "@/components/ui";
import { CourseCard } from "@/components/course/course-card";
import { NotifyMeForm } from "@/components/site/notify-me-form";
import { listPublishedCourses } from "@/lib/catalog";
import { getViewer } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { FREE_SECTIONS_PER_COURSE } from "@/lib/free-access";
import { CODING_LANGUAGES, COMING_NEXT, SHOWCASE_LABS } from "@/lib/site-links";
import { pluralize } from "@/lib/utils";

const RUNTIME_META = {
  compile: { icon: Code2, label: "Coding lab", tone: "bg-yellow" },
  terminal: { icon: SquareTerminal, label: "Terminal lab", tone: "bg-sky" },
  web: { icon: Globe, label: "Web lab", tone: "bg-mint" },
} as const;

export default async function HomePage() {
  const [viewer, courses] = await Promise.all([getViewer(), isSupabaseConfigured() ? listPublishedCourses() : Promise.resolve([])]);

  // Platform facts, counted from the published catalog so they stay true as courses change.
  const hours = Math.round(courses.reduce((sum, c) => sum + Number(c.estimated_hours ?? 0), 0));
  const facts = courses.length
    ? [
        pluralize(courses.length, "course"),
        `${courses.reduce((sum, c) => sum + c.itemCounts.lab, 0)} hands-on labs`,
        pluralize(courses.reduce((sum, c) => sum + c.itemCounts.quiz, 0), "quiz", "quizzes"),
        ...(hours ? [`~${hours} hours`] : []),
        `${CODING_LANGUAGES.length} coding languages`,
      ]
    : [];
  const publishedSlugs = new Set(courses.map((c) => c.slug));

  return (
    <>
      {/* ── Hero ── */}
      <section className="bg-grid border-b-4 border-ink">
        <Container className="grid items-center gap-12 py-[var(--sp-block)] lg:grid-cols-[1.2fr_1fr] lg:py-24">
          <div className="space-y-7">
            <div className="flex flex-wrap gap-2">
              <Chip tone="brand">Real Linux in your browser</Chip>
              <Chip tone="mint">Auto-graded</Chip>
            </div>
            <h1 className="text-hero font-extrabold">
              Learn to code by <span className="marker">doing</span> it.
            </h1>
            <p className="text-lead max-w-xl text-ink/75">
              Read a short article, watch the idea move in an animated session, then build it in a real terminal, code editor or live web editor. Every step is checked automatically, and Glitch, your AI tutor, is there when you get stuck.
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href={viewer ? "/dashboard" : "/signup"} size="lg">
                {viewer ? "Continue learning" : "Start for free"} <ArrowRight className="size-5" />
              </ButtonLink>
              <ButtonLink href="/courses" variant="secondary" size="lg">
                Browse courses
              </ButtonLink>
            </div>
          </div>

          {/* Terminal mock */}
          <div className="tilt-pos-1 overflow-hidden rounded-3xl border-4 border-ink bg-ink shadow-brut-lg">
            <div className="flex items-center gap-2 border-b-4 border-ink bg-paper-sunk px-4 py-2.5">
              <span className="size-3 rounded-full border-2 border-ink bg-coral" />
              <span className="size-3 rounded-full border-2 border-ink bg-yellow" />
              <span className="size-3 rounded-full border-2 border-ink bg-mint" />
              <span className="ml-2 font-mono text-xs font-bold uppercase tracking-wider">git-branches-101 · step 2/3</span>
            </div>
            <pre className="space-y-1 p-5 font-mono text-[13px] leading-relaxed text-paper">
              <code>
                <span className="text-sky">user@sandbox</span>:<span className="text-yellow">~/project</span>$ git switch -c feature/login{"\n"}
                Switched to a new branch &apos;feature/login&apos;{"\n"}
                <span className="text-sky">user@sandbox</span>:<span className="text-yellow">~/project</span>$ echo &quot;form&quot; &gt; login.html{"\n"}
                <span className="text-sky">user@sandbox</span>:<span className="text-yellow">~/project</span>$ git commit -qam &quot;Add login form&quot;{"\n"}
                <span className="text-mint">✓ Check passed: one commit on feature/login</span>{"\n"}
                <span className="text-sky">user@sandbox</span>:<span className="text-yellow">~/project</span>$ <span className="animate-blink">▌</span>
              </code>
            </pre>
          </div>
        </Container>
      </section>

      {/* ── Platform facts (counted from the catalog, not claimed) ── */}
      {facts.length > 0 && (
        <section className="border-b-4 border-ink bg-ink text-paper">
          <Container className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-4 text-center font-mono text-sm font-bold uppercase tracking-wider">
            {facts.map((f, i) => (
              <span key={f} className="flex items-center gap-3">
                {i > 0 && <span aria-hidden className="text-paper/40">·</span>}
                {f}
              </span>
            ))}
          </Container>
        </section>
      )}

      {/* ── The loop ── */}
      <section className="py-[var(--sp-section)]">
        <Container className="space-y-12">
          <div className="max-w-2xl space-y-3">
            <Eyebrow>How every course works</Eyebrow>
            <h2 className="text-display font-extrabold">Read a little. Do a lot.</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: BookOpenText, title: "Read & explore", text: "A short article sets it up, and an animated interactive session shows the idea in motion.", tone: "bg-white", tilt: "tilt-neg-1" },
              { icon: SquareTerminal, title: "Do", text: "Open a real Debian shell, a code editor or a live web editor, right in your browser tab.", tone: "bg-sky", tilt: "tilt-pos-1" },
              { icon: CheckCircle2, title: "Get checked", text: "Each step is verified automatically. Code is graded against hidden tests.", tone: "bg-mint", tilt: "tilt-neg-2" },
              { icon: Trophy, title: "Move on", text: "Quizzes lock it in. Finish the course and earn a verifiable certificate.", tone: "bg-yellow", tilt: "tilt-pos-2" },
            ].map((s, i) => (
              <div key={s.title} className={`card-brut card-hover p-6 ${s.tilt}`}>
                <div className={`mb-5 grid size-12 place-items-center rounded-2xl border-4 border-ink ${s.tone}`}>
                  <s.icon className="size-6" />
                </div>
                <p className="font-mono text-xs font-bold text-ink/50">0{i + 1}</p>
                <h3 className="font-display text-2xl font-bold">{s.title}</h3>
                <p className="mt-2 text-sm text-ink/70">{s.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Courses ── */}
      <section className="border-y-4 border-ink bg-paper-sunk py-[var(--sp-section)]">
        <Container className="space-y-10">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="space-y-3">
              <Eyebrow>Catalog</Eyebrow>
              <h2 className="text-h2 font-extrabold">Start with a course</h2>
              <p className="max-w-2xl text-ink/75">
                Every course is articles, interactive sessions, labs and quizzes. The first {FREE_SECTIONS_PER_COURSE} sections of each one are free once you sign in, labs and quizzes included.
              </p>
            </div>
            <ButtonLink href="/courses" variant="secondary">
              All courses <ArrowRight className="size-4" />
            </ButtonLink>
          </div>
          {courses.length ? (
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {courses.slice(0, 6).map((c, i) => (
                <CourseCard key={c.id} course={c} index={i} />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border-4 border-dashed border-ink/40 p-8 text-center text-ink/70">
              Courses will appear here once they are published from the Studio.
            </p>
          )}
        </Container>
      </section>

      {/* ── What you will build ── */}
      <section className="py-[var(--sp-section)]">
        <Container className="space-y-10">
          <div className="max-w-2xl space-y-3">
            <Eyebrow>What you&apos;ll build</Eyebrow>
            <h2 className="text-h2 font-extrabold">Real lab outputs, checked by hidden tests</h2>
            <p className="text-ink/75">Not a quiz about load balancers: you write the load balancer, and the grader tries to break it.</p>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SHOWCASE_LABS.map((lab) => {
              const meta = RUNTIME_META[lab.runtime];
              const body = (
                <>
                  <div className="flex items-center gap-3">
                    <div className={`grid size-10 shrink-0 place-items-center rounded-xl border-[3px] border-ink ${meta.tone}`}>
                      <meta.icon className="size-5" />
                    </div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink/60">{meta.label}</span>
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold leading-tight">{lab.title}</h3>
                  <p className="mt-1.5 text-sm text-ink/70">{lab.text}</p>
                  <p className="mt-4 font-mono text-[11px] font-bold uppercase tracking-wider text-ink/50">{lab.course}</p>
                </>
              );
              return (
                <li key={lab.title}>
                  {publishedSlugs.has(lab.courseSlug) ? (
                    <Link href={`/courses/${lab.courseSlug}`} className="card-brut card-hover block h-full p-5">
                      {body}
                    </Link>
                  ) : (
                    <div className="card-brut h-full p-5">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* ── Ways you learn: three lab types, interactive sessions and Glitch ── */}
      <section className="py-[var(--sp-section)]">
        <Container className="space-y-8">
          <div className="max-w-2xl space-y-3">
            <Eyebrow>Inside every course</Eyebrow>
            <h2 className="text-h2 font-extrabold">Three kinds of lab, animated sessions and an AI tutor</h2>
          </div>
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="card-brut p-8">
              <SquareTerminal className="size-10" />
              <h3 className="mt-4 font-display text-3xl font-bold">Terminal labs</h3>
              <p className="mt-3 text-ink/75">
                A real Debian Linux runs inside your browser tab: bash, git, vim, python3. A file manager, guided steps and live checks sit right next to it. Nothing to install, and nothing leaves your machine.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["bash", "git", "grep · sed · awk", "tmux", "python3"].map((t) => (
                  <Chip key={t} tone="sky">{t}</Chip>
                ))}
              </div>
            </div>
            <div className="card-brut p-8">
              <Code2 className="size-10" />
              <h3 className="mt-4 font-display text-3xl font-bold">Coding labs</h3>
              <p className="mt-3 text-ink/75">
                Write code in a full editor and run it on our sandboxed compile service. Check runs your solution against hidden tests, and a pass counts toward your certificate.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {CODING_LANGUAGES.map((t) => (
                  <Chip key={t} tone="yellow">{t}</Chip>
                ))}
              </div>
            </div>
            <div className="card-brut p-8">
              <Globe className="size-10" />
              <h3 className="mt-4 font-display text-3xl font-bold">Web labs</h3>
              <p className="mt-3 text-ink/75">
                Build web pages in a VS Code-style editor with file tabs. Write HTML, CSS and JavaScript and watch the page update live in a floating preview window, with a console and phone and tablet sizes. Made for learning web development and frontend.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["HTML", "CSS", "JavaScript", "Live preview", "Console"].map((t) => (
                  <Chip key={t} tone="mint">{t}</Chip>
                ))}
              </div>
            </div>
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="card-brut p-8">
              <MousePointerClick className="size-10" />
              <h3 className="mt-4 font-display text-3xl font-bold">Interactive sessions</h3>
              <p className="mt-3 text-ink/75">
                Custom animations that make a topic click. Step through a load balancer sharing traffic, a hash ring rebalancing or a Git branch graph growing, tweak the inputs, and answer quick checks along the way.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["Animated", "Step by step", "Quick checks"].map((t) => (
                  <Chip key={t} tone="orange">{t}</Chip>
                ))}
              </div>
            </div>
            <div className="card-brut p-8">
              <Bot className="size-10" />
              <h3 className="mt-4 font-display text-3xl font-bold">Glitch, your AI tutor</h3>
              <p className="mt-3 text-ink/75">
                Stuck on a concept or a failing check? Chat with Glitch, right next to your article, session or lab, and clear your doubts. It gives hints rather than answers, so the work you hand in is still your own.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["Chat anytime", "Knows your lesson", "Hints, not answers"].map((t) => (
                  <Chip key={t} tone="brand">{t}</Chip>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ── Coming next ── */}
      <section className="border-y-4 border-ink bg-paper-sunk py-[var(--sp-section)]">
        <Container className="space-y-10">
          <div className="max-w-2xl space-y-3">
            <Eyebrow>Coming next</Eyebrow>
            <h2 className="text-h2 font-extrabold">In the works</h2>
            <p className="text-ink/75">Leave your email on the ones you want. We&apos;ll email you once, when the course launches.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {COMING_NEXT.map((c) => (
              <div key={c.topic} className="card-brut flex flex-col gap-4 p-5">
                <div className="space-y-2">
                  <Chip tone="sunk">Coming soon</Chip>
                  <h3 className="font-display text-xl font-bold leading-tight">{c.title}</h3>
                  <p className="text-sm text-ink/70">{c.text}</p>
                </div>
                <div className="mt-auto">
                  <NotifyMeForm topic={c.topic} title={c.title} defaultEmail={viewer?.profile.email} />
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Final CTA ── */}
      <section>
        <Container>
          <div className="section-dark flex flex-col items-start gap-6 rounded-3xl border-4 border-ink p-10 shadow-brut-lg md:flex-row md:items-center md:justify-between md:p-14">
            <div className="space-y-3">
              <h2 className="text-h2 font-extrabold">Your first lab takes five minutes.</h2>
              <p className="text-paper/70">
                The first {FREE_SECTIONS_PER_COURSE} sections of every course are free, with their articles, labs and quizzes. No credit card, nothing to install.
              </p>
            </div>
            <ButtonLink href={viewer ? "/courses" : "/signup"} size="lg">
              {viewer ? "Pick a course" : "Create a free account"} <ArrowRight className="size-5" />
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
