-- Client lists belong to the user. The app role is the table owner and bypasses RLS.
-- The store role is not granted access. Rollback: DROP TABLE "carrito_lineas", "favoritos";
CREATE TABLE "favoritos" (
  "usuario_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
  "producto_id" uuid NOT NULL REFERENCES "productos"("id") ON DELETE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "favoritos_pk" PRIMARY KEY("usuario_id","producto_id")
);--> statement-breakpoint
CREATE INDEX "favoritos_usuario_idx" ON "favoritos" ("usuario_id","created_at");--> statement-breakpoint
CREATE TABLE "carrito_lineas" (
  "usuario_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
  "producto_id" uuid NOT NULL REFERENCES "productos"("id") ON DELETE cascade,
  "cantidad" integer NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "carrito_lineas_pk" PRIMARY KEY("usuario_id","producto_id"),
  CONSTRAINT "carrito_lineas_cantidad_ck" CHECK ("cantidad" >= 1 AND "cantidad" <= 999)
);--> statement-breakpoint
ALTER TABLE "favoritos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "carrito_lineas" ENABLE ROW LEVEL SECURITY;
