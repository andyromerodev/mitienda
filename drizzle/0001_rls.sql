-- Aislamiento multi-tienda con Row Level Security.
--
-- La app se conecta con el rol dueño de las tablas (no pasa por RLS) y, para
-- todo lo que pertenece a una tienda, abre una transacción con:
--   SELECT set_config('app.tienda_id', '<uuid>', true);
--   SET LOCAL ROLE app_tienda;
-- Desde ese momento Postgres solo deja ver y tocar filas de esa tienda.
-- Ver src/db/index.ts -> conTienda().

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_tienda') THEN
    CREATE ROLE app_tienda NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
GRANT app_tienda TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO app_tienda;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION app_tienda_actual() RETURNS uuid
  LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('app.tienda_id', true), '')::uuid $$;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION app_tienda_actual() TO app_tienda;
--> statement-breakpoint

-- Permisos del rol de tienda --------------------------------------------------
GRANT SELECT ON planes TO app_tienda;
--> statement-breakpoint
GRANT SELECT ON tiendas TO app_tienda;
--> statement-breakpoint
-- Solo datos de perfil: estado, plan y vencimiento los cambia la plataforma.
GRANT UPDATE (nombre, descripcion, logo_url, whatsapp, direccion, rubro) ON tiendas TO app_tienda;
--> statement-breakpoint
GRANT SELECT ON miembros TO app_tienda;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON categorias, productos, variantes, imagenes_producto TO app_tienda;
--> statement-breakpoint
-- Los movimientos de inventario son inmutables: se corrigen con otro movimiento.
GRANT SELECT, INSERT ON movimientos_inventario TO app_tienda;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON ventas, venta_items TO app_tienda;
--> statement-breakpoint
GRANT SELECT, INSERT ON pagos_suscripcion TO app_tienda;
--> statement-breakpoint

-- RLS -------------------------------------------------------------------------
ALTER TABLE tiendas ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tienda_propia ON tiendas TO app_tienda
  USING (id = app_tienda_actual()) WITH CHECK (id = app_tienda_actual());
--> statement-breakpoint
ALTER TABLE miembros ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON miembros TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
--> statement-breakpoint
ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON categorias TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
--> statement-breakpoint
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON productos TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
--> statement-breakpoint
ALTER TABLE variantes ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON variantes TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
--> statement-breakpoint
ALTER TABLE imagenes_producto ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON imagenes_producto TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
--> statement-breakpoint
ALTER TABLE movimientos_inventario ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON movimientos_inventario TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
--> statement-breakpoint
ALTER TABLE ventas ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON ventas TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
--> statement-breakpoint
ALTER TABLE venta_items ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON venta_items TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
--> statement-breakpoint
ALTER TABLE pagos_suscripcion ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aislamiento_tienda ON pagos_suscripcion TO app_tienda
  USING (tienda_id = app_tienda_actual()) WITH CHECK (tienda_id = app_tienda_actual());
--> statement-breakpoint

-- Stock actual = suma de movimientos. security_invoker hace que respete RLS.
CREATE VIEW stock_variantes WITH (security_invoker = true) AS
  SELECT v.id AS variante_id,
         v.tienda_id,
         COALESCE(SUM(m.cantidad), 0)::int AS stock
    FROM variantes v
    LEFT JOIN movimientos_inventario m ON m.variante_id = v.id
   GROUP BY v.id, v.tienda_id;
--> statement-breakpoint
GRANT SELECT ON stock_variantes TO app_tienda;
--> statement-breakpoint

-- Planes iniciales (precios en soles, editables luego desde SQL o un panel admin).
INSERT INTO planes (id, nombre, precio_mensual, max_productos, max_empleados, orden) VALUES
  ('basico', 'Básico', 29.00, 100, 1, 1),
  ('pro', 'Pro', 59.00, 1000, 5, 2),
  ('ilimitado', 'Ilimitado', 99.00, NULL, NULL, 3)
ON CONFLICT (id) DO NOTHING;
