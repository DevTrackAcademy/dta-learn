"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Loader2, Send } from "lucide-react";
import { Alert, Field, Input, Textarea } from "@/components/ui";
import { submitStudentRequest } from "@/app/(site)/student/actions";
import { studentRequestSchema, type StudentRequestInput } from "@/lib/student-verification";

export function StudentRequestForm({ email, defaults }: { email: string; defaults: StudentRequestInput }) {
  const router = useRouter();
  const [values, setValues] = useState<StudentRequestInput>(defaults);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (key: keyof StudentRequestInput) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: e.target.value }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const check = studentRequestSchema.safeParse(values);
    if (!check.success) {
      setError(check.error.issues.map((i) => i.message).join(" · "));
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await submitStudentRequest(values);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="College email" htmlFor="sv-email" hint="The email you're signed in with. It's already verified.">
        <Input id="sv-email" value={email} readOnly disabled className="font-mono" />
      </Field>
      <Field label="Full name" htmlFor="sv-name" hint="As it appears on your college ID.">
        <Input id="sv-name" autoComplete="name" required maxLength={120} value={values.fullName} onChange={set("fullName")} />
      </Field>
      <Field label="College name" htmlFor="sv-college">
        <Input id="sv-college" autoComplete="organization" required maxLength={200} value={values.collegeName} onChange={set("collegeName")} />
      </Field>
      <Field label="College address" htmlFor="sv-address" hint="Street, city, state and PIN code.">
        <Textarea id="sv-address" rows={3} required maxLength={500} value={values.collegeAddress} onChange={set("collegeAddress")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="College ID number" htmlFor="sv-id" hint="Roll / enrolment number.">
          <Input id="sv-id" required maxLength={64} value={values.collegeId} onChange={set("collegeId")} className="font-mono" />
        </Field>
        <Field label="Phone number" htmlFor="sv-phone" hint="With country code, e.g. +91.">
          <Input id="sv-phone" type="tel" autoComplete="tel" required maxLength={20} value={values.phone} onChange={set("phone")} placeholder="+91 98765 43210" />
        </Field>
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      <button type="submit" className="btn btn-primary btn-lg w-full" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Submit for verification
      </button>
      <p className="text-xs text-ink/60">We use these details only to verify that you&apos;re a student. An admin reviews every request.</p>
    </form>
  );
}
