import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// La app es casi toda dinámica (sesión, subdominio por tienda), así que no
// configuramos caché incremental en R2 por ahora. Si más adelante se usa ISR,
// ver https://opennext.js.org/cloudflare/caching
export default defineCloudflareConfig({});
