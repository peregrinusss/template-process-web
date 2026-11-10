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
  setSharedValue: (key: string, value: string) => void;
  setAuthorValue: (authorId: string, key: string, value: string) => void;
  setAuthorsField: (key: string, values: string[]) => void;
  addAuthor: () => string | null;
  removeAuthor: (authorId: string) => void;
  moveAuthor: (authorId: string, delta: number) => void;
  setForm: (form: FormState) => void;
  reset: () => void;
}

const updateAuthors = (
  form: FormState,
  fn: (a: FormState["authors"]) => FormState["authors"],
) => ({
  form: { ...form, authors: fn(form.authors) },
});

export const useFormStore = create<FormStore>()(
  persist(
    (setState, getState) => ({
      form: createForm(1),
      hydrated: false,

      setSharedValue: (key, value) =>
        setState(({ form }) => ({
          form: { ...form, shared: { ...form.shared, [key]: value } },
        })),

      setAuthorValue: (authorId, key, value) =>
        setState(({ form }) =>
          updateAuthors(form, (list) =>
            list.map((a) =>
              a.id === authorId
                ? { ...a, values: { ...a.values, [key]: value } }
                : a,
            ),
          ),
        ),

      setAuthorsField: (key, values) =>
        setState(({ form }) =>
          updateAuthors(form, (list) =>
            list.map((a, i) => ({
              ...a,
              values: { ...a.values, [key]: values[i] ?? "" },
            })),
          ),
        ),

      addAuthor: () => {
        const { form } = getState();
        if (form.authors.length >= MAX_AUTHORS) return null;
        const author = createAuthor();
        setState(updateAuthors(form, (list) => [...list, author]));
        return author.id;
      },

      removeAuthor: (authorId) =>
        setState(({ form }) =>
          form.authors.length > 1
            ? updateAuthors(form, (list) =>
                list.filter((a) => a.id !== authorId),
              )
            : {},
        ),

      moveAuthor: (authorId, delta) =>
        setState(({ form }) => {
          const from = form.authors.findIndex((a) => a.id === authorId);
          const to = from + delta;
          if (from < 0 || to < 0 || to >= form.authors.length) return {};
          return updateAuthors(form, (list) => {
            const next = [...list];
            [next[from], next[to]] = [next[to], next[from]];
            return next;
          });
        }),

      setForm: (form) => setState({ form: normalizeForm(form) }),

      reset: () => setState({ form: createForm(1) }),
    }),
    {
      name: FORM_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      skipHydration: true,
      partialize: ({ form }) => ({ form }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as { form?: unknown };
        return {
          ...current,
          form: p.form ? normalizeForm(p.form) : current.form,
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
