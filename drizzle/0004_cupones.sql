-- Cupones de descuento por tienda. Se aplican sobre el precio ya rebajado por
-- ofertas. Los usos se cuentan como ventas no anuladas con ese cupon_id.
CREATE TYPE "public"."tipo_cupon" AS ENUM('porcentaje', 'monto');--> statement-breakpoint
CREATE TABLE "cupones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tienda_id" uuid NOT NULL,
	"codigo" text NOT NULL,
	"tipo" "tipo_cupon" NOT NULL,
	"valor" numeric(12, 2) NOT NULL,
	"minimo" numeric(12, 2),
	"desde" timestamp with time zone,
	"hasta" timestamp with time zone,
	"max_usos" integer,
	"activo" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cupones_valor_ck" CHECK ("valor" > 0 AND ("tipo" <> 'porcentaje' OR "valor" <= 100))
);
--> statement-breakpoint
ALTER TABLE "ventas" ADD COLUMN "descuento" numeric(12, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "ventas" ADD COLUMN "cupon_id" uuid;--> statement-breakpoint
ALTER TABLE "ventas" ADD COLUMN "cupon_codigo" text;--> statement-breakpoint
ALTER TABLE "cupones" ADD CONSTRAINT "cupones_tienda_id_tiendas_id_fk" FOREIGN KEY ("tienda_id") REFERENCES "public"."tiendas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cupones_tienda_codigo_uq" ON "cupones" USING btree ("tienda_id","codigo");--> statement-breakpoint
ALTER TABLE "ventas" ADD CONSTRAINT "ventas_cupon_id_cupones_id_fk" FOREIGN KEY ("cupon_id") REFERENCES "public"."cupones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ventas_cupon_idx" ON "ventas" USING btree ("cupon_id") WHERE "cupon_id" is not null;--> statement-breakpoint

-- RLS: cada tienda solo ve y toca sus cupones (mismo patrón que 0001_rls.sql).
GRANT SELECT, INSERT, UPDATE, DELETE ON cupones TO app_tienda;--> statement-breakpoint
ALTER TABLE cupones ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON cupones TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
