# MiTienda

Web app multi-tienda: cualquier negocio (minimarket, ropa, repuestos de moto/auto, ferretería…) crea su tienda, publica su catálogo en su propio subdominio y lleva el control de inventario. La suscripción se cobra manualmente por Yape.

## Stack

- **Next.js 16** (App Router, Server Actions) + TypeScript + Tailwind v4 + componentes estilo shadcn/ui
- **Neon Postgres** + **Drizzle ORM**, una sola base con `tienda_id` y **Row Level Security**
- **Better Auth** (correo y contraseña) con roles por tienda: `dueno` / `empleado`, más `es_admin` para la plataforma
- **Neon Object Storage** (API S3) para fotos de productos y comprobantes de Yape
- **Cloudflare Workers** vía **OpenNext** (`@opennextjs/cloudflare`)

## Cómo está organizado

```
src/
  proxy.ts                  # <slug>.dominio -> /tienda/<slug> (subdominio por tienda)
  db/schema.ts              # tablas Drizzle
  db/index.ts               # db() (plataforma) y conTienda() (RLS)
  lib/auth.ts               # Better Auth
  lib/acceso.ts             # requireUsuario / requireMiembro(slug, roles) / requireAdmin
  lib/storage.ts            # subir/borrar/firmar objetos en Neon Object Storage (aws4fetch)
  lib/consultas.ts          # listado y detalle de productos con stock
  app/(publico)/            # landing, /ingresar, /registro
  app/panel/                # panel de la tienda: productos, inventario, equipo, suscripción, ajustes
  app/tienda/[slug]/        # vitrina pública (catálogo, detalle, pedido por WhatsApp)
  app/admin/                # admin de la plataforma: aprobar pagos Yape, suspender tiendas
drizzle/
  0000_inicial.sql          # tablas
  0001_rls.sql              # rol app_tienda, políticas RLS, vista stock_variantes, planes
```

### Multi-tienda y RLS

Todas las tablas de una tienda tienen `tienda_id`. La app se conecta con el rol dueño de las tablas y, para leer o escribir datos de una tienda, usa:

```ts
await conTienda(tienda.id, async (tx) => {
  // dentro de esta transacción Postgres solo ve filas de esa tienda
  return tx.select().from(schema.productos);
});
```

`conTienda` hace `set_config('app.tienda_id', …)` y `SET LOCAL ROLE app_tienda`. Las políticas RLS de `0001_rls.sql` filtran por ese valor, así que un olvido de `where tienda_id = …` no filtra datos de otra tienda, y un insert con otro `tienda_id` falla. Lo que cruza tiendas (auth, membresías, admin de pagos) usa `db()` directamente.

Además, `app_tienda` no puede cambiar `estado`, `plan_id` ni `plan_vence_en` de su tienda, ni borrar o editar movimientos de inventario.

### Catálogo flexible

`productos` → `variantes` (precio, SKU, código de barras, stock mínimo). Ambos tienen `atributos` JSONB (`"compatible con": "Honda CG 125"`, `"talla": "M"`), que se muestran en la vitrina y entran en la búsqueda. Cada rubro sugiere atributos de ejemplo.

### Inventario por movimientos

El stock nunca se guarda como número editable: es la suma de `movimientos_inventario.cantidad` (vista `stock_variantes`). Entradas, salidas, ajustes por conteo físico y devoluciones quedan registrados con usuario, fecha y nota. Las tablas `ventas` / `venta_items` ya existen para la pantalla de caja.

### Roles

| | Dueño | Empleado |
|---|---|---|
| Ver y editar productos, subir fotos | ✓ | ✓ |
| Registrar movimientos de stock | ✓ | ✓ |
| Borrar productos | ✓ | |
| Equipo, suscripción, ajustes | ✓ | |

Admin de plataforma (`user.es_admin = true`): `/admin/pagos` y `/admin/tiendas`.

### Suscripción por Yape (manual)

1. Cada tienda nueva recibe 14 días de prueba con el plan Básico.
2. El dueño va a **Suscripción**, yapea al número configurado (`YAPE_NUMERO`) y sube la captura y/o el número de operación. La captura va al bucket privado `comprobantes`.
3. Un admin entra a `/admin/pagos`, ve la captura (enlace firmado temporal) y aprueba o rechaza.
4. Al aprobar, la tienda pasa a `activa` y el plan se extiende N meses desde hoy o desde el vencimiento vigente (lo que sea mayor).
5. Si el plan vence, la vitrina muestra "no disponible" y el panel avisa para renovar.

Planes iniciales (editables en la tabla `planes`): Básico S/ 29 (100 productos, 1 empleado), Pro S/ 59 (1000, 5), Ilimitado S/ 99.

## Infraestructura ya creada

- Proyecto Neon **mi-tienda** (`shy-butterfly-62723030`), región `aws-us-east-1` (Object Storage aún no existe en São Paulo). Base `mitienda`, rol `mitienda_owner`. Migraciones `0000` y `0001` ya aplicadas.
- Buckets en la rama `main`: `productos` (lectura pública) y `comprobantes` (privado).

## Puesta en marcha local

```bash
pnpm install
cp .env.example .env         # completa DATABASE_URL, BETTER_AUTH_SECRET y credenciales S3
pnpm dev
```

- **DATABASE_URL**: Neon Console → proyecto mi-tienda → Connect (rol `mitienda_owner`, base `mitienda`).
- **Credenciales de storage**: `neon credentials create --scope storage:read --scope storage:write` (o Console → Object storage). `token_id` → `S3_ACCESS_KEY_ID`, `s3_secret_access_key` → `S3_SECRET_ACCESS_KEY`.
- Subdominios en desarrollo: abre `http://<slug>.localhost:3000`. También funciona `http://localhost:3000/tienda/<slug>`.
- Para volverte admin: `update "user" set es_admin = true where email = 'tu@correo.com';`

Migraciones nuevas: edita `src/db/schema.ts`, luego `pnpm db:generate` y `pnpm db:migrate`.

## Deploy en Cloudflare

1. `pnpm exec wrangler login`
2. Ajusta `vars` en `wrangler.jsonc` (dominio, número de Yape, titular).
3. Secretos:
   ```bash
   pnpm exec wrangler secret put DATABASE_URL
   pnpm exec wrangler secret put BETTER_AUTH_SECRET
   pnpm exec wrangler secret put S3_ACCESS_KEY_ID
   pnpm exec wrangler secret put S3_SECRET_ACCESS_KEY
   ```
4. `pnpm run deploy`

En GitHub, el workflow `CI` corre `pnpm test` y `pnpm typecheck` en cada pull request. El deploy solo corre cuando esos checks pasan en un push a `main`, con el secreto `CLOUDFLARE_API_TOKEN`.
5. Dominio con subdominios por tienda: agrega el dominio a Cloudflare, crea un registro DNS comodín `*` (proxied) y descomenta `routes` en `wrangler.jsonc` (dominio raíz como `custom_domain` y `*.dominio/*` como ruta de la zona).

Para probar el Worker localmente: copia `.env` a `.dev.vars` y corre `pnpm preview`.

## Pendiente / siguientes pasos

- Pantalla de caja (POS) que use `ventas` y genere movimientos tipo `venta`.
- Carrito y checkout en la vitrina (hoy el pedido va por WhatsApp).
- Logo de la tienda y orden manual de fotos.
- Recordatorios de vencimiento (Cron Trigger de Cloudflare) y marcar tiendas como `vencida`.
- Imágenes por CDN: hoy se sirven directo desde Neon Object Storage (sin CDN). Se puede poner un dominio de Cloudflare delante como origen.
- `src/proxy.ts` corre en runtime Node; OpenNext lo marca como experimental en Cloudflare. Si da problemas, se puede pasar a `middleware.ts` con runtime edge.
