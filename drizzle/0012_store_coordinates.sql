-- Optional coordinates. Existing stores stay unlocated until an owner saves a point.
-- Rollback: ALTER TABLE "tiendas" DROP COLUMN "lng", DROP COLUMN "lat";
ALTER TABLE "tiendas" ADD COLUMN "lat" numeric(9, 6);--> statement-breakpoint
ALTER TABLE "tiendas" ADD COLUMN "lng" numeric(9, 6);
