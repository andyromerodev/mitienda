ALTER TABLE "productos" ADD COLUMN "promo" text;--> statement-breakpoint
ALTER TABLE "productos" ADD COLUMN "oferta_hasta" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tiendas" ADD COLUMN "departamento" text;--> statement-breakpoint
ALTER TABLE "tiendas" ADD COLUMN "provincia" text;--> statement-breakpoint
ALTER TABLE "tiendas" ADD COLUMN "distrito" text;--> statement-breakpoint
ALTER TABLE "tiendas" ADD COLUMN "en_directorio" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "variantes" ADD COLUMN "precio_oferta" numeric(12, 2);--> statement-breakpoint
CREATE INDEX "productos_recientes_idx" ON "productos" USING btree ("created_at") WHERE "productos"."publicado";--> statement-breakpoint
CREATE INDEX "tiendas_directorio_idx" ON "tiendas" USING btree ("rubro","departamento","provincia") WHERE "tiendas"."en_directorio";--> statement-breakpoint
CREATE INDEX "variantes_oferta_idx" ON "variantes" USING btree ("producto_id") WHERE "variantes"."precio_oferta" is not null;--> statement-breakpoint

-- La tienda edita su región y si aparece en el directorio.
GRANT UPDATE (departamento, provincia, distrito, en_directorio) ON tiendas TO app_tienda;
--> statement-breakpoint

-- Directorio público (Clasificados y Ofertas) ---------------------------------
-- Las páginas públicas que cruzan tiendas leen con el rol app_publico (ver
-- src/db/index.ts -> conPublico). Solo puede LEER, y Postgres le oculta las
-- tiendas fuera del directorio, suspendidas o con el plan vencido, y los
-- productos y variantes que no están a la venta, aunque la consulta lo olvide.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_publico') THEN
    CREATE ROLE app_publico NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
GRANT app_publico TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO app_publico;
--> statement-breakpoint
GRANT SELECT ON tiendas, categorias, productos, variantes, imagenes_producto, movimientos_inventario, stock_variantes TO app_publico;
--> statement-breakpoint
CREATE POLICY lectura_publica ON tiendas FOR SELECT TO app_publico
  USING (en_directorio AND estado <> 'suspendida' AND plan_vence_en > now());
--> statement-breakpoint
CREATE POLICY lectura_publica ON categorias FOR SELECT TO app_publico
  USING (EXISTS (SELECT 1 FROM tiendas t WHERE t.id = categorias.tienda_id));
--> statement-breakpoint
CREATE POLICY lectura_publica ON productos FOR SELECT TO app_publico
  USING (publicado AND EXISTS (SELECT 1 FROM tiendas t WHERE t.id = productos.tienda_id));
--> statement-breakpoint
CREATE POLICY lectura_publica ON variantes FOR SELECT TO app_publico
  USING (activa AND EXISTS (SELECT 1 FROM productos p WHERE p.id = variantes.producto_id));
--> statement-breakpoint
CREATE POLICY lectura_publica ON imagenes_producto FOR SELECT TO app_publico
  USING (EXISTS (SELECT 1 FROM productos p WHERE p.id = imagenes_producto.producto_id));
--> statement-breakpoint
CREATE POLICY lectura_publica ON movimientos_inventario FOR SELECT TO app_publico
  USING (EXISTS (SELECT 1 FROM variantes v WHERE v.id = movimientos_inventario.variante_id));
