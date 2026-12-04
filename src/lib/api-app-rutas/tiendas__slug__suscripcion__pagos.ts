import { ejecutarAccion, leerFormulario, miembroApi, ruta } from "@/lib/api-app";
import { enviarPagoYape } from "@/app/panel/[slug]/acciones";

type Ctx = { params: Promise<{ slug: string }> };

/** POST multipart { plan, meses, numeroOperacion?, comprobante? } → enviarPagoYape (solo dueño). */
export const POST = ruta(async (req, { params }: Ctx) => {
  const { slug } = await params;
  await miembroApi(req, slug, ["dueno"]);
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => enviarPagoYape(slug, undefined, datos));
});
