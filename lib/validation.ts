import { AUTHOR_FIELDS, SHARED_FIELDS, type FieldDef } from "@/config/fields";
import type { AuthorData, FormState } from "@/types";

export type FieldErrors = Record<string, string>;

export const sharedFieldId = (key: string) => `shared.${key}`;
export const authorFieldId = (authorId: string, key: string) =>
  `author.${authorId}.${key}`;
export const SHARES_ERROR_ID = "shares";

export const parseShare = (v: string | undefined): number =>
  Number((v ?? "").trim().replace(",", "."));

export const sumShares = (values: string[]): number =>
  Math.round(values.reduce((s, v) => s + (parseShare(v) || 0), 0) * 100) / 100;

const EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

const RULES: Record<string, (v: string) => string | undefined> = {
  year: (v) => {
    const y = Number(v);
    return /^\d{4}$/.test(v) && y >= 1990
      ? undefined
      : "Укажите год четырьмя цифрами, начиная с 1990 года";
  },
  data: (v) => {
    if (!/ИНН\s*[:№]?\s*\d{10}(?!\d)/i.test(v)) return "Укажите ИНН из 10 цифр";
    if (!/КПП\s*[:№]?\s*\d{9}(?!\d)/i.test(v)) return "Укажите КПП из 9 цифр";
    return undefined;
  },
  snils: (v) =>
    v.replace(/\D/g, "").length === 11 ? undefined : "СНИЛС - 11 цифр",
  profit: (v) => {
    const n = parseShare(v);
    return Number.isFinite(n) && n > 0 && n <= 100
      ? undefined
      : "Число больше 0 и не больше 100";
  },
};

function checkDate(v: string): string | undefined {
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "Некорректная дата";
  const d = new Date(`${v}T00:00:00`);
  if (
    Number.isNaN(d.getTime()) ||
    d.getDate() !== Number(m[3]) ||
    Number(m[1]) < 1900
  )
    return "Некорректная дата";
  if (d > new Date()) return "Дата из будущего";
  return undefined;
}

export function validateField(
  field: FieldDef,
  raw: string | undefined,
): string | undefined {
  const v = (raw ?? "").trim();
  if (!v) return field.required ? "Обязательное поле" : undefined;

  if (field.minLength !== undefined && v.length < field.minLength)
    return `Минимальная длина - ${field.minLength} симв.`;
  if (field.maxLength !== undefined && v.length > field.maxLength)
    return `Максимальная длина - ${field.maxLength} симв.`;
  if (field.type === "radio" && !field.options?.some((option) => option.value === v))
    return "Выберите один из предложенных вариантов";

  if (field.type === "email") {
    const bad = v
      .split(/[,;\s]+/)
      .filter(Boolean)
      .some((e) => !EMAIL_RE.test(e));
    if (bad) return "Некорректный e-mail";
  }
  if (field.type === "date") {
    const err = checkDate(v);
    if (err) return err;
  }
  return RULES[field.key]?.(v);
}

export function sharesError(authors: AuthorData[]): string | undefined {
  if (authors.length < 2) return undefined;
  const values = authors.map((a) => (a.values.profit ?? "").trim());
  const filled = values.filter(Boolean).length;
  if (filled === 0) return undefined;
  if (filled < values.length) {
    return "Укажите доли всех авторов или очистите все - тогда вознаграждение разделится поровну";
  }
  if (values.some((v) => Number.isNaN(parseShare(v)))) return undefined;
  const sum = sumShares(values);
  return sum === 100
    ? undefined
    : `Сумма долей ${String(sum).replace(".", ",")}%, а должна быть 100%`;
}

export function validateForm(form: FormState): FieldErrors {
  const errors: FieldErrors = {};
  for (const f of SHARED_FIELDS) {
    const err = validateField(f, form.shared[f.key]);
    if (err) errors[sharedFieldId(f.key)] = err;
  }
  for (const a of form.authors) {
    for (const f of AUTHOR_FIELDS) {
      if (f.key === "profit") continue;
      const err = validateField(f, a.values[f.key]);
      if (err) errors[authorFieldId(a.id, f.key)] = err;
    }
  }
  const profit = AUTHOR_FIELDS.find((f) => f.key === "profit");
  if (profit && form.authors.length > 1) {
    for (const a of form.authors) {
      const err = validateField(profit, a.values.profit);
      if (err) errors[authorFieldId(a.id, "profit")] = err;
    }
  }
  const sharesErr = sharesError(form.authors);
  if (sharesErr) errors[SHARES_ERROR_ID] = sharesErr;
  return errors;
}

export function requiredProgress(
  fields: FieldDef[],
  values: Record<string, string>,
): { filled: number; total: number } {
  const required = fields.filter((f) => f.required);
  return {
    total: required.length,
    filled: required.filter((f) => (values[f.key] ?? "").trim()).length,
  };
}

export function formatSnils(v: string): string {
  if (/[^\d\s-]/.test(v)) return v;
  const d = v.replace(/\D/g, "").slice(0, 11);
  return (
    [d.slice(0, 3), d.slice(3, 6), d.slice(6, 9)].filter(Boolean).join("-") +
    (d.length > 9 ? ` ${d.slice(9)}` : "")
  );
}
