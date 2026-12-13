import assert from "node:assert/strict";
import { test } from "node:test";
import { nextPosition, type Category } from "../domain/category";
import { createCategory, moveCategory, renameCategory, type CategoryRepository } from "./manage-categories";

function fake(...names: string[]) {
  let rows: Category[] = names.map((name, i) => ({ id: String(i + 1), name, slug: name.toLowerCase(), position: 0 }));
  const repository: CategoryRepository = {
    list: async () => [...rows].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name)),
    insert: async (category) => void rows.push({ ...category, id: String(rows.length + 1) }),
    update: async (id, changes) => void (rows = rows.map((r) => (r.id === id ? { ...r, ...changes } : r))),
    delete: async (id) => void (rows = rows.filter((r) => r.id !== id)),
  };
  return { repository, names: async () => (await repository.list()).map((r) => r.name), row: (id: string) => rows.find((r) => r.id === id) };
}

test("creates a category with its slug", async () => {
  const f = fake();
  assert.deepEqual(await createCategory(f.repository, "  Frenos de disco "), { ok: true });
  assert.equal(f.row("1")?.slug, "frenos-de-disco");
  assert.equal(f.row("1")?.name, "Frenos de disco");
});

test("rejects empty, symbol-only, too long and repeated names", async () => {
  const f = fake("Frenos");
  for (const name of ["", "   ", "!!!", "a".repeat(81), "FRENOS"]) {
    assert.equal((await createCategory(f.repository, name)).ok, false, name);
  }
  assert.deepEqual(await f.names(), ["Frenos"]);
});

test("renames with a new slug, allows recasing itself and rejects another's name", async () => {
  const f = fake("Frenos", "Llantas");
  assert.equal((await renameCategory(f.repository, "1", "FRENOS")).ok, true);
  assert.equal((await renameCategory(f.repository, "1", "llantas")).ok, false);
  assert.equal((await renameCategory(f.repository, "1", "Pastillas")).ok, true);
  assert.equal(f.row("1")?.slug, "pastillas");
  assert.equal((await renameCategory(f.repository, "9", "Otra")).ok, false);
});

test("moves one step and keeps the ends in place", async () => {
  const f = fake("A", "B", "C");
  await moveCategory(f.repository, "3", "up");
  assert.deepEqual(await f.names(), ["A", "C", "B"]);
  await moveCategory(f.repository, "1", "up");
  assert.deepEqual(await f.names(), ["A", "C", "B"]);
  await moveCategory(f.repository, "1", "down");
  assert.deepEqual(await f.names(), ["C", "A", "B"]);
});

test("a new category goes last only once the shop has ordered them", () => {
  assert.equal(nextPosition([{ position: 0 }, { position: 0 }]), 0);
  assert.equal(nextPosition([{ position: 1 }, { position: 3 }]), 4);
});
