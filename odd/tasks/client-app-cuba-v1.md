# Client App — Cuba v1 Plan
Feature: Complete MiTienda client app (Android + iOS + Web API) scoped to Cuba (CU), built with TDD (Red → Green → Refactor).
Status: planned | Scope: Web (`/Users/andy/Documents/mitienda`), Android (`/Users/andy/Documents/mitienda-android`), iOS (`/Users/andy/Documents/mitienda-ios`)

## Specs
- S1: Cuba-only scope (`pais=CU`) for Productos and Tiendas queries; remove `Perú / Cuba` country picker from Settings; location hierarchy uses Cuba's 16 provinces + municipalities; currencies `CUP`, `USD`, `MLC`.
- S2: Remove `mypyme` draft screens (`inventory`, `register`, `more`) from client repos (`mypyme` will live in a separate app/version).
- S3: Add iOS unit test target (`MiTiendaTests`) and follow TDD (Red → Green → Refactor) across Web, Android, and iOS.
- S4: Deploy Web Worker (`pnpm run deploy`) so `tienda_whatsapp` / `whatsapp` are live on `https://app.pidelo.workers.dev`.
- S5: Infinite pagination (`pag` + `hayMas`, 24 items/page) in Productos and Tiendas.
- S6: Real filter chip row in Productos (category/rubro, price range min/max, Cuba province/municipality, in-stock only) backed by `/api/app/clasificados` filters.
- S7: Store detail screen (vitrina) accessible from Tiendas tab and product detail, showing store info, WhatsApp contact, and its products.
- S8: Per-store cart subtotal (when products show numeric prices), unit count badge on the Carrito bottom tab, and short buyer form (name, delivery/address, note) before opening WhatsApp.
- S9: Continuous background sync when an authenticated user modifies favorites or cart + manual "Sincronizar ahora" action in Ajustes > Cuenta.
- S10: Hydrate saved favorites and cart products outside page 1 via `/api/app/clasificados?ids=...` into local Room / SwiftData cache.

## Tasks
### Phase 1 · Base limpia Cuba + iOS Tests + Deploy
- [x] T1 | S1 | inline | commit: pending — Fix `pais=CU` in Android & iOS Productos/Tiendas queries and remove Peru/Cuba selector in Settings (TDD)
- [x] T2 | S2 | inline | commit: pending — Remove `mypyme` draft screens (`inventory`, `register`, `more`) from Android and iOS client repos
- [x] T3 | S3 | inline | commit: pending — Add `MiTiendaTests` XCTest target in `mitienda-ios` with initial domain/store unit tests (TDD)
- [x] T4 | S4 | inline | commit: pending — Deploy Web Worker with `pnpm run deploy` and verify `tienda_whatsapp` live

### Phase 2 · Paginación y fila de chips de filtros
- [x] T5 | S5, S6 | inline | commit: pending — Web: add price range (`min`/`max`) filter support to `leerFiltros` + `buscarProductos` with unit tests (TDD)
- [x] T6 | S5, S6 | inline | commit: pending — Android: add pagination (`pag`/`hayMas`) in Productos & Tiendas + filter chip row (category, price, Cuba province/municipality, in-stock) (TDD)
- [x] T7 | S5, S6 | inline | commit: pending — iOS: add pagination (`pag`/`hayMas`) in Productos & Tiendas + filter chip row (category, price, Cuba province/municipality, in-stock) (TDD)

### Phase 3 · Detalle de tienda
- [x] T8 | S7 | inline | commit: pending — Web: verify/expose store detail + store products endpoint under `/api/app/clasificados` (or store slug filter) with tests (TDD)
- [x] T9 | S7 | inline | commit: pending — Android: add Store Detail screen (Navigation 3) showing store info, WhatsApp button, and its products (TDD)
- [x] T10 | S7 | inline | commit: pending — iOS: add Store Detail view (`NavigationStack`) showing store info, WhatsApp button, and its products (TDD)

### Phase 4 · Carrito completo por tienda + formulario WhatsApp
- [x] T11 | S8 | inline | commit: pending — Android: add per-store subtotal, Carrito tab badge, and buyer info form (name, delivery/address, note) before opening WhatsApp (TDD)
- [x] T12 | S8 | inline | commit: pending — iOS: add per-store subtotal, Carrito tab badge, and buyer info form (name, delivery/address, note) before opening WhatsApp (TDD)

### Phase 5 · Sincronización continua e hidratación fuera de página 1
- [x] T13 | S10 | inline | commit: pending — Web: add `?ids=...` lookup to `/api/app/clasificados` for hydrating saved favorites/cart products outside page 1 (TDD)
- [x] T14 | S9, S10 | inline | commit: pending — Android: background sync on favorite/cart changes when signed in, manual sync in Ajustes > Cuenta, and hydrate missing saved products (TDD)
- [x] T15 | S9, S10 | inline | commit: pending — iOS: background sync on favorite/cart changes when signed in, manual sync in Ajustes > Cuenta, and hydrate missing saved products (TDD)

## Log
- L1: Plan agreed with user on 2026-12-15: Cuba-only client app (`CU`), TDD workflow (Red → Green → Refactor), iOS unit test target, pagination, filter chip row (categories, prices, Cuba location, in-stock), store detail, per-store cart subtotal + badge + buyer WhatsApp form, continuous sync, hydration of favorites/cart outside page 1, and removal of `mypyme` draft screens from client repos.
