"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUsuario } from "@/lib/acceso";
import { type EstadoAccion, mensajeDeError } from "@/lib/acciones";
import { SUBDOMINIOS_RESERVADOS } from "@/lib/dominio";
import {
  MAX_TIENDAS_EN_PRUEBA_POR_USUARIO,
  MAX_TIENDAS_NUEVAS_POR_DIA,
  frenarRafagas,
} from "@/lib/limites";
import { CAMPO_TURNSTILE, verificarTurnstile } from "@/lib/turnstile";
import { DEFAULT_COUNTRY, getCountryConfig, isValidCountry, isValidCurrencyForCountry } from "@/lib/countries";
import { normalizeRegionForCountry } from "@/lib/locations";
import { RUBROS, slugify } from "@/lib/utils";
import { CreateStoreUseCase } from "@/features/store-approval/application/create-store";
import { DrizzleStoreRequestRepositoryImpl } from "@/features/store-approval/infrastructure/drizzle-store-request-repository";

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
  pais: z.string().optional(),
  moneda: z.string().optional(),
  departamento: z.string().optional(),
  provincia: z.string().optional(),
  distrito: z.string().optional(),
});

export async function crearTienda(_: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  const usuario = await requireUsuario();
  const r = esquemaTienda.safeParse({
    nombre: datos.get("nombre"),
    slug: datos.get("slug") || slugify(String(datos.get("nombre") ?? "")),
    rubro: datos.get("rubro"),
    whatsapp: datos.get("whatsapp") || undefined,
    pais: datos.get("pais") || undefined,
    moneda: datos.get("moneda") || undefined,
    departamento: datos.get("departamento") || undefined,
    provincia: datos.get("provincia") || undefined,
    distrito: datos.get("distrito") || undefined,
  });
  if (!r.success) return { error: r.error.issues[0].message };
  if (SUBDOMINIOS_RESERVADOS.has(r.data.slug)) return { error: "Esa dirección está reservada, elige otra." };

  const h = await headers();
  if (!(await verificarTurnstile(datos.get(CAMPO_TURNSTILE), h.get("cf-connecting-ip")))) {
    return { error: "No pudimos verificar que eres una persona. Inténtalo de nuevo." };
  }

  try {
    await frenarRafagas(usuario.id);

    const pais = isValidCountry(r.data.pais) ? r.data.pais : DEFAULT_COUNTRY;
    const moneda = isValidCurrencyForCountry(r.data.moneda, pais)
      ? r.data.moneda!
      : getCountryConfig(pais).defaultCurrency;
    const region = normalizeRegionForCountry(pais, r.data.departamento, r.data.provincia, r.data.distrito);

    const useCase = new CreateStoreUseCase(new DrizzleStoreRequestRepositoryImpl(), {
      maxPerUser: MAX_TIENDAS_EN_PRUEBA_POR_USUARIO,
      dailyCap: MAX_TIENDAS_NUEVAS_POR_DIA,
    });
    const created = await useCase.execute({
      ownerId: usuario.id,
      nombre: r.data.nombre,
      slug: r.data.slug,
      rubro: r.data.rubro,
      whatsapp: r.data.whatsapp?.replace(/\D/g, "") || null,
      pais,
      moneda,
      departamento: region.departamento,
      provincia: region.provincia,
      distrito: region.distrito,
    });
    if (!created.ok) {
      return { error: created.error };
    }
  } catch (e) {
    const msg = mensajeDeError(e);
    return { error: msg.startsWith("Ya existe") ? "Esa dirección ya está en uso, elige otra." : msg };
  }
  redirect(`/panel/${r.data.slug}`);
}
