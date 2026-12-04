-- Storefront color picked by the shop owner (null keeps the default look).
ALTER TABLE "tiendas" ADD COLUMN "color" text;--> statement-breakpoint
-- tiendas has column level UPDATE grants (see 0001_rls.sql).
GRANT UPDATE (color) ON tiendas TO app_tienda;
