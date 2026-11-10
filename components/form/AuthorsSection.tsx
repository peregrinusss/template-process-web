"use client";

import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Users,
} from "@/components/Icons";
import { FieldGrid, FormSection } from "./FormSection";

export interface AuthorTab {
  id: string;
  name: string;
  hasErrors: boolean;
  filled: number;
  total: number;
}

interface AuthorsSectionProps {
  id: string;
  hint: string;
  tabs: AuthorTab[];
  activeId: string;
  maxAuthors: number;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onMove: (id: string, delta: number) => void;
  children: React.ReactNode;
}

export function AuthorsSection({
  id,
  hint,
  tabs,
  activeId,
  maxAuthors,
  onSelect,
  onAdd,
  onRemove,
  onMove,
  children,
}: AuthorsSectionProps) {
  const index = Math.max(
    0,
    tabs.findIndex((t) => t.id === activeId),
  );
  const active = tabs[index];
  const many = tabs.length > 1;

  return (
    <FormSection id={id} icon={Users} title="Авторы" hint={hint}>
      <div
        role="tablist"
        aria-label="Авторы"
        className="flex flex-wrap gap-2 mb-4"
      >
        {tabs.map((t, i) => {
          const selected = t.id === active.id;
          const done = t.total > 0 && t.filled === t.total && !t.hasErrors;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onSelect(t.id)}
              className={`inline-flex items-center gap-2 h-10 pl-1.5 pr-3.5 rounded-xl border text-sm transition-colors ${
                selected
                  ? "bg-primary-50 border-primary/40 text-ink"
                  : "bg-white border-line text-ink-500 hover:border-ink-200 hover:text-ink"
              }`}
            >
              <span
                className={`grid place-items-center w-7 h-7 rounded-lg text-xs font-semibold tabular-nums ${
                  t.hasErrors
                    ? "bg-accent/10 text-accent"
                    : done
                      ? "bg-primary text-white"
                      : selected
                        ? "bg-white text-primary"
                        : "bg-page text-ink-400"
                }`}
              >
                {i + 1}
              </span>
              <span className="max-w-[11rem] truncate">
                {t.name || `Автор ${i + 1}`}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onAdd}
          disabled={tabs.length >= maxAuthors}
          title={
            tabs.length >= maxAuthors
              ? `Не больше ${maxAuthors} авторов`
              : undefined
          }
          className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-dashed border-ink-200 text-sm text-ink-400 hover:text-primary hover:border-primary/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-ink-400 disabled:hover:border-ink-200"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          Добавить автора
        </button>
      </div>

      <div
        role="tabpanel"
        className="rounded-2xl bg-page/60 border border-line/70 p-5 sm:p-6"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 min-w-0">
            <p className="font-medium text-ink truncate">
              Автор {index + 1}
              {active.name && (
                <span className="text-ink-400 font-normal">
                  {" "}
                  - {active.name}
                </span>
              )}
            </p>
            <p className="text-xs text-ink-300 mt-0.5">
              {index === 0
                ? "Указывается в заявлении о регистрации"
                : "Указывается в дополнении к заявлению"}
              {" - "}
              заполнено {active.filled} из {active.total} обязательных
            </p>
          </div>
          {many && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                className="icon-btn"
                onClick={() => onMove(active.id, -1)}
                disabled={index === 0}
                title="Переместить левее"
                aria-label="Переместить автора левее"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => onMove(active.id, 1)}
                disabled={index === tabs.length - 1}
                title="Переместить правее"
                aria-label="Переместить автора правее"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                className="icon-btn hover:!text-accent hover:!border-accent/40"
                onClick={() => onRemove(active.id)}
                title="Удалить автора"
                aria-label="Удалить автора"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
        <FieldGrid>{children}</FieldGrid>
      </div>
    </FormSection>
  );
}
