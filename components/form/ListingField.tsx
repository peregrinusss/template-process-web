"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { readListing } from "@/lib/listing";

interface ListingFieldProps extends Omit<
  ComponentPropsWithoutRef<"input">,
  "value" | "onChange"
> {
  value: string;
  fileName?: string;
  onChange: (value: string, fileName: string) => void;
}

export function ListingField({
  value,
  fileName,
  onChange,
  ...inputProps
}: ListingFieldProps) {
  const request = useRef(0);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const statusId = `${inputProps.id}-status`;

  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  return (
    <div>
      <input
        {...inputProps}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        aria-invalid={Boolean(error) || inputProps["aria-invalid"]}
        aria-describedby={`${inputProps["aria-describedby"]} ${statusId}`}
        className="peer sr-only"
        onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!file) return;

          const currentRequest = ++request.current;
          setReading(true);
          setError("");
          try {
            const listing = await readListing(file);
            if (currentRequest !== request.current) return;
            onChange(listing, file.name);
          } catch (cause) {
            if (currentRequest !== request.current) return;
            setError(
              cause instanceof Error
                ? cause.message
                : "Не удалось загрузить документ.",
            );
          } finally {
            if (currentRequest === request.current) setReading(false);
          }
        }}
      />
      <label
        htmlFor={inputProps.id}
        className={`${inputProps.className} flex cursor-pointer flex-wrap items-center justify-between gap-2 peer-focus-visible:border-primary peer-focus-visible:ring-4 peer-focus-visible:ring-primary/10`}
      >
        <span
          className="min-w-0 flex-1 truncate"
          title={value ? fileName : undefined}
        >
          {reading
            ? "Читаем документ…"
            : value
              ? fileName || "Листинг сохранён"
              : "Выбрать документ"}
        </span>
        {value && (
          <span className="shrink-0 text-sm font-medium text-primary">
            Заменить
          </span>
        )}
      </label>
      <p
        id={statusId}
        role="status"
        className={error ? "mt-1.5 text-xs text-accent" : "sr-only"}
      >
        {error ||
          (reading ? "Читаем документ…" : value ? "Листинг загружен" : "")}
      </p>
    </div>
  );
}
