import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  pgView,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* -------------------------------------------------------------------------- */
/*  Better Auth (usuarios y sesiones). Nombres en inglés porque los usa la     */
/*  librería. `es_admin` marca a los administradores de la plataforma.         */
/* -------------------------------------------------------------------------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  esAdmin: boolean("es_admin").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* -------------------------------------------------------------------------- */
/*  Plataforma: planes, tiendas y miembros                                     */
/* -------------------------------------------------------------------------- */

export const estadoTienda = pgEnum("estado_tienda", ["pendiente", "prueba", "activa", "vencida", "suspendida"]);
export const rolMiembro = pgEnum("rol_miembro", ["dueno", "empleado", "cajero", "almacen"]);

export const planes = pgTable("planes", {
  id: text("id").primaryKey(), // "basico", "pro", ...
  nombre: text("nombre").notNull(),
  precioMensual: numeric("precio_mensual", { precision: 10, scale: 2 }).notNull(),
  maxProductos: integer("max_productos"), // null = ilimitado
  maxEmpleados: integer("max_empleados"),
  activo: boolean("activo").notNull().default(true),
  orden: integer("orden").notNull().default(0),
});

export const tiendas = pgTable(
  "tiendas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    nombre: text("nombre").notNull(),
    rubro: text("rubro").notNull().default("otro"),
    descripcion: text("descripcion"),
    logoUrl: text("logo_url"),
    whatsapp: text("whatsapp"),
    direccion: text("direccion"),
    /** ISO 3166-1 alpha-2 country code ("PE", "CU"). See src/lib/countries.ts */
    pais: text("pais").notNull().default("PE"),
    moneda: text("moneda").notNull().default("PEN"),
    /** Storefront color id (see features/theme); null keeps the default look. */
    color: text("color"),
    estado: estadoTienda("estado").notNull().default("prueba"),
    planId: text("plan_id").references(() => planes.id),
    planVenceEn: timestamp("plan_vence_en", { withTimezone: true }),
    /** Ubigeo INEI: departamento (2 dígitos), provincia (4) y distrito (6). Ver src/lib/ubigeo.ts */
    departamento: text("departamento"),
    provincia: text("provincia"),
    distrito: text("distrito"),
    /** Optional WGS84 point for the distance filter. Null stores stay out of that filter. */
    lat: numeric("lat", { precision: 9, scale: 6 }),
    lng: numeric("lng", { precision: 9, scale: 6 }),
    /** Si la tienda aparece en Clasificados y Ofertas (además debe tener el plan vigente). */
    enDirectorio: boolean("en_directorio").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("tiendas_slug_uq").on(t.slug),
    index("tiendas_directorio_idx").on(t.rubro, t.departamento, t.provincia).where(sql`${t.enDirectorio}`),
  ],
);

export const miembros = pgTable(
  "miembros",
  {
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    usuarioId: text("usuario_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    rol: rolMiembro("rol").notNull().default("empleado"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.tiendaId, t.usuarioId] }), index("miembros_usuario_idx").on(t.usuarioId)],
);

/* -------------------------------------------------------------------------- */
/*  Catálogo flexible: producto -> variantes, con atributos JSONB              */
/*  (sirve igual para un minimarket que para repuestos de moto/auto).         */
/* -------------------------------------------------------------------------- */

export const categorias = pgTable(
  "categorias",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    padreId: uuid("padre_id"),
    nombre: text("nombre").notNull(),
    slug: text("slug").notNull(),
    orden: integer("orden").notNull().default(0),
  },
  (t) => [uniqueIndex("categorias_tienda_slug_uq").on(t.tiendaId, t.slug)],
);

export const productos = pgTable(
  "productos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    categoriaId: uuid("categoria_id").references(() => categorias.id, { onDelete: "set null" }),
    nombre: text("nombre").notNull(),
    slug: text("slug").notNull(),
    descripcion: text("descripcion"),
    marca: text("marca"),
    /** Atributos libres del producto: {"compatible_con": "Honda CG 125", "material": "acero"} */
    atributos: jsonb("atributos").$type<Record<string, string>>().notNull().default({}),
    publicado: boolean("publicado").notNull().default(true),
    /** Whether the product appears in the public directory (/clasificados). */
    visibleEnBuscador: boolean("visible_en_buscador").notNull().default(true),
    /** Whether price is shown in the public directory; false shows "Consultar precio". */
    mostrarPrecioPublico: boolean("mostrar_precio_publico").notNull().default(true),
    /** Whether stock availability is exposed in the public directory. */
    mostrarStockPublico: boolean("mostrar_stock_publico").notNull().default(true),
    /** Etiqueta de la promoción ("2x1", "Liquidación"). Opcional. */
    promo: text("promo"),
    /** Hasta cuándo valen los precios de oferta de sus variantes. null = sin fecha de fin. */
    ofertaHasta: timestamp("oferta_hasta", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("productos_tienda_slug_uq").on(t.tiendaId, t.slug),
    index("productos_recientes_idx").on(t.createdAt).where(sql`${t.publicado}`),
    index("productos_tienda_idx").on(t.tiendaId, t.publicado),
    index("productos_atributos_gin").using("gin", t.atributos),
  ],
);

export const variantes = pgTable(
  "variantes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    productoId: uuid("producto_id")
      .notNull()
      .references(() => productos.id, { onDelete: "cascade" }),
    nombre: text("nombre").notNull().default("Única"),
    sku: text("sku"),
    codigoBarras: text("codigo_barras"),
    /** Atributos que distinguen la variante: {"talla": "M", "color": "rojo"} */
    atributos: jsonb("atributos").$type<Record<string, string>>().notNull().default({}),
    precio: numeric("precio", { precision: 12, scale: 2 }).notNull(),
    /** Precio rebajado. Vale si es menor que `precio` y la oferta del producto no venció. */
    precioOferta: numeric("precio_oferta", { precision: 12, scale: 2 }),
    costo: numeric("costo", { precision: 12, scale: 2 }),
    stockMinimo: integer("stock_minimo").notNull().default(0),
    activa: boolean("activa").notNull().default(true),
    orden: integer("orden").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    /** Maintained by the variantes_set_updated_at trigger; drives the incremental catalog delta. */
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("variantes_producto_idx").on(t.productoId),
    index("variantes_oferta_idx").on(t.productoId).where(sql`${t.precioOferta} is not null`),
    uniqueIndex("variantes_tienda_sku_uq").on(t.tiendaId, t.sku).where(sql`${t.sku} is not null`),
  ],
);

export const imagenesProducto = pgTable(
  "imagenes_producto",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    productoId: uuid("producto_id")
      .notNull()
      .references(() => productos.id, { onDelete: "cascade" }),
    /** Clave del objeto en el bucket de Neon */
    clave: text("clave").notNull(),
    url: text("url").notNull(),
    orden: integer("orden").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("imagenes_producto_idx").on(t.productoId)],
);

/* -------------------------------------------------------------------------- */
/*  Inventario por movimientos. El stock es la suma de `cantidad`.            */
/* -------------------------------------------------------------------------- */

export const tipoMovimiento = pgEnum("tipo_movimiento", ["entrada", "salida", "ajuste", "venta", "devolucion"]);

export const movimientosInventario = pgTable(
  "movimientos_inventario",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    varianteId: uuid("variante_id")
      .notNull()
      .references(() => variantes.id, { onDelete: "cascade" }),
    tipo: tipoMovimiento("tipo").notNull(),
    /** Positivo suma stock, negativo lo resta */
    cantidad: integer("cantidad").notNull(),
    costoUnitario: numeric("costo_unitario", { precision: 12, scale: 2 }),
    nota: text("nota"),
    ventaId: uuid("venta_id"),
    /** Client-generated UUID for idempotent offline sync. */
    clientMutationId: uuid("client_mutation_id"),
    usuarioId: text("usuario_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("movimientos_variante_idx").on(t.varianteId),
    index("movimientos_tienda_fecha_idx").on(t.tiendaId, t.createdAt),
    uniqueIndex("movimientos_tienda_mutation_uq")
      .on(t.tiendaId, t.clientMutationId)
      .where(sql`${t.clientMutationId} is not null`),
  ],
);

/** Vista con el stock actual por variante (security_invoker, respeta RLS). */
export const stockVariantes = pgView("stock_variantes", {
  varianteId: uuid("variante_id").notNull(),
  tiendaId: uuid("tienda_id").notNull(),
  stock: integer("stock").notNull(),
}).existing();

/* -------------------------------------------------------------------------- */
/*  Ventas: caja (mostrador) y pedidos por WhatsApp                           */
/* -------------------------------------------------------------------------- */

export const estadoVenta = pgEnum("estado_venta", ["pendiente", "pagada", "anulada"]);
export const canalVenta = pgEnum("canal_venta", ["mostrador", "web", "whatsapp"]);

export const ventas = pgTable(
  "ventas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    numero: integer("numero").notNull(),
    canal: canalVenta("canal").notNull().default("mostrador"),
    estado: estadoVenta("estado").notNull().default("pagada"),
    clienteNombre: text("cliente_nombre"),
    clienteTelefono: text("cliente_telefono"),
    metodoPago: text("metodo_pago"),
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    /** Pedidos por WhatsApp: "delivery" | "recojo" */
    entrega: text("entrega"),
    direccion: text("direccion"),
    nota: text("nota"),
    /** Descuento por cupón; `total` ya lo tiene restado. Ver src/lib/cupones.ts */
    descuento: numeric("descuento", { precision: 12, scale: 2 }).notNull().default("0"),
    cuponId: uuid("cupon_id").references(() => cupones.id, { onDelete: "set null" }),
    /** Se conserva aunque el cupón se borre. */
    cuponCodigo: text("cupon_codigo"),
    listaPrecioId: uuid("lista_precio_id").references(() => listasPrecios.id, { onDelete: "set null" }),
    /** Preserved even if the price list is deleted. */
    listaPrecioNombre: text("lista_precio_nombre"),
    usuarioId: text("usuario_id").references(() => user.id, { onDelete: "set null" }),
    anuladaAt: timestamp("anulada_at", { withTimezone: true }),
    anuladaPor: text("anulada_por").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("ventas_tienda_numero_uq").on(t.tiendaId, t.numero),
    index("ventas_tienda_fecha_idx").on(t.tiendaId, t.createdAt),
    index("ventas_cupon_idx").on(t.cuponId).where(sql`${t.cuponId} is not null`),
  ],
);

export const ventaItems = pgTable(
  "venta_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    ventaId: uuid("venta_id")
      .notNull()
      .references(() => ventas.id, { onDelete: "cascade" }),
    varianteId: uuid("variante_id")
      .notNull()
      .references(() => variantes.id, { onDelete: "restrict" }),
    descripcion: text("descripcion").notNull(),
    cantidad: integer("cantidad").notNull(),
    precioUnitario: numeric("precio_unitario", { precision: 12, scale: 2 }).notNull(),
    /** Costo de la variante al momento de vender (para calcular ganancia). */
    costoUnitario: numeric("costo_unitario", { precision: 12, scale: 2 }),
  },
  (t) => [index("venta_items_venta_idx").on(t.ventaId)],
);

/* -------------------------------------------------------------------------- */
/*  Listas de precios diferenciadas (Minorista / Mayorista / Estatal)         */
/* -------------------------------------------------------------------------- */

export const tipoListaPrecio = pgEnum("tipo_lista_precio", ["minorista", "mayorista", "estatal"]);

export const listasPrecios = pgTable(
  "listas_precios",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    nombre: text("nombre").notNull(),
    tipo: tipoListaPrecio("tipo").notNull().default("mayorista"),
    /** Optional store-wide percentage discount (0-100) when no variant override is set. */
    descuentoPorcentaje: numeric("descuento_porcentaje", { precision: 5, scale: 2 }),
    cantidadMinima: integer("cantidad_minima").notNull().default(1),
    activa: boolean("activa").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("listas_precios_tienda_nombre_uq").on(t.tiendaId, t.nombre),
    index("listas_precios_tienda_idx").on(t.tiendaId, t.activa),
  ],
);

export const preciosVariante = pgTable(
  "precios_variante",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    listaPrecioId: uuid("lista_precio_id")
      .notNull()
      .references(() => listasPrecios.id, { onDelete: "cascade" }),
    varianteId: uuid("variante_id")
      .notNull()
      .references(() => variantes.id, { onDelete: "cascade" }),
    precio: numeric("precio", { precision: 12, scale: 2 }).notNull(),
    cantidadMinima: integer("cantidad_minima"),
  },
  (t) => [
    uniqueIndex("precios_variante_lista_variante_uq").on(t.listaPrecioId, t.varianteId),
    index("precios_variante_variante_idx").on(t.varianteId),
  ],
);

/* -------------------------------------------------------------------------- */
/*  Cupones de descuento. Se aplican sobre el precio ya rebajado por ofertas.  */
/*  Los usos se cuentan como ventas no anuladas con ese cupon_id.             */
/* -------------------------------------------------------------------------- */

export const tipoCupon = pgEnum("tipo_cupon", ["porcentaje", "monto"]);

export const cupones = pgTable(
  "cupones",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    /** En mayúsculas, sin espacios: "VERANO10" */
    codigo: text("codigo").notNull(),
    tipo: tipoCupon("tipo").notNull(),
    /** Porcentaje (1 a 100) o monto fijo en la moneda de la tienda */
    valor: numeric("valor", { precision: 12, scale: 2 }).notNull(),
    /** Compra mínima (subtotal ya con ofertas). null = sin mínimo */
    minimo: numeric("minimo", { precision: 12, scale: 2 }),
    desde: timestamp("desde", { withTimezone: true }),
    hasta: timestamp("hasta", { withTimezone: true }),
    /** null = ilimitado */
    maxUsos: integer("max_usos"),
    activo: boolean("activo").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("cupones_tienda_codigo_uq").on(t.tiendaId, t.codigo),
    check("cupones_valor_ck", sql`${t.valor} > 0 AND (${t.tipo} <> 'porcentaje' OR ${t.valor} <= 100)`),
  ],
);

/* -------------------------------------------------------------------------- */
/*  Gastos operativos (para cálculo de P&L / ganancia neta)                   */
/* -------------------------------------------------------------------------- */

export const gastosOperativos = pgTable(
  "gastos_operativos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    categoria: text("categoria").notNull().default("otro"),
    descripcion: text("descripcion").notNull(),
    monto: numeric("monto", { precision: 12, scale: 2 }).notNull(),
    fecha: date("fecha").notNull(),
    usuarioId: text("usuario_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("gastos_tienda_fecha_idx").on(t.tiendaId, t.fecha)],
);

/* -------------------------------------------------------------------------- */
/*  Suscripciones cobradas manualmente por Yape                               */
/* -------------------------------------------------------------------------- */

export const estadoPago = pgEnum("estado_pago", ["pendiente", "aprobado", "rechazado"]);

export const pagosSuscripcion = pgTable(
  "pagos_suscripcion",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    planId: text("plan_id")
      .notNull()
      .references(() => planes.id),
    meses: integer("meses").notNull().default(1),
    monto: numeric("monto", { precision: 10, scale: 2 }).notNull(),
    metodo: text("metodo").notNull().default("yape"),
    numeroOperacion: text("numero_operacion"),
    /** Clave del comprobante en el bucket privado */
    comprobanteClave: text("comprobante_clave"),
    estado: estadoPago("estado").notNull().default("pendiente"),
    notaAdmin: text("nota_admin"),
    enviadoPor: text("enviado_por").references(() => user.id, { onDelete: "set null" }),
    revisadoPor: text("revisado_por").references(() => user.id, { onDelete: "set null" }),
    revisadoEn: timestamp("revisado_en", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("pagos_estado_idx").on(t.estado, t.createdAt), index("pagos_tienda_idx").on(t.tiendaId)],
);

/* -------------------------------------------------------------------------- */
/* Listas del cliente (favoritos y carrito). Pertenecen al usuario, no a una   */
/* tienda. La API filtra por usuario_id; el rol de tienda no tiene acceso.     */
/* -------------------------------------------------------------------------- */

export const favoritos = pgTable(
  "favoritos",
  {
    usuarioId: text("usuario_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productoId: uuid("producto_id")
      .notNull()
      .references(() => productos.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: "favoritos_pk", columns: [t.usuarioId, t.productoId] }),
    index("favoritos_usuario_idx").on(t.usuarioId, t.createdAt),
  ],
);

export const carritoLineas = pgTable(
  "carrito_lineas",
  {
    usuarioId: text("usuario_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productoId: uuid("producto_id")
      .notNull()
      .references(() => productos.id, { onDelete: "cascade" }),
    cantidad: integer("cantidad").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: "carrito_lineas_pk", columns: [t.usuarioId, t.productoId] }),
    check("carrito_lineas_cantidad_ck", sql`${t.cantidad} >= 1 AND ${t.cantidad} <= 999`),
  ],
);

/* -------------------------------------------------------------------------- */
/* Analítica de la vitrina (contadores por día, sin datos personales)          */
/* -------------------------------------------------------------------------- */

export const visitasDiarias = pgTable(
  "visitas_diarias",
  {
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    /** Día en hora de Lima. */
    fecha: date("fecha").notNull(),
    vistas: integer("vistas").notNull().default(0),
    /** Navegadores distintos en el día (se marca en el navegador, sin cookies). */
    visitantes: integer("visitantes").notNull().default(0),
    clicsWhatsapp: integer("clics_whatsapp").notNull().default(0),
  },
  (t) => [primaryKey({ name: "visitas_diarias_pk", columns: [t.tiendaId, t.fecha] })],
);

export const vistasProductoDiarias = pgTable(
  "vistas_producto_diarias",
  {
    tiendaId: uuid("tienda_id")
      .notNull()
      .references(() => tiendas.id, { onDelete: "cascade" }),
    productoId: uuid("producto_id")
      .notNull()
      .references(() => productos.id, { onDelete: "cascade" }),
    fecha: date("fecha").notNull(),
    vistas: integer("vistas").notNull().default(0),
    clicsWhatsapp: integer("clics_whatsapp").notNull().default(0),
  },
  (t) => [
    primaryKey({ name: "vistas_producto_diarias_pk", columns: [t.productoId, t.fecha] }),
    index("vistas_producto_tienda_fecha_idx").on(t.tiendaId, t.fecha),
  ],
);

export type Tienda = typeof tiendas.$inferSelect;
export type Plan = typeof planes.$inferSelect;
export type Producto = typeof productos.$inferSelect;
export type Variante = typeof variantes.$inferSelect;
export type Cupon = typeof cupones.$inferSelect;
export type Rol = (typeof rolMiembro.enumValues)[number];
