-- Granular public directory visibility flags per product (all default to true).
ALTER TABLE "productos" ADD COLUMN "visible_en_buscador" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "productos" ADD COLUMN "mostrar_precio_publico" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "productos" ADD COLUMN "mostrar_stock_publico" boolean DEFAULT true NOT NULL;
