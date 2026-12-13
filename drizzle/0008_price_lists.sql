-- Differentiated price lists (retail, wholesale, state/institutional) per shop.
CREATE TYPE "public"."tipo_lista_precio" AS ENUM('minorista', 'mayorista', 'estatal');--> statement-breakpoint
CREATE TABLE "listas_precios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tienda_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"tipo" "tipo_lista_precio" DEFAULT 'mayorista' NOT NULL,
	"descuento_porcentaje" numeric(5, 2),
	"cantidad_minima" integer DEFAULT 1 NOT NULL,
	"activa" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "precios_variante" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tienda_id" uuid NOT NULL,
	"lista_precio_id" uuid NOT NULL,
	"variante_id" uuid NOT NULL,
	"precio" numeric(12, 2) NOT NULL,
	"cantidad_minima" integer
);
--> statement-breakpoint
ALTER TABLE "ventas" ADD COLUMN "lista_precio_id" uuid;--> statement-breakpoint
ALTER TABLE "ventas" ADD COLUMN "lista_precio_nombre" text;--> statement-breakpoint
ALTER TABLE "listas_precios" ADD CONSTRAINT "listas_precios_tienda_id_tiendas_id_fk" FOREIGN KEY ("tienda_id") REFERENCES "public"."tiendas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "precios_variante" ADD CONSTRAINT "precios_variante_tienda_id_tiendas_id_fk" FOREIGN KEY ("tienda_id") REFERENCES "public"."tiendas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "precios_variante" ADD CONSTRAINT "precios_variante_lista_precio_id_listas_precios_id_fk" FOREIGN KEY ("lista_precio_id") REFERENCES "public"."listas_precios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "precios_variante" ADD CONSTRAINT "precios_variante_variante_id_variantes_id_fk" FOREIGN KEY ("variante_id") REFERENCES "public"."variantes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ventas" ADD CONSTRAINT "ventas_lista_precio_id_listas_precios_id_fk" FOREIGN KEY ("lista_precio_id") REFERENCES "public"."listas_precios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "listas_precios_tienda_nombre_uq" ON "listas_precios" USING btree ("tienda_id","nombre");--> statement-breakpoint
CREATE INDEX "listas_precios_tienda_idx" ON "listas_precios" USING btree ("tienda_id","activa");--> statement-breakpoint
CREATE UNIQUE INDEX "precios_variante_lista_variante_uq" ON "precios_variante" USING btree ("lista_precio_id","variante_id");--> statement-breakpoint
CREATE INDEX "precios_variante_variante_idx" ON "precios_variante" USING btree ("variante_id");--> statement-breakpoint

-- RLS: tenant isolation matching 0001_rls.sql and 0004_cupones.sql.
GRANT SELECT, INSERT, UPDATE, DELETE ON listas_precios TO app_tienda;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON precios_variante TO app_tienda;--> statement-breakpoint
ALTER TABLE listas_precios ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE precios_variante ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON listas_precios TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON precios_variante TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
