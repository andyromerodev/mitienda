-- Add client_mutation_id to movimientos_inventario for idempotent offline sync.
ALTER TABLE "movimientos_inventario" ADD COLUMN "client_mutation_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "movimientos_tienda_mutation_uq" ON "movimientos_inventario" USING btree ("tienda_id","client_mutation_id") WHERE "client_mutation_id" is not null;
