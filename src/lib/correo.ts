import "server-only";

type Correo = { para: string; nombre?: string; asunto: string; html: string; texto: string };

/**
 * Envía un correo transaccional con la API HTTP de Brevo (funciona en Workers).
 * Necesita BREVO_API_KEY y CORREO_REMITENTE (un remitente verificado en Brevo).
 * En desarrollo, si falta la clave, solo lo muestra en la consola.
 */
export async function enviarCorreo({ para, nombre, asunto, html, texto }: Correo): Promise<void> {
  const clave = process.env.BREVO_API_KEY;
  const remitente = process.env.CORREO_REMITENTE;
  if (!clave || !remitente) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[correo] (sin BREVO_API_KEY) Para: ${para}\nAsunto: ${asunto}\n${texto}`);
      return;
    }
    throw new Error("Falta BREVO_API_KEY o CORREO_REMITENTE");
  }
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": clave, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "MiTienda", email: remitente },
      to: [{ email: para, ...(nombre ? { name: nombre } : {}) }],
      subject: asunto,
      htmlContent: html,
      textContent: texto,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`Brevo respondió ${r.status}: ${(await r.text()).slice(0, 300)}`);
}

function escapar(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function correoRestablecer(nombre: string, url: string) {
  const saludo = nombre ? `Hola ${nombre},` : "Hola,";
  const texto = `${saludo}

Recibimos un pedido para cambiar la contraseña de tu cuenta de MiTienda.
Abre este enlace para elegir una nueva (vence en 1 hora):

${url}

Si no lo pediste tú, ignora este correo: tu contraseña sigue igual.`;
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111">
  <h1 style="font-size:20px;margin:0 0 16px">Cambia tu contraseña</h1>
  <p>${escapar(saludo)}</p>
  <p>Recibimos un pedido para cambiar la contraseña de tu cuenta de MiTienda. El enlace vence en 1 hora.</p>
  <p style="margin:24px 0"><a href="${escapar(url)}" style="background:#111;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">Elegir nueva contraseña</a></p>
  <p style="font-size:13px;color:#555">Si el botón no funciona, copia este enlace en tu navegador:<br><span style="word-break:break-all">${escapar(url)}</span></p>
  <p style="font-size:13px;color:#555">Si no lo pediste tú, ignora este correo: tu contraseña sigue igual.</p>
</div>`;
  return { asunto: "Cambia tu contraseña de MiTienda", html, texto };
}
