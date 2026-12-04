"use client";

import { Input, Select } from "@/components/ui";
import { PERIOD_UNITS, addPeriod, periodLabel, type AccessPeriod } from "@/lib/promotions";
import { formatDate } from "@/lib/utils";

/**
 * "Free until a fixed date" vs "free for N days/weeks/months from when the
 * student claims the course". value === null means the fixed-date mode.
 */
export function AccessPeriodPicker({
  idPrefix,
  value,
  onChange,
  fixedLabel,
}: {
  idPrefix: string;
  value: AccessPeriod | null;
  onChange: (next: AccessPeriod | null) => void;
  fixedLabel: string;
}) {
  const period = value ?? { value: 2, unit: "months" as const };
  // A worked example makes the rule obvious: claimed 1 Jan → free until …
  const exampleStart = new Date(Date.UTC(new Date().getUTCFullYear() + 1, 0, 1));
  const exampleEnd = addPeriod(exampleStart, period);

  return (
    <fieldset className="space-y-2">
      <legend className="label-brut">How long is it free?</legend>
      <label className="flex cursor-pointer items-start gap-2 rounded-xl border-[3px] border-ink bg-white p-3 text-sm">
        <input type="radio" name={`${idPrefix}-mode`} checked={value === null} onChange={() => onChange(null)} className="mt-0.5 size-4 accent-[#1B1F3B]" />
        <span>
          <strong>Until a fixed date</strong>
          <span className="block text-xs text-ink/60">{fixedLabel}</span>
        </span>
      </label>
      <label className="flex cursor-pointer items-start gap-2 rounded-xl border-[3px] border-ink bg-white p-3 text-sm">
        <input type="radio" name={`${idPrefix}-mode`} checked={value !== null} onChange={() => onChange(period)} className="mt-0.5 size-4 accent-[#1B1F3B]" />
        <span className="flex-1 space-y-2">
          <strong>For a period from when the student claims the course</strong>
          <span className="flex flex-wrap items-center gap-2">
            <span>Free for</span>
            <Input
              id={`${idPrefix}-period-value`}
              aria-label="Period length"
              type="number"
              min={1}
              max={1000}
              value={period.value}
              disabled={value === null}
              onChange={(e) => onChange({ ...period, value: Math.max(1, Math.min(1000, Number(e.target.value) || 1)) })}
              className="input-sm w-20"
            />
            <Select
              aria-label="Period unit"
              value={period.unit}
              disabled={value === null}
              onChange={(e) => onChange({ ...period, unit: e.target.value as AccessPeriod["unit"] })}
              className="input-sm w-28"
            >
              {PERIOD_UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </Select>
            <span>after they claim it</span>
          </span>
          <span className="block text-xs text-ink/60">
            e.g. claimed {formatDate(exampleStart.toISOString())} → free until {formatDate(exampleEnd.toISOString())} ({periodLabel(period)}). Each course can be claimed once.
          </span>
        </span>
      </label>
    </fieldset>
  );
}
