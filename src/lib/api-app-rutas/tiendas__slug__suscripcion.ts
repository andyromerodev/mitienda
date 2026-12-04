import { asc, desc, eq } from "drizzle-orm";
import { conTienda, db, schema } from "@/db";
import { diasParaVencer, suscripcionVigente } from "@/lib/acceso";
import { json, miembroApi, ruta } from "@/lib/api-app";

type Ctx = { params: Promise<{ slug: string }> };

/** GET → lo mismo que la página de suscripción del panel (solo dueño). */
export const GET = ruta(async (req, { params }: Ctx) => {
  const { slug } = await params;
  const { tienda } = await miembroApi(req, slug, ["dueno"]);
  const [planes, pagos] = await Promise.all([
    db().select().from(schema.planes).where(eq(schema.planes.activo, true)).orderBy(asc(schema.planes.orden)),
    conTienda(tienda.id, (tx) => tx.select().from(schema.pagosSuscripcion).orderBy(desc(schema.pagosSuscripcion.createdAt)).limit(20)),
  ]);

  return json({
    estado: tienda.estado,
    planId: tienda.planId,
    planVenceEn: tienda.planVenceEn,
    vigente: suscripcionVigente(tienda),
    diasParaVencer: diasParaVencer(tienda),
    moneda: tienda.moneda,
    planes: planes.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      precioMensual: p.precioMensual,
      maxProductos: p.maxProductos,
      maxEmpleados: p.maxEmpleados,
    })),
    yape: { numero: process.env.YAPE_NUMERO ?? null, titular: process.env.YAPE_TITULAR ?? null },
    pagos: pagos.map((p) => ({
      id: p.id,
      planId: p.planId,
      meses: p.meses,
      monto: p.monto,
      estado: p.estado,
      notaAdmin: p.notaAdmin,
      numeroOperacion: p.numeroOperacion,
      fecha: p.createdAt,
    })),
  });
});
