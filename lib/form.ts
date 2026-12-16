import { AUTHOR_FIELDS, NO_RESEARCH_TOPIC, SHARED_FIELDS, type FieldDef } from "@/config/fields";
import type { AuthorData, FieldValues, FormState } from "@/types";

export const MAX_AUTHORS = 9;

const defaults = (fields: FieldDef[]): FieldValues =>
  Object.fromEntries(fields.map((f) => [f.key, f.defaultValue ?? ""]));

export const clampAuthorCount = (n: number): number =>
  Number.isFinite(n) ? Math.min(Math.max(1, Math.trunc(n)), MAX_AUTHORS) : 1;

// «1 автор», «3 автора», «5 авторов» (до MAX_AUTHORS)
export const formatAuthorCount = (n: number): string =>
  `${n} ${n === 1 ? "автор" : n < 5 ? "автора" : "авторов"}`;

let seq = 0;
export function newAuthorId(): string {
  seq += 1;
  return `a${Date.now().toString(36)}${seq}`;
}

export function createDefaultShared(): FieldValues {
  return defaults(SHARED_FIELDS);
}

export function createAuthor(values: FieldValues = {}): AuthorData {
  return {
    id: newAuthorId(),
    values: { ...defaults(AUTHOR_FIELDS), ...values },
  };
}

export function createForm(authorCount = 1): FormState {
  return {
    shared: createDefaultShared(),
    authors: Array.from({ length: clampAuthorCount(authorCount) }, () =>
      createAuthor(),
    ),
  };
}

// Восстановление из хранилища

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function mergeValues(base: FieldValues, raw: unknown): FieldValues {
  const out = { ...base };
  if (isRecord(raw)) {
    for (const [k, v] of Object.entries(raw)) if (typeof v === "string") out[k] = v;
  }
  return out;
}

function normalizeAuthor(raw: unknown): AuthorData {
  const r = isRecord(raw) ? raw : {};
  return {
    id: typeof r.id === "string" && r.id ? r.id : newAuthorId(),
    values: mergeValues(defaults(AUTHOR_FIELDS), r.values),
  };
}

export function normalizeForm(raw: unknown): FormState {
  const r = isRecord(raw) ? raw : {};
  const authors = Array.isArray(r.authors) ? r.authors.slice(0, MAX_AUTHORS).map(normalizeAuthor) : [];
  const shared = mergeValues(createDefaultShared(), r.shared);
  if (shared.nir.trim() === "-") shared.nir = NO_RESEARCH_TOPIC;
  return {
    shared,
    authors: authors.length ? authors : [createAuthor()],
  };
}

export function authorHasData(author: AuthorData): boolean {
  return AUTHOR_FIELDS.some((f) => {
    const v = (author.values[f.key] ?? "").trim();
    return v !== "" && v !== (f.defaultValue ?? "");
  });
}
