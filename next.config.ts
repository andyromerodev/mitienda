import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Cache Components queda desactivado: casi todo el panel y la vitrina
  // dependen de la sesión o del subdominio, y así el deploy en
  // Cloudflare (OpenNext) es más simple.
  cacheComponents: false,
  experimental: {
    serverActions: {
      // Fotos de productos y comprobantes de Yape se suben por Server Actions.
      bodySizeLimit: "6mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

// Permite usar bindings de Cloudflare (getCloudflareContext) en `next dev`.
initOpenNextCloudflareForDev();
