ALTER TABLE "venta_items" ADD COLUMN "costo_unitario" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "ventas" ADD COLUMN "entrega" text;--> statement-breakpoint
ALTER TABLE "ventas" ADD COLUMN "direccion" text;--> statement-breakpoint
ALTER TABLE "ventas" ADD COLUMN "nota" text;--> statement-breakpoint
ALTER TABLE "ventas" ADD COLUMN "anulada_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "ventas" ADD COLUMN "anulada_por" text;--> statement-breakpoint
ALTER TABLE "ventas" ADD CONSTRAINT "ventas_anulada_por_user_id_fk" FOREIGN KEY ("anulada_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ventas_tienda_fecha_idx" ON "ventas" USING btree ("tienda_id","created_at");