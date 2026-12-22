-- Incremental catalog delta: track variant updates with a DB-maintained timestamp.
-- Additive only. Existing variants start with updated_at = now().
ALTER TABLE "variantes" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
-- Keep updated_at current on every UPDATE of a variant, so no update path can forget it.
CREATE OR REPLACE FUNCTION set_variantes_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION set_variantes_updated_at() TO app_tienda;--> statement-breakpoint
DROP TRIGGER IF EXISTS variantes_set_updated_at ON "variantes";--> statement-breakpoint
CREATE TRIGGER variantes_set_updated_at
BEFORE UPDATE ON "variantes"
FOR EACH ROW EXECUTE FUNCTION set_variantes_updated_at();
