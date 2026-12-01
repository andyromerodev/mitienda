"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUsuario } from "@/lib/acceso";
import { type EstadoAccion, mensajeDeError } from "@/lib/acciones";
import { SUBDOMINIOS_RESERVADOS } from "@/lib/dominio";
import { RUBROS, slugify } from "@/lib/utils";

const DIAS_PRUEBA = 14;

const esquemaTienda = z.object({
  nombre: z.string().trim().min(2, "El nombre es muy corto").max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "La dirección debe tener al menos 3 caracteres")
    .max(40)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Solo letras minúsculas, números y guiones"),
  rubro: z.enum(Object.keys(RUBROS) as [string, ...string[]]),
  whatsapp: z.string().trim().max(20).optional(),
});

export async function crearTienda(_: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  const usuario = await requireUsuario();
  const r = esquemaTienda.safeParse({
    nombre: datos.get("nombre"),
    slug: datos.get("slug") || slugify(String(datos.get("nombre") ?? "")),
    rubro: datos.get("rubro"),
    whatsapp: datos.get("whatsapp") || undefined,
  });
  if (!r.success) return { error: r.error.issues[0].message };
  if (SUBDOMINIOS_RESERVADOS.has(r.data.slug)) return { error: "Esa dirección está reservada, elige otra." };

  try {
    await db().transaction(async (tx) => {
      const venceEn = new Date(Date.now() + DIAS_PRUEBA * 24 * 60 * 60 * 1000);
      const [tienda] = await tx
        .insert(schema.tiendas)
        .values({ ...r.data, estado: "prueba", planId: "basico", planVenceEn: venceEn })
        .returning({ id: schema.tiendas.id });
      await tx.insert(schema.miembros).values({ tiendaId: tienda.id, usuarioId: usuario.id, rol: "dueno" });
    });
  } catch (e) {
    const msg = mensajeDeError(e);
    return { error: msg.startsWith("Ya existe") ? "Esa dirección ya está en uso, elige otra." : msg };
  }
  redirect(`/panel/${r.data.slug}`);
}
