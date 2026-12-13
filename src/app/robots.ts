import type { MetadataRoute } from "next";
import { urlApp } from "@/lib/dominio";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/panel", "/admin", "/api/", "/ingresar", "/registro", "/olvide-contrasena", "/restablecer-contrasena"],
    },
    sitemap: urlApp("/sitemap.xml"),
  };
}
