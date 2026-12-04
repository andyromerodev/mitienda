import { NextResponse, type NextRequest } from "next/server";
import { slugDesdeHost } from "@/lib/dominio";

/**
 * Subdominio por tienda: <slug>.mitienda.pe/<ruta> se reescribe
 * internamente a /tienda/<slug>/<ruta>. El dominio raíz sirve la landing,
 * el panel (/panel) y la administración (/admin).
 */
export function proxy(request: NextRequest) {
  const slug = slugDesdeHost(request.headers.get("host"));
  if (!slug) return NextResponse.next();

  const url = request.nextUrl.clone();
  // En un subdominio de tienda solo existe la vitrina.
  if (url.pathname.startsWith("/panel") || url.pathname.startsWith("/admin") || url.pathname.startsWith("/tienda/")) {
    return new NextResponse("No encontrado", { status: 404 });
  }
  url.pathname = `/tienda/${slug}${url.pathname === "/" ? "" : url.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml)$).*)"],
};
