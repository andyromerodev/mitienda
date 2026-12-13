import { moveId, nextPosition, parseCategoryName, type Category, type Direction } from "../domain/category";

export type CategoryRepository = {
  /** In the order the storefront shows them. */
  list: () => Promise<Category[]>;
  insert: (category: Omit<Category, "id">) => Promise<void>;
  update: (id: string, changes: Partial<Omit<Category, "id">>) => Promise<void>;
  delete: (id: string) => Promise<void>;
};

export type CategoryResult = { ok: true } | { ok: false; error: string };

const repeated = (name: string): CategoryResult => ({ ok: false, error: `Ya tienes una categoría "${name}".` });

export async function createCategory(repository: CategoryRepository, input: string): Promise<CategoryResult> {
  const parsed = parseCategoryName(input);
  if (!parsed.ok) return parsed;
  const categories = await repository.list();
  const existing = categories.find((c) => c.slug === parsed.slug);
  if (existing) return repeated(existing.name);
  await repository.insert({ name: parsed.name, slug: parsed.slug, position: nextPosition(categories) });
  return { ok: true };
}

export async function renameCategory(repository: CategoryRepository, id: string, input: string): Promise<CategoryResult> {
  const parsed = parseCategoryName(input);
  if (!parsed.ok) return parsed;
  const categories = await repository.list();
  if (!categories.some((c) => c.id === id)) return { ok: false, error: "Esa categoría ya no existe." };
  const existing = categories.find((c) => c.id !== id && c.slug === parsed.slug);
  if (existing) return repeated(existing.name);
  // The slug follows the name: the product form finds categories by it.
  await repository.update(id, { name: parsed.name, slug: parsed.slug });
  return { ok: true };
}

export async function moveCategory(repository: CategoryRepository, id: string, direction: Direction): Promise<void> {
  const ids = (await repository.list()).map((c) => c.id);
  const next = moveId(ids, id, direction);
  if (next === ids) return;
  for (const [index, categoryId] of next.entries()) await repository.update(categoryId, { position: index + 1 });
}
