"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { conTienda } from "@/db";
import { createCategory, moveCategory, renameCategory, type CategoryRepository, type CategoryResult } from "@/features/categories/application/manage-categories";
import type { Direction } from "@/features/categories/domain/category";
import { categoryRepository } from "@/features/categories/infrastructure/category-repository";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";
import { requireMiembro } from "@/lib/acceso";
import { type EstadoAccion, esErrorDeNext, mensajeDeError } from "@/lib/acciones";
import { exigirPlanVigente, frenarRafagas } from "@/lib/limites";

/** Membership check, one transaction for the shop, and the panel refresh. */
async function run(
  slug: string,
  work: (repository: CategoryRepository) => Promise<CategoryResult>,
  options: { ok: string; ownerOnly?: boolean; adds?: boolean },
): Promise<EstadoAccion> {
  try {
    const { tienda, usuario } = await requireMiembro(slug, options.ownerOnly ? ["dueno"] : rolesForCatalogWrites());
    if (options.adds) {
      exigirPlanVigente(tienda);
      await frenarRafagas(usuario.id);
    }
    const result = await conTienda(tienda.id, (tx) => work(categoryRepository(tx, tienda.id)));
    if (!result.ok) return { error: result.error };
    revalidatePath(`/panel/${slug}/categorias`);
    return { ok: options.ok };
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
}

const name = (data: FormData) => String(data.get("nombre") ?? "");
const isId = (id: string) => z.uuid().safeParse(id).success;
const missing: CategoryResult = { ok: false, error: "Esa categoría ya no existe." };

export async function crearCategoria(slug: string, _: EstadoAccion, data: FormData): Promise<EstadoAccion> {
  return run(slug, (repository) => createCategory(repository, name(data)), { ok: "Categoría creada.", adds: true });
}

export async function renombrarCategoria(slug: string, id: string, _: EstadoAccion, data: FormData): Promise<EstadoAccion> {
  return run(slug, async (repository) => (isId(id) ? renameCategory(repository, id, name(data)) : missing), { ok: "Nombre guardado." });
}

export async function moverCategoria(slug: string, id: string, direction: Direction, _: EstadoAccion): Promise<EstadoAccion> {
  return run(
    slug,
    async (repository) => {
      if (!isId(id) || (direction !== "up" && direction !== "down")) return missing;
      await moveCategory(repository, id, direction);
      return { ok: true };
    },
    { ok: "" },
  );
}

export async function eliminarCategoria(slug: string, id: string, _: EstadoAccion): Promise<EstadoAccion> {
  return run(
    slug,
    async (repository) => {
      if (!isId(id)) return missing;
      await repository.delete(id);
      return { ok: true };
    },
    { ok: "Categoría eliminada.", ownerOnly: true },
  );
}
