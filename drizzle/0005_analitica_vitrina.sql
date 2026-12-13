-- Analítica de la vitrina para el dueño: contadores agregados por día.
-- Una fila por tienda y día (y por producto y día), actualizada con upsert:
-- no se guarda una fila por visita, ni IP, ni user-agent, ni cookies.
CREATE TABLE IF NOT EXISTS "visitas_diarias" (
	"tienda_id" uuid NOT NULL REFERENCES "tiendas"("id") ON DELETE CASCADE,
	"fecha" date NOT NULL,
	"vistas" integer DEFAULT 0 NOT NULL,
	"visitantes" integer DEFAULT 0 NOT NULL,
	"clics_whatsapp" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "visitas_diarias_pk" PRIMARY KEY ("tienda_id", "fecha")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "vistas_producto_diarias" (
	"tienda_id" uuid NOT NULL REFERENCES "tiendas"("id") ON DELETE CASCADE,
	"producto_id" uuid NOT NULL REFERENCES "productos"("id") ON DELETE CASCADE,
	"fecha" date NOT NULL,
	"vistas" integer DEFAULT 0 NOT NULL,
	"clics_whatsapp" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "vistas_producto_diarias_pk" PRIMARY KEY ("producto_id", "fecha")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "vistas_producto_tienda_fecha_idx" ON "vistas_producto_diarias" ("tienda_id", "fecha");
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON visitas_diarias, vistas_producto_diarias TO app_tienda;
--> statement-breakpoint
ALTER TABLE visitas_diarias ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON visitas_diarias TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
--> statement-breakpoint
ALTER TABLE vistas_producto_diarias ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON vistas_producto_diarias TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
