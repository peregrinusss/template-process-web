import { del, get, set } from "idb-keyval";
import { useEffect } from "react";
import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import {
  MAX_AUTHORS,
  createAuthor,
  createForm,
  normalizeForm,
} from "@/lib/form";
import type { FormState } from "@/types";

export const FORM_STORAGE_KEY = "rudn-rid-form";

/** IndexedDB через idb-keyval; без IndexedDB (SSR, приватный режим) ничего не сохраняется */
const hasIDB = () => typeof indexedDB !== "undefined";
const idbStorage: StateStorage = {
  getItem: async (name) =>
    hasIDB() ? ((await get<string>(name)) ?? null) : null,
  setItem: async (name, value) => {
    if (hasIDB()) await set(name, value);
  },
  removeItem: async (name) => {
    if (hasIDB()) await del(name);
  },
};

export interface FormStore {
  form: FormState;
  hydrated: boolean;
  updatedAt: string | null;
  setSharedValue: (key: string, value: string, fileName?: string) => void;
  setAuthorValue: (authorId: string, key: string, value: string) => void;
  setAuthorsField: (key: string, values: string[]) => void;
  addAuthor: () => string | null;
  removeAuthor: (authorId: string) => void;
  moveAuthor: (authorId: string, delta: number) => void;
  setForm: (form: FormState) => void;
  reset: () => void;
}

const updatedForm = (form: FormState) => ({
  form,
  updatedAt: new Date().toISOString(),
});

const updateAuthors = (
  form: FormState,
  fn: (a: FormState["authors"]) => FormState["authors"],
) => updatedForm({ ...form, authors: fn(form.authors) });

export const useFormStore = create<FormStore>()(
  persist(
    (setState, getState) => ({
      form: createForm(1),
      hydrated: false,
      updatedAt: null,

      setSharedValue: (key, value, fileName) =>
        setState((state) => {
          const { form } = state;
          const listingName =
            key === "code" ? (fileName ?? "") : form.shared.codeFileName;
          if (
            form.shared[key] === value &&
            form.shared.codeFileName === listingName
          )
            return state;
          const shared = { ...form.shared, [key]: value };
          if (key === "code") shared.codeFileName = listingName ?? "";
          return updatedForm({ ...form, shared });
        }),

      setAuthorValue: (authorId, key, value) =>
        setState((state) => {
          const { form } = state;
          const author = form.authors.find((a) => a.id === authorId);
          if (!author || author.values[key] === value) return state;
          return updateAuthors(form, (list) =>
            list.map((a) =>
              a === author
                ? { ...a, values: { ...a.values, [key]: value } }
                : a,
            ),
          );
        }),

      setAuthorsField: (key, values) =>
        setState((state) => {
          const { form } = state;
          if (form.authors.every((a, i) => a.values[key] === (values[i] ?? "")))
            return state;
          return updateAuthors(form, (list) =>
            list.map((a, i) => ({
              ...a,
              values: { ...a.values, [key]: values[i] ?? "" },
            })),
          );
        }),

      addAuthor: () => {
        const { form } = getState();
        if (form.authors.length >= MAX_AUTHORS) return null;
        const author = createAuthor();
        setState(updateAuthors(form, (list) => [...list, author]));
        return author.id;
      },

      removeAuthor: (authorId) =>
        setState((state) =>
          state.form.authors.length > 1 &&
          state.form.authors.some((a) => a.id === authorId)
            ? updateAuthors(state.form, (list) =>
                list.filter((a) => a.id !== authorId),
              )
            : state,
        ),

      moveAuthor: (authorId, delta) =>
        setState((state) => {
          const { form } = state;
          const from = form.authors.findIndex((a) => a.id === authorId);
          const to = from + delta;
          if (from < 0 || from === to || to < 0 || to >= form.authors.length)
            return state;
          return updateAuthors(form, (list) => {
            const next = [...list];
            [next[from], next[to]] = [next[to], next[from]];
            return next;
          });
        }),

      setForm: (form) => setState(updatedForm(normalizeForm(form))),

      reset: () => setState(updatedForm(createForm(1))),
    }),
    {
      name: FORM_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      skipHydration: true,
      partialize: ({ form, updatedAt }) => ({ form, updatedAt }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as { form?: unknown; updatedAt?: unknown };
        return {
          ...current,
          form: p.form ? normalizeForm(p.form) : current.form,
          updatedAt:
            p.form &&
            typeof p.updatedAt === "string" &&
            Number.isFinite(Date.parse(p.updatedAt))
              ? p.updatedAt
              : null,
        };
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error)
          console.error("Не удалось загрузить сохранённую форму", error);
        useFormStore.setState({ hydrated: true });
      },
    },
  ),
);

/**
 * Загрузить сохранённую форму из IndexedDB (один раз за сессию).
 * Пока возвращает false, форму не показываем: иначе введённое до загрузки
 * перезапишется сохранёнными данными.
 */
let hydrationStarted = false;
export function useFormHydration(): boolean {
  const hydrated = useFormStore((s) => s.hydrated);
  useEffect(() => {
    if (hydrationStarted) return;
    hydrationStarted = true;
    void useFormStore.persist.rehydrate();
  }, []);
  return hydrated;
}
