-- Multi-country parameterization for stores (defaults to PE / PEN).
ALTER TABLE "tiendas" ADD COLUMN "pais" text DEFAULT 'PE' NOT NULL;--> statement-breakpoint
-- tiendas has column level UPDATE grants (see 0001_rls.sql).
GRANT UPDATE (pais, moneda) ON tiendas TO app_tienda;
