/**
 * Проверка хранилища формы на fake-indexeddb: npm run check:store
 *  - загрузка сохранённых данных старой схемы (новые поля получают значения по умолчанию);
 *  - добавление, удаление и перестановка авторов;
 *  - изменения пишутся в IndexedDB без служебных полей;
 *  - сброс формы; мусор в хранилище не ломает загрузку.
 */
import "fake-indexeddb/auto";
import assert from "node:assert/strict";
import { get, set } from "idb-keyval";
import { AUTHOR_FIELDS, SHARED_FIELDS } from "@/config/fields";
import { MAX_AUTHORS } from "@/lib/form";
import { FORM_STORAGE_KEY, useFormStore } from "@/store/form-store";

const tick = () => new Promise((r) => setTimeout(r, 20));
const store = () => useFormStore.getState();

async function stored() {
  const raw = await get<string>(FORM_STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

async function step(name: string, fn: () => void | Promise<void>) {
  await fn();
  console.log(`  ✓ ${name}`);
}

async function main() {
  await step("загрузка сохранённой формы старой схемы", async () => {
    await set(
      FORM_STORAGE_KEY,
      JSON.stringify({
        state: { form: { shared: { title: "Моя программа", junk: 1 }, authors: [{ id: "a1", values: { lastname: "Иванов" } }] } },
        version: 1,
      }),
    );
    assert.equal(store().hydrated, false);
    await useFormStore.persist.rehydrate();
    const { form, hydrated } = store();
    assert.equal(hydrated, true);
    assert.equal(form.shared.title, "Моя программа");
    assert.ok(!("junk" in form.shared), "нестроковые значения отбрасываются");
    for (const f of SHARED_FIELDS) assert.equal(typeof form.shared[f.key], "string", `shared.${f.key}`);
    for (const f of AUTHOR_FIELDS) assert.equal(typeof form.authors[0].values[f.key], "string", `author.${f.key}`);
    assert.equal(form.authors[0].id, "a1");
  });

  await step("добавление авторов до максимума", () => {
    while (store().form.authors.length < MAX_AUTHORS) assert.ok(store().addAuthor());
    assert.equal(store().addAuthor(), null, "больше максимума добавить нельзя");
    assert.equal(store().form.authors.length, MAX_AUTHORS);
  });

  await step("удаление и перестановка авторов", () => {
    const ids = store().form.authors.map((a) => a.id);
    store().removeAuthor(ids[1]);
    assert.deepEqual(store().form.authors.map((a) => a.id), ids.filter((id) => id !== ids[1]));
    store().moveAuthor(ids[2], -1);
    assert.equal(store().form.authors[0].id, ids[2], "второй стал первым");
    store().moveAuthor(store().form.authors[0].id, -1);
    assert.equal(store().form.authors[0].id, ids[2]);
    while (store().form.authors.length > 1) store().removeAuthor(store().form.authors[1].id);
    store().removeAuthor(store().form.authors[0].id);
    assert.equal(store().form.authors.length, 1, "последнего автора удалить нельзя");
  });

  await step("изменения сохраняются в IndexedDB", async () => {
    const id = store().form.authors[0].id;
    store().setAuthorValue(id, "snils", "123-456-789 00");
    store().setSharedValue("year", "2030");
    await tick();
    const saved = await stored();
    assert.equal(saved.state.form.shared.year, "2030");
    assert.equal(saved.state.form.authors[0].values.snils, "123-456-789 00");
    assert.ok(!("hydrated" in saved.state), "служебные поля не сохраняются");
  });

  await step("сброс формы", async () => {
    store().addAuthor();
    store().reset();
    await tick();
    assert.equal(store().form.authors.length, 1);
    assert.equal(store().form.shared.title, "");
    assert.equal((await stored()).state.form.shared.title, "");
  });

  await step("мусор в хранилище не ломает загрузку", async () => {
    await set(FORM_STORAGE_KEY, JSON.stringify({ state: { form: { authors: "x", shared: null } }, version: 1 }));
    await useFormStore.persist.rehydrate();
    assert.equal(store().form.authors.length, 1);
    assert.equal(typeof store().form.shared.title, "string");
  });

  console.log("\nВсе проверки пройдены");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
