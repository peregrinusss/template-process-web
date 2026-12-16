"use client";

import { ListingField } from "./ListingField";
import { DateField } from "./DateField";
import type { FieldDef } from "@/config/fields";
import { formatSnils } from "@/lib/validation";

interface FormFieldProps {
  id: string;
  field: FieldDef;
  value: string;
  error?: string;
  placeholder?: string;
  fileName?: string;
  onChange: (value: string, fileName?: string) => void;
  onBlur?: () => void;
}

export function FormField({
  id,
  field,
  value,
  error,
  placeholder,
  fileName,
  onChange,
  onBlur,
}: FormFieldProps) {
  const hintId = `${id}-hint`;
  const errorId = hintId + "-error";
  const describedBy = error ? hintId + " " + errorId : hintId;
  const feedback = (
    <>
      {error && (
        <p id={errorId} className="mt-1.5 text-xs leading-snug text-accent">
          {error}
        </p>
      )}
      <p id={hintId} className="mt-1.5 text-xs leading-snug text-ink-300">
        {field.hint}
      </p>
    </>
  );
  const wide = field.wide || field.type === "textarea";
  const common = {
    id,
    name: id,
    value,
    onBlur,
    "aria-invalid": Boolean(error),
    "aria-describedby": describedBy,
    className: `input-base ${error ? "input-error" : ""} ${field.mono ? "font-mono text-[13px]" : ""}`,
  };

  if (field.type === "radio") {
    return (
      <fieldset
        className={wide ? "min-w-0 sm:col-span-2" : "min-w-0"}
        aria-describedby={describedBy}
        aria-invalid={Boolean(error)}
      >
        <legend className="mb-1.5 text-sm font-medium text-ink">
          {field.label}
          {field.required && (
            <span className="ml-0.5 text-accent" aria-hidden>*</span>
          )}
        </legend>
        <div className="grid gap-1">
          {field.options?.map((option, index) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 text-[15px] leading-snug text-ink hover:bg-primary/5"
            >
              <input
                id={index === 0 ? id : `${id}-${option.value}`}
                type="radio"
                name={id}
                value={option.value}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
                onBlur={onBlur}
                className="mt-0.5 h-4 w-4 shrink-0 accent-primary focus-visible:ring-2 focus-visible:ring-primary/40"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        {feedback}
      </fieldset>
    );
  }

  let control: React.ReactNode;
  if (field.type === "textarea") {
    control = (
      <textarea
        {...common}
        rows={field.mono ? 8 : 3}
        placeholder={placeholder ?? field.placeholder}
        spellCheck={!field.mono}
        className={`${common.className} autosize leading-relaxed ${field.mono ? "max-h-[32rem]" : "max-h-80"}`}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  } else if (field.type === "listing") {
    control = <ListingField {...common} fileName={fileName} onChange={onChange} />;
  } else if (field.type === "date") {
    control = <DateField {...common} onChange={onChange} />;
  } else {
    const isNumber = field.type === "number";
    control = (
      <input
        {...common}
        type={isNumber ? "text" : field.type}
        inputMode={
          isNumber ? "decimal" : field.type === "email" ? "email" : undefined
        }
        placeholder={placeholder ?? field.placeholder}
        autoComplete="off"
        onChange={(e) =>
          onChange(
            field.key === "snils"
              ? formatSnils(e.target.value)
              : e.target.value,
          )
        }
      />
    );
  }

  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={id} className="block text-sm font-medium text-ink mb-1.5">
        {field.label}
        {field.required && (
          <span className="text-accent ml-0.5" aria-hidden>
            *
          </span>
        )}
      </label>
      {control}
      {feedback}
    </div>
  );
}
