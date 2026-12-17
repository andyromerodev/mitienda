# Store app ("MiTienda Negocio")

Planner and reviewer: Claude. Implementer: any agent (Gemini, DeepSeek, …). Status: planned.
Branch in every touched repo: `feat/store-app-<phase>` (for example `feat/store-app-p0`), from `main`.
Read first: `odd/implementer-guide.md` (architecture, MVI, tests, git, reporting). It is mandatory.

## Goal

A second native app for store members (owner, employee, cashier, warehouse) to see the store summary, manage inventory and sell at the counter, offline-first. It lives **in the existing repos** as a second app, next to the client app, sharing one module of common code. Each app is published separately.

## Decisions (agreed with the owner, 2026-12-17)

- D1. Same repos, two apps: iOS gets a second target in `MiTienda.xcodeproj`; Android gets a second application module. No new repos.
- D2. Common code moves to a shared module used by both apps: iOS local Swift package `MiTiendaKit`; Android library modules under `:core`.
- D3. Same backend (`/api/app/...`) and same accounts (Better Auth). The store app never creates stores; that stays on the web (`/panel/nueva`).
- D4. Work goes in phases. Each phase ends with a review by Claude before the next one starts.
- D5. New stores need the platform owner's approval (option A, owner 2026-12-17). A store request waits as "pendiente" until approved in `/admin/tiendas`. See PA.
- D6. The store app offers signup (employees need an account before the owner adds them). An account without stores sees nothing of any store.

## Assumptions (owner to confirm before P1 ships)

- A1. Display name "MiTienda Negocio"; bundle id / applicationId `pe.mitienda.negocio`.

## Phases

| Phase | Content | Repos |
|---|---|---|
| PA | Store approval: new stores wait for the platform owner's approval. | Web |
| P0 | Extract common code into the shared module. **No visible change** in the client app. | iOS, Android |
| P1 | Store app skeleton: login/signup, store picker, permissions, Resumen, Más. Web: `permisos` in `GET /api/app/tiendas`, cost hidden from non-owners. | Web, iOS, Android |
| P2 | Inventario: list, search, low stock, variant detail, stock movements offline. | iOS, Android |
| P3 | Caja: incremental catalog fix (web), offline catalog, cart, price lists, payment, queued sales, barcode scan. | Web, iOS, Android |
| P4 | Pedidos: API for web/WhatsApp orders, list, confirm, cancel. | Web, iOS, Android |
| Later | Productos (create/edit, images), reports, push notifications: separate plans. | — |

PA and P0 are independent (different repos) and may run in parallel.

---

## PA · Store approval (web)

Risk: database migration and access control. Claude reviews this phase before merge; test against a local database only.

### Specs

- PA-S1. Migration (additive only): add value `pendiente` to enum `estado_tienda`. `plan_vence_en` stays nullable and is `null` while pending. Existing stores are not touched. Write the SQL migration in the project's existing migration folder and style; do not apply it to Neon (the owner does).
- PA-S2. `/panel/nueva` creates the store with `estado = 'pendiente'`, `planVenceEn = null`, and the creator as `dueno`, then redirects to `/panel/{slug}`. Keep the current form, validation and the daily cap. The per-user limit counts stores in `pendiente` **or** `prueba` (one at a time): "Ya tienes una tienda en revisión o en prueba."
- PA-S3. While pending, `/panel/{slug}` and every sub-page show only a waiting page: "Tu solicitud para «{nombre}» está en revisión. Te avisaremos por correo cuando sea aprobada." with the support WhatsApp link. No other panel section is reachable (check the layout, not page by page).
- PA-S4. A pending store is invisible to the public: not in `/clasificados`, `/ofertas`, the directory, the sitemap, or `/tienda/{slug}` (404). Its products are not listed anywhere public.
- PA-S5. API: `GET /api/app/tiendas` lists it with `estado: "pendiente"`; every `/api/app/tiendas/{slug}/...` route answers 403 "Tu tienda está pendiente de aprobación." (one check in `miembroApi`, not per route).
- PA-S6. `/admin/tiendas`: a "Pendientes" filter shown first with its count. Each request shows name, slug, rubro, country/province, WhatsApp, owner email and request date, with two actions:
  - **Aprobar** → `estado = 'prueba'`, `planVenceEn = now + DIAS_PRUEBA` (the trial starts at approval). Email to the owner (existing Brevo sender in `src/lib/correo.ts`): subject "Tu tienda fue aprobada", body with the panel link.
  - **Rechazar** → reason required; email to the owner with the reason; the store is deleted (it has no data, because a pending store cannot use the panel). The owner account stays.
  - Both only for platform admins (reuse the current `/admin` guard); both idempotent (approving twice does nothing more).
- PA-S7. Email failures do not undo the approval or rejection; they show "Aprobada, pero no se pudo enviar el correo." to the admin.
- PA-S8. Audit every query that filters by `estado` or `planVenceEn` (`suscripcionVigente`, directory, sitemap, access helpers, admin lists) and list in the report how each treats `pendiente`.

### Tasks

- [x] PA-T1 — Migration + schema enum; pure domain rules (`canCreateStore`, store visibility, approve/reject transitions) in `src/features/store-approval/domain` with tests. (`781718a`)
- [x] PA-T2 — Creation as pending, waiting page, public visibility, `miembroApi` check, with tests. (`e8b7275`)
- [x] PA-T3 — Admin list, approve and reject actions with emails, with tests (use cases with fake email and repository ports). (`468e364`)

### Verification

- `pnpm test`, `pnpm typecheck`, `pnpm build`.
- Local dev server and local DB with the migration applied: create a store (pending, waiting page, not in directory, `/tienda/{slug}` 404, API 403); approve (trial dates set, visible, panel works); create another and reject (deleted, account still logs in). Screenshots: waiting page, admin pending list.

### Review (Claude, 2026-12-17)

Verdict: PA-S1, S2, S4, S5, S6, S7 met in code; PA-S3 partly met; PA-S8 and the end-to-end run not shown.

Checked: `pnpm test` 128/128, `pnpm typecheck` 0, `pnpm build` 0. `pnpm lint` has 1 error and 6 warnings, the same on `main` (not from this branch). Approve and reject only touch rows still `pendiente` (conditional update/delete in a transaction), so they are idempotent and cannot delete an approved store. `requireAdmin` guards both actions.

#### Fixes

- [x] PA-R1 (PA-S3, access) — The waiting page lives only in `src/app/panel/[slug]/layout.tsx`. Server Actions under `/panel/[slug]` (26 call sites) use `requireMiembro`, which does not check `estado`, so a member of a pending store can still run them by posting the action directly (create products, invite team, change settings). Enforce it in `requireMiembro` (`src/lib/acceso.ts`): throw "Tu tienda está pendiente de aprobación." when `!isPanelAccessible(tienda.estado)`. The layout needs the store to render the waiting page: give it a separate lookup (or an explicit option such as `{ allowPending: true }` used only by the layout). Test: an action on a pending store is rejected; the layout still shows the waiting page. (`135b08d`)
- [x] PA-R2 (admin guard) — `cambiarEstadoTienda` (`src/app/admin/acciones.ts`) can move a pending store to `activa` or `suspendida`; the UI hides it, the server does not. Reject when the current state is `pendiente` ("Apruébala o recházala primero."), with a test. (`884330d`)
- [x] PA-R3 (clean code) — `ApproveStoreUseCase` and `RejectStoreUseCase` call the domain transitions with the literal `"pendiente"`, so `changed: false` can never happen and the domain check is dead code; the real guard is the repository's `where estado = 'pendiente'`. Either read the current state and pass it to the transition, or drop the transition call and keep the domain only for `reason` validation and the trial date. Keep the existing tests meaningful. (`135b08d`)
- [x] PA-R4 (PA-S8, report) — Done in the implementer's report (2026-12-17): `suscripcionVigente`, RLS `app_publico` + `filtrosTienda` (clasificados, ofertas, `/api/app/clasificados`), sitemap, `tiendaPublica` 404, panel layout, `miembroApi` 403, `/api/app/tiendas`, per-user limit (`pendiente` or `prueba`), admin lists.
- [x] PA-R5 (verification) — Run by Claude on 2026-12-17 against a temporary Neon branch `qa-store-approval` (from `desarrollo`, migration `0014` applied, branch deleted afterwards; launch config `web-qa-store-approval` in `.claude/launch.json` rebuilds it by name). Results: migration adds `pendiente`, existing 13 stores unchanged; new store is `pendiente` with `plan_vence_en` null; panel and sub-pages show only the waiting page; `/tienda/{slug}` 404; `/api/app/tiendas/{slug}/resumen` 403 with the expected message; `/api/app/tiendas` lists `estado: "pendiente"`; a second request by the same user shows "Ya tienes una tienda en revisión o en prueba."; admin list shows the request; approve → `prueba`, `plan_vence_en` = approval + 7 days, panel, storefront and API open; reject with reason → store deleted, the account still logs in.
- [x] PA-R6 (PA-S7, found in the run) — After Aprobar or Rechazar the card disappears on revalidation, so the admin never sees the result message ("Tienda aprobada.", "Aprobada, pero no se pudo enviar el correo.", …). Show it where it survives the revalidation (a message at the top of `/admin/tiendas`, for example via a redirect with a query param or a toast). Test the email-failure message path. (`884330d`)
- [x] PA-R7 (copy, found in the run) — `/panel/nueva` still says "Tienes 7 días de prueba gratis, con hasta 20 productos. Luego pagas por Yape." Explain the review: "Revisaremos tu solicitud y te avisaremos por correo. Al aprobarla tendrás 7 días de prueba gratis, con hasta 20 productos." (keep the numbers from the existing constants). Change the submit button to "Enviar solicitud". (`884330d`)

Verification for the fixes: `pnpm test`, `pnpm typecheck`, `pnpm build`.

#### Review of the fixes (Claude, 2026-12-17)

PA-R1, R2, R3, R6, R7 verified in code. `pnpm test` 134/134, typecheck 0, build 0, lint unchanged from `main`. Re-ran on a temporary Neon branch (deleted afterwards): pending store sub-pages show only the waiting page; approve redirects with the banner "Aprobada, pero no se pudo enviar el correo." (local run, no mail delivery); copy and button updated.

- [x] PA-R8 (logs, found in the run) — Every visit to a page under `/panel/{slug}` of a pending store logs a server error `Error: Tu tienda está pendiente de aprobación.` (pages render in parallel with the layout and call `requireMiembro` without `allowPending`). The user sees the waiting page, but production logs fill with false errors. In `requireMiembro`, when the store is pending and `allowPending` is not set, call `notFound()` instead of throwing an `Error`: it is a Next control-flow signal, is not logged as an error, and Server Actions rethrow it through `esErrorDeNext` (a pending owner never sees action forms, because the layout hides them). `miembroApi` keeps its 403 with the message. Update `assertPanelMemberAccess` and its tests accordingly (for example, return a boolean that `requireMiembro` turns into `notFound()`). Verify by visiting `/panel/{slug}/productos` of a pending store: waiting page shown, no error in the server log. (`541fc0c`)
- [x] PA-R9 (UI, minor) — The `/admin/tiendas` banner always uses the success style and check icon, also for "Aprobada, pero no se pudo enviar el correo." and "Rechazada, pero no se pudo enviar el correo.". Use a warning style for those (pass a `tipo=aviso|exito` param or derive it from the result in the action). (`b2f5fd9`)

Verified by Claude on 2026-12-17: `pnpm test` 134/134, typecheck 0, build 0; on a temporary Neon branch (deleted afterwards) pending sub-pages show the waiting page with no server error logged, API 403, and the email-failure banner uses the warning style. PA review closed.

---

## P0 · Shared module (refactor only)

### Specs

- P0-S1. The client app behaves exactly as before: same screens, same texts, same themes and accents, same transitions, same login/signup/forgot/delete account, same favorites/cart sync. All existing tests pass unchanged except for import or module path changes.
- P0-S2. Shared code lives in the shared module, split by concern:

  | Concern | iOS (`Packages/MiTiendaKit`, products) | Android (modules) | Moves in |
  |---|---|---|---|
  | Network | `MiTiendaNetwork` | `:core:network` | API client, error type (`APIErrorMessage` / Kotlin equivalent), session cookie store |
  | Design | `MiTiendaDesign` | `:core:designsystem` | `MiTiendaColor` / `MiTiendaTheme`, theme and accent domain (`AppTheme`, contrast calculator), appearance repository + `AppearanceStore`/`AppearanceCard` (and Android ViewModel), `TelegramBottomBar`, `FloatingSearchBar`, `EffectChannel` (iOS), `NavigationStackConfigurator` (iOS), screen transition specs from `odd/tasks/screen-transitions.md` |
  | Auth | `MiTiendaAuth` | `:core:auth` | Session feature: `ClientUser`, `ISessionRepository`, login, signup, forgot password, logout, delete account, observe/get current session, their data sources, DTOs, mappers, `SessionStore` / `SessionViewModel`, `LoginView` / `LoginScreen` |

- P0-S3. What stays in the client app: Classifieds, Stores, Favorites, Cart, client list sync (`IClientSyncRepository`, `SyncClientListsUseCase`, `ClientSyncRepositoryImpl`, `SyncDTOs`), `CubaLocations`, `ClientScreens`, `AppTab`, `RootView`/`RootScreen`, Room `MiTiendaDatabase`, and every composition root (`*Assembly`).
- P0-S4. A type that mixes shared and client-only parts is split, not moved whole. Example: if `ClientSettings` holds theme and client-only preferences, the theme part moves to Design and the rest stays. The post-login sync is triggered by the client app (it observes the session), not by the Auth module.
- P0-S5. The login screen takes configuration from its caller: `allowsSignup: Bool` (client app `true`) and an optional footer action. Texts stay as today.
- P0-S6. Shared modules have no dependency on any app module or on each other in a cycle: Network ← Auth; Design has no dependency on Network or Auth. Each module exposes only what the apps use (`public` on iOS; `internal` by default on Android, `public` only for the API).
- P0-S7. Module tests: move the existing tests of moved code into the module's test target and run them there.

### Tasks

- [ ] P0-T1 (iOS) — Create `Packages/MiTiendaKit` (Swift tools 5.10, platform iOS 17) with the three products and their test targets. Add it to the project as a local package dependency of `MiTienda`.
- [ ] P0-T2 (iOS) — Move Network, then Design, then Auth (one commit each), fixing access levels and imports. Move the matching tests from `MiTiendaTests`.
- [ ] P0-T3 (Android) — Create `:core:network`, `:core:designsystem`, `:core:auth` as Android library modules (namespace `pe.mitienda.core.<name>`, same compile/min/target SDK, Java 21, Compose where needed). Keep dependency versions identical to `app`.
- [ ] P0-T4 (Android) — Move Network, then Design, then Auth (one commit each), with their unit tests under each module's `src/test`.

### Verification

- iOS: `xcodebuild test … -scheme MiTienda` and `xcodebuild test … -scheme MiTiendaKit-Package` (same destination).
- Android: `./gradlew testDebugUnitTest :app:assembleDebug`.
- Manual on simulator/emulator, client app: launch with each theme (Claro, Oscuro, Arena) and one non-default accent; open product → detail → back (transition); login, logout. Screenshots: Productos in Oscuro and the login screen, both platforms.
- `git diff --stat main` shows moves and import changes only; any logic change must be listed in the report as a deviation.

---

## P1 · Store app skeleton

### Web (small, first)

- P1-S1. `GET /api/app/tiendas` adds to each store `permisos: { caja, pedidos, catalogo, inventario, finanzas }`, booleans computed with `canAccessPOS`, `canAccessOrders`, `canManageCatalog`, `canAccessInventory`, `canViewFinancials` from `src/lib/rbac.ts`. Existing fields unchanged. Test the mapping for the four roles.

- P1-S1b. Cost data only for owners. `GET /api/app/tiendas/{slug}/variantes/{id}/movimientos` returns `variante.costo` and each movement's `costoUnitario` only when `canViewFinancials(rol)`; for other roles the fields are omitted (not `null`). Audit every other `/api/app` route for cost, margin or sales totals with the same rule and list what you checked in the report. Tests: owner gets the fields; empleado, cajero and almacen do not.

### Apps

- P1-S2. New app target: iOS target and scheme `MiTiendaNegocio` (bundle `pe.mitienda.negocio`, display name "MiTienda Negocio"); Android module `:app-negocio` (applicationId `pe.mitienda.negocio`, label "MiTienda Negocio"). Its own icon placeholder (same mark, different background color is enough). It depends only on the shared modules plus its own features.
- P1-S3. Layout (iOS `MiTiendaNegocio/`, Android `app-negocio/src/main/java/pe/mitienda/negocio/`): `Features/{StorePicker,Summary,More}` (later `Inventory`, `Checkout`), `Shell`, `Composition`. Same layering rules as the guide.
- P1-S4. **Login and signup.** Shared login with `allowsSignup = true` (same signup and forgot password as the client app) and a footer link "¿Quieres vender con MiTienda? Solicita tu tienda en la web" that opens `https://app.pidelo.workers.dev/panel/nueva` in the browser.
- P1-S5. **Store picker** (`GET /api/app/tiendas`):
  - 0 stores: "Aún no perteneces a ninguna tienda. Pídele al dueño que te agregue en Equipo con este correo: {email}." plus the web link to request a store and "Cerrar sesión". A "Volver a revisar" action reloads the list.
  - A store with `estado: "pendiente"` is listed with the badge "En revisión" and cannot be opened (message as in PA-S3).
  - 1 store: selected automatically.
  - 2+: list with name, rubro, role label (Dueño, Empleado, Cajero / Vendedor, Almacén) and a badge when `estado` is `vencida` or `suspendida`.
  - The selected `slug` is persisted (UserDefaults / DataStore) and restored at launch. If it is no longer in the list, show the picker.
- P1-S6. **Shell.** Bottom bar (shared `TelegramBottomBar`) with only the tabs that exist and the user can use: P1 has **Resumen** and **Más**. Later phases add Inventario (`permisos.inventario`) and Caja (`permisos.caja`). The app reads `permisos` from the server; it does not compute permissions from the role.
- P1-S7. **Resumen** (`GET /api/app/tiendas/{slug}/resumen`): cards Productos, Stock bajo, Movimientos hoy, and Ventas (7 días) only when the response has `ventasSemana`, formatted in the store `moneda`. List "Stock bajo" with the up to 5 items (`producto`, `variante`, `stock` / `minimo`). Pull to refresh. The last good response is cached locally and shown at launch and offline, with "Actualizado hace …".
- P1-S8. **Plan banner.** When `estado` is `vencida` or `planVenceEn` is in the past: banner "Tu plan venció. Renuévalo desde la web para seguir sincronizando." with a link to `/panel/{slug}`. `suspendida`: "Tu tienda está suspendida. Escríbenos." with the support link.
- P1-S9. **Más:** store name and role; "Cambiar tienda" (only with 2+ stores); shared appearance card (themes and accents, stored separately from the client app since it is another app); "Soporte" (WhatsApp link, same number as the web `src/lib/contacto.ts`); "Cerrar sesión". No delete account (members get 409); instead the text "Para eliminar tu cuenta, escríbenos." with the support link.
- P1-S10. **Session errors.** Any 401 from any request clears the local session and returns to login with "Tu sesión venció. Ingresa de nuevo." 404 on a store (no longer a member) returns to the picker.
- P1-S11. Spanish UI, iOS look first; Android matches. Same transitions as the client app.

### Tasks

- [ ] P1-T1 (web) — `permisos` in `GET /api/app/tiendas`, pure mapping function in `src/features/store-membership/domain` with tests.
- [ ] P1-T1b (web) — P1-S1b: hide cost fields from non-owners, with tests. Own commit.
- [ ] P1-T2 (iOS) — Target, scheme, app entry, composition root, shell, login wiring.
- [ ] P1-T3 (iOS) — StorePicker feature (domain model `MemberStore` with `permissions`, repository port, remote + local data sources, use case `SelectStoreUseCase` only if it holds real logic, Store/State/Intent/Effect, view) with tests.
- [ ] P1-T4 (iOS) — Summary and More features with tests (state for loading/content/error/offline, banner rules, 401/404 handling).
- [ ] P1-T5 (Android) — `:app-negocio` module, composition, shell, login wiring.
- [ ] P1-T6 (Android) — StorePicker, Summary, More, matching iOS, with tests.

### Verification

- Web: `pnpm test`, `pnpm typecheck`.
- iOS: tests for schemes `MiTienda`, `MiTiendaNegocio`, `MiTiendaKit-Package`.
- Android: `./gradlew testDebugUnitTest :app:assembleDebug :app-negocio:assembleDebug`.
- Manual against the **local** dev server (never production) with test accounts: one with no store, one owner with 2 stores, one cashier. Screenshots both platforms: picker with 2 stores; Resumen as owner (with Ventas) and as cashier (without); expired-plan banner; Más; offline Resumen.

---

## P2 · Inventario

### Specs

- P2-S1. Tab "Inventario" visible only with `permisos.inventario`.
- P2-S2. List from `GET /api/app/tiendas/{slug}/inventario?q=&bajo=1`: image, product, variant, SKU, stock and minimum; badge "Bajo" when `stock ≤ stockMinimo`. Search box (300 ms debounce, also matches barcode exactly as the server does). Chip "Stock bajo" toggles `bajo=1`. The last list per query is cached locally for offline viewing.
- P2-S3. Variant detail from `GET /api/app/tiendas/{slug}/variantes/{id}/movimientos`: stock, minimum, last movements (type, quantity, note, date). Cost shown only with `permisos.finanzas`.
- P2-S4. "Registrar movimiento": type Entrada / Salida / Ajuste, quantity (integer ≠ 0; for Ajuste may be negative), optional note (≤ 200 chars). It is saved locally with a new `clientMutationId` (UUID v4), stock updated optimistically, shown as "Pendiente".
- P2-S5. Outbox: queued movements are sent with `POST /api/app/tiendas/{slug}/sync` in batches of ≤ 100 when the app comes to the foreground, when connectivity returns, after each new movement, and with a manual "Sincronizar". Per item: ok → mark synced and refresh stock from the server; error → keep it, mark "Error" with the server message, allow retry or discard. 403 for an expired plan shows the plan banner and keeps the queue.
- P2-S6. A pending-count badge on the tab while the outbox is not empty. Logout with pending items asks for confirmation ("Tienes N cambios sin sincronizar. Si sales, se perderán.").

### Tasks

- [ ] P2-T1 (iOS) — Inventory feature: domain (variant, movement, outbox item, rules for valid quantities), ports, SwiftData entities, remote data source, outbox sync use case, Stores and views, tests (including idempotent retry: the same `clientMutationId` is resent, never regenerated).
- [ ] P2-T2 (Android) — Same with Room (new `NegocioDatabase` in `:app-negocio`, not the client DB), WorkManager not required: sync triggers as in P2-S5.

### Verification

- Platform tests as in P1. Manual: register 3 movements offline, go online, all synced once (check `movimientos_inventario` has 3 rows on the local DB, no duplicates after forcing a retry). Screenshots: list, low-stock filter, detail, pending and error states.

---

## P3 · Caja (point of sale)

### Specs

- P3-S1. Tab "Caja" visible only with `permisos.caja`.
- P3-S0 (web, first). Fix the incremental catalog in `GET /api/app/tiendas/{slug}/catalogo?updatedAfter=`:
  - Migration (additive): column `variantes.updated_at timestamptz not null default now()`, kept current on every update of a variant (a DB trigger, so no update path can forget it; reuse an existing `updated_at` trigger function if the project has one).
  - With `updatedAfter = c`, a variant is returned when its product `updated_at > c`, **or** its own `updated_at > c`, **or** it has any row in `movimientos_inventario` with `created_at > c` (sales, entries and adjustments all create movements, so stock changes are caught).
  - Inactive variants are returned too (with `activa: false`) so the app hides them.
  - Hard deletes: the response always includes `varianteIds`, the ids of every variant that still exists in the store; the app deletes local variants not in that list.
  - Response keeps `serverTime`. Tests for each of the four cases above and for the 3000-row limit (if it is hit, return `completo: false` and the app pages with the same cursor).
- P3-S2. Catalog in the app: stored locally (variants with price, current sale price `precioVenta`, stock, image, barcode, `activa`; active price lists; per-variant overrides; payment methods from the country config). First load is full; later loads send `updatedAfter = last serverTime − 2 minutes` (overlap so a change committed during the previous request is not missed; upserts by `varianteId` make repeats harmless). Sync on opening Caja, on foreground, after each synced sale, and from the manual "Actualizar catálogo" (full reload).
- P3-S3. Sell screen: search by name, SKU or barcode; tap adds 1; cart with +/−, remove, and line totals; price list picker (default: none); optional customer name (≤ 80). Displayed prices and total follow the server price rules returned in the catalog; the app never invents discounts.
- P3-S4. "Cobrar": choose a payment method from the catalog list, confirm. The sale is saved locally with `clientId` (UUID v4), local stock decreases, the cart clears, and a receipt sheet shows "Venta pendiente de sincronizar" with items and total.
- P3-S5. Sales go through the same outbox as P2 (`ventas` in the sync payload, ≤ 100 operations per batch together with movements). On ok the receipt shows the server `numero` ("Venta #123") and server `total`; if it differs from the local total, show the server total and log it. On error keep it with the message and allow retry; never resend with a new `clientId`.
- P3-S6. "Ventas de hoy" list from local sales (pending and synced), with total of the day only with `permisos.finanzas`.
- P3-S7. Barcode scan with the camera (iOS `DataScannerViewController` or AVFoundation; Android CameraX + ML Kit barcode, checked for license and size before adding). A match adds the variant to the cart; no match shows "Código no encontrado". Camera permission text in Spanish.

### Tasks

- [ ] P3-T0 (web) — P3-S0: migration, trigger, delta query, `varianteIds`, tests. Own commit; Claude reviews before the apps rely on it.
- [ ] P3-T1 (iOS) — Catalog sync and local storage, with tests (full vs delta, price list resolution as returned by the server).
- [ ] P3-T2 (iOS) — Cart and checkout (MVI), outbox integration, receipt, tests.
- [ ] P3-T3 (iOS) — Barcode scanner.
- [ ] P3-T4 (Android) — P3-T1 to P3-T3 equivalents.

### Verification

- Platform tests. Manual on the local server: sell 2 sales offline (one with a price list), go online, both synced once with server numbers; stock matches the web panel. Screenshots: sell screen, cart, payment, pending receipt, synced receipt, scanner.

---

## P4 · Pedidos (orders from the web storefront and WhatsApp)

Orders are `ventas` with `canal` `web` or `whatsapp` and `estado = 'pendiente'`. Today only the web panel (`/panel/{slug}/pedidos`) lists, confirms (`confirmarVenta`: becomes `pagada` and discounts stock) and cancels (`anularVenta`) them.

### Specs

- P4-S1 (web). `GET /api/app/tiendas/{slug}/pedidos?estado=pendiente|pagada|anulada&pag=` (default `pendiente`, 30 per page, newest first): id, numero, canal, cliente nombre and teléfono, entrega, dirección, nota, items (producto, variante, cantidad, precio), total, descuento and cupón code, fecha. Requires `canAccessOrders(rol)`; otherwise 403.
- P4-S2 (web). `POST /api/app/tiendas/{slug}/pedidos/{id}/confirmar` `{ metodoPago }` and `POST …/{id}/anular`, reusing `confirmarVenta` / `anularVenta` from `src/lib/ventas.ts` (no copied logic), with `canAccessOrders`, the expired-plan rule of the sync endpoint, and `frenarRafagas`. Confirming an already confirmed or cancelled order returns 409 with a clear message; never discounts stock twice.
- P4-S3 (web). The web panel actions `confirmarPedido` / `anularPedido` also require `canAccessOrders` (today any member, including `almacen`, can run them). Test for each role.
- P4-S4 (apps). Tab "Pedidos" visible only with `permisos.pedidos`, with a badge of pending orders. List with segments Pendientes / Confirmados / Anulados, pull to refresh, and refresh on foreground.
- P4-S5 (apps). Detail: customer, delivery data, items and total; "Llamar" and "WhatsApp" buttons with the customer phone; "Confirmar pago" (choose payment method from the catalog list) and "Anular" with confirmation ("El pedido se anulará y no se podrá recuperar."). These actions need connection (no offline queue): without it, show "Necesitas conexión para confirmar o anular pedidos."
- P4-S6 (apps). After confirm or cancel, the list and the Resumen refresh; Caja's catalog refreshes so stock matches.

### Tasks

- [ ] P4-T1 (web) — P4-S1 to P4-S3 with tests (roles, states, 409 on repeat, stock discounted once).
- [ ] P4-T2 (iOS) — Orders feature (domain, ports, remote data source, Stores, views) with tests.
- [ ] P4-T3 (Android) — Same, matching iOS.

### Verification

- Platform tests. Manual on the local server: place an order from the storefront, see it in the app, confirm it (stock decreases once, it moves to Confirmados), place another and cancel it; cashier can, warehouse cannot see the tab. Screenshots: list, detail, confirm sheet.

---

## Backend gaps

- B1. ~~`GET …/variantes/{id}/movimientos` returns `costo` to every member.~~ Moved into P1 (P1-S1b, owner 2026-12-17: "esto hay que corregirlo").
- B2. ~~`GET …/catalogo?updatedAfter` misses stock and variant changes.~~ Moved into P3 (P3-S0).
- B3. ~~No API for orders.~~ Moved into P4.
- B4. ~~Web panel lets any member confirm or cancel orders.~~ Moved into P4 (P4-S3).

## Review gates

After each phase the implementer reports (guide, "Reporting") and stops. Claude reviews code and screenshots against this plan and either approves or appends a "Review fixes" section here. The next phase starts only after approval.

## Log

- L1 (2026-12-17, owner): "si, preparalo con todos los detalles, recuerda siempre usar clean architecture, solid, mvi y todo el resto de las skills que siempre hemos estado usando para los dos proyectos. Porque tu vas a ser el planificador en este caso y tambien en otros casos el revisor de codigo. Otros agentes se van a dedicar a la implementacion, tal como gemini en antigravity, deepseek en opencode, o cualquier otro agente. Por eso es importante dejar bien definido las tareas y todo lo que se va a implementar."
- L2 (2026-12-17): Option chosen: second app inside the existing repos with a shared module (best long term).
- L3 (2026-12-17, owner): "el registro solo va a ser permitido por las tiendas que yo decida porque sino va a entrar cualquiera y va a crear una tienda." → "si, la A, y tambien agrega al plan el arreglo del catálogo incremental y la fase P4 de Pedidos". Added PA (store approval), signup in the store app (D6), P3-S0 and P4.
