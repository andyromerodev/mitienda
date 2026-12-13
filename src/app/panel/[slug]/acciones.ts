"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { conTienda, db, schema } from "@/db";
import { findShopColor } from "@/features/theme/domain/shop-color";
import { requireMiembro } from "@/lib/acceso";
import { STORE_ROLES, type StoreRole } from "@/lib/rbac";
import { type EstadoAccion, esErrorDeNext, mensajeDeError } from "@/lib/acciones";
import { BUCKET_COMPROBANTES, subirObjeto, validarImagen } from "@/lib/storage";
import { getCountryConfig, isValidCountry, isValidCurrencyForCountry } from "@/lib/countries";
import { normalizeRegionForCountry } from "@/lib/locations";
import { parseOptionalCoordinates } from "@/lib/geo";
import { RUBROS } from "@/lib/utils";

/* Equipo ------------------------------------------------------------------- */

export async function agregarEmpleado(slug: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda } = await requireMiembro(slug, ["dueno"]);
    const email = z.email("Correo no válido").parse(String(datos.get("email") ?? "").trim().toLowerCase());
    const rawRol = String(datos.get("rol") ?? "empleado");
    const rol: StoreRole = (STORE_ROLES as readonly string[]).includes(rawRol) ? (rawRol as StoreRole) : "empleado";

    const [usuario] = await db().select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, email));
    if (!usuario) return { error: "Esa persona aún no tiene cuenta. Pídele que se registre primero con ese correo." };

    if (tienda.planId) {
      const [plan] = await db().select().from(schema.planes).where(eq(schema.planes.id, tienda.planId));
      if (plan?.maxEmpleados != null) {
        const [{ total }] = await db()
          .select({ total: count() })
          .from(schema.miembros)
          .where(and(eq(schema.miembros.tiendaId, tienda.id), ne(schema.miembros.rol, "dueno")));
        if (rol !== "dueno" && total >= plan.maxEmpleados) {
          return { error: `Tu plan ${plan.nombre} permite ${plan.maxEmpleados} empleado(s).` };
        }
      }
    }

    await db()
      .insert(schema.miembros)
      .values({ tiendaId: tienda.id, usuarioId: usuario.id, rol })
      .onConflictDoUpdate({ target: [schema.miembros.tiendaId, schema.miembros.usuarioId], set: { rol } });
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: e instanceof z.ZodError ? e.issues[0].message : mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}/equipo`);
  return { ok: "Listo, ya puede entrar al panel." };
}

export async function quitarMiembro(slug: string, usuarioId: string, _: EstadoAccion): Promise<EstadoAccion> {
  try {
    const { tienda, usuario } = await requireMiembro(slug, ["dueno"]);
    if (usuarioId === usuario.id) return { error: "No puedes quitarte a ti mismo." };
    await db().delete(schema.miembros).where(and(eq(schema.miembros.tiendaId, tienda.id), eq(schema.miembros.usuarioId, usuarioId)));
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}/equipo`);
  return { ok: "Miembro quitado." };
}

/* Ajustes ------------------------------------------------------------------ */

const esquemaAjustes = z.object({
  nombre: z.string().trim().min(2).max(80),
  descripcion: z.string().trim().max(1000).optional(),
  whatsapp: z.string().trim().max(20).optional(),
  direccion: z.string().trim().max(200).optional(),
  rubro: z.enum(Object.keys(RUBROS) as [string, ...string[]]),
  departamento: z.string().optional(),
  provincia: z.string().optional(),
  distrito: z.string().optional(),
  pais: z.string().optional(),
  moneda: z.string().optional(),
  color: z.string().max(20).optional(),
  lat: z.string().optional(),
  lng: z.string().optional(),
});

export async function guardarAjustes(slug: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda } = await requireMiembro(slug, ["dueno"]);
    const r = esquemaAjustes.safeParse(Object.fromEntries(datos));
    if (!r.success) return { error: r.error.issues[0].message };
    const pais = isValidCountry(r.data.pais) ? r.data.pais : getCountryConfig(tienda.pais).code;
    const moneda = isValidCurrencyForCountry(r.data.moneda, pais)
      ? r.data.moneda!
      : getCountryConfig(pais).defaultCurrency;
    const punto = parseOptionalCoordinates(r.data.lat, r.data.lng);
    if (!punto.ok) {
      return {
        error:
          punto.reason === "pair"
            ? "Indica latitud y longitud juntas, o déjalas vacías."
            : "La latitud va de -90 a 90 y la longitud de -180 a 180.",
      };
    }
    await conTienda(tienda.id, (tx) =>
      tx
        .update(schema.tiendas)
        .set({
          nombre: r.data.nombre,
          rubro: r.data.rubro,
          descripcion: r.data.descripcion || null,
          whatsapp: r.data.whatsapp?.replace(/\D/g, "") || null,
          direccion: r.data.direccion || null,
          pais,
          moneda,
          ...normalizeRegionForCountry(pais, r.data.departamento, r.data.provincia, r.data.distrito),
          lat: punto.lat == null ? null : punto.lat.toFixed(6),
          lng: punto.lng == null ? null : punto.lng.toFixed(6),
          enDirectorio: datos.get("enDirectorio") === "on",
          color: findShopColor(r.data.color)?.id ?? null,
        })
        .where(eq(schema.tiendas.id, tienda.id)),
    );
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}`, "layout");
  return { ok: "Ajustes guardados." };
}

/* Suscripción por Yape ----------------------------------------------------- */

export async function enviarPagoYape(slug: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda, usuario } = await requireMiembro(slug, ["dueno"]);
    const planId = String(datos.get("plan") ?? "");
    const meses = z.coerce.number().int().min(1).max(12).parse(datos.get("meses") ?? 1);
    const numeroOperacion = String(datos.get("numeroOperacion") ?? "").trim();
    const comprobante = datos.get("comprobante");

    const [plan] = await db().select().from(schema.planes).where(and(eq(schema.planes.id, planId), eq(schema.planes.activo, true)));
    if (!plan) return { error: "Elige un plan." };
    if (!numeroOperacion && !(comprobante instanceof File && comprobante.size > 0)) {
      return { error: "Sube la captura del Yape o escribe el número de operación." };
    }

    const pagoId = crypto.randomUUID();
    let comprobanteClave: string | null = null;
    if (comprobante instanceof File && comprobante.size > 0) {
      const ext = validarImagen(comprobante);
      comprobanteClave = `${tienda.id}/${pagoId}.${ext}`;
      await subirObjeto(BUCKET_COMPROBANTES(), comprobanteClave, comprobante);
    }

    await conTienda(tienda.id, (tx) =>
      tx.insert(schema.pagosSuscripcion).values({
        id: pagoId,
        tiendaId: tienda.id,
        planId: plan.id,
        meses,
        monto: (Number(plan.precioMensual) * meses).toFixed(2),
        metodo: "yape",
        numeroOperacion: numeroOperacion || null,
        comprobanteClave,
        enviadoPor: usuario.id,
      }),
    );
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}/suscripcion`);
  return { ok: "¡Gracias! Revisaremos tu pago y activaremos tu plan en unas horas." };
}
