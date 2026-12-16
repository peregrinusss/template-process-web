"use client";

/**
 * Форма генерации пакета документов.
 *
 * Одна страница: объект регистрации, авторы (вкладки, до 9), доли вознаграждения,
 * подразделение, подписанты РУДН. Поля строятся из config/fields.ts, генерация -
 * через ядро (lib/plan - lib/docx - lib/package). Форма автоматически сохраняется
 * в IndexedDB браузера (store/form-store.ts).
 */

import { useEffect, useMemo, useState } from "react";
import {
  AuthorsSection,
  type AuthorTab,
} from "@/components/form/AuthorsSection";
import { FormField } from "@/components/form/FormField";
import { FieldGrid, FormSection } from "@/components/form/FormSection";
import { SharesSection } from "@/components/form/SharesSection";
import {
  AlertCircle,
  Building2,
  Check,
  ChevronDown,
  Download,
  FileCode2,
  FileText,
  Loader2,
  PenLine,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "@/components/Icons";
import {
  AUTHOR_FIELDS,
  FIELD_GROUPS,
  SHARED_FIELDS,
  type FieldGroup,
} from "@/config/fields";
import { effectiveShares, equalShares, fullnameShort } from "@/lib/context";
import { createDemoForm } from "@/lib/demo-data";
import { MAX_AUTHORS, authorHasData } from "@/lib/form";
import {
  downloadBlob,
  generatePackage,
  type GenerateProgress,
} from "@/lib/package";
import { planDocuments } from "@/lib/plan";
import {
  SHARES_ERROR_ID,
  authorFieldId,
  requiredProgress,
  sharedFieldId,
  sumShares,
  validateForm,
} from "@/lib/validation";
import { useFormHydration, useFormStore } from "@/store/form-store";

const IS_DEV = process.env.NODE_ENV === "development";

const formUpdateFormat = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "short",
  timeZone: "Europe/Moscow",
});

type SharedGroup = Exclude<FieldGroup, "author">;
const GROUP_ICONS: Record<SharedGroup, LucideIcon> = {
  object: FileCode2,
  department: Building2,
  rudn: PenLine,
};
const groupFields = (g: SharedGroup) =>
  SHARED_FIELDS.filter((f) => f.group === g);

const TAB_FIELDS = AUTHOR_FIELDS.filter((f) => f.key !== "profit");

const AUTHORS_ANCHOR = "section-authors";
const SHARES_ANCHOR = "section-shares";

const docsWord = (n: number) => {
  const d = n % 10,
    h = n % 100;
  if (d === 1 && h !== 11) return "документ";
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return "документа";
  return "документов";
};

const fieldsWord = (n: number) => {
  const d = n % 10,
    h = n % 100;
  if (d === 1 && h !== 11) return "поле";
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return "поля";
  return "полей";
};

export default function FormPage() {
  const hydrated = useFormHydration();
  const form = useFormStore((s) => s.form);
  const updatedAt = useFormStore((s) => s.updatedAt);
  const {
    setSharedValue,
    setAuthorValue,
    setAuthorsField,
    addAuthor,
    removeAuthor,
    moveAuthor,
    setForm,
    reset,
  } = useFormStore.getState();

  const count = form.authors.length;
  const [activeId, setActiveId] = useState("");
  const active = form.authors.find((a) => a.id === activeId) ?? form.authors[0];

  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const [submitted, setSubmitted] = useState(false);
  const [progress, setProgress] = useState<GenerateProgress | null>(null);
  const [error, setError] = useState("");
  const [downloaded, setDownloaded] = useState("");
  const [focusTarget, setFocusTarget] = useState<string | null>(null);

  const errors = useMemo(() => validateForm(form), [form]);
  const files = useMemo(
    () => planDocuments(form).map((j) => j.fileName),
    [form],
  );
  const shares = useMemo(() => effectiveShares(form.authors), [form.authors]);
  const equal = useMemo(() => equalShares(count), [count]);

  const visibleError = (id: string) =>
    submitted || touched.has(id) ? errors[id] : undefined;
  const touch = (id: string) =>
    setTouched((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));

  useEffect(() => {
    if (!focusTarget) return;
    const el = document.getElementById(focusTarget);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (
      el instanceof HTMLInputElement ||
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLSelectElement
    ) {
      el.focus({ preventScroll: true });
    }
    setFocusTarget(null);
  }, [focusTarget]);

  const orderedErrorIds = useMemo(() => {
    const ids = [
      ...groupFields("object").map((f) => sharedFieldId(f.key)),
      ...form.authors.flatMap((a) =>
        TAB_FIELDS.map((f) => authorFieldId(a.id, f.key)),
      ),
      ...form.authors.map((a) => authorFieldId(a.id, "profit")),
      SHARES_ERROR_ID,
      ...groupFields("department").map((f) => sharedFieldId(f.key)),
      ...groupFields("rudn").map((f) => sharedFieldId(f.key)),
    ];
    return ids.filter((id) => errors[id]);
  }, [errors, form.authors]);

  const tabs: AuthorTab[] = form.authors.map((a) => ({
    id: a.id,
    name: fullnameShort(a.values),
    hasErrors: TAB_FIELDS.some((f) => visibleError(authorFieldId(a.id, f.key))),
    ...requiredProgress(TAB_FIELDS, a.values),
  }));

  const handleGenerate = async () => {
    setSubmitted(true);
    setError("");
    setDownloaded("");

    const first = orderedErrorIds[0];
    if (first) {
      const m = first.match(/^author\.([^.]+)\.(.+)$/);
      if (m && m[2] !== "profit") setActiveId(m[1]);
      setFocusTarget(first === SHARES_ERROR_ID ? SHARES_ANCHOR : first);
      return;
    }

    try {
      const pkg = await generatePackage(form, setProgress);
      downloadBlob(pkg.blob, pkg.fileName);
      setDownloaded(pkg.fileName);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setProgress(null);
    }
  };

  const handleAdd = () => {
    const id = addAuthor();
    if (id) setActiveId(id);
  };

  const handleRemove = (id: string) => {
    const i = form.authors.findIndex((a) => a.id === id);
    const author = form.authors[i];
    const name = fullnameShort(author.values) || `Автор ${i + 1}`;
    if (
      authorHasData(author) &&
      !window.confirm(
        `Удалить автора «${name}»? Введённые данные будут потеряны.`,
      )
    )
      return;
    removeAuthor(id);
    setActiveId(form.authors[i + 1]?.id ?? form.authors[i - 1]?.id ?? "");
  };

  const handleReset = () => {
    if (
      !window.confirm("Очистить все поля формы? Это действие нельзя отменить.")
    )
      return;
    reset();
    setActiveId("");
    setTouched(new Set());
    setSubmitted(false);
    setError("");
    setDownloaded("");
  };

  const renderGroup = (group: SharedGroup) => (
    <FormSection
      key={group}
      id={`section-${group}`}
      icon={GROUP_ICONS[group]}
      title={FIELD_GROUPS[group].title}
      hint={FIELD_GROUPS[group].hint}
    >
      <FieldGrid>
        {groupFields(group).map((f) => {
          const id = sharedFieldId(f.key);
          return (
            <FormField
              key={f.type === "listing" ? id + form.authors[0]?.id : id}
              id={id}
              field={f}
              value={form.shared[f.key] ?? ""}
              error={visibleError(id)}
              fileName={
                f.type === "listing" ? form.shared.codeFileName : undefined
              }
              onChange={(v, fileName) => setSharedValue(f.key, v, fileName)}
              onBlur={() => touch(id)}
            />
          );
        })}
      </FieldGrid>
    </FormSection>
  );

  const errorCount = submitted ? orderedErrorIds.length : 0;
  const sharesError =
    visibleError(SHARES_ERROR_ID) ??
    (form.authors.some((a) => touched.has(authorFieldId(a.id, "profit")))
      ? errors[SHARES_ERROR_ID]
      : undefined);

  return (
    <div className="min-h-screen">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-36 space-y-5">
        <header className="px-2 pb-5">
          <h1 className="text-3xl sm:text-4xl font-semibold text-ink tracking-tight">
            Генерация пакета документов
          </h1>
          <p className="text-ink-400 mt-3 max-w-2xl leading-relaxed">
            Заполните сведения о программе и авторах - заявление, договор,
            согласия и остальные документы сформируются автоматически.
          </p>
          {updatedAt && (
            <p className="mt-3 w-fit rounded-full bg-primary/10 px-3 py-1.5 text-xs text-ink-500">
              Форма обновлена{" "}
              <time
                dateTime={updatedAt}
                className="font-medium tabular-nums text-ink"
              >
                {formUpdateFormat.format(new Date(updatedAt))}
              </time>{" "}
              (МСК)
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-5">
            <span className="inline-flex items-center gap-1.5 text-sm text-ink-500">
              <ShieldCheck
                className="w-4 h-4 text-primary"
                strokeWidth={1.75}
              />
              Данные не покидают браузер
            </span>
            {hydrated && (
              <span className="inline-flex items-center gap-1.5 text-sm text-ink-500">
                <Check className="w-4 h-4 text-primary" strokeWidth={2} />
                Форма сохраняется автоматически
              </span>
            )}
            <div className="flex items-center gap-1 sm:ml-auto -ml-3">
              {IS_DEV && (
                <button
                  onClick={() => setForm(createDemoForm(count))}
                  className="btn-ghost"
                >
                  <Sparkles className="w-4 h-4" strokeWidth={1.75} />
                  Демо-данные
                </button>
              )}
              <button
                onClick={handleReset}
                disabled={!hydrated}
                className="btn-ghost hover:!text-accent"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
                Очистить форму
              </button>
            </div>
          </div>
        </header>

        {!hydrated ? (
          <div className="card p-10 flex items-center justify-center gap-2 text-sm text-ink-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            Загрузка сохранённой формы…
          </div>
        ) : (
          <>
            {renderGroup("object")}

            <AuthorsSection
              id={AUTHORS_ANCHOR}
              hint={FIELD_GROUPS.author.hint}
              tabs={tabs}
              activeId={active.id}
              maxAuthors={MAX_AUTHORS}
              onSelect={setActiveId}
              onAdd={handleAdd}
              onRemove={handleRemove}
              onMove={moveAuthor}
            >
              {TAB_FIELDS.map((f) => {
                const id = authorFieldId(active.id, f.key);
                return (
                  <FormField
                    key={id}
                    id={id}
                    field={f}
                    value={active.values[f.key] ?? ""}
                    error={visibleError(id)}
                    onChange={(v) => setAuthorValue(active.id, f.key, v)}
                    onBlur={() => touch(id)}
                  />
                );
              })}
            </AuthorsSection>

            {count > 1 && (
              <SharesSection
                id={SHARES_ANCHOR}
                rows={form.authors.map((a, i) => {
                  const fieldId = authorFieldId(a.id, "profit");
                  return {
                    fieldId,
                    label: fullnameShort(a.values) || `Автор ${i + 1}`,
                    value: a.values.profit ?? "",
                    placeholder: equal[i],
                    error: visibleError(fieldId),
                  };
                })}
                total={sumShares(shares)}
                auto={form.authors.every(
                  (a) => !(a.values.profit ?? "").trim(),
                )}
                error={sharesError}
                onChange={(i, v) =>
                  setAuthorValue(form.authors[i].id, "profit", v)
                }
                onBlur={(i) =>
                  touch(authorFieldId(form.authors[i].id, "profit"))
                }
                onEqual={() => setAuthorsField("profit", [])}
              />
            )}

            {renderGroup("department")}
            {renderGroup("rudn")}
          </>
        )}
      </main>

      {hydrated && (
        <div className="fixed inset-x-0 bottom-0 px-4 sm:px-6 pb-4 pointer-events-none">
          <div className="max-w-4xl mx-auto pointer-events-auto rounded-2xl bg-white/95 backdrop-blur border border-line/70 shadow-bar px-4 sm:px-5 py-3 flex items-center gap-4">
            <details className="group relative flex-1 min-w-0">
              <summary className="list-none cursor-pointer select-none inline-flex items-center gap-2 text-sm text-ink-500 hover:text-ink whitespace-nowrap">
                <FileText className="w-4 h-4 text-primary" strokeWidth={1.75} />
                {files.length} {docsWord(files.length)}
                <span className="hidden sm:inline -ml-1">в архиве</span>
                <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
              </summary>
              <ol className="absolute bottom-full mb-4 -left-1 w-80 max-w-[calc(100vw-2.5rem)] max-h-[60vh] overflow-y-auto rounded-2xl border border-line/70 bg-white p-2 shadow-bar text-sm text-ink-500">
                {files.map((f) => (
                  <li
                    key={f}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-page"
                    title={f}
                  >
                    <FileText
                      className="w-3.5 h-3.5 shrink-0 text-ink-300"
                      strokeWidth={1.75}
                    />
                    <span className="truncate">{f.replace(/\.docx$/, "")}</span>
                  </li>
                ))}
              </ol>
            </details>

            <div className="text-right text-xs max-w-[45%] hidden sm:block">
              {errorCount > 0 ? (
                <p className="inline-flex items-center gap-1.5 text-accent">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Проверьте {errorCount} {fieldsWord(errorCount)}
                </p>
              ) : error ? (
                <p className="text-accent">{error}</p>
              ) : (
                downloaded && (
                  <p className="text-ink-400 truncate">Скачано: {downloaded}</p>
                )
              )}
            </div>

            <button
              onClick={handleGenerate}
              disabled={Boolean(progress)}
              className="btn-primary shrink-0"
            >
              {progress ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {progress.done} из {progress.total}
                </>
              ) : (
                <>
                  Сгенерировать
                  <Download className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
          {(errorCount > 0 || error) && (
            <p className="sm:hidden max-w-4xl mx-auto mt-2 px-2 text-xs text-accent pointer-events-auto">
              {errorCount > 0
                ? `Проверьте ${errorCount} ${fieldsWord(errorCount)}`
                : error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
