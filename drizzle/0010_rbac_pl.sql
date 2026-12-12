-- Granular RBAC roles and operating expenses table for P&L.
ALTER TYPE "public"."rol_miembro" ADD VALUE IF NOT EXISTS 'cajero';--> statement-breakpoint
ALTER TYPE "public"."rol_miembro" ADD VALUE IF NOT EXISTS 'almacen';--> statement-breakpoint
CREATE TABLE "gastos_operativos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tienda_id" uuid NOT NULL,
	"categoria" text DEFAULT 'otro' NOT NULL,
	"descripcion" text NOT NULL,
	"monto" numeric(12, 2) NOT NULL,
	"fecha" date NOT NULL,
	"usuario_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "gastos_operativos" ADD CONSTRAINT "gastos_operativos_tienda_id_tiendas_id_fk" FOREIGN KEY ("tienda_id") REFERENCES "public"."tiendas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gastos_operativos" ADD CONSTRAINT "gastos_operativos_usuario_id_user_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gastos_tienda_fecha_idx" ON "gastos_operativos" USING btree ("tienda_id","fecha");--> statement-breakpoint

-- RLS: tenant isolation matching 0001_rls.sql.
GRANT SELECT, INSERT, UPDATE, DELETE ON gastos_operativos TO app_tienda;--> statement-breakpoint
ALTER TABLE gastos_operativos ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON gastos_operativos TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
