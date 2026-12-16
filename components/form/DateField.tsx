"use client";

import { useRef, useState, type ComponentPropsWithoutRef } from "react";
import { ChevronDown } from "@/components/Icons";
import { CalendarDays } from "lucide-react";

const monthName = new Intl.DateTimeFormat("ru-RU", { month: "long" });
const fullDate = new Intl.DateTimeFormat("ru-RU", { dateStyle: "full" });
const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const firstYear = 1900;

function isoDate(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

interface DateFieldProps extends Omit<ComponentPropsWithoutRef<"input">, "value" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
}

export function DateField({ value, onChange, ...inputProps }: DateFieldProps) {
  const [view, setView] = useState<Date | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const today = new Date();
  const maxDate = isoDate(today);
  const firstDate = "1900-01-01";
  const displayed = value.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3.$2.$1");
  const calendarId = `${inputProps.id}-calendar`;
  const year = view?.getFullYear() ?? today.getFullYear();
  const month = view?.getMonth() ?? today.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const dayCount = new Date(year, month + 1, 0).getDate();

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setView(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && view) {
          event.stopPropagation();
          setView(null);
          trigger.current?.focus();
        }
      }}
    >
      <input
        {...inputProps}
        type="text"
        inputMode="numeric"
        autoComplete="bday"
        className={`${inputProps.className} pr-12`}
        placeholder="дд.мм.гггг"
        value={displayed}
        maxLength={10}
        onChange={(event) =>
          onChange(event.target.value.replace(/^(\d{2})\.?(\d{2})\.?(\d{4})$/, "$3-$2-$1"))
        }
      />
      <button
        ref={trigger}
        type="button"
        aria-label="Календарь даты рождения"
        aria-expanded={Boolean(view)}
        aria-controls={view ? calendarId : undefined}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-ink"
        onClick={() => {
          const selected = /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= firstDate && value <= maxDate
            ? new Date(`${value}T00:00:00`)
            : today;
          setView(view ? null : Number.isNaN(selected.getTime()) ? today : selected);
        }}
      >
        <CalendarDays className="h-4 w-4" aria-hidden />
      </button>
      {view && (
        <div
          id={calendarId}
          role="group"
          aria-label="Выбор даты рождения"
          className="absolute left-0 top-full z-30 mt-2 w-72 max-w-full rounded-xl border border-ink-100 bg-white p-3 text-ink shadow-lg"
        >
          <div className="mb-2 flex gap-2">
            <div className="relative min-w-0 flex-1">
              <select
                aria-label="Месяц"
                className="input-base appearance-none pr-9 capitalize"
                value={month}
                onChange={(event) => setView(new Date(year, Number(event.target.value), 1))}
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <option key={index} value={index} disabled={year === today.getFullYear() && index > today.getMonth()}>
                    {monthName.format(new Date(2000, index, 1))}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" aria-hidden />
            </div>
            <div className="relative w-24 shrink-0">
              <select
                aria-label="Год"
                className="input-base appearance-none pr-9"
                value={year}
                onChange={(event) => {
                  const nextYear = Number(event.target.value);
                  const nextMonth = nextYear === today.getFullYear() ? Math.min(month, today.getMonth()) : month;
                  setView(new Date(nextYear, nextMonth, 1));
                }}
              >
                {Array.from({ length: today.getFullYear() - firstYear + 1 }, (_, index) => {
                  const option = today.getFullYear() - index;
                  return <option key={option} value={option}>{option}</option>;
                })}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" aria-hidden />
            </div>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-sm">
            {weekdays.map((day) => <span key={day} className="py-1 text-xs text-ink-300">{day}</span>)}
            {Array.from({ length: offset }, (_, index) => <span key={`empty-${index}`} aria-hidden />)}
            {Array.from({ length: dayCount }, (_, index) => {
              const day = index + 1;
              const date = new Date(year, month, day);
              const iso = isoDate(date);
              return (
                <button
                  key={day}
                  type="button"
                  aria-label={fullDate.format(date)}
                  aria-pressed={iso === value}
                  disabled={iso > maxDate}
                  className={`rounded-md py-1.5 disabled:opacity-40 ${iso === value ? "bg-ink text-white" : "hover:bg-ink/10"}`}
                  onClick={() => {
                    onChange(iso);
                    trigger.current?.focus();
                    setView(null);
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
