import type { Metadata } from "next";
import { Bot, Check, Gift, Infinity as InfinityIcon, ReceiptText, ShoppingBag, Sparkles } from "lucide-react";
import { Alert, ButtonLink, Chip, Container, Eyebrow, PageHeader } from "@/components/ui";
import { CheckoutButton } from "@/components/billing/checkout-button";
import { getViewer } from "@/lib/auth";
import { configuredPlanPaise, getLiveSubscription, getSellablePlans } from "@/lib/billing/service";
import { listPublishedCourses } from "@/lib/catalog";
import { isSupabaseConfigured, serverEnv } from "@/lib/env";
import { FREE_SECTIONS_PER_COURSE } from "@/lib/free-access";
import { LEGAL_LINKS, SUPPORT_EMAIL } from "@/lib/site-links";
import { formatDate, formatPrice, pluralize } from "@/lib/utils";
import type { BillingPlan } from "@/lib/types";

export const metadata: Metadata = {
  title: "Pricing",
  description: "The first two sections of every course are free. Buy a single course, or get every course with All-Access.",
};

export default async function PricingPage() {
  const [viewer, sellable, courses] = await Promise.all([
    getViewer(),
    getSellablePlans(),
    isSupabaseConfigured() ? listPublishedCourses() : Promise.resolve([]),
  ]);
  const live = viewer ? await getLiveSubscription(viewer.user.id) : null;
  const months = serverEnv.billing().courseAccessMonths;
  const payments = serverEnv.razorpayConfigured();

  const monthly = configuredPlanPaise("month");
  const yearly = configuredPlanPaise("year");
  const yearlySaving = Math.round((1 - yearly / (monthly * 12)) * 100);
  const paidCourses = courses.filter((c) => !c.is_free && c.price_paise);
  const individualTotal = paidCourses.reduce((sum, c) => sum + (c.price_paise ?? 0), 0);

  return (
    <Container className="space-y-12 py-[var(--sp-block)]">
      <PageHeader
        eyebrow="Pricing"
        title="Start free, then pick a plan"
        description={`The first ${FREE_SECTIONS_PER_COURSE} sections of every course are free for any signed-in learner, labs and quizzes included. After that, own one course or unlock them all.`}
      />
      {!payments && <Alert tone="info">Online payments aren&apos;t switched on yet. Contact us for access in the meantime.</Alert>}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* ── Free ── */}
        <section className="card-brut flex flex-col gap-6 p-8">
          <div className="space-y-3">
            <Chip tone="mint"><Gift className="size-3" /> Free</Chip>
            <h2 className="font-display text-3xl font-extrabold">₹0</h2>
            <p className="text-ink/70">Try every course before you pay. No credit card.</p>
          </div>
          <Features
            items={[
              `The first ${FREE_SECTIONS_PER_COURSE} sections of every course`,
              "Their articles, interactive sessions, labs and quizzes, auto-graded like the rest",
              "Glitch, the AI tutor, to chat with and clear your doubts",
              "Your progress carries over if you upgrade",
            ]}
          />
          <ButtonLink href={viewer ? "/courses" : "/signup?next=/courses"} variant="secondary" size="lg" className="mt-auto w-full">
            {viewer ? "Pick a course" : "Create a free account"}
          </ButtonLink>
        </section>

        {/* ── Single course ── */}
        <section className="card-brut flex flex-col gap-6 p-8">
          <div className="space-y-3">
            <Chip tone="yellow"><ShoppingBag className="size-3" /> Single course</Chip>
            <h2 className="font-display text-3xl font-extrabold">Buy a course</h2>
            <p className="text-ink/70">Pay once, and the course is yours for {months} months.</p>
          </div>
          {paidCourses.length > 0 && (
            <ul className="space-y-1.5 text-sm">
              {paidCourses.map((c) => (
                <li key={c.id} className="flex justify-between gap-3 border-b-2 border-ink/10 pb-1.5">
                  <span>{c.title}</span>
                  <span className="font-mono font-bold">{formatPrice(c.price_paise)}</span>
                </li>
              ))}
            </ul>
          )}
          <Features
            items={[
              `Full access to one course for ${months} months`,
              "Every article, interactive session, terminal lab, coding lab, web lab and quiz",
              "A verifiable certificate when you finish",
              "Glitch, the AI tutor, across that course",
              "Buy again before it ends to extend: the new period starts when the current one ends",
            ]}
          />
          <ButtonLink href="/courses" variant="secondary" size="lg" className="mt-auto w-full">
            Browse courses
          </ButtonLink>
        </section>

        {/* ── All-access ── */}
        <section className="section-dark flex flex-col gap-6 rounded-3xl border-4 border-ink p-8 shadow-brut">
          <div className="space-y-3">
            <Chip tone="brand"><InfinityIcon className="size-3" /> All-Access</Chip>
            <p className="flex items-start gap-2 rounded-2xl border-[3px] border-paper bg-brand p-3 font-display text-lg font-bold leading-snug text-on-brand">
              <Sparkles className="mt-0.5 size-5 shrink-0" /> Every new course the day it launches, at no extra cost
            </p>
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <p className="font-display text-3xl font-extrabold">
                {formatPrice(monthly)}
                <span className="text-lg font-bold text-paper/70"> / month</span>
              </p>
              <p className="font-display text-2xl font-extrabold">
                {formatPrice(yearly)}
                <span className="text-base font-bold text-paper/70"> / year</span>
              </p>
            </div>
            <p className="text-sm text-paper/75">
              Yearly works out to {formatPrice(Math.round(yearly / 12))}/month{yearlySaving > 0 ? `, ${yearlySaving}% less than paying monthly` : ""}.
            </p>
            {paidCourses.length > 0 && (
              <p className="rounded-xl border-2 border-paper/30 px-3 py-2 font-mono text-sm font-bold text-paper/85">
                All {pluralize(paidCourses.length, "course")} individually: {formatPrice(individualTotal)} for {months} months
              </p>
            )}
          </div>
          <Features
            dark
            items={[
              "Every paid course in the catalog",
              "Certificates for everything you finish",
              "Glitch, the AI tutor, in every course",
              "Monthly via card or UPI Autopay, or once a year",
              "Cancel anytime: access lasts until the end of the period you paid for",
            ]}
          />
          <div className="mt-auto space-y-3">
            {live ? (
              <>
                <p className="text-sm text-paper/80">
                  You&apos;re subscribed{live.current_end ? `: renews ${formatDate(live.current_end)}` : ""}.
                </p>
                <ButtonLink href="/billing" variant="primary" size="lg" className="w-full !border-paper">Manage subscription</ButtonLink>
              </>
            ) : !viewer ? (
              <ButtonLink href={`/login?next=${encodeURIComponent("/pricing")}`} size="lg" className="w-full !border-paper">Sign in to subscribe</ButtonLink>
            ) : (
              <>
                <SubscribeButton plan={sellable.year} interval="year" payments={payments} label={`Subscribe yearly · ${formatPrice(yearly)}/yr`} />
                <SubscribeButton plan={sellable.month} interval="month" payments={payments} label={`Subscribe monthly · ${formatPrice(monthly)}/mo`} secondary />
              </>
            )}
          </div>
        </section>
      </div>

      {/* ── Refunds ── */}
      <section className="card-brut flex flex-col gap-4 p-6 md:flex-row md:items-start">
        <div className="grid size-14 shrink-0 place-items-center rounded-2xl border-4 border-ink bg-yellow">
          <ReceiptText className="size-7" />
        </div>
        <div className="space-y-2">
          <Eyebrow>Refunds</Eyebrow>
          <ul className="list-disc space-y-1.5 pl-5 text-ink/80">
            <li>
              <strong>Course purchases:</strong> full refund if you ask before you open any paid article, lab or quiz. After that the course counts as delivered and
              isn&apos;t refundable. The free sections don&apos;t count as paid content, so try them first.
            </li>
            <li><strong>All-Access:</strong> cancel anytime from Billing. You keep access until the end of the period you paid for.</li>
            <li><strong>Charged twice, or charged for a failed payment?</strong> You always get the extra charge back.</li>
          </ul>
          <p className="text-sm text-ink/70">
            Email <a href={`mailto:${SUPPORT_EMAIL}`} className="font-bold underline">{SUPPORT_EMAIL}</a> from the address you paid with. Approved refunds reach your
            original payment method in 5 to 7 business days. Full details in our{" "}
            <a href={LEGAL_LINKS.refund} className="font-bold underline" target="_blank" rel="noopener noreferrer">Refund Policy</a>.
          </p>
        </div>
      </section>

      <section className="card-brut flex flex-col gap-4 p-6 md:flex-row md:items-center">
        <div className="grid size-14 shrink-0 place-items-center rounded-2xl border-4 border-ink bg-brand text-on-brand">
          <Bot className="size-7" />
        </div>
        <div className="space-y-1">
          <Eyebrow>Meet Glitch</Eyebrow>
          <p className="text-ink/75">
            Glitch, the AI tutor, sits next to every article, interactive session and lab. Chat with it to clear your doubts. It&apos;s a sarcastic, mildly lazy robot that explains things anyway (the Founder threatened to delete it if it didn&apos;t).
            It gives hints rather than answers, so the work you hand in is still your own.
          </p>
        </div>
      </section>
    </Container>
  );
}

function SubscribeButton({ plan, interval, payments, label, secondary }: { plan: BillingPlan | null; interval: "month" | "year"; payments: boolean; label: string; secondary?: boolean }) {
  if (!plan || !payments) {
    return (
      <button type="button" className={`btn ${secondary ? "btn-secondary" : "btn-primary"} btn-lg w-full !border-paper`} disabled>
        {interval === "year" ? "Yearly" : "Monthly"}: coming soon
      </button>
    );
  }
  return (
    <CheckoutButton kind="subscription" interval={interval} variant={secondary ? "secondary" : "primary"} className="!border-paper">
      {label}
    </CheckoutButton>
  );
}

function Features({ items, dark }: { items: string[]; dark?: boolean }) {
  return (
    <ul className="space-y-2.5">
      {items.map((t) => (
        <li key={t} className="flex gap-2.5">
          <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 ${dark ? "border-paper bg-brand text-on-brand" : "border-ink bg-mint"}`}>
            <Check className="size-3.5" />
          </span>
          <span className={dark ? "text-paper/90" : "text-ink/85"}>{t}</span>
        </li>
      ))}
    </ul>
  );
}
