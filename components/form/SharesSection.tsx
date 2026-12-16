"use client";

import { Percent } from "@/components/Icons";
import { FormSection } from "./FormSection";

export interface ShareRow {
  fieldId: string;
  label: string;
  value: string;
  placeholder: string;
  error?: string;
}

interface SharesSectionProps {
  id: string;
  rows: ShareRow[];
  total: number;
  auto: boolean;
  error?: string;
  onChange: (index: number, value: string) => void;
  onBlur: (index: number) => void;
  onEqual: () => void;
}

export function SharesSection({
  id,
  rows,
  total,
  auto,
  error,
  onChange,
  onBlur,
  onEqual,
}: SharesSectionProps) {
  const ok = total === 100 && !error;
  return (
    <FormSection
      id={id}
      icon={Percent}
      title="Доли вознаграждения"
      hint="Попадают в соглашение о распределении вознаграждения (Приложение 3 к договору)"
      action={
        !auto && (
          <button
            type="button"
            onClick={onEqual}
            className="btn-ghost shrink-0"
          >
            Поровну
          </button>
        )
      }
    >
      <div className="divide-y divide-line/70">
        {rows.map((r, i) => (
          <div
            key={r.fieldId}
            className="flex items-center gap-4 py-3 first:pt-0"
          >
            <span className="grid place-items-center w-7 h-7 shrink-0 rounded-lg bg-page text-xs font-semibold text-ink-400 tabular-nums">
              {i + 1}
            </span>
            <label
              htmlFor={r.fieldId}
              className="flex-1 min-w-0 text-sm text-ink truncate"
            >
              {r.label}
            </label>
            <div className="w-32 shrink-0">
              <div className="relative">
                <input
                  id={r.fieldId}
                  value={r.value}
                  placeholder={r.placeholder}
                  inputMode="decimal"
                  autoComplete="off"
                  aria-invalid={Boolean(r.error)}
                  onChange={(e) => onChange(i, e.target.value)}
                  onBlur={() => onBlur(i)}
                  className={`input-base pr-8 text-right tabular-nums ${r.error ? "input-error" : ""}`}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-300">
                  %
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-page/70 px-4 py-3 text-sm">
        <span className="text-ink-400">
          {auto ? "Не заполнено - вознаграждение делится поровну" : "Итого"}
        </span>
        <span
          className={`font-semibold tabular-nums ${ok ? "text-ink" : "text-accent"}`}
        >
          {String(total).replace(".", ",")}%
        </span>
      </div>
      {(error || rows.some((r) => r.error)) && (
        <p className="mt-2 text-xs text-accent">
          {error ?? rows.find((r) => r.error)?.error}
        </p>
      )}
    </FormSection>
  );
}
